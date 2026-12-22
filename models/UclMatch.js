const mongoose = require('mongoose');

// Chempionlar ligasi (UCL) o'yini.
//   stage: 'league' | 'playin' | 'r32' | 'r24' | 'r16' | 'r12' | 'qf' | 'qf6' | 'sf' | 'final' | 'final3'
//   status: 'scheduled' | 'pending' | 'disputed' | 'confirmed'
const schema = new mongoose.Schema({
  season: { type: Number, required: true },
  stage: { type: String, enum: ['league', 'playin', 'r32', 'r24', 'r16', 'r12', 'qf', 'qf6', 'sf', 'final', 'final3'], required: true },
  round: { type: Number, default: 0 },           // lig bosqichi: tur raqami; pley-off: 0
  matchNo: { type: Number, default: null },      // #1, #2 ...
  slot: { type: Number, default: 0 },            // pley-off: juftlik tartibi
  leg: { type: Number, enum: [1, 2, 3], default: 1 }, // pley-off: 1-, 2- yoki hal qiluvchi 3-o'yin
  home: { type: Number, required: true },
  away: { type: Number, required: true },
  hg: { type: Number, default: null },
  ag: { type: Number, default: null },
  penH: { type: Number, default: null },         // 3-o'yin / 1-o'yinli pley-off penalti gollari (uy)
  penA: { type: Number, default: null },         // 3-o'yin / 1-o'yinli pley-off penalti gollari (mehmon)
  status: { type: String, enum: ['scheduled', 'pending', 'disputed', 'confirmed'], default: 'scheduled' },
  reportedBy: { type: Number, default: null },
  needsAdmin: { type: Boolean, default: false }, // katta hisob (6+ gol): admin tasdiqlaydi
  claim: { type: { hg: Number, ag: Number, by: Number }, default: null, _id: false },
  proofs: { type: [{ by: Number, text: String, fileId: String, hg: Number, ag: Number, at: Date, _id: false }], default: [] },
  confirmedBy: { type: String, enum: ['player', 'admin', 'auto', null], default: null },
  auto: { type: { kind: String, reason: String, at: Date }, default: null, _id: false },
  opensAt: { type: Date, default: null },        // tur ochilish vaqti
  deadline: { type: Date, default: null },       // tur yopilish (dedlayn) vaqti
  isCentral: { type: Boolean, default: false },  // turning markaziy uchrashuvi
  updatedAt: { type: Date, default: Date.now },
});
schema.index({ season: 1, stage: 1, round: 1, slot: 1, leg: 1 });
schema.index({ season: 1, matchNo: 1 });
schema.index({ season: 1, status: 1 });

module.exports = mongoose.model('UclMatch', schema);
