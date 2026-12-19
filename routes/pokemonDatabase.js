/**
 * Pokémon Card Database Schema and Management
 */

/**
 * Get database schema SQL
 * @returns {string} SQL schema definition
 */
export function getPokemonDatabaseSchema() {
  return `
    -- Pokémon Sets Table
    CREATE TABLE IF NOT EXISTS pokemon_sets (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      series VARCHAR(100),
      total INT,
      official_release_date DATE,
      print_total INT,
      logo_url VARCHAR(500),
      symbol_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_name (name),
      INDEX idx_series (series)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Pokémon Cards Table
    CREATE TABLE IF NOT EXISTS pokemon_cards (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      set_id VARCHAR(50) NOT NULL,
      card_number VARCHAR(20),
      rarity VARCHAR(50),
      card_type VARCHAR(50),
      supertype VARCHAR(50),
      subtype VARCHAR(50),
      hp INT,
      artist VARCHAR(255),
      image_url VARCHAR(500),
      small_image_url VARCHAR(500),
      tcgplayer_id INT,
      tcgplayer_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (set_id) REFERENCES pokemon_sets(id),
      INDEX idx_name (name),
      INDEX idx_set_id (set_id),
      INDEX idx_rarity (rarity),
      INDEX idx_type (card_type),
      FULLTEXT INDEX ft_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Pokémon Card Prices Table
    CREATE TABLE IF NOT EXISTS pokemon_card_prices (
      id INT AUTO_INCREMENT PRIMARY KEY,
      card_id VARCHAR(50) NOT NULL,
      market_price DECIMAL(10, 2),
      bid_price DECIMAL(10, 2),
      listing_price DECIMAL(10, 2),
      low_price DECIMAL(10, 2),
      mid_price DECIMAL(10, 2),
      high_price DECIMAL(10, 2),
      source VARCHAR(50),
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (card_id) REFERENCES pokemon_cards(id),
      INDEX idx_card_id (card_id),
      INDEX idx_updated_at (updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Pokémon Card Grades Table
    CREATE TABLE IF NOT EXISTS pokemon_card_grades (
      id INT AUTO_INCREMENT PRIMARY KEY,
      card_id VARCHAR(50) NOT NULL,
      grading_company VARCHAR(50),
      grade DECIMAL(3, 1),
      cert_number VARCHAR(50),
      population INT,
      higher_graded INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (card_id) REFERENCES pokemon_cards(id),
      INDEX idx_card_id (card_id),
      INDEX idx_grading_company (grading_company),
      UNIQUE KEY unique_cert (cert_number)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- User Collections Table
    CREATE TABLE IF NOT EXISTS user_collections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      name VARCHAR(255),
      description TEXT,
      is_public BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_id (user_id),
      INDEX idx_is_public (is_public)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Collection Cards Table
    CREATE TABLE IF NOT EXISTS collection_cards (
      id INT AUTO_INCREMENT PRIMARY KEY,
      collection_id INT NOT NULL,
      card_id VARCHAR(50) NOT NULL,
      quantity INT DEFAULT 1,
      condition VARCHAR(50),
      grade DECIMAL(3, 1),
      purchase_price DECIMAL(10, 2),
      purchase_date DATE,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (collection_id) REFERENCES user_collections(id) ON DELETE CASCADE,
      FOREIGN KEY (card_id) REFERENCES pokemon_cards(id),
      INDEX idx_collection_id (collection_id),
      INDEX idx_card_id (card_id),
      UNIQUE KEY unique_collection_card (collection_id, card_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Pokémon Card Listings Table
    CREATE TABLE IF NOT EXISTS pokemon_listings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      card_id VARCHAR(50) NOT NULL,
      quantity INT DEFAULT 1,
      price DECIMAL(10, 2) NOT NULL,
      condition VARCHAR(50),
      grade DECIMAL(3, 1),
      description TEXT,
      status ENUM('Active', 'Sold', 'Cancelled') DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (card_id) REFERENCES pokemon_cards(id),
      INDEX idx_user_id (user_id),
      INDEX idx_card_id (card_id),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Pokémon Portfolio Table
    CREATE TABLE IF NOT EXISTS pokemon_portfolios (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      collection_id INT NOT NULL,
      total_cards INT DEFAULT 0,
      total_value DECIMAL(12, 2) DEFAULT 0,
      average_grade DECIMAL(3, 1),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (collection_id) REFERENCES user_collections(id),
      INDEX idx_user_id (user_id),
      UNIQUE KEY unique_user_collection (user_id, collection_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `
}

