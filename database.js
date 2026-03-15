const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./events.db");

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      type TEXT,
      tenantId TEXT,
      severity TEXT,
      message TEXT,
      source TEXT,
      createdAt TEXT
    )
  `);
});

module.exports = db;