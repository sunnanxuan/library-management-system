// server/models/Category.js
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name:   { type: String, required: true, trim: true },
    level:  { type: Number, required: true, enum: [1, 2, 3] },
    parent: { type: String, trim: true },
    // 为了和你前端现有格式对齐，这里存 YYYY-MM-DD 字符串
    createdAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  { versionKey: false }
);

// 同名 + 同级别 不允许重复
categorySchema.index({ name: 1, level: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
