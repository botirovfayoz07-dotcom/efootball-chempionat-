// Chempionlar ligasi (UCL) — Yevropa klublari bilan ro'yxatdan o'tish, jadval, pley-off, o'z o'yinlari
window.UclView = (() => {
  const T = {
    uz: {
      title: 'Chempionlar ligasi', season: 'Mavsum',
      backHome: 'Bosh sahifa', backCountries: 'Davlatlar',
      phase: { setup: "Ro'yxatdan o'tish", league: 'Lig bosqichi', knockout: 'Pley-off', finished: 'Tugagan' },
      stage: { league: 'Lig bosqichi', qf: 'Chorak final', sf: 'Yarim final', final: 'Final' },
      champion: 'Chempion', standings: 'Lig jadvali', knockout: 'Pley-off', mine: "Mening o'yinlarim", none: "Hali o'yin yo'q",
      notStarted: 'Turnir hali boshlanmagan', err: "Yuklab bo'lmadi", cols: { p: 'O', w: 'G', d: 'D', l: 'M', gd: 'Farq', pts: 'Ball' },
      vs: 'VS', pending: 'kutilmoqda', qualified: "Pley-offga o'tadi",
      regTitle: "Ro'yxatdan o'tish", regSub: "Yevropa davlatini tanlang, so'ng liga ichidagi klubingizni bosing",
      euCountries: 'Yevropa davlatlari', leaguesWord: 'liga', clubsWord: 'klub', freeWord: 'bo\'sh',
      taken: 'Band', pickClub: 'Klubni tanlang', register: "Ro'yxatdan o'tish", registering: 'Saqlanmoqda…',
      regOk: "Chempionlar ligasiga ro'yxatdan o'tdingiz ✅",
      myClub: 'Sizning klubingiz', waitStart: "Turnir boshlanishi kutilmoqda. Admin qura tashlaganda o'yinlaringiz shu yerda chiqadi.",
      changeClub: "Klubni o'zgartirish", leaveConfirm: "Tanlangan klubdan voz kechib boshqa klub tanlaysizmi?",
      leftOk: "Klub bekor qilindi. Yangi klub tanlang.",
      regPlayers: "Ro'yxatdan o'tgan klublar", noRegs: "Hali hech kim ro'yxatdan o'tmagan",
      regFull: "Joylar to'lgan", regClosed: "Ro'yxatdan o'tish yopilgan",
      already: "Siz allaqachon ro'yxatdan o'tgansiz", takenErr: 'Bu klub allaqachon band qilingan',
      badClub: "Noto'g'ri klub tanlandi", fullErr: "Ishtirokchilar soni to'lgan", fail: "Xatolik, qayta urinib ko'ring",
      meTag: 'Siz',
    },
    en: {
      title: 'Champions League', season: 'Season',
      backHome: 'Home', backCountries: 'Countries',
      phase: { setup: 'Registration', league: 'League phase', knockout: 'Knockout', finished: 'Finished' },
      stage: { league: 'League phase', qf: 'Quarter-finals', sf: 'Semi-finals', final: 'Final' },
      champion: 'Champion', standings: 'League table', knockout: 'Knockout', mine: 'My matches', none: 'No matches yet',
      notStarted: 'The tournament has not started', err: 'Could not load', cols: { p: 'P', w: 'W', d: 'D', l: 'L', gd: 'GD', pts: 'Pts' },
      vs: 'VS', pending: 'pending', qualified: 'Advances to knockout',
      regTitle: 'Registration', regSub: 'Choose a European country, then pick your club from its leagues',
      euCountries: 'European countries', leaguesWord: 'leagues', clubsWord: 'clubs', freeWord: 'free',
      taken: 'Taken', pickClub: 'Select a club', register: 'Sign up', registering: 'Saving…',
      regOk: 'Registered for the Champions League ✅',
      myClub: 'Your club', waitStart: 'Waiting for the tournament draw. Your matches will appear here once it starts.',
      changeClub: 'Change club', leaveConfirm: 'Leave this club and pick another one?',
      leftOk: 'Club released. Pick a new club.',
      regPlayers: 'Registered clubs', noRegs: 'No clubs registered yet',
      regFull: 'Registration is full', regClosed: 'Registration is closed',
      already: 'You are already registered', takenErr: 'This club is already taken',
      badClub: 'Invalid club selected', fullErr: 'Maximum participants reached', fail: 'Error, please try again',
      meTag: 'You',
    },
    ru: {
      title: 'Лига чемпионов', season: 'Сезон',
      backHome: 'Главная', backCountries: 'Страны',
      phase: { setup: 'Регистрация', league: 'Лиговый этап', knockout: 'Плей-офф', finished: 'Завершён' },
      stage: { league: 'Лиговый этап', qf: '1/4 финала', sf: '1/2 финала', final: 'Финал' },
      champion: 'Чемпион', standings: 'Таблица лиги', knockout: 'Плей-офф', mine: 'Мои матчи', none: 'Матчей пока нет',
      notStarted: 'Турнир ещё не начался', err: 'Не удалось загрузить', cols: { p: 'И', w: 'В', d: 'Н', l: 'П', gd: 'Р', pts: 'О' },
      vs: 'VS', pending: 'ожидается', qualified: 'Выходит в плей-офф',
      regTitle: 'Регистрация', regSub: 'Выберите европейскую страну, затем клуб из её лиг',
      euCountries: 'Европейские страны', leaguesWord: 'лиги', clubsWord: 'клубов', freeWord: 'свободно',
      taken: 'Занят', pickClub: 'Выберите клуб', register: 'Зарегистрироваться', registering: 'Сохранение…',
      regOk: 'Вы зарегистрированы в Лиге чемпионов ✅',
      myClub: 'Ваш клуб', waitStart: 'Ожидается жеребьёвка турнира. Ваши матчи появятся здесь после старта.',
      changeClub: 'Сменить клуб', leaveConfirm: 'Отказаться от этого клуба и выбрать другой?',
      leftOk: 'Клуб освобождён. Выберите новый.',
      regPlayers: 'Зарегистрированные клубы', noRegs: 'Пока никто не зарегистрировался',
      regFull: 'Места заполнены', regClosed: 'Регистрация закрыта',
      already: 'Вы уже зарегистрированы', takenErr: 'Этот клуб уже занят',
      badClub: 'Выбран неверный клуб', fullErr: 'Достигнут лимит участников', fail: 'Ошибка, попробуйте ещё раз',
      meTag: 'Вы',
    },
  };

  const tg = window.Telegram?.WebApp;
  const EFL = window.EFL;
  let root = null, lang = 'uz', toastFn = () => {};
  let data = null;
  let regView = 'countries'; // 'countries' | 'country'
  let curCountry = null;
  let selClub = null; // { league, club, name, leagueName }
  let busy = false;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = () => T[lang] || T.uz;
  const confirmBox = (msg) => new Promise((res) => (tg?.showConfirm ? tg.showConfirm(msg, res) : res(window.confirm(msg))));
  const api = (path, opts = {}) => fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'x-init-data': tg?.initData || '' },
  }).then(async (r) => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) })).catch(() => ({ ok: false }));
  const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body) });

  // Faqat Yevropadagi ochiq davlatlar
  const euroCountries = () => (EFL?.COUNTRIES || []).filter((c) => c.continent === 'europe' && c.open);

  // Klub logotipi
  const crest = (ref, cls = 'uc-crest') => {
    if (!ref || !ref.league) return `<span class="${cls} uc-crest-ph">${esc((ref?.name || ref?.club || '?')[0])}</span>`;
    const cid = ref.clubId || ref.club;
    const cname = ref.clubName || ref.club || ref.name;
    return EFL?.crest ? EFL.crest(ref.league, cid, cname, cls) : `<span class="${cls} uc-crest-ph">${esc((cname || '?')[0])}</span>`;
  };
  // Liga logotipi
  const leagueLogo = (leagueId, name, cls = 'uc-lg-logo') => {
    const src = EFL?.leagueSrc ? EFL.leagueSrc(leagueId) : '';
    if (!src) return '';
    return `<img class="${cls}" src="${esc(src)}" loading="lazy" alt="${esc(name || '')}" onerror="this.style.display='none'">`;
  };
  const scoreTxt = (a, b) => (a == null || b == null ? '–' : `${a} : ${b}`);
  const stageLbl = (st) => (L().stage[st] || st);
  const takenSet = (d) => new Set((d?.taken || []).map((x) => `${x.league}/${x.club}`));

  function backBtn() {
    const t = L();
    const inCountry = data && data.phase === 'setup' && !data.myReg && regView === 'country';
    const lbl = inCountry ? t.backCountries : t.backHome;
    return `<div class="uc-topbar"><button class="back" data-uact="back"><span>‹</span> ${esc(lbl)}</button></div>`;
  }

  function hero(d) {
    const t = L();
    const yr = new Date().getFullYear();
    const countChip = d.phase === 'setup'
      ? `<span class="uc-chip uc-chip-hot">👥 ${d.regCount || 0} / ${d.participantsMax || 32}</span>`
      : '';
    return `<div class="uc-hero">
      <div class="uc-hero-top"><span class="uc-badge">${esc(t.title)}</span><span class="uc-season">${t.season} ${yr}/${String(yr + 1).slice(2)}</span></div>
      <div class="uc-hero-title">${esc(t.title)}</div>
      <div class="uc-chips">
        <span class="uc-chip">${esc(t.phase[d.phase] || '')}</span>
        ${countChip}
        ${d.stage ? `<span class="uc-chip uc-chip-hot">${esc(stageLbl(d.stage))}</span>` : ''}
      </div>
    </div>`;
  }

  function champion(d) {
    if (!d.champion || !d.championRef) return '';
    return `<div class="uc-champ">${crest(d.championRef, 'uc-crest uc-crest-lg')}
      <div><small>🏆 ${esc(L().champion)}</small><b>${esc(d.championRef.club || d.champion)}</b></div></div>`;
  }

  // ——— Registratsiya 1-qadam: faqat Yevropa davlatlari ———
  function countriesHtml(d) {
    const t = L();
    const countries = euroCountries();
    const tk = takenSet(d);
    const full = (d.regCount || 0) >= (d.participantsMax || 32);
    const cards = countries.map((c) => {
      const lgs = EFL.leaguesOf(c.id);
      const totalClubs = lgs.reduce((acc, lg) => acc + lg.clubs.length, 0);
      const takenClubs = lgs.reduce((acc, lg) => acc + lg.clubs.filter((cl) => tk.has(`${lg.id}/${cl.id}`)).length, 0);
      const freeClubs = Math.max(0, totalClubs - takenClubs);
      return `<button class="uc-country" data-ucountry="${esc(c.id)}">
        <span class="uc-cflag">${c.flag}</span>
        <span class="uc-cinfo">
          <b>${esc(c.name[lang] || c.name.uz)}</b>
          <small>${lgs.length} ${esc(t.leaguesWord)} · ${freeClubs} ${esc(t.freeWord)}</small>
        </span>
        <span class="uc-cchev">›</span>
      </button>`;
    }).join('');

    return `${backBtn()}
      ${hero(d)}
      ${full ? `<div class="uc-alert">${esc(t.regFull)}</div>` : ''}
      <section class="uc-sec">
        <h3>${esc(t.euCountries)}</h3>
        <p class="uc-sub">${esc(t.regSub)}</p>
        <div class="uc-countries">${cards}</div>
      </section>
      ${registeredListHtml(d)}`;
  }

  // ——— Registratsiya 2-qadam: davlatning barcha ligalari va klublari (logotiplari bilan) ———
  function countryClubsHtml(d) {
    const t = L();
    const c = EFL.countryById[curCountry];
    if (!c) { regView = 'countries'; return countriesHtml(d); }
    const lgs = EFL.leaguesOf(c.id);
    const tk = takenSet(d);
    const full = (d.regCount || 0) >= (d.participantsMax || 32);

    const sections = lgs.map((lg) => {
      const takenInLg = lg.clubs.filter((cl) => tk.has(`${lg.id}/${cl.id}`)).length;
      const freeInLg = Math.max(0, lg.clubs.length - takenInLg);
      const clubsGrid = lg.clubs.map((cl) => {
        const isTaken = tk.has(`${lg.id}/${cl.id}`);
        const isSel = selClub && selClub.league === lg.id && selClub.club === cl.id;
        const off = isTaken || full;
        return `<button class="uc-club${isSel ? ' sel' : ''}${off ? ' taken' : ''}"
          data-uleague="${esc(lg.id)}" data-uclub="${esc(cl.id)}" data-uname="${esc(cl.name)}" data-ulname="${esc(lg.name)}"
          ${off ? 'disabled' : ''}>
          ${EFL.crest(lg.id, cl.id, cl.name, 'uc-reg-crest')}
          <span class="uc-club-name">${esc(cl.name)}</span>
          ${isTaken ? `<i class="uc-taken-tag">${esc(t.taken)}</i>` : ''}
        </button>`;
      }).join('');

      return `<section class="uc-lg-sec">
        <div class="uc-lg-head">
          ${leagueLogo(lg.id, lg.name)}
          <div class="uc-lg-meta">
            <b>${esc(lg.name)}</b>
            <small>${freeInLg}/${lg.clubs.length} ${esc(t.freeWord)}</small>
          </div>
        </div>
        <div class="uc-clubs-grid">${clubsGrid}</div>
      </section>`;
    }).join('');

    const bar = selClub
      ? `<div class="uc-reg-bar">
          <div class="uc-reg-sel">
            ${EFL.crest(selClub.league, selClub.club, selClub.name, 'uc-crest uc-crest-sm')}
            <div class="uc-reg-sel-txt">
              <b>${esc(selClub.name)}</b>
              <small>${esc(selClub.leagueName)}</small>
            </div>
          </div>
          <button class="uc-reg-btn" data-uact="register" ${busy || full ? 'disabled' : ''}>${busy ? esc(t.registering) : esc(t.register)}</button>
        </div>`
      : `<div class="uc-reg-bar idle"><span class="uc-reg-hint">${esc(full ? t.regFull : t.pickClub)}</span></div>`;

    return `${backBtn()}
      <div class="uc-ct-head">
        <span class="uc-ct-flag">${c.flag}</span>
        <div>
          <h2>${esc(c.name[lang] || c.name.uz)}</h2>
          <small>${esc(t.regTitle)} · ${d.regCount || 0}/${d.participantsMax || 32}</small>
        </div>
      </div>
      <div class="uc-lg-list">${sections}</div>
      ${bar}`;
  }

  // ——— Ro'yxatdan o'tgan foydalanuvchining klubi (turnir boshlanishini kutish) ———
  function myRegCard(d) {
    const t = L(), mr = d.myReg;
    const ct = EFL.countryById[mr.country];
    return `<div class="uc-myreg">
      <div class="uc-myreg-top">
        <span class="uc-myreg-lbl">${esc(t.myClub)}</span>
        ${ct ? `<span class="uc-myreg-ct">${ct.flag} ${esc(ct.name[lang] || ct.name.uz)}</span>` : ''}
      </div>
      <div class="uc-myreg-body">
        ${crest({ league: mr.league, clubId: mr.club, club: mr.clubName }, 'uc-crest uc-crest-lg')}
        <div class="uc-myreg-info">
          <b>${esc(mr.clubName)}</b>
          <span class="uc-myreg-lg">${leagueLogo(mr.league, mr.leagueName, 'uc-lg-mini')}<span>${esc(mr.leagueName)}</span></span>
        </div>
      </div>
      <p class="uc-myreg-note">${esc(t.waitStart)}</p>
      <button class="uc-leave-btn" data-uact="leave" ${busy ? 'disabled' : ''}>${esc(t.changeClub)}</button>
    </div>`;
  }

  function registeredListHtml(d) {
    const t = L(), list = d.registered || [];
    if (!list.length) return '';
    return `<section class="uc-sec">
      <h3>${esc(t.regPlayers)} (${list.length})</h3>
      <div class="uc-reg-list">
        ${list.map((r) => `<div class="uc-reg-item${r.isMe ? ' me' : ''}">
          ${crest(r, 'uc-crest uc-crest-sm')}
          <div class="uc-reg-item-txt">
            <b>${esc(r.club)}${r.isMe ? ` <i>${esc(t.meTag)}</i>` : ''}</b>
            <small>${esc(r.leagueName)}${r.user ? ` · ${esc(r.user)}` : ''}</small>
          </div>
        </div>`).join('')}
      </div>
    </section>`;
  }

  function myCards(d) {
    const t = L(), list = d.mine || [];
    if (!list.length) return `<p class="uc-empty">${esc(t.none)}</p>`;
    return list.map((m) => {
      const me = m.myRef, op = m.opponentRef;
      const sc = m.hg != null && m.ag != null ? scoreTxt(m.mine ? m.hg : m.ag, m.mine ? m.ag : m.hg) : t.vs;
      const won = m.hg != null && m.ag != null && (m.mine ? m.hg > m.ag : m.ag > m.hg);
      const lost = m.hg != null && m.ag != null && (m.mine ? m.hg < m.ag : m.ag < m.hg);
      return `<div class="uc-match ${won ? 'won' : lost ? 'lost' : ''}">
        <div class="uc-match-tag">${esc(stageLbl(m.stage))}${m.matchNo ? ` · #${m.matchNo}` : ''}</div>
        <div class="uc-match-row">
          <div class="uc-side">${crest(me)}<b>${esc(me?.club || '')}</b><small>${esc(me?.user || '')}</small></div>
          <div class="uc-score ${m.hg != null ? '' : 'uc-vs'}">${esc(sc)}</div>
          <div class="uc-side">${crest(op)}<b>${esc(op?.club || '')}</b><small>${esc(op?.user || '')}</small></div>
        </div></div>`;
    }).join('');
  }

  function table(d) {
    const t = L(), c = t.cols, k = d.knockoutSize || 0, rows = d.standings || [];
    if (!rows.length) return '';
    return `<div class="uc-table-wrap"><table class="uc-table">
      <thead><tr><th>#</th><th class="l">${esc(t.standings)}</th><th>${c.p}</th><th>${c.w}</th><th>${c.d}</th><th>${c.l}</th><th>${c.gd}</th><th>${c.pts}</th></tr></thead>
      <tbody>${rows.map((r, i) => {
        const q = d.phase !== 'setup' && i < k;
        const gd = r.gf - r.ga;
        return `<tr class="${q ? 'q' : ''}"><td class="pos">${i + 1}</td>
          <td class="l"><div class="uc-trow">${crest(r.ref, 'uc-crest uc-crest-sm')}<span>${esc(r.name)}</span></div></td>
          <td>${r.w + r.d + r.l}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
          <td class="${gd > 0 ? 'pos-gd' : gd < 0 ? 'neg-gd' : ''}">${gd > 0 ? '+' + gd : gd}</td>
          <td class="pts">${r.pts}</td></tr>`;
      }).join('')}</tbody></table></div>
      ${k ? `<p class="uc-legend"><i></i>${esc(t.qualified)} (${k})</p>` : ''}`;
  }

  function bracket(d) {
    const stages = ['qf', 'sf', 'final'], ko = d.knockout || [];
    const cols = stages.map((st) => {
      const ms = ko.filter((m) => m.stage === st);
      if (!ms.length) return '';
      return `<div class="uc-col"><div class="uc-col-h">${esc(stageLbl(st))}</div>${ms.map((m) => `
        <div class="uc-ko">
          <div class="uc-ko-team ${m.hg != null && m.ag != null && m.hg > m.ag ? 'w' : ''}">${crest(m.homeRef, 'uc-crest uc-crest-sm')}<span>${esc(m.homeRef?.club || m.home)}</span><b>${m.hg ?? '–'}</b></div>
          <div class="uc-ko-team ${m.hg != null && m.ag != null && m.ag > m.hg ? 'w' : ''}">${crest(m.awayRef, 'uc-crest uc-crest-sm')}<span>${esc(m.awayRef?.club || m.away)}</span><b>${m.ag ?? '–'}</b></div>
        </div>`).join('')}</div>`;
    }).join('');
    return cols ? `<div class="uc-bracket">${cols}</div>` : '';
  }

  function render() {
    if (!root || !data) return;
    const t = L(), d = data;
    if (d.phase === 'setup') {
      if (d.myReg) {
        root.innerHTML = `<div class="uc-wrap">${backBtn()}${hero(d)}${myRegCard(d)}${registeredListHtml(d)}</div>`;
      } else if (regView === 'country' && curCountry) {
        root.innerHTML = `<div class="uc-wrap uc-has-bar">${countryClubsHtml(d)}</div>`;
      } else {
        root.innerHTML = `<div class="uc-wrap">${countriesHtml(d)}</div>`;
      }
      return;
    }
    root.innerHTML = `<div class="uc-wrap">
      ${backBtn()}
      ${hero(d)}
      ${champion(d)}
      <section class="uc-sec"><h3>${esc(t.mine)}</h3><div class="uc-mine">${myCards(d)}</div></section>
      <section class="uc-sec"><h3>${esc(t.standings)}</h3>${table(d)}</section>
      ${(d.knockout || []).length ? `<section class="uc-sec"><h3>${esc(t.knockout)}</h3>${bracket(d)}</section>` : ''}
    </div>`;
  }

  async function doRegister() {
    if (!selClub || busy) return;
    busy = true;
    render();
    const r = await post('/api/ucl/register', { league: selClub.league, club: selClub.club });
    busy = false;
    const t = L();
    if (r.ok) {
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(t.regOk);
      selClub = null;
      regView = 'countries';
      curCountry = null;
      window.scrollTo(0, 0);
    } else {
      const map = { already: t.already, taken: t.takenErr, badClub: t.badClub, full: t.fullErr, regClosed: t.regClosed };
      toastFn(map[r.error] || t.fail);
    }
    await load();
  }

  async function doLeave() {
    if (busy) return;
    const t = L();
    if (!(await confirmBox(t.leaveConfirm))) return;
    busy = true;
    render();
    const r = await post('/api/ucl/leave', {});
    busy = false;
    if (r.ok) {
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(t.leftOk);
      selClub = null;
      regView = 'countries';
      curCountry = null;
      window.scrollTo(0, 0);
    } else {
      toastFn(r.error === 'regClosed' ? t.regClosed : t.fail);
    }
    await load();
  }

  function goBack() {
    if (data && data.phase === 'setup' && !data.myReg && regView === 'country') {
      regView = 'countries';
      curCountry = null;
      selClub = null;
      window.scrollTo(0, 0);
      render();
      return true;
    }
    return false;
  }

  function bind() {
    if (!root || root.dataset.bound === '1') return;
    root.dataset.bound = '1';
    root.addEventListener('click', (e) => {
      const actEl = e.target.closest('[data-uact]');
      if (actEl) {
        const a = actEl.dataset.uact;
        if (a === 'back') {
          if (!goBack()) {
            history.replaceState(null, '', location.pathname + location.search);
            window.dispatchEvent(new HashChangeEvent('hashchange'));
          }
        } else if (a === 'register') doRegister();
        else if (a === 'leave') doLeave();
        return;
      }
      const cBtn = e.target.closest('[data-ucountry]');
      if (cBtn) {
        tg?.HapticFeedback?.selectionChanged();
        curCountry = cBtn.dataset.ucountry;
        regView = 'country';
        selClub = null;
        window.scrollTo(0, 0);
        render();
        return;
      }
      const clBtn = e.target.closest('[data-uclub]');
      if (clBtn && !clBtn.disabled) {
        tg?.HapticFeedback?.selectionChanged();
        selClub = {
          league: clBtn.dataset.uleague,
          club: clBtn.dataset.uclub,
          name: clBtn.dataset.uname,
          leagueName: clBtn.dataset.ulname,
        };
        render();
      }
    });
  }

  async function load() {
    const r = await api('/api/ucl');
    if (!r.ok) {
      root.innerHTML = `<div class="uc-wrap">${backBtn()}<p class="uc-empty">${esc(L().err)}</p></div>`;
      return;
    }
    data = r;
    if (selClub && takenSet(r).has(`${selClub.league}/${selClub.club}`)) selClub = null;
    render();
  }

  function show(el, l, toast) {
    root = el; lang = l || 'uz'; toastFn = toast || toastFn;
    bind();
    root.hidden = false;
    root.innerHTML = `<div class="uc-wrap">${backBtn()}<p class="uc-empty">…</p></div>`;
    load();
  }
  function leave() {
    if (root) root.hidden = true;
    regView = 'countries';
    curCountry = null;
    selClub = null;
  }
  return { show, leave, back: goBack };
})();
