// server/routes/categories.js
const express = require('express');
const router = express.Router();
const Category = require('../models/Category');

const toClient = (doc) => ({
  id: doc._id.toString(),
  name: doc.name,
  level: doc.level,
  parent: doc.parent,
  createdAt: doc.createdAt,
});

// 创建分类
router.post('/', async (req, res) => {
  try {
    const { name, level, parent } = req.body || {};
    if (!name || !level) {
      return res.status(400).json({ message: 'name 和 level 必填' });
    }
    const doc = await Category.create({ name, level, parent });
    res.status(201).json(toClient(doc));
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: '分类已存在（名称+级别重复）' });
    }
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

// 获取分类列表（支持 name/level/parent 过滤）
router.get('/', async (req, res) => {
  try {
    const { name = '', level, parent = '' } = req.query;
    const q = {
      ...(name ? { name: new RegExp(name, 'i') } : {}),
      ...(level ? { level: Number(level) } : {}),
      ...(parent ? { parent } : {}),
    };
    const list = await Category.find(q).sort({ _id: -1 }).lean();
    res.json(
      list.map((d) => ({
        id: d._id.toString(),
        name: d.name,
        level: d.level,
        parent: d.parent,
        createdAt: d.createdAt,
      }))
    );
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

// 更新
router.put('/:id', async (req, res) => {
  try {
    const doc = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(toClient(doc));
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: '分类已存在（名称+级别重复）' });
    }
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

// 删除
router.delete('/:id', async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ ok: 1 });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

module.exports = router;
