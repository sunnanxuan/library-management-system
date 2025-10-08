// server/utils/gridfs.js
const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let bucket;

/** 需要在 mongoose 连接成功后调用一次（index.js 里连接后、挂路由前会触发） */
function initBucket() {
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB not connected yet');
  // 指定 bucketName = 'uploads'，集合为 uploads.files / uploads.chunks
  bucket = new GridFSBucket(db, { bucketName: 'uploads' });
  return bucket;
}

function getBucket() {
  if (!bucket) {
    // 兜底：如果还没初始化，尝试初始化（前提是 mongoose 已连接）
    return initBucket();
  }
  return bucket;
}

module.exports = {
  initBucket,
  getBucket,
};
