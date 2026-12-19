'use strict';

// Chempionlar ligasi: markaziy uchrashuv uchun SVG → PNG poster generator.
// `sharp` o'rnatilgan bo'lsa haqiqiy PNG rasm (klub logotiplari bilan) qaytaradi;
// o'rnatilmagan bo'lsa null qaytaradi va lib/ucl.js HTML matnli post yuboradi.
const fs = require('node:fs');
const path = require('node:path');

let sharp = null;
try { sharp = require('sharp'); } catch (_) { sharp = null; }

const IMG_MAP_PATH = path.join(__dirname, '..', 'webapp', 'img-map.js');
const CARDS_DIR = path.join(__dirname, '..', 'webapp', 'cards');

let clubRelMap = null;
function loadClubRelMap() {
  if (clubRelMap) return clubRelMap;
  clubRelMap = {};
  try {
    const src = fs.readFileSync(IMG_MAP_PATH, 'utf8');
    const m = src.match(/window\.EFL_IMG\s*=\s*(\{[\s\S]*?\n\});/);
    if (m) {
      const data = JSON.parse(m[1]);
      clubRelMap = data.clubs || {};
    }
  } catch (_) { /* rasm xaritasi topilmasa — bosh harf */ }
  return clubRelMap;
}

const escXml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function clubDataUri(leagueId, clubId) {
  if (!leagueId || !clubId) return '';
  try {
    const map = loadClubRelMap();
    const rel = map[`${leagueId}/${clubId}`];
    const candidates = [
      rel && path.join(CARDS_DIR, decodeURIComponent(rel)),
      path.join(CARDS_DIR, 'clubs', `${clubId}.png`),
    ].filter(Boolean);
    for (const file of candidates) {
      if (fs.existsSync(file)) {
        const ext = path.extname(file).toLowerCase();
        const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
        return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
      }
    }
  } catch (_) { /* ignore */ }
  return '';
}

function formColor(ch) {
  return ch === 'G' ? '#22c55e' : ch === 'D' ? '#f59e0b' : '#ef4444';
}

