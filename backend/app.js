const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const fs = require('fs');
const iconv = require('iconv-lite');
const zip = require('express-zip');
const XLSX = require('xlsx');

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
  const { projectName, projectId, customsNo, customsDate, commodityName, quantity, unit, unitPrice, amount, netWeight, remarks } = req.body;
  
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
        'INSERT INTO files (fileName, originalName, filePath, fileSize, projectName, uploadDate, uploadTime, projectId, customsNo, customsDate, commodityName, quantity, unit, unitPrice, amount, netWeight, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [file.filename, correctOriginalName, file.path, file.size, projectName, uploadDate, uploadTime, projectId, customsNo, customsDate, commodityName, quantity, unit, unitPrice, amount, netWeight, remarks],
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

// 追加附件
app.post('/api/append-attachment', upload.array('files'), (req, res) => {
  const files = req.files;
  const { parentId } = req.body;
  
  if (!files || files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }
  
  if (!parentId) {
    return res.status(400).json({ error: 'Parent ID is required' });
  }
  
  // 验证父文件是否存在
  db.get('SELECT * FROM files WHERE id = ?', [parentId], (err, parentFile) => {
    if (err) {
      console.error('Error fetching parent file:', err);
      return res.status(500).json({ error: 'Failed to fetch parent file' });
    }
    
    if (!parentFile) {
      return res.status(404).json({ error: 'Parent file not found' });
    }
    
    const currentDate = new Date();
    const uploadDate = currentDate.toISOString().split('T')[0];
    const uploadTime = currentDate.toTimeString().split(' ')[0];
    
    // 保存追加的附件信息到数据库，使用与父文件相同的元数据
    const insertPromises = files.map(file => {
      return new Promise((resolve, reject) => {
        // 修复文件名编码
        const correctOriginalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        
        db.run(
          'INSERT INTO files (fileName, originalName, filePath, fileSize, projectName, uploadDate, uploadTime, projectId, customsNo, customsDate, commodityName, quantity, unit, unitPrice, amount, netWeight, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [file.filename, correctOriginalName, file.path, file.size, parentFile.projectName, uploadDate, uploadTime, parentFile.projectId, parentFile.customsNo, parentFile.customsDate, parentFile.commodityName, parentFile.quantity, parentFile.unit, parentFile.unitPrice, parentFile.amount, parentFile.netWeight, parentFile.remarks],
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
        res.json({ success: true, message: 'Attachments appended successfully' });
      })
      .catch(err => {
        console.error('Error saving attachment information:', err);
        res.status(500).json({ error: 'Failed to save attachment information' });
      });
  });
});

// 获取文件列表
app.get('/api/files', (req, res) => {
  const { projectName, customsDate, projectId, customsNo, page = 1, pageSize = 10 } = req.query;
  
  let query = 'SELECT * FROM files WHERE 1=1';
  const params = [];
  
  // 添加筛选条件
  if (projectName) {
    query += ' AND projectName LIKE ?';
    params.push('%' + projectName + '%');
  }
  
  if (projectId) {
    query += ' AND projectId LIKE ?';
    params.push('%' + projectId + '%');
  }
  
  if (customsNo) {
    query += ' AND customsNo LIKE ?';
    params.push('%' + customsNo + '%');
  }
  
  if (customsDate) {
    query += ' AND customsDate = ?';
    params.push(customsDate);
  }
  
  // 添加排序
  query += ' ORDER BY uploadDate DESC, uploadTime DESC';
  
  // 计算分页
  const offset = (page - 1) * pageSize;
  
  // 获取总数
  let countQuery = 'SELECT COUNT(*) as total FROM files WHERE 1=1';
  const countParams = [];
  
  if (projectName) {
    countQuery += ' AND projectName LIKE ?';
    countParams.push('%' + projectName + '%');
  }
  
  if (projectId) {
    countQuery += ' AND projectId LIKE ?';
    countParams.push('%' + projectId + '%');
  }
  
  if (customsNo) {
    countQuery += ' AND customsNo LIKE ?';
    countParams.push('%' + customsNo + '%');
  }
  
  if (customsDate) {
    countQuery += ' AND customsDate = ?';
    countParams.push(customsDate);
  }
  
  db.get(countQuery, countParams, (err, countResult) => {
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

// 批量下载文件
app.get('/api/download/batch', (req, res) => {
  const { ids } = req.query;
  
  if (!ids) {
    return res.status(400).json({ error: 'No file IDs provided' });
  }
  
  const idArray = ids.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
  
  if (idArray.length === 0) {
    return res.status(400).json({ error: 'Invalid file IDs' });
  }
  
  // 获取选中的文件信息
  const placeholders = idArray.map(() => '?').join(',');
  db.all(`SELECT * FROM files WHERE id IN (${placeholders})`, idArray, (err, files) => {
    if (err) {
      console.error('Error fetching files for batch download:', err);
      return res.status(500).json({ error: 'Failed to fetch files' });
    }
    
    if (files.length === 0) {
      return res.status(404).json({ error: 'No files found' });
    }
    
    // 准备要下载的文件
    const filePaths = [];
    
    files.forEach(file => {
      const filePath = file.filePath;
      
      // 检查文件是否存在
      if (fs.existsSync(filePath)) {
        filePaths.push({
          path: filePath,
          name: file.originalName
        });
      } else {
        console.warn('File not found on disk, skipping:', filePath);
      }
    });
    
    if (filePaths.length === 0) {
      return res.status(404).json({ error: 'No files found on disk' });
    }
    
    // 如果只有一个文件，直接下载
    if (filePaths.length === 1) {
      const file = filePaths[0];
      res.download(file.path, file.name);
      return;
    }
    
    // 多个文件，使用archiver库压缩
    const archiver = require('archiver');
    const zipFileName = `batch_download_${new Date().toISOString().split('T')[0]}.zip`;
    
    // 创建可写流
    const output = fs.createWriteStream(`./${zipFileName}`);
    const archive = archiver('zip', {
      zlib: { level: 9 } // 压缩级别
    });
    
    // 监听事件
    output.on('close', function() {
      console.log(`Batch download completed: ${archive.pointer()} total bytes`);
      
      // 发送压缩文件
      res.download(`./${zipFileName}`, zipFileName, (err) => {
        if (err) {
          console.error('Error sending zip file:', err);
        }
        
        // 删除临时文件
        fs.unlinkSync(`./${zipFileName}`);
      });
    });
    
    archive.on('error', function(err) {
      console.error('Archive error:', err);
      res.status(500).json({ error: 'Failed to create zip file' });
    });
    
    // 管道连接
    archive.pipe(output);
    
    // 添加文件到压缩包
    filePaths.forEach(file => {
      archive.file(file.path, { name: file.name });
    });
    
    // 完成压缩
    archive.finalize();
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

// 导出XLSX（原CSV导出，现在改为XLSX格式）
app.get('/api/export/csv', (req, res) => {
  const { projectName, customsDate, ids } = req.query;
  
  let query = 'SELECT projectId, customsNo, customsDate, projectName, commodityName, quantity, unit, unitPrice, amount, netWeight, remarks FROM files WHERE 1=1';
  const params = [];
  
  // 添加ID筛选条件（用于选中行导出）
  if (ids) {
    const idArray = ids.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
    if (idArray.length > 0) {
      query += ' AND id IN (' + idArray.map(() => '?').join(',') + ')';
      params.push(...idArray);
    }
  } else {
    // 添加其他筛选条件（用于全部导出）
    if (projectName) {
      query += ' AND projectName LIKE ?';
      params.push('%' + projectName + '%');
    }
    
    if (customsDate) {
      query += ' AND customsDate = ?';
      params.push(customsDate);
    }
  }
  
  // 添加排序
  query += ' ORDER BY uploadDate DESC, uploadTime DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching files for export:', err);
      return res.status(500).json({ error: 'Failed to fetch files for export' });
    }
    
    // 准备Excel数据
    const headers = ['项目编号', '报关单号', '报关日期', '项目名称', '商品名称', '数量', '单位', '单价', '金额', '净重', '备注'];
    const data = rows.map(row => [
      row.projectId || '',
      row.customsNo || '',
      row.customsDate || '',
      row.projectName || '',
      row.commodityName || '',
      row.quantity || '',
      row.unit || '',
      row.unitPrice || '',
      row.amount || '',
      row.netWeight || '',
      row.remarks || ''
    ]);
    
    // 创建工作簿和工作表
    const wb = XLSX.utils.book_new();
    const ws_data = [headers, ...data];
    const ws = XLSX.utils.aoa_to_sheet(ws_data);
    
    // 添加工作表到工作簿
    XLSX.utils.book_append_sheet(wb, ws, '导出数据');
    
    // 生成Excel文件
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
    
    // 设置响应头
    const fileName = `export_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    // 发送Excel文件
    res.send(excelBuffer);
  });
});

// 启动服务器
app.listen(port, '10.28.1.51', () => {
  console.log(`Server is running on http://10.28.1.51:${port}`);
});