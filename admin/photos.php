<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';
require_once dirname(__DIR__) . '/api/lib/db.php';
require_once dirname(__DIR__) . '/api/lib/bootstrap.php';

admin_require_login();

$flash = '';
$flashErr = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!admin_csrf_check($_POST['csrf'] ?? null)) {
        $flashErr = 'Token CSRF inválido. Recarga e inténtalo.';
    } else {
        $action = (string)($_POST['action'] ?? '');
        $id = preg_replace('/[^a-f0-9]/', '', (string)($_POST['id'] ?? ''));
        try {
            $pdo = db();
            if ($action === 'approve' && $id !== '') {
                $stmt = $pdo->prepare('SELECT filename, approved FROM photos WHERE id = ?');
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if ($row && (int)$row['approved'] === 0) {
                    $base = basename($row['filename']);
                    $from = uploads_dir() . '/pending/' . $base;
                    $to = uploads_dir() . '/' . $base;
                    if (is_file($from) && !@rename($from, $to)) {
                        throw new RuntimeException('move failed');
                    }
                    @chmod($to, 0644);
                    $pdo->prepare('UPDATE photos SET approved = 1 WHERE id = ?')->execute([$id]);
                }
                $flash = 'Foto aprobada. Ya puede verse en la web.';
            } elseif ($action === 'reject' && $id !== '') {
                $stmt = $pdo->prepare('SELECT filename, approved FROM photos WHERE id = ?');
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                $pdo->prepare('DELETE FROM photos WHERE id = ?')->execute([$id]);
                if ($row && !empty($row['filename'])) {
                    $base = basename($row['filename']);
                    foreach ([uploads_dir() . '/pending/' . $base, uploads_dir() . '/' . $base] as $path) {
                        if (is_file($path)) {
                            @unlink($path);
                        }
                    }
                }
                $flash = 'Foto eliminada.';
            }
        } catch (Throwable $e) {
            $flashErr = 'No se pudo actualizar la foto.';
        }
    }
}

$pending = [];
$approved = [];
try {
    $pdo = db();
    $pending = $pdo->query('SELECT * FROM photos WHERE approved = 0 ORDER BY created_at DESC')->fetchAll();
    $approved = $pdo->query('SELECT * FROM photos WHERE approved = 1 ORDER BY created_at DESC')->fetchAll();
} catch (Throwable $e) {
    $flashErr = $flashErr ?: 'Base de datos no disponible.';
}

$csrf = admin_csrf_token();
admin_layout_start('Fotos', 'photos');
?>
<h1>Fotos de invitados</h1>
<p class="muted">Las subidas quedan pendientes hasta que las apruebes.</p>
<?php if ($flash): ?><div class="msg msg-ok"><?= h($flash) ?></div><?php endif; ?>
<?php if ($flashErr): ?><div class="msg msg-err"><?= h($flashErr) ?></div><?php endif; ?>

<h2>Pendientes (<?= count($pending) ?>)</h2>
<?php if (!$pending): ?>
  <p class="muted">No hay fotos pendientes.</p>
<?php else: ?>
  <div class="photo-grid">
    <?php foreach ($pending as $p): ?>
      <article class="photo-card">
        <img src="photo_file.php?id=<?= h($p['id']) ?>" alt="<?= h($p['caption'] ?: $p['guest_name']) ?>" loading="lazy" />
        <div class="meta">
          <strong><?= h($p['guest_name']) ?></strong>
          <div class="muted"><?= h($p['caption'] ?? '') ?></div>
          <div class="muted"><?= h(substr((string)$p['created_at'], 0, 16)) ?></div>
          <span class="badge badge-pending">Pendiente</span>
          <form method="post" class="row-actions" style="margin-top:0.5rem">
            <input type="hidden" name="csrf" value="<?= h($csrf) ?>" />
            <input type="hidden" name="id" value="<?= h($p['id']) ?>" />
            <button class="btn btn-ok" type="submit" name="action" value="approve">Aprobar</button>
            <button class="btn btn-danger" type="submit" name="action" value="reject" onclick="return confirm('¿Eliminar esta foto?')">Borrar</button>
          </form>
        </div>
      </article>
    <?php endforeach; ?>
  </div>
<?php endif; ?>

<h2>Aprobadas (<?= count($approved) ?>)</h2>
<?php if (!$approved): ?>
  <p class="muted">Todavía no hay fotos públicas de invitados.</p>
<?php else: ?>
  <div class="photo-grid">
    <?php foreach ($approved as $p): ?>
      <article class="photo-card">
        <img src="photo_file.php?id=<?= h($p['id']) ?>" alt="<?= h($p['caption'] ?: $p['guest_name']) ?>" loading="lazy" />
        <div class="meta">
          <strong><?= h($p['guest_name']) ?></strong>
          <div class="muted"><?= h($p['caption'] ?? '') ?></div>
          <span class="badge badge-ok">Pública</span>
          <form method="post" class="row-actions" style="margin-top:0.5rem">
            <input type="hidden" name="csrf" value="<?= h($csrf) ?>" />
            <input type="hidden" name="id" value="<?= h($p['id']) ?>" />
            <button class="btn btn-danger" type="submit" name="action" value="reject" onclick="return confirm('¿Quitar esta foto?')">Borrar</button>
          </form>
        </div>
      </article>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
<?php
admin_layout_end();
