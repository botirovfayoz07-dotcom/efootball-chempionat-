'use strict';

/* ============================================================================
   Chempionlar ligasi (UCL) — to'liq moslashuvchan format:
     - Cheklanmagan ishtirokchilar soni (juft/toq, kamida 2 ta).
     - Format: gamesPerPlayer, directAdvance, playoffAdvance (play-in), knockoutLegs (1|2),
       startAt (hozirgi vaqt), deadlineTime ("HH:MM", Toshkent UTC+5), roundDays.
     - Standings tie-breaker: pts → gd → gf → w → H2H (o'zaro o'yin) → telegramId.
     - Har bir klub uchun oxirgi 5 o'yin formasi (G / D / M).
     - O'yinchilar o'zi hisob kiritadi (+ majburiy skrinshot), tasdiqlaydi yoki "Yolg'on" deydi;
       katta hisob (FX.isBig / 6+ gol) avtomatik admin tasdig'ini kutadi.
     - Avtomatik rejalashtiruvchi (tick):
       * Dedlaynga 3 soat qolganda eslatma
       * Tur yopilganda xulosa posti + adminga o'ynalmagan o'yinlar haqida ogohlantirish
       * Yangi tur ochilishi + 2-turdan boshlab markaziy uchrashuv poster/HTML posti
     - Admin vositalari: dedlayn uzaytirish, o'yinchi almashtirish, markaziy uchrashuvni
       tanlash va qayta yuborish, 3:0 texnik g'alaba, pley-off & chempion kubogi (Trophy).
   ========================================================================== */

const crypto = require('crypto');
const UclMatch = require('../models/UclMatch');
const UclState = require('../models/UclState');
const UclRegistration = require('../models/UclRegistration');
const Registration = require('../models/Registration');
const Trophy = require('../models/Trophy');
const ChatMessage = require('../models/ChatMessage');
const ProofImage = require('../models/ProofImage');
const User = require('../models/User');
const EFL = require('../webapp/league-data');
const FX = require('../fixtures');
const { audit } = require('./audit');
const { renderCentralPoster } = require('./ucl-poster');

const PARTICIPANTS_MIN = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const TZ_OFFSET_MS = 5 * HOUR_MS; // Toshkent (UTC+5)

const isPowerOfTwo = (n) => Number.isInteger(n) && n >= 2 && (n & (n - 1)) === 0;
const isThreeBracket = (n) => {
  if (!Number.isInteger(n) || n < 3) return false;
  let x = n;
  while (x > 3 && x % 2 === 0) x /= 2;
  return x === 3;
};
const nextPowerOfTwo = (n) => {
  let p = 2;
  while (p < n) p *= 2;
  return p;
};
// Qoidalar:
//   - Guruh bosqichi ('league') va 3 kishilik final ('final3'): durang bor, extra & penalti YO'Q.
//   - 2 o'yinli pley-off 1- va 2-o'yin: durang bor, extra & penalti YO'Q.
//   - 3-o'yin (leg === 3) va 1 o'yinli pley-off (final3 dan tashqari): durang YO'Q (extra & penalti BOR!).
const allowsPenalties = (stage, leg, knockoutLegs) => {
  if (!stage || stage === 'league' || stage === 'final3') return false;
  if ((knockoutLegs || 1) === 2) return Number(leg) === 3;
  return true;
};
const allowsDraw = (stage, leg, knockoutLegs) => !allowsPenalties(stage, leg, knockoutLegs);
const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isConfirmed = (m) => m && m.hg != null && m.ag != null && (!m.status || m.status === 'confirmed');

// Pley-off setkasi: [[1,8],[4,5],[2,7],[3,6]]
const bracketPairs = (k) => {
  if (!isPowerOfTwo(k)) return [];
  const order = FX.seedOrder(k), pairs = [];
  for (let i = 0; i < order.length; i += 2) pairs.push([order[i], order[i + 1]]);
  return pairs;
};

const knockoutStages = (k) => {
  if (isThreeBracket(k)) {
    if (k >= 24) return ['r24', 'r12', 'qf6', 'final3'];
    if (k >= 12) return ['r12', 'qf6', 'final3'];
    if (k >= 6) return ['qf6', 'final3'];
    return ['final3'];
  }
  if (k >= 32) return ['r32', 'r16', 'qf', 'sf', 'final'];
  if (k >= 16) return ['r16', 'qf', 'sf', 'final'];
  if (k >= 8) return ['qf', 'sf', 'final'];
  if (k >= 4) return ['sf', 'final'];
  if (k >= 2) return ['final'];
  return [];
};

const STAGE_LABELS = {
  league: 'Lig bosqichi',
  playin: "O'tish o'yini (Play-in)",
  r32: '1/16 final',
  r24: '1/12 final (24 klub)',
  r16: '1/8 final',
  r12: '1/6 final (12 klub)',
  qf: 'Chorak final',
  qf6: 'Chorak final (6 klub)',
  sf: 'Yarim final',
  final: 'Final',
  final3: 'Final (3 klub — davra)',
};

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

function fmtTashkent(date) {
  if (!date) return '';
  const d = new Date(new Date(date).getTime() + TZ_OFFSET_MS);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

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
  if (knockoutSize < 2) {
    return { ok: false, error: 'badBracket', message: `Pley-offga kamida 2 ta klub chiqishi kerak (hozir: ${knockoutSize})` };
  }
  const threeFinal = isThreeBracket(knockoutSize);
  const bracketSize = (isPowerOfTwo(knockoutSize) || threeFinal) ? knockoutSize : nextPowerOfTwo(knockoutSize);
  const byeCount = bracketSize - knockoutSize;
  return { ok: true, knockoutSize, bracketSize, byeCount, threeFinal, maxRounds };
}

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

function parseDeadlineTime(val) {
  if (val == null || val === '') return null;
  const s = String(val).trim();
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s);
  if (!m) return null;
  return { hh: Number(m[1]), mm: Number(m[2]), text: `${m[1].padStart(2, '0')}:${m[2]}` };
}

function tashkentDayDeadlineMs(baseDate, addDays, hh, mm) {
  const shifted = new Date(new Date(baseDate).getTime() + TZ_OFFSET_MS);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + addDays, hh, mm, 0, 0) - TZ_OFFSET_MS;
}

// Turlar jadvali:
//   - deadlineTime ("HH:MM") berilsa: 1-tur startAt dan (hozir) ochiladi, bugungi kun o'tkazib yuborilib
//     (startDate + r * roundDays) kuni soat HH:MM (Toshkent) da yopiladi va darhol keyingi tur ochiladi.
//   - UclMatch larda opensAt/deadline o'zgartirilgan bo'lsa (uzaytirilgan), o'shani ishlatadi.
function buildRoundSchedules(totalRounds, startAt, roundDays, now = new Date(), leagueMatches = null, deadlineTime = null) {
  const overrides = new Map();
  if (Array.isArray(leagueMatches)) {
    for (const m of leagueMatches) {
      if (!m.round || !m.opensAt || !m.deadline) continue;
      const prev = overrides.get(m.round);
      const oMs = new Date(m.opensAt).getTime();
      const dMs = new Date(m.deadline).getTime();
      if (!prev) overrides.set(m.round, { openMs: oMs, endMs: dMs });
      else {
        if (oMs < prev.openMs) prev.openMs = oMs;
        if (dMs > prev.endMs) prev.endMs = dMs;
      }
    }
  }
  if (!totalRounds || (!startAt && !overrides.size)) return { rounds: [], activeRound: 0 };
  const startMs = startAt ? new Date(startAt).getTime() : 0;
  const days = Math.max(1, Math.round(Number(roundDays) || 1));
  const stepMs = (Number(roundDays) || 1) * DAY_MS;
  const dl = parseDeadlineTime(deadlineTime);
  const nowMs = new Date(now).getTime();
  const baseOpen = (r) => {
    if (!dl) return startMs + (r - 1) * stepMs;
    return r === 1 ? startMs : tashkentDayDeadlineMs(startMs, (r - 1) * days, dl.hh, dl.mm);
  };
  const baseEnd = (r) => {
    if (!dl) return startMs + r * stepMs;
    return tashkentDayDeadlineMs(startMs, r * days, dl.hh, dl.mm);
  };
  const rounds = [];
  let activeRound = 0;
  for (let r = 1; r <= totalRounds; r++) {
    const ov = overrides.get(r);
    const openMs = ov ? ov.openMs : baseOpen(r);
    const endMs = ov ? ov.endMs : baseEnd(r);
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
    activeRound = totalRounds + 1;
  }
  return { rounds, activeRound };
}

// H2H mini-jadval (bir xil ochko/farq/gol/g'alabaga ega klublar o'rtasidagi o'yinlar)
function computeH2H(aId, bId, played) {
  let ptsA = 0, ptsB = 0, gdA = 0, gdB = 0, gfA = 0, gfB = 0, games = 0;
  for (const m of played) {
    if (m.home === aId && m.away === bId) {
      games++; gfA += m.hg; gfB += m.ag; gdA += m.hg - m.ag; gdB += m.ag - m.hg;
      if (m.hg > m.ag) ptsA += 3; else if (m.ag > m.hg) ptsB += 3; else { ptsA++; ptsB++; }
    } else if (m.home === bId && m.away === aId) {
      games++; gfB += m.hg; gfA += m.ag; gdB += m.hg - m.ag; gdA += m.ag - m.hg;
      if (m.hg > m.ag) ptsB += 3; else if (m.ag > m.hg) ptsA += 3; else { ptsA++; ptsB++; }
    }
  }
  if (!games) return 0;
  return (ptsB - ptsA) || (gdB - gdA) || (gfB - gfA);
}

// Jadval: pts → gd → gf → w → H2H → telegramId; har bir klubga oxirgi 5 o'yin formasi (G/D/M)
function standings(participants, matches) {
  const played = (matches || []).filter(isConfirmed)
    .slice()
    .sort((a, b) => (a.round || 0) - (b.round || 0) || (a.matchNo || 0) - (b.matchNo || 0));
  const st = FX.computeStats(played);
  const formMap = new Map();
  const pushForm = (id, ch) => {
    const arr = formMap.get(id) || [];
    arr.push(ch);
    if (arr.length > 5) arr.shift();
    formMap.set(id, arr);
  };
  for (const m of played) {
    if (m.hg > m.ag) { pushForm(m.home, 'G'); pushForm(m.away, 'M'); }
    else if (m.hg < m.ag) { pushForm(m.home, 'M'); pushForm(m.away, 'G'); }
    else { pushForm(m.home, 'D'); pushForm(m.away, 'D'); }
  }
  const rows = participants.map((id) => {
    const s = st.get(id) || { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
    return { id, ...s, gd: s.gf - s.ga, form: formMap.get(id) || [] };
  });
  rows.sort((a, b) =>
    (b.pts - a.pts) ||
    (b.gd - a.gd) ||
    (b.gf - a.gf) ||
    (b.w - a.w) ||
    computeH2H(a.id, b.id, played) ||
    (a.id - b.id)
  );
  return rows;
}

const leagueDone = (ms) => ms.length > 0 && ms.every(isConfirmed);

function knockoutPairs(rows) {
  const k = rows.length >= 8 ? 8 : rows.length >= 4 ? 4 : 0;
  const top = rows.slice(0, k).map((r) => r.id);
  return { k, pairs: bracketPairs(k).map(([a, b]) => [top[a - 1], top[b - 1]]) };
}

function buildPlayinPairs(rows, directAdvance, playoffAdvance) {
  if (!playoffAdvance) return [];
  const slice = rows.slice(directAdvance, directAdvance + playoffAdvance).map((r) => r.id);
  const pairs = [];
  for (let i = 0; i < Math.floor(slice.length / 2); i++) {
    pairs.push([slice[i], slice[slice.length - 1 - i]]);
  }
  return pairs;
}

function buildKnockoutFromSeeds(directIds, playinWinnerIds = []) {
  const seeds = [...directIds, ...playinWinnerIds];
  const k = seeds.length;
  if (k < 2) return { k: 0, bracketSize: 0, byes: [], pairs: [], threeFinal: false };
  if (isThreeBracket(k)) {
    // 3 kishilik final davra yoki 6 -> 3, 12 -> 6 -> 3, 24 -> 12 -> 6 -> 3 (bye YO'Q!)
    if (k === 3) {
      return {
        k, bracketSize: 3, byes: [], threeFinal: true,
        pairs: [[seeds[0], seeds[1]], [seeds[1], seeds[2]], [seeds[0], seeds[2]]],
      };
    }
    const pairs = [];
    for (let i = 0; i < Math.floor(k / 2); i++) {
      pairs.push([seeds[i], seeds[k - 1 - i]]);
    }
    return { k, bracketSize: k, byes: [], threeFinal: true, pairs };
  }
  if (isPowerOfTwo(k)) {
    return { k, bracketSize: k, byes: [], threeFinal: false, pairs: bracketPairs(k).map(([a, b]) => [seeds[a - 1], seeds[b - 1]]) };
  }
  // 2^m yoki 3*2^m bo'lmagan sonlar (masalan 10, 14, 20): eng yuqori o'rinlarga avtomatik bye beriladi
  const bracketSize = nextPowerOfTwo(k);
  const byeCount = bracketSize - k;
  const byes = seeds.slice(0, byeCount);
  const play = seeds.slice(byeCount);
  const pairs = [];
  for (let i = 0; i < Math.floor(play.length / 2); i++) {
    pairs.push([play[i], play[play.length - 1 - i]]);
  }
  return { k, bracketSize, byes, threeFinal: false, pairs };
}

// 1-o'yinli g'olib
const winnerOf = (m) => (m.hg > m.ag ? m.home : m.ag > m.hg ? m.away : null);

// 2-o'yinli, 3-o'yinli (penalti bilan) yoki 1-o'yinli pley-off juftligi g'olibini hisoblash
function tieWinner(tieMatches) {
  const ms = (tieMatches || []).filter(isConfirmed).sort((a, b) => (a.leg || 1) - (b.leg || 1));
  if (!ms.length) return { winner: null, aggHome: null, aggAway: null, penH: null, penA: null, teamA: null, teamB: null, draw: false, needsLeg3: false };
  const leg3 = ms.find((m) => (m.leg || 1) === 3);
  if (leg3) {
    let winner = winnerOf(leg3);
    if (!winner && leg3.penH != null && leg3.penA != null && leg3.penH !== leg3.penA) {
      winner = leg3.penH > leg3.penA ? leg3.home : leg3.away;
    }
    return {
      winner,
      aggHome: leg3.hg,
      aggAway: leg3.ag,
      penH: leg3.penH ?? null,
      penA: leg3.penA ?? null,
      teamA: leg3.home,
      teamB: leg3.away,
      draw: !winner,
      leg3: true,
      needsLeg3: false,
    };
  }
  const leg1 = ms[0];
  const teamA = leg1.home, teamB = leg1.away;
  if (ms.length === 1) {
    let winner = winnerOf(leg1);
    if (!winner && leg1.penH != null && leg1.penA != null && leg1.penH !== leg1.penA) {
      winner = leg1.penH > leg1.penA ? leg1.home : leg1.away;
    }
    return {
      winner,
      aggHome: leg1.hg,
      aggAway: leg1.ag,
      penH: leg1.penH ?? null,
      penA: leg1.penA ?? null,
      teamA,
      teamB,
      draw: !winner,
      needsLeg3: false,
    };
  }
  let gA = 0, gB = 0;
  for (const m of ms) {
    if (m.home === teamA) { gA += m.hg; gB += m.ag; }
    else { gB += m.hg; gA += m.ag; }
  }
  return {
    winner: gA > gB ? teamA : gB > gA ? teamB : null,
    aggHome: gA,
    aggAway: gB,
    penH: null,
    penA: null,
    teamA,
    teamB,
    draw: gA === gB,
    needsLeg3: gA === gB,
  };
}

// Turning markaziy uchrashuvini tanlash (1-turda NULL qaytaradi!)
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

function centralReasonText(reason, directAdvance = 0, playoffAdvance = 0) {
  if (reason === 'directLine') return `To'g'ridan-to'g'ri pley-off chizig'i (top ${directAdvance}) uchun hal qiluvchi bahs!`;
  if (reason === 'playinLine') return `Play-in chizig'i (${directAdvance + 1}–${directAdvance + playoffAdvance}) uchun qizg'in to'qnashuv!`;
  return "Peshqadamlar va eng yaxshi formadagi klublar to'qnashuvi!";
}

const formEmoji = (arr) => (arr || []).map((c) => (c === 'G' ? '🟢' : c === 'D' ? '🟡' : '🔴')).join('');

function formatCentralMatchPost({ round, picked, homeRef, awayRef, deadline, directAdvance = 0, playoffAdvance = 0 }) {
  if (!picked) return '';
  const { homeRow: h, awayRow: a, homePos: hp, awayPos: ap, reason, match } = picked;
  const gdTxt = (r) => {
    const g = (r.gf || 0) - (r.ga || 0);
    return g > 0 ? `+${g}` : String(g);
  };
  const clubTitle = (ref) => escHtml(ref?.club || ref?.name || '—');
  const userTag = (ref) => (ref?.user ? ` (${escHtml(ref.user)})` : '');
  const line = '━━━━━━━━━━━━━━━━━━';
  const sideStats = (r, pos) => {
    const fm = formEmoji(r.form);
    return `#${pos} o'rin · <b>${r.pts || 0} ochko</b> · ${r.w || 0}G ${r.d || 0}D ${r.l || 0}M · ${r.gf || 0}:${r.ga || 0} (${gdTxt(r)})${fm ? ` · ${fm}` : ''}`;
  };
  const dlLine = deadline ? `⏳ <b>Dedlayn:</b> ${escHtml(fmtTashkent(deadline))} (Toshkent)` : '';
  const numLine = match?.matchNo ? ` · #${match.matchNo}` : '';
  const rIcon = reason === 'directLine' ? '⚡' : reason === 'playinLine' ? '🎯' : '👑';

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
    `${rIcon} <b>Sabab:</b> ${escHtml(centralReasonText(reason, directAdvance, playoffAdvance))}`,
    dlLine,
    ``,
    `#UCL #${round}tur #MarkaziyUchrashuv`,
  ].filter((x, i, arr) => x !== '' || (i > 0 && arr[i - 1] !== '')).join('\n');
}

