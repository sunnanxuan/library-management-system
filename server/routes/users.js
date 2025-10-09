// server/routes/users.js
const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');

const router = express.Router();

const toPlain = (doc) => (doc ? (doc.toJSON ? doc.toJSON() : doc) : null);

// 处理重复键错误的友好提示
function handleDuplicateKey(err, res) {
  if (err && err.code === 11000) {
    const keys = Object.keys(err.keyPattern || err.keyValue || {});
    if (keys.includes('account')) {
      return res.status(409).json({ error: '账号已存在' });
    }
    if (keys.includes('phone')) {
      return res.status(409).json({ error: '手机号已被使用' });
    }
    return res.status(409).json({ error: '唯一字段冲突' });
  }
  return null;
}

/** 列表
 * GET /api/users
 * 支持：page, pageSize, keyword（搜 account/name/phone），status, role
 */
router.get('/', async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize) || 10, 1), 100);
    const { keyword, status, role } = req.query;

    const filter = {};
    if (keyword) {
      const kw = String(keyword).trim();
      filter.$or = [
        { account: new RegExp(kw, 'i') },
        { name: new RegExp(kw, 'i') },
        { phone: new RegExp(kw, 'i') },
      ];
    }
    if (status) filter.status = status; // enabled/disabled
    if (role) filter.role = role;       // user/admin

    const total = await User.countDocuments(filter);
    const list = await User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean({ getters: true });

    const safe = list.map((u) => {
      const { password, ...rest } = u;
      return { ...rest, id: u._id?.toString() };
    });

    res.json({ page, pageSize, total, list: safe });
  } catch (e) {
    console.error('[users][GET] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** 详情
 * GET /api/users/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });
    const user = await User.findById(id).lean();
    if (!user) return res.status(404).json({ error: '用户不存在' });
    const { password, ...rest } = user;
    res.json({ ...rest, id: user._id?.toString() });
  } catch (e) {
    console.error('[users][GET:id] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** 创建
 * POST /api/users
 * body: { account, name, gender, phone?, password, status, role, remark? }
 */
router.post('/', async (req, res) => {
  try {
    const { account, name, gender, phone, password, status, role, remark } = req.body || {};
    if (!account || !name || !password) {
      return res.status(400).json({ error: 'account, name, password 为必填' });
    }
    // 基本手机号格式校验（如果提供）
    if (phone && !/^1[3-9]\d{9}$/.test(String(phone))) {
      return res.status(400).json({ error: '手机号格式不正确' });
    }

    const user = await User.create({
      account: String(account).trim(),
      name: String(name).trim(),
      gender: gender || 'male',
      phone: phone ? String(phone).trim() : undefined,
      password, // 在 model hook 中加密
      status: status || 'enabled',
      role: role || 'user',
      remark,
    });

    res.status(201).json(toPlain(user));
  } catch (e) {
    const handled = handleDuplicateKey(e, res);
    if (handled) return;
    console.error('[users][POST] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** 更新
 * PUT /api/users/:id
 * body 可包含：{ name, gender, phone, password, status, role, remark }
 * 如果带 password，会在 pre('findOneAndUpdate') 中自动加密
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });

    const { name, gender, phone, password, status, role, remark } = req.body || {};
    if (phone && !/^1[3-9]\d{9}$/.test(String(phone))) {
      return res.status(400).json({ error: '手机号格式不正确' });
    }

    const update = {};
    if (name !== undefined) update.name = name;
    if (gender !== undefined) update.gender = gender;
    if (phone !== undefined) update.phone = phone;
    if (password !== undefined) update.password = password; // 会被 hook 加密
    if (status !== undefined) update.status = status;
    if (role !== undefined) update.role = role;
    if (remark !== undefined) update.remark = remark;

    const user = await User.findOneAndUpdate({ _id: id }, update, {
      new: true,
      runValidators: true,
    });
    if (!user) return res.status(404).json({ error: '用户不存在' });

    res.json(toPlain(user));
  } catch (e) {
    const handled = handleDuplicateKey(e, res);
    if (handled) return;
    console.error('[users][PUT] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** 删除
 * DELETE /api/users/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });
    const r = await User.deleteOne({ _id: id });
    if (r.deletedCount === 0) return res.status(404).json({ error: '用户不存在' });
    res.json({ ok: 1 });
  } catch (e) {
    console.error('[users][DELETE] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

module.exports = router;
