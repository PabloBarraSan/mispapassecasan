<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';
require_once dirname(__DIR__) . '/api/lib/db.php';

admin_require_login();

$rsvps = rsvp_list_all();
$yes = 0;
$no = 0;
$guests = 0;
foreach ($rsvps as $r) {
    if (!empty($r['attending'])) {
        $yes++;
        $guests += (int)($r['guests'] ?? 1);
    } else {
        $no++;
    }
}

$pendingPhotos = 0;
$approvedPhotos = 0;
try {
    $pdo = db();
    $pendingPhotos = (int)$pdo->query('SELECT COUNT(*) FROM photos WHERE approved = 0')->fetchColumn();
    $approvedPhotos = (int)$pdo->query('SELECT COUNT(*) FROM photos WHERE approved = 1')->fetchColumn();
} catch (Throwable $e) {
    // ignore
}

admin_layout_start('Dashboard', 'index');
?>
<h1>Dashboard</h1>
<p class="muted">Panel privado de la boda. Los invitados no ven esta URL en el menú público.</p>

<div class="stats">
  <div class="stat"><b><?= (int)$yes ?></b><span>Asisten</span></div>
  <div class="stat"><b><?= (int)$guests ?></b><span>Personas (sí)</span></div>
  <div class="stat"><b><?= (int)$no ?></b><span>No asisten</span></div>
  <div class="stat"><b><?= count($rsvps) ?></b><span>RSVPs totales</span></div>
  <div class="stat"><b><?= (int)$pendingPhotos ?></b><span>Fotos pendientes</span></div>
  <div class="stat"><b><?= (int)$approvedPhotos ?></b><span>Fotos aprobadas</span></div>
</div>

<div class="card" style="margin-top:1.25rem">
  <div class="row-actions">
    <a class="btn" href="rsvps.php">Ver confirmaciones</a>
    <a class="btn btn-ghost" href="rsvps_export.php">Descargar CSV</a>
    <a class="btn btn-ok" href="photos.php">Moderar fotos<?= $pendingPhotos ? ' (' . $pendingPhotos . ')' : '' ?></a>
  </div>
</div>
<?php
admin_layout_end();
