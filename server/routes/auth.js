// server/routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();

/**
 * POST /api/auth/login
 * body: { account, password }
 */
router.post('/login', async (req, res) => {
  try {
    const { account, password } = req.body || {};
    if (!account || !password) {
      return res.status(400).json({ error: '请填写账号和密码' });
    }

    // 关键：显式取出被 select:false 的 password
    const user = await User.findOne({ account }).select('+password');
    if (!user) {
      return res.status(400).json({ error: '账号或密码错误' });
    }

    if (user.status === 'disabled') {
      return res.status(403).json({ error: '该账号已被禁用' });
    }

    // 有些旧用户可能没有 password 字段，直接拦截
    if (!user.password) {
      return res.status(400).json({ error: '该账号尚未设置密码，请联系管理员重置' });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(400).json({ error: '账号或密码错误' });
    }

    const token = jwt.sign(
      { uid: user._id.toString(), role: user.role, account: user.account, name: user.name },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '7d' }
    );

    // 安全返回 user（去掉敏感字段）
    const plain = user.toObject();
    delete plain.password;
    delete plain.__v;
    plain.id = plain._id?.toString();
    delete plain._id;

    res.json({ token, user: plain });
  } catch (e) {
    console.error('[auth/login] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/**
 * GET /api/auth/me
 * 从 Authorization: Bearer <token> 中解析登录用户
 */
router.get('/me', async (req, res) => {
  try {
    const auth = req.headers.authorization || '';
    const m = auth.match(/^Bearer (.+)$/i);
    if (!m) return res.status(401).json({ error: '未登录' });

    const decoded = jwt.verify(m[1], process.env.JWT_SECRET || 'dev-secret');
    const user = await User.findById(decoded.uid);
    if (!user) return res.status(401).json({ error: '无效用户' });

    const json = user.toJSON(); // 你的模型已在 toJSON 里屏蔽了 password
    return res.json({ user: json });
  } catch (e) {
    console.error('[auth/me] error:', e);
    return res.status(401).json({ error: '无效或过期的登录态' });
  }
});

module.exports = router;
