<?php
declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php')), '/');
$route = isset($_GET['route']) ? '/' . ltrim((string)$_GET['route'], '/') : '/' . ltrim(substr($path, strlen($base)), '/');
$input = json_input();

try {
    if ($route === '/health' && method() === 'GET') {
        respond(['status' => 'ok', 'service' => 'school-saas-api', 'database' => 'not_checked']);
    }

    // Authentication: school_id and role are always taken from the server-side session.
    if ($route === '/auth/login' && method() === 'POST') {
        $login = trim((string)($input['login'] ?? ''));
        $password = (string)($input['password'] ?? '');
        if ($login === '' || $password === '') respond(['error' => 'Identifiant et mot de passe requis'], 422);
        $q = db()->prepare("SELECT u.id,u.school_id,u.full_name,u.username,u.email,u.password_hash,u.role,u.status,
            s.status AS school_status FROM users u LEFT JOIN schools s ON s.id=u.school_id
            WHERE u.username=? OR u.email=? LIMIT 1");
        $q->execute([$login, $login]);
        $u = $q->fetch();
        if (!$u || $u['status'] !== 'active' ||
            (($u['role'] ?? '') !== 'superadmin' && ($u['school_status'] ?? '') === 'suspended') ||
            !password_verify($password, $u['password_hash'])) {
            respond(['error' => 'Identifiants invalides ou compte/école désactivé'], 401);
        }
        session_regenerate_id(true);
        unset($u['password_hash'], $u['school_status']);
        $_SESSION['user'] = $u;
        audit('login');
        respond(['user' => $u]);
    }
    if ($route === '/auth/logout' && method() === 'POST') {
        if (isset($_SESSION['user'])) audit('logout');
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
        }
        session_destroy();
        respond(['message' => 'Déconnexion réussie']);
    }
    if ($route === '/auth/me' && method() === 'GET') respond(['user' => current_user()]);

    // Global administration. No school tenant can call these endpoints.
    if ($route === '/superadmin/schools' && method() === 'GET') {
        require_role(['superadmin']);
        $rows = db()->query("SELECT s.id,s.name,s.code,s.status,s.plan,s.subscription_end,s.created_at,
            COUNT(DISTINCT u.id) users_count,
            (SELECT COUNT(*) FROM students st WHERE st.school_id=s.id) students_count
            FROM schools s LEFT JOIN users u ON u.school_id=s.id GROUP BY s.id ORDER BY s.id DESC")->fetchAll();
        respond(['schools' => $rows]);
    }
    if ($route === '/superadmin/schools' && method() === 'POST') {
        require_role(['superadmin']);
        $name = trim((string)($input['name'] ?? ''));
        $code = strtoupper(trim((string)($input['code'] ?? '')));
        $adminName = trim((string)($input['admin_name'] ?? ''));
        $username = trim((string)($input['admin_username'] ?? ''));
        $password = (string)($input['admin_password'] ?? '');
        if ($name === '' || !preg_match('/^[A-Z0-9_-]{3,40}$/', $code) || $adminName === '' ||
            !preg_match('/^[A-Za-z0-9_.-]{3,80}$/', $username) || strlen($password) < 10) {
            respond(['error' => 'Vérifiez les champs. Code: 3-40 caractères A-Z/0-9/_/-. Identifiant: 3 caractères min. Mot de passe: 10 caractères min.'], 422);
        }
        $pdo = db();
        $pdo->beginTransaction();
        try {
            $q = $pdo->prepare("INSERT INTO schools(name,code,status,plan) VALUES(?,?,'trial','basic')");
            $q->execute([$name, $code]);
            $schoolId = (int)$pdo->lastInsertId();
            $q = $pdo->prepare("INSERT INTO users(school_id,full_name,username,password_hash,role) VALUES(?,?,?,?, 'admin')");
            $q->execute([$schoolId, $adminName, $username, password_hash($password, PASSWORD_DEFAULT)]);
            $pdo->commit();
            audit('school_created', 'school', $schoolId);
            respond(['message' => 'École créée avec son compte directeur', 'school_id' => $schoolId], 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }
    if (preg_match('#^/superadmin/schools/(\d+)/status$#', $route, $m) && method() === 'PATCH') {
        require_role(['superadmin']);
        $status = (string)($input['status'] ?? '');
        if (!in_array($status, ['trial', 'active', 'suspended'], true)) respond(['error' => 'Statut invalide'], 422);
        $q = db()->prepare('UPDATE schools SET status=? WHERE id=?');
        $q->execute([$status, (int)$m[1]]);
        if ($q->rowCount() === 0) {
            $check = db()->prepare('SELECT id,status FROM schools WHERE id=?'); $check->execute([(int)$m[1]]); $existing = $check->fetch();
            if (!$existing) respond(['error' => 'École introuvable'], 404);
        }
        audit('school_status_updated', 'school', (int)$m[1], ['status' => $status]);
        respond(['message' => 'Statut mis à jour', 'status' => $status]);
    }

    // School-scoped class listing and creation.
    if ($route === '/classes' && method() === 'GET') {
        require_role(['admin', 'teacher', 'accountant']);
        $schoolId = tenant_id();
        $q = db()->prepare('SELECT id,name,level,capacity,school_year FROM classes WHERE school_id=? ORDER BY name');
        $q->execute([$schoolId]); respond(['classes' => $q->fetchAll()]);
    }
    if ($route === '/classes' && method() === 'POST') {
        require_role(['admin']);
        $schoolId = tenant_id();
        $name = trim((string)($input['name'] ?? ''));
        $level = trim((string)($input['level'] ?? ''));
        $capacity = filter_var($input['capacity'] ?? 25, FILTER_VALIDATE_INT);
        $year = trim((string)($input['school_year'] ?? '2026-2027'));
        if ($name === '' || $capacity === false || $capacity < 1 || $capacity > 500 || $year === '') respond(['error' => 'Nom, capacité (1-500) et année scolaire requis'], 422);
        $q = db()->prepare('INSERT INTO classes(school_id,name,level,capacity,school_year) VALUES(?,?,?,?,?)');
        $q->execute([$schoolId, $name, $level ?: null, $capacity, $year]);
        $id = (int)db()->lastInsertId(); audit('class_created', 'class', $id);
        respond(['id' => $id, 'message' => 'Classe créée'], 201);
    }

    // Tenant-scoped student operations. Never accept school_id from the request body.
    if ($route === '/students' && method() === 'GET') {
        $user = require_role(['admin', 'parent', 'accountant']);
        $schoolId = tenant_id();
        $sql = 'SELECT id,student_number,full_name,class_id,parent_id,birth_date,status,school_year FROM students WHERE school_id=?';
        $params = [$schoolId];
        if ($user['role'] === 'parent') {
            $q = db()->prepare('SELECT id FROM parents WHERE school_id=? AND user_id=?');
            $q->execute([$schoolId, $user['id']]); $parent = $q->fetch();
            if (!$parent) respond(['students' => []]);
            $sql .= ' AND parent_id=?'; $params[] = $parent['id'];
        }
        $sql .= ' ORDER BY full_name';
        $q = db()->prepare($sql); $q->execute($params);
        respond(['students' => $q->fetchAll()]);
    }
    if ($route === '/students' && method() === 'POST') {
        require_role(['admin']);
        $schoolId = tenant_id();
        $number = trim((string)($input['student_number'] ?? ''));
        $name = trim((string)($input['full_name'] ?? ''));
        if ($number === '' || $name === '') respond(['error' => 'Matricule et nom requis'], 422);
        $classId = !empty($input['class_id']) ? (int)$input['class_id'] : null;
        $parentId = !empty($input['parent_id']) ? (int)$input['parent_id'] : null;
        if ($classId !== null) {
            $q = db()->prepare('SELECT id FROM classes WHERE id=? AND school_id=?'); $q->execute([$classId, $schoolId]);
            if (!$q->fetch()) respond(['error' => 'Classe introuvable dans cette école'], 422);
        }
        if ($parentId !== null) {
            $q = db()->prepare('SELECT id FROM parents WHERE id=? AND school_id=?'); $q->execute([$parentId, $schoolId]);
            if (!$q->fetch()) respond(['error' => 'Parent introuvable dans cette école'], 422);
        }
        $birthDate = $input['birth_date'] ?? null;
        if ($birthDate !== null && $birthDate !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$birthDate)) respond(['error' => 'Date de naissance invalide (AAAA-MM-JJ)'], 422);
        $q = db()->prepare('INSERT INTO students(school_id,student_number,full_name,class_id,parent_id,birth_date,school_year) VALUES(?,?,?,?,?,?,?)');
        $q->execute([$schoolId, $number, $name, $classId, $parentId, $birthDate ?: null, $input['school_year'] ?? '2026-2027']);
        $id = (int)db()->lastInsertId(); audit('student_created', 'student', $id);
        respond(['id' => $id, 'message' => 'Élève créé'], 201);
    }
    if (preg_match('#^/students/(\d+)$#', $route, $m) && method() === 'GET') {
        $user = require_role(['admin', 'parent', 'accountant']); $schoolId = tenant_id();
        $q = db()->prepare('SELECT id,student_number,full_name,class_id,parent_id,birth_date,status,school_year FROM students WHERE id=? AND school_id=?');
        $q->execute([(int)$m[1], $schoolId]); $row = $q->fetch();
        if (!$row) respond(['error' => 'Élève introuvable'], 404);
        if ($user['role'] === 'parent') {
            $p = db()->prepare('SELECT id FROM parents WHERE school_id=? AND user_id=?'); $p->execute([$schoolId, $user['id']]); $parent = $p->fetch();
            if (!$parent || (int)$row['parent_id'] !== (int)$parent['id']) respond(['error' => 'Élève introuvable'], 404);
        }
        respond(['student' => $row]);
    }

    if ($route === '/dashboard/summary' && method() === 'GET') {
        $user = require_role(['admin', 'accountant', 'superadmin']);
        if ($user['role'] === 'superadmin') {
            $r = db()->query('SELECT (SELECT COUNT(*) FROM schools) schools,(SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM students) students')->fetch();
            respond(['summary' => $r]);
        }
        $schoolId = tenant_id();
        $q = db()->prepare('SELECT (SELECT COUNT(*) FROM students WHERE school_id=?) students,(SELECT COUNT(*) FROM classes WHERE school_id=?) classes,(SELECT COALESCE(SUM(amount),0) FROM payments WHERE school_id=? AND status="paid") revenue');
        $q->execute([$schoolId, $schoolId, $schoolId]); respond(['summary' => $q->fetch()]);
    }
    respond(['error' => 'Route not found'], 404);
} catch (PDOException $e) {
    error_log($e->getMessage());
    $code = $e->getCode() === '23000' ? 409 : 500;
    respond(['error' => $code === 409 ? 'Conflit de données (doublon ou relation invalide)' : 'Erreur base de données'], $code);
} catch (Throwable $e) {
    error_log($e->getMessage()); respond(['error' => 'Erreur interne du serveur'], 500);
}
