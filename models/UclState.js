const mongoose = require('mongoose');

// Chempionlar ligasi holati (mavsumiga bitta hujjat)
//   phase: 'setup' → 'league' → 'playin' (ixtiyoriy) → 'knockout' → 'finished'
const schema = new mongoose.Schema({
  season: { type: Number, required: true, unique: true },
  phase: { type: String, enum: ['setup', 'league', 'playin', 'knockout', 'finished'], default: 'setup' },
  participants: { type: [Number], default: [] },
  gamesPerPlayer: { type: Number, default: 0 },    // lig bosqichida turlar (o'yinlar) soni
  directAdvance: { type: Number, default: 0 },     // to'g'ridan-to'g'ri keyingi bosqichga o'tuvchilar
  playoffAdvance: { type: Number, default: 0 },    // keyingi bosqichga chiqish uchun o'ynaydiganlar (play-in)
  knockoutSize: { type: Number, default: 0 },      // asosiy pley-off setka hajmi (direct + playin/2)
  stage: { type: String, default: null },          // hozirgi bosqich: playin | r32 | r16 | qf | sf | final
  startAt: { type: Date, default: null },          // 1-tur ochilish vaqti
  roundDays: { type: Number, default: 1 },         // har bir tur dedlayni (kun)
  currentRound: { type: Number, default: 0 },      // oxirgi ochilgan tur raqami (rejalashtiruvchi uchun)
  champion: { type: Number, default: null },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('UclState', schema);
