<?php
/**
 * Contenido público de la web (lo que Fran y Bea eligen en /propuesta/).
 *   GET /api/site.php            → JSON (solo campos públicos)
 *   GET /api/site.php?photo=ID   → imagen (solo roles portada, galería, mapa y dibujo)
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/boda.php';

header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_respond(405, ['ok' => false, 'error' => 'Método no permitido']);
}

$photo = (string)($_GET['photo'] ?? '');
if ($photo !== '') {
    if (!preg_match('/^[a-f0-9]{16}$/', $photo)) {
        json_respond(400, ['ok' => false, 'error' => 'Foto no válida']);
    }
    $p = boda_public_photo_path($photo);
    if (!$p) {
        json_respond(404, ['ok' => false, 'error' => 'No existe esa foto']);
    }
    $etag = '"' . $photo . '-' . filemtime($p['path']) . '"';
    header('ETag: ' . $etag);
    header('Cache-Control: public, max-age=86400');
    if (trim((string)($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
        http_response_code(304);
        exit;
    }
    header('Content-Type: ' . $p['mime']);
    header('Content-Length: ' . filesize($p['path']));
    readfile($p['path']);
    exit;
}

header('Cache-Control: no-cache');
json_respond(200, ['ok' => true, 'site' => boda_public_site()]);
