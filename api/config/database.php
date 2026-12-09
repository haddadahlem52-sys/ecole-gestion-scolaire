<?php
declare(strict_types=1);
function env_first(array $keys, string $default = ''): string {
    foreach ($keys as $k) { $v = getenv($k); if ($v !== false && $v !== '') return $v; }
    return $default;
}
function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $host = env_first(['DB_HOST', 'MYSQLHOST'], '127.0.0.1');
    $port = env_first(['DB_PORT', 'MYSQLPORT'], '3306');
    $name = env_first(['DB_NAME', 'MYSQLDATABASE'], 'ecole_saas');
    $user = env_first(['DB_USER', 'MYSQLUSER'], 'root');
    $pass = env_first(['DB_PASS', 'MYSQLPASSWORD'], '');
    $pdo = new PDO("mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}
