<?php
declare(strict_types=1);

/**
 * Confirmación de asistencia v2 (varios invitados por respuesta).
 * La usa el modo prueba de /propuesta/ y la usará api/rsvp.php cuando
 * la nueva web pase a producción.
 *
 * Entrada (JSON):
 * {
 *   "guests": [{"nombre","apellido","asistencia":"todo|ceremonia|banquete|no","dieta","infantil":bool}],
 *   "email", "telefono", "bus": "no|ida|vuelta|ida_vuelta", "cancion", "comentarios",
 *   "website": ""   // honeypot
 * }
 * Opciones: split (ceremonia y banquete por separado), bus (se pregunta por el autobús).
 */

const RSVP2_ATTEND = ['todo', 'ceremonia', 'banquete', 'no'];
const RSVP2_BUS = ['no', 'ida', 'vuelta', 'ida_vuelta'];
const RSVP2_MAX_GUESTS = 8;
const RSVP2_LABELS = ['todo' => 'A todo', 'ceremonia' => 'Solo ceremonia', 'banquete' => 'Solo banquete', 'no' => 'No viene'];
const RSVP2_BUS_LABELS = ['no' => 'No', 'ida' => 'Solo ida', 'vuelta' => 'Solo vuelta', 'ida_vuelta' => 'Ida y vuelta'];

/** @return array{0: ?array, 1: array<string,string>} [registro limpio o null, errores por campo] */
function rsvp2_validate(array $in, array $opts): array
{
    $errors = [];
    $txt = static fn($v, int $max): string => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v) ?? ''), 0, $max);

    $guestsIn = $in['guests'] ?? null;
    if (!is_array($guestsIn) || count($guestsIn) === 0) {
        $errors['guests'] = 'Añade al menos una persona';
        $guestsIn = [];
    }
    if (count($guestsIn) > RSVP2_MAX_GUESTS) {
        $errors['guests'] = 'Como máximo ' . RSVP2_MAX_GUESTS . ' personas por confirmación';
        $guestsIn = array_slice($guestsIn, 0, RSVP2_MAX_GUESTS);
    }
    $allowedAttend = !empty($opts['split']) ? RSVP2_ATTEND : ['todo', 'no'];
    $guests = [];
    foreach (array_values($guestsIn) as $i => $g) {
        $g = is_array($g) ? $g : [];
        $nombre = $txt($g['nombre'] ?? '', 60);
        $apellido = $txt($g['apellido'] ?? '', 80);
        $asistencia = (string)($g['asistencia'] ?? '');
        if ($nombre === '') {
            $errors["guests.$i.nombre"] = 'Falta el nombre';
        }
        if (!in_array($asistencia, $allowedAttend, true)) {
            $errors["guests.$i.asistencia"] = 'Elige una opción';
        }
        $guests[] = [
            'nombre' => $nombre,
            'apellido' => $apellido,
            'asistencia' => $asistencia,
            'dieta' => $txt($g['dieta'] ?? '', 200),
            'infantil' => !empty($g['infantil']),
        ];
    }

    $email = $txt($in['email'] ?? '', 160);
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Ese email no parece correcto';
    }

    $bus = null;
    if (!empty($opts['bus'])) {
        $bus = (string)($in['bus'] ?? '');
        $anyoneComing = (bool)array_filter($guests, static fn($g) => $g['asistencia'] !== 'no');
        if ($anyoneComing && !in_array($bus, RSVP2_BUS, true)) {
            $errors['bus'] = 'Dinos si usaréis el autobús';
        }
        if (!$anyoneComing) {
            $bus = 'no';
        }
    }

    if ($errors) {
        return [null, $errors];
    }

    return [[
        'id' => bin2hex(random_bytes(8)),
        'createdAt' => gmdate('c'),
        'guests' => $guests,
        'email' => $email,
        'telefono' => $txt($in['telefono'] ?? '', 30),
        'bus' => $bus,
        'cancion' => $txt($in['cancion'] ?? '', 160),
        'comentarios' => mb_substr(trim((string)($in['comentarios'] ?? '')), 0, 1500),
    ], []];
}

/** Resumen por personas para listados y CSV. */
function rsvp2_counts(array $records): array
{
    $c = ['respuestas' => count($records), 'personas' => 0, 'vienen' => 0, 'no' => 0, 'ceremonia' => 0, 'banquete' => 0, 'infantil' => 0, 'dietas' => 0, 'bus_ida' => 0, 'bus_vuelta' => 0];
    foreach ($records as $r) {
        foreach ($r['guests'] as $g) {
            $c['personas']++;
            if ($g['asistencia'] === 'no') {
                $c['no']++;
                continue;
            }
            $c['vienen']++;
            if (in_array($g['asistencia'], ['todo', 'ceremonia'], true)) {
                $c['ceremonia']++;
            }
            if (in_array($g['asistencia'], ['todo', 'banquete'], true)) {
                $c['banquete']++;
            }
            if ($g['infantil']) {
                $c['infantil']++;
            }
            if ($g['dieta'] !== '') {
                $c['dietas']++;
            }
            if (in_array($r['bus'] ?? '', ['ida', 'ida_vuelta'], true)) {
                $c['bus_ida']++;
            }
            if (in_array($r['bus'] ?? '', ['vuelta', 'ida_vuelta'], true)) {
                $c['bus_vuelta']++;
            }
        }
    }
    return $c;
}
