// Chempionlar ligasi (UCL) — guruh tekshiruvi, Yevropa klublari registratsiyasi, markaziy uchrashuv kartasi,
// o'yinchi hisob kiritish/tasdiqlash/e'tiroz (+skrinshot), forma belgilari, 1/2 o'yinli pley-off
window.UclView = (() => {
  const T = {
    uz: {
      title: 'Chempionlar ligasi', season: 'Mavsum',
      backHome: 'Bosh sahifa', backCountries: 'Davlatlar',
      phase: { setup: "Ro'yxatdan o'tish", league: 'Lig bosqichi', playin: "O'tish o'yini (Play-in)", knockout: 'Pley-off', finished: 'Tugagan' },
      stage: { league: 'Lig bosqichi', playin: 'Play-in', r32: '1/16 final', r16: '1/8 final', qf: 'Chorak final', sf: 'Yarim final', final: 'Final' },
      rStatus: { upcoming: 'Kutilmoqda', open: 'Ochiq', closed: 'Yopiq' },
      mStatus: { scheduled: "O'ynalmagan", pending: 'Tasdiq kutilmoqda', disputed: 'Bahsli', confirmed: 'Tasdiqlangan', adminWait: 'Admin tekshirmoqda (6+)' },
      champion: 'Chempion', standings: 'Lig jadvali', knockout: 'Play-in va Pley-off', mine: "Mening o'yinlarim", none: "Hali o'yin yo'q",
      schedule: 'Turlar jadvali (Toshkent)', roundWord: 'tur', legWord: "o'yin",
      centralTitle: 'turning markaziy uchrashuvi',
      notStarted: 'Turnir hali boshlanmagan', err: "Yuklab bo'lmadi",
      cols: { p: 'O', w: 'G', d: 'D', l: 'M', gd: 'Farq', pts: 'Ball', form: 'Forma' },
      vs: 'VS', qualified: "To'g'ridan-to'g'ri chiqadi", playinZone: "O'tish o'yini (Play-in)",
      regTitle: "Ro'yxatdan o'tish", regSub: "Yevropa davlatini tanlang, so'ng liga ichidagi klubingizni bosing",
      euCountries: 'Yevropa davlatlari', leaguesWord: 'liga', freeWord: "bo'sh", playersWord: 'ishtirokchi',
      taken: 'Band', pickClub: 'Klubni tanlang', register: "Ro'yxatdan o'tish", registering: 'Saqlanmoqda…',
      regOk: "Chempionlar ligasiga ro'yxatdan o'tdingiz ✅",
      myClub: 'Sizning klubingiz', waitStart: "Turnir boshlanishi kutilmoqda. Admin qura tashlaganda o'yinlaringiz shu yerda chiqadi.",
      changeClub: "Klubni o'zgartirish", leaveConfirm: "Tanlangan klubdan voz kechib boshqa klub tanlaysizmi?",
      leftOk: "Klub bekor qilindi. Yangi klub tanlang.",
      regPlayers: "Ro'yxatdan o'tgan klublar", regClosed: "Ro'yxatdan o'tish yopilgan",
      already: "Siz allaqachon ro'yxatdan o'tgansiz", takenErr: 'Bu klub allaqachon band qilingan',
      badClub: "Noto'g'ri klub tanlandi", fail: "Xatolik, qayta urinib ko'ring", meTag: 'Siz',
      groupTitle: "Guruhga qo'shiling",
      groupSub: "Chempionlar ligasi faqat maxsus Telegram guruh a'zolari uchun ishlaydi.",
      groupOpen: "Guruhni ochish", groupCheck: "Tekshirish",
      groupNo: "Hali guruhda emassiz. Avval guruhga kiring va qayta tekshiring.",
      roundsChip: 'tur', directChip: "to'g'ridan-to'g'ri", playinChip: 'play-in', deadlineWord: 'Dedlayn',
      twoLegs: "2 o'yinli", oneLeg: "1 o'yinli",
      btnReport: 'Hisob kiritish', btnEdit: 'Hisobni tuzatish', btnConfirm: 'Tasdiqlash', btnReject: "Yolg'on",
      btnChat: 'Chat', btnTg: 'Telegram', chatTitle: 'O\'yin chati', chatPlaceholder: 'Xabar yoki xona ID...', chatEmpty: 'Hali xabar yo\'q', chatRoom: 'Xona ID',
      repTitle: 'Hisob kiritish', rejTitle: "E'tiroz bildirish",
      myScore: 'Sizning golingiz', oppScore: 'Raqib goli',
      shotLbl: 'Skrinshot (majburiy)', shotOptLbl: 'Isbot skrinshoti (ixtiyoriy)', noteLbl: 'Izoh (ixtiyoriy)',
      send: 'Yuborish', cancel: 'Bekor qilish',
      needShot: 'Avval natija skrinshotini yuklang', badScore: "Hisobni to'g'ri kiriting",
      repOk: 'Hisob yuborildi ✅', repAdminOk: 'Katta hisob — admin tasdiqlaydi ⚠️',
      confOk: 'Hisob tasdiqlandi ✅', rejOk: "E'tiroz adminga yuborildi",
      drawErr: "Pley-offda durang bo'lmaydi", dlErr: "Bu tur dedlayni o'tgan",
      ptsWord: 'ochko',
    },
    en: {
      title: 'Champions League', season: 'Season',
      backHome: 'Home', backCountries: 'Countries',
      phase: { setup: 'Registration', league: 'League phase', playin: 'Play-in', knockout: 'Knockout', finished: 'Finished' },
      stage: { league: 'League phase', playin: 'Play-in', r32: 'Round of 32', r16: 'Round of 16', qf: 'Quarter-finals', sf: 'Semi-finals', final: 'Final' },
      rStatus: { upcoming: 'Upcoming', open: 'Open', closed: 'Closed' },
      mStatus: { scheduled: 'Not played', pending: 'Awaiting confirm', disputed: 'Disputed', confirmed: 'Confirmed', adminWait: 'Admin review (6+)' },
      champion: 'Champion', standings: 'League table', knockout: 'Play-in & Knockout', mine: 'My matches', none: 'No matches yet',
      schedule: 'Round schedule (Tashkent)', roundWord: 'round', legWord: 'leg',
      centralTitle: 'round central match',
      notStarted: 'The tournament has not started', err: 'Could not load',
      cols: { p: 'P', w: 'W', d: 'D', l: 'L', gd: 'GD', pts: 'Pts', form: 'Form' },
      vs: 'VS', qualified: 'Direct qualification', playinZone: 'Play-in round',
      regTitle: 'Registration', regSub: 'Choose a European country, then pick your club from its leagues',
      euCountries: 'European countries', leaguesWord: 'leagues', freeWord: 'free', playersWord: 'players',
      taken: 'Taken', pickClub: 'Select a club', register: 'Sign up', registering: 'Saving…',
      regOk: 'Registered for the Champions League ✅',
      myClub: 'Your club', waitStart: 'Waiting for the tournament draw. Your matches will appear here once it starts.',
      changeClub: 'Change club', leaveConfirm: 'Leave this club and pick another one?',
      leftOk: 'Club released. Pick a new club.',
      regPlayers: 'Registered clubs', regClosed: 'Registration is closed',
      already: 'You are already registered', takenErr: 'This club is already taken',
      badClub: 'Invalid club selected', fail: 'Error, please try again', meTag: 'You',
      groupTitle: 'Join the group',
      groupSub: 'Champions League is available only to members of the official Telegram group.',
      groupOpen: 'Open group', groupCheck: 'Check membership',
      groupNo: 'You are not in the group yet. Please join and check again.',
      roundsChip: 'rounds', directChip: 'direct', playinChip: 'play-in', deadlineWord: 'Deadline',
      twoLegs: '2 legs', oneLeg: '1 leg',
      btnReport: 'Enter score', btnEdit: 'Edit score', btnConfirm: 'Confirm', btnReject: 'Dispute',
      btnChat: 'Chat', btnTg: 'Telegram', chatTitle: 'Match chat', chatPlaceholder: 'Message or room ID...', chatEmpty: 'No messages yet', chatRoom: 'Room ID',
      repTitle: 'Enter score', rejTitle: 'Dispute score',
      myScore: 'Your goals', oppScore: 'Opponent goals',
      shotLbl: 'Screenshot (required)', shotOptLbl: 'Proof screenshot (optional)', noteLbl: 'Note (optional)',
      send: 'Send', cancel: 'Cancel',
      needShot: 'Please upload a screenshot first', badScore: 'Enter a valid score',
      repOk: 'Score submitted ✅', repAdminOk: 'Big score — awaiting admin ⚠️',
      confOk: 'Score confirmed ✅', rejOk: 'Dispute sent to admin',
      drawErr: 'No draws in knockout', dlErr: 'This round deadline has passed',
      ptsWord: 'pts',
    },
    ru: {
      title: 'Лига чемпионов', season: 'Сезон',
      backHome: 'Главная', backCountries: 'Страны',
      phase: { setup: 'Регистрация', league: 'Лиговый этап', playin: 'Стыковые матчи', knockout: 'Плей-офф', finished: 'Завершён' },
      stage: { league: 'Лиговый этап', playin: 'Play-in', r32: '1/16 финала', r16: '1/8 финала', qf: '1/4 финала', sf: '1/2 финала', final: 'Финал' },
      rStatus: { upcoming: 'Скоро', open: 'Открыт', closed: 'Закрыт' },
      mStatus: { scheduled: 'Не сыгран', pending: 'Ждёт подтвержд.', disputed: 'Спорный', confirmed: 'Подтверждён', adminWait: 'Проверка админа (6+)' },
      champion: 'Чемпион', standings: 'Таблица лиги', knockout: 'Play-in и плей-офф', mine: 'Мои матчи', none: 'Матчей пока нет',
      schedule: 'Расписание туров (Ташкент)', roundWord: 'тур', legWord: 'матч',
      centralTitle: 'центральный матч тура',
      notStarted: 'Турнир ещё не начался', err: 'Не удалось загрузить',
      cols: { p: 'И', w: 'В', d: 'Н', l: 'П', gd: 'Р', pts: 'О', form: 'Форма' },
      vs: 'VS', qualified: 'Прямой выход', playinZone: 'Стыковые матчи (Play-in)',
      regTitle: 'Регистрация', regSub: 'Выберите европейскую страну, затем клуб из её лиг',
      euCountries: 'Европейские страны', leaguesWord: 'лиги', freeWord: 'свободно', playersWord: 'участников',
      taken: 'Занят', pickClub: 'Выберите клуб', register: 'Зарегистрироваться', registering: 'Сохранение…',
      regOk: 'Вы зарегистрированы в Лиге чемпионов ✅',
      myClub: 'Ваш клуб', waitStart: 'Ожидается жеребьёвка турнира. Ваши матчи появятся здесь после старта.',
      changeClub: 'Сменить клуб', leaveConfirm: 'Отказаться от этого клуба и выбрать другой?',
      leftOk: 'Клуб освобождён. Выберите новый.',
      regPlayers: 'Зарегистрированные клубы', regClosed: 'Регистрация закрыта',
      already: 'Вы уже зарегистрированы', takenErr: 'Этот клуб уже занят',
      badClub: 'Выбран неверный клуб', fail: 'Ошибка, попробуйте ещё раз', meTag: 'Вы',
      groupTitle: 'Вступите в группу',
      groupSub: 'Лига чемпионов доступна только участникам Telegram-группы.',
      groupOpen: 'Открыть группу', groupCheck: 'Проверить',
      groupNo: 'Вы ещё не в группе. Вступите в неё и нажмите «Проверить».',
      roundsChip: 'туров', directChip: 'напрямую', playinChip: 'play-in', deadlineWord: 'Дедлайн',
      twoLegs: '2 матча', oneLeg: '1 матч',
      btnReport: 'Ввести счёт', btnEdit: 'Изменить счёт', btnConfirm: 'Подтвердить', btnReject: 'Спор',
      btnChat: 'Чат', btnTg: 'Telegram', chatTitle: 'Чат матча', chatPlaceholder: 'Сообщение или ID комнаты...', chatEmpty: 'Сообщений пока нет', chatRoom: 'ID комнаты',
      repTitle: 'Ввод счёта', rejTitle: 'Оспорить счёт',
      myScore: 'Ваши голы', oppScore: 'Голы соперника',
      shotLbl: 'Скриншот (обязательно)', shotOptLbl: 'Скриншот (необязательно)', noteLbl: 'Комментарий',
      send: 'Отправить', cancel: 'Отмена',
      needShot: 'Сначала загрузите скриншот результата', badScore: 'Введите корректный счёт',
      repOk: 'Счёт отправлен ✅', repAdminOk: 'Крупный счёт — проверит админ ⚠️',
      confOk: 'Счёт подтверждён ✅', rejOk: 'Спор отправлен админу',
      drawErr: 'В плей-офф нет ничьих', dlErr: 'Дедлайн тура истёк',
      ptsWord: 'очк.',
    },
  };

  const tg = window.Telegram?.WebApp;
  const EFL = window.EFL;
  let root = null, lang = 'uz', toastFn = () => {};
  let data = null;
  let regView = 'countries';
  let curCountry = null;
  let selClub = null;
  let busy = false;
  let groupMsg = '';
  let modal = null; // { kind: 'report'|'reject', id, myClub, oppClub, image: '' }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = () => T[lang] || T.uz;
  const confirmBox = (msg) => new Promise((res) => (tg?.showConfirm ? tg.showConfirm(msg, res) : res(window.confirm(msg))));
  const api = (path, opts = {}) => fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'x-init-data': tg?.initData || '' },
  }).then(async (r) => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) })).catch(() => ({ ok: false }));
  const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body) });

  const fmtTz = (iso) => {
    if (!iso) return '';
    const d = new Date(new Date(iso).getTime() + 5 * 3600 * 1000);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
  };

  const euroCountries = () => (EFL?.COUNTRIES || []).filter((c) => c.continent === 'europe' && c.open);
  const crest = (ref, cls = 'uc-crest') => {
    if (!ref || !ref.league) return `<span class="${cls} uc-crest-ph">${esc((ref?.name || ref?.club || '?')[0])}</span>`;
    const cid = ref.clubId || ref.club;
    const cname = ref.clubName || ref.club || ref.name;
    return EFL?.crest ? EFL.crest(ref.league, cid, cname, cls) : `<span class="${cls} uc-crest-ph">${esc((cname || '?')[0])}</span>`;
  };
  const leagueLogo = (leagueId, name, cls = 'uc-lg-logo') => {
    const src = EFL?.leagueSrc ? EFL.leagueSrc(leagueId) : '';
    if (!src) return '';
    return `<img class="${cls}" src="${esc(src)}" loading="lazy" alt="${esc(name || '')}" onerror="this.style.display='none'">`;
  };
  const trophyImg = (cls = 'uc-trophy-img') => (EFL?.uclTrophyHtml ? EFL.uclTrophyHtml(cls) : `<span class="${cls}-fb">🏆</span>`);
  const scoreTxt = (a, b) => (a == null || b == null ? '–' : `${a} : ${b}`);
  const stageLbl = (st) => (L().stage[st] || st);
  const takenSet = (d) => new Set((d?.taken || []).map((x) => `${x.league}/${x.club}`));
  const formHtml = (arr) => {
    const items = (arr || []).slice(-5);
    if (!items.length) return '';
    return `<span class="uc-form">${items.map((c) => `<i class="f-${c === 'G' ? 'w' : c === 'D' ? 'd' : 'l'}">${c}</i>`).join('')}</span>`;
  };

  function backBtn() {
    const t = L();
    const inCountry = data && data.groupOk !== false && data.phase === 'setup' && !data.myReg && regView === 'country';
    const lbl = inCountry ? t.backCountries : t.backHome;
    return `<div class="uc-topbar"><button class="back" data-uact="back"><span>‹</span> ${esc(lbl)}</button></div>`;
  }

  function hero(d) {
    const t = L();
    const yr = new Date().getFullYear();
    const chips = [`<span class="uc-chip">${esc(t.phase[d.phase] || '')}</span>`];
    if (d.phase === 'setup') {
      chips.push(`<span class="uc-chip uc-chip-hot">👥 ${d.regCount || 0} ${esc(t.playersWord)}</span>`);
    } else {
      if (d.gamesPerPlayer) chips.push(`<span class="uc-chip">${d.gamesPerPlayer} ${esc(t.roundsChip)}</span>`);
      if (d.directAdvance) chips.push(`<span class="uc-chip">🟢 ${d.directAdvance} ${esc(t.directChip)}</span>`);
      if (d.playoffAdvance) chips.push(`<span class="uc-chip">🟡 ${d.playoffAdvance} ${esc(t.playinChip)}</span>`);
      if (d.knockoutLegs) chips.push(`<span class="uc-chip">${d.knockoutLegs === 2 ? esc(t.twoLegs) : esc(t.oneLeg)}</span>`);
      if (d.stage) chips.push(`<span class="uc-chip uc-chip-hot">${esc(stageLbl(d.stage))}</span>`);
    }
    return `<div class="uc-hero uc-hero-with-trophy">
      <div class="uc-hero-main">
        <div class="uc-hero-top"><span class="uc-badge">${esc(t.title)}</span><span class="uc-season">${t.season} ${yr}/${String(yr + 1).slice(2)}</span></div>
        <div class="uc-hero-title">${esc(t.title)}</div>
        <div class="uc-chips">${chips.join('')}</div>
      </div>
      <div class="uc-hero-trophy">${trophyImg('uc-trophy-img')}</div>
    </div>`;
  }

  // ——— Markaziy uchrashuv kartasi (2-turdan boshlab) ———
  function centralCardHtml(d) {
    const cm = d.centralMatch;
    if (!cm) return '';
    const t = L();
    const sc = cm.hg != null && cm.ag != null ? `${cm.hg} : ${cm.ag}` : t.vs;
    return `<section class="uc-sec">
      <div class="uc-central">
        <div class="uc-central-tag">🔥 ${cm.round}-${esc(t.centralTitle)}${cm.matchNo ? ` · #${cm.matchNo}` : ''}</div>
        <div class="uc-central-row">
          <div class="uc-cside">
            ${crest(cm.homeRef, 'uc-crest uc-crest-lg')}
            <b>${esc(cm.homeRef?.club || '')}</b>
            <small>#${cm.homePos} · ${cm.homeStats?.pts || 0} ${esc(t.ptsWord)}</small>
            ${formHtml(cm.homeStats?.form)}
          </div>
          <div class="uc-central-vs">${esc(sc)}</div>
          <div class="uc-cside">
            ${crest(cm.awayRef, 'uc-crest uc-crest-lg')}
            <b>${esc(cm.awayRef?.club || '')}</b>
            <small>#${cm.awayPos} · ${cm.awayStats?.pts || 0} ${esc(t.ptsWord)}</small>
            ${formHtml(cm.awayStats?.form)}
          </div>
        </div>
        <div class="uc-central-foot">
          <span>${esc(cm.reasonText || '')}</span>
          ${cm.deadline ? `<small>⏳ ${esc(t.deadlineWord)}: ${fmtTz(cm.deadline)}</small>` : ''}
        </div>
      </div>
    </section>`;
  }

  function groupGateHtml(d) {
    const t = L();
    const openBtn = d.groupUrl
      ? `<a class="uc-grp-open" href="${esc(d.groupUrl)}" target="_blank" rel="noopener">${esc(t.groupOpen)}</a>`
      : '';
    return `${backBtn()}
      <div class="uc-hero">
        <div class="uc-hero-top"><span class="uc-badge">${esc(t.title)}</span></div>
        <div class="uc-hero-title">${esc(t.groupTitle)}</div>
        <p class="uc-grp-sub">${esc(t.groupSub)}</p>
      </div>
      <div class="uc-grp-card">
        <span class="uc-grp-ico">👥</span>
        <p>${esc(t.groupSub)}</p>
        ${openBtn}
        <button class="uc-reg-btn" data-uact="check-group" ${busy ? 'disabled' : ''}>${esc(t.groupCheck)}</button>
        ${groupMsg ? `<small class="uc-grp-msg">${esc(groupMsg)}</small>` : ''}
      </div>`;
  }

  function champion(d) {
    if (!d.champion || !d.championRef) return '';
    return `<div class="uc-champ">${crest(d.championRef, 'uc-crest uc-crest-lg')}
      <div style="flex:1;min-width:0;"><small>🏆 ${esc(L().champion)}</small><b>${esc(d.championRef.club || d.champion)}</b></div>
      <div class="uc-champ-trophy">${trophyImg('uc-trophy-sm')}</div></div>`;
  }

  function scheduleHtml(d) {
    const t = L(), rs = d.roundSchedules || [];
    if (!rs.length) return '';
    return `<section class="uc-sec">
      <h3>${esc(t.schedule)}</h3>
      <div class="uc-sched">
        ${rs.map((r) => `<div class="uc-sched-row ${esc(r.status)}">
          <div class="uc-sched-l"><b>${r.round}-${esc(t.roundWord)}</b><small>${fmtTz(r.opensAt)} → ${fmtTz(r.deadline)}</small></div>
          <span class="uc-rst ${esc(r.status)}">${r.status === 'open' ? '🟢 ' : r.status === 'closed' ? '🔒 ' : '⏳ '}${esc(t.rStatus[r.status] || r.status)}</span>
        </div>`).join('')}
      </div>
    </section>`;
  }

  function countriesHtml(d) {
    const t = L();
    const countries = euroCountries();
    const tk = takenSet(d);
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
    return `${backBtn()}${hero(d)}
      <section class="uc-sec">
        <h3>${esc(t.euCountries)}</h3>
        <p class="uc-sub">${esc(t.regSub)}</p>
        <div class="uc-countries">${cards}</div>
      </section>
      ${registeredListHtml(d)}`;
  }

  function countryClubsHtml(d) {
    const t = L();
    const c = EFL.countryById[curCountry];
    if (!c) { regView = 'countries'; return countriesHtml(d); }
    const lgs = EFL.leaguesOf(c.id);
    const tk = takenSet(d);

    const sections = lgs.map((lg) => {
      const takenInLg = lg.clubs.filter((cl) => tk.has(`${lg.id}/${cl.id}`)).length;
      const freeInLg = Math.max(0, lg.clubs.length - takenInLg);
      const clubsGrid = lg.clubs.map((cl) => {
        const isTaken = tk.has(`${lg.id}/${cl.id}`);
        const isSel = selClub && selClub.league === lg.id && selClub.club === cl.id;
        return `<button class="uc-club${isSel ? ' sel' : ''}${isTaken ? ' taken' : ''}"
          data-uleague="${esc(lg.id)}" data-uclub="${esc(cl.id)}" data-uname="${esc(cl.name)}" data-ulname="${esc(lg.name)}"
          ${isTaken ? 'disabled' : ''}>
          ${EFL.crest(lg.id, cl.id, cl.name, 'uc-reg-crest')}
          <span class="uc-club-name">${esc(cl.name)}</span>
          ${isTaken ? `<i class="uc-taken-tag">${esc(t.taken)}</i>` : ''}
        </button>`;
      }).join('');
      return `<section class="uc-lg-sec">
        <div class="uc-lg-head">
          ${leagueLogo(lg.id, lg.name)}
          <div class="uc-lg-meta"><b>${esc(lg.name)}</b><small>${freeInLg}/${lg.clubs.length} ${esc(t.freeWord)}</small></div>
        </div>
        <div class="uc-clubs-grid">${clubsGrid}</div>
      </section>`;
    }).join('');

    const bar = selClub
      ? `<div class="uc-reg-bar">
          <div class="uc-reg-sel">${EFL.crest(selClub.league, selClub.club, selClub.name, 'uc-crest uc-crest-sm')}
            <div class="uc-reg-sel-txt"><b>${esc(selClub.name)}</b><small>${esc(selClub.leagueName)}</small></div>
          </div>
          <button class="uc-reg-btn" data-uact="register" ${busy ? 'disabled' : ''}>${busy ? esc(t.registering) : esc(t.register)}</button>
        </div>`
      : `<div class="uc-reg-bar idle"><span class="uc-reg-hint">${esc(t.pickClub)}</span></div>`;

    return `${backBtn()}
      <div class="uc-ct-head"><span class="uc-ct-flag">${c.flag}</span>
        <div><h2>${esc(c.name[lang] || c.name.uz)}</h2><small>${esc(t.regTitle)} · ${d.regCount || 0} ${esc(t.playersWord)}</small></div>
      </div>
      <div class="uc-lg-list">${sections}</div>${bar}`;
  }

  function myRegCard(d) {
    const t = L(), mr = d.myReg;
    const ct = EFL.countryById[mr.country];
    return `<div class="uc-myreg">
      <div class="uc-myreg-top"><span class="uc-myreg-lbl">${esc(t.myClub)}</span>
        ${ct ? `<span class="uc-myreg-ct">${ct.flag} ${esc(ct.name[lang] || ct.name.uz)}</span>` : ''}
      </div>
      <div class="uc-myreg-body">
        ${crest({ league: mr.league, clubId: mr.club, club: mr.clubName }, 'uc-crest uc-crest-lg')}
        <div class="uc-myreg-info"><b>${esc(mr.clubName)}</b>
          <span class="uc-myreg-lg">${leagueLogo(mr.league, mr.leagueName, 'uc-lg-mini')}<span>${esc(mr.leagueName)}</span></span>
        </div>
        <div class="uc-myreg-trophy">${trophyImg('uc-trophy-reg')}</div>
      </div>
      <p class="uc-myreg-note">${esc(t.waitStart)}</p>
      <button class="uc-leave-btn" data-uact="leave" ${busy ? 'disabled' : ''}>${esc(t.changeClub)}</button>
    </div>`;
  }

  function registeredListHtml(d) {
    const t = L(), list = d.registered || [];
    if (!list.length) return '';
    return `<section class="uc-sec"><h3>${esc(t.regPlayers)} (${list.length})</h3>
      <div class="uc-reg-list">
        ${list.map((r) => `<div class="uc-reg-item${r.isMe ? ' me' : ''}">${crest(r, 'uc-crest uc-crest-sm')}
          <div class="uc-reg-item-txt"><b>${esc(r.club)}${r.isMe ? ` <i>${esc(t.meTag)}</i>` : ''}</b>
            <small>${esc(r.leagueName)}${r.user ? ` · ${esc(r.user)}` : ''}</small>
          </div></div>`).join('')}
      </div></section>`;
  }

  function myCards(d) {
    const t = L(), list = d.mine || [];
    if (!list.length) return `<p class="uc-empty">${esc(t.none)}</p>`;
    return list.map((m) => {
      const me = m.myRef, op = m.opponentRef;
      const sc = m.hg != null && m.ag != null ? scoreTxt(m.mine ? m.hg : m.ag, m.mine ? m.ag : m.hg) : t.vs;
      const isDone = m.status === 'confirmed';
      const won = isDone && m.hg != null && m.ag != null && (m.mine ? m.hg > m.ag : m.ag > m.hg);
      const lost = isDone && m.hg != null && m.ag != null && (m.mine ? m.hg < m.ag : m.ag < m.hg);
      const stKey = m.needsAdmin && m.status === 'pending' ? 'adminWait' : m.status;
      const rBadge = m.stage === 'league' && m.roundStatus
        ? ` · <span class="uc-rst-in ${esc(m.roundStatus)}">${esc(t.rStatus[m.roundStatus] || m.roundStatus)}</span>`
        : '';
      const legTxt = m.stage !== 'league' && d.knockoutLegs === 2 ? ` · ${m.leg}-${esc(t.legWord)}` : '';
      const dl = m.stage === 'league' && m.deadline ? ` · ${esc(t.deadlineWord)}: ${fmtTz(m.deadline)}` : '';
      const actions = [];
      if (m.canReport) {
        actions.push(`<button class="uc-mbtn pri" data-uact="open-report" data-mid="${esc(m.id)}">📸 ${esc(m.status === 'pending' ? t.btnEdit : t.btnReport)}</button>`);
      }
      if (m.canConfirm) {
        actions.push(`<button class="uc-mbtn ok" data-uact="confirm-match" data-mid="${esc(m.id)}">✅ ${esc(t.btnConfirm)}</button>`);
      }
      if (m.canReject) {
        actions.push(`<button class="uc-mbtn bad" data-uact="open-reject" data-mid="${esc(m.id)}">⚠️ ${esc(t.btnReject)}</button>`);
      }
      actions.push(`<button class="uc-mbtn chat" data-uact="open-chat" data-mid="${esc(m.id)}">💬 ${esc(t.btnChat)}${m.unread ? `<i class="uc-badge-n">${m.unread > 99 ? '99+' : m.unread}</i>` : ''}</button>`);
      if (op?.tg) {
        actions.push(`<a class="uc-mbtn tg" href="https://t.me/${esc(op.tg)}" target="_blank" rel="noopener">✈️ ${esc(t.btnTg)}</a>`);
      }
      return `<div class="uc-match ${won ? 'won' : lost ? 'lost' : ''}">
        <div class="uc-match-tag">${esc(stageLbl(m.stage))}${m.round ? ` · ${m.round}-${esc(t.roundWord)}` : ''}${legTxt}${m.matchNo ? ` · #${m.matchNo}` : ''}${rBadge}${dl}</div>
        <div class="uc-match-row">
          <div class="uc-side">${crest(me)}<b>${esc(me?.club || '')}</b><small>${esc(me?.user || '')}</small></div>
          <div class="uc-score ${m.hg != null ? '' : 'uc-vs'}">${esc(sc)}</div>
          <div class="uc-side">${crest(op)}<b>${esc(op?.club || '')}</b><small>${esc(op?.user || '')}</small></div>
        </div>
        <div class="uc-match-st ${esc(m.status)}">${esc(t.mStatus[stKey] || '')}</div>
        ${actions.length ? `<div class="uc-match-acts">${actions.join('')}</div>` : ''}
      </div>`;
    }).join('');
  }

  function table(d) {
    const t = L(), c = t.cols, rows = d.standings || [];
    const direct = d.directAdvance || d.knockoutSize || 0;
    const playin = d.playoffAdvance || 0;
    if (!rows.length) return '';
    return `<div class="uc-table-wrap"><table class="uc-table">
      <thead><tr><th>#</th><th class="l">${esc(t.standings)}</th><th>${c.p}</th><th>${c.w}</th><th>${c.d}</th><th>${c.l}</th><th>${c.gd}</th><th>${c.pts}</th><th>${c.form}</th></tr></thead>
      <tbody>${rows.map((r, i) => {
        const cls = d.phase !== 'setup' ? (i < direct ? 'q' : i < direct + playin ? 'pi' : '') : '';
        const gd = r.gf - r.ga;
        return `<tr class="${cls}"><td class="pos">${i + 1}</td>
          <td class="l"><div class="uc-trow">${crest(r.ref, 'uc-crest uc-crest-sm')}<span>${esc(r.name)}</span></div></td>
          <td>${r.w + r.d + r.l}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
          <td class="${gd > 0 ? 'pos-gd' : gd < 0 ? 'neg-gd' : ''}">${gd > 0 ? '+' + gd : gd}</td>
          <td class="pts">${r.pts}</td><td>${formHtml(r.form)}</td></tr>`;
      }).join('')}</tbody></table></div>
      ${direct ? `<p class="uc-legend"><i></i>${esc(t.qualified)} (1–${direct})</p>` : ''}
      ${playin ? `<p class="uc-legend pi"><i></i>${esc(t.playinZone)} (${direct + 1}–${direct + playin})</p>` : ''}`;
  }

  function bracket(d) {
    const stages = ['playin', 'r32', 'r16', 'qf', 'sf', 'final'], ko = d.knockout || [];
    const cols = stages.map((st) => {
      const ms = ko.filter((m) => m.stage === st);
      if (!ms.length) return '';
      return `<div class="uc-col"><div class="uc-col-h">${esc(stageLbl(st))}</div>${ms.map((m) => `
        <div class="uc-ko">
          ${d.knockoutLegs === 2 && st !== 'final' ? `<div class="uc-ko-leg">${m.leg}-${esc(L().legWord)}</div>` : ''}
          <div class="uc-ko-team ${m.hg != null && m.ag != null && m.hg > m.ag ? 'w' : ''}">${crest(m.homeRef, 'uc-crest uc-crest-sm')}<span>${esc(m.homeRef?.club || m.home)}</span><b>${m.hg ?? '–'}</b></div>
          <div class="uc-ko-team ${m.hg != null && m.ag != null && m.ag > m.hg ? 'w' : ''}">${crest(m.awayRef, 'uc-crest uc-crest-sm')}<span>${esc(m.awayRef?.club || m.away)}</span><b>${m.ag ?? '–'}</b></div>
        </div>`).join('')}</div>`;
    }).join('');
    return cols ? `<div class="uc-bracket">${cols}</div>` : '';
  }

  function modalHtml() {
    if (!modal) return '';
    const t = L();
    if (modal.kind === 'report') {
      return `<div class="uc-modal" id="ucModal"><div class="uc-modal-box">
        <h3>${esc(t.repTitle)}</h3>
        <div class="uc-modal-vs"><span>${esc(modal.myClub)}</span><b>VS</b><span>${esc(modal.oppClub)}</span></div>
        <div class="uc-modal-scores">
          <label>${esc(t.myScore)}<input id="ucMyG" type="number" inputmode="numeric" min="0" max="99" value="${esc(modal.my ?? '')}"></label>
          <span>:</span>
          <label>${esc(t.oppScore)}<input id="ucOppG" type="number" inputmode="numeric" min="0" max="99" value="${esc(modal.opp ?? '')}"></label>
        </div>
        <label class="uc-file-lbl">📸 ${esc(t.shotLbl)}<input id="ucShot" type="file" accept="image/*"></label>
        <div id="ucShotInfo" class="uc-shot-info">${modal.image ? '✅ Tayyor' : ''}</div>
        <div class="uc-modal-btns">
          <button class="uc-mbtn" data-uact="m-close">${esc(t.cancel)}</button>
          <button class="uc-mbtn pri" data-uact="m-send-report" ${busy ? 'disabled' : ''}>${esc(t.send)}</button>
        </div>
      </div></div>`;
    }
    if (modal.kind === 'chat') {
      const list = modal.messages || [];
      const body = modal.loading
        ? `<p class="uc-chat-empty">…</p>`
        : list.length
          ? list.map((x) => `<div class="uc-cmsg ${x.mine ? 'me' : 'op'}${x.type === 'room' ? ' room' : ''}">
              <span>${x.type === 'room' ? `🎮 ${esc(t.chatRoom)}: <b>${esc(x.text)}</b>` : esc(x.text)}</span>
              <small>${x.at ? fmtTz(x.at) : ''}</small>
            </div>`).join('')
          : `<p class="uc-chat-empty">${esc(t.chatEmpty)}</p>`;
      return `<div class="uc-modal" id="ucModal"><div class="uc-modal-box uc-chat-box">
        <div class="uc-chat-head">
          <h3>${esc(t.chatTitle)}</h3>
          <button class="uc-chat-x" data-uact="m-close" aria-label="Close">×</button>
        </div>
        <div class="uc-modal-vs"><span>${esc(modal.myClub)}</span><b>VS</b><span>${esc(modal.oppClub)}</span></div>
        <div class="uc-chat-list" id="ucChatList">${body}</div>
        <div class="uc-chat-inp">
          <input id="ucChatTxt" type="text" maxlength="1000" placeholder="${esc(t.chatPlaceholder)}">
          <button class="uc-mbtn" data-uact="m-send-chat" data-type="room" title="${esc(t.chatRoom)}" ${busy ? 'disabled' : ''}>🎮</button>
          <button class="uc-mbtn pri" data-uact="m-send-chat" data-type="text" ${busy ? 'disabled' : ''}>➤</button>
        </div>
      </div></div>`;
    }
    return `<div class="uc-modal" id="ucModal"><div class="uc-modal-box">
      <h3>${esc(t.rejTitle)}</h3>
      <div class="uc-modal-vs"><span>${esc(modal.myClub)}</span><b>VS</b><span>${esc(modal.oppClub)}</span></div>
      <label class="uc-note-lbl">${esc(t.noteLbl)}<textarea id="ucRejNote" rows="2" maxlength="300"></textarea></label>
      <label class="uc-file-lbl">📸 ${esc(t.shotOptLbl)}<input id="ucShot" type="file" accept="image/*"></label>
      <div id="ucShotInfo" class="uc-shot-info">${modal.image ? '✅ Tayyor' : ''}</div>
      <div class="uc-modal-btns">
        <button class="uc-mbtn" data-uact="m-close">${esc(t.cancel)}</button>
        <button class="uc-mbtn bad" data-uact="m-send-reject" ${busy ? 'disabled' : ''}>${esc(t.send)}</button>
      </div>
    </div></div>`;
  }

  function render() {
    if (!root || !data) return;
    const t = L(), d = data;
    if (d.groupOk === false) {
      root.innerHTML = `<div class="uc-wrap">${groupGateHtml(d)}</div>`;
      return;
    }
    if (d.phase === 'setup') {
      if (d.myReg) root.innerHTML = `<div class="uc-wrap">${backBtn()}${hero(d)}${myRegCard(d)}${registeredListHtml(d)}</div>`;
      else if (regView === 'country' && curCountry) root.innerHTML = `<div class="uc-wrap uc-has-bar">${countryClubsHtml(d)}</div>`;
      else root.innerHTML = `<div class="uc-wrap">${countriesHtml(d)}</div>`;
      return;
    }
    root.innerHTML = `<div class="uc-wrap">
      ${backBtn()}
      ${hero(d)}
      ${champion(d)}
      ${centralCardHtml(d)}
      <section class="uc-sec"><h3>${esc(t.mine)}</h3><div class="uc-mine">${myCards(d)}</div></section>
      ${scheduleHtml(d)}
      <section class="uc-sec"><h3>${esc(t.standings)}</h3>${table(d)}</section>
      ${(d.knockout || []).length ? `<section class="uc-sec"><h3>${esc(t.knockout)}</h3>${bracket(d)}</section>` : ''}
    </div>${modalHtml()}`;
  }

  function readImageAsDataUrl(file) {
    return new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result || ''));
      fr.onerror = () => res('');
      fr.readAsDataURL(file);
    });
  }

  async function doCheckGroup() {
    if (busy) return;
    busy = true; render();
    const r = await post('/api/ucl/check-group', {});
    busy = false;
    if (r.ok && r.groupOk) { groupMsg = ''; await load(); return; }
    groupMsg = L().groupNo; render();
  }

  async function doRegister() {
    if (!selClub || busy) return;
    busy = true; render();
    const r = await post('/api/ucl/register', { league: selClub.league, club: selClub.club });
    busy = false;
    const t = L();
    if (r.ok) {
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(t.regOk);
      selClub = null; regView = 'countries'; curCountry = null;
      window.scrollTo(0, 0);
    } else {
      const map = { already: t.already, taken: t.takenErr, badClub: t.badClub, regClosed: t.regClosed, notInGroup: t.groupNo };
      toastFn(map[r.error] || t.fail);
    }
    await load();
  }

  async function doLeave() {
    if (busy) return;
    const t = L();
    if (!(await confirmBox(t.leaveConfirm))) return;
    busy = true; render();
    const r = await post('/api/ucl/leave', {});
    busy = false;
    if (r.ok) {
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(t.leftOk);
      selClub = null; regView = 'countries'; curCountry = null;
      window.scrollTo(0, 0);
    } else {
      toastFn(r.error === 'regClosed' ? t.regClosed : r.error === 'notInGroup' ? t.groupNo : t.fail);
    }
    await load();
  }

  async function doSendReport() {
    if (!modal || busy) return;
    const t = L();
    const my = Number(root.querySelector('#ucMyG')?.value);
    const opp = Number(root.querySelector('#ucOppG')?.value);
    if (!Number.isInteger(my) || !Number.isInteger(opp) || my < 0 || opp < 0 || my > 99 || opp > 99) return toastFn(t.badScore);
    if (!modal.image) return toastFn(t.needShot);
    busy = true;
    const r = await post(`/api/ucl/matches/${modal.id}/report`, { my, opp, image: modal.image });
    busy = false;
    if (r.ok) {
      modal = null;
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(r.needsAdmin ? t.repAdminOk : t.repOk);
      await load();
    } else {
      toastFn(r.error === 'draw' ? t.drawErr : r.error === 'deadline' ? t.dlErr : r.error === 'needShot' ? t.needShot : t.fail);
    }
  }

  async function doSendReject() {
    if (!modal || busy) return;
    const t = L();
    const text = String(root.querySelector('#ucRejNote')?.value || '').trim();
    busy = true;
    const r = await post(`/api/ucl/matches/${modal.id}/reject`, { text, image: modal.image || '' });
    busy = false;
    if (r.ok) {
      modal = null;
      toastFn(t.rejOk);
      await load();
    } else toastFn(t.fail);
  }

  async function openChat(mid) {
    const m = (data?.mine || []).find((x) => x.id === mid);
    if (!m) return;
    modal = { kind: 'chat', id: m.id, myClub: m.myRef?.club || '', oppClub: m.opponentRef?.club || '', messages: [], loading: true };
    render();
    const r = await api(`/api/ucl/matches/${mid}/chat`);
    if (modal && modal.kind === 'chat' && modal.id === mid) {
      modal.loading = false;
      modal.messages = r.ok ? (r.messages || []) : [];
      m.unread = 0;
      render();
      const box = root.querySelector('#ucChatList');
      if (box) box.scrollTop = box.scrollHeight;
    }
  }

  async function doSendChat(type = 'text') {
    if (!modal || modal.kind !== 'chat' || busy) return;
    const inp = root.querySelector('#ucChatTxt');
    const text = String(inp?.value || '').trim();
    if (!text) return;
    busy = true;
    const r = await post(`/api/ucl/matches/${modal.id}/chat`, { text, type });
    busy = false;
    if (r.ok && r.message) {
      modal.messages = [...(modal.messages || []), r.message];
      render();
      const box = root.querySelector('#ucChatList');
      if (box) box.scrollTop = box.scrollHeight;
      root.querySelector('#ucChatTxt')?.focus();
    } else toastFn(L().fail);
  }

  async function doConfirmMatch(id) {
    if (busy) return;
    busy = true;
    const r = await post(`/api/ucl/matches/${id}/confirm`, {});
    busy = false;
    if (r.ok) {
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(L().confOk);
      await load();
    } else toastFn(L().fail);
  }

  function goBack() {
    if (modal) { modal = null; render(); return true; }
    if (data && data.groupOk !== false && data.phase === 'setup' && !data.myReg && regView === 'country') {
      regView = 'countries'; curCountry = null; selClub = null;
      window.scrollTo(0, 0); render();
      return true;
    }
    return false;
  }

  function bind() {
    if (!root || root.dataset.bound === '1') return;
    root.dataset.bound = '1';
    root.addEventListener('change', async (e) => {
      if (e.target.id === 'ucShot' && e.target.files?.[0] && modal) {
        const dataUrl = await readImageAsDataUrl(e.target.files[0]);
        modal.image = dataUrl;
        const info = root.querySelector('#ucShotInfo');
        if (info) info.textContent = dataUrl ? '✅ Yuklandi' : '';
      }
    });
    root.addEventListener('keydown', (e) => {
      if (e.target.id === 'ucChatTxt' && e.key === 'Enter') {
        e.preventDefault();
        doSendChat('text');
      }
    });
    root.addEventListener('click', (e) => {
      if (e.target.id === 'ucModal') { modal = null; render(); return; }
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
        else if (a === 'check-group') doCheckGroup();
        else if (a === 'm-close') { modal = null; render(); }
        else if (a === 'm-send-report') doSendReport();
        else if (a === 'm-send-reject') doSendReject();
        else if (a === 'm-send-chat') doSendChat(actEl.dataset.type || 'text');
        else if (a === 'open-chat') openChat(actEl.dataset.mid);
        else if (a === 'confirm-match') doConfirmMatch(actEl.dataset.mid);
        else if (a === 'open-report' || a === 'open-reject') {
          const m = (data?.mine || []).find((x) => x.id === actEl.dataset.mid);
          if (!m) return;
          modal = {
            kind: a === 'open-report' ? 'report' : 'reject',
            id: m.id,
            myClub: m.myRef?.club || '',
            oppClub: m.opponentRef?.club || '',
            my: m.hg != null ? (m.mine ? m.hg : m.ag) : '',
            opp: m.hg != null ? (m.mine ? m.ag : m.hg) : '',
            image: '',
          };
          render();
        }
        return;
      }
      const cBtn = e.target.closest('[data-ucountry]');
      if (cBtn) {
        tg?.HapticFeedback?.selectionChanged();
        curCountry = cBtn.dataset.ucountry; regView = 'country'; selClub = null;
        window.scrollTo(0, 0); render();
        return;
      }
      const clBtn = e.target.closest('[data-uclub]');
      if (clBtn && !clBtn.disabled) {
        tg?.HapticFeedback?.selectionChanged();
        selClub = {
          league: clBtn.dataset.uleague, club: clBtn.dataset.uclub,
          name: clBtn.dataset.uname, leagueName: clBtn.dataset.ulname,
        };
        render();
      }
    });
  }

  async function load() {
    const r = await api('/api/ucl');
    if (!r.ok) { root.innerHTML = `<div class="uc-wrap">${backBtn()}<p class="uc-empty">${esc(L().err)}</p></div>`; return; }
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
    regView = 'countries'; curCountry = null; selClub = null; groupMsg = ''; modal = null;
  }
  return { show, leave, back: goBack };
})();
