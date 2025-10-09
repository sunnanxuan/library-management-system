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
  .then(async () => {
    console.log('✅ MongoDB connected');
    // 首次启动时自动创建一个管理员（仅当库里没有用户）
    await ensureAdminUser();
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// ===== 健康检查 =====
app.get('/health', (_req, res) => res.json({ ok: 1 }));

// ===== 业务路由挂载 =====
app.use('/api/categories', require('./routes/categories'));
app.use('/api/books', require('./routes/books'));
app.use('/api/borrows', require('./routes/borrows')); // 借阅相关 API
app.use('/api/upload', require('./routes/upload'));   // 表单上传 / URL 拉取到 GridFS
app.use('/api/users', require('./routes/users'));

// 🔐 登录鉴权相关（登录、获取当前用户、退出）
app.use('/api/auth', require('./routes/auth'));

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
      // 鉴权
      '/api/auth/login',
      '/api/auth/me',
      '/api/auth/logout',

      // 业务
      '/api/categories',
      '/api/books',
      '/api/borrows',
      '/api/users',

      // 文件
      '/api/upload',
      '/api/files/:id',
      '/files/:id',
    ],
    tip: '若首次启动未有用户，将自动创建 account=admin / password=123456 的管理员账号',
    legacyStatic: '/uploads/<filename>',
  });
});

// ===== 启动服务 =====
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API server running at http://localhost:${PORT}`);
});

// ===== 帮助函数：首次自动创建管理员 =====
const User = require('./models/User');
async function ensureAdminUser() {
  try {
    const count = await User.countDocuments();
    if (count > 0) return;

    const admin = new User({
      account: 'admin',
      name: '管理员',
      gender: 'male',
      phone: '',
      password: '123456', // 将在 User 模型的 pre('save') 中自动加密
      status: 'enabled',
      role: 'admin',
      remark: '首次启动自动创建',
    });
    await admin.save();
    console.log('👑 已自动创建管理员账号：account=admin, password=123456');
  } catch (e) {
    console.error('[ensureAdminUser] failed:', e);
  }
}
