<?php
declare(strict_types=1);

/**
 * Confirmación de asistencia v2: la persona invitada («titular») confirma por todo su grupo.
 * La usan api/rsvp.php y el modo prueba de /propuesta/.
 *
 * Entrada (JSON):
 * {
 *   "titular": {"nombre", "apellido"},
 *   "asistencia": "todo|ceremonia|banquete|no",   // del grupo entero
 *   "acompanantes": 0..20,                         // sin contar al titular
 *   "infantil": 0..total,                          // menús infantiles
 *   "dieta": "texto libre",                        // alergias / intolerancias / dietas del grupo
 *   "bus_ida": 0..total, "bus_vuelta": 0..total,   // cuántos usan el autobús a la ida / a la vuelta
 *   "email", "telefono", "cancion", "comentarios",
 *   "website": ""   // honeypot
 * }
 * (total = 1 + acompanantes). Si el titular no viene, acompañantes, infantil, dieta y autobús se guardan a 0/vacío.
 * También se acepta el formato anterior (`guests` + `bus`), convertido al modelo nuevo (por si algún móvil
 * conserva la web antigua en caché justo tras publicar).
 * Opciones: split (ceremonia y banquete por separado), bus (se pregunta por el autobús).
 *
 * Registro que se guarda (JSON) — campos del modelo NUEVO:
 *   guests[0]       titular: {nombre, apellido, asistencia, dieta (= dieta del grupo), infantil: false}. Una sola entrada.
 *   acompanantes    int, personas que vienen con el titular (0 si no viene)
 *   infantil_n      int, menús infantiles
 *   dieta_grupo     string, alergias / dietas del grupo
 *   bus_ida, bus_vuelta   int, personas en el autobús de ida / de vuelta
 *   bus             null (campo antiguo)
 * Registros ANTIGUOS: varias entradas en `guests` (cada una con su asistencia, dieta e infantil) y `bus` único
 * ('no'|'ida'|'vuelta'|'ida_vuelta') para todos. Se distinguen porque no tienen la clave `acompanantes`.
 * rsvp2_party() devuelve los mismos datos calculados para cualquiera de los dos formatos: úsala siempre para leer.
 */

const RSVP2_ATTEND = ['todo', 'ceremonia', 'banquete', 'no'];
const RSVP2_BUS = ['no', 'ida', 'vuelta', 'ida_vuelta'];
const RSVP2_MAX_GUESTS = 21;   // titular + 20 acompañantes
const RSVP2_LABELS = ['todo' => 'A todo', 'ceremonia' => 'Solo ceremonia', 'banquete' => 'Solo banquete', 'no' => 'No viene'];
const RSVP2_BUS_LABELS = ['no' => 'No', 'ida' => 'Solo ida', 'vuelta' => 'Solo vuelta', 'ida_vuelta' => 'Ida y vuelta', 'mixto' => 'Varía por persona'];

/** Convierte un payload del formato antiguo (guests + bus) al modelo nuevo. */
function rsvp2_from_legacy(array $in): array
{
    $guests = array_values(array_filter((array)($in['guests'] ?? []), 'is_array'));
    $first = $guests[0] ?? [];
    $coming = array_values(array_filter($guests, static fn($g) => ($g['asistencia'] ?? '') !== 'no' && ($g['asistencia'] ?? '') !== ''));
    $bus = (string)($in['bus'] ?? '');
    $diets = [];
    foreach ($coming as $g) {
        if (trim((string)($g['dieta'] ?? '')) !== '') {
            $diets[] = trim((string)$g['dieta']);
        }
    }
    return [
        'titular' => ['nombre' => $first['nombre'] ?? '', 'apellido' => $first['apellido'] ?? ''],
        'asistencia' => $coming ? (string)($coming[0]['asistencia'] ?? 'todo') : (string)($first['asistencia'] ?? ''),
        'acompanantes' => max(0, count($coming) - 1),
        'infantil' => count(array_filter($coming, static fn($g) => !empty($g['infantil']))),
        'dieta' => implode('; ', $diets),
        'bus_ida' => in_array($bus, ['ida', 'ida_vuelta'], true) ? count($coming) : 0,
        'bus_vuelta' => in_array($bus, ['vuelta', 'ida_vuelta'], true) ? count($coming) : 0,
    ] + $in;
}

