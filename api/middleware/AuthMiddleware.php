<?php
declare(strict_types=1);
function require_auth(): array {
    $u = $_SESSION['user'] ?? null;
    if (!$u || empty($u['id'])) respond(['error'=>'Authentication required'],401);
    return $u;
}
