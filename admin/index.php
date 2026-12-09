<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';
require_once dirname(__DIR__) . '/api/lib/boda.php';

admin_require_login();

$flash = '';
$flashErr = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!admin_csrf_check($_POST['csrf'] ?? null)) {
        $flashErr = 'La sesión ha caducado. Recarga la página e inténtalo de nuevo.';
    } else {
        $raw = trim((string)($_POST['notify_to'] ?? ''));
        $list = boda_notify_list($raw);
        $bad = array_filter(preg_split('/[\s,;]+/', $raw, -1, PREG_SPLIT_NO_EMPTY) ?: [], static fn($e) => !filter_var($e, FILTER_VALIDATE_EMAIL));
        if ($bad) {
            $flashErr = 'Este email no parece correcto: ' . implode(', ', $bad);
        } else {
            $cfg = boda_config();
            $cfg['notify_to'] = implode(', ', $list);
            boda_config_save($cfg);
            $flash = !$list ? 'Avisos por email desactivados.' : 'Guardado: los avisos llegarán a ' . implode(' y ', $list) . '.';
        }
    }
}

$c = rsvp2_counts(boda_rsvp_all());
$inv = boda_invitations_with_answers();
$sinContestar = count(array_filter($inv, static fn($r) => !$r['rsvp_id']));
$pendingPhotos = 0;
try {
    $pendingPhotos = (int)db()->query('SELECT COUNT(*) FROM photos WHERE approved = 0')->fetchColumn();
} catch (Throwable $e) {
}
$site = boda_public_site();
$deadline = $site['fields']['deadline'] ?? '';
$csrf = admin_csrf_token();

admin_layout_start('Inicio', 'index');
?>
<h1>Hola, Fran y Bea</h1>
<?php if ($flash): ?><div class="msg msg-ok"><?= h($flash) ?></div><?php endif; ?>
<?php if ($flashErr): ?><div class="msg msg-err"><?= h($flashErr) ?></div><?php endif; ?>

<div class="stats">
  <div class="stat"><b><?= (int)$c['vienen'] ?></b><span>Personas vienen</span></div>
  <div class="stat"><b><?= (int)$c['no'] ?></b><span>No pueden</span></div>
  <div class="stat"><b><?= (int)$c['respuestas'] ?></b><span>Respuestas</span></div>
  <div class="stat"><b><?= (int)$pendingPhotos ?></b><span>Fotos por revisar</span></div>
</div>
<?php if ($deadline): ?><p class="muted">Fecha límite para confirmar: <?= h(date('d/m/Y', strtotime($deadline))) ?>.</p><?php endif; ?>

<div class="card" style="margin-top:1rem">
  <p style="margin-top:0">Enlace para mandar a los invitados: <b>https://mispapassecasan.es</b>
    <button class="btn btn-sm btn-ghost" type="button" data-copy="https://mispapassecasan.es">Copiar</button></p>
  <div class="row-actions">
    <a class="btn" href="rsvps.php">Confirmaciones</a>
    <a class="btn btn-ghost" href="rsvps_export.php">Descargar Excel</a>
    <a class="btn btn-ok" href="photos.php">Fotos de invitados<?= $pendingPhotos ? ' (' . $pendingPhotos . ')' : '' ?></a>
  </div>
</div>

<div class="card">
  <h2 style="margin-top:0">Avisos por email</h2>
  <p class="muted">Cada vez que alguien confirma o cambia su respuesta, os llega un email con el detalle.</p>
  <form method="post">
    <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
    <label for="notify_to">Enviar los avisos a <span class="muted">(podéis poner varios, separados por comas)</span></label>
    <input type="text" inputmode="email" autocomplete="off" id="notify_to" name="notify_to" value="<?= h(boda_notify_to()) ?>" placeholder="fran@correo.com, bea@correo.com">
    <button class="btn" type="submit">Guardar</button>
  </form>
</div>

<div class="card">
  <h2 style="margin-top:0">El diseño y los textos</h2>
  <p class="muted">Colores, portada, fotos, programa y datos de la boda se cambian desde vuestro enlace privado de la propuesta (el del primer correo). Lo que cambiéis allí sale al momento en la web.</p>
</div>
<?php
admin_copy_script();
admin_layout_end();
