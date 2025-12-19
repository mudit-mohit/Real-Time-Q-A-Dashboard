const fs = require('fs')
const path = require('path')
const bcrypt = require('bcrypt')
const Database = require('better-sqlite3')

const dbPath = path.join(__dirname, '..', 'data', 'app.db')
fs.mkdirSync(path.dirname(dbPath), { recursive: true })
const db = new Database(dbPath)

db.pragma('foreign_keys = ON')

// Create tables
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE, -- Added email field
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at INTEGER NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE -- Added foreign key
);

CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`)

// Seed admin user if not exists
const admin = db.prepare('SELECT * FROM users WHERE username = ?').get('admin')
if (!admin) {
  const hash = bcrypt.hashSync('password', 10)
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('admin', hash)
  console.log('Created admin user with username "admin" and password "password"')
} else {
  console.log('Admin user already exists')
}

console.log('Database initialized at:', dbPath)
