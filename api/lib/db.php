<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

/**
 * Single SQLite DB for RSVPs + guest photos.
 * Migrates legacy data/rsvps.sqlite and data/rsvps.json if present.
 */
function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if (!extension_loaded('pdo_sqlite')) {
        throw new RuntimeException('pdo_sqlite no disponible');
    }

    $path = data_dir() . '/wedding.sqlite';
    $pdo = new PDO('sqlite:' . $path, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    @chmod($path, 0640);

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS rsvps (
            id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            ip TEXT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            attending INTEGER NOT NULL,
            guests INTEGER NOT NULL,
            allergies TEXT,
            song TEXT,
            message TEXT
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS photos (
            id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            ip TEXT,
            guest_name TEXT NOT NULL,
            caption TEXT,
            filename TEXT NOT NULL,
            original_name TEXT,
            mime TEXT,
            size INTEGER,
            approved INTEGER NOT NULL DEFAULT 0
        )'
    );

    // Invitaciones con enlace propio (/i/{code}) y respuestas v2 (una por invitación)
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS invitations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL UNIQUE,
            label TEXT NOT NULL,
            max_guests INTEGER NOT NULL DEFAULT 2,
            names TEXT NOT NULL DEFAULT \'[]\',
            notes TEXT NOT NULL DEFAULT \'\',
            created_at TEXT NOT NULL,
            opened_at TEXT
        )'
    );
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS rsvp2 (
            id TEXT PRIMARY KEY,
            invitation_id INTEGER UNIQUE,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            attending_count INTEGER NOT NULL DEFAULT 0,
            data TEXT NOT NULL,
            ip TEXT
        )'
    );

    migrate_legacy_rsvps($pdo);
    return $pdo;
}

function migrate_legacy_rsvps(PDO $pdo): void
{
    $count = (int)$pdo->query('SELECT COUNT(*) FROM rsvps')->fetchColumn();
    if ($count > 0) {
        return;
    }

    $legacySqlite = data_dir() . '/rsvps.sqlite';
    if (is_file($legacySqlite)) {
        try {
            $old = new PDO('sqlite:' . $legacySqlite, null, null, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            ]);
            $rows = $old->query('SELECT * FROM rsvps')->fetchAll(PDO::FETCH_ASSOC);
            $ins = $pdo->prepare(
                'INSERT OR IGNORE INTO rsvps
                (id, created_at, ip, name, email, attending, guests, allergies, song, message)
                VALUES (:id, :created_at, :ip, :name, :email, :attending, :guests, :allergies, :song, :message)'
            );
            foreach ($rows as $r) {
                $ins->execute([
                    ':id' => $r['id'],
                    ':created_at' => $r['created_at'],
                    ':ip' => $r['ip'] ?? '',
                    ':name' => $r['name'],
                    ':email' => $r['email'],
                    ':attending' => (int)$r['attending'],
                    ':guests' => (int)$r['guests'],
                    ':allergies' => $r['allergies'] ?? '',
                    ':song' => $r['song'] ?? '',
                    ':message' => $r['message'] ?? '',
                ]);
            }
        } catch (Throwable $e) {
            // ignore migration errors
        }
    }

    $legacyJson = data_dir() . '/rsvps.json';
    if (is_file($legacyJson)) {
        $raw = file_get_contents($legacyJson);
        $rows = json_decode($raw ?: '[]', true) ?: [];
        $ins = $pdo->prepare(
            'INSERT OR IGNORE INTO rsvps
            (id, created_at, ip, name, email, attending, guests, allergies, song, message)
            VALUES (:id, :created_at, :ip, :name, :email, :attending, :guests, :allergies, :song, :message)'
        );
        foreach ($rows as $r) {
            if (empty($r['id']) || empty($r['name'])) {
                continue;
            }
            $ins->execute([
                ':id' => $r['id'],
                ':created_at' => $r['created_at'] ?? gmdate('c'),
                ':ip' => $r['ip'] ?? '',
                ':name' => $r['name'],
                ':email' => $r['email'] ?? '',
                ':attending' => !empty($r['attending']) ? 1 : 0,
                ':guests' => (int)($r['guests'] ?? 1),
                ':allergies' => $r['allergies'] ?? '',
                ':song' => $r['song'] ?? '',
                ':message' => $r['message'] ?? '',
            ]);
        }
    }
}

/** Fallback JSON store when SQLite is unavailable (RSVP only). */
function rsvp_json_append(array $record): bool
{
    $jsonPath = data_dir() . '/rsvps.json';
    $fp = fopen($jsonPath, 'c+');
    if ($fp === false) {
        return false;
    }
    try {
        if (!flock($fp, LOCK_EX)) {
            return false;
        }
        $size = filesize($jsonPath);
        $existing = [];
        if ($size > 0) {
            $contents = fread($fp, $size);
            $existing = json_decode($contents ?: '[]', true) ?: [];
        }
        $existing[] = $record;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($existing, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        fflush($fp);
        flock($fp, LOCK_UN);
        @chmod($jsonPath, 0640);
        return true;
    } finally {
        fclose($fp);
    }
}

function rsvp_list_all(): array
{
    try {
        $pdo = db();
        return $pdo->query('SELECT * FROM rsvps ORDER BY created_at DESC')->fetchAll();
    } catch (Throwable $e) {
        $jsonPath = data_dir() . '/rsvps.json';
        if (!is_file($jsonPath)) {
            return [];
        }
        $rows = json_decode(file_get_contents($jsonPath) ?: '[]', true) ?: [];
        usort($rows, static fn($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));
        return $rows;
    }
}
