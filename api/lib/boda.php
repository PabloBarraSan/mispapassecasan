<?php
declare(strict_types=1);

/**
 * Lógica de la web de boda: contenido (lo que Fran y Bea eligen en /propuesta/),
 * invitaciones con enlace propio, confirmaciones v2, copias de seguridad y avisos.
 * Compatible con PHP 8.0 (el servidor).
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/rsvp_v2.php';

const BODA_PUBLIC_ROLES = ['portada', 'galeria', 'mapa', 'dibujo'];
const BODA_PUBLIC_FIELDS = ['date', 'time', 'ceremony', 'party', 'partyTime', 'deadline', 'iban', 'dress', 'parking', 'story', 'gift'];
const BODA_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function boda_json_file(string $path)
{
    if (!is_file($path)) {
        return null;
    }
    $data = json_decode((string)file_get_contents($path), true);
    return is_array($data) ? $data : null;
}

/** Estado completo de la propuesta (privado: incluye email de avisos y notas). */
function boda_state(): array
{
    return boda_json_file(data_dir() . '/propuesta/state.json') ?? [];
}

function boda_photos(): array
{
    $list = boda_json_file(data_dir() . '/propuesta/photos.json') ?? [];
    return array_values(array_filter($list, 'is_array'));
}

/** Lo único que ve el público: lista blanca de campos. */
function boda_public_site(): array
{
    $s = boda_state();
    $fieldsIn = is_array($s['fields'] ?? null) ? $s['fields'] : [];
    $fields = [];
    foreach (BODA_PUBLIC_FIELDS as $k) {
        if (isset($fieldsIn[$k]) && is_string($fieldsIn[$k])) {
            $fields[$k] = mb_substr($fieldsIn[$k], 0, 3000);
        }
    }
    $program = [];
    foreach ((array)($s['program'] ?? []) as $row) {
        if (is_array($row) && (trim((string)($row['time'] ?? '')) !== '' || trim((string)($row['what'] ?? '')) !== '')) {
            $program[] = ['time' => mb_substr((string)($row['time'] ?? ''), 0, 10), 'what' => mb_substr((string)($row['what'] ?? ''), 0, 120)];
        }
    }
    $r = is_array($s['rsvp'] ?? null) ? $s['rsvp'] : [];
    $photos = [];
    foreach (boda_photos() as $p) {
        if (in_array($p['role'] ?? '', BODA_PUBLIC_ROLES, true)) {
            $photos[] = [
                'id' => (string)$p['id'],
                'role' => (string)$p['role'],
                'caption' => (string)($p['caption'] ?? ''),
                'width' => (int)($p['width'] ?? 0),
                'height' => (int)($p['height'] ?? 0),
            ];
        }
    }
    return [
        'palette' => (string)($s['palette'] ?? 'pinar'),
        'type' => (string)($s['type'] ?? 'clasica'),
        'style' => (string)($s['style'] ?? 'papel'),
        'fields' => $fields,
        'program' => $program,
        'rsvp' => [
            'split' => ($r['split'] ?? true) !== false,
            'bus' => !empty($r['bus']),
            'busText' => mb_substr((string)($r['busText'] ?? ''), 0, 300),
            'song' => ($r['song'] ?? true) !== false,
        ],
        'photos' => $photos,
    ];
}

function boda_rsvp_opts(): array
{
    $r = boda_public_site()['rsvp'];
    return ['split' => $r['split'], 'bus' => $r['bus']];
}

/** Ruta del fichero de una foto pública (o null si no lo es). */
function boda_public_photo_path(string $id): ?array
{
    foreach (boda_photos() as $p) {
        if (($p['id'] ?? '') === $id && in_array($p['role'] ?? '', BODA_PUBLIC_ROLES, true)) {
            $path = data_dir() . '/propuesta/photos/' . basename((string)$p['filename']);
            return is_file($path) ? ['path' => $path, 'mime' => (string)$p['mime']] : null;
        }
    }
    return null;
}

