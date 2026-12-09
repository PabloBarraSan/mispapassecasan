<?php
declare(strict_types=1);

/** Shared paths and JSON helpers for API + admin. */

function app_root(): string
{
    return dirname(__DIR__, 2);
}

function data_dir(): string
{
    $dir = app_root() . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    return $dir;
}

function uploads_dir(): string
{
    $dir = app_root() . '/uploads';
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    return $dir;
}

function json_respond(int $code, array $payload): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Responde al navegador y cierra la conexión, pero deja seguir al script
 * (para tareas lentas como enviar el aviso por SMTP sin hacer esperar al invitado).
 */
function json_respond_and_continue(int $code, array $payload): void
{
    ignore_user_abort(true);
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    $body = json_encode($payload, JSON_UNESCAPED_UNICODE);
    if (function_exists('fastcgi_finish_request')) {
        echo $body;
        session_write_close();
        fastcgi_finish_request();
        return;
    }
    // Sin PHP-FPM: cerramos la conexión a mano
    header('Connection: close');
    header('Content-Length: ' . strlen($body));
    echo $body;
    while (ob_get_level() > 0) {
        ob_end_flush();
    }
    flush();
}

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}