/** @return array{0: ?array, 1: array<string,string>} [registro limpio o null, errores por campo] */
function rsvp2_validate(array $in, array $opts): array
{
    $errors = [];
    $txt = static fn($v, int $max): string => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v) ?? ''), 0, $max);
    // Entero en rango; null si no es un entero válido (los campos ausentes valen 0)
    $int = static function ($v, int $max): ?int {
        if ($v === null || $v === '') {
            return 0;
        }
        if (!is_int($v) && !(is_string($v) && preg_match('/^\d{1,3}$/', $v))) {
            return null;
        }
        $v = (int)$v;
        return $v >= 0 && $v <= $max ? $v : null;
    };

    if (!isset($in['titular']) && isset($in['guests'])) {
        $in = rsvp2_from_legacy($in);
    }
    $t = is_array($in['titular'] ?? null) ? $in['titular'] : [];
    $nombre = $txt($t['nombre'] ?? '', 60);
    $apellido = $txt($t['apellido'] ?? '', 80);
    if ($nombre === '') {
        $errors['titular.nombre'] = 'Falta el nombre';
    }

    $asistencia = (string)($in['asistencia'] ?? '');
    $allowed = !empty($opts['split']) ? RSVP2_ATTEND : ['todo', 'no'];
    if (!in_array($asistencia, $allowed, true)) {
        $errors['asistencia'] = 'Elige una opción';
    }
    $coming = $asistencia !== 'no' && in_array($asistencia, $allowed, true);

    $acomp = $infantil = $busIda = $busVuelta = 0;
    $dieta = '';
    if ($coming) {
        $acomp = $int($in['acompanantes'] ?? 0, RSVP2_MAX_GUESTS - 1);
        if ($acomp === null) {
            $errors['acompanantes'] = 'Como máximo ' . (RSVP2_MAX_GUESTS - 1) . ' acompañantes';
            $acomp = 0;
        }
        $total = 1 + $acomp;
        $infantil = $int($in['infantil'] ?? 0, $total);
        if ($infantil === null) {
            $errors['infantil'] = 'No puede haber más menús infantiles que personas';
            $infantil = 0;
        }
        $dieta = $txt($in['dieta'] ?? '', 300);
        if (!empty($opts['bus'])) {
            $busIda = $int($in['bus_ida'] ?? 0, $total);
            $busVuelta = $int($in['bus_vuelta'] ?? 0, $total);
            if ($busIda === null) {
                $errors['bus_ida'] = 'No puede haber más personas en el autobús que en el grupo';
                $busIda = 0;
            }
            if ($busVuelta === null) {
                $errors['bus_vuelta'] = 'No puede haber más personas en el autobús que en el grupo';
                $busVuelta = 0;
            }
        }
    }

    $email = $txt($in['email'] ?? '', 160);
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Ese email no parece correcto';
    }

    if ($errors) {
        return [null, $errors];
    }

    return [[
        'id' => bin2hex(random_bytes(8)),
        'createdAt' => gmdate('c'),
        'guests' => [['nombre' => $nombre, 'apellido' => $apellido, 'asistencia' => $asistencia, 'dieta' => $dieta, 'infantil' => false]],
        'acompanantes' => $acomp,
        'infantil_n' => $infantil,
        'dieta_grupo' => $dieta,
        'bus_ida' => $busIda,
        'bus_vuelta' => $busVuelta,
        'bus' => null,
        'email' => $email,
        'telefono' => $txt($in['telefono'] ?? '', 30),
        'cancion' => $coming ? $txt($in['cancion'] ?? '', 160) : '',
        'comentarios' => mb_substr(trim((string)($in['comentarios'] ?? '')), 0, 1500),
    ], []];
}

/**
 * Datos de un registro, nuevo o antiguo, en un único formato:
 * titular (nombre completo), nombre, apellido, asistencia (del grupo), total (personas de la respuesta),
 * vienen, acompanantes, ceremonia, banquete, infantil, dieta (texto), dietas (0/1 respuesta con dieta),
 * bus_ida, bus_vuelta.
 * En un registro antiguo la asistencia del grupo es la de la primera persona que viene.
 */
