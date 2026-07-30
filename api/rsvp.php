<?php
/**
 * RSVP endpoint — POST JSON → wedding.sqlite (o JSON fallback).
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/db.php';
require_once __DIR__ . '/lib/rate_limit.php';

header('Content-Type: application/json; charset=utf-8');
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

$body = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($body)) {
    json_respond(400, ['ok' => false, 'error' => 'JSON inválido']);
}

if (!empty($body['website'])) {
    json_respond(200, ['ok' => true]);
}

if (!rate_limit_ok('rsvp', 8, 3600)) {
    json_respond(429, ['ok' => false, 'error' => 'Demasiados intentos. Prueba más tarde.']);
}

$name = trim((string)($body['name'] ?? ''));
$email = trim((string)($body['email'] ?? ''));
$attending = !empty($body['attending']);
$guests = (int)($body['guests'] ?? 1);
$allergies = trim((string)($body['allergies'] ?? ''));
$song = trim((string)($body['song'] ?? ''));
$message = trim((string)($body['message'] ?? ''));

if ($name === '' || mb_strlen($name) > 120) {
    json_respond(400, ['ok' => false, 'error' => 'Nombre no válido']);
}
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 180) {
    json_respond(400, ['ok' => false, 'error' => 'Email no válido']);
}
if ($guests < 1 || $guests > 10) {
    json_respond(400, ['ok' => false, 'error' => 'Número de personas no válido']);
}
if (mb_strlen($allergies) > 300 || mb_strlen($song) > 200 || mb_strlen($message) > 1000) {
    json_respond(400, ['ok' => false, 'error' => 'Texto demasiado largo']);
}

$record = [
    'id' => bin2hex(random_bytes(8)),
    'created_at' => gmdate('c'),
    'ip' => client_ip(),
    'name' => $name,
    'email' => $email,
    'attending' => $attending,
    'guests' => $guests,
    'allergies' => $allergies,
    'song' => $song,
    'message' => $message,
];

$saved = false;
try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'INSERT INTO rsvps (id, created_at, ip, name, email, attending, guests, allergies, song, message)
         VALUES (:id, :created_at, :ip, :name, :email, :attending, :guests, :allergies, :song, :message)'
    );
    $stmt->execute([
        ':id' => $record['id'],
        ':created_at' => $record['created_at'],
        ':ip' => $record['ip'],
        ':name' => $record['name'],
        ':email' => $record['email'],
        ':attending' => $record['attending'] ? 1 : 0,
        ':guests' => $record['guests'],
        ':allergies' => $record['allergies'],
        ':song' => $record['song'],
        ':message' => $record['message'],
    ]);
    $saved = true;
} catch (Throwable $e) {
    $saved = rsvp_json_append($record);
}

if (!$saved) {
    json_respond(500, ['ok' => false, 'error' => 'No se pudo guardar']);
}

$notify = getenv('RSVP_NOTIFY_EMAIL') ?: '';
if ($notify !== '' && filter_var($notify, FILTER_VALIDATE_EMAIL)) {
    $subject = '[RSVP] ' . ($attending ? 'Sí' : 'No') . ' — ' . $name;
    $bodyMail = "Nombre: $name\nEmail: $email\nAsiste: " . ($attending ? 'sí' : 'no') .
        "\nPersonas: $guests\nAlergias: $allergies\nCanción: $song\nMensaje: $message\n";
    @mail($notify, $subject, $bodyMail, 'Content-Type: text/plain; charset=UTF-8');
}

json_respond(200, ['ok' => true, 'id' => $record['id']]);
