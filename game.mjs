export const events = [
  ["Сосед просит помочь с заказами.", ["Помочь за 25 монет", 25, 0], ["Изучить дело +10 опыта", 0, 10]],
  ["В городе проходит ярмарка.", ["Продать поделку за 20 монет", 20, 0], ["Посетить мастер-класс +12 опыта", 0, 12]],
  ["Коллега предлагает совместный проект.", ["Взять оплату 30 монет", 30, 0], ["Изучить новое +10 опыта", 0, 10]],
  ["Ты нашёл объявление о вечерних занятиях.", ["Помочь организаторам за 20 монет", 20, 0], ["Побыть учеником +12 опыта", 0, 12]],
  ["В мастерской появился новый заказ.", ["Выполнить заказ за 28 монет", 28, 0], ["Изучить технику +12 опыта", 0, 12]],
  ["В парке готовят городской праздник.", ["Продать лимонад за 24 монеты", 24, 0], ["Помочь с программой +11 опыта", 0, 11]],
  ["Сосед показывает план ремонта.", ["Помочь с расчётами за 22 монеты", 22, 0], ["Изучить чертёж +13 опыта", 0, 13]],
  ["В городе объявили конкурс оформления витрин.", ["Оформить витрину за 30 монет", 30, 0], ["Подготовить эскиз +15 опыта", 0, 15]],
  ["В кафе обсуждают новые рецепты.", ["Помочь с заказом за 23 монеты", 23, 0], ["Попробовать рецепт +5 монет и +8 опыта", 5, 8]],
  ["Библиотеке нужна помощь с новыми книгами.", ["Разложить книги за 25 монет", 25, 0], ["Посетить занятие +12 опыта", 0, 12]],
  ["Встреча предпринимателей проходит в центре.", ["Помочь с регистрацией за 26 монет", 26, 0], ["Обсудить идеи +15 опыта", 0, 15]],
  ["На площади готовят вечернюю выставку.", ["Установить стенды за 29 монет", 29, 0], ["Создать экспозицию +14 опыта", 0, 14]],
];

export const tracks = {
  design: ["Дизайнер", "Учёба даёт на 5 опыта больше."],
  engineer: ["Инженер", "Работа расходует 15 энергии вместо 20."],
  business: ["Предприниматель", "Работа приносит на 10 монет больше."],
};
export const trackChangeCost = 100;
export const avatars = {sun:"Солнечный", sky:"Небесный", mint:"Мятный", plum:"Сиреневый"};
export const dailyGoals = [
  ["Две рабочие смены", 2, 0, 45],
  ["Работа и учёба", 1, 1, 55],
  ["Два занятия", 0, 2, 45],
];
export const dailyGoal = s => dailyGoals[(s.day - 1) % dailyGoals.length];

export function newGame() {
  return {day: 1, coins: 100, energy: 100, xp: 0, home: false, cafe: false,
    pending_event: false, track: "", daily_work: 0, daily_study: 0, daily_claimed: false,
    story_step: 0, story_day: 0, story_route: "", avatar: "sun", tutorial: 0, tutorialHidden: false,
    day_sleep_used: false, delivery: false, delivery_day: 0, tour_step: 0, updatedAt: 0};
}

export const level = s => 1 + Math.floor(s.xp / 50);
export const career = s => ["Стажёр", "Специалист", "Менеджер", "Эксперт"][Math.min(level(s) - 1, 3)];
export const currentEvent = s => events[(s.day - 2) % events.length];
export function districtArt(s) {
  const district = s.home && s.cafe ? "city-complete" : s.home ? "city-home" : s.cafe ? "city-business" : "city";
  return s.day % 2 === 0 ? district + "-night" : district;
}

export function achievements(s) {
  return [
    ["Первый опыт", "Получи 10 опыта.", s.xp >= 10],
    ["Новый день", "Отдохни и начни второй день.", s.day >= 2],
    ["Вторая ступень", "Достигни 2-го уровня.", level(s) >= 2],
    ["Профессия", "Выбери специализацию.", Boolean(s.track)],
    ["Третий уровень", "Достигни 3-го уровня.", level(s) >= 3],
    ["Свой дом", "Купи жильё.", s.home],
    ["Собственное кафе", "Открой кафе.", s.cafe],
    ["Мастерская", "Заверши историю мастерской.", s.story_step === 3],
    ["Знаток города", "Пройди прогулку от часов до Северного сада.", s.tour_step === 3],
  ];
}

