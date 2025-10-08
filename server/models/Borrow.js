// server/models/Borrow.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const BorrowSchema = new Schema(
  {
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    borrowerName: { type: String, required: true, trim: true },
    borrowerPhone: { type: String, trim: true },
    quantity: { type: Number, default: 1, min: 1 },

    borrowDate: { type: Date, default: Date.now }, // 借出时间
    dueDate: { type: Date, required: true },        // 到期时间
    returnDate: { type: Date },                      // 实际归还时间（归还后写入）

    status: {
      type: String,
      enum: ['borrowed', 'returned'],
      default: 'borrowed',
    },

    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Borrow', BorrowSchema);
