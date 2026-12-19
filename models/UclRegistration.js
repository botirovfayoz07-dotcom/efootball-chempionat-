const mongoose = require('mongoose');

// Chempionlar ligasi (UCL) ro'yxatdan o'tish yozuvi (milliy ligalardan mustaqil)
const schema = new mongoose.Schema({
  season: { type: Number, required: true },
  telegramId: { type: Number, required: true },
  country: { type: String, required: true },
  league: { type: String, required: true },
  club: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
// Bitta klubni faqat bitta odam oladi; bitta odam mavsumda faqat bitta klub bilan ro'yxatdan o'tadi
schema.index({ season: 1, telegramId: 1 }, { unique: true });
schema.index({ season: 1, league: 1, club: 1 }, { unique: true });

module.exports = mongoose.model('UclRegistration', schema);