function formatRoundSummaryPost({ round, closedMatches, standingRows, refFn, directAdvance = 0, playoffAdvance = 0 }) {
  const confirmed = closedMatches.filter(isConfirmed);
  const unplayed = closedMatches.length - confirmed.length;
  let bigWin = null;
  for (const m of confirmed) {
    const diff = Math.abs(m.hg - m.ag);
    if (!bigWin || diff > bigWin.diff || (diff === bigWin.diff && (m.hg + m.ag) > (bigWin.m.hg + bigWin.m.ag))) {
      bigWin = { m, diff };
    }
  }
  const topN = Math.min(standingRows.length, Math.max(4, Math.min(8, (directAdvance || 4) + 2)));
  const topLines = standingRows.slice(0, topN).map((r, i) => {
    const mark = i < directAdvance ? '🟢' : i < directAdvance + playoffAdvance ? '🟡' : '⚪️';
    const club = escHtml(refFn(r.id).club || '—');
    const gd = r.gd > 0 ? `+${r.gd}` : r.gd;
    return `${mark} ${i + 1}. <b>${club}</b> — ${r.pts} ochko (${gd})`;
  });
  const lines = [
    `📊 <b>${round}-TUR YAKUNLANDI</b>`,
    '━━━━━━━━━━━━━━━━━━',
    `✅ Tasdiqlangan: <b>${confirmed.length}/${closedMatches.length}</b>${unplayed ? ` · ⏳ O'ynalmagan: <b>${unplayed}</b>` : ''}`,
  ];
  if (bigWin && bigWin.diff > 0) {
    const m = bigWin.m;
    lines.push(`💥 <b>Eng yirik natija:</b> ${escHtml(refFn(m.home).club)} ${m.hg}:${m.ag} ${escHtml(refFn(m.away).club)}`);
  }
  if (topLines.length) {
    lines.push('', `🏆 <b>Joriy jadval (Top-${topN}):</b>`, ...topLines);
  }
  lines.push('', `#UCL #${round}tur #Natijalar`);
  return lines.join('\n');
}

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
  const { tgUser, ah, adminOnly, season, alert, bot, admins, checkGroup, clearGroupCache, groupId, decodeImage, archiveShot, sendToAdmins, sendResultShot, notifyAdmins, limits, miniAppUrl, Markup, typingMap, isTyping, touchPresence } = d;
  const localTyping = typingMap || new Map();
  const checkTyping = isTyping || ((key, uid) => Date.now() - (localTyping.get(key + '|' + uid) || 0) < 4000);
  const pingPresence = touchPresence || ((uid) => User.updateOne({ telegramId: uid, $or: [{ lastSeen: null }, { lastSeen: { $lt: new Date(Date.now() - 60000) } }] }, { $set: { lastSeen: new Date() } }).catch(() => {}));
  const noop = (_req, _res, next) => next();
  const chatLimit = limits?.chat || noop;
  const moneyLimit = limits?.money || noop;
  const auth = (req, res, next) => { const u = tgUser(req); if (!u) return res.status(401).json({ error: 'auth' }); req.u = u; next(); };
  const nameMap = async (ids) => {
    const uniq = [...new Set((ids || []).filter((x) => x != null))];
    if (!uniq.length) return new Map();
    const us = await User.find({ telegramId: { $in: uniq } }).lean();
    return new Map(us.map((x) => [x.telegramId, x.username ? '@' + x.username : x.firstName || String(x.telegramId)]));
  };
  const getState = async () => (await UclState.findOne({ season }).lean()) || {
    season, phase: 'setup', participants: [], gamesPerPlayer: 0, directAdvance: 0, playoffAdvance: 0,
    knockoutSize: 0, knockoutByes: [], knockoutLegs: 1, stage: null, startAt: null, deadlineTime: null, roundDays: 1, currentRound: 0,
    remindedRounds: [], closedRounds: [], centralByRound: {}, champion: null, trophyAwarded: false,
    allowedUsers: [], expelledUsers: [],
  };
  const groupCheck = async (uid, fresh = false) => {
    if (!checkGroup) return { ok: true, required: false, url: '' };
    return checkGroup(uid, fresh);
  };
  const clampTgText = (s, max = 4000) => {
    const t = String(s ?? '');
    return t.length > max ? t.slice(0, max - 12) + '\n…(qisqartirildi)' : t;
  };
  const withTimeout = (promise, ms = 12000) => {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), ms); }),
    ]).finally(() => clearTimeout(timer));
  };
  const sendGroupMsg = async (text, extra) => {
    if (!bot || !groupId || !text) return;
    try { await bot.telegram.sendMessage(groupId, clampTgText(text), extra); } catch (e) { console.error('UCL guruh xabari:', e.message); }
  };
  const dmUser = async (uid, text, open = 'ucl') => {
    if (!bot || !uid || !text) return;
    try {
      const extra = miniAppUrl && Markup?.inlineKeyboard && Markup?.button?.webApp
        ? Markup.inlineKeyboard([[Markup.button.webApp('⚽ Ochish', `${miniAppUrl}?open=${open}`)]])
        : undefined;
      await bot.telegram.sendMessage(uid, clampTgText(text), extra);
    } catch (_) { /* bot blocked */ }
  };
  const dmMany = (jobs) => Promise.allSettled(jobs.map(([uid, txt, open]) => dmUser(uid, txt, open || 'ucl')));
  const admAlert = (text) => {
    if (notifyAdmins) return Promise.resolve(notifyAdmins(text)).catch(() => {});
  };

  async function buildRefHelper(ids) {
    const uniq = [...new Set((ids || []).filter((x) => x != null))];
    if (!uniq.length) return { ref: () => ({ league: '', clubId: '', club: '—', name: '—', user: '', tg: '' }), label: () => '—', names: new Map() };
    const [uRegs, lRegs, us] = await Promise.all([
      UclRegistration.find({ season, telegramId: { $in: uniq } }).lean(),
      Registration.find({ season, telegramId: { $in: uniq } }).lean(),
      User.find({ telegramId: { $in: uniq } }).lean(),
    ]);
    const names = new Map(us.map((x) => [x.telegramId, x.username ? '@' + x.username : x.firstName || String(x.telegramId)]));
    const firstNames = new Map(us.map((x) => [x.telegramId, x.firstName || '']));
    const tgs = new Map(us.map((x) => [x.telegramId, x.username || '']));
    const reg = new Map(lRegs.map((r) => [r.telegramId, r]));
    uRegs.forEach((r) => reg.set(r.telegramId, r));
    const ref = (id) => {
      const r = reg.get(id);
      if (!r) return { id, league: '', leagueName: '', country: '', clubId: '', club: '—', name: '—', user: names.get(id) || '', firstName: firstNames.get(id) || '', tg: tgs.get(id) || '' };
      const club = EFL.clubName(r.league, r.club);
      const lgObj = EFL.byId[r.league];
      return {
        id,
        league: r.league,
        leagueName: lgObj?.name || r.league,
        country: r.country || lgObj?.country || '',
        clubId: r.club,
        club,
        name: club,
        user: names.get(id) || '',
        firstName: firstNames.get(id) || '',
        tg: tgs.get(id) || '',
      };
    };
    const label = (id) => { const x = ref(id); return x.club + (x.user ? ` (${x.user})` : ''); };
    return { ref, label, names };
  }

  async function dmRoundOpenings(round, roundMs, deadline, allParticipantIds = []) {
    if (!roundMs.length && !allParticipantIds.length) return;
    const ids = [...new Set(roundMs.flatMap((m) => [m.home, m.away]).concat(allParticipantIds))];
    const { ref } = await buildRefHelper(ids);
    const dlTxt = deadline ? `\n⏳ Dedlayn: ${fmtTashkent(deadline)} (Toshkent)` : '';
    const playedInRound = new Set();
    const jobs = [];
    for (const m of roundMs) {
      playedInRound.add(m.home);
      playedInRound.add(m.away);
      const h = ref(m.home), a = ref(m.away);
      const num = m.matchNo ? ` (#${m.matchNo})` : '';
      jobs.push([m.home, `⚽ Chempionlar ligasi: ${round}-tur ochildi!${num}\nRaqibingiz: ${a.club}${a.user ? ` (${a.user})` : ''}${dlTxt}`]);
      jobs.push([m.away, `⚽ Chempionlar ligasi: ${round}-tur ochildi!${num}\nRaqibingiz: ${h.club}${h.user ? ` (${h.user})` : ''}${dlTxt}`]);
    }
    for (const pid of allParticipantIds) {
      if (!playedInRound.has(pid)) {
        jobs.push([pid, `⚽ Chempionlar ligasi: ${round}-tur ochildi!\nBu turda siz dam olasiz (raqib yo'q).${dlTxt}`]);
      }
    }
    await dmMany(jobs);
  }

  async function postCentralMatchForRound(st, round, overrideMatchId = null) {
    if (!st || (round <= 1 && !overrideMatchId)) return { ok: false, error: 'round1' };
    const allMs = await UclMatch.find({ season, stage: 'league' }).sort({ round: 1, matchNo: 1 }).lean();
    const roundMs = allMs.filter((m) => m.round === round);
    if (!roundMs.length) return { ok: false, error: 'noMatches' };
    const rows = standings(st.participants, allMs);
    let picked = null;

    if (overrideMatchId) {
      const target = roundMs.find((m) => String(m._id) === String(overrideMatchId));
      if (!target) return { ok: false, error: 'gone' };
      const posOf = new Map(rows.map((r, i) => [r.id, i + 1]));
      const rowOf = new Map(rows.map((r) => [r.id, r]));
      picked = {
        match: target,
        homeRow: rowOf.get(target.home) || { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, form: [] },
        awayRow: rowOf.get(target.away) || { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, form: [] },
        homePos: posOf.get(target.home) || 1,
        awayPos: posOf.get(target.away) || 2,
        reason: 'topClash',
      };
    } else {
      picked = pickCentralMatch(roundMs, rows, st.directAdvance || st.knockoutSize || 0, st.playoffAdvance || 0, round);
    }
    if (!picked) return { ok: false, error: 'none' };

    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays, new Date(), allMs, st.deadlineTime);
    const rInfo = sched.rounds.find((x) => x.round === round);
    const deadline = picked.match.deadline || rInfo?.deadline || null;
    const { ref } = await buildRefHelper([picked.match.home, picked.match.away]);
    const homeRef = ref(picked.match.home);
    const awayRef = ref(picked.match.away);
    const direct = st.directAdvance || st.knockoutSize || 0;
    const playin = st.playoffAdvance || 0;

    // Belgilash
    if (picked.match._id) {
      await UclMatch.updateMany({ season, stage: 'league', round }, { $set: { isCentral: false } });
      await UclMatch.updateOne({ _id: picked.match._id }, { $set: { isCentral: true } });
      await UclState.updateOne({ season }, { $set: { [`centralByRound.${round}`]: String(picked.match._id), updatedAt: new Date() } });
    }

    const html = formatCentralMatchPost({ round, picked, homeRef, awayRef, deadline, directAdvance: direct, playoffAdvance: playin });
    const posterBuf = await renderCentralPoster({
      round, picked, homeRef, awayRef,
      deadlineText: deadline ? fmtTashkent(deadline) : '',
      reasonText: centralReasonText(picked.reason, direct, playin),
      matchNo: picked.match.matchNo,
    });
    if (posterBuf && bot && groupId && bot.telegram.sendPhoto) {
      try {
        await bot.telegram.sendPhoto(groupId, { source: posterBuf }, { caption: html, parse_mode: 'HTML' });
        return { ok: true, mode: 'photo', matchId: String(picked.match._id || '') };
      } catch (e) {
        console.error('UCL poster yuborish xatosi:', e.message);
      }
    }
    await sendGroupMsg(html, { parse_mode: 'HTML' });
    return { ok: true, mode: 'text', matchId: String(picked.match._id || '') };
  }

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

  // Chiqarib yuborilgan o'yinchilarning fromRound dan maxRound gacha (faqat ochilgan turlarda!) va faol pley-off bosqichidagi o'yinlariga raqibiga avtomatik 3:0 texnik g'alaba qo'yish
  async function applyExpelledTechWins(st, opts = {}) {
    const entries = Array.isArray(st?.expelledUsers) ? st.expelledUsers : [];
    if (!entries.length) return { updated: 0, affected: [] };
    const onlyUnconfirmed = opts.onlyUnconfirmed !== false;
    const targetUid = opts.onlyUserId != null ? Number(opts.onlyUserId) : null;
    const maxRound = opts.maxRound != null ? Number(opts.maxRound) : null;
    const expelledSet = new Set(entries.map((e) => Number(e.telegramId)));
    const now = new Date();
    let updated = 0;
    const affected = [];

    for (const ex of entries) {
      const uid = Number(ex.telegramId);
      if (!Number.isInteger(uid)) continue;
      if (targetUid != null && uid !== targetUid) continue;
      const fromR = Math.max(1, Number(opts.fromRoundOverride ?? ex.fromRound) || 1);
      const ms = await UclMatch.find({ season, $or: [{ home: uid }, { away: uid }] }).lean();
      for (const m of ms) {
        const oppId = m.home === uid ? m.away : m.home;
        if (expelledSet.has(Number(oppId))) continue; // ikkalasi ham chiqarib yuborilgan bo'lsa tegmaymiz
        const isLeague = m.stage === 'league';
        if (isLeague) {
          const r = Number(m.round) || 0;
          if (r < fromR) continue;
          // Hali ochilmagan keyingi turlarga (masalan 3-turda turib 4, 5, 6-turlarga) oldindan 3:0 qo'yilmaydi!
          if (maxRound != null && r > maxRound) continue;
        } else {
          // Pley-offda faqat hozirgi faol bosqichga qo'yiladi
          if (st.stage && m.stage !== st.stage) continue;
        }
        if (onlyUnconfirmed && isConfirmed(m)) continue;

        const hg = m.home === uid ? 0 : 3;
        const ag = m.home === uid ? 3 : 0;
        const kind = m.home === uid ? 'win-away' : 'win-home';
        if (m.status === 'confirmed' && m.hg === hg && m.ag === ag && m.auto?.reason === 'expelled') continue;

        await UclMatch.updateOne(
          { _id: m._id },
          {
            $set: {
              hg, ag, penH: null, penA: null,
              status: 'confirmed', needsAdmin: false, claim: null,
              confirmedBy: 'auto',
              auto: { kind, reason: 'expelled', at: now },
              updatedAt: now,
            },
          },
        );
        updated++;
        affected.push({ matchId: String(m._id), stage: m.stage, round: m.round || 0, oppId, expelledId: uid, hg, ag, matchNo: m.matchNo });
      }
    }
    return { updated, affected };
  }

  // ——— Har daqiqalik rejalashtiruvchi: 3 soatlik eslatma, tur xulosasi, yangi tur ochilishi va markaziy uchrashuv ———
  async function tick(now = new Date()) {
    const st = await UclState.findOne({ season }).lean();
    if (!st || st.phase !== 'league' || !st.startAt || !st.gamesPerPlayer) return;
    let allMs = await UclMatch.find({ season, stage: 'league' }).sort({ round: 1, matchNo: 1 }).lean();
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays || 1, now, allMs, st.deadlineTime);
    if ((st.expelledUsers || []).length) {
      const maxRound = sched.activeRound > 0 ? Math.min(st.gamesPerPlayer, sched.activeRound) : Math.max(1, st.currentRound || 1);
      try {
        const expTech = await applyExpelledTechWins(st, { onlyUnconfirmed: true, maxRound });
        if (expTech.affected.length) {
          const { ref } = await buildRefHelper(expTech.affected.flatMap((x) => [x.expelledId, x.oppId]));
          await dmMany(expTech.affected.map((x) => {
            const rTxt = x.stage === 'league' ? `${x.round}-tur` : (STAGE_LABELS[x.stage] || x.stage);
            return [x.oppId, `✅ Chempionlar ligasi (${rTxt}): raqibingiz ${ref(x.expelledId).club} turnirdan chiqarilgani sababli sizga avtomatik 3:0 texnik g'alaba berildi.`];
          }));
          allMs = await UclMatch.find({ season, stage: 'league' }).sort({ round: 1, matchNo: 1 }).lean();
        }
      } catch (e) { console.error('UCL expelled sweep:', e.message); }
    }
    const nowMs = new Date(now).getTime();

    // 1) Dedlaynga 3 soat qolganda eslatma
    for (const rInfo of sched.rounds) {
      if (rInfo.status !== 'open') continue;
      if ((st.remindedRounds || []).includes(rInfo.round)) continue;
      const leftMs = new Date(rInfo.deadline).getTime() - nowMs;
      if (leftMs > 0 && leftMs <= 3 * HOUR_MS) {
        const upd = await UclState.updateOne(
          { season, remindedRounds: { $ne: rInfo.round } },
          { $addToSet: { remindedRounds: rInfo.round } },
        );
        if (upd?.modifiedCount) {
          const left = allMs.filter((m) => m.round === rInfo.round && !isConfirmed(m));
          if (left.length) {
            const { ref } = await buildRefHelper(left.flatMap((m) => [m.home, m.away]));
            const lines = left.slice(0, 12).map((m) => `• ${escHtml(ref(m.home).club)} vs ${escHtml(ref(m.away).club)}${m.status === 'pending' ? ' (tasdiq kutilmoqda)' : ''}`);
            await sendGroupMsg(
              `⏰ <b>${rInfo.round}-tur dedlayniga 3 soatdan kam qoldi!</b>\n` +
              `⏳ Tugashi: ${fmtTashkent(rInfo.deadline)} (Toshkent)\n` +
              `O'ynalmagan/kutilayotgan o'yinlar (${left.length}):\n${lines.join('\n')}` +
              (left.length > 12 ? `\n... yana ${left.length - 12} ta o'yin` : ''),
              { parse_mode: 'HTML' },
            );
            left.forEach((m) => {
              if (m.status === 'pending') {
                const waitId = m.reportedBy === m.home ? m.away : m.home;
                dmUser(waitId, `⏰ Chempionlar ligasi ${rInfo.round}-tur: raqibingiz hisob kiritdi, tasdiqlang! Dedlayn: ${fmtTashkent(rInfo.deadline)}`);
              } else {
                dmUser(m.home, `⏰ Chempionlar ligasi ${rInfo.round}-tur o'yiningizni o'ynab hisob kiriting! Dedlayn: ${fmtTashkent(rInfo.deadline)}`);
                dmUser(m.away, `⏰ Chempionlar ligasi ${rInfo.round}-tur o'yiningizni o'ynab hisob kiriting! Dedlayn: ${fmtTashkent(rInfo.deadline)}`);
              }
            });
          }
        }
      }
    }

    // 2) Yangi tur ochilishi / oldingi tur yopilishi
    const nextCur = sched.activeRound;
    if (nextCur > 0 && nextCur !== st.currentRound) {
      const upd = await UclState.updateOne(
        { season, phase: 'league', currentRound: st.currentRound },
        { $set: { currentRound: nextCur, updatedAt: new Date() } },
      );
      if (upd?.modifiedCount) {
        // Yopilgan tur uchun xulosa posti + adminga ogohlantirish
        const prevRound = nextCur - 1;
        if (prevRound >= 1 && prevRound <= st.gamesPerPlayer && !(st.closedRounds || []).includes(prevRound)) {
          await UclState.updateOne({ season }, { $addToSet: { closedRounds: prevRound } });
          const closedMs = allMs.filter((m) => m.round === prevRound);
          const rows = standings(st.participants, allMs);
          const { ref } = await buildRefHelper([...st.participants, ...closedMs.flatMap((m) => [m.home, m.away])]);
          await sendGroupMsg(
            formatRoundSummaryPost({
              round: prevRound,
              closedMatches: closedMs,
              standingRows: rows,
              refFn: ref,
              directAdvance: st.directAdvance || st.knockoutSize || 0,
              playoffAdvance: st.playoffAdvance || 0,
            }),
            { parse_mode: 'HTML' },
          );
          const unplayed = closedMs.filter((m) => !isConfirmed(m));
          if (unplayed.length) {
            admAlert(`⚠️ UCL ${prevRound}-tur yopildi: ${unplayed.length} ta o'yin tasdiqlanmagan. Admin panel → Chempionlar ligasi bo'limidan tekshiring.`);
          }
        }

        if (nextCur <= st.gamesPerPlayer) {
          const rInfo = sched.rounds[nextCur - 1];
          const prevTxt = nextCur > 1 ? ` (${nextCur - 1}-tur yopildi 🔒)` : '';
          await sendGroupMsg(`⚽ Chempionlar ligasi: ${nextCur}-tur ochildi!${prevTxt}\n⏳ Dedlayn: ${fmtTashkent(rInfo.deadline)} (Toshkent)`);
          await dmRoundOpenings(nextCur, allMs.filter((m) => m.round === nextCur), rInfo.deadline, st.participants);
          if (nextCur >= 2) {
            try { await postCentralMatchForRound({ ...st, currentRound: nextCur }, nextCur); } catch (e) { console.error('UCL markaziy uchrashuv posti:', e.message); }
          }
        } else {
          await sendGroupMsg(`🔒 Chempionlar ligasi: barcha ${st.gamesPerPlayer} tur yakunlandi! Keyingi bosqich (play-in / pley-off) kutilmoqda.`);
          await dmMany((st.participants || []).map((pid) => [pid, `🔒 Chempionlar ligasi: barcha ${st.gamesPerPlayer} tur yakunlandi! Keyingi bosqich (play-in / pley-off) juftliklari kutilmoqda.`]));
        }
      }
    }
  }

  // ——— Admin: holat va barcha ma'lumotlar ———
  app.get('/api/admin/ucl', adminOnly, ah(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const st = await getState();
    const ms = await UclMatch.find({ season }).sort({ stage: 1, round: 1, slot: 1, leg: 1, matchNo: 1 }).lean();
    const allIds = [...new Set(ms.flatMap((m) => [m.home, m.away]).concat(st.participants))];
    const { label, ref } = await buildRefHelper(allIds);
    const cand = await candidates();
    const league = ms.filter((m) => m.stage === 'league');
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays, new Date(), league, st.deadlineTime);
    const roundMap = new Map(sched.rounds.map((r) => [r.round, r]));
    const stageMs = st.stage ? ms.filter((m) => m.stage === st.stage) : [];
    const stageDone = stageMs.length > 0 && stageMs.every(isConfirmed);

    const chatCounts = new Map();
    if (ms.length && typeof ChatMessage.aggregate === 'function') {
      const agg = await ChatMessage.aggregate([
        { $match: { kind: 'ucl', key: { $in: ms.map((m) => String(m._id)) } } },
        { $group: { _id: '$key', n: { $sum: 1 } } },
      ]);
      agg.forEach((x) => chatCounts.set(String(x._id), x.n));
    }

    const mappedMatches = ms.map((m) => ({
      id: String(m._id), stage: m.stage, round: m.round, slot: m.slot, leg: m.leg || 1, matchNo: m.matchNo,
      home: m.home, away: m.away, homeName: label(m.home), awayName: label(m.away),
      hg: m.hg, ag: m.ag,
      penH: m.penH ?? null, penA: m.penA ?? null,
      allowPen: allowsPenalties(m.stage, m.leg || 1, st.knockoutLegs),
      allowDraw: allowsDraw(m.stage, m.leg || 1, st.knockoutLegs),
      status: m.status || (m.hg != null && m.ag != null ? 'confirmed' : 'scheduled'),
      reportedBy: m.reportedBy || null,
      reportedByName: m.reportedBy ? label(m.reportedBy) : '',
      needsAdmin: !!m.needsAdmin,
      claim: m.claim || null,
      proofsCount: (m.proofs || []).length,
      proofs: (m.proofs || []).map((p) => ({
        by: p.by,
        byName: label(p.by),
        text: p.text || '',
        fileId: p.fileId || '',
        hg: p.hg ?? null,
        ag: p.ag ?? null,
        at: p.at || null,
      })),
      chatCount: chatCounts.get(String(m._id)) || 0,
      confirmedBy: m.confirmedBy || null,
      isCentral: !!m.isCentral,
      opensAt: m.opensAt || roundMap.get(m.round)?.opensAt || null,
      deadline: m.deadline || roundMap.get(m.round)?.deadline || null,
      roundStatus: m.stage === 'league' ? (roundMap.get(m.round)?.status || 'open') : 'open',
      updatedAt: m.updatedAt || null,
    }));

    const confirmedMatches = mappedMatches
      .filter((m) => m.status === 'confirmed')
      .slice()
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

    const final3Ms = ms.filter((m) => m.stage === 'final3');
    const final3Ids = [...new Set(final3Ms.flatMap((m) => [m.home, m.away]))];
    const finalStandings = final3Ids.length ? standings(final3Ids, final3Ms).map((r) => ({ ...r, name: label(r.id), ref: ref(r.id) })) : [];

    const allowedIds = [...new Set((st.allowedUsers || []).map(Number).filter(Number.isInteger))];
    const allowedNames = await nameMap(allowedIds);
    const expelledRaw = Array.isArray(st.expelledUsers) ? st.expelledUsers : [];
    const expelledIds = new Set(expelledRaw.map((x) => Number(x.telegramId)));
    const expelledUsers = expelledRaw.map((x) => ({
      id: Number(x.telegramId),
      name: label(Number(x.telegramId)),
      fromRound: Number(x.fromRound) || 1,
      reason: x.reason || '',
      at: x.at || null,
    }));
    res.json({
      season, phase: st.phase, stage: st.stage,
      champion: st.champion ? { id: st.champion, name: label(st.champion) } : null,
      trophyAwarded: !!st.trophyAwarded,
      gamesPerPlayer: st.gamesPerPlayer || 0,
      directAdvance: st.directAdvance || 0,
      playoffAdvance: st.playoffAdvance || 0,
      knockoutSize: st.knockoutSize || 0,
      knockoutLegs: st.knockoutLegs || 1,
      startAt: st.startAt ? new Date(st.startAt).toISOString() : null,
      deadlineTime: st.deadlineTime || null,
      roundDays: st.roundDays || 1,
      activeRound: sched.activeRound,
      roundSchedules: sched.rounds,
      centralByRound: st.centralByRound || {},
      allowedUsers: allowedIds.map((id) => ({ id, name: allowedNames.get(id) || String(id) })),
      expelledUsers,
      participants: st.participants.map((id) => ({ id, name: label(id), ref: ref(id), expelled: expelledIds.has(Number(id)) })),
      candidates: cand,
      standings: standings(st.participants, league).map((r) => ({ ...r, name: label(r.id) })),
      finalStandings,
      matches: mappedMatches,
      pendingMatches: mappedMatches.filter((m) => m.status === 'pending' || m.status === 'disputed' || m.needsAdmin),
      confirmedMatches,
      leagueDone: leagueDone(league),
      stageDone,
    });
  }));

  // ——— Admin: UCL o'yin chatini ko'rish (rasmlar bilan) ———
  app.get('/api/admin/ucl/matches/:id/chat', adminOnly, ah(async (req, res) => {
    const id = String(req.params.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const m = await UclMatch.findOne({ _id: id, season }).lean();
    if (!m) return res.status(404).json({ error: 'gone' });
    const list = await ChatMessage.find({ kind: 'ucl', key: id }).sort({ at: 1 }).limit(150).lean();
    const { ref } = await buildRefHelper([m.home, m.away, ...list.map((x) => x.from)]);
    res.json({
      ok: true,
      messages: list.map((x) => ({
        id: String(x._id),
        from: x.from,
        byName: ref(x.from).club + (ref(x.from).user ? ` (${ref(x.from).user})` : ''),
        mine: x.from === m.home,
        type: x.type || 'text',
        text: x.text || '',
        fileId: x.fileId || '',
        at: x.at,
      })),
    });
  }));

  // ——— Admin: guruhda bo'lmasa ham UCL ga kirishga ruxsat berish (oq ro'yxat) ———
  app.post('/api/admin/ucl/allow', adminOnly, ah(async (req, res) => {
    const target = String(req.body?.target || '').trim();
    if (!target) return res.status(400).json({ error: 'badInput', message: '@username yoki Telegram ID kiriting' });
    let userId = null;
    let display = '';
    if (/^\d+$/.test(target)) {
      userId = Number(target);
      const usr = await User.findOne({ telegramId: userId }).lean();
      display = usr ? (usr.username ? '@' + usr.username : usr.firstName || String(userId)) : String(userId);
    } else {
      const uname = target.replace(/^@/, '');
      const usr = await User.findOne({ username: new RegExp(`^${uname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
      if (!usr) return res.status(404).json({ error: 'userNotFound', message: "Username topilmadi — foydalanuvchi botga /start bosishi kerak yoki Telegram ID kiriting" });
      userId = usr.telegramId;
      display = usr.username ? '@' + usr.username : usr.firstName || String(userId);
    }
    if (!Number.isInteger(userId) || userId <= 0) return res.status(400).json({ error: 'badInput', message: "Telegram ID noto'g'ri" });
    await UclState.updateOne(
      { season },
      { $addToSet: { allowedUsers: userId }, $set: { updatedAt: new Date() } },
      { upsert: true },
    );
    if (clearGroupCache) clearGroupCache(userId);
    await audit((tgUser(req)?.id ?? 0), 'ucl.allow.add', season, { userId, target });
    dmUser(userId, "🎟 Admin sizga Chempionlar ligasiga kirish ruxsatini berdi! Guruhda bo'lmasangiz ham mini ilovaga kirib ro'yxatdan o'tishingiz va o'ynashingiz mumkin.");
    res.json({ ok: true, id: userId, name: display });
  }));

  app.post('/api/admin/ucl/allow/remove', adminOnly, ah(async (req, res) => {
    const userId = Number(req.body?.id);
    if (!Number.isInteger(userId) || userId <= 0) return res.status(400).json({ error: 'badInput' });
    await UclState.updateOne(
      { season },
      { $pull: { allowedUsers: userId }, $set: { updatedAt: new Date() } },
    );
    if (clearGroupCache) clearGroupCache(userId);
    await audit((tgUser(req)?.id ?? 0), 'ucl.allow.remove', season, { userId });
    res.json({ ok: true });
  }));

  // ——— Admin: ishtirokchilarni saqlash ———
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

  // ——— Admin: lig bosqichini boshlash ———
  app.post('/api/admin/ucl/start', adminOnly, ah(async (req, res) => {
    const st = await getState();
    if (st.phase !== 'setup') return res.status(409).json({ error: 'locked' });
    let ids = st.participants;
    if (Array.isArray(req.body?.ids) && req.body.ids.length >= PARTICIPANTS_MIN) {
      ids = [...new Set(req.body.ids.map(Number))].filter(Number.isInteger);
    }
    if (ids.length < PARTICIPANTS_MIN) return res.status(400).json({ error: 'count', message: `Kamida ${PARTICIPANTS_MIN} ta ishtirokchi kerak` });

    const gamesPerPlayer = Math.floor(Number(req.body?.gamesPerPlayer ?? (ids.length % 2 === 0 ? ids.length - 1 : ids.length)));
    const defaultDirect = ids.length >= 8 ? 8 : ids.length >= 4 ? 4 : 2;
    const directAdvance = Math.floor(Number(req.body?.directAdvance ?? defaultDirect));
    const playoffAdvance = Math.floor(Number(req.body?.playoffAdvance ?? 0));
    const knockoutLegs = Number(req.body?.knockoutLegs) === 2 ? 2 : 1;
    const roundDays = Math.max(1, Math.floor(Number(req.body?.roundDays ?? 1)));
    const hasDeadlineTime = req.body?.deadlineTime != null && String(req.body.deadlineTime).trim() !== '';
    const dlParsed = hasDeadlineTime ? parseDeadlineTime(req.body.deadlineTime) : (!req.body?.startAt ? parseDeadlineTime('22:00') : null);
    if (hasDeadlineTime && !dlParsed) {
      return res.status(400).json({ error: 'badTime', message: "Dedlayn soati noto'g'ri (masalan: 22:00)" });
    }
    const deadlineTime = dlParsed ? dlParsed.text : null;
    const startAt = req.body?.startAt && !hasDeadlineTime ? parseTashkentDate(req.body.startAt) : new Date();

    const check = validateFormat({ count: ids.length, gamesPerPlayer, directAdvance, playoffAdvance });
    if (!check.ok) return res.status(400).json({ error: check.error, message: check.message });
    if (!startAt) return res.status(400).json({ error: 'badStart', message: "Boshlanish sanasi noto'g'ri" });
    if (!Number.isFinite(roundDays) || roundDays <= 0 || roundDays > 60) {
      return res.status(400).json({ error: 'badDays', message: "Tur dedlayni 1 dan 60 kungacha bo'lishi kerak" });
    }

    const fx = generateLeagueFixtures(ids, gamesPerPlayer);
    const sched = buildRoundSchedules(gamesPerPlayer, startAt, roundDays, startAt, null, deadlineTime);
    const rMap = new Map(sched.rounds.map((r) => [r.round, r]));
    await UclMatch.insertMany(fx.map((m) => ({
      season, stage: 'league', round: m.round, home: m.home, away: m.away, matchNo: m.matchNo,
      status: 'scheduled',
      opensAt: rMap.get(m.round) ? new Date(rMap.get(m.round).opensAt) : null,
      deadline: rMap.get(m.round) ? new Date(rMap.get(m.round).deadline) : null,
    })));
    await UclState.updateOne({ season }, {
      $set: {
        phase: 'league', participants: ids, gamesPerPlayer, directAdvance, playoffAdvance,
        knockoutSize: check.knockoutSize, knockoutByes: [], knockoutLegs, stage: null, startAt, deadlineTime, roundDays,
        currentRound: sched.activeRound, remindedRounds: [], closedRounds: [], centralByRound: {},
        champion: null, trophyAwarded: false, updatedAt: new Date(),
      },
    }, { upsert: true });
    await audit((tgUser(req)?.id ?? 0), 'ucl.start', season, {
      participants: ids.length, matches: fx.length, gamesPerPlayer, directAdvance, playoffAdvance, knockoutLegs, roundDays, startAt, deadlineTime,
    });
    const first = sched.rounds[0];
    const dlTxt = deadlineTime ? ` (soat ${deadlineTime})` : '';
    await sendGroupMsg(
      `🏆 <b>Chempionlar ligasi boshlandi!</b>\n` +
      `👥 Ishtirokchilar: <b>${ids.length}</b>\n` +
      `🎮 Turlar: <b>${gamesPerPlayer}</b> (har bir tur: <b>${roundDays} kun</b>${dlTxt})\n` +
      `✅ To'g'ridan-to'g'ri: <b>top ${directAdvance}</b>${playoffAdvance ? ` · ⚔️ Play-in: <b>${directAdvance + 1}–${directAdvance + playoffAdvance}</b>` : ''}\n` +
      `🏁 Pley-off: <b>${knockoutLegs === 2 ? "2 o'yinli (uy/mehmon)" : "1 o'yinli"}</b>\n` +
      `📅 1-tur: ${fmtTashkent(first.opensAt)} → ${fmtTashkent(first.deadline)} (Toshkent)`,
      { parse_mode: 'HTML' },
    );
    // Har bir ishtirokchiga shaxsiy DM: qura natijasi va 1-tur raqibi
    const r1Ms = fx.filter((m) => m.round === 1);
    const { ref: startRef } = await buildRefHelper(ids);
    const playedR1 = new Set();
    const startJobs = [];
    for (const m of r1Ms) {
      playedR1.add(m.home);
      playedR1.add(m.away);
      const h = startRef(m.home), a = startRef(m.away);
      startJobs.push([m.home, `🏆 Chempionlar ligasi boshlandi! (Qura o'tkazildi)\n🎮 Turlar: ${gamesPerPlayer} · Har tur: ${roundDays} kun${dlTxt}\n⚔️ 1-tur raqibingiz: ${a.club}${a.user ? ` (${a.user})` : ''}\n📅 1-tur: ${fmtTashkent(first.opensAt)} → ${fmtTashkent(first.deadline)} (Toshkent)`]);
      startJobs.push([m.away, `🏆 Chempionlar ligasi boshlandi! (Qura o'tkazildi)\n🎮 Turlar: ${gamesPerPlayer} · Har tur: ${roundDays} kun${dlTxt}\n⚔️ 1-tur raqibingiz: ${h.club}${h.user ? ` (${h.user})` : ''}\n📅 1-tur: ${fmtTashkent(first.opensAt)} → ${fmtTashkent(first.deadline)} (Toshkent)`]);
    }
    for (const pid of ids) {
      if (!playedR1.has(pid)) {
        startJobs.push([pid, `🏆 Chempionlar ligasi boshlandi! (Qura o'tkazildi)\n🎮 Turlar: ${gamesPerPlayer} · Har tur: ${roundDays} kun${dlTxt}\nℹ️ 1-turda siz dam olasiz (raqib yo'q).\n📅 1-tur: ${fmtTashkent(first.opensAt)} → ${fmtTashkent(first.deadline)} (Toshkent)`]);
      }
    }
    await dmMany(startJobs);
    res.json({ ok: true, matches: fx.length, rounds: gamesPerPlayer, knockoutSize: check.knockoutSize, knockoutLegs, deadlineTime, firstDeadline: first.deadline });
  }));

  // 2 o'yinli pley-offda umumiy hisob teng bo'lsa avtomatik 3-o'yin (extra + penalti) yaratish
  async function maybeCreateLeg3(match, st) {
    if (!match || !st || (st.knockoutLegs || 1) !== 2) return { created: false };
    if (!match.stage || match.stage === 'league' || match.stage === 'final3') return { created: false };
    if ((match.leg || 1) > 2) return { created: false };
    const slotMs = await UclMatch.find({ season, stage: match.stage, slot: match.slot }).sort({ leg: 1 }).lean();
    const leg1 = slotMs.find((x) => (x.leg || 1) === 1);
    const leg2 = slotMs.find((x) => (x.leg || 1) === 2);
    const leg3 = slotMs.find((x) => (x.leg || 1) === 3);
    if (!leg1 || !leg2 || !isConfirmed(leg1) || !isConfirmed(leg2)) return { created: false };
    const resTie = tieWinner([leg1, leg2]);
    if (leg3) {
      // Agar admin 2-o'yin hisobini o'zgartirsa va endi teng bo'lmasa, o'ynalmagan 3-o'yinni tozalaymiz
      if (!resTie.draw && (leg3.status === 'scheduled' || !leg3.status) && leg3.hg == null) {
        await UclMatch.deleteOne({ _id: leg3._id });
      }
      return { created: false, exists: true };
    }
    if (!resTie.draw) return { created: false };
    const doc = {
      season, stage: match.stage, round: 0, slot: match.slot, leg: 3,
      home: leg1.home, away: leg1.away, status: 'scheduled',
    };
    const created = await UclMatch.create(doc);
    const { ref } = await buildRefHelper([leg1.home, leg1.away]);
    const h = ref(leg1.home), a = ref(leg1.away);
    const stTitle = STAGE_LABELS[match.stage] || match.stage.toUpperCase();
    await sendGroupMsg(
      `🔥 <b>${escHtml(stTitle)}: 2 o'yin umumiy hisobi teng (${resTie.aggHome}:${resTie.aggAway})!</b>\n` +
      `⚔️ <b>${escHtml(h.club)}</b> vs <b>${escHtml(a.club)}</b> — <b>hal qiluvchi 3-o'yin</b> tayinlandi!\n` +
      `⏱ 8 minut · Extra bo'lim va penalti bor!`,
      { parse_mode: 'HTML' },
    );
    await dmMany([
      [leg1.home, `🔥 ${stTitle}: 2 o'yin umumiy natijasi teng (${resTie.aggHome}:${resTie.aggAway})!\nHal qiluvchi 3-o'yin tayinlandi: ${a.club}${a.user ? ` (${a.user})` : ''}\n⏱ 8 minut · Extra bo'lim va penalti bor!`],
      [leg1.away, `🔥 ${stTitle}: 2 o'yin umumiy natijasi teng (${resTie.aggHome}:${resTie.aggAway})!\nHal qiluvchi 3-o'yin tayinlandi: ${h.club}${h.user ? ` (${h.user})` : ''}\n⏱ 8 minut · Extra bo'lim va penalti bor!`],
    ]);
    return { created: true, match: created };
  }

  // ——— Admin: natija kiritish, tuzatish yoki 3:0 texnik g'alaba ———
  app.post('/api/admin/ucl/result', adminOnly, ah(async (req, res) => {
    const st = await getState();
    const id = String(req.body?.id || '');
    const tech = req.body?.tech; // 'home' | 'away' | undefined
    let hg = req.body?.hg, ag = req.body?.ag;
    let penH = req.body?.penH == null || req.body?.penH === '' ? null : Number(req.body.penH);
    let penA = req.body?.penA == null || req.body?.penA === '' ? null : Number(req.body.penA);
    let confirmedBy = 'admin', auto = null;
    if (tech === 'home') { hg = 3; ag = 0; penH = null; penA = null; confirmedBy = 'auto'; auto = { kind: 'win-home', at: new Date() }; }
    else if (tech === 'away') { hg = 0; ag = 3; penH = null; penA = null; confirmedBy = 'auto'; auto = { kind: 'win-away', at: new Date() }; }

    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    if (!(Number.isInteger(hg) && Number.isInteger(ag) && hg >= 0 && ag >= 0 && hg <= 99 && ag <= 99)) return res.status(400).json({ error: 'badScore' });
    const m = await UclMatch.findOne({ _id: id, season }).lean();
    if (!m) return res.status(404).json({ error: 'gone' });
    if (m.stage === 'league' && st.phase !== 'league') return res.status(409).json({ error: 'locked' });
    if (m.stage !== 'league' && st.stage !== m.stage) return res.status(409).json({ error: 'locked' });
    const canPen = allowsPenalties(m.stage, m.leg || 1, st.knockoutLegs);
    if (canPen && hg === ag) {
      if (!Number.isInteger(penH) || !Number.isInteger(penA) || penH < 0 || penA < 0 || penH > 99 || penA > 99 || penH === penA) {
        return res.status(400).json({ error: 'needPen', message: "Hisob teng! 3-o'yinda (yoki pley-offda) penalti hisobini teng bo'lmagan holda kiriting." });
      }
    } else {
      penH = null;
      penA = null;
    }
    await UclMatch.updateOne(
      { _id: m._id },
      { $set: { hg, ag, penH, penA, status: 'confirmed', needsAdmin: false, claim: null, confirmedBy, auto, updatedAt: new Date() } },
    );
    await audit((tgUser(req)?.id ?? 0), 'ucl.result', id, { hg, ag, penH, penA, stage: m.stage, leg: m.leg || 1, tech: tech || null });
    const { ref } = await buildRefHelper([m.home, m.away]);
    const hClub = ref(m.home).club, aClub = ref(m.away).club;
    const tag = tech ? ' (texnik natija)' : '';
    const penTxt = penH != null && penA != null ? ` (pen. ${penH}:${penA})` : '';
    dmUser(m.home, `✅ UCL natija tasdiqlandi${tag}: ${hClub} ${hg}:${ag}${penTxt} ${aClub}`);
    dmUser(m.away, `✅ UCL natija tasdiqlandi${tag}: ${hClub} ${hg}:${ag}${penTxt} ${aClub}`);
    const leg3Info = await maybeCreateLeg3(m, st);
    res.json({ ok: true, leg3Created: !!leg3Info.created });
  }));

  // ——— Admin: tasdiqlangan/kiritilgan natijani olib tashlash (o'ynalmagan holatga qaytarish — ochko/gol yo'q) ———
  app.post('/api/admin/ucl/match/reset', adminOnly, ah(async (req, res) => {
    const id = String(req.body?.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const m = await UclMatch.findOne({ _id: id, season }).lean();
    if (!m) return res.status(404).json({ error: 'gone' });
    await UclMatch.updateOne(
      { _id: m._id },
      {
        $set: {
          hg: null, ag: null, penH: null, penA: null,
          status: 'scheduled', reportedBy: null, needsAdmin: false,
          claim: null, proofs: [], confirmedBy: null, auto: null,
          updatedAt: new Date(),
        },
      },
    );
    await ProofImage.deleteMany({ matchId: String(m._id) }).catch(() => {});
    // 2 o'yinli pley-offda 1- yoki 2-o'yin tozalansa, hali o'ynalmagan 3-o'yinni ham olib tashlaymiz
    if (m.stage !== 'league' && m.stage !== 'final3' && (m.leg || 1) <= 2) {
      await UclMatch.deleteOne({ season, stage: m.stage, slot: m.slot, leg: 3, status: 'scheduled', hg: null }).catch(() => {});
    }
    await audit((tgUser(req)?.id ?? 0), 'ucl.reset-match', id, { matchNo: m.matchNo, stage: m.stage, round: m.round || 0, prevHg: m.hg, prevAg: m.ag });
    const { ref } = await buildRefHelper([m.home, m.away]);
    const hClub = ref(m.home).club, aClub = ref(m.away).club;
    const msg = `🔄 UCL: ${m.matchNo ? `#${m.matchNo} ` : ''}${hClub} — ${aClub} natijasi admin tomonidan olib tashlandi. O'yin o'ynalmagan holatga qaytarildi (ochko/gol yo'q).`;
    dmUser(m.home, msg);
    dmUser(m.away, msg);
    res.json({ ok: true, id: String(m._id) });
  }));

  // ——— Admin: tur dedlaynini uzaytirish (+6h, +24h, ...) ———
  app.post('/api/admin/ucl/round/extend', adminOnly, ah(async (req, res) => {
    const st = await getState();
    const round = Number(req.body?.round);
    const hours = Number(req.body?.hours);
    if (!Number.isInteger(round) || round < 1 || round > (st.gamesPerPlayer || 0)) return res.status(400).json({ error: 'badRound' });
    if (!Number.isFinite(hours) || hours < -72 || hours > 336 || hours === 0) return res.status(400).json({ error: 'badHours' });
    const ms = await UclMatch.find({ season, stage: 'league', round }).lean();
    if (!ms.length) return res.status(404).json({ error: 'gone' });
    const delta = hours * HOUR_MS;
    const ops = ms.map((m) => {
      const base = m.deadline ? new Date(m.deadline).getTime() : Date.now();
      return { updateOne: { filter: { _id: m._id }, update: { $set: { deadline: new Date(base + delta), updatedAt: new Date() } } } };
    });
    await UclMatch.bulkWrite(ops);
    const newDl = new Date((ms[0].deadline ? new Date(ms[0].deadline).getTime() : Date.now()) + delta);
    await UclState.updateOne({ season }, { $pull: { remindedRounds: round, closedRounds: round }, $set: { updatedAt: new Date() } });
    await audit((tgUser(req)?.id ?? 0), 'ucl.extend', season, { round, hours, newDl });
    await sendGroupMsg(`⏳ Chempionlar ligasi: ${round}-tur dedlayni ${hours > 0 ? `+${hours}` : hours} soatga o'zgartirildi.\nYangi dedlayn: ${fmtTashkent(newDl)} (Toshkent)`);
    const extIds = [...new Set(ms.flatMap((m) => [m.home, m.away]))];
    await dmMany(extIds.map((uid) => [uid, `⏳ Chempionlar ligasi: ${round}-tur dedlayni ${hours > 0 ? `+${hours}` : hours} soatga o'zgartirildi.\nYangi dedlayn: ${fmtTashkent(newDl)} (Toshkent)`]));
    res.json({ ok: true, deadline: newDl.toISOString() });
  }));

  // ——— Admin: o'yinchini chetlatish va o'rniga boshqa odam qo'shish (setup hamda faol bosqichlarda ishlaydi) ———
  app.post('/api/admin/ucl/substitute', adminOnly, ah(async (req, res) => {
    const oldId = Number(req.body?.oldId);
    const target = String(req.body?.target || '').trim();
    const allowNoGroup = req.body?.allowNoGroup !== false;   // standart: oq ro'yxatga qo'shish
    const revokeOldAllow = req.body?.revokeOldAllow !== false; // standart: eski odamni oq ro'yxatdan o'chirish
    const announceGroup = req.body?.announceGroup !== false;   // standart: guruhga e'lon qilish
    const reason = String(req.body?.reason || '').trim().slice(0, 200);

    if (!Number.isInteger(oldId) || !target) return res.status(400).json({ error: 'badInput', message: "Chetlatiladigan user va yangi o'yinchi @username/ID sini kiriting" });
    let newUser = null;
    if (/^\d+$/.test(target)) newUser = await User.findOne({ telegramId: Number(target) }).lean();
    else newUser = await User.findOne({ username: new RegExp(`^${target.replace(/^@/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
    if (!newUser) return res.status(404).json({ error: 'userNotFound', message: "Foydalanuvchi botga hali /start bosmagan (yoki username noto'g'ri)" });
    const newId = newUser.telegramId;
    if (newId === oldId) return res.status(400).json({ error: 'sameUser', message: "Bir xil odamni o'ziga almashtirib bo'lmaydi" });

    const st = await getState();
    const inParticipants = (st.participants || []).includes(oldId);
    const oldReg = await UclRegistration.findOne({ season, telegramId: oldId }).lean();
    if (!inParticipants && !oldReg) return res.status(404).json({ error: 'notInUcl', message: "Bu foydalanuvchi UCL da topilmadi" });
    if (st.phase !== 'setup' && (st.participants || []).includes(newId)) {
      return res.status(409).json({ error: 'alreadyInUcl', message: "Bu o'yinchi allaqachon turnirda bor" });
    }
    if (st.phase === 'setup' && (await UclRegistration.exists({ season, telegramId: newId }))) {
      return res.status(409).json({ error: 'alreadyInUcl', message: "Yangi o'yinchi allaqachon boshqa klub bilan ro'yxatdan o'tgan" });
    }

    const { ref } = await buildRefHelper([oldId, newId]);
    const oldInfo = ref(oldId);
    const clubName = oldReg ? EFL.clubName(oldReg.league, oldReg.club) : (oldInfo.club || '—');
    const newDisplay = newUser.username ? '@' + newUser.username : newUser.firstName || String(newId);
    const oldDisplay = oldInfo.user || String(oldId);

    // 1) Klubni yangi odamga o'tkazish
    if (oldReg) {
      await UclRegistration.deleteOne({ season, telegramId: newId });
      await UclRegistration.updateOne({ _id: oldReg._id }, { $set: { telegramId: newId } });
    }

    // 2) Ishtirokchilar ro'yxati va oq ro'yxatni yangilash (MongoDB bir fieldga $addToSet/$pull conflict bermasligi uchun alohida)
    const stateUpdate = { updatedAt: new Date() };
    if (inParticipants) {
      stateUpdate.participants = st.participants.map((id) => (id === oldId ? newId : id));
    }
    await UclState.updateOne({ season }, { $set: stateUpdate }, { upsert: true });
    if (allowNoGroup) {
      await UclState.updateOne({ season }, { $addToSet: { allowedUsers: newId } });
    }
    if (revokeOldAllow) {
      await UclState.updateOne({ season }, { $pull: { allowedUsers: oldId } });
    }
    if ((st.expelledUsers || []).some((x) => Number(x.telegramId) === oldId)) {
      await UclState.updateOne({ season }, { $pull: { expelledUsers: { telegramId: oldId } } });
    }

    // 3) Faol bosqichdagi avvalgi 'expelled' 3:0 texnik mag'lubiyatlarni bekor qilish va barcha o'yinlarni yangi egasiga o'tkazish
    let revertedMatches = [];
    if (st.phase !== 'setup') {
      revertedMatches = await UclMatch.find({
        season,
        'auto.reason': 'expelled',
        $or: [{ home: oldId }, { away: oldId }],
      }).lean();
      if (revertedMatches.length) {
        await UclMatch.updateMany(
          { _id: { $in: revertedMatches.map((m) => m._id) } },
          {
            $set: {
              hg: null, ag: null, penH: null, penA: null,
              status: 'scheduled', reportedBy: null, needsAdmin: false,
              claim: null, confirmedBy: null, auto: null,
              updatedAt: new Date(),
            },
          },
        );
        // 2 o'yinli pley-offda bekor qilingan 'expelled' 3:0 tufayli yaratilgan o'ynalmagan 3-o'yinni tozalash
        for (const m of revertedMatches) {
          if (m.stage !== 'league' && m.stage !== 'final3' && (m.leg || 1) <= 2) {
            await UclMatch.deleteOne({ season, stage: m.stage, slot: m.slot, leg: 3, status: 'scheduled', hg: null }).catch(() => {});
          }
        }
      }
      const oldMatches = await UclMatch.find({ season, $or: [{ home: oldId }, { away: oldId }] }, { _id: 1 }).lean();
      const transferredIds = oldMatches.map((m) => String(m._id));
      await Promise.all([
        UclMatch.updateMany({ season, home: oldId }, { $set: { home: newId } }),
        UclMatch.updateMany({ season, away: oldId }, { $set: { away: newId } }),
        UclMatch.updateMany({ season, reportedBy: oldId }, { $set: { reportedBy: newId } }),
        UclMatch.updateMany({ season, 'claim.by': oldId }, { $set: { 'claim.by': newId } }),
      ]);
      // Ko'chirilgan o'yinlarning skrinshot/chat rasmlarida ko'rish huquqini yangi o'yinchiga o'tkazish
      if (transferredIds.length) {
        await ProofImage.updateMany(
          { matchId: { $in: transferredIds }, owner: oldId },
          { $addToSet: { owner: newId } },
        ).catch((e) => console.error('UCL substitute ProofImage addToSet:', e.message));
        await ProofImage.updateMany(
          { matchId: { $in: transferredIds }, owner: oldId },
          { $pull: { owner: oldId } },
        ).catch((e) => console.error('UCL substitute ProofImage pull:', e.message));
      }
    }
    const revertedCount = revertedMatches.length;

    if (clearGroupCache) {
      clearGroupCache(oldId);
      clearGroupCache(newId);
    }

    await audit((tgUser(req)?.id ?? 0), 'ucl.substitute', season, { oldId, newId, club: clubName, allowNoGroup, revokeOldAllow, revertedCount, reason });

    // 4) Shaxsiy (DM) va guruh xabarlari
    const reasonLine = reason ? `\nSabab: ${reason}` : '';
    dmUser(oldId, `⛔ Siz Chempionlar ligasidan chetlatildingiz (${clubName}).${reasonLine}`);
    const newRevLine = revertedCount > 0 ? `\n↩️ ${revertedCount} ta 3:0 texnik mag'lubiyat bekor qilindi — bu o'yinlarni o'ynashingiz mumkin.` : '';
    dmUser(newId, `🏆 Chempionlar ligasida sizga ${clubName} klubi biriktirildi! Mini ilovada o'yinlaringizni ko'rishingiz va davom ettirishingiz mumkin.${newRevLine}`);
    if (revertedMatches.length) {
      const oppJobs = [];
      for (const m of revertedMatches) {
        const oppId = m.home === oldId ? m.away : m.home;
        if (!Number.isInteger(oppId) || oppId === newId) continue;
        const rTxt = m.stage === 'league' ? `${m.round}-tur` : (STAGE_LABELS[m.stage] || m.stage);
        oppJobs.push([oppId, `🔄 Chempionlar ligasi (${rTxt}): ${clubName} klubiga yangi o'yinchi qo'shildi (${newDisplay}). Avvalgi 3:0 texnik g'alaba bekor qilindi — o'yinni o'ynashingiz mumkin.`]);
      }
      if (oppJobs.length) await dmMany(oppJobs);
    }
    if (announceGroup) {
      const grpRevLine = revertedCount > 0 ? `\n↩️ Bekor qilindi: <b>${revertedCount} ta</b> 3:0 texnik mag'lubiyat (o'yinlar qayta ochildi)` : '';
      await sendGroupMsg(
        `🔄 <b>Chempionlar ligasi — o'yinchi almashtirildi</b>\n` +
        `🏟 Klub: <b>${escHtml(clubName)}</b>\n` +
        `⛔ Chetlatildi: ${escHtml(oldDisplay)}\n` +
        `✅ O'rniga qo'shildi: <b>${escHtml(newDisplay)}</b>${grpRevLine}${reason ? `\n💬 Sabab: ${escHtml(reason)}` : ''}`,
        { parse_mode: 'HTML' },
      );
    }
    res.json({ ok: true, oldId, newId, club: clubName, user: newDisplay, revertedCount });
  }));

  // ——— Admin: ro'yxatdan o'tish (setup) bosqichida userni chetlatish (o'chirish) ———
  app.post('/api/admin/ucl/kick', adminOnly, ah(async (req, res) => {
    const oldId = Number(req.body?.id);
    const revokeOldAllow = req.body?.revokeOldAllow !== false;
    const reason = String(req.body?.reason || '').trim().slice(0, 200);
    if (!Number.isInteger(oldId)) return res.status(400).json({ error: 'badInput' });

    const st = await getState();
    if (st.phase !== 'setup') {
      return res.status(409).json({ error: 'activePhase', message: "Turnir boshlangan! Chetlatish uchun o'rniga yangi odam qo'shing (almashtirish)." });
    }
    const oldReg = await UclRegistration.findOne({ season, telegramId: oldId }).lean();
    const { ref } = await buildRefHelper([oldId]);
    const clubName = oldReg ? EFL.clubName(oldReg.league, oldReg.club) : (ref(oldId).club || '—');

    if (oldReg) await UclRegistration.deleteOne({ _id: oldReg._id });
    const pullObj = { participants: oldId };
    if (revokeOldAllow) pullObj.allowedUsers = oldId;
    await UclState.updateOne({ season }, { $pull: pullObj, $set: { updatedAt: new Date() } });
    if (clearGroupCache) clearGroupCache(oldId);

    await audit((tgUser(req)?.id ?? 0), 'ucl.kick', season, { oldId, club: clubName, reason });
    dmUser(oldId, `⛔ Siz Chempionlar ligasi ro'yxatidan chetlatildingiz${clubName && clubName !== '—' ? ` (${clubName})` : ''}.${reason ? `\nSabab: ${reason}` : ''}`);
    res.json({ ok: true, id: oldId, club: clubName });
  }));

  // ——— Admin: userni turnirdan chiqarib yuborish (fromRound va undan keyingilarida raqiblariga avtomatik 3:0 texnik g'alaba) ———
  app.post('/api/admin/ucl/expel', adminOnly, ah(async (req, res) => {
    const oldId = Number(req.body?.id);
    const revokeOldAllow = req.body?.revokeOldAllow !== false;
    const announceGroup = req.body?.announceGroup !== false;
    const reason = String(req.body?.reason || '').trim().slice(0, 200);
    if (!Number.isInteger(oldId)) return res.status(400).json({ error: 'badInput', message: "O'yinchini tanlang" });

    const st = await getState();
    if (st.phase === 'finished') {
      return res.status(409).json({ error: 'finished', message: "Turnir allaqachon tugagan" });
    }

    const oldReg = await UclRegistration.findOne({ season, telegramId: oldId }).lean();
    const { ref } = await buildRefHelper([oldId]);
    const oldInfo = ref(oldId);
    const clubName = oldReg ? EFL.clubName(oldReg.league, oldReg.club) : (oldInfo.club || '—');
    const oldDisplay = oldInfo.user || String(oldId);

    // Ro'yxatdan o'tish bosqichida oddiy o'chirish kabi ishlaydi
    if (st.phase === 'setup') {
      if (oldReg) await UclRegistration.deleteOne({ _id: oldReg._id });
      const pullObj = { participants: oldId };
      if (revokeOldAllow) pullObj.allowedUsers = oldId;
      await UclState.updateOne({ season }, { $pull: pullObj, $set: { updatedAt: new Date() } });
      if (clearGroupCache) clearGroupCache(oldId);
      await audit((tgUser(req)?.id ?? 0), 'ucl.expel', season, { oldId, club: clubName, phase: 'setup', reason });
      dmUser(oldId, `⛔ Siz Chempionlar ligasi ro'yxatidan chiqarib yuborildingiz${clubName && clubName !== '—' ? ` (${clubName})` : ''}.${reason ? `\nSabab: ${reason}` : ''}`);
      return res.json({ ok: true, id: oldId, club: clubName, fromRound: 0, techWinsCount: 0 });
    }

    if (!(st.participants || []).includes(oldId)) {
      return res.status(404).json({ error: 'notInUcl', message: "Bu o'yinchi turnir ishtirokchilari ro'yxatida topilmadi" });
    }

    const allLeague = await UclMatch.find({ season, stage: 'league' }).lean();
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays, new Date(), allLeague, st.deadlineTime);
    const reqRound = Number(req.body?.fromRound);
    const defaultRound = sched.activeRound >= 1 && sched.activeRound <= (st.gamesPerPlayer || 1)
      ? sched.activeRound
      : Math.max(1, st.currentRound || 1);
    const fromRound = Number.isInteger(reqRound) && reqRound >= 1 && reqRound <= Math.max(1, st.gamesPerPlayer || 1)
      ? reqRound
      : defaultRound;

    const expEntry = { telegramId: oldId, fromRound, reason, at: new Date() };
    await UclState.updateOne({ season }, { $pull: { expelledUsers: { telegramId: oldId } } });
    await UclState.updateOne({ season }, { $push: { expelledUsers: expEntry }, $set: { updatedAt: new Date() } });
    if (revokeOldAllow) {
      await UclState.updateOne({ season }, { $pull: { allowedUsers: oldId } });
    }
    if (clearGroupCache) clearGroupCache(oldId);

    const freshSt = {
      ...st,
      expelledUsers: [...(st.expelledUsers || []).filter((x) => Number(x.telegramId) !== oldId), expEntry],
    };
    const maxRound = st.phase === 'league'
      ? (sched.activeRound > 0 ? Math.min(st.gamesPerPlayer || 1, sched.activeRound) : Math.max(1, st.currentRound || 1))
      : null;
    const tech = await applyExpelledTechWins(freshSt, { onlyUserId: oldId, fromRoundOverride: fromRound, maxRound, onlyUnconfirmed: false });
    await audit((tgUser(req)?.id ?? 0), 'ucl.expel', season, { oldId, club: clubName, fromRound, maxRound, techWinsCount: tech.updated, reason });

    // Xabarlar
    const reasonLine = reason ? `\nSabab: ${reason}` : '';
    const stageTxt = st.phase === 'league' ? `${fromRound}-turdan boshlab har bir tur ochilganda` : `joriy bosqichdan boshlab`;
    dmUser(oldId, `⛔ Siz Chempionlar ligasidan chiqarib yuborildingiz (${clubName}). ${stageTxt} raqiblaringizga avtomatik 3:0 texnik g'alaba beriladi.${reasonLine}`);

    const oppJobs = tech.affected.map((x) => {
      const rTxt = x.stage === 'league' ? `${x.round}-tur` : (STAGE_LABELS[x.stage] || x.stage);
      return [x.oppId, `✅ Chempionlar ligasi (${rTxt}): raqibingiz ${clubName} turnirdan chiqarilgani sababli sizga avtomatik 3:0 texnik g'alaba berildi.`];
    });
    if (oppJobs.length) await dmMany(oppJobs);

    if (announceGroup) {
      await sendGroupMsg(
        `🚫 <b>Chempionlar ligasi — o'yinchi turnirdan chiqarildi</b>\n` +
        `🏟 Klub: <b>${escHtml(clubName)}</b> (${escHtml(oldDisplay)})\n` +
        `📌 Qoida: <b>${escHtml(stageTxt)}</b> raqibiga avtomatik <b>3:0 texnik g'alaba</b> beriladi.${tech.updated ? ` (hozir ${tech.updated} ta o'yinga qo'yildi)` : ''}${reason ? `\n💬 Sabab: ${escHtml(reason)}` : ''}`,
        { parse_mode: 'HTML' },
      );
    }
    res.json({ ok: true, id: oldId, club: clubName, user: oldDisplay, fromRound, maxRound, techWinsCount: tech.updated });
  }));

  // ——— Admin: chiqarilgan o'yinchini turnirga qaytarish va barcha avtomatik 3:0 texnik mag'lubiyatlarni bekor qilish ———
  app.post('/api/admin/ucl/unexpel', adminOnly, ah(async (req, res) => {
    const id = Number(req.body?.id);
    const restoreAllow = !!req.body?.restoreAllow;
    const announceGroup = req.body?.announceGroup !== false;
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'badInput', message: "O'yinchini tanlang" });

    const st = await getState();
    const isExp = (st.expelledUsers || []).some((x) => Number(x.telegramId) === id);
    if (!isExp) {
      return res.status(404).json({ error: 'notExpelled', message: "Bu o'yinchi chiqarilganlar ro'yxatida topilmadi" });
    }

    const oldReg = await UclRegistration.findOne({ season, telegramId: id }).lean();
    const { ref } = await buildRefHelper([id]);
    const info = ref(id);
    const clubName = oldReg ? EFL.clubName(oldReg.league, oldReg.club) : (info.club || '—');
    const display = info.user || String(id);

    // 1) Chiqarilganlar ro'yxatidan olib tashlash
    await UclState.updateOne({ season }, { $pull: { expelledUsers: { telegramId: id } }, $set: { updatedAt: new Date() } });
    if (restoreAllow) {
      await UclState.updateOne({ season }, { $addToSet: { allowedUsers: id } });
    }
    if (clearGroupCache) clearGroupCache(id);

    // 2) Shu o'yinchiga chiqarilgani sababli qo'yilgan BARCHA avtomatik 3:0 texnik mag'lubiyatlarni bekor qilish
    const revertedMatches = await UclMatch.find({
      season,
      'auto.reason': 'expelled',
      $or: [{ home: id }, { away: id }],
    }).lean();
    if (revertedMatches.length) {
      await UclMatch.updateMany(
        { _id: { $in: revertedMatches.map((m) => m._id) } },
        {
          $set: {
            hg: null, ag: null, penH: null, penA: null,
            status: 'scheduled', reportedBy: null, needsAdmin: false,
            claim: null, confirmedBy: null, auto: null,
            updatedAt: new Date(),
          },
        },
      );
      // 2 o'yinli pley-offda o'ynalmagan 3-o'yin yaratilgan bo'lsa tozalash
      for (const m of revertedMatches) {
        if (m.stage !== 'league' && m.stage !== 'final3' && (m.leg || 1) <= 2) {
          await UclMatch.deleteOne({ season, stage: m.stage, slot: m.slot, leg: 3, status: 'scheduled', hg: null }).catch(() => {});
        }
      }
    }
    const revertedCount = revertedMatches.length;

    await audit((tgUser(req)?.id ?? 0), 'ucl.unexpel', season, { id, club: clubName, revertedCount, restoreAllow });

    // 3) Xabarlar
    const revLine = revertedCount > 0
      ? `\n↩️ ${revertedCount} ta 3:0 texnik mag'lubiyat bekor qilindi — bu o'yinlarni qayta o'ynashingiz mumkin.`
      : '';
    dmUser(id, `✅ Siz Chempionlar ligasiga qaytarildingiz (${clubName})!${revLine}`);
    if (revertedMatches.length) {
      const oppJobs = [];
      for (const m of revertedMatches) {
        const oppId = m.home === id ? m.away : m.home;
        if (!Number.isInteger(oppId) || oppId === id) continue;
        const rTxt = m.stage === 'league' ? `${m.round}-tur` : (STAGE_LABELS[m.stage] || m.stage);
        oppJobs.push([oppId, `🔄 Chempionlar ligasi (${rTxt}): ${clubName} turnirga qaytarildi. Avvalgi 3:0 texnik g'alaba bekor qilindi — o'yinni o'ynashingiz mumkin.`]);
      }
      if (oppJobs.length) await dmMany(oppJobs);
    }
    if (announceGroup) {
      const grpRevLine = revertedCount > 0 ? `\n↩️ Bekor qilindi: <b>${revertedCount} ta</b> 3:0 texnik mag'lubiyat (o'yinlar qayta ochildi)` : '';
      await sendGroupMsg(
        `✅ <b>Chempionlar ligasi — o'yinchi turnirga qaytarildi</b>\n` +
        `🏟 Klub: <b>${escHtml(clubName)}</b> (${escHtml(display)})${grpRevLine}`,
        { parse_mode: 'HTML' },
      );
    }
    res.json({ ok: true, id, club: clubName, user: display, revertedCount });
  }));

  // ——— Admin: aynan Chempionlar ligasi o'yinchilariga alohida xabar yuborish ———
  app.post('/api/admin/ucl/broadcast', adminOnly, ah(async (req, res) => {
    const text = String(req.body?.text || '').trim();
    const target = ['all', 'participants', 'registered', 'unplayed'].includes(req.body?.target) ? req.body.target : 'all';
    const testOnly = !!req.body?.testOnly;
    const sendGroup = !!req.body?.sendGroup;
    if (!text) return res.status(400).json({ error: 'empty', message: "Xabar matnini kiriting" });
    if (text.length > 3500) return res.status(400).json({ error: 'tooLong', message: "Xabar matni 3500 belgidan oshmasin" });

    const adminId = tgUser(req)?.id ?? 0;
    const header = '📣 Chempionlar ligasi — Admin xabari\n\n';
    const fullText = clampTgText(header + text, 4000);

    if (testOnly) {
      if (bot && adminId) {
        const extra = miniAppUrl && Markup?.inlineKeyboard && Markup?.button?.webApp
          ? Markup.inlineKeyboard([[Markup.button.webApp('⚽ Ochish', `${miniAppUrl}?open=ucl`)]])
          : undefined;
        await withTimeout(bot.telegram.sendMessage(adminId, `[SINOV]\n${fullText}`, extra), 10000).catch((e) => {
          console.error('UCL broadcast test:', e.message);
        });
      }
      return res.json({ ok: true, testOnly: true, total: 1, sent: 1, failed: 0 });
    }

    const [st, regs] = await Promise.all([
      getState(),
      UclRegistration.find({ season }).select('telegramId').lean(),
    ]);
    const regIds = regs.map((r) => r.telegramId);
    const partIds = st.participants || [];
    let ids = [];

    if (target === 'registered') {
      ids = [...new Set(regIds)];
    } else if (target === 'participants') {
      ids = [...new Set(partIds.length ? partIds : regIds)];
    } else if (target === 'unplayed') {
      const allMs = await UclMatch.find({ season }).lean();
      let activeMs = [];
      if (st.phase === 'league') {
        const leagueMs = allMs.filter((m) => m.stage === 'league');
        const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays, new Date(), leagueMs, st.deadlineTime);
        if (sched.activeRound >= 1 && sched.activeRound <= (st.gamesPerPlayer || 0)) {
          activeMs = leagueMs.filter((m) => m.round === sched.activeRound && !isConfirmed(m));
        }
      } else if (st.stage) {
        activeMs = allMs.filter((m) => m.stage === st.stage && !isConfirmed(m));
      }
      ids = [...new Set(activeMs.flatMap((m) => [m.home, m.away]))];
    } else {
      ids = [...new Set([...partIds, ...regIds])];
    }
    ids = ids.map(Number).filter((x) => Number.isInteger(x) && x > 0);

    if (!ids.length && !sendGroup) {
      return res.status(400).json({ error: 'emptyAudience', message: "Tanlangan ro'yxatda o'yinchi topilmadi" });
    }

    let sent = 0;
    let failed = 0;
    if (bot && ids.length) {
      const extra = miniAppUrl && Markup?.inlineKeyboard && Markup?.button?.webApp
        ? Markup.inlineKeyboard([[Markup.button.webApp('⚽ Ochish', `${miniAppUrl}?open=ucl`)]])
        : undefined;
      for (let i = 0; i < ids.length; i += 10) {
        const chunk = ids.slice(i, i + 10);
        const rs = await Promise.allSettled(chunk.map((uid) => withTimeout(bot.telegram.sendMessage(uid, fullText, extra), 8000)));
        for (const x of rs) { if (x.status === 'fulfilled') sent++; else failed++; }
      }
    }
    if (sendGroup) {
      await sendGroupMsg(`📣 <b>Chempionlar ligasi — E'lon</b>\n\n${escHtml(text)}`, { parse_mode: 'HTML' });
    }
    await audit(adminId, 'ucl.broadcast', season, { target, total: ids.length, sent, failed, sendGroup });
    res.json({ ok: true, target, total: ids.length, sent, failed, sendGroup });
  }));

  // ——— Admin: markaziy uchrashuvni qo'lda tanlab guruhga yuborish ———
  app.post('/api/admin/ucl/central-post', adminOnly, ah(async (req, res) => {
    const st = await getState();
    if (st.phase !== 'league') return res.status(409).json({ error: 'locked' });
    const round = Number(req.body?.round || st.currentRound || 2);
    const matchId = req.body?.matchId ? String(req.body.matchId) : null;
    if (round < 2 && !matchId) return res.status(400).json({ error: 'round1', message: "1-turda markaziy uchrashuv chiqarilmaydi" });
    const r = await postCentralMatchForRound(st, round, matchId);
    if (!r.ok) return res.status(400).json({ error: r.error, message: 'Markaziy uchrashuv topilmadi (avval natijalar kiritilishi kerak)' });
    await audit((tgUser(req)?.id ?? 0), 'ucl.centralPost', season, { round, matchId: r.matchId, mode: r.mode });
    res.json(r);
  }));

  // ——— Admin: keyingi bosqichni ochish (play-in / pley-off / chempion + Trophy) ———
  app.post('/api/admin/ucl/advance', adminOnly, ah(async (req, res) => {
    const st = await getState();
    if (st.phase === 'finished') return res.status(409).json({ error: 'finished' });
    const all = await UclMatch.find({ season }).lean();
    const legs = st.knockoutLegs === 2 ? 2 : 1;

    const makeTieDocs = (stage, pairs) => {
      const docs = [];
      pairs.forEach(([h, a], i) => {
        docs.push({ season, stage, round: 0, slot: i + 1, leg: 1, home: h, away: a, status: 'scheduled' });
        if (legs === 2 && stage !== 'final' && stage !== 'final3') {
          docs.push({ season, stage, round: 0, slot: i + 1, leg: 2, home: a, away: h, status: 'scheduled' });
        }
      });
      return docs;
    };

    const announcePairings = async (stage, pairs, byes = []) => {
      const { ref } = await buildRefHelper([...pairs.flat(), ...byes]);
      const stTitle = STAGE_LABELS[stage] || stage.toUpperCase();
      const lines = pairs.map(([h, a], i) => `${i + 1}. <b>${escHtml(ref(h).club)}</b> vs <b>${escHtml(ref(a).club)}</b>`);
      const byeLine = byes.length
        ? `\n\n⏩ <b>Avtomatik keyingi bosqichga o'tdi (bye):</b>\n${byes.map((id) => `• <b>${escHtml(ref(id).club)}</b>`).join('\n')}`
        : '';
      const isF3 = stage === 'final3';
      const legTxt = isF3 ? " (o'zaro davra — penalti va extra yo'q)" : (legs === 2 && stage !== 'final' ? " (2 o'yinli uy/mehmon)" : '');
      const extraNote = isF3
        ? `\nℹ️ Barcha 3 klub bir-biri bilan o'ynaydi (8 min). G'olib va 2-o'rin ochkolar, farq, gollar va o'zaro o'yin bo'yicha aniqlanadi.`
        : (legs === 2 && stage !== 'final' ? `\nℹ️ 1–2 o'yinlarda penalti/extra yo'q. Agar umumiy hisob teng bo'lsa, 3-o'yin (extra + penalti) tayinlanadi.` : '');
      await sendGroupMsg(
        `🔥 <b>Chempionlar ligasi: ${escHtml(stTitle)} juftliklari${legTxt}!</b>\n` +
        lines.join('\n') + byeLine + extraNote,
        { parse_mode: 'HTML' },
      );
      const jobs = [];
      for (const [h, a] of pairs) {
        const hr = ref(h), ar = ref(a);
        jobs.push([h, `🔥 Chempionlar ligasi: ${stTitle}${legTxt}!\nRaqibingiz: ${ar.club}${ar.user ? ` (${ar.user})` : ''}`]);
        jobs.push([a, `🔥 Chempionlar ligasi: ${stTitle}${legTxt}!\nRaqibingiz: ${hr.club}${hr.user ? ` (${hr.user})` : ''}`]);
      }
      for (const bid of byes) {
        jobs.push([bid, `⏩ Chempionlar ligasi: siz (${ref(bid).club}) ${stTitle} bosqichini o'tkazib, avtomatik keyingi bosqichga o'tdingiz!`]);
      }
      await dmMany(jobs);
    };

    if (st.phase === 'league') {
      const league = all.filter((m) => m.stage === 'league');
      if (!leagueDone(league)) return res.status(409).json({ error: 'notDone', message: "Lig bosqichidagi barcha o'yinlar tasdiqlanmagan" });
      const rows = standings(st.participants, league);
      const direct = st.directAdvance || st.knockoutSize || 0;
      const playin = st.playoffAdvance || 0;

      if (playin > 0) {
        const pairs = buildPlayinPairs(rows, direct, playin);
        if (!pairs.length) return res.status(409).json({ error: 'few' });
        await UclMatch.insertMany(makeTieDocs('playin', pairs));
        await UclState.updateOne({ season }, { $set: { phase: 'playin', stage: 'playin', knockoutByes: [], updatedAt: new Date() } });
        await applyExpelledTechWins({ ...st, phase: 'playin', stage: 'playin' }, { onlyUnconfirmed: true });
        await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage: 'playin', matches: pairs.length });
        await announcePairings('playin', pairs);
        return res.json({ ok: true, stage: 'playin' });
      }

      const directIds = rows.slice(0, direct).map((r) => r.id);
      const ko = buildKnockoutFromSeeds(directIds, []);
      if (!ko.k) return res.status(409).json({ error: 'few' });
      const stage = knockoutStages(ko.bracketSize)[0];
      await UclMatch.insertMany(makeTieDocs(stage, ko.pairs));
      await UclState.updateOne({ season }, { $set: { phase: 'knockout', stage, knockoutSize: ko.bracketSize, knockoutByes: ko.byes || [], updatedAt: new Date() } });
      await applyExpelledTechWins({ ...st, phase: 'knockout', stage }, { onlyUnconfirmed: true });
      await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage, byes: (ko.byes || []).length });
      await announcePairings(stage, ko.pairs, ko.byes || []);
      return res.json({ ok: true, stage });
    }

    const curMs = all.filter((m) => m.stage === st.stage);
    if (!curMs.length || curMs.some((m) => !isConfirmed(m))) {
      return res.status(409).json({ error: 'notDone', message: "Hozirgi bosqich o'yinlari hali tasdiqlanmagan" });
    }
    // 3 kishilik final (davra): barcha 3 o'yin tasdiqlangach 1-, 2-, 3-o'rin aniqlanadi
    if (st.stage === 'final3') {
      const finalIds = [...new Set(curMs.flatMap((m) => [m.home, m.away]))];
      const fRows = standings(finalIds, curMs);
      const champId = fRows[0].id;
      const runnerId = fRows[1]?.id || null;
      const thirdId = fRows[2]?.id || null;
      let trophyAwarded = false;
      try {
        if (!(await Trophy.exists({ telegramId: champId, league: 'ucl', season }))) {
          await Trophy.create({ telegramId: champId, league: 'ucl', season, status: 'owned' });
        }
        trophyAwarded = true;
      } catch (e) { console.error('UCL trophy:', e.message); }
      await UclState.updateOne({ season }, { $set: { phase: 'finished', champion: champId, trophyAwarded, updatedAt: new Date() } });
      await audit((tgUser(req)?.id ?? 0), 'ucl.champion', season, { champion: champId, runnerUp: runnerId, third: thirdId, trophyAwarded, mode: 'final3' });
      const { ref } = await buildRefHelper(finalIds);
      const medals = ['🥇', '🥈', '🥉'];
      const podiumLines = fRows.map((r, i) => {
        const info = ref(r.id);
        const gd = r.gf - r.ga;
        return `${medals[i] || `${i + 1}.`} <b>${escHtml(info.club)}</b>${info.user ? ` (${escHtml(info.user)})` : ''} — <b>${r.pts} ochko</b> (${r.w}G ${r.d}D ${r.l}M · ${r.gf}:${r.ga}, ${gd >= 0 ? '+' + gd : gd})`;
      });
      await sendGroupMsg(
        `🏆🎉 <b>CHEMPIONLAR LIGASI ${season}-MAVSUM YAKUNLANDI!</b>\n━━━━━━━━━━━━━━━━━━\n` +
        podiumLines.join('\n') +
        `\n\n👑 Chempion kubogi <b>${escHtml(ref(champId).club)}</b> kolleksiyasiga qo'shildi!`,
        { parse_mode: 'HTML' },
      );
      const dmJobs = [[champId, `🏆🎉 Tabriklaymiz! Siz (${ref(champId).club}) Chempionlar ligasi ${season}-mavsum CHEMPIONISIZ! Kubok profilingiz kolleksiyasiga qo'shildi 🥇`]];
      if (runnerId) dmJobs.push([runnerId, `🥈 Tabriklaymiz! Siz (${ref(runnerId).club}) Chempionlar ligasi ${season}-mavsumda 2-o'rinni egalladingiz!`]);
      if (thirdId) dmJobs.push([thirdId, `🥉 Tabriklaymiz! Siz (${ref(thirdId).club}) Chempionlar ligasi ${season}-mavsumda 3-o'rinni egalladingiz!`]);
      await dmMany(dmJobs);
      return res.json({ ok: true, champion: champId, runnerUp: runnerId, trophyAwarded, mode: 'final3' });
    }

    const bySlot = new Map();
    curMs.forEach((m) => {
      const arr = bySlot.get(m.slot) || [];
      arr.push(m);
      bySlot.set(m.slot, arr);
    });
    const slots = [...bySlot.keys()].sort((a, b) => a - b);
    const results = slots.map((s) => tieWinner(bySlot.get(s)));
    const needLeg3Slots = slots.filter((s, idx) => results[idx].needsLeg3);
    if (needLeg3Slots.length && legs === 2) {
      let createdAny = false;
      for (const s of needLeg3Slots) {
        const leg1 = bySlot.get(s).find((m) => (m.leg || 1) === 1) || bySlot.get(s)[0];
        const r3 = await maybeCreateLeg3(leg1, st);
        if (r3.created) createdAny = true;
      }
      if (createdAny) {
        return res.status(409).json({ error: 'leg3Created', message: "2 o'yin natijasi teng! Hal qiluvchi 3-o'yin avtomatik yaratildi (extra + penalti)." });
      }
    }
    if (results.some((r) => !r.winner)) {
      return res.status(409).json({ error: 'draw', message: "G'olib aniqlanmagan! Hal qiluvchi 3-o'yin (yoki penalti) natijasini kiriting." });
    }
    const winners = results.map((r) => r.winner);

    if (st.phase === 'playin') {
      const rows = standings(st.participants, all.filter((m) => m.stage === 'league'));
      const directIds = rows.slice(0, st.directAdvance || 0).map((r) => r.id);
      const ko = buildKnockoutFromSeeds(directIds, winners);
      if (!ko.k) return res.status(409).json({ error: 'few' });
      const stage = knockoutStages(ko.bracketSize)[0];
      await UclMatch.insertMany(makeTieDocs(stage, ko.pairs));
      await UclState.updateOne({ season }, { $set: { phase: 'knockout', stage, knockoutSize: ko.bracketSize, knockoutByes: ko.byes || [], updatedAt: new Date() } });
      await applyExpelledTechWins({ ...st, phase: 'knockout', stage }, { onlyUnconfirmed: true });
      await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage, byes: (ko.byes || []).length });
      await announcePairings(stage, ko.pairs, ko.byes || []);
      return res.json({ ok: true, stage });
    }

    if (st.stage === 'final') {
      const champId = winners[0];
      let trophyAwarded = false;
      try {
        if (!(await Trophy.exists({ telegramId: champId, league: 'ucl', season }))) {
          await Trophy.create({ telegramId: champId, league: 'ucl', season, status: 'owned' });
        }
        trophyAwarded = true;
      } catch (e) { console.error('UCL trophy:', e.message); }
      await UclState.updateOne({ season }, { $set: { phase: 'finished', champion: champId, trophyAwarded, updatedAt: new Date() } });
      await audit((tgUser(req)?.id ?? 0), 'ucl.champion', season, { champion: champId, trophyAwarded });
      const { ref } = await buildRefHelper([champId]);
      const c = ref(champId);
      await sendGroupMsg(
        `🏆🎉 <b>CHEMPIONLAR LIGASI ${season}-MAVSUM CHEMPIONI!</b>\n━━━━━━━━━━━━━━━━━━\n` +
        `👑 <b>${escHtml(c.club)}</b>${c.user ? ` (${escHtml(c.user)})` : ''}\n` +
        `Tabriklaymiz! Kubok profilingiz kolleksiyasiga qo'shildi! 🥇`,
        { parse_mode: 'HTML' },
      );
      await dmUser(champId, `🏆🎉 Tabriklaymiz! Siz (${c.club}) Chempionlar ligasi ${season}-mavsum CHEMPIONISIZ! Kubok profilingiz kolleksiyasiga qo'shildi 🥇`);
      return res.json({ ok: true, champion: champId, trophyAwarded });
    }

    const order = knockoutStages(st.knockoutSize);
    const nextStage = order[order.indexOf(st.stage) + 1];
    const hasByes = (st.knockoutByes || []).length > 0;
    const carry = [...(st.knockoutByes || []), ...winners];
    const nextPairs = [];
    if (nextStage === 'final3' || carry.length === 3) {
      // 3 kishilik final davra: A-B, B-C, A-C
      if (carry.length >= 3) {
        nextPairs.push([carry[0], carry[1]], [carry[1], carry[2]], [carry[0], carry[2]]);
      }
    } else if (hasByes || isThreeBracket(st.knockoutSize)) {
      for (let i = 0; i < Math.floor(carry.length / 2); i++) {
        nextPairs.push([carry[i], carry[carry.length - 1 - i]]);
      }
    } else {
      for (let i = 0; i < carry.length; i += 2) {
        if (carry[i + 1] != null) nextPairs.push([carry[i], carry[i + 1]]);
      }
    }
    await UclMatch.insertMany(makeTieDocs(nextStage, nextPairs));
    await UclState.updateOne({ season }, { $set: { stage: nextStage, knockoutByes: [], updatedAt: new Date() } });
    await applyExpelledTechWins({ ...st, stage: nextStage }, { onlyUnconfirmed: true });
    await audit((tgUser(req)?.id ?? 0), 'ucl.advance', season, { stage: nextStage });
    await announcePairings(nextStage, nextPairs);
    res.json({ ok: true, stage: nextStage });
  }));

  // ——— Admin: hammasini qaytadan boshlash / to'liq tugatish (ro'yxatdan o'tishlar ham noldan) ———
  app.post('/api/admin/ucl/reset', adminOnly, ah(async (req, res) => {
    if (req.body?.confirm !== 'RESET') return res.status(400).json({ error: 'confirm' });
    const clearRegs = !!req.body?.clearRegistrations;
    const announceGroup = !!req.body?.announceGroup;

    const oldMs = await UclMatch.find({ season }, { _id: 1 }).lean();
    const matchIds = oldMs.map((m) => String(m._id));

    const delMatches = await UclMatch.deleteMany({ season });
    let deletedProofs = 0;
    let deletedChats = 0;
    if (matchIds.length) {
      const dp = await ProofImage.deleteMany({ matchId: { $in: matchIds } }).catch(() => ({ deletedCount: 0 }));
      const dc = await ChatMessage.deleteMany({ kind: 'ucl', key: { $in: matchIds } }).catch(() => ({ deletedCount: 0 }));
      deletedProofs = dp?.deletedCount || 0;
      deletedChats = dc?.deletedCount || 0;
    }

    let deletedRegs = 0;
    if (clearRegs) {
      const dr = await UclRegistration.deleteMany({ season });
      deletedRegs = dr?.deletedCount || 0;
    }

    await UclState.updateOne({ season }, {
      $set: {
        phase: 'setup', participants: [], gamesPerPlayer: 0, directAdvance: 0, playoffAdvance: 0,
        knockoutSize: 0, knockoutByes: [], knockoutLegs: 1, stage: null, startAt: null, deadlineTime: null, roundDays: 1, currentRound: 0,
        remindedRounds: [], closedRounds: [], centralByRound: {}, champion: null, trophyAwarded: false, expelledUsers: [], updatedAt: new Date(),
      },
    }, { upsert: true });

    await audit((tgUser(req)?.id ?? 0), clearRegs ? 'ucl.finish' : 'ucl.reset', season, {
      clearRegs,
      deletedMatches: delMatches?.deletedCount || 0,
      deletedRegs,
      deletedProofs,
      deletedChats,
    });

    if (clearRegs && announceGroup) {
      await sendGroupMsg(
        `🏁 <b>Chempionlar ligasi yakunlandi!</b>\n` +
        `🔄 Turnir to'liq noldan qayta ochildi — hamma qaytadan ro'yxatdan o'tishi mumkin.`,
        { parse_mode: 'HTML' },
      );
    }

    res.json({
      ok: true,
      clearRegistrations: clearRegs,
      deletedMatches: delMatches?.deletedCount || 0,
      deletedRegs,
      deletedProofs,
      deletedChats,
    });
  }));

  // ——— O'yinchi: guruh a'zoligini qayta tekshirish ———
  app.post('/api/ucl/check-group', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id, true);
    res.json({ ok: g.ok, groupOk: g.ok, groupUrl: g.url || '', groupRequired: !!g.required });
  }));

  // ——— O'yinchi: hisob kiritish (+ majburiy skrinshot) ———
  app.post('/api/ucl/matches/:id/report', auth, chatLimit, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const id = String(req.params.id || '');
    const my = req.body?.my, opp = req.body?.opp;
    let penMy = req.body?.penMy == null || req.body?.penMy === '' ? null : Number(req.body.penMy);
    let penOpp = req.body?.penOpp == null || req.body?.penOpp === '' ? null : Number(req.body.penOpp);
    if (!/^[a-f0-9]{24}$/.test(id) || !Number.isInteger(my) || !Number.isInteger(opp) || my < 0 || opp < 0 || my > 99 || opp > 99) {
      return res.status(400).json({ error: 'badScore' });
    }
    const m0 = await UclMatch.findOne({ _id: id, season, $or: [{ home: req.u.id }, { away: req.u.id }] }).lean();
    if (!m0) return res.status(404).json({ error: 'gone' });
    const st = await getState();
    if (m0.stage === 'league') {
      const nowMs = Date.now();
      if (m0.opensAt && nowMs < new Date(m0.opensAt).getTime()) return res.status(409).json({ error: 'notStarted' });
      if (m0.deadline && nowMs >= new Date(m0.deadline).getTime()) return res.status(409).json({ error: 'deadline' });
    } else {
      if (st.stage !== m0.stage) return res.status(409).json({ error: 'locked' });
    }
    const canPen = allowsPenalties(m0.stage, m0.leg || 1, st.knockoutLegs);
    if (canPen && my === opp) {
      if (!Number.isInteger(penMy) || !Number.isInteger(penOpp) || penMy < 0 || penOpp < 0 || penMy > 99 || penOpp > 99 || penMy === penOpp) {
        return res.status(400).json({ error: 'needPen' });
      }
    } else {
      penMy = null;
      penOpp = null;
    }

    let shot = null;
    if (decodeImage) {
      shot = decodeImage(req.body?.image);
      if (shot === false) {
        console.warn('UCL report badImage:', String(req.body?.image || '').slice(0, 60), 'len=', String(req.body?.image || '').length);
        return res.status(400).json({ error: 'badImage' });
      }
      if (!shot) return res.status(400).json({ error: 'needShot' });
    }

    const detectMime = (buf) => {
      if (!buf || buf.length < 4) return 'image/jpeg';
      if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return 'image/png';
      if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return 'image/gif';
      if (buf.length >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
      return 'image/jpeg';
    };
    let localFid = '';
    if (shot) {
      try {
        localFid = 'db_' + crypto.randomBytes(12).toString('hex');
        await ProofImage.create({
          key: localFid,
          data: shot,
          mime: detectMime(shot),
          owner: [m0.home, m0.away].filter(Number.isInteger),
          matchId: id,
        });
      } catch (e) {
        console.error('UCL ProofImage create:', e.message);
        localFid = '';
      }
    }

    const isHome = m0.home === req.u.id;
    const oppId = isHome ? m0.away : m0.home;
    const hg = isHome ? my : opp, ag = isHome ? opp : my;
    const penH = isHome ? penMy : penOpp, penA = isHome ? penOpp : penMy;
    const high = FX.isBig(hg, ag);
    const proofAt = new Date();
    const upd = await UclMatch.findOneAndUpdate(
      { _id: id, season, $or: [{ status: 'scheduled' }, { status: { $exists: false }, hg: null }, { status: 'pending', reportedBy: req.u.id }] },
      {
        $set: { hg, ag, penH, penA, status: 'pending', reportedBy: req.u.id, claim: null, needsAdmin: high, updatedAt: proofAt },
        $push: { proofs: { by: req.u.id, text: '', fileId: localFid, hg, ag, at: proofAt } },
      },
      { new: true },
    ).lean();
    if (!upd) {
      if (localFid) ProofImage.deleteOne({ key: localFid }).catch(() => {});
      return res.status(409).json({ error: 'gone' });
    }

    // Javobni DARHOL qaytaramiz — skrinshot allaqachon MongoDB da saqlangan, Telegram sekin bo'lsa ham qotib qolmaydi
    res.json({ ok: true, needsAdmin: high });

    // Skrinshotni orqa fonda Telegramga yuklab, tgFileId ni saqlaymiz va raqibga/adminga xabar yuboramiz
    (async () => {
      try {
        const { ref } = await buildRefHelper([m0.home, m0.away, req.u.id]);
        const penCap = penH != null && penA != null ? ` (pen. ${penH}:${penA})` : '';
        const penMsg = penMy != null && penOpp != null ? ` (pen. ${penOpp}:${penMy})` : '';
        const caption = `${high ? '⚠️ UCL TASDIQLASH KERAK (6+ gol)' : '📸 UCL natija skrinshoti'} — ${STAGE_LABELS[m0.stage] || m0.stage}${m0.round ? `, ${m0.round}-tur` : (m0.leg === 3 ? ", 3-o'yin" : '')}\n${ref(m0.home).club} — ${ref(m0.away).club}\nHisob: ${hg}:${ag}${penCap} (kiritdi: ${ref(req.u.id).club})`;
        let tgFileId = '';
        let sentShotToOpp = false;
        if (shot) {
          if (high && sendToAdmins) {
            try {
              const sent = await withTimeout(sendToAdmins(caption, shot), 12000);
              if (sent?.ok && sent.fileId) tgFileId = sent.fileId;
            } catch (e) { console.error('UCL sendToAdmins shot:', e.message); }
          }
          if (!tgFileId && archiveShot) {
            try {
              const sent = await withTimeout(archiveShot(caption, shot), 10000);
              if (sent?.ok && sent.fileId) tgFileId = sent.fileId;
            } catch (e) { console.error('UCL archiveShot:', e.message); }
          }
          if (!tgFileId && !high && bot?.telegram?.sendPhoto) {
            try {
              const sentOpp = await withTimeout(
                bot.telegram.sendPhoto(oppId, { source: shot }, { caption: `${caption}\n\nIlovaga kirib tasdiqlang yoki e'tiroz bildiring.` }),
                12000,
              );
              tgFileId = sentOpp.photo?.[sentOpp.photo.length - 1]?.file_id || '';
              if (tgFileId) sentShotToOpp = true;
            } catch (e) { console.error('UCL opp sendPhoto:', e.message); }
          }
          if (!tgFileId && sendResultShot) {
            try {
              const sentRes = await withTimeout(sendResultShot(caption, shot), 12000);
              if (sentRes?.fileId) tgFileId = sentRes.fileId;
            } catch (e) { console.error('UCL sendResultShot:', e.message); }
          }
          if (tgFileId) {
            if (localFid) {
              await ProofImage.updateOne({ key: localFid }, { $set: { tgFileId } }).catch(() => {});
            } else {
              await UclMatch.updateOne(
                { _id: id, season, 'proofs.at': proofAt },
                { $set: { 'proofs.$.fileId': tgFileId } },
              ).catch((e) => console.error('UCL proof fileId update:', e.message));
            }
          }
        }
        if (!sentShotToOpp) {
          dmUser(oppId, `⚽ Chempionlar ligasi: ${ref(req.u.id).club} hisob kiritdi (${opp}:${my}${penMsg}). Ilovaga kirib tasdiqlang yoki e'tiroz bildiring.${high ? '\n(Katta hisob — admin tasdiqlaydi)' : ''}`);
        }
      } catch (e) {
        console.error('UCL report async:', e.message);
      }
    })();
  }));

  // ——— O'yinchi: UCL o'yin chati (typing + online holat + rasm yuklash + o'qilgan belgisi + Telegram DM) ———
  app.post('/api/ucl/matches/:id/typing', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const id = String(req.params.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const m = await UclMatch.findOne({ _id: id, season, $or: [{ home: req.u.id }, { away: req.u.id }] }).lean();
    if (!m) return res.status(404).json({ error: 'gone' });
    localTyping.set('ucl:' + id + '|' + req.u.id, Date.now());
    pingPresence(req.u.id);
    res.json({ ok: true });
  }));

  app.get('/api/ucl/matches/:id/chat', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const id = String(req.params.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const m = await UclMatch.findOne({ _id: id, season, $or: [{ home: req.u.id }, { away: req.u.id }] }).lean();
    if (!m) return res.status(404).json({ error: 'gone' });
    const oppId = m.home === req.u.id ? m.away : m.home;
    pingPresence(req.u.id);
    await ChatMessage.updateMany({ kind: 'ucl', key: id, readBy: { $ne: req.u.id } }, { $addToSet: { readBy: req.u.id } });
    const [list, opp] = await Promise.all([
      ChatMessage.find({ kind: 'ucl', key: id }).sort({ at: -1 }).limit(100).lean(),
      User.findOne({ telegramId: oppId }).lean(),
    ]);
    res.json({
      ok: true,
      messages: list.reverse().map((x) => ({
        id: String(x._id),
        mine: x.from === req.u.id,
        type: x.type || 'text',
        text: x.text || '',
        fileId: x.fileId || '',
        at: x.at,
        read: (x.readBy || []).includes(oppId),
      })),
      opp: {
        name: opp?.firstName || '',
        username: opp?.username || '',
        photo: opp?.photoUrl || '',
        lastSeen: opp?.lastSeen || null,
        typing: checkTyping('ucl:' + id, oppId),
      },
    });
  }));

  app.post('/api/ucl/matches/:id/chat', auth, chatLimit, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const id = String(req.params.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const m = await UclMatch.findOne({ _id: id, season, $or: [{ home: req.u.id }, { away: req.u.id }] }).lean();
    if (!m) return res.status(404).json({ error: 'gone' });
    const type = req.body?.type === 'room' ? 'room' : 'text';
    const text = String(req.body?.text || '').trim().slice(0, 800);
    const buf = req.body?.image && decodeImage ? decodeImage(req.body.image) : null;
    if (buf === false) return res.status(400).json({ error: 'badImage' });
    if (!text && !buf) return res.status(400).json({ error: 'badText' });
    if (type === 'room' && !/^[A-Za-z0-9\-]{3,24}$/.test(text)) return res.status(400).json({ error: 'badText' });

    const last = await ChatMessage.findOne({ kind: 'ucl', key: id, from: req.u.id }).sort({ at: -1 }).lean();
    if (last && Date.now() - new Date(last.at).getTime() < 700) return res.status(429).json({ error: 'fast' });

    pingPresence(req.u.id);
    const oppId = m.home === req.u.id ? m.away : m.home;
    const { ref } = await buildRefHelper([req.u.id]);
    const meRef = ref(req.u.id);
    let fileId = '';
    let localFid = '';
    let tgFileId = '';
    if (buf) {
      const cap = `💬 Chempionlar ligasi — ${meRef.club}${meRef.user ? ` (${meRef.user})` : ''}${text ? `\n${text.slice(0, 200)}` : '\n📎 Rasm'}`;
      const detectMime = (b) => {
        if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
        if (b.length >= 3 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
        if (b.length >= 12 && b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
        return 'image/jpeg';
      };
      try {
        localFid = 'db_' + crypto.randomBytes(12).toString('hex');
        await ProofImage.create({
          key: localFid,
          data: buf,
          mime: detectMime(buf),
          owner: [m.home, m.away].filter(Number.isInteger),
          matchId: id,
        });
        fileId = localFid;
      } catch (e) {
        console.error('UCL chat ProofImage create:', e.message);
        localFid = '';
      }
      if (bot?.telegram?.sendPhoto) {
        try {
          const sent = await withTimeout(bot.telegram.sendPhoto(oppId, { source: buf }, { caption: cap }), 12000);
          tgFileId = sent.photo?.[sent.photo.length - 1]?.file_id || '';
        } catch (_) { /* raqib botni bloklagan bo'lishi mumkin */ }
      }
      if (!tgFileId && archiveShot) {
        try {
          const ar = await withTimeout(archiveShot(cap, buf), 10000);
          if (ar?.fileId) tgFileId = ar.fileId;
        } catch (_) {}
      }
      if (tgFileId) {
        if (localFid) {
          await ProofImage.updateOne({ key: localFid }, { $set: { tgFileId } }).catch(() => {});
        } else {
          fileId = tgFileId;
        }
      }
    }

    const first = !(await ChatMessage.exists({ kind: 'ucl', key: id, from: req.u.id, readBy: { $ne: oppId } }));
    const msg = await ChatMessage.create({ kind: 'ucl', key: id, from: req.u.id, type, text, fileId, readBy: [req.u.id] });
    if (first && !buf) {
      const preview = type === 'room' ? `🎮 Xona ID: ${text}` : text.slice(0, 200);
      dmUser(oppId, `💬 Chempionlar ligasi — ${meRef.club}${meRef.user ? ` (${meRef.user})` : ''} sizga xabar yozdi:\n${preview}`);
    }
    res.json({ ok: true, fileId, message: { id: String(msg._id), mine: true, type, text, fileId, at: msg.at, read: false } });
  }));

  // ——— O'yinchi: raqib kiritgan hisobni tasdiqlash ———
  app.post('/api/ucl/matches/:id/confirm', auth, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const id = String(req.params.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const cur = await UclMatch.findOne({ _id: id, season, status: 'pending', reportedBy: { $ne: req.u.id }, $or: [{ home: req.u.id }, { away: req.u.id }] }).lean();
    if (!cur) return res.status(409).json({ error: 'gone' });
    if (cur.needsAdmin) return res.status(409).json({ error: 'adminOnly' });
    const upd = await UclMatch.findOneAndUpdate(
      { _id: id, season, status: 'pending' },
      { $set: { status: 'confirmed', confirmedBy: 'player', updatedAt: new Date() } },
      { new: true },
    ).lean();
    if (!upd) return res.status(409).json({ error: 'gone' });
    const { ref } = await buildRefHelper([cur.home, cur.away, req.u.id, cur.reportedBy]);
    const hRef = ref(cur.home), aRef = ref(cur.away), confRef = ref(req.u.id);
    const penTxt = cur.penH != null && cur.penA != null ? ` (pen. ${cur.penH}:${cur.penA})` : '';
    dmUser(cur.reportedBy, `✅ Chempionlar ligasi: ${confRef.club} hisobni tasdiqladi (${cur.hg}:${cur.ag}${penTxt}).`);

    // Har bir raqib tasdiqlagan natijani (oxirgi skrinshot bilan) adminga yuborish
    const lastShot = [...(cur.proofs || [])].reverse().find((p) => p && p.fileId)?.fileId || '';
    const admCap =
      `✅ UCL tasdiqlangan natija — ${STAGE_LABELS[cur.stage] || cur.stage}${cur.round ? `, ${cur.round}-tur` : (cur.leg === 3 ? ", 3-o'yin" : '')}${cur.matchNo ? ` (#${cur.matchNo})` : ''}\n` +
      `${hRef.club}${hRef.user ? ` (${hRef.user})` : ''} ${cur.hg}:${cur.ag}${penTxt} ${aRef.club}${aRef.user ? ` (${aRef.user})` : ''}\n` +
      `Kiritdi: ${ref(cur.reportedBy).club} · Tasdiqladi: ${confRef.club}`;
    if (sendToAdmins) {
      (async () => {
        let media = lastShot || null;
        if (typeof media === 'string' && media.startsWith('db_')) {
          try {
            const pDoc = await ProofImage.findOne({ key: media }).lean();
            if (pDoc?.tgFileId) media = pDoc.tgFileId;
            else if (pDoc?.data) media = Buffer.isBuffer(pDoc.data) ? pDoc.data : (typeof pDoc.data.value === 'function' ? pDoc.data.value(true) : Buffer.from(pDoc.data.buffer || pDoc.data));
            else media = null;
          } catch (_) { media = null; }
        }
        await sendToAdmins(admCap, media);
      })().catch(() => {});
    } else {
      admAlert(admCap);
    }

    const st = await getState();
    const leg3Info = await maybeCreateLeg3(upd, st);
    res.json({ ok: true, leg3Created: !!leg3Info.created });
  }));

  // ——— O'yinchi: "Yolg'on" (e'tiroz) + ixtiyoriy skrinshot/izoh ———
  app.post('/api/ucl/matches/:id/reject', auth, chatLimit, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const id = String(req.params.id || '');
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'fail' });
    const cur = await UclMatch.findOne({ _id: id, season, status: 'pending', reportedBy: { $ne: req.u.id }, $or: [{ home: req.u.id }, { away: req.u.id }] }).lean();
    if (!cur) return res.status(409).json({ error: 'gone' });
    const text = String(req.body?.text || '').trim().slice(0, 300);
    let shot = null;
    if (decodeImage && req.body?.image) {
      shot = decodeImage(req.body.image);
      if (shot === false) return res.status(400).json({ error: 'badImage' });
    }
    let localFid = '';
    if (shot) {
      try {
        const mime = (shot.length >= 4 && shot[0] === 0x89 && shot[1] === 0x50) ? 'image/png'
          : (shot.length >= 12 && shot.slice(0, 4).toString('ascii') === 'RIFF' && shot.slice(8, 12).toString('ascii') === 'WEBP') ? 'image/webp'
            : 'image/jpeg';
        localFid = 'db_' + crypto.randomBytes(12).toString('hex');
        await ProofImage.create({
          key: localFid,
          data: shot,
          mime,
          owner: [cur.home, cur.away].filter(Number.isInteger),
          matchId: id,
        });
      } catch (e) {
        console.error('UCL reject ProofImage create:', e.message);
        localFid = '';
      }
    }
    const proofAt = new Date();
    await UclMatch.updateOne(
      { _id: id, season },
      {
        $set: { status: 'disputed', claim: { hg: cur.hg, ag: cur.ag, by: cur.reportedBy }, hg: null, ag: null, updatedAt: proofAt },
        $push: { proofs: { by: req.u.id, text, fileId: localFid, hg: cur.hg, ag: cur.ag, at: proofAt } },
      },
    );
    res.json({ ok: true });
    (async () => {
      try {
        const { ref } = await buildRefHelper([cur.home, cur.away, req.u.id]);
        if (shot && sendToAdmins) {
          try {
            const sent = await withTimeout(
              sendToAdmins(`⚠️ UCL BAHSLI O'YIN: ${ref(cur.home).club} vs ${ref(cur.away).club}\nE'tiroz: ${ref(req.u.id).club}\nDa'vo: ${cur.hg}:${cur.ag}${text ? `\nIzoh: ${text}` : ''}`, shot),
              12000,
            );
            if (sent?.fileId) {
              if (localFid) {
                await ProofImage.updateOne({ key: localFid }, { $set: { tgFileId: sent.fileId } }).catch(() => {});
              } else {
                await UclMatch.updateOne(
                  { _id: id, season, 'proofs.at': proofAt },
                  { $set: { 'proofs.$.fileId': sent.fileId } },
                ).catch(() => {});
              }
            }
          } catch (e) { console.error('UCL reject sendToAdmins:', e.message); }
        }
        dmUser(cur.reportedBy, `⚠️ Chempionlar ligasi: ${ref(req.u.id).club} kiritilgan hisobga e'tiroz bildirdi. Admin tekshirib hal qiladi.`);
        admAlert(`⚠️ UCL bahsli o'yin: ${ref(cur.home).club} vs ${ref(cur.away).club} (${cur.hg}:${cur.ag}).${text ? ` Izoh: ${text}` : ''}`);
      } catch (e) { console.error('UCL reject async:', e.message); }
    })();
  }));

  // ——— O'yinchi: ro'yxatdan o'tish (cheklovsiz) ———
  app.post('/api/ucl/register', auth, moneyLimit, ah(async (req, res) => {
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

  // ——— O'yinchi: klubdan voz kechish / o'zgartirish ———
  app.post('/api/ucl/leave', auth, moneyLimit, ah(async (req, res) => {
    const g = await groupCheck(req.u.id);
    if (!g.ok) return res.status(403).json({ error: 'notInGroup', groupUrl: g.url || '' });
    const st = await getState();
    if (st.phase !== 'setup') return res.status(409).json({ error: 'regClosed' });
    await UclRegistration.deleteOne({ season, telegramId: req.u.id });
    await UclState.updateOne({ season }, { $pull: { participants: req.u.id }, $set: { updatedAt: new Date() } });
    res.json({ ok: true });
  }));

  // ——— O'yinchi: to'liq ko'rinish ———
  app.get('/api/ucl', auth, ah(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const st = await getState();
    const g = await groupCheck(req.u.id);
    if (!g.ok) {
      return res.json({ groupOk: false, groupRequired: !!g.required, groupUrl: g.url || '', phase: st.phase });
    }

    const [ms, allUclRegs] = await Promise.all([
      UclMatch.find({ season }).sort({ stage: 1, round: 1, slot: 1, leg: 1, matchNo: 1 }).lean(),
      UclRegistration.find({ season }).sort({ createdAt: 1 }).lean(),
    ]);
    const uclRegMap = new Map(allUclRegs.map((r) => [r.telegramId, r]));
    const ids = [...new Set(ms.flatMap((m) => [m.home, m.away]).concat(st.participants).concat(allUclRegs.map((r) => r.telegramId)))];
    const { ref, label, names } = await buildRefHelper(ids);
    const league = ms.filter((m) => m.stage === 'league');
    const sched = buildRoundSchedules(st.gamesPerPlayer, st.startAt, st.roundDays, new Date(), league, st.deadlineTime);
    const roundMap = new Map(sched.rounds.map((r) => [r.round, r]));
    const standingRows = standings(st.participants, league);
    const direct = st.directAdvance || st.knockoutSize || 0;
    const playin = st.playoffAdvance || 0;

    // Aktiv tur uchun markaziy uchrashuv kartasi (2-turdan boshlab)
    let centralMatch = null;
    if (st.phase === 'league' && sched.activeRound >= 2 && sched.activeRound <= (st.gamesPerPlayer || 0)) {
      const rMs = league.filter((m) => m.round === sched.activeRound);
      const pinnedId = st.centralByRound?.[String(sched.activeRound)];
      let picked = null;
      if (pinnedId) {
        const tm = rMs.find((m) => String(m._id) === String(pinnedId));
        if (tm) {
          const posOf = new Map(standingRows.map((r, i) => [r.id, i + 1]));
          const rowOf = new Map(standingRows.map((r) => [r.id, r]));
          picked = { match: tm, homeRow: rowOf.get(tm.home), awayRow: rowOf.get(tm.away), homePos: posOf.get(tm.home) || 1, awayPos: posOf.get(tm.away) || 2, reason: 'topClash' };
        }
      }
      if (!picked) picked = pickCentralMatch(rMs, standingRows, direct, playin, sched.activeRound);
      if (picked && picked.homeRow && picked.awayRow) {
        centralMatch = {
          round: sched.activeRound,
          matchNo: picked.match.matchNo || null,
          reason: picked.reason,
          reasonText: centralReasonText(picked.reason, direct, playin),
          deadline: picked.match.deadline || roundMap.get(sched.activeRound)?.deadline || null,
          hg: picked.match.hg,
          ag: picked.match.ag,
          status: picked.match.status || 'scheduled',
          homeRef: ref(picked.match.home),
          awayRef: ref(picked.match.away),
          homePos: picked.homePos,
          awayPos: picked.awayPos,
          homeStats: picked.homeRow,
          awayStats: picked.awayRow,
        };
      }
    }

    const mineRaw = ms.filter((m) => m.home === req.u.id || m.away === req.u.id);
    const unreadAgg = mineRaw.length
      ? await ChatMessage.aggregate([
          { $match: { kind: 'ucl', key: { $in: mineRaw.map((m) => String(m._id)) }, readBy: { $ne: req.u.id } } },
          { $group: { _id: '$key', n: { $sum: 1 } } },
        ])
      : [];
    const unreadMap = new Map(unreadAgg.map((x) => [x._id, x.n]));

    const mine = mineRaw.map((m) => {
      const opp = m.home === req.u.id ? m.away : m.home;
      const rInfo = roundMap.get(m.round);
      const status = m.status || (m.hg != null && m.ag != null ? 'confirmed' : 'scheduled');
      const rSt = m.stage === 'league' ? (rInfo?.status || 'open') : (st.stage === m.stage ? 'open' : 'closed');
      const openForPlay = rSt === 'open';
      const byMe = m.reportedBy === req.u.id;
      const oppRef = ref(opp);
      return {
        id: String(m._id), stage: m.stage, round: m.round, leg: m.leg || 1, matchNo: m.matchNo, mine: m.home === req.u.id,
        opponent: label(opp), opponentRef: oppRef, myRef: ref(req.u.id),
        hg: m.hg, ag: m.ag,
        penH: m.penH ?? null, penA: m.penA ?? null,
        allowPen: allowsPenalties(m.stage, m.leg || 1, st.knockoutLegs),
        allowDraw: allowsDraw(m.stage, m.leg || 1, st.knockoutLegs),
        status, byMe, needsAdmin: !!m.needsAdmin,
        unread: unreadMap.get(String(m._id)) || 0,
        opensAt: m.opensAt || rInfo?.opensAt || null,
        deadline: m.deadline || rInfo?.deadline || null,
        roundStatus: rSt,
        canReport: openForPlay && (status === 'scheduled' || (status === 'pending' && byMe)),
        canConfirm: openForPlay && status === 'pending' && !byMe && !m.needsAdmin,
        canReject: openForPlay && status === 'pending' && !byMe,
      };
    });

    const myUcl = uclRegMap.get(req.u.id);
    const myReg = myUcl ? {
      country: myUcl.country || EFL.byId[myUcl.league]?.country || '',
      league: myUcl.league, club: myUcl.club,
      leagueName: EFL.byId[myUcl.league]?.name || myUcl.league,
      clubName: EFL.clubName(myUcl.league, myUcl.club),
    } : null;

    const final3Ms = ms.filter((m) => m.stage === 'final3');
    const final3Ids = [...new Set(final3Ms.flatMap((m) => [m.home, m.away]))];
    const finalStandings = final3Ids.length ? standings(final3Ids, final3Ms).map((r) => ({ ...r, name: label(r.id), ref: ref(r.id) })) : [];

    // Live tab uchun joriy ochiq tur (yoki bosqich) dagi barcha uchrashuvlar
    let liveRaw = [];
    if (st.phase === 'league') {
      if (sched.activeRound >= 1 && sched.activeRound <= (st.gamesPerPlayer || 0)) {
        liveRaw = league.filter((m) => m.round === sched.activeRound);
      }
    } else if (st.phase === 'playin' || st.phase === 'knockout') {
      liveRaw = ms.filter((m) => m.stage === st.stage);
    } else if (st.phase === 'finished' && st.stage) {
      liveRaw = ms.filter((m) => m.stage === st.stage);
    }
    const liveMatches = liveRaw.map((m) => ({
      id: String(m._id),
      stage: m.stage,
      round: m.round,
      slot: m.slot,
      leg: m.leg || 1,
      matchNo: m.matchNo,
      isCentral: !!m.isCentral,
      homeRef: ref(m.home),
      awayRef: ref(m.away),
      hg: m.hg,
      ag: m.ag,
      penH: m.penH ?? null,
      penA: m.penA ?? null,
      status: m.status || (m.hg != null && m.ag != null ? 'confirmed' : 'scheduled'),
      needsAdmin: !!m.needsAdmin,
      isMine: m.home === req.u.id || m.away === req.u.id,
      deadline: m.deadline || roundMap.get(m.round)?.deadline || null,
    }));

    res.json({
      groupOk: true, groupRequired: !!g.required, groupUrl: g.url || '',
      isAdmin: !!(Array.isArray(admins) && admins.includes(req.u.id)),
      phase: st.phase, stage: st.stage,
      gamesPerPlayer: st.gamesPerPlayer || 0,
      directAdvance: direct, playoffAdvance: playin,
      knockoutSize: st.knockoutSize || 0, knockoutLegs: st.knockoutLegs || 1,
      startAt: st.startAt ? new Date(st.startAt).toISOString() : null,
      deadlineTime: st.deadlineTime || null,
      roundDays: st.roundDays || 1,
      activeRound: sched.activeRound,
      roundSchedules: sched.rounds,
      centralMatch,
      regOpen: st.phase === 'setup',
      regCount: allUclRegs.length,
      myReg,
      taken: allUclRegs.map((r) => ({ league: r.league, club: r.club })),
      registered: allUclRegs.map((r) => {
        const rr = ref(r.telegramId);
        return {
          country: rr.country || r.country || EFL.byId[r.league]?.country || '',
          league: r.league, clubId: r.club,
          club: rr.club,
          leagueName: rr.leagueName || EFL.byId[r.league]?.name || r.league,
          user: rr.user || names.get(r.telegramId) || '',
          firstName: rr.firstName || '',
          tg: rr.tg || '',
          isMe: r.telegramId === req.u.id,
        };
      }),
      champion: st.champion ? label(st.champion) : null,
      championRef: st.champion ? ref(st.champion) : null,
      standings: standingRows.map((r) => ({ ...r, name: label(r.id), ref: ref(r.id) })),
      finalStandings,
      liveMatches,
      knockout: ms.filter((m) => m.stage !== 'league').map((m) => ({
        id: String(m._id), stage: m.stage, slot: m.slot, leg: m.leg || 1,
        home: label(m.home), away: label(m.away),
        homeRef: ref(m.home), awayRef: ref(m.away),
        hg: m.hg, ag: m.ag,
        penH: m.penH ?? null, penA: m.penA ?? null,
        status: m.status || (m.hg != null && m.ag != null ? 'confirmed' : 'scheduled'),
      })),
      mine,
    });
  }));

  return { tick, postCentralMatchForRound };
}

module.exports = {
  mount, standings, leagueDone, knockoutPairs, winnerOf, tieWinner, bracketPairs, knockoutStages,
  validEuroClub, isPowerOfTwo, isThreeBracket, nextPowerOfTwo, allowsPenalties, allowsDraw, parseTashkentDate, parseDeadlineTime, tashkentDayDeadlineMs, fmtTashkent, validateFormat,
  generateLeagueFixtures, buildRoundSchedules, buildPlayinPairs, buildKnockoutFromSeeds,
  pickCentralMatch, formatCentralMatchPost, formatRoundSummaryPost, computeH2H,
};
