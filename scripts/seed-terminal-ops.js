import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
dotenv.config()

async function main() {
  const pool = await mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'tex7275_Auth',
    port: process.env.DB_PORT || 3306
  })

  const tables = [
    `CREATE TABLE IF NOT EXISTS terminal_logs (id INT AUTO_INCREMENT PRIMARY KEY, terminal_id INT DEFAULT NULL, terminal_name VARCHAR(100) DEFAULT NULL, level ENUM('error','warning','info','debug') DEFAULT 'info', message TEXT, source VARCHAR(100) DEFAULT NULL, site_id INT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_level (level), INDEX idx_terminal (terminal_id), INDEX idx_created (created_at), INDEX idx_site (site_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS terminal_metrics (id INT AUTO_INCREMENT PRIMARY KEY, terminal_id INT DEFAULT NULL, terminal_name VARCHAR(100) DEFAULT NULL, cpu_percent FLOAT DEFAULT 0, memory_percent FLOAT DEFAULT 0, disk_percent FLOAT DEFAULT 0, response_time_ms INT DEFAULT 0, request_count INT DEFAULT 0, error_count INT DEFAULT 0, site_id INT DEFAULT NULL, recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_terminal (terminal_id), INDEX idx_recorded (recorded_at), INDEX idx_site (site_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS terminal_instances (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, command VARCHAR(500) DEFAULT NULL, folder VARCHAR(500) DEFAULT NULL, status ENUM('running','stopped','restarting','error') DEFAULT 'stopped', site_id INT DEFAULT NULL, last_restart TIMESTAMP NULL, last_health_check TIMESTAMP NULL, uptime_seconds INT DEFAULT 0, pid INT DEFAULT NULL, port INT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, INDEX idx_site (site_id), INDEX idx_status (status)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS terminal_operations (id INT AUTO_INCREMENT PRIMARY KEY, terminal_id INT DEFAULT NULL, action ENUM('start','stop','restart','rolling_restart','health_check') DEFAULT NULL, status ENUM('pending','in_progress','completed','failed') DEFAULT 'pending', initiated_by INT DEFAULT NULL, message TEXT, site_id INT DEFAULT NULL, started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, completed_at TIMESTAMP NULL, INDEX idx_terminal (terminal_id), INDEX idx_site (site_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS backup_records (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, type ENUM('full','incremental','differential') DEFAULT 'full', status ENUM('pending','running','completed','failed','verified') DEFAULT 'pending', size_bytes BIGINT DEFAULT 0, databases_included TEXT, storage_location VARCHAR(500) DEFAULT NULL, retention_days INT DEFAULT 30, encryption_enabled TINYINT(1) DEFAULT 1, verified_at TIMESTAMP NULL, site_id INT DEFAULT NULL, started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, completed_at TIMESTAMP NULL, INDEX idx_status (status), INDEX idx_site (site_id), INDEX idx_started (started_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS security_events (id INT AUTO_INCREMENT PRIMARY KEY, event_type ENUM('failed_login','brute_force','unusual_access','ssl_expiry','vulnerability','rate_limit','ddos_attempt') DEFAULT 'failed_login', severity ENUM('low','medium','high','critical') DEFAULT 'medium', source_ip VARCHAR(45) DEFAULT NULL, user_id INT DEFAULT NULL, message TEXT, details JSON DEFAULT NULL, resolved TINYINT(1) DEFAULT 0, resolved_by INT DEFAULT NULL, resolved_at TIMESTAMP NULL, site_id INT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_type (event_type), INDEX idx_severity (severity), INDEX idx_site (site_id), INDEX idx_created (created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS db_metrics (id INT AUTO_INCREMENT PRIMARY KEY, database_name VARCHAR(100) NOT NULL, connections_active INT DEFAULT 0, connections_idle INT DEFAULT 0, connections_queued INT DEFAULT 0, slow_queries INT DEFAULT 0, avg_query_time_ms FLOAT DEFAULT 0, total_queries INT DEFAULT 0, replication_lag_ms INT DEFAULT 0, table_count INT DEFAULT 0, total_size_mb FLOAT DEFAULT 0, recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_db (database_name), INDEX idx_recorded (recorded_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS runbooks (id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255) NOT NULL, category ENUM('startup','troubleshooting','escalation','incident','maintenance','reference') DEFAULT 'reference', content LONGTEXT, version INT DEFAULT 1, author_id INT DEFAULT NULL, site_id INT DEFAULT NULL, is_active TINYINT(1) DEFAULT 1, last_used_at TIMESTAMP NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, INDEX idx_category (category), INDEX idx_site (site_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS terminal_config (id INT AUTO_INCREMENT PRIMARY KEY, config_key VARCHAR(100) NOT NULL, config_value TEXT, config_type ENUM('string','number','boolean','json') DEFAULT 'string', description VARCHAR(500) DEFAULT NULL, site_id INT DEFAULT NULL, version INT DEFAULT 1, updated_by INT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY uk_key_site (config_key, site_id), INDEX idx_site (site_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS config_audit (id INT AUTO_INCREMENT PRIMARY KEY, config_key VARCHAR(100) NOT NULL, old_value TEXT, new_value TEXT, changed_by INT DEFAULT NULL, site_id INT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_key (config_key), INDEX idx_site (site_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS terminal_alerts (id INT AUTO_INCREMENT PRIMARY KEY, type ENUM('critical','warning','info') DEFAULT 'info', title VARCHAR(255) NOT NULL, message TEXT, terminal_name VARCHAR(100) DEFAULT NULL, acknowledged TINYINT(1) DEFAULT 0, acknowledged_by INT DEFAULT NULL, site_id INT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX idx_type (type), INDEX idx_site (site_id), INDEX idx_ack (acknowledged)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  ]

  for (const sql of tables) {
    await pool.query(sql)
  }
  console.log('All 11 tables created successfully')

  // Seed terminal instances for Denick (site 3)
  const [existing] = await pool.query('SELECT COUNT(*) as c FROM terminal_instances WHERE site_id = 3')
  if (existing[0].c === 0) {
    const instances = [
      ['API Server 1', 'npm run start', '/home/deploy/denick', 'running', 3, 3001],
      ['API Server 2', 'npm run start', '/home/deploy/denick', 'running', 3, 3002],
      ['API Server 3', 'npm run start', '/home/deploy/denick', 'running', 3, 3003],
      ['API Server 4', 'npm run start', '/home/deploy/denick', 'running', 3, 3004],
      ['API Server 5', 'npm run start', '/home/deploy/denick', 'running', 3, 3005],
      ['Background Worker 1', 'node workers/queue-processor.js', '/home/deploy/denick', 'running', 3, null],
      ['Background Worker 2', 'node workers/email-sender.js', '/home/deploy/denick', 'running', 3, null],
      ['Cache Server', 'redis-server --port 6379', '/usr/local/bin', 'running', 3, 6379],
      ['Monitoring Agent', 'node monitoring/health-check.js', '/home/deploy/denick', 'running', 3, null],
      ['Backup Service', 'node services/backup-manager.js', '/home/deploy/denick', 'running', 3, null],
    ]
    for (const [name, command, folder, status, siteId, port] of instances) {
      await pool.query(
        'INSERT INTO terminal_instances (name, command, folder, status, site_id, port, last_restart) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [name, command, folder, status, siteId, port]
      )
    }
    console.log('Seeded 10 terminal instances for Denick')
  } else {
    console.log('Terminal instances already exist, skipping seed')
  }

  // Seed sample runbooks
  const [rbCount] = await pool.query('SELECT COUNT(*) as c FROM runbooks')
  if (rbCount[0].c === 0) {
    const runbooks = [
      ['Server Startup Procedure', 'startup', 'Step 1: Check all dependencies are available\nStep 2: Verify database connectivity\nStep 3: Start Redis cache server\nStep 4: Start API servers (rolling start)\nStep 5: Verify health endpoints\nStep 6: Monitor for 5 minutes\nStep 7: Clear CDN cache if needed'],
      ['High CPU Troubleshooting', 'troubleshooting', '1. Check which process is consuming CPU: top -c\n2. Check for infinite loops in recent deployments\n3. Review slow query log for DB-intensive operations\n4. Check if background workers are stuck\n5. Consider scaling horizontally if sustained\n6. Restart affected terminal if immediate relief needed'],
      ['Incident Response Playbook', 'incident', 'SEVERITY LEVELS:\n- P1 (Critical): All services down, data loss\n- P2 (High): Major feature unavailable\n- P3 (Medium): Degraded performance\n- P4 (Low): Minor issues\n\nRESPONSE STEPS:\n1. Acknowledge incident within 5 minutes\n2. Assess severity and impact\n3. Communicate to stakeholders\n4. Implement fix or workaround\n5. Monitor resolution\n6. Post-incident review within 48 hours'],
      ['Database Maintenance Window', 'maintenance', 'Pre-maintenance:\n- Notify stakeholders 24h in advance\n- Create full backup\n- Document rollback plan\n\nDuring maintenance:\n- Put site in maintenance mode\n- Execute changes\n- Verify data integrity\n- Run validation queries\n\nPost-maintenance:\n- Remove maintenance mode\n- Monitor for errors\n- Confirm with stakeholders'],
      ['Escalation Procedures', 'escalation', 'Level 1 (On-call dev):\n- Response time: 15 minutes\n- Authority: Restart services, apply known fixes\n\nLevel 2 (Senior dev):\n- Response time: 30 minutes\n- Authority: Deploy hotfixes, modify configs\n\nLevel 3 (Tech lead):\n- Response time: 1 hour\n- Authority: Infrastructure changes, vendor contacts'],
      ['Quick Reference - Common Commands', 'reference', 'HEALTH CHECK:\n  curl http://localhost:3001/api/health\n\nRESTART SINGLE TERMINAL:\n  pm2 restart <id>\n\nVIEW LOGS:\n  pm2 logs <id> --lines 100\n\nDATABASE BACKUP:\n  mysqldump -u user -p database > backup.sql\n\nCLEAR CACHE:\n  redis-cli FLUSHDB\n\nCHECK DISK SPACE:\n  df -h'],
    ]
    for (const [title, category, content] of runbooks) {
      await pool.query('INSERT INTO runbooks (title, category, content) VALUES (?, ?, ?)', [title, category, content])
    }
    console.log('Seeded 6 sample runbooks')
  } else {
    console.log('Runbooks already exist, skipping seed')
  }

  // Seed default config for site 3
  const [cfgCount] = await pool.query('SELECT COUNT(*) as c FROM terminal_config WHERE site_id = 3')
  if (cfgCount[0].c === 0) {
    const defaults = [
      ['healthCheckInterval', '30', 'number', 'Health check interval in seconds'],
      ['alertThresholdCpu', '80', 'number', 'CPU alert threshold percentage'],
      ['alertThresholdMemory', '85', 'number', 'Memory alert threshold percentage'],
      ['alertThresholdDisk', '90', 'number', 'Disk alert threshold percentage'],
      ['backupSchedule', 'daily', 'string', 'Backup schedule frequency'],
      ['backupTime', '02:00', 'string', 'Backup time (24h format)'],
      ['logRetention', '30', 'number', 'Log retention in days'],
      ['enableAutoRestart', 'true', 'boolean', 'Auto-restart on failure'],
    ]
    for (const [key, value, type, desc] of defaults) {
      await pool.query(
        'INSERT INTO terminal_config (config_key, config_value, config_type, description, site_id) VALUES (?, ?, ?, ?, 3)',
        [key, value, type, desc]
      )
    }
    console.log('Seeded default config for site 3')
  } else {
    console.log('Config already exists, skipping seed')
  }

  await pool.end()
  console.log('Done!')
}

main().catch(e => { console.error(e.message); process.exit(1) })
