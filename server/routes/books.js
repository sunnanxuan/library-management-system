// server/routes/books.js
const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
// 可选：如果你想在创建时校验分类是否存在，取消下一行注释并在 POST 里使用
// const Category = require('../models/Category');

const toClient = (doc) => ({
  id: doc._id.toString(),
  name: doc.name,
  author: doc.author,
  category: doc.category,
  cover: doc.cover,
  publishDate: doc.publishDate,
  stock: doc.stock,
  desc: doc.desc,
  createdAt: doc.createdAt,
});

/** 创建图书 */
router.post('/', async (req, res) => {
  try {
    const { name, author, category, cover, publishDate, stock, desc } = req.body || {};
    if (!name || !author || !category) {
      return res.status(400).json({ message: 'name/author/category 为必填' });
    }

    // 可选校验：分类是否存在（需要引入 Category 模型）
    // const exists = await Category.exists({ name: category });
    // if (!exists) return res.status(400).json({ message: 'category 不存在' });

    const doc = await Book.create({
      name,
      author,
      category,
      cover,
      publishDate,
      stock: typeof stock === 'number' ? stock : 0,
      desc,
    });
    res.status(201).json(toClient(doc));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

/** 获取图书列表（支持简单过滤） */
router.get('/', async (req, res) => {
  try {
    const { name = '', author = '', category = '' } = req.query;
    const q = {
      ...(name ? { name: new RegExp(String(name), 'i') } : {}),
      ...(author ? { author: new RegExp(String(author), 'i') } : {}),
      ...(category ? { category: String(category) } : {}),
    };
    const list = await Book.find(q).sort({ _id: -1 }).lean();
    res.json(list.map((d) => ({
      id: d._id.toString(),
      name: d.name,
      author: d.author,
      category: d.category,
      cover: d.cover,
      publishDate: d.publishDate,
      stock: d.stock,
      desc: d.desc,
      createdAt: d.createdAt,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

/** 获取单本图书 */
router.get('/:id', async (req, res) => {
  try {
    const doc = await Book.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(toClient(doc));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

/** 更新图书 */
router.put('/:id', async (req, res) => {
  try {
    const update = req.body || {};
    const doc = await Book.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(toClient(doc));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

/** 删除图书 */
router.delete('/:id', async (req, res) => {
  try {
    await Book.findByIdAndDelete(req.params.id);
    res.json({ ok: 1 });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

module.exports = router;
