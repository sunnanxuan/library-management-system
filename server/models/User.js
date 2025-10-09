// server/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    // 账号（用于登录）
    account: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    // 名称（用于展示）
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // 性别
    gender: {
      type: String,
      enum: ['male', 'female'],
      default: 'male',
    },
    // 手机号（可选；若填则校验 & 唯一）
    phone: {
      type: String,
      trim: true,
      sparse: true, // 允许为空的唯一索引
      validate: {
        validator: (v) => !v || /^1[3-9]\d{9}$/.test(v),
        message: '手机号格式不正确',
      },
    },
    // 密码（哈希存储，永不返回）
    password: {
      type: String,
      required: true,
      select: false,
    },
    // 状态：启用/禁用
    status: {
      type: String,
      enum: ['enabled', 'disabled'],
      default: 'enabled',
      index: true,
    },
    // 角色：用户/管理员
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      index: true,
    },

    remark: { type: String },
  },
  { timestamps: true }
);

// 唯一索引：手机号（可为空时不参与唯一约束）
UserSchema.index({ phone: 1 }, { unique: true, sparse: true });

// 入库前自动加密密码
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// findOneAndUpdate 修改密码时也加密
UserSchema.pre('findOneAndUpdate', async function (next) {
  const update = this.getUpdate() || {};
  const pwd = update.password || (update.$set && update.$set.password);
  if (pwd) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(pwd, salt);
    if (update.$set) update.$set.password = hash;
    else update.password = hash;
    this.setUpdate(update);
  }
  next();
});

// 对外返回时隐藏敏感字段并补充 id
UserSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id?.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  },
});

UserSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', UserSchema);
