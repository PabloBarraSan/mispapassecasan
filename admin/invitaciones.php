<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';
require_once dirname(__DIR__) . '/api/lib/boda.php';

admin_require_login();

$flash = '';
$flashErr = '';
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!admin_csrf_check($_POST['csrf'] ?? null)) {
        $flashErr = 'La sesión ha caducado. Recarga la página e inténtalo de nuevo.';
    } else {
        $action = (string)($_POST['action'] ?? '');
        try {
            if ($action === 'save') {
                $id = (int)($_POST['id'] ?? 0) ?: null;
                boda_invitation_save($pdo, $id, (string)($_POST['label'] ?? ''), (int)($_POST['max'] ?? 0), (string)($_POST['names'] ?? ''), (string)($_POST['notes'] ?? ''));
                $flash = $id ? 'Invitación actualizada.' : 'Invitación creada. Ya puedes copiar su enlace.';
            } elseif ($action === 'delete') {
                $id = (int)($_POST['id'] ?? 0);
                $pdo->prepare('DELETE FROM rsvp2 WHERE invitation_id = ?')->execute([$id]);
                $pdo->prepare('DELETE FROM invitations WHERE id = ?')->execute([$id]);
                $flash = 'Invitación borrada (y su respuesta, si la tenía).';
            } elseif ($action === 'import') {
                $n = 0;
                $errores = [];
                foreach (preg_split('/\r\n|\r|\n/', (string)($_POST['csv'] ?? '')) as $i => $line) {
                    if (trim($line) === '') {
                        continue;
                    }
                    $parts = array_map('trim', str_getcsv($line, str_contains($line, ';') ? ';' : "\t"));
                    if (count($parts) === 1 && str_contains($line, ',')) {
                        $parts = array_map('trim', explode(',', $line, 3));
                    }
                    [$label, $max, $names] = array_pad($parts, 3, '');
                    if (preg_match('/^(grupo|invitaci|nombre)/i', $label) && !is_numeric($max)) {
                        continue; // cabecera
                    }
                    try {
                        boda_invitation_save($pdo, null, $label, (int)$max, $names);
                        $n++;
                    } catch (Throwable $e) {
                        $errores[] = 'Línea ' . ($i + 1) . ': ' . $e->getMessage();
                    }
                }
                $flash = "Importadas $n invitaciones.";
                if ($errores) {
                    $flashErr = implode(' · ', $errores);
                }
            }
        } catch (Throwable $e) {
            $flashErr = $e->getMessage();
        }
    }
}

$rows = boda_invitations_with_answers();
$editId = (int)($_GET['edit'] ?? 0);
$edit = null;
foreach ($rows as $r) {
    if ((int)$r['id'] === $editId) {
        $edit = $r;
    }
}
$base = 'https://mispapassecasan.es/i/';
$site = boda_public_site();
$fecha = $site['fields']['date'] ?? '';
$plazas = array_sum(array_map(static fn($r) => (int)$r['max_guests'], $rows));
$contestadas = count(array_filter($rows, static fn($r) => $r['rsvp_id']));
$abiertas = count(array_filter($rows, static fn($r) => $r['opened_at'] && !$r['rsvp_id']));
$csrf = admin_csrf_token();

function wa_text(string $label, string $link): string
{
    return "¡Hola! Luca tiene algo que contaros: sus papás se casan 💍\n\nAquí tenéis vuestra invitación, con todos los detalles y para confirmar si venís:\n$link";
}

admin_layout_start('Invitaciones', 'invitaciones');
?>
<h1>Invitaciones</h1>
<p class="muted">Cada invitación tiene su enlace. Al abrirlo, la web saluda por su nombre y el formulario ya sabe quiénes son y cuántas plazas tienen. Pueden cambiar su respuesta con el mismo enlace.</p>

<?php if ($flash): ?><div class="msg msg-ok"><?= h($flash) ?></div><?php endif; ?>
<?php if ($flashErr): ?><div class="msg msg-err"><?= h($flashErr) ?></div><?php endif; ?>

<div class="stats">
  <div class="stat"><b><?= count($rows) ?></b><span>Invitaciones</span></div>
  <div class="stat"><b><?= (int)$plazas ?></b><span>Plazas</span></div>
  <div class="stat"><b><?= (int)$contestadas ?></b><span>Han contestado</span></div>
  <div class="stat"><b><?= (int)$abiertas ?></b><span>Abierta sin contestar</span></div>
  <div class="stat"><b><?= count($rows) - $contestadas - $abiertas ?></b><span>Sin abrir</span></div>
</div>

