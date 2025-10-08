// server/index.js
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// 允许前端 http://localhost:3000 访问（开发环境）
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// 健康检查
app.get('/health', (_req, res) => res.send('ok'));

// ----- Mongoose 模型 -----
const bookSchema = new mongoose.Schema({
  name: { type: String, required: true },
  author: { type: String, required: true },
  category: String,
  cover: String,
  publishDate: Date,
  stock: { type: Number, default: 0 },
  desc: String,
  createdAt: { type: Date, default: Date.now },
});
const Book = mongoose.model('Book', bookSchema);

// 创建图书
app.post('/api/books', async (req, res) => {
  try {
    const book = new Book(req.body);
    await book.save();
    res.status(201).json(book);
  } catch (e) {
    res.status(400).json({ message: 'Create failed', error: e.message });
  }
});

// 获取图书列表
app.get('/api/books', async (_req, res) => {
  const list = await Book.find().sort({ createdAt: -1 });
  res.json(list);
});

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/library';
    await mongoose.connect(uri);
    app.listen(PORT, () => {
      console.log(`API server running at http://localhost:${PORT}`);
    });
  } catch (e) {
    console.error('MongoDB connection error:', e);
    process.exit(1);
  }
}

start();
