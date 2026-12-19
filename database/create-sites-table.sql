-- Sites table — stores all managed site configurations
-- Run this against the ProjectTracker database

CREATE TABLE IF NOT EXISTS sites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(10) DEFAULT '🌐',
  db_name VARCHAR(100) DEFAULT '',
  domain VARCHAR(255) DEFAULT '',
  local_port INT DEFAULT 5173,
  db_prefix VARCHAR(50) DEFAULT '',
  theme_color VARCHAR(20) DEFAULT '#6366f1',
  is_active TINYINT(1) DEFAULT 1,
  description TEXT,
  repo_url VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_is_active (is_active),
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial sites
INSERT INTO sites (id, name, icon, db_name, domain, local_port, theme_color, is_active, description) VALUES
  (1, 'CardSparky',     '🃏', 'CardSparky',     'cardsparky.com',     5173, '#6366f1', 1, 'Trading card management platform with subscription model'),
  (2, 'CaseCipher',     '🔍', 'CaseCipher',     'casecipher.com',     5175, '#ef4444', 1, 'True crime information database with maps and timelines'),
  (3, 'Denick',         '🛡️', 'Denick',         'denick.com',         5174, '#3b82f6', 1, 'Admin portal for managing all sites'),
  (4, 'SoccerBeacon',   '⚽', 'SoccerBeacon',   'soccerbeacon.com',   3000, '#10b981', 1, 'Global soccer coverage — leagues, stats, teams, schedules'),
  (5, 'CardVaultIndex', '🔐', 'CardVaultIndex', 'cardvaultindex.com', 51762, '#f59e0b', 1, 'Pokémon TCG price tracker & card database with affiliate monetization')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  icon = VALUES(icon),
  domain = VALUES(domain),
  local_port = VALUES(local_port),
  theme_color = VALUES(theme_color),
  is_active = VALUES(is_active),
  description = VALUES(description);