<div class="card" style="margin-top:1rem" id="form">
  <h2 style="margin-top:0"><?= $edit ? 'Editar «' . h($edit['label']) . '»' : 'Nueva invitación' ?></h2>
  <form method="post">
    <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
    <input type="hidden" name="action" value="save">
    <input type="hidden" name="id" value="<?= $edit ? (int)$edit['id'] : '' ?>">
    <div class="grid2">
      <div><label for="label">Nombre del grupo (así les saluda la web)</label>
        <input type="text" id="label" name="label" required maxlength="100" placeholder="Familia García" value="<?= h($edit['label'] ?? '') ?>"></div>
      <div><label for="max">Plazas</label>
        <input type="number" id="max" name="max" min="1" max="8" value="<?= (int)($edit['max_guests'] ?? 2) ?>"></div>
    </div>
    <label for="names">Nombres (uno por línea; opcional, se pueden cambiar al confirmar)</label>
    <textarea id="names" name="names" placeholder="Juan García&#10;María López"><?= h(implode("\n", $edit['names_list'] ?? [])) ?></textarea>
    <label for="notes">Nota privada (solo la veis vosotros)</label>
    <input type="text" id="notes" name="notes" maxlength="500" value="<?= h($edit['notes'] ?? '') ?>">
    <div class="row-actions">
      <button class="btn" type="submit"><?= $edit ? 'Guardar cambios' : 'Crear invitación' ?></button>
      <?php if ($edit): ?><a class="btn btn-ghost" href="invitaciones.php">Cancelar</a><?php endif; ?>
    </div>
  </form>
</div>

<details class="card">
  <summary>Importar varias de golpe (pegar desde Excel)</summary>
  <p class="muted">Una invitación por línea: <b>nombre del grupo; plazas; nombres separados por comas</b>. También vale copiar tres columnas desde Excel.</p>
  <form method="post">
    <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
    <input type="hidden" name="action" value="import">
    <textarea name="csv" placeholder="Familia García; 3; Juan García, María López, Pablo García&#10;Tía Carmen; 1; Carmen Ruiz"></textarea>
    <button class="btn" type="submit">Importar</button>
  </form>
</details>

<h2>Todas (<?= count($rows) ?>)</h2>
<div class="card scroll">
  <table class="resp">
    <thead><tr><th>Invitación</th><th>Estado</th><th>Enlace</th><th></th></tr></thead>
    <tbody>
    <?php if (!$rows): ?><tr><td colspan="4" class="muted">Aún no hay invitaciones. Crea la primera arriba o impórtalas.</td></tr><?php endif; ?>
    <?php foreach ($rows as $r):
        $link = $base . $r['code'];
        $wa = 'https://wa.me/?text=' . rawurlencode(wa_text($r['label'], $link));
        ?>
      <tr>
        <td data-l="Invitación"><b><?= h($r['label']) ?></b> · <?= (int)$r['max_guests'] ?> plaza<?= (int)$r['max_guests'] === 1 ? '' : 's' ?><br>
          <span class="muted"><?= h(implode(', ', $r['names_list'])) ?></span>
          <?php if ($r['notes'] !== ''): ?><br><span class="muted">Nota: <?= h($r['notes']) ?></span><?php endif; ?></td>
        <td data-l="Estado">
          <?php if ($r['rsvp']): $v = count(array_filter($r['rsvp']['guests'] ?? [], static fn($g) => ($g['asistencia'] ?? '') !== 'no')); ?>
            <span class="badge <?= $v ? 'badge-yes' : 'badge-no' ?>"><?= $v ? $v . ' vienen' : 'No vienen' ?></span>
          <?php elseif ($r['opened_at']): ?><span class="badge badge-pending">Abierta, sin contestar</span>
          <?php else: ?><span class="badge badge-muted">Sin abrir</span><?php endif; ?>
        </td>
        <td data-l="Enlace"><span class="link-box"><?= h($link) ?></span></td>
        <td><div class="row-actions">
          <button class="btn btn-sm" type="button" data-copy="<?= h($link) ?>">Copiar enlace</button>
          <a class="btn btn-sm btn-ok" href="<?= h($wa) ?>" target="_blank" rel="noopener">WhatsApp</a>
          <a class="btn btn-sm btn-ghost" href="<?= h($link) ?>" target="_blank" rel="noopener">Ver</a>
          <a class="btn btn-sm btn-ghost" href="?edit=<?= (int)$r['id'] ?>#form">Editar</a>
          <form method="post" onsubmit="return confirm('¿Borrar la invitación de <?= h(addslashes($r['label'])) ?><?= $r['rsvp'] ? ' y su respuesta' : '' ?>?')">
            <input type="hidden" name="csrf" value="<?= h($csrf) ?>"><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>">
            <button class="btn btn-sm btn-ghost" type="submit">Borrar</button>
          </form>
        </div></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
</div>
<p class="muted">El botón de WhatsApp abre un mensaje ya escrito con el enlace; solo tenéis que elegir el contacto.</p>
<?php
admin_copy_script();
admin_layout_end();
