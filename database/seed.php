<?php
declare(strict_types=1);
// Run once from the project root: php database/seed.php
require_once __DIR__ . '/../api/config/database.php';
$pdo=db();
$pdo->beginTransaction();
try {
  $pdo->exec("INSERT INTO schools(name,code,status,plan) VALUES ('École Démo A','ECOLE-A','active','basic'),('École Démo B','ECOLE-B','active','basic') ON DUPLICATE KEY UPDATE name=VALUES(name)");
  $schools=$pdo->query("SELECT code,id FROM schools WHERE code IN ('ECOLE-A','ECOLE-B')")->fetchAll(PDO::FETCH_KEY_PAIR);
  $accounts=[
    [null,'Super Administrateur','superadmin','superadmin','ChangeMe!2026'],
    [$schools['ECOLE-A'],'Directeur École A','directeur_a','admin','EcoleA!2026Demo'],
    [$schools['ECOLE-B'],'Directeur École B','directeur_b','admin','EcoleB!2026Demo'],
  ];
  $find=$pdo->prepare('SELECT id FROM users WHERE username=?');
  $insert=$pdo->prepare('INSERT INTO users(school_id,full_name,username,password_hash,role) VALUES(?,?,?,?,?)');
  foreach($accounts as $a){ $find->execute([$a[2]]); if(!$find->fetch()) $insert->execute([$a[0],$a[1],$a[2],password_hash($a[4],PASSWORD_DEFAULT),$a[3]]); }
  $ins=$pdo->prepare('INSERT IGNORE INTO classes(school_id,name,level,capacity,school_year) VALUES(?,?,?,?,?)');
  $stu=$pdo->prepare('INSERT IGNORE INTO students(school_id,student_number,full_name,school_year) VALUES(?,?,?,?)');
  foreach([['ECOLE-A','A-1','A-Élève 1'],['ECOLE-A','A-2','A-Élève 2'],['ECOLE-B','B-1','B-Élève 1'],['ECOLE-B','B-2','B-Élève 2']] as $x){$sid=(int)$schools[$x[0]];$ins->execute([$sid,'Classe 1','Primaire',30,'2026-2027']);$stu->execute([$sid,$x[1],$x[2],'2026-2027']);}
  $pdo->commit();
  echo "Demo seed completed.\nSuper Admin: superadmin / ChangeMe!2026\nDirector A: directeur_a / EcoleA!2026Demo\nDirector B: directeur_b / EcoleB!2026Demo\nChange these passwords before any public deployment.\n";
} catch(Throwable $e){$pdo->rollBack();fwrite(STDERR,$e->getMessage()."\n");exit(1);}
