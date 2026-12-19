'use strict';

/* ============================================================================
   Chempionlar ligasi (UCL) — moslashuvchan format:
     - Ishtirokchilar soni cheklanmagan (hohlagancha user ro'yxatdan o'tadi).
     - Admin start berayotganda sozlaydi:
       * gamesPerPlayer — har bir ishtirokchi lig bosqichida nechta o'yin/tur o'ynashi
       * directAdvance  — nechta klub to'g'ridan-to'g'ri pley-offga chiqishi
       * playoffAdvance — nechta klub pley-offga chiqish uchun o'tish o'yini (play-in) o'ynashi
       * startAt        — 1-tur boshlanish sanasi va vaqti (Toshkent UTC+5)
       * roundDays      — har bir tur dedlayni (kun)
     - Har bir tur starti kelganda avtomatik ochiladi va dedlayn o'tganda yopiladi.
     - Faqat belgilangan Telegram guruh a'zolari uchun ishlaydi (checkGroup).
   ========================================================================== */

const UclMatch = require('../models/UclMatch');
const UclState = require('../models/UclState');
const UclRegistration = require('../models/UclRegistration');
const Registration = require('../models/Registration');
const User = require('../models/User');
const EFL = require('../webapp/league-data');
const FX = require('../fixtures');
const { audit } = require('./audit');

const PARTICIPANTS_MIN = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
const TZ_OFFSET_MS = 5 * 60 * 60 * 1000; // Toshkent (UTC+5)

const isPowerOfTwo = (n) => Number.isInteger(n) && n >= 2 && (n & (n - 1)) === 0;

// Pley-off setkasi: [[1,8],[4,5],[2,7],[3,6]] kabi juftliklar (urug' tartibi)
const bracketPairs = (k) => {
  if (!isPowerOfTwo(k)) return [];
  const order = FX.seedOrder(k), pairs = [];
  for (let i = 0; i < order.length; i += 2) pairs.push([order[i], order[i + 1]]);
  return pairs;
};

const knockoutStages = (k) => {
  if (k >= 32) return ['r32', 'r16', 'qf', 'sf', 'final'];
  if (k >= 16) return ['r16', 'qf', 'sf', 'final'];
  if (k >= 8) return ['qf', 'sf', 'final'];
  if (k >= 4) return ['sf', 'final'];
  if (k >= 2) return ['final'];
  return [];
};

// Toshkent vaqti bilan sana parse qilish ('2026-12-20T22:00' -> UTC+5)
function parseTashkentDate(val) {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  const s = String(val).trim();
  if (!s) return null;
  const hasTz = /(Z|[+-]\d{2}:\d{2})$/i.test(s);
  const norm = !hasTz && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? `${s}:00+05:00` : (!hasTz && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s) ? `${s}+05:00` : s);
  const d = new Date(norm);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Sana va vaqtni Toshkent formatida ko'rsatish: "20.12.2026 22:00"
