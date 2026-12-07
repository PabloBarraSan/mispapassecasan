<?php
declare(strict_types=1);

/** Shared admin HTML chrome. Expects $pageTitle, optional $active nav key. */
function admin_layout_start(string $pageTitle, string $active = ''): void
{
    $nav = [
        'index' => ['Inicio', 'index.php'],
        'invitaciones' => ['Invitaciones', 'invitaciones.php'],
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
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Jost:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --ink: #2a2118;
      --ink-soft: #5c4d3f;
      --paper: #f8f3ea;
      --paper-deep: #ece2d2;
      --moss: #4a3426;
      --sage: #7f8b62;
      --coral: #b4703c;
      --line: rgba(42,33,24,.14);
      --ok: #5b6844;
      --warn: #9a6b2f;
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Jost, system-ui, sans-serif; background: var(--paper); color: var(--ink); line-height: 1.5; }
    a { color: var(--moss); }
    .top { background: var(--moss); color: #fff; padding: 0.85rem 1.25rem; display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; align-items: center; justify-content: space-between; }
    .top nav { display: flex; flex-wrap: wrap; gap: 0.4rem 1.1rem; }
    .top a { color: rgba(255,255,255,.9); text-decoration: none; font-size: 0.9rem; }
    .top a.active { text-decoration: underline; text-underline-offset: 4px; }
    .brand { font-family: "Cormorant Garamond", Georgia, serif; font-size: 1.35rem; }
    .wrap { max-width: 1100px; margin: 0 auto; padding: 1.5rem 1.25rem 3rem; }
    h1 { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 600; font-size: 2.2rem; color: var(--moss); margin: 0 0 1rem; }
    h2 { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 600; font-size: 1.5rem; margin: 1.5rem 0 0.75rem; color: var(--moss); }
    .card { background: #fff; border: 1px solid var(--line); padding: 1.25rem; margin-bottom: 1rem; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; }
    .stat { background: var(--paper-deep); padding: 1rem; }
    .stat b { display: block; font-family: "Cormorant Garamond", Georgia, serif; font-size: 2rem; line-height: 1.1; color: var(--moss); }
    .stat span { font-size: 0.78rem; color: var(--ink-soft); text-transform: uppercase; letter-spacing: .06em; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 0.65rem 0.5rem; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { font-size: 0.72rem; text-transform: uppercase; letter-spacing: .08em; color: var(--sage); }
    .btn { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.65rem 1rem; border: none; cursor: pointer; font-family: inherit; font-size: 0.85rem; font-weight: 600; text-decoration: none; color: #fff; background: var(--coral); }
    .btn-ghost { background: transparent; color: var(--moss); border: 1px solid var(--line); }
    .btn-ok { background: var(--ok); }
    .btn-danger { background: #a3321f; }
    .btn-sm { padding: 0.4rem 0.7rem; font-size: 0.78rem; }
    .row-actions { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; }
    label { display: block; font-size: 0.8rem; font-weight: 600; margin-bottom: 0.35rem; color: var(--ink-soft); }
    input[type=text], input[type=password], input[type=number], input[type=email], textarea, select {
      width: 100%; max-width: 40rem; padding: 0.7rem 0.85rem; border: 1px solid var(--line); font: inherit; margin-bottom: 1rem; background: #fff;
    }
    textarea { min-height: 7rem; }
    .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0 1rem; }
    .msg { padding: 0.75rem 1rem; margin-bottom: 1rem; }
    .msg-ok { background: rgba(91,104,68,.14); color: var(--ok); }
    .msg-err { background: rgba(163,50,31,.1); color: #a3321f; }
    .badge { display: inline-block; padding: 0.15rem 0.5rem; font-size: 0.74rem; font-weight: 600; }
    .badge-yes, .badge-ok { background: rgba(91,104,68,.16); color: var(--ok); }
    .badge-no { background: rgba(163,50,31,.1); color: #a3321f; }
    .badge-pending { background: rgba(154,107,47,.15); color: var(--warn); }
    .badge-muted { background: var(--paper-deep); color: var(--ink-soft); }
    .chip { display: inline-block; padding: 0.1rem 0.5rem; margin: 0 0.25rem 0.25rem 0; font-size: 0.78rem; background: var(--paper-deep); }
    .chip-no { background: rgba(163,50,31,.1); color: #a3321f; text-decoration: line-through; }
    .link-box { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 0.78rem; word-break: break-all; color: var(--ink-soft); }
    details.card summary { cursor: pointer; font-weight: 600; }
    .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.75rem; }
    .photo-card { background: #fff; border: 1px solid var(--line); }
    .photo-card img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block; background: var(--paper-deep); }
    .photo-card .meta { padding: 0.65rem; font-size: 0.8rem; }
    .login-wrap { max-width: 24rem; margin: 4rem auto; padding: 0 1rem; }
    .muted { color: var(--ink-soft); font-size: 0.9rem; }
    .scroll { overflow-x: auto; }
    @media (max-width: 720px) {
      table.resp thead { display: none; }
      table.resp tr { display: block; border-bottom: 1px solid var(--line); padding: 0.6rem 0; }
      table.resp td { display: block; border: 0; padding: 0.15rem 0; }
      table.resp td[data-l]::before { content: attr(data-l) ": "; font-weight: 600; color: var(--sage); font-size: 0.72rem; text-transform: uppercase; letter-spacing: .05em; }
    }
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
      <a href="/" target="_blank" rel="noopener">Ver web</a>
      <a href="logout.php">Salir</a>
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

/** Copiar al portapapeles (botones data-copy). */
function admin_copy_script(): void
{
    ?>
<script>
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-copy]');
  if (!b) return;
  e.preventDefault();
  var t = b.getAttribute('data-copy'), old = b.textContent;
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () {
    b.textContent = 'Copiado'; setTimeout(function () { b.textContent = old; }, 1500);
  }, function () { window.prompt('Copia el enlace:', t); });
});
</script>
<?php
}
