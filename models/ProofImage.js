const mongoose = require('mongoose');

// Natija va e'tiroz skrinshotlari uchun ishonchli MongoDB zaxira ombori.
// Telegram sendPhoto sekin/xato bo'lsa ham admin panelda rasm DARHOL ko'rinadi.
const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },      // masalan: db_<24hex>
  data: { type: Buffer, required: true },
  mime: { type: String, default: 'image/jpeg' },
  tgFileId: { type: String, default: '' },                  // Telegramga yuklanganda saqlanadi
  owner: { type: [Number], default: [] },                   // ko'rish ruxsati bor telegramId lar
  matchId: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now, expires: 60 * 86400 }, // 60 kundan keyin avtomatik tozalanadi
});

module.exports = mongoose.model('ProofImage', schema);