function fmtTashkent(date) {
  if (!date) return '';
  const d = new Date(new Date(date).getTime() + TZ_OFFSET_MS);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

// Admin kiritgan format sozlamalarini tekshirish
function validateFormat({ count, gamesPerPlayer, directAdvance, playoffAdvance }) {
  if (!Number.isInteger(count) || count < PARTICIPANTS_MIN) {
    return { ok: false, error: 'count', message: `Kamida ${PARTICIPANTS_MIN} ta ishtirokchi kerak` };
  }
  const maxRounds = count % 2 === 0 ? count - 1 : count;
  if (!Number.isInteger(gamesPerPlayer) || gamesPerPlayer < 1 || gamesPerPlayer > maxRounds) {
    return { ok: false, error: 'badGames', message: `O'yinlar soni 1 dan ${maxRounds} gacha bo'lishi kerak` };
  }
  if (!Number.isInteger(directAdvance) || directAdvance < 0) {
    return { ok: false, error: 'badAdvance', message: "To'g'ridan-to'g'ri o'tuvchilar soni noto'g'ri" };
  }
  if (!Number.isInteger(playoffAdvance) || playoffAdvance < 0 || playoffAdvance % 2 !== 0) {
    return { ok: false, error: 'badPlayin', message: "O'tish o'yini (play-in) soni 0 yoki juft son bo'lishi kerak" };
  }
  if (directAdvance + playoffAdvance > count) {
    return { ok: false, error: 'tooManyAdvance', message: "O'tuvchilar jami ishtirokchilardan ko'p bo'la olmaydi" };
  }
  const knockoutSize = directAdvance + playoffAdvance / 2;
  if (!isPowerOfTwo(knockoutSize)) {
    return { ok: false, error: 'badBracket', message: `Setka hajmi (${directAdvance} + ${playoffAdvance}/2 = ${knockoutSize}) 2, 4, 8, 16 yoki 32 bo'lishi kerak` };
  }
  return { ok: true, knockoutSize, maxRounds };
}

// Lig bosqichi o'yinlarini tuzish: har bir turda bir raqibga qarshi maksimum 1 marta,
// turlar aralashtirilib birinchi `gamesPerPlayer` ta tur olinadi.
function generateLeagueFixtures(ids, gamesPerPlayer) {
  const n = ids.length;
  const maxRounds = n % 2 === 0 ? n - 1 : n;
  const k = Math.max(1, Math.min(maxRounds, Number(gamesPerPlayer) || maxRounds));
  const full = FX.roundRobin(FX.shuffle(ids), false);
  const byRound = new Map();
  for (const m of full) {
    if (!byRound.has(m.round)) byRound.set(m.round, []);
    byRound.get(m.round).push(m);
  }
  const pickedRounds = FX.shuffle([...byRound.keys()]).slice(0, k);
  const out = [];
  let matchNo = 1;
  pickedRounds.forEach((origRound, idx) => {
    const r = idx + 1;
    for (const m of byRound.get(origRound) || []) {
      out.push({ round: r, home: m.home, away: m.away, matchNo: matchNo++ });
    }
  });
  return out;
}

// Har bir tur uchun ochilish va yopilish (dedlayn) jadvali va hozirgi holati
function buildRoundSchedules(totalRounds, startAt, roundDays, now = new Date()) {
  if (!totalRounds || !startAt || !roundDays) return { rounds: [], activeRound: 0 };
  const startMs = new Date(startAt).getTime();
  const stepMs = roundDays * DAY_MS;
  const nowMs = new Date(now).getTime();
  const rounds = [];
  let activeRound = 0;
  for (let r = 1; r <= totalRounds; r++) {
    const openMs = startMs + (r - 1) * stepMs;
    const endMs = startMs + r * stepMs;
    const status = nowMs < openMs ? 'upcoming' : nowMs < endMs ? 'open' : 'closed';
    if (status === 'open') activeRound = r;
    rounds.push({
      round: r,
      opensAt: new Date(openMs).toISOString(),
      deadline: new Date(endMs).toISOString(),
      status,
    });
  }
  if (!activeRound && rounds.length && nowMs >= new Date(rounds[rounds.length - 1].deadline).getTime()) {
    activeRound = totalRounds + 1; // hamma turlar yopilgan
  }
  return { rounds, activeRound };
}

// Jadval: pts, gd, gf bo'yicha; teng bo'lsa telegramId bo'yicha (doimiy tartib)
function standings(participants, matches) {
  const st = FX.computeStats(matches.filter((m) => m.hg != null && m.ag != null));
  const rows = participants.map((id) => {
    const s = st.get(id) || { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
    return { id, ...s, gd: s.gf - s.ga };
  });
  rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.id - b.id);
  return rows;
}

// Lig bosqichi tugaganmi (barcha o'yinlarda hisob bor)
const leagueDone = (ms) => ms.length > 0 && ms.every((m) => m.hg != null && m.ag != null);

// Pley-off uchun juftliklarni hisoblash (eski testlar bilan mos)
function knockoutPairs(rows) {
  const k = rows.length >= 8 ? 8 : rows.length >= 4 ? 4 : 0;
  const top = rows.slice(0, k).map((r) => r.id);
  return { k, pairs: bracketPairs(k).map(([a, b]) => [top[a - 1], top[b - 1]]) };
}

// Play-in juftliklari: eng yuqori o'rin vs eng past o'rin
function buildPlayinPairs(rows, directAdvance, playoffAdvance) {
  if (!playoffAdvance) return [];
  const slice = rows.slice(directAdvance, directAdvance + playoffAdvance).map((r) => r.id);
  const pairs = [];
  for (let i = 0; i < Math.floor(slice.length / 2); i++) {
    pairs.push([slice[i], slice[slice.length - 1 - i]]);
  }
  return pairs;
}

// To'g'ridan-to'g'ri chiqqanlar + play-in g'oliblari -> asosiy pley-off setkasi
function buildKnockoutFromSeeds(directIds, playinWinnerIds = []) {
  const seeds = [...directIds, ...playinWinnerIds];
  const k = seeds.length;
  if (!isPowerOfTwo(k)) return { k: 0, pairs: [] };
  return { k, pairs: bracketPairs(k).map(([a, b]) => [seeds[a - 1], seeds[b - 1]]) };
}

// Pley-off bosqichining g'oliblari (hg != ag bo'lishi shart)
const winnerOf = (m) => (m.hg > m.ag ? m.home : m.ag > m.hg ? m.away : null);

// Telegram HTML xavfsiz qochirish
const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Turning markaziy uchrashuvini tanlash (1-turda NULL qaytaradi!)
// Ustuvorlik:
//   1) To'g'ridan-to'g'ri pley-off chizig'idagi hal qiluvchi bahs
//   2) Play-in (o'tish o'yini) chizig'idagi to'qnashuv
//   3) Eng yaxshi natija ko'rsatayotgan (peshqadam) klublar uchrashuvi
function pickCentralMatch(roundMatches, standingRows, directAdvance = 0, playoffAdvance = 0, round = 0) {
  if (Number(round) <= 1) return null;
  if (!Array.isArray(roundMatches) || !roundMatches.length || !Array.isArray(standingRows) || !standingRows.length) return null;

  const posOf = new Map();
  const rowOf = new Map();
  standingRows.forEach((r, idx) => {
    posOf.set(r.id, idx + 1);
    rowOf.set(r.id, r);
  });

  const directLine = Number(directAdvance) > 0 ? Number(directAdvance) : 0;
  const playinLine = Number(playoffAdvance) > 0 ? directLine + Number(playoffAdvance) : 0;
  const hasResults = standingRows.some((r) => (r.w + r.d + r.l) > 0);
  if (!hasResults) return null;

  let best = null;
  for (let idx = 0; idx < roundMatches.length; idx++) {
    const m = roundMatches[idx];
    const h = rowOf.get(m.home);
    const a = rowOf.get(m.away);
    if (!h || !a) continue;

    const hp = posOf.get(m.home);
    const ap = posOf.get(m.away);
    const gap = Math.abs(hp - ap);
    const combPts = (h.pts || 0) + (a.pts || 0);
    const combWins = (h.w || 0) + (a.w || 0);
    const combGd = (h.gd || 0) + (a.gd || 0);
    const closeness = Math.max(0, 12 - gap * 2);

    // 1) To'g'ridan-to'g'ri pley-off chizig'i bahsi
    let directScore = 0;
    if (directLine > 0) {
      const distH = Math.abs(hp - directLine - 0.5);
      const distA = Math.abs(ap - directLine - 0.5);
      const nearBoth = distH <= 2.5 && distA <= 2.5;
      const straddle = (hp <= directLine && ap > directLine && ap <= directLine + 3)
        || (ap <= directLine && hp > directLine && hp <= directLine + 3);
      if (straddle) directScore = 120 + (6 - Math.min(6, distH + distA)) * 8 + combPts * 2 + closeness;
      else if (nearBoth) directScore = 88 + (6 - Math.min(6, distH + distA)) * 6 + combPts * 2 + closeness;
    }

    // 2) Play-in chizig'i bahsi
    let playinScore = 0;
    if (playinLine > 0) {
      const distH = Math.abs(hp - playinLine - 0.5);
      const distA = Math.abs(ap - playinLine - 0.5);
      const straddle = (hp <= playinLine && ap > playinLine && ap <= playinLine + 3)
        || (ap <= playinLine && hp > playinLine && hp <= playinLine + 3);
      const nearBoth = distH <= 2.5 && distA <= 2.5;
      if (straddle) playinScore = 100 + (6 - Math.min(6, distH + distA)) * 7 + combPts * 1.5 + closeness;
      else if (nearBoth) playinScore = 76 + (6 - Math.min(6, distH + distA)) * 5 + combPts * 1.5 + closeness;
    }

    // 3) Natijalari yaxshi / peshqadam klublar to'qnashuvi
    let topScore = combPts * 6 + combWins * 4 + Math.max(-10, Math.min(20, combGd)) + closeness;
    if (directLine > 0 && hp <= directLine && ap <= directLine) topScore += 55;
    else if (hp <= 4 && ap <= 4) topScore += 45;
    else if (combPts >= 6 && gap <= 3) topScore += 20;

    let reason = 'topClash';
    let score = topScore;
    if (directScore >= score && directScore > 0) {
      reason = 'directLine';
      score = directScore;
    }
    if (playinScore > score && playinScore > 0) {
      reason = 'playinLine';
      score = playinScore;
    }

    const orderKey = m.matchNo != null ? Number(m.matchNo) : idx + 1;
    if (!best || score > best.score || (score === best.score && orderKey < best.orderKey)) {
      best = { match: m, homeRow: h, awayRow: a, homePos: hp, awayPos: ap, reason, score, orderKey };
    }
  }
  return best;
}

// Chiroyli dizayndagi Telegram HTML post
function formatCentralMatchPost({ round, picked, homeRef, awayRef, deadline, directAdvance = 0, playoffAdvance = 0 }) {
  if (!picked) return '';
  const { homeRow: h, awayRow: a, homePos: hp, awayPos: ap, reason, match } = picked;
  const reasonMap = {
    directLine: `⚡ <b>Sabab:</b> To'g'ridan-to'g'ri pley-off chizig'i (top ${directAdvance}) uchun hal qiluvchi bahs!`,
    playinLine: `🎯 <b>Sabab:</b> Play-in chizig'i (${directAdvance + 1}–${directAdvance + playoffAdvance}) uchun qizg'in to'qnashuv!`,
    topClash: `👑 <b>Sabab:</b> Peshqadamlar va eng yaxshi formadagi klublar to'qnashuvi!`,
  };
  const gdTxt = (r) => {
    const g = (r.gf || 0) - (r.ga || 0);
    return g > 0 ? `+${g}` : String(g);
  };
  const clubTitle = (ref) => escHtml(ref?.club || ref?.name || '—');
  const userTag = (ref) => (ref?.user ? ` (${escHtml(ref.user)})` : '');
  const line = '━━━━━━━━━━━━━━━━━━';
  const sideStats = (r, pos) =>
    `#${pos} o'rin · <b>${r.pts || 0} ochko</b> · ${r.w || 0}G ${r.d || 0}D ${r.l || 0}M · To'plar: ${r.gf || 0}:${r.ga || 0} (${gdTxt(r)})`;
  const dlLine = deadline ? `\n⏳ <b>Dedlayn:</b> ${escHtml(fmtTashkent(deadline))} (Toshkent)` : '';
  const numLine = match?.matchNo ? ` · #${match.matchNo}` : '';

  return [
    `🔥 <b>${round}-TURNING MARKAZIY UCHRASHUVI</b>${numLine}`,
    line,
    `🏟 <b>${clubTitle(homeRef)}</b>${userTag(homeRef)}`,
    `    <i>${sideStats(h, hp)}</i>`,
    ``,
    `           ⚔️  <b>VS</b>  ⚔️`,
    ``,
    `🏟 <b>${clubTitle(awayRef)}</b>${userTag(awayRef)}`,
    `    <i>${sideStats(a, ap)}</i>`,
    line,
    reasonMap[reason] || reasonMap.topClash,
    dlLine.trimStart(),
    ``,
    `#UCL #${round}tur #MarkaziyUchrashuv`,
  ].filter((x, i, arr) => !(x === '' && arr[i - 1] === '')).join('\n');
}

// Faqat Yevropadagi mavjud davlat va liga tekshiruvi
function validEuroClub(leagueId, clubId) {
  const lg = EFL.byId[leagueId];
  if (!lg) return null;
  const ct = EFL.countryById[lg.country];
  if (!ct || ct.continent !== 'europe' || !ct.open) return null;
  const cl = lg.clubs.find((c) => c.id === clubId);
  if (!cl) return null;
  return { country: ct.id, league: lg.id, club: cl.id, leagueName: lg.name, clubName: cl.name };
}

function mount(app, d) {
  const { tgUser, ah, adminOnly, season, alert, bot, checkGroup, groupId } = d;
  const auth = (req, res, next) => { const u = tgUser(req); if (!u) return res.status(401).json({ error: 'auth' }); req.u = u; next(); };
  const nameMap = async (ids) => {
    const us = await User.find({ telegramId: { $in: ids } }).lean();
    return new Map(us.map((x) => [x.telegramId, x.username ? '@' + x.username : x.firstName || String(x.telegramId)]));
  };
  const getState = async () => (await UclState.findOne({ season }).lean()) || {
    season, phase: 'setup', participants: [], gamesPerPlayer: 0, directAdvance: 0, playoffAdvance: 0,
    knockoutSize: 0, stage: null, startAt: null, roundDays: 1, currentRound: 0, champion: null,
  };
  const groupCheck = async (uid, fresh = false) => {
    if (!checkGroup) return { ok: true, required: false, url: '' };
    return checkGroup(uid, fresh);
  };
  const sendGroupMsg = async (text, extra) => {
    if (!bot || !groupId || !text) return;
    try { await bot.telegram.sendMessage(groupId, text, extra); } catch (e) { console.error('UCL guruh xabari:', e.message); }
  };

  // ——— Ishtirokchilar ro'yxati uchun: UCL ro'yxatdan o'tganlar (ustuvor) + shu mavsumdagi liga klublari ———
  async function candidates() {
    const [uclRegs, lgRegs] = await Promise.all([
      UclRegistration.find({ season }).lean(),
      Registration.find({ season, vacant: { $ne: true } }).lean(),
    ]);
    const byId = new Map();
    lgRegs.forEach((r) => byId.set(r.telegramId, { ...r, fromUcl: false }));
    uclRegs.forEach((r) => byId.set(r.telegramId, { ...r, fromUcl: true }));
    const merged = [...byId.values()];
    const names = await nameMap(merged.map((r) => r.telegramId));
    return merged.map((r) => ({
      id: r.telegramId, user: names.get(r.telegramId) || '',
      club: EFL.clubName(r.league, r.club), league: EFL.byId[r.league]?.name || r.league,
      leagueId: r.league, clubId: r.club, country: r.country || EFL.byId[r.league]?.country || '',
      fromUcl: !!r.fromUcl,
    })).sort((a, b) => (b.fromUcl - a.fromUcl) || a.club.localeCompare(b.club));
  }

  // ——— Har daqiqalik rejalashtiruvchi: tur ochilishi va dedlayn yopilishi ———
  async function tick(now = new Date()) {
    const st = await UclState.findOne({ season }).lean();
    if (!st || st.phase !== 'league' || !st.startAt || !st.gamesPerPlayer || !st.roundDays) return;
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays, now);
    const nextCur = sched.activeRound;
    if (nextCur > 0 && nextCur !== st.currentRound) {
      const upd = await UclState.updateOne(
        { season, phase: 'league', currentRound: st.currentRound },
        { $set: { currentRound: nextCur, updatedAt: new Date() } },
      );
      if (upd?.modifiedCount) {
        if (nextCur <= st.gamesPerPlayer) {
          const rInfo = sched.rounds[nextCur - 1];
          const prevTxt = nextCur > 1 ? ` (${nextCur - 1}-tur yopildi 🔒)` : '';
          await sendGroupMsg(`⚽ Chempionlar ligasi: ${nextCur}-tur ochildi!${prevTxt}\n⏳ Dedlayn: ${fmtTashkent(rInfo.deadline)} (Toshkent)`);
          // 1-turda markaziy uchrashuv bo'lmaydi; 2-turdan boshlab guruhga dizaynli post chiqariladi
          if (nextCur >= 2) {
            try {
              const allMs = await UclMatch.find({ season, stage: 'league' }).sort({ round: 1, matchNo: 1 }).lean();
              const roundMs = allMs.filter((m) => m.round === nextCur);
              const rows = standings(st.participants, allMs);
              const picked = pickCentralMatch(roundMs, rows, st.directAdvance || st.knockoutSize || 0, st.playoffAdvance || 0, nextCur);
              if (picked) {
                const pairIds = [picked.match.home, picked.match.away];
                const [uRegs, lRegs, names] = await Promise.all([
                  UclRegistration.find({ season, telegramId: { $in: pairIds } }).lean(),
                  Registration.find({ season, telegramId: { $in: pairIds } }).lean(),
                  nameMap(pairIds),
                ]);
                const regMap = new Map(lRegs.map((r) => [r.telegramId, r]));
                uRegs.forEach((r) => regMap.set(r.telegramId, r));
                const mkRef = (id) => {
                  const r = regMap.get(id);
                  return {
                    club: r ? EFL.clubName(r.league, r.club) : '—',
                    name: r ? EFL.clubName(r.league, r.club) : '—',
                    user: names.get(id) || '',
                  };
                };
                const postHtml = formatCentralMatchPost({
                  round: nextCur,
                  picked,
                  homeRef: mkRef(picked.match.home),
                  awayRef: mkRef(picked.match.away),
                  deadline: rInfo.deadline,
                  directAdvance: st.directAdvance || st.knockoutSize || 0,
                  playoffAdvance: st.playoffAdvance || 0,
                });
                await sendGroupMsg(postHtml, { parse_mode: 'HTML' });
              }
            } catch (e) {
              console.error('UCL markaziy uchrashuv posti:', e.message);
            }
          }
        } else {
          await sendGroupMsg(`🔒 Chempionlar ligasi: barcha ${st.gamesPerPlayer} tur yakunlandi! Keyingi bosqich (play-in / pley-off) kutilmoqda.`);
        }
      }
    }
  }

  // ——— Admin: holat va hamma ma'lumot bitta so'rovda ———
  app.get('/api/admin/ucl', adminOnly, ah(async (req, res) => {
    const st = await getState();
    const ms = await UclMatch.find({ season }).sort({ stage: 1, round: 1, slot: 1, matchNo: 1 }).lean();
    const names = await nameMap([...new Set(ms.flatMap((m) => [m.home, m.away]).concat(st.participants))]);
    const cand = await candidates();
    const clubOf = new Map(cand.map((c) => [c.id, c]));
    const label = (id) => (clubOf.get(id)?.club || '') + (names.get(id) ? ` (${names.get(id)})` : '');
    const league = ms.filter((m) => m.stage === 'league');
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays);
    const roundMap = new Map(sched.rounds.map((r) => [r.round, r]));
    const stageMs = st.stage ? ms.filter((m) => m.stage === st.stage) : [];
    const stageDone = stageMs.length > 0 && stageMs.every((m) => m.hg != null && m.ag != null);
    res.json({
      season, phase: st.phase, stage: st.stage,
      champion: st.champion ? { id: st.champion, name: label(st.champion) } : null,
      gamesPerPlayer: st.gamesPerPlayer || 0,
      directAdvance: st.directAdvance || 0,
      playoffAdvance: st.playoffAdvance || 0,
      knockoutSize: st.knockoutSize || 0,
      startAt: st.startAt ? new Date(st.startAt).toISOString() : null,
      roundDays: st.roundDays || 1,
      activeRound: sched.activeRound,
      roundSchedules: sched.rounds,
      participants: st.participants.map((id) => ({ id, name: label(id) })),
      candidates: cand,
      standings: standings(st.participants, league).map((r) => ({ ...r, name: label(r.id) })),
      matches: ms.map((m) => ({
        id: String(m._id), stage: m.stage, round: m.round, slot: m.slot, matchNo: m.matchNo,
        home: m.home, away: m.away, homeName: label(m.home), awayName: label(m.away), hg: m.hg, ag: m.ag,
        opensAt: m.opensAt || roundMap.get(m.round)?.opensAt || null,
        deadline: m.deadline || roundMap.get(m.round)?.deadline || null,
        roundStatus: m.stage === 'league' ? (roundMap.get(m.round)?.status || 'open') : 'open',
      })),
      leagueDone: leagueDone(league),
      stageDone,
    });
  }));

  // ——— Admin: ishtirokchilarni tanlash (cheklovsiz, kamida 2 ta) ———
  app.post('/api/admin/ucl/participants', adminOnly, ah(async (req, res) => {
    const st = await getState();
    if (st.phase !== 'setup') return res.status(409).json({ error: 'locked' });
    const ids = [...new Set((req.body?.ids || []).map(Number))].filter(Number.isInteger);
    if (ids.length < PARTICIPANTS_MIN) return res.status(400).json({ error: 'count' });
    const [uclRegs, lgRegs] = await Promise.all([
      UclRegistration.find({ season, telegramId: { $in: ids } }).select('telegramId').lean(),
      Registration.find({ season, telegramId: { $in: ids }, vacant: { $ne: true } }).select('telegramId').lean(),
    ]);
    const validIds = new Set([...uclRegs, ...lgRegs].map((r) => r.telegramId));
    if (validIds.size !== ids.length) return res.status(400).json({ error: 'notRegistered' });
    await UclState.updateOne({ season }, { $set: { participants: ids, updatedAt: new Date() } }, { upsert: true });
    await audit((tgUser(req)?.id ?? 0), 'ucl.participants', season, { count: ids.length });
    res.json({ ok: true, count: ids.length });
  }));

  // ——— Admin: lig bosqichini boshlash (sozlamalar + qura + tur jadvali) ———
  app.post('/api/admin/ucl/start', adminOnly, ah(async (req, res) => {
    const st = await getState();
    if (st.phase !== 'setup') return res.status(409).json({ error: 'locked' });
    let ids = st.participants;
    // Agar admin saqlamasdan barcha ro'yxatdan o'tganlar bilan boshlasa, ids ni yuklab olamiz
    if (Array.isArray(req.body?.ids) && req.body.ids.length >= PARTICIPANTS_MIN) {
      ids = [...new Set(req.body.ids.map(Number))].filter(Number.isInteger);
    }
    if (ids.length < PARTICIPANTS_MIN) return res.status(400).json({ error: 'count', message: `Kamida ${PARTICIPANTS_MIN} ta ishtirokchi kerak` });

    const gamesPerPlayer = Math.floor(Number(req.body?.gamesPerPlayer ?? (ids.length % 2 === 0 ? ids.length - 1 : ids.length)));
    const defaultDirect = ids.length >= 8 ? 8 : ids.length >= 4 ? 4 : 2;
    const directAdvance = Math.floor(Number(req.body?.directAdvance ?? defaultDirect));
    const playoffAdvance = Math.floor(Number(req.body?.playoffAdvance ?? 0));
    const roundDays = Number(req.body?.roundDays ?? 1);
    const startAt = req.body?.startAt ? parseTashkentDate(req.body.startAt) : new Date();

    const check = validateFormat({ count: ids.length, gamesPerPlayer, directAdvance, playoffAdvance });
    if (!check.ok) return res.status(400).json({ error: check.error, message: check.message });
    if (!startAt) return res.status(400).json({ error: 'badStart', message: "Boshlanish sanasi noto'g'ri" });
    if (!Number.isFinite(roundDays) || roundDays <= 0 || roundDays > 60) {
      return res.status(400).json({ error: 'badDays', message: "Tur dedlayni 1 dan 60 kungacha bo'lishi kerak" });
    }

    const fx = generateLeagueFixtures(ids, gamesPerPlayer);
    const sched = buildRoundSchedules(gamesPerPlayer, startAt, roundDays);
    const rMap = new Map(sched.rounds.map((r) => [r.round, r]));
    await UclMatch.insertMany(fx.map((m) => ({
      season, stage: 'league', round: m.round, home: m.home, away: m.away, matchNo: m.matchNo,
      opensAt: rMap.get(m.round) ? new Date(rMap.get(m.round).opensAt) : null,
      deadline: rMap.get(m.round) ? new Date(rMap.get(m.round).deadline) : null,
    })));
    await UclState.updateOne({ season }, {
      $set: {
        phase: 'league', participants: ids, gamesPerPlayer, directAdvance, playoffAdvance,
        knockoutSize: check.knockoutSize, stage: null, startAt, roundDays,
        currentRound: sched.activeRound, champion: null, updatedAt: new Date(),
      },
    }, { upsert: true });
    await audit((tgUser(req)?.id ?? 0), 'ucl.start', season, {
      participants: ids.length, matches: fx.length, gamesPerPlayer, directAdvance, playoffAdvance, roundDays, startAt,
    });
    const first = sched.rounds[0];
    await sendGroupMsg(
      `🏆 Chempionlar ligasi boshlandi!\n` +
      `👥 Ishtirokchilar: ${ids.length}\n` +
      `🎮 Turlar: ${gamesPerPlayer} (har bir tur: ${roundDays} kun)\n` +
      `✅ To'g'ridan-to'g'ri: top ${directAdvance}${playoffAdvance ? ` · ⚔️ Play-in: ${directAdvance + 1}–${directAdvance + playoffAdvance}` : ''}\n` +
      `📅 1-tur: ${fmtTashkent(first.opensAt)} → ${fmtTashkent(first.deadline)} (Toshkent)`,
    );
    res.json({ ok: true, matches: fx.length, rounds: gamesPerPlayer, knockoutSize: check.knockoutSize });
  }));

  // ——— Admin: natija kiritish yoki tuzatish (yopiq turda ham admin kirita oladi) ———
  app.post('/api/admin/ucl/result', adminOnly, ah(async (req, res) => {
    const st = await getState();
    const id = String(req.body?.id || ''), hg = req.body?.hg, ag = req.body?.ag;
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    if (!(Number.isInteger(hg) && Number.isInteger(ag) && hg >= 0 && ag >= 0 && hg <= 99 && ag <= 99)) return res.status(400).json({ error: 'badScore' });
    const m = await UclMatch.findOne({ _id: id, season });
    if (!m) return res.status(404).json({ error: 'gone' });
    if (m.stage === 'league' && st.phase !== 'league') return res.status(409).json({ error: 'locked' });
    if (m.stage !== 'league' && st.stage !== m.stage) return res.status(409).json({ error: 'locked' });
    if (m.stage !== 'league' && hg === ag) return res.status(400).json({ error: 'draw' }); // play-in & pley-off: durang yo'q
    await UclMatch.updateOne({ _id: m._id }, { $set: { hg, ag, updatedAt: new Date() } });
    await audit((tgUser(req)?.id ?? 0), 'ucl.result', id, { hg, ag, stage: m.stage });
    res.json({ ok: true });
  }));

  // ——— Admin: keyingi bosqichni ochish (league → playin/knockout → next → finished) ———
  app.post('/api/admin/ucl/advance', adminOnly, ah(async (req, res) => {
    const st = await getState();
    if (st.phase === 'finished') return res.status(409).json({ error: 'finished' });
    const all = await UclMatch.find({ season }).lean();

    if (st.phase === 'league') {
      const league = all.filter((m) => m.stage === 'league');
      if (!leagueDone(league)) return res.status(409).json({ error: 'notDone', message: "Lig bosqichidagi barcha o'yinlar hisobi kiritilmagan" });
      const rows = standings(st.participants, league);
      const direct = st.directAdvance || st.knockoutSize || 0;
      const playin = st.playoffAdvance || 0;

      if (playin > 0) {
        const pairs = buildPlayinPairs(rows, direct, playin);
        if (!pairs.length) return res.status(409).json({ error: 'few' });
        await UclMatch.insertMany(pairs.map(([h, a], i) => ({ season, stage: 'playin', round: 0, slot: i + 1, home: h, away: a })));
        await UclState.updateOne({ season }, { $set: { phase: 'playin', stage: 'playin', updatedAt: new Date() } });
        await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage: 'playin', matches: pairs.length });
        await sendGroupMsg(`⚔️ Chempionlar ligasi: Play-in (o'tish o'yinlari) bosqichi boshlandi! (${pairs.length} ta juftlik)`);
        return res.json({ ok: true, stage: 'playin' });
      }

      const directIds = rows.slice(0, direct).map((r) => r.id);
      const ko = buildKnockoutFromSeeds(directIds, []);
      if (!ko.k) return res.status(409).json({ error: 'few' });
      const stage = knockoutStages(ko.k)[0];
      await UclMatch.insertMany(ko.pairs.map(([h, a], i) => ({ season, stage, round: 0, slot: i + 1, home: h, away: a })));
      await UclState.updateOne({ season }, { $set: { phase: 'knockout', stage, knockoutSize: ko.k, updatedAt: new Date() } });
      await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage });
      await sendGroupMsg(`🔥 Chempionlar ligasi: Pley-off (${stage.toUpperCase()}) bosqichi boshlandi!`);
      return res.json({ ok: true, stage });
    }

    if (st.phase === 'playin') {
      const cur = all.filter((m) => m.stage === 'playin').sort((a, b) => a.slot - b.slot);
      if (!cur.length || cur.some((m) => m.hg == null || m.ag == null)) return res.status(409).json({ error: 'notDone', message: "Play-in o'yinlari hali tugamagan" });
      const winners = cur.map(winnerOf);
      if (winners.some((w) => !w)) return res.status(409).json({ error: 'draw' });
      const rows = standings(st.participants, all.filter((m) => m.stage === 'league'));
      const directIds = rows.slice(0, st.directAdvance || 0).map((r) => r.id);
      const ko = buildKnockoutFromSeeds(directIds, winners);
      if (!ko.k) return res.status(409).json({ error: 'few' });
      const stage = knockoutStages(ko.k)[0];
      await UclMatch.insertMany(ko.pairs.map(([h, a], i) => ({ season, stage, round: 0, slot: i + 1, home: h, away: a })));
      await UclState.updateOne({ season }, { $set: { phase: 'knockout', stage, knockoutSize: ko.k, updatedAt: new Date() } });
      await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage });
      await sendGroupMsg(`🔥 Chempionlar ligasi: Pley-off (${stage.toUpperCase()}) bosqichi boshlandi!`);
      return res.json({ ok: true, stage });
    }

    // knockout: hozirgi bosqich tugaganmi
    const cur = all.filter((m) => m.stage === st.stage).sort((a, b) => a.slot - b.slot);
    if (!cur.length || cur.some((m) => m.hg == null || m.ag == null)) return res.status(409).json({ error: 'notDone', message: "Hozirgi bosqich o'yinlari hali tugamagan" });
    const winners = cur.map(winnerOf);
    if (winners.some((w) => !w)) return res.status(409).json({ error: 'draw' });
    if (st.stage === 'final') {
      await UclState.updateOne({ season }, { $set: { phase: 'finished', champion: winners[0], updatedAt: new Date() } });
      await audit((tgUser(req)?.id ?? 0), 'ucl.champion', season, { champion: winners[0] });
      return res.json({ ok: true, champion: winners[0] });
    }
    const order = knockoutStages(st.knockoutSize);
    const nextStage = order[order.indexOf(st.stage) + 1];
    const docs = [];
    for (let i = 0; i < winners.length; i += 2) docs.push({ season, stage: nextStage, round: 0, slot: i / 2 + 1, home: winners[i], away: winners[i + 1] });
    await UclMatch.insertMany(docs);
    await UclState.updateOne({ season }, { $set: { stage: nextStage, updatedAt: new Date() } });
    await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage: nextStage });
    await sendGroupMsg(`🔥 Chempionlar ligasi: ${nextStage.toUpperCase()} bosqichi ochildi!`);
    res.json({ ok: true, stage: nextStage });
  }));

  // ——— Admin: hammasini qaytadan boshlash (tasdiq so'raladi) ———
  app.post('/api/admin/ucl/reset', adminOnly, ah(async (req, res) => {
    if (req.body?.confirm !== 'RESET') return res.status(400).json({ error: 'confirm' });
    await UclMatch.deleteMany({ season });
    await UclState.updateOne({ season }, {
      $set: {
        phase: 'setup', participants: [], gamesPerPlayer: 0, directAdvance: 0, playoffAdvance: 0,
        knockoutSize: 0, stage: null, startAt: null, roundDays: 1, currentRound: 0, champion: null, updatedAt: new Date(),
      },
    }, { upsert: true });
    await audit((tgUser(req)?.id ?? 0), 'ucl.reset', season);
    res.json({ ok: true });
  }));

  // ——— O'yinchi: guruh a'zoligini qayta tekshirish ———
  app.post('/api/ucl/check-group', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id, true);
    res.json({ ok: g.ok, groupOk: g.ok, groupUrl: g.url || '', groupRequired: !!g.required });
  }));

  // ——— O'yinchi: Yevropa klubini tanlab Chempionlar ligasiga ro'yxatdan o'tish (cheklovsiz) ———
  app.post('/api/ucl/register', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const st = await getState();
    if (st.phase !== 'setup') return res.status(409).json({ error: 'regClosed' });
    const leagueId = String(req.body?.league || '');
    const clubId = String(req.body?.club || '');
    const info = validEuroClub(leagueId, clubId);
    if (!info) return res.status(400).json({ error: 'badClub' });
    if (await UclRegistration.exists({ season, telegramId: req.u.id })) return res.status(409).json({ error: 'already' });
    if (await UclRegistration.exists({ season, league: info.league, club: info.club })) return res.status(409).json({ error: 'taken' });
    try {
      await UclRegistration.create({ season, telegramId: req.u.id, country: info.country, league: info.league, club: info.club });
      res.json({ ok: true, myReg: info });
    } catch (e) {
      const dup = e && e.code === 11000;
      res.status(dup ? 409 : 500).json({ error: dup ? (/telegramId/.test(e.message) ? 'already' : 'taken') : 'fail' });
    }
  }));

  // ——— O'yinchi: turnir boshlanishidan oldin klubdan voz kechish / o'zgartirish ———
  app.post('/api/ucl/leave', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const st = await getState();
    if (st.phase !== 'setup') return res.status(409).json({ error: 'regClosed' });
    await UclRegistration.deleteOne({ season, telegramId: req.u.id });
    await UclState.updateOne({ season }, { $pull: { participants: req.u.id }, $set: { updatedAt: new Date() } });
    res.json({ ok: true });
  }));

  // ——— O'yinchi: guruh holati, ro'yxatdan o'tish, turlar jadvali, jadval, play-in, pley-off ———
  app.get('/api/ucl', auth, ah(async (req, res) => {
    const st = await getState();
    const g = await groupCheck(req.u.id);
    if (!g.ok) {
      return res.json({
        groupOk: false,
        groupRequired: !!g.required,
        groupUrl: g.url || '',
        phase: st.phase,
      });
    }

    const [ms, allUclRegs] = await Promise.all([
      UclMatch.find({ season }).sort({ stage: 1, round: 1, slot: 1, matchNo: 1 }).lean(),
      UclRegistration.find({ season }).sort({ createdAt: 1 }).lean(),
    ]);
    const uclRegMap = new Map(allUclRegs.map((r) => [r.telegramId, r]));
    const ids = [...new Set(ms.flatMap((m) => [m.home, m.away]).concat(st.participants).concat(allUclRegs.map((r) => r.telegramId)))];
    const names = await nameMap(ids);
    const missingIds = ids.filter((id) => !uclRegMap.has(id));
    const lgRegs = missingIds.length ? await Registration.find({ season, telegramId: { $in: missingIds } }).lean() : [];
    const reg = new Map(lgRegs.map((r) => [r.telegramId, r]));
    uclRegMap.forEach((r, id) => reg.set(id, r));
    const ref = (id) => {
      const r = reg.get(id);
      if (!r) return { name: '—', club: '', league: '', clubId: '', user: '' };
      return { league: r.league, clubId: r.club, club: EFL.clubName(r.league, r.club), name: EFL.clubName(r.league, r.club), user: names.get(id) || '' };
    };
    const label = (id) => { const x = ref(id); return x.name + (x.user ? ` (${x.user})` : ''); };
    const league = ms.filter((m) => m.stage === 'league');
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays);
    const roundMap = new Map(sched.rounds.map((r) => [r.round, r]));
    const mine = ms.filter((m) => m.home === req.u.id || m.away === req.u.id).map((m) => {
      const opp = m.home === req.u.id ? m.away : m.home;
      const rInfo = roundMap.get(m.round);
      return {
        id: String(m._id), stage: m.stage, round: m.round, matchNo: m.matchNo, mine: m.home === req.u.id,
        opponent: label(opp), opponentRef: ref(opp), myRef: ref(req.u.id), hg: m.hg, ag: m.ag,
        opensAt: m.opensAt || rInfo?.opensAt || null,
        deadline: m.deadline || rInfo?.deadline || null,
        roundStatus: m.stage === 'league' ? (rInfo?.status || 'open') : 'open',
      };
    });
    const myUcl = uclRegMap.get(req.u.id);
    const myReg = myUcl ? {
      country: myUcl.country || EFL.byId[myUcl.league]?.country || '',
      league: myUcl.league,
      club: myUcl.club,
      leagueName: EFL.byId[myUcl.league]?.name || myUcl.league,
      clubName: EFL.clubName(myUcl.league, myUcl.club),
    } : null;
    res.json({
      groupOk: true,
      groupRequired: !!g.required,
      groupUrl: g.url || '',
      phase: st.phase, stage: st.stage,
      gamesPerPlayer: st.gamesPerPlayer || 0,
      directAdvance: st.directAdvance || 0,
      playoffAdvance: st.playoffAdvance || 0,
      knockoutSize: st.knockoutSize || 0,
      startAt: st.startAt ? new Date(st.startAt).toISOString() : null,
      roundDays: st.roundDays || 1,
      activeRound: sched.activeRound,
      roundSchedules: sched.rounds,
      regOpen: st.phase === 'setup',
      regCount: allUclRegs.length,
      myReg,
      taken: allUclRegs.map((r) => ({ league: r.league, club: r.club })),
      registered: allUclRegs.map((r) => ({
        country: r.country || EFL.byId[r.league]?.country || '',
        league: r.league,
        clubId: r.club,
        club: EFL.clubName(r.league, r.club),
        leagueName: EFL.byId[r.league]?.name || r.league,
        user: names.get(r.telegramId) || '',
        isMe: r.telegramId === req.u.id,
      })),
      champion: st.champion ? label(st.champion) : null, championRef: st.champion ? ref(st.champion) : null,
      standings: standings(st.participants, league).map((r) => ({ ...r, name: label(r.id), ref: ref(r.id) })),
      knockout: ms.filter((m) => m.stage !== 'league').map((m) => ({
        id: String(m._id), stage: m.stage, slot: m.slot, home: label(m.home), away: label(m.away),
        homeRef: ref(m.home), awayRef: ref(m.away), hg: m.hg, ag: m.ag,
      })),
      mine,
    });
  }));

  return { tick };
}

module.exports = {
  mount, standings, leagueDone, knockoutPairs, winnerOf, bracketPairs, knockoutStages,
  validEuroClub, isPowerOfTwo, parseTashkentDate, fmtTashkent, validateFormat,
  generateLeagueFixtures, buildRoundSchedules, buildPlayinPairs, buildKnockoutFromSeeds,
  pickCentralMatch, formatCentralMatchPost,
};
