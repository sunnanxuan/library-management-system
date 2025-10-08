// server/models/Book.js
const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    author:      { type: String, required: true, trim: true },
    // 为简化直接存“分类名称”，与你前端下拉一致（如需引用ObjectId后续可升级）
    category:    { type: String, required: true, trim: true },
    cover:       { type: String, trim: true },
    publishDate: { type: String }, // 'YYYY-MM-DD'
    stock:       { type: Number, default: 0, min: 0 },
    desc:        { type: String, trim: true },
    // 和你之前风格一致：用 YYYY-MM-DD 字符串
    createdAt:   { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  { versionKey: false }
);

module.exports = mongoose.model('Book', bookSchema);
