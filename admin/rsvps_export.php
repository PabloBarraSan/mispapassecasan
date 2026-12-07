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
fputcsv($out, ['Invitación', 'Nombre', 'Apellido', 'Asistencia', 'Ceremonia', 'Banquete', 'Menú infantil', 'Alergias / dieta', 'Autobús', 'Canción', 'Mensaje', 'Actualizado'], ';');
foreach ($rows as $r) {
    foreach ($r['guests'] as $g) {
        $a = $g['asistencia'];
        fputcsv($out, [
            $r['_label'] ?? 'Sin invitación',
            $g['nombre'],
            $g['apellido'],
            RSVP2_LABELS[$a] ?? $a,
            in_array($a, ['todo', 'ceremonia'], true) ? 'Sí' : 'No',
            in_array($a, ['todo', 'banquete'], true) ? 'Sí' : 'No',
            $g['infantil'] ? 'Sí' : 'No',
            $g['dieta'],
            $a === 'no' ? '' : (RSVP2_BUS_LABELS[$r['bus'] ?? ''] ?? ''),
            $r['cancion'],
            $r['comentarios'],
            $r['_updated'],
        ], ';');
    }
}
fclose($out);
exit;
