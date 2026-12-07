<?php
/**
 * API privada de la propuesta de diseño (/propuesta/).
 * Acceso solo con la clave secreta (cabecera X-Propuesta-Key).
 * En el repo (público) solo está el SHA-256 de la clave; la clave va en el
 * fragmento #k=… del enlace que se envía a Fran y Bea.
 *
 * Datos en data/propuesta/ (bloqueado por data/.htaccess):
 *   state.json   elección de estilo + datos de la boda
 *   photos.json  metadatos de las fotos
 *   photos/      ficheros de imagen
 */
declare(strict_types=1);

require_once dirname(__DIR__) . '/api/lib/bootstrap.php';

const PROPUESTA_KEY_SHA256 = '6905ca3178788c2279c5889f98d59bfb82740ac0048eff1355e0c6f07eb8bd45';
const PROPUESTA_MAX_PHOTOS = 60;
const PROPUESTA_MAX_TOTAL = 300 * 1024 * 1024;
const PROPUESTA_MAX_STATE = 32 * 1024;

header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

$key = (string)($_SERVER['HTTP_X_PROPUESTA_KEY'] ?? '');
if ($key === '' || !hash_equals(PROPUESTA_KEY_SHA256, hash('sha256', $key))) {
    json_respond(403, ['ok' => false, 'error' => 'Enlace no válido']);
}

function p_dir(): string
{
    $dir = data_dir() . '/propuesta';
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    if (!is_dir($dir . '/photos')) {
        mkdir($dir . '/photos', 0750, true);
    }
    return $dir;
}

