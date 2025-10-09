// server/index.js
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const path     = require('path');
require('dotenv').config();

const app = express();

// ===== 基础中间件 =====
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 可选：保留磁盘静态文件托管（兼容历史已上传到本地硬盘的图片）
// 若完全切到 GridFS，可注释掉这一行
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ===== 数据库连接 =====
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/library';
mongoose
  .connect(uri, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// ===== 健康检查 =====
app.get('/health', (_req, res) => res.json({ ok: 1 }));

// ===== 业务路由挂载 =====
app.use('/api/categories', require('./routes/categories'));
app.use('/api/books', require('./routes/books'));
app.use('/api/borrows', require('./routes/borrows')); // ✅ 新增：借阅相关 API
app.use('/api/upload', require('./routes/upload'));   // 表单上传 / URL 拉取到 GridFS
app.use('/api/users', require('./routes/users'));

// ===== GridFS 文件读取（浏览器直接访问）=====
const filesRouter = require('./routes/files');
app.use('/files', filesRouter);     // 建议前端使用该路径显示图片（/files/:id）
app.use('/api/files', filesRouter); // 可选：也支持带 /api 前缀访问

// （可选）根路径返回简单信息
app.get('/', (_req, res) => {
  res.json({
    name: 'library-management-system API',
    health: '/health',
    apis: [
      '/api/categories',
      '/api/books',
      '/api/borrows',   // ✅ 补充展示
      '/api/upload',
      '/api/files/:id'
    ],
    publicFiles: '/files/:id',
    legacyStatic: '/uploads/<filename>',
  });
});

// ===== 启动服务 =====
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API server running at http://localhost:${PORT}`);
});
