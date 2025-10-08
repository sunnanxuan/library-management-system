// server/scripts/seedBooks.js
/* eslint-disable no-console */
require('dotenv').config();
const mongoose = require('mongoose');

// --- 1) 尝试复用你已有的模型；若不存在则用临时 Schema 兜底 ---
let Book, Category;
try {
  Book = require('../models/Book');
} catch {
  const bookSchema = new mongoose.Schema(
    {
      name:        { type: String, required: true, trim: true },
      author:      { type: String, required: true, trim: true },
      category:    { type: String, required: true, trim: true }, // 存分类“名称”
      cover:       { type: String, trim: true },
      publishDate: { type: String }, // 'YYYY-MM-DD'
      stock:       { type: Number, default: 0, min: 0 },
      desc:        { type: String, trim: true },
      createdAt:   { type: String, default: () => new Date().toISOString().slice(0, 10) },
    },
    { versionKey: false }
  );
  Book = mongoose.model('Book', bookSchema);
}

try {
  Category = require('../models/Category');
} catch {
  const categorySchema = new mongoose.Schema(
    {
      name:      { type: String, required: true, trim: true },
      level:     { type: Number, required: true },  // 1/2/3
      parent:    { type: String },                  // 父级分类“名称”
      createdAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    },
    { versionKey: false, indexes: [{ name: 1, level: 1, unique: true }] }
  );
  Category = mongoose.model('Category', categorySchema);
}

// --- 2) 解析命令行参数 ---
let COUNT = 30;      // 生成图书数量
let DROP  = false;   // 是否先清空 books
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i];
  if (arg === '--count' || arg === '-c') COUNT = parseInt(process.argv[i + 1] || '30', 10);
  if (arg === '--drop') DROP = true;
}

// --- 3) 连接 Mongo ---
const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/library';

// --- 4) 分类层级（示例数据） ---
const L1 = ['文学', '历史', '计算机', '管理', '其他'];
const L2 = {
  文学:   ['外国文学', '现代文学'],
  历史:   ['通史', '中国史', '世界史'],
  计算机: ['编程', '算法', '架构'],
  管理:   ['投资', '商业', '领导力'],
  其他:   ['科普', '生活']
};
const L3 = {
  外国文学: ['小说', '诗歌'],
  现代文学: ['散文', '纪实'],
  编程:     ['JavaScript', 'Python', 'Java'],
  算法:     ['数据结构', '算法设计'],
  架构:     ['微服务', '分布式'],
  投资:     ['价值投资', '基金'],
  商业:     ['商业案例', '营销'],
  领导力:   ['沟通', '团队管理'],
  科普:     ['天文', '物理'],
  生活:     ['美食', '旅行'],
};

// --- 5) 生成工具 ---
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const dateStr = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const AUTHORS = ['余华','朱自清','鲁迅','王小波','钱钟书','梁文道','刘慈欣','刘同',
  'Haruki Murakami','Yuval Noah Harari','Martin Fowler','Robert C. Martin','Donald Knuth'];

const TITLE_A = ['时间', '原理', '重构', '设计', '模式', '算法', '未来', '文明', '边界', '简史', '洞见', '思考', '创新'];
const TITLE_B = ['之书', '之道', '之美', '哲学', '指南', '笔记', '精要', '实践', '手册', '结构'];
const DESC_A = ['一本关于', '系统梳理', '通俗讲述', '案例解析', '深入浅出'];
const DESC_B = ['思想方法', '技术演进', '人类社会', '软件工程', '管理智慧', '科学史'];

// 选择一个 1/2/3 级任意级别分类（返回“分类名称”）
function pickCategoryName(allCats) {
  const targets = allCats; // [{name, level, parent}, ...]
  return rand(targets).name;
}

function makeBook(allCats, i) {
  const name = `${rand(TITLE_A)}${rand(TITLE_B)}`;
  const author = rand(AUTHORS);
  const category = pickCategoryName(allCats);
  const y = randInt(1980, 2024);
  const m = randInt(1, 12);
  const d = randInt(1, 28);
  const publishDate = dateStr(y, m, d);
  const stock = randInt(0, 200);
  const desc = `${rand(DESC_A)}${rand(DESC_B)}的读物。`;

  // 用 picsum 的随机封面（只是 URL，不会真的上传）
  const cover = `https://picsum.photos/seed/book-${Date.now()}-${i}/320/420`;

  return { name, author, category, cover, publishDate, stock, desc };
}

// --- 6) 写入分类（若不存在则初始化） ---
async function ensureCategories() {
  const cnt = await Category.countDocuments();
  if (cnt > 0) {
    console.log(`ℹ️  已存在 ${cnt} 个分类，跳过分类初始化`);
    return Category.find().lean();
  }
  console.log('🧱 初始化分类（1/2/3 级）...');

  const docs = [];
  // 一级
  for (const l1 of L1) {
    docs.push({ name: l1, level: 1, createdAt: dateStr(2023, 3, 23) });
    // 二级
    for (const l2 of (L2[l1] || [])) {
      docs.push({ name: l2, level: 2, parent: l1, createdAt: dateStr(2023, 3, 23) });
      // 三级
      for (const l3 of (L3[l2] || [])) {
        docs.push({ name: l3, level: 3, parent: l2, createdAt: dateStr(2023, 3, 23) });
      }
    }
  }
  await Category.insertMany(docs, { ordered: false });
  console.log(`✅ 分类插入完成：${docs.length} 条`);
  return Category.find().lean();
}

// --- 7) 主流程 ---
(async () => {
  console.log('🔌 Connecting:', URI);
  await mongoose.connect(URI, { serverSelectionTimeoutMS: 5000 });
  console.log('✅ MongoDB connected');

  const cats = await ensureCategories();

  if (DROP) {
    const del = await Book.deleteMany({});
    console.log(`🧹 已清空 books：${del.deletedCount}`);
  }

  const payload = Array.from({ length: COUNT }, (_, i) => makeBook(cats, i));
  const ret = await Book.insertMany(payload, { ordered: false });
  console.log(`📚 已插入图书：${ret.length} 本`);

  await mongoose.disconnect();
  console.log('👋 Done.');
})().catch(async (err) => {
  console.error('❌ Seed failed:', err);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
