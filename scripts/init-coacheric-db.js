#!/usr/bin/env node
// One-off: create the tex7275_CoachEric schema and seed lessons/videos from the
// CoachEric project's content files. Idempotent — safe to re-run (CREATE IF NOT
// EXISTS + INSERT IGNORE on slug). Run from the Denick workspace.
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const pool = mysql.createPool({
  host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  database: 'tex7275_CoachEric', port: process.env.DB_PORT || 3306, charset: 'utf8mb4',
})

// Mirrors coacheric/src/data/lessons.js (content-only phase snapshot).
const LESSONS = [
  { slug: 'first-touch', title: 'Your First Touch', emoji: '👟', category: 'Fundamentals', age_group: 'Ages 4–6', summary: 'Get comfortable with the ball at your feet with simple, fun touches.' },
  { slug: 'dribbling-basics', title: 'Dribbling Basics', emoji: '🏃', category: 'Skills', age_group: 'Ages 7–9', summary: 'Learn to keep the ball close and change direction with control.' },
  { slug: 'passing-accuracy', title: 'Passing with Purpose', emoji: '🎯', category: 'Skills', age_group: 'Ages 7–9', summary: 'Pass to a target and start thinking like a teammate.' },
  { slug: 'shooting', title: 'Shooting & Scoring', emoji: '🥅', category: 'Skills', age_group: 'Ages 10–12', summary: 'Strike the ball cleanly and put it where the keeper is not.' },
  { slug: 'rules-of-the-game', title: 'Rules of the Game', emoji: '📏', category: 'Know the Game', age_group: 'All Ages', summary: 'Throw-ins, offside, fouls — understand how soccer really works.' },
  { slug: 'teamwork', title: 'Teamwork & Positions', emoji: '🤝', category: 'Know the Game', age_group: 'Ages 10–12', summary: 'Discover where players go and how a team works together.' },
  { slug: 'ball-control', title: 'Ball Control & Trapping', emoji: '🦶', category: 'Skills', age_group: 'Ages 13+', summary: 'Receive the ball under pressure and keep possession.' },
  { slug: 'love-the-game', title: 'Falling in Love with Soccer', emoji: '❤', category: 'Passion', age_group: 'All Ages', summary: 'Why the game is special, and how to enjoy every moment of it.' },
]

// Mirrors coacheric/src/data/videos.js.
const VIDEOS = [
  { slug: 'v-first-touch', title: 'First Touch Warm-Up', emoji: '👟', duration: '4:12', level: 'Beginner', description: 'A gentle warm-up to get young players used to the ball.', youtube_id: '' },
  { slug: 'v-cone-dribble', title: 'Cone Dribbling Drill', emoji: '🚧', duration: '6:30', level: 'Beginner', description: 'Weave through cones to build close control and confidence.', youtube_id: '' },
  { slug: 'v-passing-partner', title: 'Passing with a Partner', emoji: '🎯', duration: '5:05', level: 'Intermediate', description: 'Short and long passing patterns you can practice at home.', youtube_id: '' },
  { slug: 'v-shooting-form', title: 'Shooting Form Explained', emoji: '🥅', duration: '7:48', level: 'Intermediate', description: 'Plant foot, laces, follow-through — shoot with power and aim.', youtube_id: '' },
  { slug: 'v-rules-offside', title: 'Offside, Simply Explained', emoji: '📏', duration: '3:55', level: 'All Levels', description: 'The one rule everyone asks about, made easy for kids and parents.', youtube_id: '' },
  { slug: 'v-game-day', title: 'Your First Game Day', emoji: '🎉', duration: '8:20', level: 'All Levels', description: 'What to expect, how to prepare, and how to have fun out there.', youtube_id: '' },
]

async function main() {
  await pool.query(`CREATE TABLE IF NOT EXISTS ce_lessons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    emoji VARCHAR(16) DEFAULT '',
    category VARCHAR(80) DEFAULT '',
    age_group VARCHAR(40) DEFAULT '',
    summary TEXT,
    body MEDIUMTEXT,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)

  await pool.query(`CREATE TABLE IF NOT EXISTS ce_videos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    emoji VARCHAR(16) DEFAULT '',
    duration VARCHAR(16) DEFAULT '',
    level VARCHAR(40) DEFAULT '',
    description TEXT,
    youtube_id VARCHAR(32) DEFAULT '',
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)

  await pool.query(`CREATE TABLE IF NOT EXISTS ce_signups (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) DEFAULT '',
    email VARCHAR(190) NOT NULL,
    child_age_group VARCHAR(40) DEFAULT '',
    source VARCHAR(80) DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)

  await pool.query(`CREATE TABLE IF NOT EXISTS ce_page_views (
    id INT AUTO_INCREMENT PRIMARY KEY,
    path VARCHAR(255) NOT NULL,
    view_date DATE NOT NULL,
    views INT NOT NULL DEFAULT 0,
    UNIQUE KEY uniq_path_day (path, view_date)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)

  let l = 0
  for (let i = 0; i < LESSONS.length; i++) {
    const x = LESSONS[i]
    const [r] = await pool.query(
      'INSERT IGNORE INTO ce_lessons (slug, title, emoji, category, age_group, summary, sort_order) VALUES (?,?,?,?,?,?,?)',
      [x.slug, x.title, x.emoji, x.category, x.age_group, x.summary, i])
    l += r.affectedRows
  }
  let v = 0
  for (let i = 0; i < VIDEOS.length; i++) {
    const x = VIDEOS[i]
    const [r] = await pool.query(
      'INSERT IGNORE INTO ce_videos (slug, title, emoji, duration, level, description, youtube_id, sort_order) VALUES (?,?,?,?,?,?,?,?)',
      [x.slug, x.title, x.emoji, x.duration, x.level, x.description, x.youtube_id, i])
    v += r.affectedRows
  }

  const [[lc]] = await pool.query('SELECT COUNT(*) n FROM ce_lessons')
  const [[vc]] = await pool.query('SELECT COUNT(*) n FROM ce_videos')
  console.log(`Tables ready. Seeded ${l} new lessons, ${v} new videos. Totals: lessons=${lc.n}, videos=${vc.n}.`)
  await pool.end()
}

main().catch(e => { console.error('Error:', e.message); process.exit(1) })