function rsvp2_party(array $r): array
{
    $guests = array_values(array_filter((array)($r['guests'] ?? []), 'is_array'));
    $first = $guests[0] ?? [];
    $name = trim((string)($first['nombre'] ?? '') . ' ' . (string)($first['apellido'] ?? ''));
    $base = ['titular' => $name, 'nombre' => (string)($first['nombre'] ?? ''), 'apellido' => (string)($first['apellido'] ?? '')];

    if (array_key_exists('acompanantes', $r)) {
        $asis = (string)($first['asistencia'] ?? 'no');
        $yes = $asis !== 'no';
        $acomp = $yes ? (int)$r['acompanantes'] : 0;
        $vienen = $yes ? 1 + $acomp : 0;
        $dieta = $yes ? (string)($r['dieta_grupo'] ?? '') : '';
        return $base + [
            'asistencia' => $asis, 'total' => $yes ? $vienen : 1, 'vienen' => $vienen, 'acompanantes' => $acomp,
            'ceremonia' => in_array($asis, ['todo', 'ceremonia'], true) ? $vienen : 0,
            'banquete' => in_array($asis, ['todo', 'banquete'], true) ? $vienen : 0,
            'infantil' => $yes ? (int)($r['infantil_n'] ?? 0) : 0, 'dieta' => $dieta, 'dietas' => $dieta !== '' ? 1 : 0,
            'bus_ida' => $yes ? (int)($r['bus_ida'] ?? 0) : 0, 'bus_vuelta' => $yes ? (int)($r['bus_vuelta'] ?? 0) : 0,
        ];
    }

    // Registro antiguo: se calcula desde cada persona y el autobús único
    $coming = array_values(array_filter($guests, static fn($g) => ($g['asistencia'] ?? 'no') !== 'no'));
    $vienen = count($coming);
    $diets = [];
    foreach ($coming as $g) {
        if (trim((string)($g['dieta'] ?? '')) !== '') {
            $diets[] = trim((string)($g['nombre'] ?? '')) . ': ' . trim((string)$g['dieta']);
        }
    }
    $bus = (string)($r['bus'] ?? '');
    return $base + [
        'asistencia' => $vienen ? (string)($coming[0]['asistencia'] ?? 'todo') : 'no',
        'total' => count($guests), 'vienen' => $vienen, 'acompanantes' => max(0, $vienen - 1),
        'ceremonia' => count(array_filter($coming, static fn($g) => in_array($g['asistencia'] ?? '', ['todo', 'ceremonia'], true))),
        'banquete' => count(array_filter($coming, static fn($g) => in_array($g['asistencia'] ?? '', ['todo', 'banquete'], true))),
        'infantil' => count(array_filter($coming, static fn($g) => !empty($g['infantil']))),
        'dieta' => implode('; ', $diets), 'dietas' => $diets ? 1 : 0,
        'bus_ida' => in_array($bus, ['ida', 'ida_vuelta'], true) ? $vienen : 0,
        'bus_vuelta' => in_array($bus, ['vuelta', 'ida_vuelta'], true) ? $vienen : 0,
    ];
}

/** Respuesta guardada, tal y como la necesita la web para enseñarla o editarla (vale para registros nuevos y antiguos). */
function rsvp2_response_out(array $record, ?string $updatedAt): array
{
    $p = rsvp2_party($record);
    return [
        'titular' => ['nombre' => $p['nombre'], 'apellido' => $p['apellido']],
        'asistencia' => $p['asistencia'], 'acompanantes' => $p['acompanantes'], 'infantil' => $p['infantil'], 'dieta' => $p['dieta'],
        'bus_ida' => $p['bus_ida'], 'bus_vuelta' => $p['bus_vuelta'],
        'cancion' => (string)($record['cancion'] ?? ''), 'comentarios' => (string)($record['comentarios'] ?? ''), 'updatedAt' => $updatedAt,
    ];
}

/** Resumen para listados y CSV. «personas» cuenta a quien viene y, en las respuestas de «no vienen», a quien contestó. */
function rsvp2_counts(array $records): array
{
    $c = ['respuestas' => count($records), 'personas' => 0, 'vienen' => 0, 'no' => 0, 'ceremonia' => 0, 'banquete' => 0, 'infantil' => 0, 'dietas' => 0, 'bus_ida' => 0, 'bus_vuelta' => 0];
    foreach ($records as $r) {
        $p = rsvp2_party($r);
        $c['personas'] += $p['total'];
        $c['vienen'] += $p['vienen'];
        $c['no'] += $p['total'] - $p['vienen'];
        foreach (['ceremonia', 'banquete', 'infantil', 'dietas', 'bus_ida', 'bus_vuelta'] as $k) {
            $c[$k] += $p[$k];
        }
    }
    return $c;
}
