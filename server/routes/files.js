// server/routes/files.js
const express = require('express');
const { ObjectId } = require('mongodb');
const { getBucket } = require('../utils/gridfs'); // ← 关键：utils 路径
const router = express.Router();

/** 根据 id 读取 GridFS 文件并输出 */
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) return res.status(400).send('Invalid id');

    const bucket = getBucket();

    // 查文件元信息，拿 contentType
    const files = await bucket
      .find({ _id: new ObjectId(id) })
      .limit(1)
      .toArray();

    if (!files.length) return res.status(404).send('File not found');

    const file = files[0];
    const contentType =
      file.contentType ||
      file.metadata?.contentType ||
      'application/octet-stream';
    res.setHeader('Content-Type', contentType);

    const downloadStream = bucket.openDownloadStream(new ObjectId(id));
    downloadStream.on('error', (err) => {
      console.error('[files] read error:', err);
      res.status(500).end('Read error');
    });
    downloadStream.pipe(res);
  } catch (e) {
    console.error('[files] failed:', e);
    res.status(500).end(e.message || String(e));
  }
});

module.exports = router;
