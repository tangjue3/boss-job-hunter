-- Boss job data database schema
-- Run: mysql -uroot -p123456 < schema.sql

DROP DATABASE IF EXISTS boss;
CREATE DATABASE boss DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE boss;

CREATE TABLE jobs (
  detailUrl        VARCHAR(500) PRIMARY KEY,
  title            VARCHAR(500),
  salary           VARCHAR(50),
  company          VARCHAR(200),
  companyLocation  VARCHAR(200),
  tags             TEXT,
  labels           TEXT,
  hr               VARCHAR(100),
  firstSeenAt      DATETIME,
  lastSeenAt       DATETIME,
  source           VARCHAR(200),
  INDEX idx_company (company),
  INDEX idx_location (companyLocation),
  INDEX idx_salary (salary)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE details (
  detailUrl         VARCHAR(500) PRIMARY KEY,
  jobDescription    MEDIUMTEXT,
  jobRequirements   MEDIUMTEXT,
  jobDescriptionFull MEDIUMTEXT,
  welfare           TEXT,
  hr                VARCHAR(100),
  companyIndustry   VARCHAR(100),
  companyScale      VARCHAR(50),
  companyStage      VARCHAR(50),
  companyIntro      MEDIUMTEXT,
  fetchedAt         DATETIME,
  INDEX idx_industry (companyIndustry),
  INDEX idx_scale (companyScale)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE imports (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  filename    VARCHAR(200) UNIQUE,
  importedAt  DATETIME,
  listCount   INT DEFAULT 0,
  detailCount INT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- HR对话助手表结构
-- ============================================

-- 会话表：每个HR一个独立会话
CREATE TABLE chat_sessions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  job_id          INT,                    -- 关联岗位ID（可选）
  hr_name         VARCHAR(100),           -- HR姓名
  hr_company      VARCHAR(200),           -- HR公司
  job_title       VARCHAR(200),           -- 岗位名称
  session_title   VARCHAR(300),           -- 会话标题："岗位 - 公司"
  negotiation_stage VARCHAR(50) DEFAULT 'initial_contact',
  hr_profile      JSON,                   -- AI总结的HR画像
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_updated (updated_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 消息表：完整对话记录
CREATE TABLE chat_messages (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  session_id          INT NOT NULL,
  role                ENUM('hr', 'ai_options', 'you') NOT NULL,
  content             TEXT NOT NULL,
  ai_options          JSON,               -- 3个回复选项
  selected_option_id  INT,                -- 你选了哪个
  ai_analysis         JSON,               -- 意图分析
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
  INDEX idx_session_time (session_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