// Choices contain a label, energy cost, coin cost, coin reward and experience.
export function storyChapter(s) {
  if (s.story_step === 0) return ["Знакомство", "Соседка Мира собирает команду для мастерской во дворе.", [
    ["Сделать афишу · −15 энергии, +12 опыта",15,0,0,12], ["Помочь с закупкой · −20 монет, +8 опыта",0,20,0,8],
  ]];
  if (s.story_step === 1) {
    const intro = s.story_route === "art" ? "Афиша привлекла соседей." : "Материалы уже привезли во двор.";
    return ["Первая встреча", intro + " Пора открывать мастерскую.", [
      ["Провести занятие · −20 энергии, +18 опыта",20,0,0,18], ["Организовать встречу · −25 монет, +12 опыта",0,25,0,12],
    ]];
  }
  if (s.story_step === 2) {
    const intro = s.story_route === "art" ? "У мастерской уже есть свои художники." : "Соседи привыкли встречаться в мастерской.";
    return ["Городская выставка", intro + " Мира предлагает устроить выставку.", [
      ["Представить проект · −15 энергии, +30 монет, +25 опыта",15,0,30,25],
      ["Помочь с организацией · +55 монет, +10 опыта",0,0,55,10],
    ]];
  }
  return null;
}

export function validSave(s) {
  return s && Number.isSafeInteger(s.day) && s.day >= 1 &&
    Number.isSafeInteger(s.coins) && s.coins >= 0 &&
    Number.isSafeInteger(s.energy) && s.energy >= 0 && s.energy <= 100 &&
    Number.isSafeInteger(s.xp) && s.xp >= 0 &&
    [s.home, s.cafe, s.pending_event, s.tutorialHidden].every(v => typeof v === "boolean") &&
    (s.track === "" || Object.hasOwn(tracks, s.track)) &&
    [s.daily_work, s.daily_study].every(v => Number.isInteger(v) && v >= 0 && v <= 2) &&
    typeof s.daily_claimed === "boolean" &&
    typeof s.day_sleep_used === "boolean" && typeof s.delivery === "boolean" &&
    Number.isSafeInteger(s.delivery_day) && s.delivery_day >= 0 && s.delivery_day <= s.day &&
    (!s.delivery || s.delivery_day >= 1) &&
    Number.isInteger(s.tour_step) && s.tour_step >= 0 && s.tour_step <= 3 &&
    Object.hasOwn(avatars, s.avatar) &&
    Number.isInteger(s.story_step) && s.story_step >= 0 && s.story_step <= 3 &&
    Number.isSafeInteger(s.story_day) && s.story_day >= 0 && s.story_day <= s.day &&
    (s.story_step === 0 ? s.story_day === 0 && s.story_route === "" :
      s.story_day >= 1 && ["art","organize"].includes(s.story_route)) &&
    (!s.pending_event || s.day >= 2) &&
    Number.isInteger(s.tutorial) && s.tutorial >= 0 && s.tutorial <= 4 &&
    Number.isFinite(s.updatedAt);
}

export function normalizeSave(s) {
  if (!s || typeof s !== "object") return null;
  const updated = {...s, track: s.track ?? "", daily_work: s.daily_work ?? 0,
    daily_study: s.daily_study ?? 0, daily_claimed: s.daily_claimed ?? false,
    story_step: s.story_step ?? 0, story_day: s.story_day ?? 0, story_route: s.story_route ?? "",
    avatar: s.avatar ?? "sun", day_sleep_used: s.day_sleep_used ?? false,
    delivery: s.delivery ?? false, delivery_day: s.delivery_day ?? 0, tour_step: s.tour_step ?? 0};
  return validSave(updated) ? updated : null;
}

