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

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}
