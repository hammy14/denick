import { Router } from 'express'
import { asyncHandler, APIError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Database Schema Management
 * Handles database initialization and schema creation
 */

export function createYugiohDatabaseRoutes(pools) {
  const router = Router()

  /**
   * Initialize Yu-Gi-Oh! database schema
   */
  async function initializeYugiohSchema(connection) {
    const schema = `
      CREATE TABLE IF NOT EXISTS yugioh_sets (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(20) NOT NULL UNIQUE,
        release_date DATE,
        total_cards INT,
        set_type VARCHAR(50),
        icon_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_code (code),
        INDEX idx_release_date (release_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_cards (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        set_id VARCHAR(50),
        card_number VARCHAR(20),
        card_type VARCHAR(50),
        monster_type VARCHAR(50),
        archetype VARCHAR(100),
        rarity VARCHAR(50),
        atk INT,
        def INT,
        level INT,
        attribute VARCHAR(50),
        text LONGTEXT,
        flavor_text LONGTEXT,
        artist VARCHAR(255),
        image_url VARCHAR(500),
        small_image_url VARCHAR(500),
        konami_id VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (set_id) REFERENCES yugioh_sets(id),
        INDEX idx_name (name),
        INDEX idx_set_id (set_id),
        INDEX idx_archetype (archetype),
        INDEX idx_card_type (card_type),
        INDEX idx_monster_type (monster_type),
        INDEX idx_rarity (rarity),
        FULLTEXT INDEX ft_name (name),
        FULLTEXT INDEX ft_text (text)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_card_prices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50) NOT NULL,
        usd_price DECIMAL(10, 2),
        usd_foil_price DECIMAL(10, 2),
        eur_price DECIMAL(10, 2),
        jpy_price DECIMAL(10, 2),
        source VARCHAR(50),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES yugioh_cards(id),
        INDEX idx_card_id (card_id),
        INDEX idx_updated_at (updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_banlist (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50) NOT NULL,
        status VARCHAR(50),
        effective_date DATE,
        format VARCHAR(50),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES yugioh_cards(id),
        INDEX idx_card_id (card_id),
        INDEX idx_status (status),
        INDEX idx_effective_date (effective_date),
        UNIQUE KEY unique_card_format (card_id, format)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_user_collections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        is_public BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_collection_cards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        collection_id INT NOT NULL,
        card_id VARCHAR(50) NOT NULL,
        quantity INT DEFAULT 1,
        condition VARCHAR(50),
        edition VARCHAR(50),
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (collection_id) REFERENCES yugioh_user_collections(id),
        FOREIGN KEY (card_id) REFERENCES yugioh_cards(id),
        INDEX idx_collection_id (collection_id),
        INDEX idx_card_id (card_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_decks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        format VARCHAR(50),
        description TEXT,
        main_deck_count INT DEFAULT 0,
        extra_deck_count INT DEFAULT 0,
        side_deck_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_name (name),
        INDEX idx_format (format)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_deck_cards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        deck_id INT NOT NULL,
        card_id VARCHAR(50) NOT NULL,
        quantity INT DEFAULT 1,
        deck_section VARCHAR(50),
        FOREIGN KEY (deck_id) REFERENCES yugioh_decks(id),
        FOREIGN KEY (card_id) REFERENCES yugioh_cards(id),
        INDEX idx_deck_id (deck_id),
        INDEX idx_card_id (card_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_meta_decks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        archetype VARCHAR(255),
        win_rate DECIMAL(5, 2),
        meta_share DECIMAL(5, 2),
        tournament_source VARCHAR(255),
        tournament_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_archetype (archetype),
        INDEX idx_tournament_date (tournament_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_staples (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50) NOT NULL,
        usage_count INT DEFAULT 0,
        avg_deck_percentage DECIMAL(5, 2),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES yugioh_cards(id),
        INDEX idx_card_id (card_id),
        UNIQUE KEY unique_card (card_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_set_reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        set_id VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        content LONGTEXT,
        rating DECIMAL(3, 1),
        author VARCHAR(255),
        published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (set_id) REFERENCES yugioh_sets(id),
        INDEX idx_set_id (set_id),
        INDEX idx_published_at (published_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS yugioh_seo_content (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50),
        set_id VARCHAR(50),
        content_type VARCHAR(50),
        title VARCHAR(255) NOT NULL,
        meta_description VARCHAR(500),
        keywords VARCHAR(500),
        content LONGTEXT,
        slug VARCHAR(255) UNIQUE,
        published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES yugioh_cards(id),
        FOREIGN KEY (set_id) REFERENCES yugioh_sets(id),
        INDEX idx_card_id (card_id),
        INDEX idx_set_id (set_id),
        INDEX idx_slug (slug)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `

    const statements = schema.split(';').filter(s => s.trim())
    for (const statement of statements) {
      if (statement.trim()) {
        await connection.execute(statement)
      }
    }
  }

  /**
   * POST /api/yugioh/database/init
   * Initialize Yu-Gi-Oh! database schema
   */
  router.post('/init', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      await initializeYugiohSchema(connection)

      res.json({
        success: true,
        message: 'Yu-Gi-Oh! database schema initialized successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/database/status
   * Get database status
   */
  router.get('/status', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [tables] = await connection.execute(`
        SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = 'tex7275_Yugioh'
      `)

      const [setCount] = await connection.execute('SELECT COUNT(*) as count FROM yugioh_sets')
      const [cardCount] = await connection.execute('SELECT COUNT(*) as count FROM yugioh_cards')

      res.json({
        success: true,
        data: {
          tables: tables.map(t => t.TABLE_NAME),
          sets: setCount[0].count,
          cards: cardCount[0].count,
          status: 'ready'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createYugiohDatabaseRoutes
}
