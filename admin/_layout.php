<?php
declare(strict_types=1);

/** Shared admin HTML chrome. Expects $pageTitle, optional $active nav key. */
function admin_layout_start(string $pageTitle, string $active = ''): void
{
    $nav = [
        'index' => ['Dashboard', 'index.php'],
        'rsvps' => ['Confirmaciones', 'rsvps.php'],
        'photos' => ['Fotos', 'photos.php'],
    ];
    ?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <title><?= h($pageTitle) ?> · Admin boda</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500&family=Sora:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --ink: #14221c;
      --ink-soft: #3d4f45;
      --paper: #f6f3ec;
      --paper-deep: #ebe4d6;
      --moss: #1e3a2f;
      --sage: #5f7a68;
      --coral: #c45c4a;
      --line: rgba(20,34,28,.12);
      --ok: #3e5a4a;
      --warn: #9a6b2f;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Sora, system-ui, sans-serif;
      background: var(--paper);
      color: var(--ink);
      line-height: 1.5;
    }
    a { color: var(--moss); }
    .top {
      background: var(--moss);
      color: #fff;
      padding: 0.85rem 1.25rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1.5rem;
      align-items: center;
      justify-content: space-between;
    }
    .top a { color: rgba(255,255,255,.9); text-decoration: none; font-size: 0.85rem; }
    .top a.active { text-decoration: underline; text-underline-offset: 4px; }
    .brand { font-family: Fraunces, Georgia, serif; font-size: 1.15rem; }
    .wrap { max-width: 1100px; margin: 0 auto; padding: 1.5rem 1.25rem 3rem; }
    h1 { font-family: Fraunces, Georgia, serif; font-weight: 500; color: var(--moss); margin: 0 0 1rem; }
    h2 { font-family: Fraunces, Georgia, serif; font-weight: 500; font-size: 1.25rem; margin: 1.5rem 0 0.75rem; }
    .card {
      background: #fff;
      border: 1px solid var(--line);
      padding: 1.25rem;
      margin-bottom: 1rem;
    }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem; }
    .stat { background: var(--paper-deep); padding: 1rem; }
    .stat b { display: block; font-family: Fraunces, Georgia, serif; font-size: 1.75rem; color: var(--moss); }
    .stat span { font-size: 0.8rem; color: var(--ink-soft); text-transform: uppercase; letter-spacing: .06em; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 0.65rem 0.5rem; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { font-size: 0.72rem; text-transform: uppercase; letter-spacing: .08em; color: var(--sage); }
    .btn {
      display: inline-flex; align-items: center; gap: 0.35rem;
      padding: 0.65rem 1rem; border: none; cursor: pointer;
      font-family: inherit; font-size: 0.85rem; font-weight: 600;
      text-decoration: none; color: #fff; background: var(--coral);
    }
    .btn-ghost { background: transparent; color: var(--moss); border: 1px solid var(--line); }
    .btn-ok { background: var(--ok); }
    .btn-danger { background: var(--coral); }
    .row-actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    label { display: block; font-size: 0.8rem; font-weight: 600; margin-bottom: 0.35rem; color: var(--ink-soft); }
    input[type=text], input[type=password] {
      width: 100%; max-width: 24rem; padding: 0.75rem 0.9rem;
      border: 1px solid var(--line); font: inherit; margin-bottom: 1rem;
    }
    .msg { padding: 0.75rem 1rem; margin-bottom: 1rem; }
    .msg-ok { background: rgba(62,90,74,.12); color: var(--ok); }
    .msg-err { background: rgba(196,92,74,.12); color: var(--coral); }
    .badge { display: inline-block; padding: 0.15rem 0.45rem; font-size: 0.72rem; font-weight: 600; }
    .badge-yes { background: rgba(62,90,74,.15); color: var(--ok); }
    .badge-no { background: rgba(196,92,74,.12); color: var(--coral); }
    .badge-pending { background: rgba(154,107,47,.15); color: var(--warn); }
    .badge-ok { background: rgba(62,90,74,.15); color: var(--ok); }
    .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.75rem; }
    .photo-card { background: #fff; border: 1px solid var(--line); }
    .photo-card img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block; background: var(--paper-deep); }
    .photo-card .meta { padding: 0.65rem; font-size: 0.8rem; }
    .login-wrap { max-width: 24rem; margin: 4rem auto; padding: 0 1rem; }
    .muted { color: var(--ink-soft); font-size: 0.9rem; }
  </style>
</head>
<body>
<?php if (admin_logged_in()): ?>
  <header class="top">
    <div class="brand">Fran &amp; Bea · Admin</div>
    <nav>
      <?php foreach ($nav as $key => [$label, $href]): ?>
        <a href="<?= h($href) ?>" class="<?= $active === $key ? 'active' : '' ?>"><?= h($label) ?></a>
      <?php endforeach; ?>
      <a href="logout.php">Salir</a>
      <a href="/" target="_blank" rel="noopener">Ver web</a>
    </nav>
  </header>
<?php endif; ?>
<main class="wrap">
<?php
}

function admin_layout_end(): void
{
    echo '</main></body></html>';
}
