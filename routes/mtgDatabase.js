import { Router } from 'express'
import { asyncHandler, APIError } from './errorHandler.js'

/**
 * MTG Database Schema Management
 * Handles database initialization and schema creation
 */

export function createMTGDatabaseRoutes(pools) {
  const router = Router()

  /**
   * Initialize MTG database schema
   */
  async function initializeMTGSchema(connection) {
    const schema = `
      CREATE TABLE IF NOT EXISTS mtg_sets (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(10) NOT NULL UNIQUE,
        format VARCHAR(50),
        release_date DATE,
        total_cards INT,
        icon_url VARCHAR(500),
        logo_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_code (code),
        INDEX idx_format (format),
        INDEX idx_release_date (release_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS mtg_cards (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        set_id VARCHAR(50) NOT NULL,
        card_number VARCHAR(20),
        rarity VARCHAR(50),
        type_line VARCHAR(255),
        mana_cost VARCHAR(50),
        colors VARCHAR(10),
        power VARCHAR(10),
        toughness VARCHAR(10),
        text LONGTEXT,
        flavor_text LONGTEXT,
        artist VARCHAR(255),
        image_url VARCHAR(500),
        small_image_url VARCHAR(500),
        scryfall_id VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (set_id) REFERENCES mtg_sets(id),
        INDEX idx_name (name),
        INDEX idx_set_id (set_id),
        INDEX idx_rarity (rarity),
        INDEX idx_type (type_line),
        INDEX idx_colors (colors),
        FULLTEXT INDEX ft_name (name),
        FULLTEXT INDEX ft_text (text)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS mtg_card_prices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50) NOT NULL,
        usd_price DECIMAL(10, 2),
        usd_foil_price DECIMAL(10, 2),
        eur_price DECIMAL(10, 2),
        tix_price DECIMAL(10, 2),
        source VARCHAR(50),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES mtg_cards(id),
        INDEX idx_card_id (card_id),
        INDEX idx_updated_at (updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS mtg_format_legality (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50) NOT NULL,
        format VARCHAR(50) NOT NULL,
        legality VARCHAR(50),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES mtg_cards(id),
        INDEX idx_card_id (card_id),
        INDEX idx_format (format),
        UNIQUE KEY unique_card_format (card_id, format)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS mtg_user_collections (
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

      CREATE TABLE IF NOT EXISTS mtg_collection_cards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        collection_id INT NOT NULL,
        card_id VARCHAR(50) NOT NULL,
        quantity INT DEFAULT 1,
        condition VARCHAR(50),
        foil BOOLEAN DEFAULT FALSE,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (collection_id) REFERENCES mtg_user_collections(id),
        FOREIGN KEY (card_id) REFERENCES mtg_cards(id),
        INDEX idx_collection_id (collection_id),
        INDEX idx_card_id (card_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS mtg_staples (
        id INT AUTO_INCREMENT PRIMARY KEY,
        card_id VARCHAR(50) NOT NULL,
        format VARCHAR(50) NOT NULL,
        usage_count INT DEFAULT 0,
        avg_deck_percentage DECIMAL(5, 2),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (card_id) REFERENCES mtg_cards(id),
        INDEX idx_card_id (card_id),
        INDEX idx_format (format),
        UNIQUE KEY unique_card_format (card_id, format)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

      CREATE TABLE IF NOT EXISTS mtg_meta_decks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        format VARCHAR(50) NOT NULL,
        archetype VARCHAR(255),
        win_rate DECIMAL(5, 2),
        meta_share DECIMAL(5, 2),
        tournament_source VARCHAR(255),
        tournament_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_format (format),
        INDEX idx_archetype (archetype),
        INDEX idx_tournament_date (tournament_date)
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
   * POST /api/mtg/database/init
   * Initialize MTG database schema
   */
  router.post('/init', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      await initializeMTGSchema(connection)

      res.json({
        success: true,
        message: 'MTG database schema initialized successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/database/status
   * Get database status
   */
  router.get('/status', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [tables] = await connection.execute(`
        SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = 'tex7275_MTG'
      `)

      const [setCount] = await connection.execute('SELECT COUNT(*) as count FROM mtg_sets')
      const [cardCount] = await connection.execute('SELECT COUNT(*) as count FROM mtg_cards')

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
  createMTGDatabaseRoutes
}
