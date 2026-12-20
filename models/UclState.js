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
  knockoutLegs: { type: Number, enum: [1, 2], default: 1 }, // pley-off: 1 o'yinli yoki 2 o'yinli (uy/mehmon)
  stage: { type: String, default: null },          // hozirgi bosqich: playin | r32 | r16 | qf | sf | final
  startAt: { type: Date, default: null },          // 1-tur ochilish vaqti
  roundDays: { type: Number, default: 1 },         // har bir tur dedlayni (kun)
  currentRound: { type: Number, default: 0 },      // oxirgi ochilgan tur raqami (rejalashtiruvchi uchun)
  remindedRounds: { type: [Number], default: [] }, // 3 soatlik eslatma yuborilgan turlar
  closedRounds: { type: [Number], default: [] },   // yakuniy xulosa yuborilgan turlar
  centralByRound: { type: mongoose.Schema.Types.Mixed, default: {} }, // { "2": "<matchId>" }
  champion: { type: Number, default: null },
  trophyAwarded: { type: Boolean, default: false },
  allowedUsers: { type: [Number], default: [] },   // guruhda bo'lmasa ham UCL ga kirishga ruxsat berilgan userlar (admin oq ro'yxati)
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('UclState', schema);
