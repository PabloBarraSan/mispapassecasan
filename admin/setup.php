<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';

admin_boot_session();

if (admin_is_setup()) {
    header('Location: login.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $p1 = (string)($_POST['password'] ?? '');
    $p2 = (string)($_POST['password2'] ?? '');
    if (strlen($p1) < 8) {
        $error = 'Mínimo 8 caracteres.';
    } elseif ($p1 !== $p2) {
        $error = 'Las contraseñas no coinciden.';
    } else {
        admin_save_password($p1);
        session_regenerate_id(true);
        $_SESSION['admin_ok'] = true;
        header('Location: index.php');
        exit;
    }
}

admin_layout_start('Crear acceso');
?>
<div class="login-wrap">
  <h1>Crear contraseña admin</h1>
  <p class="muted">Solo la primera vez. Guárdala bien: no se muestra después.</p>
  <?php if ($error): ?><div class="msg msg-err"><?= h($error) ?></div><?php endif; ?>
  <form method="post" class="card">
    <label for="password">Contraseña</label>
    <input type="password" id="password" name="password" required minlength="8" autocomplete="new-password" />
    <label for="password2">Repetir</label>
    <input type="password" id="password2" name="password2" required minlength="8" autocomplete="new-password" />
    <button class="btn" type="submit">Guardar y entrar</button>
  </form>
</div>
<?php
admin_layout_end();
