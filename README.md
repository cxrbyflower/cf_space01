# 文件上传下载应用

一个基于Vue 3和Express的文件上传下载应用，支持多个文件上传、项目名称筛选和日期筛选功能。


## 项目结构

```
.
├── backend/              # 后端服务
│   ├── app.js            # 后端入口文件
│   ├── db.js             # 数据库配置
│   ├── files.db          # SQLite数据库文件
│   ├── package.json      # 后端依赖
│   └── uploads/           # 文件上传目录
├── frontend/             # 前端应用
│   ├── src/              # 前端源码
│   │   ├── App.vue       # 主组件
│   │   └── main.js       # 前端入口
│   ├── index.html        # HTML模板
│   ├── package.json      # 前端依赖
│   └── vite.config.js    # Vite配置
├── start_app.bat         # 启动脚本
└── README.md             # 项目说明
```


## 技术栈

- **前端**: Vue 3, Vite, Element Plus, Axios
- **后端**: Express, Multer, SQLite, Node.js
- **数据库**: SQLite (轻量级文件数据库)


## 功能特性

- ✅ 多文件上传支持
- ✅ 项目名称筛选
- ✅ 上传日期筛选
- ✅ 文件下载功能
- ✅ 中文文件名支持
- ✅ 自动同步文件列表（当文件被删除时）


## 快速开始

### 方法一：使用启动脚本（推荐）

1. **Windows系统**：
   - 双击运行 `start_app.bat` 文件
   - 选择操作：
     - 1: Start Backend Service
     - 2: Start Frontend Service
     - 3: Start All Services
     - 4: Exit

2. **Linux系统**：
   - 赋予脚本执行权限：`chmod +x start_app.sh`
   - 运行脚本：`./start_app.sh`
   - 选择操作：
     - 1: Start Backend Service
     - 2: Start Frontend Service
     - 3: Start All Services
     - 4: Exit

### 方法二：手动启动

#### 1. 启动后端服务

```bash
cd backend
node app.js
```

#### 2. 启动前端服务

```bash
cd frontend
npm run dev
```


## 访问地址

- **前端应用**: http://10.28.1.51:3000/
- **后端API**: http://10.28.1.51:3002/


## 环境要求

- Node.js 14.0+
- npm 6.0+


## 常见问题

### 1. 文件名乱码问题

已修复，应用会正确处理中文文件名。

### 2. 文件列表不同步问题

已修复，当文件从uploads文件夹删除后，文件列表会自动更新。

### 3. 端口占用问题

如果遇到端口占用问题，可以修改以下文件中的端口配置：
- 后端端口: `backend/app.js` 中的 `port` 变量
- 前端端口: `frontend/vite.config.js` 中的 `port` 配置


## 注意事项

1. 上传的文件会存储在 `backend/uploads` 目录中
2. 文件信息会保存在 `backend/files.db` SQLite数据库中
3. 如果删除了 `uploads` 目录中的文件，文件列表会自动更新
4. 默认文件大小限制为50MB


## 许可证

MIT License
