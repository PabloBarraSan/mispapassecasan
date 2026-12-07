<?php
/**
 * Datos de una invitación por su código (enlace /i/{code}).
 *   GET /api/invite.php?code=garcia-7k2p
 * Devuelve el nombre del grupo, las plazas, los nombres y la respuesta ya dada (para poder cambiarla).
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/boda.php';
require_once __DIR__ . '/lib/rate_limit.php';

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_respond(405, ['ok' => false, 'error' => 'Método no permitido']);
}

$code = strtolower(trim((string)($_GET['code'] ?? '')));
$inv = boda_invitation_by_code($code);
if (!$inv) {
    // Solo los fallos cuentan para el límite: así nadie puede ir probando códigos
    if (!rate_limit_ok('invite-miss', 20, 3600)) {
        json_respond(429, ['ok' => false, 'error' => 'Demasiados intentos. Prueba más tarde.']);
    }
    json_respond(404, ['ok' => false, 'error' => 'No encontramos esta invitación. Revisa el enlace.']);
}

$pdo = db();
if (empty($inv['opened_at'])) {
    $pdo->prepare('UPDATE invitations SET opened_at = ? WHERE id = ?')->execute([gmdate('c'), (int)$inv['id']]);
}
$st = $pdo->prepare('SELECT data, updated_at FROM rsvp2 WHERE invitation_id = ?');
$st->execute([(int)$inv['id']]);
$row = $st->fetch();
$response = null;
if ($row) {
    $d = json_decode((string)$row['data'], true) ?: [];
    $response = [
        'guests' => $d['guests'] ?? [],
        'bus' => $d['bus'] ?? null,
        'cancion' => $d['cancion'] ?? '',
        'comentarios' => $d['comentarios'] ?? '',
        'updatedAt' => $row['updated_at'],
    ];
}

json_respond(200, [
    'ok' => true,
    'invitation' => [
        'code' => $inv['code'],
        'label' => $inv['label'],
        'max' => (int)$inv['max_guests'],
        'names' => json_decode((string)$inv['names'], true) ?: [],
    ],
    'response' => $response,
]);
