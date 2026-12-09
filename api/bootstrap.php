<?php
declare(strict_types=1);
require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/services/JournalService.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_name(SESSION_NAME);
    session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']),'samesite'=>'Lax']);
    session_start();
}
function json_input(): array { $raw=file_get_contents('php://input'); $data=json_decode($raw ?: '[]',true); return is_array($data)?$data:[]; }
function respond(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function method(): string { return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'); }
function require_method(string $expected): void { if(method()!==$expected) respond(['error'=>'Method not allowed'],405); }
function current_user(): array { return require_auth(); }
function tenant_id(): int { $u=current_user(); if (($u['role']??'')==='superadmin' || empty($u['school_id'])) respond(['error'=>'School context required'],403); return (int)$u['school_id']; }
function audit(string $action, ?string $entity=null, ?int $entityId=null, array $details=[]): void { try { $u=$_SESSION['user']??[]; $q=db()->prepare('INSERT INTO audit_logs(school_id,user_id,action,entity,entity_id,details,ip_address) VALUES(?,?,?,?,?,?,?)'); $q->execute([$u['school_id']??null,$u['id']??null,$action,$entity,$entityId,json_encode($details),$_SERVER['REMOTE_ADDR']??null]); } catch(Throwable $e) { error_log('Audit log failed: '.$e->getMessage()); } }
