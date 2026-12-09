CREATE DATABASE IF NOT EXISTS ecole_saas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecole_saas;

CREATE TABLE IF NOT EXISTS schools (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  status ENUM('trial','active','suspended') NOT NULL DEFAULT 'trial',
  plan VARCHAR(40) NOT NULL DEFAULT 'basic',
  subscription_end DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(160) NOT NULL,
  username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(190) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('superadmin','admin','teacher','parent','student','accountant') NOT NULL,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_school FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE RESTRICT,
  INDEX idx_users_school_role (school_id, role),
  CONSTRAINT chk_superadmin_school CHECK ((role = 'superadmin' AND school_id IS NULL) OR (role <> 'superadmin' AND school_id IS NOT NULL))
) ENGINE=InnoDB;

-- School-scoped academic and administrative tables. Every tenant-owned row carries school_id.
CREATE TABLE IF NOT EXISTS classes (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(100) NOT NULL, level VARCHAR(80) NULL, capacity INT UNSIGNED DEFAULT 25,
 school_year VARCHAR(20) NOT NULL DEFAULT '2026-2027', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_class_school_name_year (school_id,name,school_year), INDEX(school_id),
 FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS teachers (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 user_id BIGINT UNSIGNED NULL, full_name VARCHAR(160) NOT NULL, phone VARCHAR(40) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(school_id),
 FOREIGN KEY (school_id) REFERENCES schools(id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS parents (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 user_id BIGINT UNSIGNED NULL, full_name VARCHAR(160) NOT NULL, phone VARCHAR(40) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(school_id),
 FOREIGN KEY (school_id) REFERENCES schools(id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS students (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 class_id BIGINT UNSIGNED NULL, parent_id BIGINT UNSIGNED NULL, student_number VARCHAR(60) NOT NULL,
 full_name VARCHAR(160) NOT NULL, birth_date DATE NULL, status ENUM('active','inactive') DEFAULT 'active',
 school_year VARCHAR(20) NOT NULL DEFAULT '2026-2027', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_student_number_school (school_id,student_number), INDEX idx_students_school_name(school_id,full_name),
 FOREIGN KEY (school_id) REFERENCES schools(id), FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL,
 FOREIGN KEY (parent_id) REFERENCES parents(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS subjects (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(120) NOT NULL, coefficient DECIMAL(5,2) NOT NULL DEFAULT 1,
 UNIQUE KEY uq_subject_school_name(school_id,name), INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS rooms (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(100) NOT NULL, capacity INT UNSIGNED NULL, INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS timetable_slots (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 class_id BIGINT UNSIGNED NOT NULL, teacher_id BIGINT UNSIGNED NULL, subject_id BIGINT UNSIGNED NULL,
 room_id BIGINT UNSIGNED NULL, weekday TINYINT UNSIGNED NOT NULL, starts_at TIME NOT NULL, ends_at TIME NOT NULL,
 school_year VARCHAR(20) NOT NULL, INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id),
 FOREIGN KEY (class_id) REFERENCES classes(id), FOREIGN KEY (teacher_id) REFERENCES teachers(id),
 FOREIGN KEY (subject_id) REFERENCES subjects(id), FOREIGN KEY (room_id) REFERENCES rooms(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS assessments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 class_id BIGINT UNSIGNED NOT NULL, subject_id BIGINT UNSIGNED NOT NULL, title VARCHAR(160) NOT NULL,
 assessment_date DATE NULL, term VARCHAR(40) NULL, INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id),
 FOREIGN KEY (class_id) REFERENCES classes(id), FOREIGN KEY (subject_id) REFERENCES subjects(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS grades (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 assessment_id BIGINT UNSIGNED NOT NULL, student_id BIGINT UNSIGNED NOT NULL, score DECIMAL(5,2) NOT NULL,
 comment TEXT NULL, INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id),
 FOREIGN KEY (assessment_id) REFERENCES assessments(id), FOREIGN KEY (student_id) REFERENCES students(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS payments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 student_id BIGINT UNSIGNED NOT NULL, receipt_number VARCHAR(80) NOT NULL, amount DECIMAL(10,2) NOT NULL,
 payment_date DATE NOT NULL, method VARCHAR(40) NULL, status ENUM('paid','pending','cancelled') DEFAULT 'paid',
 UNIQUE KEY uq_receipt_school(school_id,receipt_number), INDEX(school_id),
 FOREIGN KEY (school_id) REFERENCES schools(id), FOREIGN KEY (student_id) REFERENCES students(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS attendance (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 student_id BIGINT UNSIGNED NOT NULL, attendance_date DATE NOT NULL, status ENUM('present','absent','late','justified') NOT NULL,
 INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id), FOREIGN KEY (student_id) REFERENCES students(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS homework (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 class_id BIGINT UNSIGNED NOT NULL, teacher_id BIGINT UNSIGNED NULL, title VARCHAR(180) NOT NULL,
 description TEXT NULL, due_date DATE NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id), FOREIGN KEY (class_id) REFERENCES classes(id),
 FOREIGN KEY (teacher_id) REFERENCES teachers(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS messages (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NOT NULL,
 sender_user_id BIGINT UNSIGNED NOT NULL, recipient_user_id BIGINT UNSIGNED NULL,
 subject VARCHAR(180) NOT NULL, body TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(school_id), FOREIGN KEY (school_id) REFERENCES schools(id),
 FOREIGN KEY (sender_user_id) REFERENCES users(id), FOREIGN KEY (recipient_user_id) REFERENCES users(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS audit_logs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, school_id BIGINT UNSIGNED NULL,
 user_id BIGINT UNSIGNED NULL, action VARCHAR(100) NOT NULL, entity VARCHAR(100) NULL,
 entity_id BIGINT UNSIGNED NULL, details JSON NULL, ip_address VARCHAR(45) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(school_id,created_at),
 FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE SET NULL,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
