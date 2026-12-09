<?php
declare(strict_types=1);
/** Central audit helper for future controllers. The current router calls audit() in bootstrap.php. */
final class JournalService {
    public static function record(PDO $pdo, ?int $schoolId, ?int $userId, string $action, ?string $entity = null, ?int $entityId = null, array $details = []): void {
        $stmt = $pdo->prepare('INSERT INTO audit_logs(school_id,user_id,action,entity,entity_id,details,ip_address) VALUES(?,?,?,?,?,?,?)');
        $stmt->execute([$schoolId, $userId, $action, $entity, $entityId, json_encode($details, JSON_UNESCAPED_UNICODE), $_SERVER['REMOTE_ADDR'] ?? null]);
    }
}