/**
 * Database management functions
 */
export const pokemonDatabaseManager = {
  /**
   * Initialize Pokémon database
   * @param {object} connection - Database connection
   * @returns {Promise} Result
   */
  async initializeDatabase(connection) {
    try {
      const schema = getPokemonDatabaseSchema()
      const statements = schema.split(';').filter(s => s.trim())

      for (const statement of statements) {
        if (statement.trim()) {
          await connection.execute(statement)
        }
      }

      return { success: true, message: 'Database initialized successfully' }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Insert Pokémon set
   * @param {object} connection - Database connection
   * @param {object} setData - Set data
   * @returns {Promise} Result
   */
  async insertSet(connection, setData) {
    try {
      await connection.execute(`
        INSERT INTO pokemon_sets (
          id, name, series, total, official_release_date, print_total, logo_url, symbol_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          name = VALUES(name),
          series = VALUES(series),
          total = VALUES(total),
          official_release_date = VALUES(official_release_date),
          print_total = VALUES(print_total),
          logo_url = VALUES(logo_url),
          symbol_url = VALUES(symbol_url),
          updated_at = NOW()
      `, [
        setData.id,
        setData.name,
        setData.series,
        setData.total,
        setData.printedTotal,
        setData.printedTotal,
        setData.images?.logo,
        setData.images?.symbol
      ])

      return { success: true, message: 'Set inserted successfully' }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Insert Pokémon card
   * @param {object} connection - Database connection
   * @param {object} cardData - Card data
   * @returns {Promise} Result
   */
  async insertCard(connection, cardData) {
    try {
      await connection.execute(`
        INSERT INTO pokemon_cards (
          id, name, set_id, card_number, rarity, card_type, supertype, subtype, hp, artist, image_url, small_image_url, tcgplayer_id, tcgplayer_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          name = VALUES(name),
          rarity = VALUES(rarity),
          card_type = VALUES(card_type),
          supertype = VALUES(supertype),
          subtype = VALUES(subtype),
          hp = VALUES(hp),
          artist = VALUES(artist),
          image_url = VALUES(image_url),
          small_image_url = VALUES(small_image_url),
          updated_at = NOW()
      `, [
        cardData.id,
        cardData.name,
        cardData.set?.id,
        cardData.number,
        cardData.rarity,
        cardData.types?.[0],
        cardData.supertype,
        cardData.subtypes?.[0],
        cardData.hp,
        cardData.artist,
        cardData.images?.large,
        cardData.images?.small,
        cardData.tcgplayer?.productId,
        cardData.tcgplayer?.url
      ])

      return { success: true, message: 'Card inserted successfully' }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Get card by ID
   * @param {object} connection - Database connection
   * @param {string} cardId - Card ID
   * @returns {Promise} Card data
   */
  async getCard(connection, cardId) {
    try {
      const [rows] = await connection.execute(`
        SELECT * FROM pokemon_cards WHERE id = ?
      `, [cardId])

      return { success: true, data: rows[0] || null }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Search cards
   * @param {object} connection - Database connection
   * @param {string} query - Search query
   * @param {object} options - Search options
   * @returns {Promise} Search results
   */
  async searchCards(connection, query, options = {}) {
    try {
      const limit = options.limit || 50
      const offset = (options.page - 1) * limit || 0

      const [rows] = await connection.execute(`
        SELECT * FROM pokemon_cards 
        WHERE MATCH(name) AGAINST(? IN BOOLEAN MODE)
        LIMIT ? OFFSET ?
      `, [query, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM pokemon_cards 
        WHERE MATCH(name) AGAINST(? IN BOOLEAN MODE)
      `, [query])

      return {
        success: true,
        data: rows,
        total: countResult[0].total,
        page: options.page || 1,
        limit
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  /**
   * Get cards by set
   * @param {object} connection - Database connection
   * @param {string} setId - Set ID
   * @param {object} options - Query options
   * @returns {Promise} Cards data
   */
  async getCardsBySet(connection, setId, options = {}) {
    try {
      const limit = options.limit || 50
      const offset = (options.page - 1) * limit || 0

      const [rows] = await connection.execute(`
        SELECT * FROM pokemon_cards 
        WHERE set_id = ?
        LIMIT ? OFFSET ?
      `, [setId, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM pokemon_cards WHERE set_id = ?
      `, [setId])

      return {
        success: true,
        data: rows,
        total: countResult[0].total,
        page: options.page || 1,
        limit
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }
}

export default {
  getPokemonDatabaseSchema,
  pokemonDatabaseManager
}
