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
    } elseif (($_POST['action'] ?? '') === 'delete') {
        $id = preg_replace('/[^a-f0-9]/', '', (string)($_POST['id'] ?? ''));
        db()->prepare('DELETE FROM rsvp2 WHERE id = ?')->execute([$id]);
        $flash = 'Respuesta borrada. Si era de una invitación, ese grupo vuelve a «sin contestar».';
    }
}

$rows = boda_rsvp_all();
$c = rsvp2_counts($rows);
$pendientes = array_values(array_filter(boda_invitations_with_answers(), static fn($r) => !$r['rsvp_id']));
$plazasPendientes = array_sum(array_map(static fn($r) => (int)$r['max_guests'], $pendientes));
$bus = boda_public_site()['rsvp']['bus'];
$csrf = admin_csrf_token();
$fmt = static function (string $iso): string {
    try {
        return (new DateTime($iso))->setTimezone(new DateTimeZone('Europe/Madrid'))->format('d/m H:i');
    } catch (Throwable $e) {
        return '';
    }
};

admin_layout_start('Confirmaciones', 'rsvps');
?>
<h1>Confirmaciones</h1>
<?php if ($flash): ?><div class="msg msg-ok"><?= h($flash) ?></div><?php endif; ?>
<?php if ($flashErr): ?><div class="msg msg-err"><?= h($flashErr) ?></div><?php endif; ?>

<div class="stats">
  <div class="stat"><b><?= (int)$c['vienen'] ?></b><span>Personas vienen</span></div>
  <div class="stat"><b><?= (int)$c['ceremonia'] ?></b><span>A la ceremonia</span></div>
  <div class="stat"><b><?= (int)$c['banquete'] ?></b><span>Al banquete</span></div>
  <div class="stat"><b><?= (int)$c['infantil'] ?></b><span>Menú infantil</span></div>
  <div class="stat"><b><?= (int)$c['dietas'] ?></b><span>Respuestas con alergias/dieta</span></div>
  <?php if ($bus): ?>
  <div class="stat"><b><?= (int)$c['bus_ida'] ?> / <?= (int)$c['bus_vuelta'] ?></b><span>Autobús ida / vuelta</span></div>
  <?php endif; ?>
  <div class="stat"><b><?= (int)$c['no'] ?></b><span>No pueden</span></div>
  <?php if ($pendientes): ?><div class="stat"><b><?= count($pendientes) ?></b><span>Invitaciones sin contestar</span></div><?php endif; ?>
</div>

<div class="card" style="margin-top:1rem">
  <div class="row-actions">
    <a class="btn" href="rsvps_export.php">Descargar Excel (una fila por respuesta)</a>
  </div>
</div>

<h2>Respuestas (<?= count($rows) ?>)</h2>
<div class="card scroll">
  <table class="resp">
    <thead><tr><th>Quién</th><th>Grupo</th><?php if ($bus): ?><th>Autobús</th><?php endif; ?><th>Canción y mensaje</th><th>Fecha</th><th></th></tr></thead>
    <tbody>
    <?php if (!$rows): ?><tr><td colspan="6" class="muted">Aún no ha contestado nadie.</td></tr><?php endif; ?>
    <?php foreach ($rows as $r): ?>
      <tr>
        <td data-l="Quién"><b><?= h($r['_label'] ?? trim(($r['guests'][0]['nombre'] ?? '') . ' ' . ($r['guests'][0]['apellido'] ?? ''))) ?></b>
          <?php if (!$r['_label']): ?><br><span class="badge badge-muted">Sin invitación</span><?php endif; ?></td>
        <?php $p = rsvp2_party($r); ?>
        <td data-l="Grupo">
          <div><span class="chip <?= $p['asistencia'] === 'no' ? 'chip-no' : '' ?>"><?= h($p['titular']) ?></span>
            <span class="muted"><?= h(RSVP2_LABELS[$p['asistencia']] ?? $p['asistencia']) ?></span></div>
          <?php if ($p['vienen']): ?>
            <div class="muted"><?= (int)$p['vienen'] ?> <?= $p['vienen'] === 1 ? 'persona' : 'personas' ?><?= $p['acompanantes'] > 0 ? ' (titular + ' . (int)$p['acompanantes'] . ')' : '' ?><?= $p['infantil'] ? ' · ' . (int)$p['infantil'] . ' menú' . ($p['infantil'] === 1 ? '' : 's') . ' infantil' . ($p['infantil'] === 1 ? '' : 'es') : '' ?><?= $p['dieta'] !== '' ? ' · ' . h($p['dieta']) : '' ?></div>
          <?php endif; ?>
        </td>
        <?php if ($bus): ?><td data-l="Autobús"><?= $p['vienen'] ? 'Ida ' . (int)$p['bus_ida'] . ' · vuelta ' . (int)$p['bus_vuelta'] : '—' ?></td><?php endif; ?>
        <td data-l="Canción y mensaje"><?= $r['cancion'] !== '' ? '♪ ' . h($r['cancion']) . '<br>' : '' ?><span class="muted"><?= nl2br(h($r['comentarios'])) ?></span></td>
        <td data-l="Fecha"><?= h($fmt((string)$r['_updated'])) ?></td>
        <td><form method="post" onsubmit="return confirm('¿Borrar esta respuesta?')">
          <input type="hidden" name="csrf" value="<?= h($csrf) ?>"><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="<?= h($r['_id']) ?>">
          <button class="btn btn-sm btn-ghost" type="submit">Borrar</button></form></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
</div>

<?php if ($pendientes): ?>
<h2>Faltan por contestar (<?= count($pendientes) ?> invitaciones · <?= (int)$plazasPendientes ?> plazas)</h2>
<div class="card">
  <?php if (!$pendientes): ?><p class="muted">Todas las invitaciones tienen respuesta.</p><?php endif; ?>
  <?php foreach ($pendientes as $p): ?>
    <span class="chip"><?= h($p['label']) ?> (<?= (int)$p['max_guests'] ?>)<?= $p['opened_at'] ? ' · la ha abierto' : '' ?></span>
  <?php endforeach; ?>
</div>
<?php endif; ?>
<?php
admin_layout_end();
