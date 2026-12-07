<?php
/**
 * Guest photo upload — multipart form.
 * Photos stay pending until approved in /admin/photos.php
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/rate_limit.php';

header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_respond(405, ['ok' => false, 'error' => 'Método no permitido']);
}

if (!empty($_POST['website'])) {
    json_respond(200, ['ok' => true]);
}

if (!rate_limit_ok('upload', 60, 3600)) {
    json_respond(429, ['ok' => false, 'error' => 'Demasiadas subidas. Prueba más tarde.']);
}

$guestName = trim((string)($_POST['guest_name'] ?? ''));
$caption = trim((string)($_POST['caption'] ?? ''));

if ($guestName === '' || mb_strlen($guestName) > 80) {
    json_respond(400, ['ok' => false, 'error' => 'Indica tu nombre']);
}
if (mb_strlen($caption) > 200) {
    json_respond(400, ['ok' => false, 'error' => 'Pie de foto demasiado largo']);
}

if (empty($_FILES['photo']) || !is_array($_FILES['photo'])) {
    json_respond(400, ['ok' => false, 'error' => 'Falta la foto']);
}

$file = $_FILES['photo'];
if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    json_respond(400, ['ok' => false, 'error' => 'Error al subir el archivo']);
}

$maxBytes = 5 * 1024 * 1024; // 5 MB
if (($file['size'] ?? 0) <= 0 || $file['size'] > $maxBytes) {
    json_respond(400, ['ok' => false, 'error' => 'La foto debe pesar menos de 5 MB']);
}

$tmp = $file['tmp_name'];
if (!is_uploaded_file($tmp)) {
    json_respond(400, ['ok' => false, 'error' => 'Archivo no válido']);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($tmp) ?: '';
$allowed = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];
if (!isset($allowed[$mime])) {
    json_respond(400, ['ok' => false, 'error' => 'Solo JPG, PNG o WebP']);
}

// Extra safety: getimagesize
$imgInfo = @getimagesize($tmp);
if ($imgInfo === false) {
    json_respond(400, ['ok' => false, 'error' => 'La imagen no es válida']);
}

$id = bin2hex(random_bytes(8));
$ext = $allowed[$mime];
$filename = $id . '.' . $ext;
$pendingDir = uploads_dir() . '/pending';
if (!is_dir($pendingDir)) {
    mkdir($pendingDir, 0750, true);
}
$dest = $pendingDir . '/' . $filename;

if (!move_uploaded_file($tmp, $dest)) {
    json_respond(500, ['ok' => false, 'error' => 'No se pudo guardar la foto']);
}
@chmod($dest, 0640);

try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'INSERT INTO photos (id, created_at, ip, guest_name, caption, filename, original_name, mime, size, approved)
         VALUES (:id, :created_at, :ip, :guest_name, :caption, :filename, :original_name, :mime, :size, 0)'
    );
    $stmt->execute([
        ':id' => $id,
        ':created_at' => gmdate('c'),
        ':ip' => client_ip(),
        ':guest_name' => $guestName,
        ':caption' => $caption,
        ':filename' => $filename,
        ':original_name' => substr((string)($file['name'] ?? ''), 0, 180),
        ':mime' => $mime,
        ':size' => (int)$file['size'],
    ]);
} catch (Throwable $e) {
    @unlink($dest);
    json_respond(500, ['ok' => false, 'error' => 'No se pudo registrar la foto']);
}

json_respond(200, [
    'ok' => true,
    'id' => $id,
    'message' => '¡Gracias! La foto quedará visible cuando Fran y Bea la aprueben.',
]);
