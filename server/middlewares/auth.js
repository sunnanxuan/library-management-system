// server/middlewares/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

/** 解析 Authorization: Bearer <token>，
 *  验证成功后把 { uid, role } 放到 req.auth，并把用户对象放到 req.currentUser
 */
async function authGuard(req, res, next) {
  try {
    const hdr = req.headers.authorization || '';
    const [, token] = hdr.split(' ');
    if (!token) return res.status(401).json({ error: '未登录或缺少令牌' });

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: '无效或过期的令牌' });
    }

    req.auth = { uid: payload.uid, role: payload.role };
    const user = await User.findById(payload.uid).lean();
    if (!user) return res.status(401).json({ error: '用户不存在' });
    if (user.status !== 'enabled')
      return res.status(403).json({ error: '用户已被禁用' });

    req.currentUser = user;
    next();
  } catch (e) {
    console.error('[authGuard] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
}

/** 仅管理员可访问 */
function adminOnly(req, res, next) {
  if (!req.auth || req.auth.role !== 'admin') {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  next();
}

module.exports = { authGuard, adminOnly };