/* ---------------- Ajustes (data/boda_config.json) ---------------- */

function boda_config(): array
{
    return boda_json_file(data_dir() . '/boda_config.json') ?? [];
}

function boda_config_save(array $cfg): void
{
    $path = data_dir() . '/boda_config.json';
    file_put_contents($path, json_encode($cfg, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    @chmod($path, 0640);
}

/** Email que recibe los avisos: el de Ajustes del admin, o el de la propuesta. */
function boda_notify_to(): string
{
    $cfg = boda_config();
    if (array_key_exists('notify_to', $cfg)) {
        return (string)$cfg['notify_to'];
    }
    $s = boda_state();
    return (string)($s['fields']['email'] ?? '');
}

/* ---------------- Invitaciones ---------------- */

function boda_slug(string $s): string
{
    $s = mb_strtolower(trim($s));
    $s = strtr($s, ['á' => 'a', 'à' => 'a', 'ä' => 'a', 'â' => 'a', 'é' => 'e', 'è' => 'e', 'ë' => 'e', 'ê' => 'e', 'í' => 'i', 'ì' => 'i', 'ï' => 'i', 'î' => 'i',
        'ó' => 'o', 'ò' => 'o', 'ö' => 'o', 'ô' => 'o', 'ú' => 'u', 'ù' => 'u', 'ü' => 'u', 'û' => 'u', 'ñ' => 'n', 'ç' => 'c', 'l·l' => 'll']);
    $s = preg_replace('/^(familia|fam\.?|los|las)\s+/u', '', $s) ?? $s;
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    $s = trim($s, '-');
    return substr($s !== '' ? $s : 'invitacion', 0, 24);
}

function boda_new_code(PDO $pdo, string $label): string
{
    $base = rtrim(boda_slug($label), '-');
    for ($i = 0; $i < 20; $i++) {
        $suffix = '';
        for ($j = 0; $j < 4; $j++) {
            $suffix .= BODA_CODE_ALPHABET[random_int(0, strlen(BODA_CODE_ALPHABET) - 1)];
        }
        $code = $base . '-' . $suffix;
        $st = $pdo->prepare('SELECT 1 FROM invitations WHERE code = ?');
        $st->execute([$code]);
        if (!$st->fetchColumn()) {
            return $code;
        }
    }
    throw new RuntimeException('No se pudo generar un código único');
}

/** Normaliza la lista de nombres (texto con saltos/comas o array). */
function boda_names($names): array
{
    $list = is_array($names) ? $names : preg_split('/[\r\n,;]+/u', (string)$names);
    $out = [];
    foreach ((array)$list as $n) {
        $n = trim(preg_replace('/\s+/u', ' ', (string)$n) ?? '');
        if ($n !== '') {
            $out[] = mb_substr($n, 0, 80);
        }
    }
    return array_slice($out, 0, RSVP2_MAX_GUESTS);
}

function boda_invitation_save(PDO $pdo, ?int $id, string $label, int $max, $names, string $notes = ''): int
{
    $label = mb_substr(trim($label), 0, 100);
    if ($label === '') {
        throw new InvalidArgumentException('Falta el nombre de la invitación');
    }
    $names = boda_names($names);
    $max = max(1, min(RSVP2_MAX_GUESTS, $max > 0 ? $max : count($names)));
    if (count($names) > $max) {
        $max = count($names);
    }
    $json = json_encode($names, JSON_UNESCAPED_UNICODE);
    if ($id) {
        $pdo->prepare('UPDATE invitations SET label = ?, max_guests = ?, names = ?, notes = ? WHERE id = ?')
            ->execute([$label, $max, $json, mb_substr($notes, 0, 500), $id]);
        return $id;
    }
    $pdo->prepare('INSERT INTO invitations (code, label, max_guests, names, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([boda_new_code($pdo, $label), $label, $max, $json, mb_substr($notes, 0, 500), gmdate('c')]);
    return (int)$pdo->lastInsertId();
}

function boda_invitation_by_code(string $code): ?array
{
    if (!preg_match('/^[a-z0-9-]{3,40}$/', $code)) {
        return null;
    }
    $st = db()->prepare('SELECT * FROM invitations WHERE code = ?');
    $st->execute([$code]);
    $row = $st->fetch();
    return $row ?: null;
}

/** Invitaciones con su respuesta (para el admin). */
function boda_invitations_with_answers(): array
{
    $rows = db()->query(
        'SELECT i.*, r.id AS rsvp_id, r.updated_at AS answered_at, r.attending_count, r.data AS rsvp_data
         FROM invitations i LEFT JOIN rsvp2 r ON r.invitation_id = i.id
         ORDER BY i.label COLLATE NOCASE'
    )->fetchAll();
    foreach ($rows as &$r) {
        $r['names_list'] = json_decode((string)$r['names'], true) ?: [];
        $r['rsvp'] = $r['rsvp_data'] ? json_decode((string)$r['rsvp_data'], true) : null;
    }
    return $rows;
}

/* ---------------- Confirmaciones v2 ---------------- */

/** Respuesta del enlace general por su token de edición (guardado en el móvil de quien confirmó). */
function boda_rsvp_by_token(string $token): ?array
{
    if (!preg_match('/^[a-f0-9]{24}$/', $token)) {
        return null;
    }
    $st = db()->prepare('SELECT id, created_at, updated_at, data FROM rsvp2 WHERE invitation_id IS NULL AND data LIKE ?');
    $st->execute(['%"token":"' . $token . '"%']);
    foreach ($st->fetchAll() as $row) {
        $d = json_decode((string)$row['data'], true);
        if (is_array($d) && hash_equals((string)($d['token'] ?? ''), $token)) {
            $row['record'] = $d;
            return $row;
        }
    }
    return null;
}

/**
 * Guarda una confirmación ya validada. Se actualiza en vez de duplicarse si es de una invitación
 * o si llega con el token de edición de una respuesta anterior (enlace general).
 */
function boda_rsvp_save(array $record, ?array $inv, string $editToken = ''): array
{
    $pdo = db();
    $attending = count(array_filter($record['guests'], static fn($g) => $g['asistencia'] !== 'no'));
    $now = gmdate('c');
    $pdo->beginTransaction();
    try {
        $existing = null;
        if ($inv) {
            $st = $pdo->prepare('SELECT id, created_at FROM rsvp2 WHERE invitation_id = ?');
            $st->execute([(int)$inv['id']]);
            $existing = $st->fetch() ?: null;
        } elseif ($editToken !== '') {
            $existing = boda_rsvp_by_token($editToken);
        }
        $record['token'] = $existing && !$inv ? $editToken : ($inv ? '' : bin2hex(random_bytes(12)));
        if ($existing) {
            $record['id'] = $existing['id'];
            $record['createdAt'] = $existing['created_at'];
            $record['updatedAt'] = $now;
            $pdo->prepare('UPDATE rsvp2 SET updated_at = ?, attending_count = ?, data = ?, ip = ? WHERE id = ?')
                ->execute([$now, $attending, json_encode($record, JSON_UNESCAPED_UNICODE), client_ip(), $existing['id']]);
        } else {
            $record['updatedAt'] = $now;
            $pdo->prepare('INSERT INTO rsvp2 (id, invitation_id, created_at, updated_at, attending_count, data, ip) VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([$record['id'], $inv ? (int)$inv['id'] : null, $now, $now, $attending, json_encode($record, JSON_UNESCAPED_UNICODE), client_ip()]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    return ['id' => $record['id'], 'updated' => (bool)$existing, 'record' => $record, 'token' => $record['token']];
}

/** Todas las confirmaciones v2, con la invitación (si la hay). */
function boda_rsvp_all(): array
{
    $rows = db()->query(
        'SELECT r.*, i.label AS invitation_label, i.code AS invitation_code
         FROM rsvp2 r LEFT JOIN invitations i ON i.id = r.invitation_id
         ORDER BY r.updated_at DESC'
    )->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $data = json_decode((string)$r['data'], true);
        if (!is_array($data)) {
            continue;
        }
        $data['_id'] = $r['id'];
        $data['_label'] = $r['invitation_label'] ?: null;
        $data['_code'] = $r['invitation_code'] ?: null;
        $data['_updated'] = $r['updated_at'];
        $out[] = $data;
    }
    return $out;
}

/* ---------------- Copia de seguridad diaria ---------------- */

/** En la primera escritura de cada día copia la base de datos a data/backups/ (guarda 30). */
function boda_backup_daily(): void
{
    try {
        $dir = data_dir() . '/backups';
        if (!is_dir($dir)) {
            mkdir($dir, 0750, true);
        }
        $file = $dir . '/wedding-' . gmdate('Y-m-d') . '.sqlite';
        if (is_file($file)) {
            return;
        }
        $src = data_dir() . '/wedding.sqlite';
        try {
            db()->exec('VACUUM INTO ' . db()->quote($file));
        } catch (Throwable $e) {
            @copy($src, $file);
        }
        @chmod($file, 0640);
        foreach (['state.json', 'photos.json'] as $f) {
            $p = data_dir() . '/propuesta/' . $f;
            if (is_file($p)) {
                @copy($p, $dir . '/' . gmdate('Y-m-d') . '-' . $f);
            }
        }
        $all = glob($dir . '/*') ?: [];
        sort($all);
        $old = array_filter($all, static fn($f) => filemtime($f) < time() - 30 * 86400);
        foreach ($old as $f) {
            @unlink($f);
        }
    } catch (Throwable $e) {
        // la copia nunca debe romper una confirmación
    }
}

/* ---------------- Aviso por email ---------------- */

function boda_notify(array $record, ?array $inv, bool $updated): void
{
    $to = trim(boda_notify_to());
    if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return;
    }
    $who = $inv ? (string)$inv['label'] : trim($record['guests'][0]['nombre'] . ' ' . $record['guests'][0]['apellido']);
    $vienen = array_values(array_filter($record['guests'], static fn($g) => $g['asistencia'] !== 'no'));
    $estado = $vienen ? count($vienen) . (count($vienen) === 1 ? ' viene' : ' vienen') : 'no vienen';
    $subject = ($updated ? '[Boda] Cambio: ' : '[Boda] ') . $who . ' — ' . $estado;

    $lines = [($updated ? 'Han cambiado su respuesta: ' : 'Nueva confirmación: ') . $who, ''];
    foreach ($record['guests'] as $g) {
        $l = '- ' . trim($g['nombre'] . ' ' . $g['apellido']) . ': ' . (RSVP2_LABELS[$g['asistencia']] ?? $g['asistencia']);
        if ($g['infantil']) {
            $l .= ' · menú infantil';
        }
        if ($g['dieta'] !== '') {
            $l .= ' · dieta: ' . $g['dieta'];
        }
        $lines[] = $l;
    }
    if (!empty($record['bus'])) {
        $lines[] = 'Autobús: ' . (RSVP2_BUS_LABELS[$record['bus']] ?? $record['bus']);
    }
    if ($record['cancion'] !== '') {
        $lines[] = 'Canción: ' . $record['cancion'];
    }
    if ($record['comentarios'] !== '') {
        $lines[] = '';
        $lines[] = 'Mensaje: ' . $record['comentarios'];
    }
    $lines[] = '';
    $lines[] = 'Todas las respuestas: https://mispapassecasan.es/admin/rsvps.php';

    $headers = implode("\r\n", [
        'From: Web de la boda <noreply@mispapassecasan.es>',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    $ok = @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', implode("\n", $lines), $headers, '-fnoreply@mispapassecasan.es');
    @file_put_contents(data_dir() . '/mail.log', gmdate('c') . ' ' . ($ok ? 'OK' : 'FALLO') . ' ' . $to . ' ' . $subject . "\n", FILE_APPEND | LOCK_EX);
}