/** Lee y escribe un JSON bajo bloqueo exclusivo. $fn recibe el valor y devuelve el nuevo. */
function p_locked(string $name, callable $fn)
{
    $path = p_dir() . '/' . $name;
    $fp = fopen($path, 'c+');
    if ($fp === false) {
        json_respond(500, ['ok' => false, 'error' => 'No se pudo abrir el almacén']);
    }
    try {
        flock($fp, LOCK_EX);
        $raw = stream_get_contents($fp);
        $value = json_decode($raw ?: 'null', true);
        $result = $fn($value);
        if (array_key_exists('write', $result)) {
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode($result['write'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
            fflush($fp);
        }
        flock($fp, LOCK_UN);
        @chmod($path, 0640);
        return $result['return'] ?? null;
    } finally {
        fclose($fp);
    }
}

function p_read(string $name)
{
    return p_locked($name, static fn($v) => ['return' => $v]);
}

function p_ini_bytes(string $v): int
{
    $v = trim($v);
    if ($v === '') {
        return 0;
    }
    $n = (int)$v;
    switch (strtolower(substr($v, -1))) {
        case 'g': $n *= 1024;
        // no break
        case 'm': $n *= 1024;
        // no break
        case 'k': $n *= 1024;
    }
    return $n;
}

function p_max_upload(): int
{
    $limits = array_filter([
        p_ini_bytes((string)ini_get('upload_max_filesize')),
        p_ini_bytes((string)ini_get('post_max_size')),
        12 * 1024 * 1024,
    ]);
    return (int)min($limits);
}

function p_body(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if (strlen($raw) > PROPUESTA_MAX_STATE * 2) {
        json_respond(413, ['ok' => false, 'error' => 'Demasiados datos']);
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        json_respond(400, ['ok' => false, 'error' => 'JSON no válido']);
    }
    return $data;
}

function p_photos(): array
{
    $list = p_read('photos.json');
    return is_array($list) ? array_values($list) : [];
}

function p_clean_text($v, int $max): string
{
    return mb_substr(trim((string)$v), 0, $max);
}

$action = (string)($_GET['a'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'status' && $method === 'GET') {
    require_once dirname(__DIR__) . '/api/lib/rsvp_v2.php';
    $tests = p_read('rsvp_test.json');
    $tests = is_array($tests) ? array_values($tests) : [];
    json_respond(200, [
        'ok' => true,
        'maxUpload' => p_max_upload(),
        'state' => p_read('state.json'),
        'photos' => p_photos(),
        'rsvpTests' => array_reverse($tests),
        'rsvpCounts' => rsvp2_counts($tests),
    ]);
}

if ($action === 'photo' && $method === 'GET') {
    $id = (string)($_GET['id'] ?? '');
    if (!preg_match('/^[a-f0-9]{16}$/', $id)) {
        json_respond(400, ['ok' => false, 'error' => 'Foto no válida']);
    }
    foreach (p_photos() as $p) {
        if ($p['id'] === $id) {
            $path = p_dir() . '/photos/' . $p['filename'];
            if (!is_file($path)) {
                break;
            }
            header('Content-Type: ' . $p['mime']);
            header('Content-Length: ' . filesize($path));
            header('Content-Disposition: inline; filename="' . $p['filename'] . '"');
            readfile($path);
            exit;
        }
    }
    json_respond(404, ['ok' => false, 'error' => 'No existe esa foto']);
}

if ($method !== 'POST') {
    json_respond(405, ['ok' => false, 'error' => 'Método no permitido']);
}

if ($action === 'save') {
    $body = p_body();
    $state = $body['state'] ?? null;
    if (!is_array($state)) {
        json_respond(400, ['ok' => false, 'error' => 'Falta la elección']);
    }
    $encoded = json_encode($state, JSON_UNESCAPED_UNICODE);
    if ($encoded === false || strlen($encoded) > PROPUESTA_MAX_STATE) {
        json_respond(413, ['ok' => false, 'error' => 'Demasiados datos']);
    }
    $state['savedAt'] = gmdate('c');
    p_locked('state.json', static fn($old) => ['write' => $state]);
    json_respond(200, ['ok' => true, 'savedAt' => $state['savedAt']]);
}

if ($action === 'upload') {
    if (empty($_FILES['photo']) || !is_array($_FILES['photo'])) {
        json_respond(400, ['ok' => false, 'error' => 'Falta la foto (¿pesa demasiado?)']);
    }
    $file = $_FILES['photo'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $tooBig = in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
        json_respond(400, ['ok' => false, 'error' => $tooBig ? 'La foto pesa demasiado' : 'Error al subir el archivo']);
    }
    $tmp = (string)$file['tmp_name'];
    if (!is_uploaded_file($tmp)) {
        json_respond(400, ['ok' => false, 'error' => 'Archivo no válido']);
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmp) ?: '';
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($allowed[$mime]) || @getimagesize($tmp) === false) {
        json_respond(400, ['ok' => false, 'error' => 'Solo fotos JPG, PNG o WebP']);
    }
    $info = getimagesize($tmp);
    $size = (int)filesize($tmp);
    $id = bin2hex(random_bytes(8));
    $filename = $id . '.' . $allowed[$mime];
    $original = p_clean_text(basename((string)($file['name'] ?? '')), 120);

    $photo = p_locked('photos.json', static function ($list) use ($id, $filename, $mime, $size, $info, $original, $tmp) {
        $list = is_array($list) ? array_values($list) : [];
        if (count($list) >= PROPUESTA_MAX_PHOTOS) {
            json_respond(400, ['ok' => false, 'error' => 'Máximo ' . PROPUESTA_MAX_PHOTOS . ' fotos. Borra alguna antes.']);
        }
        $total = array_sum(array_map(static fn($p) => (int)$p['size'], $list));
        if ($total + $size > PROPUESTA_MAX_TOTAL) {
            json_respond(400, ['ok' => false, 'error' => 'No queda espacio. Borra alguna foto.']);
        }
        $dest = p_dir() . '/photos/' . $filename;
        if (!move_uploaded_file($tmp, $dest)) {
            json_respond(500, ['ok' => false, 'error' => 'No se pudo guardar la foto']);
        }
        @chmod($dest, 0640);
        $hasCover = false;
        foreach ($list as $p) {
            if (($p['role'] ?? '') === 'portada') {
                $hasCover = true;
            }
        }
        $photo = [
            'id' => $id,
            'filename' => $filename,
            'mime' => $mime,
            'size' => $size,
            'width' => (int)$info[0],
            'height' => (int)$info[1],
            'original' => $original,
            'caption' => '',
            'role' => $hasCover ? 'galeria' : 'portada',
            'createdAt' => gmdate('c'),
        ];
        $list[] = $photo;
        return ['write' => $list, 'return' => $photo];
    });
    json_respond(200, ['ok' => true, 'photo' => $photo]);
}

if ($action === 'photo_update' || $action === 'photo_delete') {
    $body = p_body();
    $id = (string)($body['id'] ?? '');
    if (!preg_match('/^[a-f0-9]{16}$/', $id)) {
        json_respond(400, ['ok' => false, 'error' => 'Foto no válida']);
    }
    $roles = ['portada', 'galeria', 'dibujo', 'mapa', 'descartada'];
    $photos = p_locked('photos.json', static function ($list) use ($id, $body, $action, $roles) {
        $list = is_array($list) ? array_values($list) : [];
        $found = false;
        $out = [];
        foreach ($list as $p) {
            if ($p['id'] !== $id) {
                $out[] = $p;
                continue;
            }
            $found = true;
            if ($action === 'photo_delete') {
                @unlink(p_dir() . '/photos/' . $p['filename']);
                continue;
            }
            if (array_key_exists('caption', $body)) {
                $p['caption'] = p_clean_text($body['caption'], 160);
            }
            if (isset($body['role']) && in_array($body['role'], $roles, true)) {
                $p['role'] = $body['role'];
            }
            $out[] = $p;
        }
        if (!$found) {
            json_respond(404, ['ok' => false, 'error' => 'No existe esa foto']);
        }
        // Solo una portada: si esta pasa a portada, la anterior vuelve a galería
        if ($action === 'photo_update' && ($body['role'] ?? '') === 'portada') {
            foreach ($out as &$p) {
                if ($p['id'] !== $id && $p['role'] === 'portada') {
                    $p['role'] = 'galeria';
                }
            }
            unset($p);
        }
        return ['write' => $out, 'return' => $out];
    });
    json_respond(200, ['ok' => true, 'photos' => $photos]);
}

/* ---------- Formulario de confirmación en modo prueba ---------- */

if ($action === 'rsvp_test') {
    require_once dirname(__DIR__) . '/api/lib/rsvp_v2.php';
    $body = p_body();
    if (!empty($body['website'])) {
        json_respond(200, ['ok' => true]);
    }
    $state = p_read('state.json');
    $cfg = is_array($state) && is_array($state['rsvp'] ?? null) ? $state['rsvp'] : [];
    [$record, $errors] = rsvp2_validate($body, [
        'split' => $cfg['split'] ?? true,
        'bus' => $cfg['bus'] ?? false,
    ]);
    if ($record === null) {
        json_respond(422, ['ok' => false, 'error' => 'Revisa los campos marcados', 'fields' => $errors]);
    }
    p_locked('rsvp_test.json', static function ($list) use ($record) {
        $list = is_array($list) ? array_values($list) : [];
        if (count($list) >= 200) {
            json_respond(400, ['ok' => false, 'error' => 'Ya hay 200 respuestas de prueba. Borradlas desde la propuesta.']);
        }
        $list[] = $record;
        return ['write' => $list];
    });
    json_respond(200, ['ok' => true, 'id' => $record['id']]);
}

if ($action === 'rsvp_clear') {
    p_locked('rsvp_test.json', static fn($l) => ['write' => []]);
    json_respond(200, ['ok' => true]);
}

json_respond(400, ['ok' => false, 'error' => 'Acción no válida']);
