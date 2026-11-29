const { Schema, model } = require('mongoose');

const ratingSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

ratingSchema.index({ event: 1, user: 1 }, { unique: true });
ratingSchema.index({ user: 1, createdAt: -1 });

module.exports = model('Rating', ratingSchema);
