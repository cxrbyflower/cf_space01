const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

// 连接数据库
const db = new sqlite3.Database('./files.db');

// 检查数据库中的文件是否存在
console.log('Checking files in database...');

db.all('SELECT id, originalName, filePath FROM files', (err, rows) => {
  if (err) {
    console.error('Error fetching files:', err);
    db.close();
    return;
  }
  
  console.log(`Found ${rows.length} files in database:`);
  
  rows.forEach(file => {
    const exists = fs.existsSync(file.filePath);
    console.log(`ID: ${file.id}, Name: ${file.originalName}`);
    console.log(`Path: ${file.filePath}`);
    console.log(`Exists: ${exists}`);
    console.log('---');
  });
  
  db.close();
});
