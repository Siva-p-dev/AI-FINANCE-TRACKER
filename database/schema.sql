-- FinWise AI — Normalized Relational Database Schema (MySQL 8.0+)
-- Execute this script in MySQL Workbench or via mysql CLI.

CREATE DATABASE IF NOT EXISTS finwise_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE finwise_ai;

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  currency ENUM('INR', 'USD', 'EUR', 'GBP') NOT NULL DEFAULT 'INR',
  theme_preference ENUM('light', 'dark') NOT NULL DEFAULT 'light',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  type ENUM('income', 'expense') NOT NULL,
  color VARCHAR(20) NOT NULL DEFAULT '#64748B',
  is_default TINYINT(1) NOT NULL DEFAULT 1,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_categories_type (type),
  INDEX idx_categories_user (user_id),
  CONSTRAINT fk_categories_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT NULL,
  title VARCHAR(120) NOT NULL,
  amount DECIMAL(14, 2) NOT NULL,
  type ENUM('income', 'expense') NOT NULL,
  category VARCHAR(60) NOT NULL,
  description VARCHAR(400) NOT NULL DEFAULT '',
  transaction_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_transactions_user_date (user_id, transaction_date),
  INDEX idx_transactions_user_type (user_id, type),
  INDEX idx_transactions_user_cat (user_id, category),
  CONSTRAINT fk_transactions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_transactions_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Budgets table
CREATE TABLE IF NOT EXISTS budgets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  month CHAR(7) NOT NULL,
  category VARCHAR(60) NOT NULL,
  amount DECIMAL(14, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_budgets_user_month_cat (user_id, month, category),
  CONSTRAINT fk_budgets_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Savings Goals table
CREATE TABLE IF NOT EXISTS savings_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(120) NOT NULL,
  target_amount DECIMAL(14, 2) NOT NULL,
  current_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  target_date DATE NOT NULL,
  notes VARCHAR(400) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_savings_goals_user (user_id),
  CONSTRAINT fk_savings_goals_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. AI Insights table
CREATE TABLE IF NOT EXISTS ai_insights (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  month CHAR(7) NOT NULL,
  title VARCHAR(120) NOT NULL,
  summary TEXT NOT NULL,
  severity ENUM('positive', 'neutral', 'warning', 'alert') NOT NULL DEFAULT 'neutral',
  category VARCHAR(60) NOT NULL DEFAULT 'General',
  metric_label VARCHAR(60) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ai_insights_user_month (user_id, month),
  CONSTRAINT fk_ai_insights_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Chat History table
CREATE TABLE IF NOT EXISTS chat_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  role ENUM('user', 'assistant') NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chat_history_user_created (user_id, created_at),
  CONSTRAINT fk_chat_history_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default categories (idempotent)
INSERT INTO categories (name, type, color, is_default, user_id)
SELECT seed.name, seed.type, seed.color, 1, NULL
FROM (
  SELECT 'Salary' AS name, 'income' AS type, '#12B76A' AS color
  UNION ALL SELECT 'Freelancing', 'income', '#0E9384'
  UNION ALL SELECT 'Business', 'income', '#0284C7'
  UNION ALL SELECT 'Investments', 'income', '#7F56D9'
  UNION ALL SELECT 'Other Income', 'income', '#64748B'
  UNION ALL SELECT 'Food', 'expense', '#F04438'
  UNION ALL SELECT 'Shopping', 'expense', '#7F56D9'
  UNION ALL SELECT 'Transportation', 'expense', '#0284C7'
  UNION ALL SELECT 'Education', 'expense', '#0E9384'
  UNION ALL SELECT 'Healthcare', 'expense', '#D97706'
  UNION ALL SELECT 'Entertainment', 'expense', '#EC4899'
  UNION ALL SELECT 'Rent', 'expense', '#334155'
  UNION ALL SELECT 'Bills', 'expense', '#6366F1'
  UNION ALL SELECT 'Travel', 'expense', '#14B8A6'
  UNION ALL SELECT 'Other', 'expense', '#64748B'
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM categories c
  WHERE c.name = seed.name AND c.type = seed.type AND c.is_default = 1
);
