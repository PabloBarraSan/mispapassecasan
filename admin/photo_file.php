<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once dirname(__DIR__) . '/api/lib/db.php';
require_once dirname(__DIR__) . '/api/lib/bootstrap.php';

admin_require_login();

$id = preg_replace('/[^a-f0-9]/', '', (string)($_GET['id'] ?? ''));
if ($id === '') {
    http_response_code(404);
    exit('Not found');
}

try {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT filename, approved, mime FROM photos WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
} catch (Throwable $e) {
    http_response_code(500);
    exit('Error');
}

if (!$row) {
    http_response_code(404);
    exit('Not found');
}

$base = basename($row['filename']);
$path = ((int)$row['approved'] === 1)
    ? uploads_dir() . '/' . $base
    : uploads_dir() . '/pending/' . $base;

if (!is_file($path)) {
    http_response_code(404);
    exit('Not found');
}

$mime = $row['mime'] ?: 'application/octet-stream';
header('Content-Type: ' . $mime);
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');
header('Content-Length: ' . filesize($path));
readfile($path);
exit;
