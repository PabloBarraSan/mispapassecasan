<?php
/**
 * Public list of approved guest photos.
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/db.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=60');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_respond(405, ['ok' => false, 'error' => 'Método no permitido']);
}

try {
    $pdo = db();
    $rows = $pdo->query(
        'SELECT id, guest_name, caption, filename, created_at
         FROM photos WHERE approved = 1
         ORDER BY created_at DESC LIMIT 100'
    )->fetchAll();
} catch (Throwable $e) {
    json_respond(200, ['ok' => true, 'photos' => []]);
}

$photos = array_map(static function ($r) {
    return [
        'id' => $r['id'],
        'guest_name' => $r['guest_name'],
        'caption' => $r['caption'],
        'url' => '/uploads/' . basename($r['filename']),
        'created_at' => $r['created_at'],
    ];
}, $rows);

json_respond(200, ['ok' => true, 'photos' => $photos]);
