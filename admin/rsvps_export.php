<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once dirname(__DIR__) . '/api/lib/db.php';

admin_require_login();
$rows = rsvp_list_all();

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="rsvps-' . gmdate('Y-m-d') . '.csv"');
header('X-Content-Type-Options: nosniff');

$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF"); // BOM Excel
fputcsv($out, ['created_at', 'name', 'email', 'attending', 'guests', 'allergies', 'song', 'message', 'id'], ';');
foreach ($rows as $r) {
    fputcsv($out, [
        $r['created_at'] ?? '',
        $r['name'] ?? '',
        $r['email'] ?? '',
        !empty($r['attending']) ? 'yes' : 'no',
        (int)($r['guests'] ?? 1),
        $r['allergies'] ?? '',
        $r['song'] ?? '',
        $r['message'] ?? '',
        $r['id'] ?? '',
    ], ';');
}
fclose($out);
exit;
