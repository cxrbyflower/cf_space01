const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const fs = require('fs');
const iconv = require('iconv-lite');

const app = express();
const port = 3002;

// 配置CORS
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 全局编码处理中间件
app.use((req, res, next) => {
  // 设置响应头确保UTF-8编码
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  // 处理请求中的文件名编码问题
  if (req.headers['content-type'] && req.headers['content-type'].includes('multipart/form-data')) {
    // 对于multipart/form-data请求，确保正确处理文件名编码
    req.setEncoding = 'utf8';
  }
  next();
});

// 创建uploads目录用于存储文件
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// 配置Multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // 确保文件名编码正确，处理中文文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // 修复文件名编码
    let safeFileName = file.originalname;
    try {
      // 按照建议的方法处理编码
      safeFileName = Buffer.from(safeFileName, 'latin1').toString('utf8');
    } catch (e) {
      console.error('Filename encoding error:', e);
    }
    // 替换可能导致问题的字符
    safeFileName = safeFileName.replace(/[<>:"/\\|?*]/g, '_');
    cb(null, uniqueSuffix + '-' + safeFileName);
  }
});



const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB限制
  }
});

// API路由
// 文件上传
app.post('/api/upload', upload.array('files'), (req, res) => {
  const files = req.files;
  const projectName = req.body.projectName;
  
  if (!files || files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }
  
  if (!projectName) {
    return res.status(400).json({ error: 'Project name is required' });
  }
  
  const currentDate = new Date();
  const uploadDate = currentDate.toISOString().split('T')[0];
  const uploadTime = currentDate.toTimeString().split(' ')[0];
  
  // 保存文件信息到数据库
  const insertPromises = files.map(file => {
    return new Promise((resolve, reject) => {
      // 修复文件名编码
      const correctOriginalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
      
      db.run(
        'INSERT INTO files (fileName, originalName, filePath, fileSize, projectName, uploadDate, uploadTime) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [file.filename, correctOriginalName, file.path, file.size, projectName, uploadDate, uploadTime],
        (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  });
  
  Promise.all(insertPromises)
    .then(() => {
      res.json({ success: true, message: 'Files uploaded successfully' });
    })
    .catch(err => {
      console.error('Error saving file information:', err);
      res.status(500).json({ error: 'Failed to save file information' });
    });
});

// 获取文件列表
app.get('/api/files', (req, res) => {
  const { projectName, date, page = 1, pageSize = 10 } = req.query;
  
  let query = 'SELECT * FROM files WHERE 1=1';
  const params = [];
  
  // 添加筛选条件
  if (projectName) {
    query += ' AND projectName LIKE ?';
    params.push('%' + projectName + '%');
  }
  
  if (date) {
    query += ' AND uploadDate = ?';
    params.push(date);
  }
  
  // 添加排序
  query += ' ORDER BY uploadDate DESC, uploadTime DESC';
  
  // 计算分页
  const offset = (page - 1) * pageSize;
  
  // 获取总数
  db.get('SELECT COUNT(*) as total FROM files WHERE 1=1' + 
         (projectName ? ' AND projectName LIKE ?' : '') + 
         (date ? ' AND uploadDate = ?' : ''), 
         params, (err, countResult) => {
    if (err) {
      console.error('Error counting files:', err);
      return res.status(500).json({ error: 'Failed to count files' });
    }
    
    const total = countResult.total;
    
    // 获取分页数据
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), parseInt(offset));
    
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Error fetching files:', err);
        return res.status(500).json({ error: 'Failed to fetch files' });
      }
      
      // 检查文件是否存在于磁盘上
      const validFilesPromises = rows.map(file => {
        return new Promise((resolve) => {
          fs.access(file.filePath, fs.constants.F_OK, (err) => {
            if (err) {
              // 文件不存在，过滤掉
              console.log('File not found on disk, filtering out:', file.filePath);
              resolve(null);
            } else {
              // 文件存在，保留
              resolve(file);
            }
          });
        });
      });
      
      Promise.all(validFilesPromises)
        .then(validFiles => {
          // 过滤掉null值（不存在的文件）
          const existingFiles = validFiles.filter(file => file !== null);
          res.json({ files: existingFiles, total: existingFiles.length });
        })
        .catch(error => {
          console.error('Error checking file existence:', error);
          res.status(500).json({ error: 'Failed to check file existence' });
        });
    });
  });
});

// 文件下载
app.get('/api/download/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM files WHERE id = ?', [id], (err, file) => {
    if (err) {
      console.error('Error fetching file:', err);
      return res.status(500).json({ error: 'Failed to fetch file' });
    }
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }
    

    const filePath = file.filePath;
    
    // 检查文件是否存在
    fs.access(filePath, fs.constants.F_OK, (err) => {
      if (err) {
        console.error('File not found on disk:', err);
        console.error('File path:', filePath);
        return res.status(404).json({ error: 'File not found on disk' });
      }

      
      // 使用GBK编码处理下载文件名，确保中文文件名正确显示
      try {
        // 设置响应头，使用GBK编码文件名
        const encodedFileName = iconv.encode(file.originalName, 'gbk');
        res.setHeader('Content-Disposition', `attachment; filename="${encodedFileName.toString('binary')}"`);
      } catch (e) {
        console.error('Download filename encoding error:', e);
        // 出错时使用默认文件名
        res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
      }
      
      // 下载文件
      res.download(filePath, file.originalName, (err) => {
        if (err) {
          console.error('Error downloading file:', err);
          res.status(500).json({ error: 'Failed to download file' });
        }
      });
    });
  });
});

// 启动服务器
app.listen(port, '10.28.1.51', () => {
  console.log(`Server is running on http://10.28.1.51:${port}`);
});