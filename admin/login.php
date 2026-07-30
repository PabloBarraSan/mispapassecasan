<?php
declare(strict_types=1);
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_layout.php';

admin_boot_session();

if (admin_logged_in()) {
    header('Location: index.php');
    exit;
}

if (!admin_is_setup()) {
    header('Location: setup.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $pass = (string)($_POST['password'] ?? '');
    if (admin_verify_password($pass)) {
        session_regenerate_id(true);
        $_SESSION['admin_ok'] = true;
        header('Location: index.php');
        exit;
    }
    $error = 'Contraseña incorrecta.';
}

admin_layout_start('Entrar');
?>
<div class="login-wrap">
  <h1>Admin boda</h1>
  <p class="muted">Acceso solo para Fran, Bea o quien gestione la web.</p>
  <?php if ($error): ?><div class="msg msg-err"><?= h($error) ?></div><?php endif; ?>
  <form method="post" class="card">
    <label for="password">Contraseña</label>
    <input type="password" id="password" name="password" required autocomplete="current-password" />
    <button class="btn" type="submit">Entrar</button>
  </form>
</div>
<?php
admin_layout_end();
