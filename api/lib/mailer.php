<?php
declare(strict_types=1);

/**
 * Envío de correo por SMTP autenticado (STARTTLS en 587 o SSL en 465).
 * Credenciales en data/smtp.json (privado, fuera de Git; el repo es público):
 *   {"host":"mail.example.com","port":587,"user":"noreply@...","pass":"...","from":"noreply@...","from_name":"..."}
 * Si no existe ese fichero se usa mail() de PHP como antes.
 * Compatible con PHP 8.0.
 */

require_once __DIR__ . '/bootstrap.php';

function smtp_config(): ?array
{
    $path = data_dir() . '/smtp.json';
    if (!is_file($path)) {
        return null;
    }
    $cfg = json_decode((string)file_get_contents($path), true);
    if (!is_array($cfg) || empty($cfg['host']) || empty($cfg['user']) || !isset($cfg['pass'])) {
        return null;
    }
    return $cfg;
}

/** Codifica una cabecera con UTF-8 si hace falta. */
function mail_encode_header(string $s): string
{
    return preg_match('/[^\x20-\x7E]/', $s) ? '=?UTF-8?B?' . base64_encode($s) . '?=' : $s;
}

/**
 * Envía un correo: texto plano y, si se pasa $html, también versión HTML (multipart/alternative). Devuelve [ok, detalle] (el detalle va al log, nunca al usuario).
 */
function send_mail(string $to, string $subject, string $body, string $fromEmail, string $fromName, ?string $html = null): array
{
    $cfg = smtp_config();
    if ($cfg === null) {
        [$mimeHeaders, $mimeBody] = mail_mime_body($body, $html);
        $headers = implode("\r\n", array_merge(['From: ' . mail_encode_header($fromName) . ' <' . $fromEmail . '>', 'MIME-Version: 1.0'], $mimeHeaders));
        $ok = @mail($to, mail_encode_header($subject), $mimeBody, $headers, '-f' . $fromEmail);
        return [$ok, 'mail()'];
    }
    $fromEmail = (string)($cfg['from'] ?? $fromEmail);
    $fromName = (string)($cfg['from_name'] ?? $fromName);
    try {
        smtp_send($cfg, $to, $subject, $body, $fromEmail, $fromName, $html);
        return [true, 'smtp'];
    } catch (Throwable $e) {
        return [false, 'smtp: ' . $e->getMessage()];
    }
}

/** Cabeceras Content-* y cuerpo MIME: texto solo, o texto + HTML como alternativas. */
function mail_mime_body(string $text, ?string $html): array
{
    $b64 = static fn(string $s): string => chunk_split(base64_encode($s), 76, "\r\n");
    if ($html === null) {
        return [['Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64'], $b64($text)];
    }
    $boundary = '=_boda_' . bin2hex(random_bytes(8));
    $part = static fn(string $type, string $content): string => '--' . $boundary . "\r\n"
        . 'Content-Type: ' . $type . '; charset=UTF-8' . "\r\n" . 'Content-Transfer-Encoding: base64' . "\r\n\r\n" . $b64($content);
    return [
        ['Content-Type: multipart/alternative; boundary="' . $boundary . '"'],
        $part('text/plain', $text) . $part('text/html', $html) . '--' . $boundary . "--\r\n",
    ];
}

function smtp_send(array $cfg, string $to, string $subject, string $body, string $fromEmail, string $fromName, ?string $html = null): void
{
    $host = (string)$cfg['host'];
    $port = (int)($cfg['port'] ?? 587);
    $ctx = stream_context_create(['ssl' => ['peer_name' => $host, 'verify_peer' => true, 'verify_peer_name' => true]]);
    $remote = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $fp = @stream_socket_client($remote, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        throw new RuntimeException("conexión a $host:$port: $errstr ($errno)");
    }
    stream_set_timeout($fp, 20);

    $read = static function () use ($fp): array {
        $data = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') {
                break;
            }
        }
        return [(int)substr($data, 0, 3), trim($data)];
    };
    $cmd = static function (string $line, array $expect) use ($fp, $read): void {
        fwrite($fp, $line . "\r\n");
        [$code, $msg] = $read();
        if (!in_array($code, $expect, true)) {
            $shown = str_starts_with($line, 'AUTH') || strlen($line) > 60 ? strtok($line, ' ') : $line;
            throw new RuntimeException("$shown → $msg");
        }
    };

    try {
        [$code, $msg] = $read();
        if ($code !== 220) {
            throw new RuntimeException("saludo → $msg");
        }
        $ehlo = 'EHLO ' . ($_SERVER['SERVER_NAME'] ?? 'localhost');
        $cmd($ehlo, [250]);
        if ($port !== 465) {
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
                throw new RuntimeException('no se pudo activar TLS');
            }
            $cmd($ehlo, [250]);
        }
        $cmd('AUTH PLAIN ' . base64_encode("\0" . $cfg['user'] . "\0" . $cfg['pass']), [235]);
        $cmd('MAIL FROM:<' . $fromEmail . '>', [250]);
        $cmd('RCPT TO:<' . $to . '>', [250, 251]);
        $cmd('DATA', [354]);

        $domain = substr(strrchr($fromEmail, '@') ?: '@localhost', 1);
        $headers = [
            'Date: ' . date('r'),
            'From: ' . mail_encode_header($fromName) . ' <' . $fromEmail . '>',
            'To: <' . $to . '>',
            'Subject: ' . mail_encode_header($subject),
            'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $domain . '>',
            'MIME-Version: 1.0',
        ];
        [$mimeHeaders, $mimeBody] = mail_mime_body($body, $html);
        $msg = implode("\r\n", array_merge($headers, $mimeHeaders)) . "\r\n\r\n" . $mimeBody;
        $cmd($msg . '.', [250]);
        fwrite($fp, "QUIT\r\n"); // el correo ya está aceptado; la respuesta a QUIT da igual
    } finally {
        fclose($fp);
    }
}
