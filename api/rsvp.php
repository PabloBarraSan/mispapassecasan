<?php
/**
 * RSVP endpoint for mispapassecasan.es
 * POST JSON → valida, anti-spam, guarda en SQLite (o JSON fallback).
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
    exit;
}

function respond(int $code, array $payload): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function clientIp(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

/** Rate limit simple: max 8 envíos / IP / hora (archivo en data/). */
function rateLimitOk(string $dir, string $ip): bool
{
    $file = $dir . '/rate_limit.json';
    $now = time();
    $window = 3600;
    $max = 8;
    $data = [];
    if (is_file($file)) {
        $raw = file_get_contents($file);
        $data = json_decode($raw ?: '{}', true) ?: [];
    }
    $bucket = $data[$ip] ?? [];
    $bucket = array_values(array_filter($bucket, static fn($t) => ($now - (int)$t) < $window));
    if (count($bucket) >= $max) {
        return false;
    }
    $bucket[] = $now;
    $data[$ip] = $bucket;
    // Limpia IPs viejas
    foreach ($data as $k => $times) {
        $filtered = array_values(array_filter($times, static fn($t) => ($now - (int)$t) < $window));
        if ($filtered === []) {
            unset($data[$k]);
        } else {
            $data[$k] = $filtered;
        }
    }
    file_put_contents($file, json_encode($data), LOCK_EX);
    return true;
}

$root = dirname(__DIR__);
$dataDir = $root . '/data';
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0750, true);
}

$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '', true);
if (!is_array($body)) {
    respond(400, ['ok' => false, 'error' => 'JSON inválido']);
}

// Honeypot
if (!empty($body['website'])) {
    respond(200, ['ok' => true]); // silencio para bots
}

$ip = clientIp();
if (!rateLimitOk($dataDir, $ip)) {
    respond(429, ['ok' => false, 'error' => 'Demasiados intentos. Prueba más tarde.']);
}

$name = trim((string)($body['name'] ?? ''));
$email = trim((string)($body['email'] ?? ''));
$attending = !empty($body['attending']);
$guests = (int)($body['guests'] ?? 1);
$allergies = trim((string)($body['allergies'] ?? ''));
$song = trim((string)($body['song'] ?? ''));
$message = trim((string)($body['message'] ?? ''));

if ($name === '' || mb_strlen($name) > 120) {
    respond(400, ['ok' => false, 'error' => 'Nombre no válido']);
}
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 180) {
    respond(400, ['ok' => false, 'error' => 'Email no válido']);
}
if ($guests < 1 || $guests > 10) {
    respond(400, ['ok' => false, 'error' => 'Número de personas no válido']);
}
if (mb_strlen($allergies) > 300 || mb_strlen($song) > 200 || mb_strlen($message) > 1000) {
    respond(400, ['ok' => false, 'error' => 'Texto demasiado largo']);
}

$record = [
    'id' => bin2hex(random_bytes(8)),
    'created_at' => gmdate('c'),
    'ip' => $ip,
    'name' => $name,
    'email' => $email,
    'attending' => $attending,
    'guests' => $guests,
    'allergies' => $allergies,
    'song' => $song,
    'message' => $message,
];

$saved = false;

if (extension_loaded('pdo_sqlite')) {
    try {
        $dbPath = $dataDir . '/rsvps.sqlite';
        $pdo = new PDO('sqlite:' . $dbPath, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS rsvps (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                ip TEXT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                attending INTEGER NOT NULL,
                guests INTEGER NOT NULL,
                allergies TEXT,
                song TEXT,
                message TEXT
            )'
        );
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
        @chmod($dbPath, 0640);
        $saved = true;
    } catch (Throwable $e) {
        $saved = false;
    }
}

if (!$saved) {
    $jsonPath = $dataDir . '/rsvps.json';
    $fp = fopen($jsonPath, 'c+');
    if ($fp === false) {
        respond(500, ['ok' => false, 'error' => 'No se pudo guardar']);
    }
    try {
        if (!flock($fp, LOCK_EX)) {
            respond(500, ['ok' => false, 'error' => 'No se pudo guardar']);
        }
        $size = filesize($jsonPath);
        $existing = [];
        if ($size > 0) {
            $contents = fread($fp, $size);
            $existing = json_decode($contents ?: '[]', true) ?: [];
        }
        $existing[] = $record;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($existing, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        fflush($fp);
        flock($fp, LOCK_UN);
        @chmod($jsonPath, 0640);
        $saved = true;
    } finally {
        fclose($fp);
    }
}

if (!$saved) {
    respond(500, ['ok' => false, 'error' => 'No se pudo guardar']);
}

// Aviso opcional por email (configura notify en el servidor o descomenta)
$notify = getenv('RSVP_NOTIFY_EMAIL') ?: '';
if ($notify !== '' && filter_var($notify, FILTER_VALIDATE_EMAIL)) {
    $subject = '[RSVP] ' . ($attending ? 'Sí' : 'No') . ' — ' . $name;
    $bodyMail = "Nombre: $name\nEmail: $email\nAsiste: " . ($attending ? 'sí' : 'no') .
        "\nPersonas: $guests\nAlergias: $allergies\nCanción: $song\nMensaje: $message\n";
    @mail($notify, $subject, $bodyMail, 'Content-Type: text/plain; charset=UTF-8');
}

respond(200, ['ok' => true, 'id' => $record['id']]);
