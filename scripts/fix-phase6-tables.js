import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: '132.148.76.22',
  user: 'tex7275_TexSparky',
  password: 'Sparky#2020',
  database: 'tex7275_ProjectTracker',
  port: 3306,
})

async function fixTables() {
  let conn
  try {
    conn = await pool.getConnection()

    // Drop and recreate pricing_recommendations
    await conn.query('DROP TABLE IF EXISTS pricing_recommendations')
    await conn.query(`CREATE TABLE pricing_recommendations (
      id INT PRIMARY KEY AUTO_INCREMENT,
      card_id INT NOT NULL,
      category_id INT,
      current_price DECIMAL(10, 2),
      recommended_price DECIMAL(10, 2),
      price_min DECIMAL(10, 2),
      price_max DECIMAL(10, 2),
      confidence DECIMAL(3, 2),
      card_condition VARCHAR(50),
      market_avg DECIMAL(10, 2),
      competitor_avg DECIMAL(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_card_id (card_id),
      INDEX idx_category_id (category_id),
      INDEX idx_created_at (created_at)
    )`)
    console.log('✅ pricing_recommendations')

    // Drop and recreate listings
    await conn.query('DROP TABLE IF EXISTS listings')
    await conn.query(`CREATE TABLE listings (
      id INT PRIMARY KEY AUTO_INCREMENT,
      card_id INT NOT NULL,
      category_id INT,
      seller_id INT,
      title VARCHAR(255),
      description LONGTEXT,
      price DECIMAL(10, 2),
      card_condition VARCHAR(50),
      quantity_available INT,
      quantity_sold INT,
      rating DECIMAL(3, 2),
      status VARCHAR(50),
      created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_card_id (card_id),
      INDEX idx_category_id (category_id),
      INDEX idx_status (status)
    )`)
    console.log('✅ listings')

    console.log('\n✨ Tables fixed!')
  } catch (err) {
    console.error('Error:', err.message)
  } finally {
    if (conn) conn.release()
    await pool.end()
  }
}

fixTables()
