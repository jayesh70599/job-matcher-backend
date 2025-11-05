// models/User.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true, // No two users can have the same email
  },
  password: {
    type: String,
    required: true,
  },
  resumeText: {
    type: String,
    default: "", // User can add this after signing up
  },
  resumeFilename: {
    type: String,
  default: "", // Will store "My_Resume.pdf"
  },
  resumeVector: {
    type: [Number], // We'll store the AI vector here for fast matching
    default: [],
  },
  register_date: {
    type: Date,
    default: Date.now,
  },
});

module.exports = User = mongoose.model('user', UserSchema);