// server/routes/upload.js
const express = require('express');
const multer  = require('multer');
const { getBucket } = require('../utils/gridfs'); 
const router  = express.Router();

// 内存接收（前端 Upload 默认字段名为 "file"）
const upload = multer({ storage: multer.memoryStorage() });

// 小工具：从 URL 猜个文件名
function guessFilenameFromUrl(u, fallback = 'file') {
  try {
    const url = new URL(u);
    const base = url.pathname.split('/').pop() || fallback;
    return base.split('?')[0];
  } catch {
    return fallback;
  }
}

// ===== 1) 表单直传到 GridFS =====
router.post('/image', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file field "file"' });

    const bucket = getBucket();                 // 已连接的 GridFSBucket
    const filename = req.file.originalname || 'upload.bin';
    const contentType = req.file.mimetype || 'application/octet-stream';

    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata: { source: 'form' },
    });

    // 关键修复：finish 不会传 fileDoc，用 uploadStream.id 取 _id
    uploadStream.on('finish', () => {
      const fileId = uploadStream.id?.toString();
      if (!fileId) {
        return res.status(500).json({ error: 'Upload finished but no file id' });
      }
      res.json({
        id: fileId,
        filename,
        url: `${req.protocol}://${req.get('host')}/files/${fileId}`, // 直链
      });
    });

    uploadStream.on('error', (err) => {
      console.error('[upload/form] error:', err);
      res.status(500).json({ error: 'Upload stream error' });
    });

    // 把内存中的文件写入 GridFS
    uploadStream.end(req.file.buffer);
  } catch (e) {
    console.error('[upload/form] failed:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

// ===== 2) 通过外链 URL 拉取并存入 GridFS =====
router.post('/image-by-url', async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return res.status(400).json({ error: 'url is required' });

    const resp = await fetch(url);
    if (!resp.ok) {
      return res.status(400).json({ error: `fetch ${url} failed: ${resp.status}` });
    }
    const buf = Buffer.from(await resp.arrayBuffer());
    const contentType = resp.headers.get('content-type') || 'application/octet-stream';
    const filename = guessFilenameFromUrl(url, 'remote.bin');

    const bucket = getBucket();
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata: { source: 'by-url', originalUrl: url },
    });

    uploadStream.on('finish', () => {
      const fileId = uploadStream.id?.toString();
      if (!fileId) {
        return res.status(500).json({ error: 'Upload finished but no file id' });
      }
      res.json({
        id: fileId,
        filename,
        url: `${req.protocol}://${req.get('host')}/files/${fileId}`,
      });
    });

    uploadStream.on('error', (err) => {
      console.error('[upload/by-url] error:', err);
      res.status(500).json({ error: 'Upload stream error' });
    });

    uploadStream.end(buf);
  } catch (e) {
    console.error('[upload/by-url] failed:', e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

module.exports = router;
