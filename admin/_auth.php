<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/api/lib/bootstrap.php';

const ADMIN_SESSION_NAME = 'boda_admin';

function admin_auth_path(): string
{
    return data_dir() . '/admin_auth.json';
}

function admin_boot_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_name(ADMIN_SESSION_NAME);
        session_start([
            'cookie_httponly' => true,
            'cookie_samesite' => 'Lax',
            'cookie_secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
            'use_strict_mode' => true,
        ]);
    }
}

function admin_is_setup(): bool
{
    return is_file(admin_auth_path());
}

function admin_save_password(string $password): void
{
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $payload = [
        'hash' => $hash,
        'updated_at' => gmdate('c'),
    ];
    file_put_contents(admin_auth_path(), json_encode($payload, JSON_PRETTY_PRINT), LOCK_EX);
    @chmod(admin_auth_path(), 0640);
}

function admin_verify_password(string $password): bool
{
    if (!admin_is_setup()) {
        return false;
    }
    $raw = file_get_contents(admin_auth_path());
    $data = json_decode($raw ?: '{}', true) ?: [];
    $hash = $data['hash'] ?? '';
    return $hash !== '' && password_verify($password, $hash);
}

function admin_logged_in(): bool
{
    admin_boot_session();
    return !empty($_SESSION['admin_ok']);
}

function admin_require_login(): void
{
    if (!admin_is_setup()) {
        header('Location: setup.php');
        exit;
    }
    if (!admin_logged_in()) {
        header('Location: login.php');
        exit;
    }
}

function admin_csrf_token(): string
{
    admin_boot_session();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function admin_csrf_check(?string $token): bool
{
    admin_boot_session();
    return is_string($token)
        && !empty($_SESSION['csrf'])
        && hash_equals($_SESSION['csrf'], $token);
}

function h(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
