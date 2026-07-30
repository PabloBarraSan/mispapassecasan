<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';
require_once dirname(__DIR__) . '/api/lib/db.php';

admin_require_login();
$rows = rsvp_list_all();

admin_layout_start('Confirmaciones', 'rsvps');
?>
<h1>Confirmaciones</h1>
<p class="muted"><?= count($rows) ?> respuestas · <a href="rsvps_export.php">Descargar CSV</a></p>

<div class="card" style="overflow-x:auto">
  <table>
    <thead>
      <tr>
        <th>Fecha</th>
        <th>Nombre</th>
        <th>Email</th>
        <th>Asiste</th>
        <th>Pers.</th>
        <th>Alergias</th>
        <th>Canción</th>
        <th>Mensaje</th>
      </tr>
    </thead>
    <tbody>
      <?php if (!$rows): ?>
        <tr><td colspan="8" class="muted">Aún no hay confirmaciones.</td></tr>
      <?php endif; ?>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td><?= h(substr((string)($r['created_at'] ?? ''), 0, 16)) ?></td>
          <td><?= h($r['name'] ?? '') ?></td>
          <td><a href="mailto:<?= h($r['email'] ?? '') ?>"><?= h($r['email'] ?? '') ?></a></td>
          <td>
            <?php if (!empty($r['attending'])): ?>
              <span class="badge badge-yes">Sí</span>
            <?php else: ?>
              <span class="badge badge-no">No</span>
            <?php endif; ?>
          </td>
          <td><?= (int)($r['guests'] ?? 1) ?></td>
          <td><?= h($r['allergies'] ?? '') ?></td>
          <td><?= h($r['song'] ?? '') ?></td>
          <td><?= h($r['message'] ?? '') ?></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>
<?php
admin_layout_end();
