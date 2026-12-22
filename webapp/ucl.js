// Chempionlar ligasi (UCL) — guruh tekshiruvi, Yevropa klublari registratsiyasi, markaziy uchrashuv kartasi,
// o'yinchi hisob kiritish/tasdiqlash/e'tiroz (+skrinshot), forma belgilari, 1/2 o'yinli pley-off
window.UclView = (() => {
  const T = {
    uz: {
      title: 'Chempionlar ligasi', season: 'Mavsum',
      backHome: 'Bosh sahifa', backCountries: 'Davlatlar',
      phase: { setup: "Ro'yxatdan o'tish", league: 'Lig bosqichi', playin: "O'tish o'yini (Play-in)", knockout: 'Pley-off', finished: 'Tugagan' },
      stage: { league: 'Lig bosqichi', playin: 'Play-in', r32: '1/16 final', r24: '1/12 final (24 klub)', r16: '1/8 final', r12: '1/6 final (12 klub)', qf: 'Chorak final', qf6: 'Chorak final (6 klub)', sf: 'Yarim final', final: 'Final', final3: 'Final (3 klub — davra)' },
      rStatus: { upcoming: 'Kutilmoqda', open: 'Ochiq', closed: 'Yopiq' },
      mStatus: { scheduled: "O'ynalmagan", pending: 'Tasdiq kutilmoqda', disputed: 'Bahsli', confirmed: 'Tasdiqlangan', adminWait: 'Admin tekshirmoqda (6+)' },
      champion: 'Chempion', standings: 'Lig jadvali', final3Title: 'Final jadvali (3 klub — davra)', knockout: 'Play-in va Pley-off', mine: "Joriy tur o'yinlari", none: "Hali o'yin yo'q",
      restRound: "Bu turda siz dam olasiz (raqib yo'q).",
      allRoundsDone: "Barcha turlar yakunlandi — keyingi bosqich kutilmoqda.",
      tabGames: "O'yinlar", tabTable: 'Reyting', tabLive: 'Live', tabRules: 'Qoidalar', tabAdmin: 'Admin',
      liveTitle: "Joriy tur o'yinlari (Live)", liveEmpty: "Hozircha ochiq tur o'yinlari yo'q", liveDone: 'tasdiqlangan',
      ownerTitle: 'Klub egasi', ownerLabel: "O'yinchi", openTgDm: 'Telegramda yozish', noTgUser: "Telegram username ko'rsatilmagan",
      deciderLeg: "Hal qiluvchi 3-o'yin", penBadge: 'pen.',
      penHint: "Extra bo'lim va penalti bor (8 minut)",
      penLbl: 'Penalti hisobi (majburiy)', penMy: 'Sizning pen.', penOpp: 'Raqib pen.',
      needPen: "Hisob teng! Penalti hisobini teng bo'lmagan holda kiriting",
      leg3Created: "2 o'yin natijasi teng! Hal qiluvchi 3-o'yin tayinlandi 🔥",
      rulesTitle: 'Turnir qoidalari',
      rules: [
        { ico: '📸', title: 'Skrinshot majburiy', text: "Natija kiritishda o'yin yakunidagi skrinshotni yuklash shart. Skrinshotsiz hisob qabul qilinmaydi." },
        { ico: '⏱', title: "O'yin vaqti — 8 minut", text: "Har bir match davomiyligi 8 minut bo'lishi kerak." },
        { ico: '🟢', title: "Guruh bosqichida penalti va extra yo'q", text: "Lig bosqichida qo'shimcha (extra) bo'limlar va penaltilar o'ynalmaydi. Asosiy vaqt teng tugasa, durang sifatida kiritiladi." },
        { ico: '⚔️', title: "Pley-offda 1–2 o'yinlar", text: "Pley-offdagi dastlabki 2 ta o'yinda (uy/mehmon) ham penalti va extra bo'limlar yo'q. Agar 2 ta o'yinning umumiy gollari teng bo'lsa, 3-hal qiluvchi o'yin o'ynaladi." },
        { ico: '🔥', title: "3-hal qiluvchi o'yinda extra va penalti bor", text: "3-o'yinda extra bo'lim va penalti yoqiladi. Agar hisob teng tugasa, natija kiritishda penalti sonini ham kiritish majburiy." },
        { ico: '🏆', title: "Final (3 kishilik davra)", text: "Finalga 3 ta klub chiqqanda ular bir-biri bilan o'zaro o'ynaydi (har biri 2 ta o'yin). Final o'yinlarida ham penalti va extra yo'q — g'olib va 2-o'rin eng ko'p g'alaba/ochko, to'plar farqi, urilgan gollar va o'zaro o'yin bo'yicha aniqlanadi." },
      ],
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
      btnChat: 'Chat', btnTg: 'Telegram', chatTitle: "O'yin chati", chatPlaceholder: 'Xabar yozing…', chatEmpty: "Hozircha xabar yo'q. Birinchi bo'lib yozing 👋", chatRoom: 'Xona ID',
      roomTitle: 'eFootball xona ID si', roomPh: 'Masalan: 123456', roomBad: "Xona ID ni to'g'ri kiriting (3–24 belgi)", roomSent: 'Xona ID yuborildi ✅',
      copied: 'Nusxalandi ✅', fast: 'Sekinroq yozing 🙂', badImage: 'Rasm yaroqsiz (5 MB gacha)',
      stTyping: 'yozyapti...', stOnline: '🟢 online', stMin: (m) => `oxirgi marta ${m} daqiqa oldin`, stHr: (h) => `oxirgi marta ${h} soat oldin`, stDate: (d) => `oxirgi marta ${d}`,
      repTitle: 'Hisob kiritish', rejTitle: "E'tiroz bildirish",
      myScore: 'Sizning golingiz', oppScore: 'Raqib goli',
      shotLbl: 'Skrinshot (majburiy)', shotOptLbl: 'Isbot skrinshoti (ixtiyoriy)', noteLbl: 'Izoh (ixtiyoriy)',
      send: 'Yuborish', cancel: 'Bekor qilish',
      needShot: 'Avval natija skrinshotini yuklang', badScore: "Hisobni to'g'ri kiriting",
      repOk: 'Hisob yuborildi ✅', repAdminOk: 'Katta hisob — admin tasdiqlaydi ⚠️',
      confOk: 'Hisob tasdiqlandi ✅', rejOk: "E'tiroz adminga yuborildi",
      drawErr: "Pley-offda durang bo'lmaydi", dlErr: "Bu tur dedlayni o'tgan",
      notStartedErr: "Bu tur hali ochilmagan", lockedErr: "Bu bosqich yopilgan", goneErr: "O'yin holati o'zgargan — yangilang",
      uploadingShot: "⏳ Yuklanmoqda…", sending: "⏳ Yuborilmoqda…", shotReady: "✅ Yuklandi",
      timeoutErr: "Server javobi kechikdi — qayta urinib ko'ring",
      ptsWord: 'ochko',
    },
    en: {
      title: 'Champions League', season: 'Season',
      backHome: 'Home', backCountries: 'Countries',
      phase: { setup: 'Registration', league: 'League phase', playin: 'Play-in', knockout: 'Knockout', finished: 'Finished' },
      stage: { league: 'League phase', playin: 'Play-in', r32: 'Round of 32', r24: 'Round of 24', r16: 'Round of 16', r12: 'Round of 12', qf: 'Quarter-finals', qf6: 'Quarter-finals (6)', sf: 'Semi-finals', final: 'Final', final3: 'Final (3-team round-robin)' },
      rStatus: { upcoming: 'Upcoming', open: 'Open', closed: 'Closed' },
      mStatus: { scheduled: 'Not played', pending: 'Awaiting confirm', disputed: 'Disputed', confirmed: 'Confirmed', adminWait: 'Admin review (6+)' },
      champion: 'Champion', standings: 'League table', final3Title: 'Final table (3-team round-robin)', knockout: 'Play-in & Knockout', mine: 'Current round matches', none: 'No matches yet',
      restRound: 'You have a bye this round (no opponent).',
      allRoundsDone: 'All rounds completed — awaiting next stage.',
      tabGames: 'Matches', tabTable: 'Standings', tabLive: 'Live', tabRules: 'Rules', tabAdmin: 'Admin',
      liveTitle: 'Current round matches (Live)', liveEmpty: 'No open round matches right now', liveDone: 'confirmed',
      ownerTitle: 'Club owner', ownerLabel: 'Player', openTgDm: 'Message on Telegram', noTgUser: 'No Telegram username',
      deciderLeg: 'Decider (Game 3)', penBadge: 'pen.',
      penHint: 'Extra time & penalties ON (8 min)',
      penLbl: 'Penalty score (required)', penMy: 'Your pen.', penOpp: 'Opp. pen.',
      needPen: 'Score is tied! Enter a non-tied penalty score',
      leg3Created: '2 games tied on aggregate! Decider Game 3 created 🔥',
      rulesTitle: 'Tournament rules',
      rules: [
        { ico: '📸', title: 'Screenshot required', text: 'A screenshot is mandatory when submitting a match result.' },
        { ico: '⏱', title: 'Match length — 8 minutes', text: 'Every match must be played for 8 minutes.' },
        { ico: '🟢', title: 'No extra time / penalties in League phase', text: 'Draws stand as drawn in the league phase.' },
        { ico: '⚔️', title: 'Knockout Games 1 & 2', text: 'No extra time or penalties in Games 1 & 2. If aggregate goals are tied after 2 games, a decider Game 3 is played.' },
        { ico: '🔥', title: 'Decider Game 3 has extra time & penalties', text: 'If Game 3 ends level, you must also enter the penalty shootout score.' },
        { ico: '🏆', title: '3-team Final round-robin', text: 'When 3 clubs reach the final, they play each other in a round-robin with no extra time or penalties. Standings decide Champion and Runner-up (pts → GD → goals → H2H).' },
      ],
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
      btnChat: 'Chat', btnTg: 'Telegram', chatTitle: 'Match chat', chatPlaceholder: 'Type a message…', chatEmpty: 'No messages yet. Say hi first 👋', chatRoom: 'Room ID',
      roomTitle: 'eFootball room ID', roomPh: 'E.g. 123456', roomBad: 'Enter a valid room ID (3–24 characters)', roomSent: 'Room ID sent ✅',
      copied: 'Copied ✅', fast: 'Slow down 🙂', badImage: 'Invalid image (up to 5 MB)',
      stTyping: 'typing...', stOnline: '🟢 online', stMin: (m) => `last seen ${m} min ago`, stHr: (h) => `last seen ${h} hr ago`, stDate: (d) => `last seen ${d}`,
      repTitle: 'Enter score', rejTitle: 'Dispute score',
      myScore: 'Your goals', oppScore: 'Opponent goals',
      shotLbl: 'Screenshot (required)', shotOptLbl: 'Proof screenshot (optional)', noteLbl: 'Note (optional)',
      send: 'Send', cancel: 'Cancel',
      needShot: 'Please upload a screenshot first', badScore: 'Enter a valid score',
      repOk: 'Score submitted ✅', repAdminOk: 'Big score — awaiting admin ⚠️',
      confOk: 'Score confirmed ✅', rejOk: 'Dispute sent to admin',
      drawErr: 'No draws in knockout', dlErr: 'This round deadline has passed',
      notStartedErr: 'This round has not started yet', lockedErr: 'This stage is locked', goneErr: 'Match status changed — reload',
      uploadingShot: '⏳ Loading…', sending: '⏳ Sending…', shotReady: '✅ Loaded',
      timeoutErr: 'Server timed out — please try again',
      ptsWord: 'pts',
    },
    ru: {
      title: 'Лига чемпионов', season: 'Сезон',
      backHome: 'Главная', backCountries: 'Страны',
      phase: { setup: 'Регистрация', league: 'Лиговый этап', playin: 'Стыковые матчи', knockout: 'Плей-офф', finished: 'Завершён' },
      stage: { league: 'Лиговый этап', playin: 'Play-in', r32: '1/16 финала', r24: '1/12 финала (24)', r16: '1/8 финала', r12: '1/6 финала (12)', qf: '1/4 финала', qf6: '1/4 финала (6)', sf: '1/2 финала', final: 'Финал', final3: 'Финал (3 клуба — круг)' },
      rStatus: { upcoming: 'Скоро', open: 'Открыт', closed: 'Закрыт' },
      mStatus: { scheduled: 'Не сыгран', pending: 'Ждёт подтвержд.', disputed: 'Спорный', confirmed: 'Подтверждён', adminWait: 'Проверка админа (6+)' },
      champion: 'Чемпион', standings: 'Таблица лиги', final3Title: 'Финальная таблица (3 клуба)', knockout: 'Play-in и плей-офф', mine: 'Матчи текущего тура', none: 'Матчей пока нет',
      restRound: 'В этом туре вы отдыхаете (нет соперника).',
      allRoundsDone: 'Все туры завершены — ожидается плей-off.',
      tabGames: 'Матчи', tabTable: 'Рейтинг', tabLive: 'Live', tabRules: 'Правила', tabAdmin: 'Админ',
      liveTitle: 'Матчи текущего тура (Live)', liveEmpty: 'Сейчас нет открытых матчей', liveDone: 'подтверждено',
      ownerTitle: 'Владелец клуба', ownerLabel: 'Игрок', openTgDm: 'Написать в Telegram', noTgUser: 'Username в Telegram не указан',
      deciderLeg: 'Решающий 3-й матч', penBadge: 'пен.',
      penHint: 'Экстра-таймы и пенальти (8 мин)',
      penLbl: 'Счёт пенальти (обязательно)', penMy: 'Ваши пен.', penOpp: 'Пен. соп.',
      needPen: 'Ничья! Введите счёт пенальти (не равный)',
      leg3Created: 'Ничья по сумме 2 матчей! Назначен 3-й матч 🔥',
      rulesTitle: 'Правила турнира',
      rules: [
        { ico: '📸', title: 'Скриншот обязателен', text: 'При вводе результата обязательно загрузите скриншот матча.' },
        { ico: '⏱', title: 'Длительность матча — 8 минут', text: 'Каждый матч должен длиться 8 минут.' },
        { ico: '🟢', title: 'Без экстра и пенальти в группе', text: 'На групповом этапе нет дополнительного времени и пенальти.' },
        { ico: '⚔️', title: 'Плей-офф (1-й и 2-й матчи)', text: 'В первых 2 матчах нет экстра и пенальти. При равенстве голов по сумме назначается 3-й решающий матч.' },
        { ico: '🔥', title: '3-й матч: экстра и пенальти', text: 'В 3-м матче включены экстра-таймы и пенальти. При ничьей нужно обязательно указать счёт пенальти.' },
        { ico: '🏆', title: 'Финал (3 клуба по кругу)', text: 'Если в финале 3 клуба, они играют друг с другом без экстра и пенальти. Победитель определяется по очкам, разнице мячей, голам и личной встрече.' },
      ],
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
      btnChat: 'Чат', btnTg: 'Telegram', chatTitle: 'Чат матча', chatPlaceholder: 'Напишите сообщение…', chatEmpty: 'Сообщений пока нет. Напишите первым 👋', chatRoom: 'ID комнаты',
      roomTitle: 'ID комнаты eFootball', roomPh: 'Например: 123456', roomBad: 'Введите корректный ID комнаты (3–24 символа)', roomSent: 'ID комнаты отправлен ✅',
      copied: 'Скопировано ✅', fast: 'Не так быстро 🙂', badImage: 'Неверное изображение (до 5 МБ)',
      stTyping: 'печатает...', stOnline: '🟢 онлайн', stMin: (m) => `был(а) ${m} мин назад`, stHr: (h) => `был(а) ${h} ч назад`, stDate: (d) => `был(а) ${d}`,
      repTitle: 'Ввод счёта', rejTitle: 'Оспорить счёт',
      myScore: 'Ваши голы', oppScore: 'Голы соперника',
      shotLbl: 'Скриншот (обязательно)', shotOptLbl: 'Скриншот (необязательно)', noteLbl: 'Комментарий',
      send: 'Отправить', cancel: 'Отмена',
      needShot: 'Сначала загрузите скриншот результата', badScore: 'Введите корректный счёт',
      repOk: 'Счёт отправлен ✅', repAdminOk: 'Крупный счёт — проверит админ ⚠️',
      confOk: 'Счёт подтверждён ✅', rejOk: 'Спор отправлен админу',
      drawErr: 'В плей-офф нет ничьих', dlErr: 'Дедлайн тура истёк',
      notStartedErr: 'Этот тур ещё не открыт', lockedErr: 'Этот этап закрыт', goneErr: 'Статус матча изменился — обновите',
      uploadingShot: '⏳ Загрузка…', sending: '⏳ Отправка…', shotReady: '✅ Загружено',
      timeoutErr: 'Сервер не ответил — попробуйте ещё раз',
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
  let tab = 'games'; // 'games' | 'table' | 'live' | 'rules' | 'admin' (admin faqat adminlar uchun)
  let modal = null; // { kind: 'report'|'reject'|'owner', ... }
  let shotBusy = false;
  let loadSeq = 0;
  // Liga uslubidagi katta chat oynasi (bottom-sheet): online holat, typing, rasm yuklash, zoom, xona ID
  let chatRoot = null, chatTimer = null, chatState = null, lastTyping = 0;
  const imgCache = new Map();

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = () => T[lang] || T.uz;
  const confirmBox = (msg) => new Promise((res) => (tg?.showConfirm ? tg.showConfirm(msg, res) : res(window.confirm(msg))));
  const api = (path, opts = {}) => {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 25000) : null;
    return fetch(path, {
      cache: 'no-store',
      ...opts,
      signal: ctrl ? ctrl.signal : undefined,
      headers: { 'Content-Type': 'application/json', 'x-init-data': tg?.initData || '' },
    })
      .then(async (r) => ({ ok: r.ok, status: r.status, ...(await r.json().catch(() => ({}))) }))
      .catch((e) => ({ ok: false, status: e?.name === 'AbortError' ? 408 : 0, error: e?.name === 'AbortError' ? 'timeout' : 'network' }))
      .finally(() => { if (timer) clearTimeout(timer); });
  };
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
  const ownerAttr = (ref) => {
    const lg = ref?.league || '';
    const cl = ref?.clubId || ref?.club || '';
    return lg && cl ? ` data-uowner-lg="${esc(lg)}" data-uowner-cl="${esc(cl)}"` : '';
  };
  const tgLinkHtml = (user, tgName, cls = 'uc-tg-link') => {
    if (!user) return '';
    const uname = String(tgName || (user.startsWith('@') ? user.slice(1) : '')).replace(/^@/, '').trim();
    if (!uname) return `<small>${esc(user)}</small>`;
    return `<a class="${cls}" href="https://t.me/${esc(uname)}" data-tg="${esc(uname)}" target="_blank" rel="noopener">${esc(user)}</a>`;
  };
  function openTgUser(username) {
    const u = String(username || '').replace(/^@/, '').trim();
    if (!u) return;
    const url = 'https://t.me/' + u;
    if (tg?.openTelegramLink) tg.openTelegramLink(url);
    else window.open(url, '_blank', 'noopener');
  }
  function findOwnerInfo(lg, cl) {
    const d = data;
    if (!d) return null;
    const matchRef = (r) => r && r.league === lg && (r.clubId === cl || r.club === cl);
    let ref = null;
    let stRow = null;
    const stIdx = (d.standings || []).findIndex((x) => matchRef(x.ref));
    if (stIdx >= 0) {
      stRow = d.standings[stIdx];
      ref = stRow.ref;
    }
    if (!ref) {
      const fRow = (d.finalStandings || []).find((x) => matchRef(x.ref));
      if (fRow) { ref = fRow.ref; stRow = fRow; }
    }
    if (!ref) {
      const reg = (d.registered || []).find((x) => x.league === lg && (x.clubId === cl || x.club === cl));
      if (reg) {
        ref = { league: reg.league, leagueName: reg.leagueName, country: reg.country, clubId: reg.clubId, club: reg.club, user: reg.user, firstName: reg.firstName || '', tg: reg.tg || '' };
      }
    }
    if (!ref) {
      const pools = [
        ...(d.liveMatches || []).flatMap((m) => [m.homeRef, m.awayRef]),
        ...(d.knockout || []).flatMap((m) => [m.homeRef, m.awayRef]),
        ...(d.mine || []).flatMap((m) => [m.myRef, m.opponentRef]),
        d.centralMatch?.homeRef,
        d.centralMatch?.awayRef,
        d.championRef,
      ];
      ref = pools.find(matchRef) || null;
    }
    if (!ref) return null;
    const lgObj = EFL?.byId?.[ref.league];
    const ctObj = EFL?.countryById?.[ref.country || lgObj?.country];
    return {
      ref,
      clubName: ref.club || EFL?.clubName?.(ref.league, ref.clubId) || cl,
      leagueName: ref.leagueName || lgObj?.name || ref.league,
      countryName: ctObj ? `${ctObj.flag} ${ctObj.name[lang] || ctObj.name.uz}` : '',
      pos: stIdx >= 0 ? stIdx + 1 : null,
      stats: stRow,
    };
  }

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
          <div class="uc-cside uc-clickable"${ownerAttr(cm.homeRef)}>
            ${crest(cm.homeRef, 'uc-crest uc-crest-lg')}
            <b>${esc(cm.homeRef?.club || '')}</b>
            ${tgLinkHtml(cm.homeRef?.user, cm.homeRef?.tg)}
            <small>#${cm.homePos} · ${cm.homeStats?.pts || 0} ${esc(t.ptsWord)}</small>
            ${formHtml(cm.homeStats?.form)}
          </div>
          <div class="uc-central-vs">${esc(sc)}</div>
          <div class="uc-cside uc-clickable"${ownerAttr(cm.awayRef)}>
            ${crest(cm.awayRef, 'uc-crest uc-crest-lg')}
            <b>${esc(cm.awayRef?.club || '')}</b>
            ${tgLinkHtml(cm.awayRef?.user, cm.awayRef?.tg)}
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
    return `<div class="uc-champ uc-clickable"${ownerAttr(d.championRef)}>${crest(d.championRef, 'uc-crest uc-crest-lg')}
      <div style="flex:1;min-width:0;"><small>🏆 ${esc(L().champion)}</small><b>${esc(d.championRef.club || d.champion)}</b>${d.championRef.user ? `<div>${tgLinkHtml(d.championRef.user, d.championRef.tg)}</div>` : ''}</div>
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
        ${list.map((r) => `<div class="uc-reg-item uc-clickable${r.isMe ? ' me' : ''}"${ownerAttr(r)}>${crest(r, 'uc-crest uc-crest-sm')}
          <div class="uc-reg-item-txt"><b>${esc(r.club)}${r.isMe ? ` <i>${esc(t.meTag)}</i>` : ''}</b>
            <small>${esc(r.leagueName)}${r.user ? ` · ${tgLinkHtml(r.user, r.tg, 'uc-tg-inline')}` : ''}</small>
          </div></div>`).join('')}
      </div></section>`;
  }

  function tabsHtml() {
    const t = L();
    const isAdm = !!data?.isAdmin;
    return `<div class="uc-tabs ${isAdm ? 'uc-tabs-5' : 'uc-tabs-4'}" role="tablist">
      <button class="uc-tab${tab === 'games' ? ' on' : ''}" data-uact="tab" data-tab="games" role="tab">⚽ ${esc(t.tabGames)}</button>
      <button class="uc-tab${tab === 'table' ? ' on' : ''}" data-uact="tab" data-tab="table" role="tab">📊 ${esc(t.tabTable)}</button>
      <button class="uc-tab${tab === 'live' ? ' on' : ''}" data-uact="tab" data-tab="live" role="tab">🔴 ${esc(t.tabLive)}</button>
      <button class="uc-tab${tab === 'rules' ? ' on' : ''}" data-uact="tab" data-tab="rules" role="tab">📜 ${esc(t.tabRules)}</button>
      ${isAdm ? `<button class="uc-tab uc-tab-adm${tab === 'admin' ? ' on' : ''}" data-uact="tab" data-tab="admin" role="tab">🛠 ${esc(t.tabAdmin)}</button>` : ''}
    </div>`;
  }

  function liveHtml(d) {
    const t = L(), list = d.liveMatches || [];
    const roundBadge = d.phase === 'league' && d.activeRound >= 1 && d.activeRound <= (d.gamesPerPlayer || 0)
      ? ` · ${d.activeRound}-${esc(t.roundWord)}`
      : (d.stage ? ` · ${esc(stageLbl(d.stage))}` : '');
    const doneCnt = list.filter((m) => m.status === 'confirmed').length;
    const dl = list[0]?.deadline ? fmtTz(list[0].deadline) : '';
    const head = `<div class="uc-live-head">
      <span>🔴 ${esc(t.liveTitle)}${roundBadge}</span>
      <small>${list.length ? `${doneCnt}/${list.length} ${esc(t.liveDone)}` : ''}${dl ? ` · ⏳ ${dl}` : ''}</small>
    </div>`;
    if (!list.length) {
      return `<section class="uc-sec">${head}<p class="uc-empty">${esc(t.liveEmpty)}</p></section>`;
    }
    const cards = list.map((m) => {
      const h = m.homeRef, a = m.awayRef;
      const hasPen = m.penH != null && m.penA != null;
      const penTxt = hasPen ? ` (${t.penBadge} ${m.penH}:${m.penA})` : '';
      const sc = m.hg != null && m.ag != null ? `${m.hg} : ${m.ag}${penTxt}` : t.vs;
      const stKey = m.needsAdmin && m.status === 'pending' ? 'adminWait' : m.status;
      const legTxt = m.stage !== 'league' && m.stage !== 'final3' && d.knockoutLegs === 2
        ? (m.leg === 3 ? ` · 🔥 ${esc(t.deciderLeg)}` : ` · ${m.leg}-${esc(t.legWord)}`)
        : '';
      return `<div class="uc-match uc-live-card${m.isMine ? ' mine' : ''}${m.isCentral ? ' central' : ''}${m.leg === 3 ? ' leg3' : ''}">
        <div class="uc-match-tag">${m.isCentral ? '🔥 ' : ''}${esc(stageLbl(m.stage))}${m.round ? ` · ${m.round}-${esc(t.roundWord)}` : ''}${legTxt}${m.matchNo ? ` · #${m.matchNo}` : ''}</div>
        <div class="uc-match-row">
          <div class="uc-side uc-clickable"${ownerAttr(h)}>
            ${crest(h)}
            <b>${esc(h?.club || '—')}</b>
            ${tgLinkHtml(h?.user, h?.tg)}
          </div>
          <div class="uc-score ${m.hg != null ? '' : 'uc-vs'}">${esc(sc)}</div>
          <div class="uc-side uc-clickable"${ownerAttr(a)}>
            ${crest(a)}
            <b>${esc(a?.club || '—')}</b>
            ${tgLinkHtml(a?.user, a?.tg)}
          </div>
        </div>
        <div class="uc-match-st ${esc(m.status)}">${esc(t.mStatus[stKey] || '')}</div>
      </div>`;
    }).join('');
    return `<section class="uc-sec">${head}<div class="uc-mine">${cards}</div></section>`;
  }

  function rulesHtml() {
    const t = L();
    return `<section class="uc-sec">
      <h3>📜 ${esc(t.rulesTitle)}</h3>
      <div class="uc-rules">
        ${(t.rules || []).map((r) => `<div class="uc-rule-card">
          <span class="uc-rule-ico">${r.ico}</span>
          <div class="uc-rule-txt"><b>${esc(r.title)}</b><p>${esc(r.text)}</p></div>
        </div>`).join('')}
      </div>
    </section>`;
  }

  function final3TableHtml(d) {
    const rows = d.finalStandings || [];
    if (!rows.length) return '';
    const t = L(), c = t.cols;
    const medals = ['🥇', '🥈', '🥉'];
    return `<section class="uc-sec">
      <h3>🏆 ${esc(t.final3Title)}</h3>
      <div class="uc-table-wrap uc-final3-wrap"><table class="uc-table">
        <thead><tr><th>#</th><th class="l">${esc(t.final3Title)}</th><th>${c.p}</th><th>${c.w}</th><th>${c.d}</th><th>${c.l}</th><th>${c.gd}</th><th>${c.pts}</th></tr></thead>
        <tbody>${rows.map((r, i) => {
          const gd = r.gf - r.ga;
          return `<tr class="${i === 0 ? 'q' : ''}"><td class="pos">${medals[i] || i + 1}</td>
            <td class="l"><div class="uc-trow uc-clickable"${ownerAttr(r.ref)}>${crest(r.ref, 'uc-crest uc-crest-sm')}<span>${esc(r.name)}</span></div></td>
            <td>${r.w + r.d + r.l}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
            <td class="${gd > 0 ? 'pos-gd' : gd < 0 ? 'neg-gd' : ''}">${gd > 0 ? '+' + gd : gd}</td>
            <td class="pts">${r.pts}</td></tr>`;
        }).join('')}</tbody></table></div>
    </section>`;
  }

  function myCards(d) {
    const t = L(), all = d.mine || [];
    // Faqat hozirgi o'ynalishi kerak bo'lgan tur (yoki joriy pley-off bosqichi) ko'rinsin
    let list = all;
    if (d.phase === 'league') {
      if (d.activeRound && d.activeRound > (d.gamesPerPlayer || 0)) {
        return `<p class="uc-empty">${esc(t.allRoundsDone)}</p>`;
      }
      if (d.activeRound >= 1) {
        list = all.filter((m) => m.stage === 'league' && m.round === d.activeRound);
        if (!list.length) return `<p class="uc-empty">${esc(t.restRound)}</p>`;
      }
    } else if (d.phase === 'playin' || d.phase === 'knockout') {
      list = all.filter((m) => m.stage === d.stage);
    } else if (d.phase === 'finished') {
      list = d.stage ? all.filter((m) => m.stage === d.stage) : all;
    }
    if (!list.length) return `<p class="uc-empty">${esc(t.none)}</p>`;
    return list.map((m) => {
      const me = m.myRef, op = m.opponentRef;
      const penTxt = m.penH != null && m.penA != null
        ? ` (${t.penBadge} ${m.mine ? m.penH : m.penA}:${m.mine ? m.penA : m.penH})`
        : '';
      const sc = m.hg != null && m.ag != null ? `${scoreTxt(m.mine ? m.hg : m.ag, m.mine ? m.ag : m.hg)}${penTxt}` : t.vs;
      const isDone = m.status === 'confirmed';
      const myWonPen = m.penH != null && m.penA != null && (m.mine ? m.penH > m.penA : m.penA > m.penH);
      const myLostPen = m.penH != null && m.penA != null && (m.mine ? m.penH < m.penA : m.penA < m.penH);
      const won = isDone && m.hg != null && m.ag != null && ((m.mine ? m.hg > m.ag : m.ag > m.hg) || (m.hg === m.ag && myWonPen));
      const lost = isDone && m.hg != null && m.ag != null && ((m.mine ? m.hg < m.ag : m.ag < m.hg) || (m.hg === m.ag && myLostPen));
      const stKey = m.needsAdmin && m.status === 'pending' ? 'adminWait' : m.status;
      const rBadge = m.stage === 'league' && m.roundStatus
        ? ` · <span class="uc-rst-in ${esc(m.roundStatus)}">${esc(t.rStatus[m.roundStatus] || m.roundStatus)}</span>`
        : '';
      const legTxt = m.stage !== 'league' && m.stage !== 'final3' && d.knockoutLegs === 2
        ? (m.leg === 3 ? ` · 🔥 ${esc(t.deciderLeg)}` : ` · ${m.leg}-${esc(t.legWord)}`)
        : '';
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
      return `<div class="uc-match ${won ? 'won' : lost ? 'lost' : ''}${m.leg === 3 ? ' leg3' : ''}">
        <div class="uc-match-tag">${esc(stageLbl(m.stage))}${m.round ? ` · ${m.round}-${esc(t.roundWord)}` : ''}${legTxt}${m.matchNo ? ` · #${m.matchNo}` : ''}${rBadge}${dl}</div>
        <div class="uc-match-row">
          <div class="uc-side uc-clickable"${ownerAttr(me)}>${crest(me)}<b>${esc(me?.club || '')}</b>${tgLinkHtml(me?.user, me?.tg)}</div>
          <div class="uc-score ${m.hg != null ? '' : 'uc-vs'}">${esc(sc)}</div>
          <div class="uc-side uc-clickable"${ownerAttr(op)}>${crest(op)}<b>${esc(op?.club || '')}</b>${tgLinkHtml(op?.user, op?.tg)}</div>
        </div>
        ${m.allowPen ? `<div class="uc-pen-note">⚡ ${esc(t.penHint)}</div>` : ''}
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
          <td class="l"><div class="uc-trow uc-clickable"${ownerAttr(r.ref)}>${crest(r.ref, 'uc-crest uc-crest-sm')}<span>${esc(r.name)}</span></div></td>
          <td>${r.w + r.d + r.l}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
          <td class="${gd > 0 ? 'pos-gd' : gd < 0 ? 'neg-gd' : ''}">${gd > 0 ? '+' + gd : gd}</td>
          <td class="pts">${r.pts}</td><td>${formHtml(r.form)}</td></tr>`;
      }).join('')}</tbody></table></div>
      ${direct ? `<p class="uc-legend"><i></i>${esc(t.qualified)} (1–${direct})</p>` : ''}
      ${playin ? `<p class="uc-legend pi"><i></i>${esc(t.playinZone)} (${direct + 1}–${direct + playin})</p>` : ''}`;
  }

  function bracket(d) {
    const stages = ['playin', 'r32', 'r24', 'r16', 'r12', 'qf', 'qf6', 'sf', 'final', 'final3'], ko = d.knockout || [];
    const cols = stages.map((st) => {
      const ms = ko.filter((m) => m.stage === st);
      if (!ms.length) return '';
      return `<div class="uc-col"><div class="uc-col-h">${esc(stageLbl(st))}</div>${ms.map((m) => {
        const hasPen = m.penH != null && m.penA != null;
        const hw = m.hg != null && m.ag != null && (m.hg > m.ag || (m.hg === m.ag && hasPen && m.penH > m.penA));
        const aw = m.hg != null && m.ag != null && (m.ag > m.hg || (m.hg === m.ag && hasPen && m.penA > m.penH));
        return `<div class="uc-ko${m.leg === 3 ? ' leg3' : ''}">
          ${d.knockoutLegs === 2 && st !== 'final' && st !== 'final3' ? `<div class="uc-ko-leg">${m.leg === 3 ? `🔥 ${esc(L().deciderLeg)}` : `${m.leg}-${esc(L().legWord)}`}</div>` : ''}
          <div class="uc-ko-team uc-clickable ${hw ? 'w' : ''}"${ownerAttr(m.homeRef)}>${crest(m.homeRef, 'uc-crest uc-crest-sm')}<span>${esc(m.homeRef?.club || m.home)}</span><b>${m.hg ?? '–'}${hasPen ? ` (${m.penH})` : ''}</b></div>
          <div class="uc-ko-team uc-clickable ${aw ? 'w' : ''}"${ownerAttr(m.awayRef)}>${crest(m.awayRef, 'uc-crest uc-crest-sm')}<span>${esc(m.awayRef?.club || m.away)}</span><b>${m.ag ?? '–'}${hasPen ? ` (${m.penA})` : ''}</b></div>
        </div>`;
      }).join('')}</div>`;
    }).join('');
    return cols ? `<div class="uc-bracket">${cols}</div>` : '';
  }

  function modalHtml() {
    if (!modal) return '';
    const t = L();
    if (modal.kind === 'owner') {
      const info = modal.info;
      const r = info.ref || {};
      const st = info.stats;
      const gd = st ? (st.gf - st.ga) : 0;
      const tgUser = String(r.tg || '').replace(/^@/, '').trim();
      const dispName = r.firstName || r.user || '—';
      const userHandle = tgUser ? `@${tgUser}` : (r.user || '');
      return `<div class="uc-modal" id="ucModal"><div class="uc-modal-box uc-owner-box">
        <div class="uc-owner-head">
          ${crest(r, 'uc-crest uc-crest-lg')}
          <div class="uc-owner-title">
            <h3>${esc(info.clubName)}</h3>
            <small>${info.countryName ? `${esc(info.countryName)} · ` : ''}${esc(info.leagueName || '')}</small>
          </div>
        </div>
        <div class="uc-owner-card">
          <div class="uc-owner-row"><span>${esc(t.ownerLabel)}</span><b>${esc(dispName)}</b></div>
          <div class="uc-owner-row"><span>Telegram</span>${tgUser ? `<a class="uc-tg-link uc-tg-big" href="https://t.me/${esc(tgUser)}" data-tg="${esc(tgUser)}" target="_blank" rel="noopener">${esc(userHandle)}</a>` : `<b>${esc(t.noTgUser)}</b>`}</div>
          ${info.pos ? `<div class="uc-owner-row"><span>#${info.pos}</span><b>${st.pts} ${esc(t.ptsWord)}</b></div>` : ''}
        </div>
        ${st ? `<div class="uc-owner-stats">
          <div><b>${st.w + st.d + st.l}</b><small>${t.cols.p}</small></div>
          <div><b>${st.w}</b><small>${t.cols.w}</small></div>
          <div><b>${st.d}</b><small>${t.cols.d}</small></div>
          <div><b>${st.l}</b><small>${t.cols.l}</small></div>
          <div><b>${gd > 0 ? '+' + gd : gd}</b><small>${t.cols.gd}</small></div>
          <div><b>${st.gf}:${st.ga}</b><small>Gol</small></div>
        </div>
        ${(st.form || []).length ? `<div class="uc-owner-form">${formHtml(st.form)}</div>` : ''}` : ''}
        <div class="uc-modal-btns" style="margin-top:14px;">
          <button class="uc-mbtn" data-uact="m-close">${esc(t.cancel)}</button>
          ${tgUser ? `<a class="uc-mbtn pri" href="https://t.me/${esc(tgUser)}" data-tg="${esc(tgUser)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;">✈️ ${esc(t.openTgDm)}</a>` : ''}
        </div>
      </div></div>`;
    }
    if (modal.kind === 'report') {
      const showPen = modal.allowPen && modal.my !== '' && modal.opp !== '' && Number(modal.my) === Number(modal.opp);
      return `<div class="uc-modal" id="ucModal"><div class="uc-modal-box">
        <h3>${esc(t.repTitle)}</h3>
        <div class="uc-modal-vs"><span>${esc(modal.myClub)}</span><b>VS</b><span>${esc(modal.oppClub)}</span></div>
        ${modal.allowPen ? `<div class="uc-pen-note" style="margin-bottom:10px;">⚡ ${esc(t.penHint)}</div>` : ''}
        <div class="uc-modal-scores">
          <label>${esc(t.myScore)}<input id="ucMyG" type="number" inputmode="numeric" min="0" max="99" value="${esc(modal.my ?? '')}"></label>
          <span>:</span>
          <label>${esc(t.oppScore)}<input id="ucOppG" type="number" inputmode="numeric" min="0" max="99" value="${esc(modal.opp ?? '')}"></label>
        </div>
        ${modal.allowPen ? `<div id="ucPenBox" class="uc-pen-box" style="${showPen ? '' : 'display:none;'}">
          <div class="uc-pen-lbl">⚽ ${esc(t.penLbl)}</div>
          <div class="uc-modal-scores" style="margin-bottom:0;">
            <label>${esc(t.penMy)}<input id="ucPenMy" type="number" inputmode="numeric" min="0" max="99" value="${esc(modal.penMy ?? '')}"></label>
            <span>:</span>
            <label>${esc(t.penOpp)}<input id="ucPenOpp" type="number" inputmode="numeric" min="0" max="99" value="${esc(modal.penOpp ?? '')}"></label>
          </div>
        </div>` : ''}
        <label class="uc-file-lbl">📸 ${esc(t.shotLbl)}<input id="ucShot" type="file" accept="image/*"></label>
        <div id="ucShotPrev" class="m-prev" style="justify-content:center;margin-top:8px;">${modal.image ? `<img src="${esc(modal.image)}" alt=""><button type="button" data-uact="m-shot-del">✕</button>` : ''}</div>
        <div id="ucShotInfo" class="uc-shot-info">${modal.image ? esc(t.shotReady) : ''}</div>
        <div class="uc-modal-btns">
          <button class="uc-mbtn" data-uact="m-close">${esc(t.cancel)}</button>
          <button class="uc-mbtn pri" data-uact="m-send-report" ${busy ? 'disabled' : ''}>${busy ? esc(t.sending) : esc(t.send)}</button>
        </div>
      </div></div>`;
    }
    return `<div class="uc-modal" id="ucModal"><div class="uc-modal-box">
      <h3>${esc(t.rejTitle)}</h3>
      <div class="uc-modal-vs"><span>${esc(modal.myClub)}</span><b>VS</b><span>${esc(modal.oppClub)}</span></div>
      <label class="uc-note-lbl">${esc(t.noteLbl)}<textarea id="ucRejNote" rows="2" maxlength="300"></textarea></label>
      <label class="uc-file-lbl">📸 ${esc(t.shotOptLbl)}<input id="ucShot" type="file" accept="image/*"></label>
      <div id="ucShotPrev" class="m-prev" style="justify-content:center;margin-top:8px;">${modal.image ? `<img src="${esc(modal.image)}" alt=""><button type="button" data-uact="m-shot-del">✕</button>` : ''}</div>
      <div id="ucShotInfo" class="uc-shot-info">${modal.image ? esc(t.shotReady) : ''}</div>
      <div class="uc-modal-btns">
        <button class="uc-mbtn" data-uact="m-close">${esc(t.cancel)}</button>
        <button class="uc-mbtn bad" data-uact="m-send-reject" ${busy ? 'disabled' : ''}>${busy ? esc(t.sending) : esc(t.send)}</button>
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
      if (d.isAdmin && tab === 'admin') {
        root.innerHTML = `<div class="uc-wrap">${backBtn()}${hero(d)}
          <div class="uc-tabs uc-tabs-2" role="tablist">
            <button class="uc-tab" data-uact="tab" data-tab="games" role="tab">⚽ ${esc(t.regTitle)}</button>
            <button class="uc-tab uc-tab-adm on" data-uact="tab" data-tab="admin" role="tab">🛠 ${esc(t.tabAdmin)}</button>
          </div>
          <div id="uclAdminHost"></div>
        </div>${modalHtml()}`;
        const host = root.querySelector('#uclAdminHost');
        if (host && window.AdminView?.show) window.AdminView.show(host, toastFn, 'ucl');
        return;
      }
      const admSetupTabs = d.isAdmin
        ? `<div class="uc-tabs uc-tabs-2" role="tablist">
            <button class="uc-tab on" data-uact="tab" data-tab="games" role="tab">⚽ ${esc(t.regTitle)}</button>
            <button class="uc-tab uc-tab-adm" data-uact="tab" data-tab="admin" role="tab">🛠 ${esc(t.tabAdmin)}</button>
          </div>`
        : '';
      if (d.myReg) root.innerHTML = `<div class="uc-wrap">${backBtn()}${hero(d)}${admSetupTabs}${myRegCard(d)}${registeredListHtml(d)}</div>`;
      else if (regView === 'country' && curCountry) root.innerHTML = `<div class="uc-wrap uc-has-bar">${countryClubsHtml(d)}</div>`;
      else root.innerHTML = `<div class="uc-wrap">${admSetupTabs}${countriesHtml(d)}</div>`;
      return;
    }
    let bodyHtml = '';
    if (tab === 'admin' && d.isAdmin) {
      bodyHtml = `<div id="uclAdminHost"></div>`;
    } else if (tab === 'table') {
      bodyHtml = `${final3TableHtml(d)}<section class="uc-sec"><h3>${esc(t.standings)}</h3>${table(d)}</section>`;
    } else if (tab === 'live') {
      bodyHtml = liveHtml(d);
    } else if (tab === 'rules') {
      bodyHtml = rulesHtml();
    } else {
      const roundBadge = d.phase === 'league' && d.activeRound >= 1 && d.activeRound <= (d.gamesPerPlayer || 0)
        ? ` · ${d.activeRound}-${esc(t.roundWord)}`
        : (d.stage ? ` · ${esc(stageLbl(d.stage))}` : '');
      bodyHtml = `${centralCardHtml(d)}
        <section class="uc-sec"><h3>${esc(t.mine)}${roundBadge}</h3><div class="uc-mine">${myCards(d)}</div></section>
        ${final3TableHtml(d)}
        ${(d.knockout || []).length ? `<section class="uc-sec"><h3>${esc(t.knockout)}</h3>${bracket(d)}</section>` : ''}`;
    }
    root.innerHTML = `<div class="uc-wrap">
      ${backBtn()}
      ${hero(d)}
      ${champion(d)}
      ${tabsHtml()}
      ${bodyHtml}
    </div>${modalHtml()}`;
    if (tab === 'admin' && d.isAdmin) {
      const host = root.querySelector('#uclAdminHost');
      if (host && window.AdminView?.show) window.AdminView.show(host, toastFn, 'ucl');
    }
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
    const myRaw = String(root.querySelector('#ucMyG')?.value ?? '').trim();
    const oppRaw = String(root.querySelector('#ucOppG')?.value ?? '').trim();
    if (myRaw === '' || oppRaw === '') return toastFn(t.badScore);
    const my = Number(myRaw);
    const opp = Number(oppRaw);
    if (!Number.isInteger(my) || !Number.isInteger(opp) || my < 0 || opp < 0 || my > 99 || opp > 99) return toastFn(t.badScore);
    const payload = { my, opp, image: modal.image };
    if (modal.allowPen && my === opp) {
      const pMyRaw = String(root.querySelector('#ucPenMy')?.value ?? '').trim();
      const pOppRaw = String(root.querySelector('#ucPenOpp')?.value ?? '').trim();
      const penMy = pMyRaw === '' ? NaN : Number(pMyRaw);
      const penOpp = pOppRaw === '' ? NaN : Number(pOppRaw);
      if (!Number.isInteger(penMy) || !Number.isInteger(penOpp) || penMy < 0 || penOpp < 0 || penMy > 99 || penOpp > 99 || penMy === penOpp) {
        return toastFn(t.needPen);
      }
      payload.penMy = penMy;
      payload.penOpp = penOpp;
    }
    if (shotBusy) return toastFn(t.uploadingShot);
    if (!modal.image) return toastFn(t.needShot);
    modal.my = myRaw;
    modal.opp = oppRaw;
    busy = true;
    const sendBtn = root.querySelector('[data-uact="m-send-report"]');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = t.sending; }
    let r = { ok: false, status: 0 };
    try {
      r = await post(`/api/ucl/matches/${modal.id}/report`, payload);
    } finally {
      busy = false;
      const bNow = root?.querySelector('[data-uact="m-send-report"]');
      if (bNow) { bNow.disabled = false; bNow.textContent = t.send; }
    }
    if (r.ok) {
      modal = null;
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(r.needsAdmin ? t.repAdminOk : t.repOk);
      await load();
    } else {
      const map = {
        needPen: t.needPen,
        draw: t.drawErr,
        deadline: t.dlErr,
        notStarted: t.notStartedErr,
        locked: t.lockedErr,
        gone: t.goneErr,
        needShot: t.needShot,
        badImage: t.badImage,
        badScore: t.badScore,
        notInGroup: t.groupNo,
        tooMany: t.fast,
        timeout: t.timeoutErr,
      };
      toastFn(r.status === 413 ? t.badImage : (map[r.error] || `${t.fail}${r.error || r.status ? ` (${r.error || r.status})` : ''}`));
    }
  }

  async function doSendReject() {
    if (!modal || busy) return;
    const t = L();
    if (shotBusy) return toastFn(t.uploadingShot);
    const text = String(root.querySelector('#ucRejNote')?.value || '').trim();
    busy = true;
    const sendBtn = root.querySelector('[data-uact="m-send-reject"]');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = t.sending; }
    let r = { ok: false, status: 0 };
    try {
      r = await post(`/api/ucl/matches/${modal.id}/reject`, { text, image: modal.image || '' });
    } finally {
      busy = false;
      const bNow = root?.querySelector('[data-uact="m-send-reject"]');
      if (bNow) { bNow.disabled = false; bNow.textContent = t.send; }
    }
    if (r.ok) {
      modal = null;
      toastFn(t.rejOk);
      await load();
    } else toastFn(r.status === 413 || r.error === 'badImage' ? t.badImage : r.error === 'timeout' ? t.timeoutErr : r.error === 'gone' ? t.goneErr : t.fail);
  }

  // ——— Liga uslubidagi katta chat oynasi (bottom-sheet): online, yozyapti..., rasm, zoom, xona ID ———
  const chatHm = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const chatStatusText = (o) => {
    const t = L();
    if (!o) return '';
    if (o.typing) return t.stTyping;
    if (!o.lastSeen) return '';
    const m = Math.round((Date.now() - new Date(o.lastSeen).getTime()) / 60000);
    if (m < 2) return t.stOnline;
    if (m < 60) return t.stMin(m);
    if (m < 1440) return t.stHr(Math.round(m / 60));
    return t.stDate(new Date(o.lastSeen).toLocaleDateString('uz-UZ'));
  };
  function compressImgToJpeg(img, w, h) {
    const tryDraw = (maxDim, q) => {
      const k = Math.min(1, maxDim / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * k));
      c.height = Math.max(1, Math.round(h * k));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q);
    };
    let out = tryDraw(1280, 0.80);
    if (out.length > 2.2 * 1024 * 1024) out = tryDraw(960, 0.62);
    if (out.length > 3.5 * 1024 * 1024) out = tryDraw(720, 0.55);
    return out;
  }
  async function compressChatImg(file) {
    // 1) createImageBitmap — zamonaviy iOS/Android WebView da EXIF va HEIC ni ham tez ochadi
    if (typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(file);
        try {
          return compressImgToJpeg(bmp, bmp.width, bmp.height);
        } finally {
          bmp.close?.();
        }
      } catch (_) { /* pastdagi usulga o'tamiz */ }
    }
    // 2) FileReader -> dataURL -> Image (createObjectURL WebView da ayrim telefonlarda qotadi)
    const srcUrl = await readImageAsDataUrl(file);
    if (!srcUrl) throw new Error('read');
    return new Promise((resolve, reject) => {
      let done = false;
      const img = new Image();
      const finish = (err, val) => {
        if (done) return;
        done = true;
        clearTimeout(tm);
        err ? reject(err) : resolve(val);
      };
      const tm = setTimeout(() => finish(new Error('timeout')), 15000);
      img.onload = () => {
        try { finish(null, compressImgToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height)); }
        catch (e) { finish(e); }
      };
      img.onerror = () => finish(new Error('img'));
      img.src = srcUrl;
    });
  }
  async function loadChatImgs(box) {
    for (const im of box.querySelectorAll('img[data-fid]:not([data-ok])')) {
      im.dataset.ok = '1';
      const fid = im.dataset.fid;
      if (!imgCache.has(fid)) {
        try {
          const r = await fetch('/api/file/' + encodeURIComponent(fid), { headers: { 'x-init-data': tg?.initData || '' } });
          if (!r.ok) throw 0;
          imgCache.set(fid, URL.createObjectURL(await r.blob()));
        } catch (_) { im.alt = '⚠️'; continue; }
      }
      im.src = imgCache.get(fid);
    }
  }
  function zoomChatImg(src) {
    if (!src) return;
    const d = document.createElement('div');
    d.className = 'm-light';
    d.innerHTML = `<img src="${src}" alt="">`;
    d.onclick = () => d.remove();
    document.body.appendChild(d);
  }
  const chatMsgHtml = (x) => {
    const cls = x.mine ? 'me' : 'op';
    if (x.type === 'room') {
      return `<div class="m-b ${cls} room">🎮 ${esc(L().chatRoom)}: <b>${esc(x.text)}</b> <button class="m-copy" data-uc="copy" data-v="${esc(x.text)}">📋</button><small>${chatHm(x.at)}</small></div>`;
    }
    return `<div class="m-b ${cls}">${x.fileId ? `<img class="m-img" data-fid="${esc(x.fileId)}" data-uc="zoom" alt="">` : ''}${x.text ? `<span>${esc(x.text)}</span>` : ''}<small>${chatHm(x.at)}${x.mine ? `<i class="m-tick${x.read ? ' read' : ''}">${x.read ? '✓✓' : '✓'}</i>` : ''}</small></div>`;
  };
  function typingPing() {
    if (!chatState || chatState.mode !== 'chat' || Date.now() - lastTyping < 3000) return;
    lastTyping = Date.now();
    post(`/api/ucl/matches/${chatState.m.id}/typing`, {}).catch(() => {});
  }
  function showChatSheet(inner) {
    if (!chatRoot) {
      chatRoot = document.createElement('div');
      chatRoot.id = 'uclChatSheet';
      chatRoot.className = 'msheet-root';
      chatRoot.addEventListener('click', onChatClick);
      chatRoot.addEventListener('change', onChatChange);
      chatRoot.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.id === 'ucChatText') { e.preventDefault(); chatSend(); }
        if (e.key === 'Enter' && e.target.id === 'ucRoomInp') { e.preventDefault(); roomSend(); }
      });
      chatRoot.addEventListener('input', (e) => {
        if (e.target.id === 'ucChatText') typingPing();
      });
      document.body.appendChild(chatRoot);
    }
    chatRoot.innerHTML = `<div class="msheet-bg" data-uc="close"></div><div class="msheet chat ucl-chat"><i class="msheet-handle"></i><button class="msheet-x" data-uc="close">✕</button>${inner}</div>`;
  }
  function closeChat(reloadAfter = true) {
    clearInterval(chatTimer); chatTimer = null;
    const had = !!chatState;
    chatRoot?.remove(); chatRoot = null; chatState = null;
    if (had && reloadAfter) load();
  }
  async function refreshChat(force) {
    if (!chatRoot || !chatState || chatState.mode !== 'chat') return;
    const r = await api(`/api/ucl/matches/${chatState.m.id}/chat`);
    if (!r.ok || !chatRoot || !chatState || chatState.mode !== 'chat') return;
    if (r.opp) {
      chatState.opp = r.opp;
      const stEl = chatRoot.querySelector('#ucChatSt');
      if (stEl) {
        const txt = chatStatusText(r.opp);
        stEl.textContent = txt;
        stEl.classList.toggle('typing', !!r.opp.typing);
        stEl.classList.toggle('online', !r.opp.typing && txt === L().stOnline);
      }
      const avEl = chatRoot.querySelector('#ucChatAv');
      if (avEl && r.opp.photo && !avEl.dataset.photo) {
        avEl.dataset.photo = '1';
        avEl.innerHTML = `<img src="${esc(r.opp.photo)}" alt="">`;
      }
    }
    const msgs = r.messages || [];
    const sig = msgs.length + ':' + (msgs[msgs.length - 1]?.id || '') + ':' + msgs.filter((x) => x.mine && x.read).length;
    if (!force && sig === chatState.sig) return;
    chatState.sig = sig;
    const box = chatRoot.querySelector('#ucChatMsgs');
    if (!box) return;
    const near = force || box.scrollHeight - box.scrollTop - box.clientHeight < 90;
    box.innerHTML = msgs.length ? msgs.map(chatMsgHtml).join('') : `<p class="m-empty">${esc(L().chatEmpty)}</p>`;
    if (near) box.scrollTop = box.scrollHeight;
    loadChatImgs(box);
  }
  function openChat(mid) {
    const m = (data?.mine || []).find((x) => x.id === mid);
    if (!m) return;
    m.unread = 0;
    chatState = { mode: 'chat', m, image: null, sig: '', opp: null };
    const t = L();
    const opName = m.opponentRef?.club || m.opponent || '—';
    const opUser = m.opponentRef?.user || '';
    const initCh = (opUser || opName || '?').replace('@', '')[0] || '?';
    const head = `<div class="m-head">
      <span class="m-av" id="ucChatAv">${esc(initCh)}</span>
      <div style="flex:1;">
        <b>${esc(opName)}${m.matchNo ? ` <span style="background:rgba(34,197,94,0.2);color:#4ade80;font-size:11px;padding:1px 6px;border-radius:4px;font-weight:700;">#${m.matchNo}</span>` : ''}</b>
        <small>${opUser ? tgLinkHtml(opUser, m.opponentRef?.tg) : ''}</small>
        <small class="m-st" id="ucChatSt"></small>
      </div>
      <button class="m-ic" data-uc="room-open" title="${esc(t.chatRoom)}" style="margin-right:34px;">🎮</button>
    </div>`;
    showChatSheet(`${head}
      <div class="m-msgs" id="ucChatMsgs"><p class="m-empty">…</p></div>
      <div id="ucChatPrev" class="m-prev"></div>
      <div class="m-send">
        <button class="m-ic" data-uc="shot" aria-label="📎">📎</button>
        <input id="ucChatText" type="text" maxlength="800" placeholder="${esc(t.chatPlaceholder)}" autocomplete="off">
        <button class="m-ic go" data-uc="chat-send" aria-label="send">➤</button>
      </div>
      <input type="file" id="ucChatFile" accept="image/*" hidden>`);
    refreshChat(true);
    clearInterval(chatTimer);
    chatTimer = setInterval(() => refreshChat(false), 2500);
  }
  function openRoomSheet() {
    if (!chatState) return;
    clearInterval(chatTimer); chatTimer = null;
    chatState = { ...chatState, mode: 'room' };
    const t = L();
    showChatSheet(`<h3>${esc(t.roomTitle)}</h3>
      <input class="m-room" id="ucRoomInp" maxlength="24" placeholder="${esc(t.roomPh)}" autocomplete="off">
      <button class="m-primary" data-uc="room-send">${esc(t.send)}</button>
      <button class="m-ghost" data-uc="back-chat">‹ ${esc(t.chatTitle)}</button>`);
    chatRoot.querySelector('#ucRoomInp')?.focus();
  }
  async function roomSend() {
    if (!chatState) return;
    const t = L();
    const v = String(chatRoot?.querySelector('#ucRoomInp')?.value || '').trim();
    if (!/^[A-Za-z0-9\-]{3,24}$/.test(v)) return toastFn(t.roomBad);
    const r = await post(`/api/ucl/matches/${chatState.m.id}/chat`, { type: 'room', text: v });
    if (!r.ok) return toastFn(t[r.error] || t.fail);
    tg?.HapticFeedback?.notificationOccurred('success');
    toastFn(t.roomSent);
    openChat(chatState.m.id);
  }
  async function chatSend() {
    if (!chatState || chatState.mode !== 'chat') return;
    const inp = chatRoot?.querySelector('#ucChatText');
    if (!inp) return;
    const text = inp.value.trim();
    const image = chatState.image;
    if (!text && !image) return;
    inp.value = '';
    chatState.image = null;
    const pv = chatRoot.querySelector('#ucChatPrev');
    if (pv) pv.innerHTML = '';
    const r = await post(`/api/ucl/matches/${chatState.m.id}/chat`, { text, image: image || '' });
    if (!r.ok) {
      inp.value = text;
      chatState.image = image;
      if (pv && image) pv.innerHTML = `<img src="${image}" alt=""><button data-uc="shot-del">✕</button>`;
      return toastFn(L()[r.error] || L().fail);
    }
    refreshChat(true);
  }
  async function onChatChange(e) {
    if (e.target.id !== 'ucChatFile' || !chatState) return;
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try { chatState.image = await compressChatImg(f); } catch (_) { return toastFn(L().badImage); }
    const pv = chatRoot?.querySelector('#ucChatPrev');
    if (pv) pv.innerHTML = `<img src="${chatState.image}" alt=""><button data-uc="shot-del">✕</button>`;
  }
  function onChatClick(e) {
    const tgEl = e.target.closest('[data-tg]');
    if (tgEl) {
      e.preventDefault();
      e.stopPropagation();
      openTgUser(tgEl.dataset.tg);
      return;
    }
    const b = e.target.closest('[data-uc]');
    if (!b) return;
    const a = b.dataset.uc;
    if (a === 'close') closeChat(true);
    else if (a === 'shot') chatRoot?.querySelector('#ucChatFile')?.click();
    else if (a === 'shot-del') { if (chatState) chatState.image = null; const pv = chatRoot?.querySelector('#ucChatPrev'); if (pv) pv.innerHTML = ''; }
    else if (a === 'chat-send') chatSend();
    else if (a === 'room-open') openRoomSheet();
    else if (a === 'room-send') roomSend();
    else if (a === 'back-chat' && chatState) openChat(chatState.m.id);
    else if (a === 'copy') { navigator.clipboard?.writeText(b.dataset.v).then(() => toastFn(L().copied)).catch(() => {}); }
    else if (a === 'zoom') zoomChatImg(b.src);
  }

  async function doConfirmMatch(id) {
    if (busy) return;
    busy = true;
    const r = await post(`/api/ucl/matches/${id}/confirm`, {});
    busy = false;
    if (r.ok) {
      tg?.HapticFeedback?.notificationOccurred('success');
      toastFn(r.leg3Created ? L().leg3Created : L().confOk);
      await load();
    } else toastFn(L().fail);
  }

  function goBack() {
    if (chatState) {
      if (chatState.mode === 'room') { openChat(chatState.m.id); return true; }
      closeChat(true); return true;
    }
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
        const f = e.target.files[0];
        e.target.value = '';
        const info = root.querySelector('#ucShotInfo');
        const prev = root.querySelector('#ucShotPrev');
        shotBusy = true;
        if (info) info.textContent = L().uploadingShot;
        let dataUrl = '';
        try {
          dataUrl = await compressChatImg(f);
        } catch (_) {
          // Canvas ishlamasa oddiy o'qishga urinamiz
          dataUrl = await readImageAsDataUrl(f);
        } finally {
          shotBusy = false;
        }
        const okMime = /^data:image\/(jpeg|jpg|pjpeg|jfif|png|x-png|webp|gif);base64,/i.test(dataUrl);
        if (!dataUrl || !okMime || dataUrl.length > 6.8 * 1024 * 1024) {
          if (modal) modal.image = '';
          if (info) info.textContent = '';
          if (prev) prev.innerHTML = '';
          return toastFn(L().badImage);
        }
        if (!modal) return;
        modal.image = dataUrl;
        if (info) info.textContent = L().shotReady;
        if (prev) prev.innerHTML = `<img src="${dataUrl}" alt=""><button type="button" data-uact="m-shot-del">✕</button>`;
      }
    });
    root.addEventListener('input', (e) => {
      if ((e.target.id === 'ucMyG' || e.target.id === 'ucOppG') && modal && modal.kind === 'report' && modal.allowPen) {
        const myV = root.querySelector('#ucMyG')?.value ?? '';
        const oppV = root.querySelector('#ucOppG')?.value ?? '';
        modal.my = myV;
        modal.opp = oppV;
        const box = root.querySelector('#ucPenBox');
        if (box) box.style.display = (myV !== '' && oppV !== '' && Number(myV) === Number(oppV)) ? '' : 'none';
      }
      if (e.target.id === 'ucPenMy' && modal) modal.penMy = e.target.value;
      if (e.target.id === 'ucPenOpp' && modal) modal.penOpp = e.target.value;
    });
    root.addEventListener('click', (e) => {
      const tgEl = e.target.closest('[data-tg]');
      if (tgEl) {
        e.preventDefault();
        e.stopPropagation();
        openTgUser(tgEl.dataset.tg);
        return;
      }
      if (e.target.id === 'ucModal') { modal = null; render(); return; }
      const actEl = e.target.closest('[data-uact]');
      if (actEl) {
        const a = actEl.dataset.uact;
        if (a === 'back') {
          if (!goBack()) {
            history.replaceState(null, '', location.pathname + location.search);
            window.dispatchEvent(new HashChangeEvent('hashchange'));
          }
        } else if (a === 'tab') {
          const next = actEl.dataset.tab;
          if (next === 'games' || next === 'table' || next === 'live' || next === 'rules' || (next === 'admin' && data?.isAdmin)) {
            tg?.HapticFeedback?.selectionChanged();
            const wasAdmin = tab === 'admin';
            if (wasAdmin && next !== 'admin') window.AdminView?.leave?.();
            tab = next;
            render();
            if (next === 'games' || next === 'table' || next === 'live') load();
          }
        } else if (a === 'register') doRegister();
        else if (a === 'leave') doLeave();
        else if (a === 'check-group') doCheckGroup();
        else if (a === 'm-close') { modal = null; render(); }
        else if (a === 'm-shot-del') {
          if (modal) modal.image = '';
          const prev = root.querySelector('#ucShotPrev');
          const info = root.querySelector('#ucShotInfo');
          if (prev) prev.innerHTML = '';
          if (info) info.textContent = '';
        }
        else if (a === 'm-send-report') doSendReport();
        else if (a === 'm-send-reject') doSendReject();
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
            allowPen: !!m.allowPen,
            penMy: m.penH != null ? (m.mine ? m.penH : m.penA) : '',
            penOpp: m.penH != null ? (m.mine ? m.penA : m.penH) : '',
            image: '',
          };
          render();
        }
        return;
      }
      const ownerEl = e.target.closest('[data-uowner-lg]');
      if (ownerEl) {
        const info = findOwnerInfo(ownerEl.dataset.uownerLg, ownerEl.dataset.uownerCl);
        if (info) {
          tg?.HapticFeedback?.selectionChanged();
          modal = { kind: 'owner', info };
          render();
          return;
        }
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
    const seq = ++loadSeq;
    const r = await api('/api/ucl');
    if (seq !== loadSeq) return;
    if (!r.ok) {
      if (!data) root.innerHTML = `<div class="uc-wrap">${backBtn()}<p class="uc-empty">${esc(L().err)}</p></div>`;
      return;
    }
    data = r;
    if (selClub && takenSet(r).has(`${selClub.league}/${selClub.club}`)) selClub = null;
    if (tab !== 'admin') render();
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
    closeChat(false);
    if (tab === 'admin') window.AdminView?.leave?.();
    regView = 'countries'; curCountry = null; selClub = null; groupMsg = ''; modal = null; tab = 'games';
  }
  return { show, leave, back: goBack };
})();
