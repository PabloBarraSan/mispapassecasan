<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

/** Simple IP rate limit stored in data/rate_limit.json */
function rate_limit_ok(string $bucketKey, int $max = 8, int $window = 3600): bool
{
    $file = data_dir() . '/rate_limit.json';
    $now = time();
    $data = [];
    if (is_file($file)) {
        $data = json_decode(file_get_contents($file) ?: '{}', true) ?: [];
    }
    $ip = client_ip();
    $key = $bucketKey . ':' . $ip;
    $bucket = $data[$key] ?? [];
    $bucket = array_values(array_filter($bucket, static fn($t) => ($now - (int)$t) < $window));
    if (count($bucket) >= $max) {
        return false;
    }
    $bucket[] = $now;
    $data[$key] = $bucket;
    foreach ($data as $k => $times) {
        $filtered = array_values(array_filter($times, static fn($t) => ($now - (int)$t) < $window));
        if ($filtered === []) {
            unset($data[$k]);
        } else {
            $data[$k] = $filtered;
        }
    }
    file_put_contents($file, json_encode($data), LOCK_EX);
    return true;
}
