// server/routes/borrows.js
const express  = require('express');
const mongoose = require('mongoose');
const Borrow   = require('../models/Borrow');
const Book     = require('../models/Book');

const router = express.Router();

/** 手动格式化为 'YYYY-MM-DD HH:mm'（本地时间） */
function fmt(dt) {
  if (!dt) return '';
  const d  = new Date(dt);
  const y  = d.getFullYear();
  const m  = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const h  = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${da} ${h}:${mi}`;
}

/** 统一把借阅记录扁平化，便于前端 */
function toPlain(doc) {
  const o = doc.toObject ? doc.toObject() : doc;
  const id = (o._id || o.id || '').toString();
  const bookName = o.bookName || o.book?.name || '';
  const author   = o.author   || o.book?.author || '';
  const borrower = o.borrower || o.borrowerName || '';
  const borrowAt = fmt(o.borrowDate || o.borrowAt);
  const returnAt = o.returnDate ? fmt(o.returnDate) : (o.returnAt ? fmt(o.returnAt) : undefined);
  let status = o.status || 'borrowed';

  // 逾期：未归还且到期日 < 现在
  if (status === 'borrowed' && !o.returnDate && o.dueDate && new Date(o.dueDate).getTime() < Date.now()) {
    status = 'overdue';
  }

  return { id, bookName, author, borrower, status, borrowAt, returnAt };
}

/** GET /api/borrows
 *  查询参数（可选）：
 *   - bookName        按书名模糊
 *   - status          borrowed|returned|overdue
 *   - borrowerName    按借阅人模糊
 */
router.get('/', async (req, res) => {
  try {
    const { bookName, status, borrowerName } = req.query || {};
    const filter = {};

    // status=overdue 是派生状态，不直接查库；其它状态可直接查
    if (status && status !== 'overdue') {
      filter.status = status;
    }

    // 先查出 & 关联图书；再在内存里做书名/借阅人/逾期过滤（简单直观）
    const docs = await Borrow.find(filter)
      .sort({ borrowDate: -1, _id: -1 })
      .populate('book', 'name author cover category stock')
      .lean();

    const nameReg = bookName ? new RegExp(String(bookName).trim(), 'i') : null;
    const borrowerReg = borrowerName ? new RegExp(String(borrowerName).trim(), 'i') : null;

    let list = docs;

    if (nameReg) {
      list = list.filter(d => nameReg.test(d.book?.name || d.bookName || ''));
    }
    if (borrowerReg) {
      list = list.filter(d => borrowerReg.test(d.borrowerName || d.borrower || ''));
    }

    // 逾期派生过滤
    if (status === 'overdue') {
      list = list.filter(d =>
        d.status === 'borrowed' &&
        !d.returnDate &&
        d.dueDate &&
        new Date(d.dueDate).getTime() < Date.now()
      );
    }

    res.json(list.map(toPlain));
  } catch (e) {
    console.error('[borrows][GET] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** POST /api/borrows
 *  body: { bookId, borrowerName, borrowerPhone?, quantity=1, dueDate('YYYY-MM-DD'), notes? }
 *  要求：不做库存校验；直接创建借阅，然后库存 -quantity
 */
router.post('/', async (req, res) => {
  try {
    const { bookId, borrowerName, borrowerPhone, quantity = 1, dueDate, notes } = req.body || {};

    if (!bookId || !borrowerName || !dueDate) {
      return res.status(400).json({ error: 'bookId, borrowerName, dueDate 为必填' });
    }
    if (!mongoose.isValidObjectId(bookId)) {
      return res.status(400).json({ error: 'bookId 非法' });
    }

    // 直接创建借阅记录（不校验库存）
    const borrow = await Borrow.create({
      book: bookId,
      borrowerName,
      borrowerPhone,
      quantity,
      borrowDate: new Date(),
      dueDate: new Date(dueDate),
      status: 'borrowed',
      notes,
    });

    // 库存 -quantity（不阻塞主流程；失败仅打印）
    try {
      await Book.updateOne({ _id: bookId }, { $inc: { stock: -quantity } });
    } catch (err) {
      console.error('[borrows][POST] dec stock error:', err);
    }

    const full = await Borrow.findById(borrow._id).populate('book', 'name author cover category stock');
    res.status(201).json(toPlain(full));
  } catch (e) {
    console.error('[borrows][POST] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** GET /api/borrows/:id */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });
    const doc = await Borrow.findById(id).populate('book', 'name author cover category stock');
    if (!doc) return res.status(404).json({ error: '借阅记录不存在' });
    res.json(toPlain(doc));
  } catch (e) {
    console.error('[borrows][GET:id] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** PUT /api/borrows/:id/return
 *  归还：状态 -> returned, 写 returnDate，并把图书库存 +quantity
 */
router.put('/:id/return', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });

    const doc = await Borrow.findOneAndUpdate(
      { _id: id, status: 'borrowed' },
      { $set: { status: 'returned', returnDate: new Date() } },
      { new: true }
    );
    if (!doc) return res.status(400).json({ error: '记录不存在或已归还' });

    try {
      await Book.updateOne({ _id: doc.book }, { $inc: { stock: doc.quantity || 1 } });
    } catch (err) {
      console.error('[borrows][return] inc stock error:', err);
    }

    const full = await Borrow.findById(id).populate('book', 'name author cover category stock');
    res.json(toPlain(full));
  } catch (e) {
    console.error('[borrows][PUT:return] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** PUT /api/borrows/:id/renew
 *  续借：body { newDueDate?: 'YYYY-MM-DD', addDays?: number }
 */
router.put('/:id/renew', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });

    const { newDueDate, addDays } = req.body || {};
    if (!newDueDate && !addDays) {
      return res.status(400).json({ error: '请提供 newDueDate 或 addDays' });
    }

    const doc = await Borrow.findById(id);
    if (!doc) return res.status(404).json({ error: '借阅记录不存在' });
    if (doc.status !== 'borrowed') return res.status(400).json({ error: '已归还记录不可续借' });

    let next = doc.dueDate;
    if (newDueDate) {
      next = new Date(newDueDate);
    } else if (typeof addDays === 'number' && Number.isFinite(addDays)) {
      next = new Date(doc.dueDate.getTime() + addDays * 24 * 60 * 60 * 1000);
    }

    doc.dueDate = next;
    await doc.save();

    const full = await Borrow.findById(id).populate('book', 'name author cover category stock');
    res.json(toPlain(full));
  } catch (e) {
    console.error('[borrows][PUT:renew] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

/** DELETE /api/borrows/:id
 *  删除记录；如果仍是 borrowed，先把库存加回
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'id 非法' });

    const doc = await Borrow.findById(id);
    if (!doc) return res.status(404).json({ error: '借阅记录不存在' });

    if (doc.status === 'borrowed') {
      try {
        await Book.updateOne({ _id: doc.book }, { $inc: { stock: doc.quantity || 1 } });
      } catch (err) {
        console.error('[borrows][DELETE] inc stock error:', err);
      }
    }

    await Borrow.deleteOne({ _id: id });
    res.json({ ok: 1 });
  } catch (e) {
    console.error('[borrows][DELETE] error:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

module.exports = router;
