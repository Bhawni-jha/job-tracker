const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: false },
  // include username to satisfy any existing unique index on username
  username: { type: String, required: false, unique: true, sparse: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: false }, // Optional for OAuth users
  // Google OAuth fields
  googleId: { type: String, sparse: true, unique: true },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
module.exports = User;