function buildCentralSvg({ round, picked, homeRef, awayRef, deadlineText, reasonText, matchNo }) {
  const { homeRow: h = {}, awayRow: a = {}, homePos: hp = 1, awayPos: ap = 2 } = picked || {};
  const hLogo = clubDataUri(homeRef?.league, homeRef?.clubId);
  const aLogo = clubDataUri(awayRef?.league, awayRef?.clubId);

  const logoBlock = (uri, name, cx, cy) => {
    const letter = escXml((name || '?')[0].toUpperCase());
    if (uri) {
      return `<circle cx="${cx}" cy="${cy}" r="88" fill="rgba(255,255,255,0.06)" stroke="rgba(63,216,255,0.45)" stroke-width="2.5"/>
        <image href="${uri}" x="${cx - 64}" y="${cy - 64}" width="128" height="128" preserveAspectRatio="xMidYMid meet"/>`;
    }
    return `<circle cx="${cx}" cy="${cy}" r="88" fill="#182a52" stroke="rgba(63,216,255,0.5)" stroke-width="2.5"/>
      <text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="#cfe9ff" font-size="62" font-weight="700" font-family="Arial,sans-serif">${letter}</text>`;
  };

  const formRow = (form = [], cx, y) => {
    const items = form.slice(-5);
    if (!items.length) return '';
    const w = 26, gap = 6;
    const total = items.length * w + (items.length - 1) * gap;
    const sx = cx - total / 2;
    return items.map((ch, i) => {
      const x = sx + i * (w + gap);
      return `<rect x="${x}" y="${y}" width="${w}" height="24" rx="6" fill="${formColor(ch)}" fill-opacity="0.92"/>
        <text x="${x + w / 2}" y="${y + 17}" text-anchor="middle" fill="#071220" font-size="13" font-weight="800" font-family="Arial,sans-serif">${escXml(ch)}</text>`;
    }).join('');
  };

  const gdTxt = (r) => {
    const g = (r.gf || 0) - (r.ga || 0);
    return g > 0 ? `+${g}` : String(g);
  };
  const hClub = escXml((homeRef?.club || homeRef?.name || '—').slice(0, 22));
  const aClub = escXml((awayRef?.club || awayRef?.name || '—').slice(0, 22));
  const hUser = escXml((homeRef?.user || '').slice(0, 20));
  const aUser = escXml((awayRef?.user || '').slice(0, 20));
  const rText = escXml(reasonText || "Turning markaziy uchrashuvi");
  const dlText = escXml(deadlineText ? `Dedlayn: ${deadlineText} (Toshkent)` : '');
  const tagTxt = escXml(`${round}-TURNING MARKAZIY UCHRASHUVI${matchNo ? ' · #' + matchNo : ''}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#060d20"/>
        <stop offset="50%" stop-color="#0d1e48"/>
        <stop offset="100%" stop-color="#1a1144"/>
      </linearGradient>
      <radialGradient id="glowL" cx="22%" cy="48%" r="36%">
        <stop offset="0%" stop-color="#3fd8ff" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#3fd8ff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glowR" cx="78%" cy="48%" r="36%">
        <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="pill" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#3fd8ff"/>
        <stop offset="100%" stop-color="#8b5cf6"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <rect width="1200" height="630" fill="url(#glowL)"/>
    <rect width="1200" height="630" fill="url(#glowR)"/>
    <rect x="28" y="28" width="1144" height="574" rx="28" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>

    <rect x="330" y="54" width="540" height="44" rx="22" fill="url(#pill)"/>
    <text x="600" y="83" text-anchor="middle" fill="#061224" font-size="21" font-weight="800" letter-spacing="1.5" font-family="Arial,sans-serif">${tagTxt}</text>

    <text x="600" y="132" text-anchor="middle" fill="#9fdcff" font-size="16" font-weight="600" letter-spacing="3" font-family="Arial,sans-serif">UEFA CHAMPIONS LEAGUE · EFOOTBALL</text>

    ${logoBlock(hLogo, homeRef?.club, 270, 275)}
    ${logoBlock(aLogo, awayRef?.club, 930, 275)}

    <circle cx="600" cy="275" r="56" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
    <text x="600" y="292" text-anchor="middle" fill="#ffffff" font-size="44" font-weight="900" font-family="Arial,sans-serif">VS</text>

    <text x="270" y="408" text-anchor="middle" fill="#ffffff" font-size="30" font-weight="800" font-family="Arial,sans-serif">${hClub}</text>
    <text x="270" y="436" text-anchor="middle" fill="#9fdcff" font-size="18" font-family="Arial,sans-serif">${hUser}</text>
    <text x="270" y="468" text-anchor="middle" fill="#e2eeff" font-size="17" font-weight="600" font-family="Arial,sans-serif">#${hp} · ${h.pts || 0} ochko · ${h.w || 0}G ${h.d || 0}D ${h.l || 0}M (${gdTxt(h)})</text>
    ${formRow(h.form || [], 270, 484)}

    <text x="930" y="408" text-anchor="middle" fill="#ffffff" font-size="30" font-weight="800" font-family="Arial,sans-serif">${aClub}</text>
    <text x="930" y="436" text-anchor="middle" fill="#c4b5fd" font-size="18" font-family="Arial,sans-serif">${aUser}</text>
    <text x="930" y="468" text-anchor="middle" fill="#e2eeff" font-size="17" font-weight="600" font-family="Arial,sans-serif">#${ap} · ${a.pts || 0} ochko · ${a.w || 0}G ${a.d || 0}D ${a.l || 0}M (${gdTxt(a)})</text>
    ${formRow(a.form || [], 930, 484)}

    <line x1="90" y1="532" x2="1110" y2="532" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
    <text x="600" y="562" text-anchor="middle" fill="#fde68a" font-size="19" font-weight="700" font-family="Arial,sans-serif">${rText}</text>
    <text x="600" y="588" text-anchor="middle" fill="rgba(214,228,255,0.8)" font-size="15" font-family="Arial,sans-serif">${dlText}</text>
  </svg>`;
}

async function renderCentralPoster(opts) {
  const svg = buildCentralSvg(opts);
  if (!sharp) return null;
  try {
    return await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  } catch (e) {
    console.error('UCL poster render:', e.message);
    return null;
  }
}

module.exports = { renderCentralPoster, buildCentralSvg, hasSharp: () => !!sharp };
