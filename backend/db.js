const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 创建数据库连接
const dbPath = path.join(__dirname, 'files.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    // 创建文件表
    createTables();
  }
});

// 创建表结构
function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fileName TEXT NOT NULL,
      originalName TEXT NOT NULL,
      filePath TEXT NOT NULL,
      fileSize INTEGER NOT NULL,
      projectName TEXT NOT NULL,
      uploadDate TEXT NOT NULL,
      uploadTime TEXT NOT NULL,
      projectId TEXT,
      customsNo TEXT,
      customsDate TEXT,
      commodityName TEXT,
      quantity REAL,
      unit TEXT,
      unitPrice REAL,
      amount REAL,
      netWeight REAL,
      remarks TEXT
    )
  `, (err) => {
    if (err) {
      console.error('Error creating table:', err.message);
    } else {
      console.log('Table created successfully.');
    }
  });
}

module.exports = db;