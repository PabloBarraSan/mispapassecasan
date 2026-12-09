<?php
/**
 * Confirmación de asistencia (v2: varias personas por respuesta).
 *   POST /api/rsvp.php  JSON:
 *   { code?, edit?, titular:{nombre, apellido}, asistencia:"todo|ceremonia|banquete|no", acompanantes:int,
 *     infantil:int, dieta, bus_ida:int, bus_vuelta:int, cancion?, comentarios?, website (honeypot) }
 *   (detalle del modelo en lib/rsvp_v2.php)
 * Con `code` (enlace de invitación) hay una sola respuesta por invitación: se puede cambiar.
 */
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/boda.php';
require_once __DIR__ . '/lib/rate_limit.php';

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

// GET ?edit=TOKEN → la respuesta guardada en este móvil, para enseñarla y poder cambiarla
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['edit'])) {
    $row = boda_rsvp_by_token((string)$_GET['edit']);
    if (!$row) {
        json_respond(404, ['ok' => false, 'error' => 'No encontramos esa respuesta']);
    }
    $d = $row['record'];
    json_respond(200, ['ok' => true, 'response' => rsvp2_response_out($d, $row['updated_at'])]);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_respond(405, ['ok' => false, 'error' => 'Método no permitido']);
}

$raw = file_get_contents('php://input') ?: '';
if (strlen($raw) > 20000) {
    json_respond(413, ['ok' => false, 'error' => 'Demasiados datos']);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    json_respond(400, ['ok' => false, 'error' => 'Datos no válidos']);
}
if (!empty($body['website'])) {
    json_respond(200, ['ok' => true]);
}

$code = strtolower(trim((string)($body['code'] ?? '')));
$inv = null;
if ($code !== '') {
    $inv = boda_invitation_by_code($code);
    if (!$inv) {
        json_respond(404, ['ok' => false, 'error' => 'No encontramos esta invitación. Revisa el enlace.']);
    }
    if (!rate_limit_ok('rsvp-inv', 30, 3600)) {
        json_respond(429, ['ok' => false, 'error' => 'Demasiados intentos. Prueba más tarde.']);
    }
} elseif (!rate_limit_ok('rsvp', 8, 3600)) {
    json_respond(429, ['ok' => false, 'error' => 'Demasiados intentos. Prueba más tarde.']);
}

[$record, $errors] = rsvp2_validate($body, boda_rsvp_opts());
if ($record === null) {
    json_respond(422, ['ok' => false, 'error' => 'Revisa los campos marcados', 'fields' => $errors]);
}
if ($inv && rsvp2_party($record)['vienen'] > (int)$inv['max_guests']) {
    json_respond(422, ['ok' => false, 'error' => 'Vuestra invitación es para ' . (int)$inv['max_guests'] . ' personas', 'fields' => ['acompanantes' => 'Como máximo ' . ((int)$inv['max_guests'] - 1) . ' acompañantes']]);
}

try {
    $saved = boda_rsvp_save($record, $inv, $inv ? '' : strtolower(trim((string)($body['edit'] ?? ''))));
} catch (Throwable $e) {
    json_respond(500, ['ok' => false, 'error' => 'No se pudo guardar. Inténtalo de nuevo en un momento.']);
}

// Primero la respuesta al invitado; la copia diaria y el aviso por email, después
json_respond_and_continue(200, ['ok' => true, 'id' => $saved['id'], 'updated' => $saved['updated'], 'edit' => $saved['token']]);
boda_backup_daily();
boda_notify($saved['record'], $inv, $saved['updated']);
