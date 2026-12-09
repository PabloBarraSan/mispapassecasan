<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once dirname(__DIR__) . '/api/lib/boda.php';

admin_require_login();
$rows = boda_rsvp_all();

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="confirmaciones-boda-' . gmdate('Y-m-d') . '.csv"');
header('X-Content-Type-Options: nosniff');

$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF"); // BOM para que Excel lea bien los acentos
fputcsv($out, ['Invitación', 'Titular', 'Asistencia', 'Personas que vienen', 'Acompañantes', 'Ceremonia', 'Banquete', 'Menús infantiles', 'Alergias / dieta', 'Autobús ida', 'Autobús vuelta', 'Canción', 'Mensaje', 'Actualizado'], ';');
// Una fila por respuesta (el titular confirma por todo su grupo); los registros antiguos se calculan con rsvp2_party()
foreach ($rows as $r) {
    $p = rsvp2_party($r);
    fputcsv($out, [
        $r['_label'] ?? 'Sin invitación',
        $p['titular'],
        RSVP2_LABELS[$p['asistencia']] ?? $p['asistencia'],
        $p['vienen'],
        $p['acompanantes'],
        $p['ceremonia'],
        $p['banquete'],
        $p['infantil'],
        $p['dieta'],
        $p['vienen'] ? $p['bus_ida'] : '',
        $p['vienen'] ? $p['bus_vuelta'] : '',
        $r['cancion'],
        $r['comentarios'],
        $r['_updated'],
    ], ';');
}
fclose($out);
exit;