export function applyAction(state, action) {
  const s = {...state};
  const fail = message => ({state, message, changed: false});
  const done = message => {
    const steps = ["work", "study", "rest", "event"];
    const stepAction = action.startsWith("event_") ? "event" : action;
    if (steps[s.tutorial] === stepAction) s.tutorial++;
    s.updatedAt = Date.now();
    return {state: s, message, changed: true};
  };
  if (s.pending_event) {
    if (!["event_a", "event_b"].includes(action)) return fail("Сначала выбери вариант события.");
    const [, ...choices] = currentEvent(s);
    const [, coins, xp] = choices[action === "event_a" ? 0 : 1];
    s.coins += coins; s.xp += xp; s.pending_event = false;
    return done(`Событие завершено. +${coins} монет, +${xp} опыта.`);
  }
  if (action.startsWith("avatar_") && Object.hasOwn(avatars, action.slice(7))) {
    const avatar = action.slice(7);
    if (s.avatar === avatar) return fail("Этот аватар уже выбран.");
    s.avatar = avatar;
    return done(`Аватар выбран: ${avatars[avatar]}.`);
  }
  const storyChoice = /^story_([0-2])_([ab])$/.exec(action);
  if (storyChoice) {
    const chapter = storyChapter(s);
    if (!chapter) return fail("История мастерской завершена.");
    if (Number(storyChoice[1]) !== s.story_step) return fail("Эта глава сейчас недоступна.");
    if (s.story_day === s.day) return fail("Следующая глава появится в новом дне.");
    const index = storyChoice[2] === "a" ? 0 : 1;
    const [,energy,cost,reward,xp] = chapter[2][index];
    if (s.energy < energy || s.coins < cost) return fail("Для этого решения не хватает энергии или монет.");
    s.energy -= energy; s.coins += reward - cost; s.xp += xp;
    if (s.story_step === 0) s.story_route = index === 0 ? "art" : "organize";
    s.story_step++; s.story_day = s.day;
    return done(`Глава завершена. Энергия −${energy}, монеты ${reward-cost >= 0 ? "+" : ""}${reward-cost}, опыт +${xp}.`);
  }
  if (action === "work") {
    const energy = s.track === "engineer" ? 15 : 20;
    if (s.energy < energy) return fail("Мало энергии. Отдохни, чтобы начать новый день.");
    const coins = 35 + level(s) * 5 + (s.track === "business" ? 10 : 0);
    s.energy -= energy; s.coins += coins; s.xp += 10; s.daily_work = Math.min(2,s.daily_work+1);
    return done(`Работа завершена. +${coins} монет, +10 опыта.`);
  }
  if (action === "study") {
    if (s.energy < 15 || s.coins < 10) return fail("Для учёбы нужны 15 энергии и 10 монет.");
    const xp = s.track === "design" ? 30 : 25;
    s.energy -= 15; s.coins -= 10; s.xp += xp; s.daily_study = Math.min(2,s.daily_study+1);
    return done(`Учёба завершена. −10 монет, +${xp} опыта.`);
  }
  if (action.startsWith("visit_")) {
    const stops = ["clock", "fountain", "garden"];
    if (s.tour_step >= stops.length || action.slice(6) !== stops[s.tour_step]) return fail("Этот этап прогулки сейчас недоступен.");
    s.tour_step++;
    s.xp += 10;
    return done(s.tour_step === stops.length ? "Знаток города! Прогулка завершена. +10 опыта." :
      `Прогулка · ${s.tour_step} из ${stops.length}. +10 опыта.`);
  }
  if (action === "delivery_pickup") {
    if (s.delivery) return fail("Посылка уже у тебя. Отнеси её в редакцию.");
    if (s.delivery_day === s.day) return fail("Сегодня ты уже выполнял курьерский заказ.");
    if (s.energy < 10) return fail("Для доставки нужно хотя бы 10 энергии.");
    s.delivery = true; s.delivery_day = s.day;
    return done("Посылка получена. Доставь её в редакцию по адресу Центральный бульвар, 34.");
  }
  if (action === "delivery_dropoff") {
    if (!s.delivery) return fail("Сначала забери посылку на почте.");
    if (s.energy < 10) return fail("Для доставки нужно 10 энергии.");
    s.delivery = false; s.delivery_day = s.day; s.energy -= 10; s.coins += 40; s.xp += 15;
    return done("Посылка доставлена! +40 монет, +15 опыта.");
  }
  if (action === "sleep_hour") {
    if (s.day_sleep_used) return fail("Сегодня ты уже спал днём. Отдохнуть до нового дня можно дома.");
    if (s.energy === 100) return fail("Энергия уже полная.");
    const restored = Math.min(20,100-s.energy);
    s.energy += restored; s.day_sleep_used = true;
    return done(`Ты поспал час. +${restored} энергии. Игровой день продолжается.`);
  }
  if (action === "snack" || action === "coffee") {
    const cost = action === "coffee" ? 10 : 8;
    const restored = action === "coffee" ? 15 : 10;
    if (s.energy === 100) return fail("Энергия уже полная.");
    if (s.coins < cost) return fail(`Нужно ${cost} монет.`);
    const actual = Math.min(restored,100-s.energy);
    s.coins -= cost; s.energy += actual;
    return done(`${action === "coffee" ? "Кофе" : "Перекус"}: −${cost} монет, +${actual} энергии. День продолжается.`);
  }
  if (action === "medicine" || action === "salon_service") {
    const cost = action === "medicine" ? 18 : 20;
    const restored = action === "medicine" ? 25 : 15;
    if (s.energy === 100) return fail("Энергия уже полная.");
    if (s.coins < cost) return fail(`Нужно ${cost} монет.`);
    const actual = Math.min(restored,100-s.energy);
    s.coins -= cost; s.energy += actual;
    return done(`${action === "medicine" ? "Лекарство" : "Процедура"}: −${cost} монет, +${actual} энергии. День продолжается.`);
  }
  if (action === "claim") {
    const [,work,study,reward] = dailyGoal(s);
    if (s.daily_claimed) return fail("Награда за день уже получена.");
    if (s.daily_work < work || s.daily_study < study) return fail("Сначала выполни задание дня.");
    s.daily_claimed = true; s.coins += reward; s.xp += 10;
    return done(`Задание выполнено. +${reward} монет, +10 опыта.`);
  }
  if (action.startsWith("track_") && Object.hasOwn(tracks, action.slice(6))) {
    const track = action.slice(6);
    if (level(s) < 2) return fail("Профессию можно выбрать со 2-го уровня.");
    if (s.track === track) return fail("Ты уже выбрал эту профессию.");
    if (s.track && s.coins < trackChangeCost) return fail(`Для смены профессии нужно ${trackChangeCost} монет.`);
    if (s.track) s.coins -= trackChangeCost;
    s.track = track;
    return done(`Профессия выбрана: ${tracks[track][0]}.`);
  }
  if (action === "rest") {
    if (s.energy === 100) return fail("Энергия уже полная. Сначала поработай или поучись.");
    const income = (s.home ? 10 : 0) + (s.cafe ? 30 : 0);
    s.day++; s.energy = 100; s.coins += income; s.pending_event = true;
    s.daily_work = 0; s.daily_study = 0; s.daily_claimed = false; s.day_sleep_used = false;
    return done(`Новый день! Энергия восстановлена. Доход от имущества +${income} монет.`);
  }
  if (action === "home") {
    if (s.home) return fail("У тебя уже есть жильё.");
    if (s.coins < 250) return fail("Для покупки жилья нужно 250 монет.");
    s.coins -= 250; s.home = true;
    return done("Жильё куплено! Оно приносит 10 монет за новый день.");
  }
  if (action === "cafe") {
    if (s.cafe) return fail("У тебя уже есть кафе.");
    if (level(s) < 3 || s.coins < 600) return fail("Для покупки кафе нужны 3-й уровень и 600 монет.");
    s.coins -= 600; s.cafe = true;
    return done("Кафе открыто! Оно приносит 30 монет за новый день.");
  }
  return fail("Это действие сейчас недоступно.");
}
