<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/config/database.php';
$host = env_first(['DB_HOST', 'MYSQLHOST'], '127.0.0.1');
$port = env_first(['DB_PORT', 'MYSQLPORT'], '3306');
$name = env_first(['DB_NAME', 'MYSQLDATABASE'], 'ecole_saas');
$user = env_first(['DB_USER', 'MYSQLUSER'], 'root');
$pass = env_first(['DB_PASS', 'MYSQLPASSWORD'], '');
$pdo = new PDO("mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4", $user, $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$has = $pdo->query("SHOW TABLES LIKE 'users'")->fetch();
if ($has) { echo "Schema deja present.\n"; exit(0); }
$sql = file_get_contents(__DIR__ . '/../database/schema.sql');
$sql = preg_replace('/^\s*--.*$/m', '', $sql);
foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) {
    if (preg_match('/^(CREATE DATABASE|USE)\b/i', $stmt)) continue;
    $pdo->exec($stmt);
}
echo "Schema importe.\n";
