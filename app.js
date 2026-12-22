import {newGame, normalizeSave, level, career, currentEvent, applyAction, tracks, trackChangeCost, dailyGoal, achievements, storyChapter, districtArt, avatars} from "./game.mjs";

const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const SAVE_KEY = "life-city-v1";
const tutorial = [
  ["Первый заработок", "Нажми «Работа». Ты получишь монеты и опыт, потратив энергию.", "work", "К работе"],
  ["Развивай навыки", "Учёба стоит 10 монет и 15 энергии. Со 2-го уровня можно выбрать профессию.", "study", "К учёбе"],
  ["Начни новый день", "Отдых восстановит энергию. С каждым новым днём появляется событие.", "rest", "К отдыху"],
  ["Прими решение", "Выбери один из вариантов события. Решение принесёт монеты или опыт.", "event", "К событию"],
];
let state = newGame(), page = "city", cloud = null, saving = false, dirty = false;
let saveStatus = "На устройстве", toastTimer;

const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const progress = (value, color = "var(--gold)") =>
  `<div class="progress" aria-hidden="true"><span style="width:${Math.min(100, Math.max(0,value))}%;--bar:${color}"></span></div>`;
const fmt = n => new Intl.NumberFormat("ru-RU").format(n);

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function localSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
  catch { saveStatus = "Локальное сохранение недоступно"; }
}

function timedCall(call) {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), 5000);
    try { call((...args) => { clearTimeout(timer); resolve(args); }); }
    catch { clearTimeout(timer); resolve(null); }
  });
}

async function saveCloud() {
  if (!cloud || saving) return;
  saving = true;
  while (dirty) {
    dirty = false;
    const result = await timedCall(callback => cloud.setItem(SAVE_KEY, JSON.stringify(state), callback));
    const ok = result && !result[0] && result[1];
    saveStatus = ok ? "Сохранено в Telegram" : "На устройстве";
  }
  saving = false;
  const label = document.querySelector("[data-save-status]");
  if (label) label.textContent = saveStatus;
}

function persist() {
  state.updatedAt = Date.now();
  localSave();
  if (cloud) { dirty = true; saveCloud(); }
}

function readLocal() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    return normalizeSave(data);
  } catch { return null; }
}

async function telegram() {
  if (!window.Telegram?.WebApp && /tgWebApp/i.test(location.hash + location.search)) {
    await new Promise(resolve => {
      const script = document.createElement("script");
      script.src = "https://telegram.org/js/telegram-web-app.js";
      script.onload = script.onerror = resolve;
      document.head.append(script);
      setTimeout(resolve, 3500);
    });
  }
  const tg = window.Telegram?.WebApp;
  if (!tg) return;
  tg.ready(); tg.expand();
  if (tg.isVersionAtLeast?.("6.9") && tg.CloudStorage) cloud = tg.CloudStorage;
}

function stat(label, value, symbol, color, extra = "") {
  return `<div class="stat ${color}"><div class="stat-icon">${icon(symbol)}</div>
    <div class="stat-copy"><div class="stat-label">${label}</div><span class="stat-value">${value}</span>${extra}</div></div>`;
}

function hero() {
  const first = state.day === 1 && state.xp === 0;
  const district = districtArt(state), night = state.day % 2 === 0;
  return `<section class="hero ${night?"night":""}" aria-label="Центральный район">
    <div class="hero-art"><img src="assets/${district}.webp" alt="${night?"Ночной":"Вечерний"} городской квартал" fetchpriority="high"></div>
    <div class="hero-copy"><div class="eyebrow">День ${String(state.day).padStart(2,"0")} · Твой город</div>
      <h1>Твой город.<br> <span>Твоя история.</span></h1>
      <p>Развивай карьеру, открывай бизнес и выбирай, какой будет твоя жизнь.</p>
      <button class="primary" data-${first ? 'action="work"' : 'command="actions"'}>${first ? "Начать работу" : "К действиям"} ${icon("arrow")}</button>
    </div><div class="location">${icon("pin")} ${state.home || state.cafe ? "Твой квартал" : "Центральный район"}</div>
  </section>`;
}

function stats() {
  return `<section class="stats" aria-label="Показатели персонажа">
    ${stat("Баланс", fmt(state.coins), "coin", "gold")}
    ${stat("Энергия", `${state.energy}<small> / 100</small>`, "bolt", "cyan", progress(state.energy,"#78ccdc"))}
    ${stat("Уровень", level(state), "level", "violet", progress(state.xp%50,"#ae9aff"))}
  </section>`;
}

function actionCard(action, title, description, art) {
  const recommended = !state.tutorialHidden && tutorial[state.tutorial]?.[2] === action;
  return `<button class="action-card ${recommended ? "recommended" : ""}" data-action="${action}" ${state.pending_event ? "disabled" : ""}>
    <div class="card-art art-${art}"><img src="assets/${art}.webp" alt=""></div>
    <div class="card-copy"><div class="card-heading">${title} ${icon("arrow")}</div><p>${description}</p></div>
  </button>`;
}

function guide() {
  if (state.tutorialHidden || state.tutorial === 4) return "";
  const [title, body, target, label] = tutorial[state.tutorial];
  return `<section class="panel tutorial" id="tutorial"><div class="panel-kicker">${icon("book")} Обучение</div>
    <div class="steps" aria-label="Шаг ${state.tutorial+1} из 4">${[0,1,2,3].map(i => `<span class="${i<=state.tutorial?"done":""}"></span>`).join("")}</div>
    <div class="step-label">Шаг ${state.tutorial+1} из 4</div><h3>${title}</h3><p>${body}</p>
    <button class="text-button" data-command="focus-${target}">${label}</button>
    <button class="text-button" data-command="skip" style="display:block;color:#a6b3ca">Пропустить</button>
  </section>`;
}

function goal() {
  if (state.home && state.cafe) return `<section class="panel goal"><div class="goal-head">${icon("check")} Цели выполнены</div><p>У тебя есть жильё и собственное кафе.</p></section>`;
  const home = !state.home, price = home ? 250 : 600;
  return `<section class="panel goal"><div class="goal-head">${icon(home?"home":"cup")} Следующая цель</div>
    <div class="goal-row"><strong>${home?"Купить жильё":"Открыть кафе"}</strong><span>${fmt(state.coins)} / ${price}</span></div>
    ${progress(state.coins/price*100)}<p>${home?"Доход 10 монет за день.":"Нужен 3-й уровень. Доход 30 монет за день."}</p>
    <button class="text-button" data-page="property">Открыть имущество</button></section>`;
}

function eventPanel() {
  if (!state.pending_event) return "";
  const [title, a, b] = currentEvent(state);
  return `<section class="event-panel" id="event"><div class="panel-kicker" style="color:var(--gold)">Событие дня</div>
    <h3>${title}</h3><p>Выбери один вариант, чтобы продолжить.</p>
    <div class="event-choices"><button class="secondary" data-action="event_a">${a[0]}</button>
    <button class="secondary" data-action="event_b">${b[0]}</button></div></section>`;
}

function dailyPanel() {
  const [title, work, study, reward] = dailyGoal(state);
  const done = Math.min(state.daily_work,work)+Math.min(state.daily_study,study);
  const total = work+study;
  const ready = done === total && !state.pending_event;
  const details = [work ? `Работа ${Math.min(state.daily_work,work)}/${work}` : "",
    study ? `Учёба ${Math.min(state.daily_study,study)}/${study}` : ""].filter(Boolean).join(" · ");
  return `<section class="panel daily-panel"><div class="goal-head">${icon("check")} Задание дня</div>
    <h3>${title}</h3><p>${details} · Награда: ${reward} монет и 10 опыта.</p>
    ${progress(done/total*100)}
    ${state.daily_claimed ? '<p>Награда получена.</p>' : `<button class="secondary" data-action="claim" ${ready?"":"disabled"}>Получить награду</button>`}
    <p>Забери награду до перехода к новому дню.</p></section>`;
}

function storyPanel() {
  const finished = state.story_step === 3;
  return `<section class="panel story-panel"><div class="goal-head">${icon("book")} История мастерской</div>
    <p>${finished ? "Мастерская открыта." : "Помоги Мире открыть мастерскую во дворе."}</p>
    <p>${finished ? "Завершено 3 из 3" : `Глава ${state.story_step+1} из 3`}</p>
    <button class="text-button" data-page="story">${finished ? "Посмотреть итог" : "Открыть историю"}</button></section>`;
}

function storyPage() {
  const chapter = storyChapter(state);
  const waiting = state.story_day === state.day;
  let content;
  if (!chapter) {
    content = `<h2>История завершена</h2><p>Мастерская открыта. ${state.story_route==="art" ?
      "Афиша помогла собрать художников." : "Ты помог собрать соседей и материалы."}</p>`;
  } else if (waiting || state.pending_event) {
    content = `<h2>${waiting ? "Следующая глава завтра" : "Сначала заверши событие дня"}</h2>
      <button class="text-button" data-page="city">Вернуться в город</button>`;
  } else {
    const [title, body, choices] = chapter;
    content = `<h2>${title}</h2><p>${body}</p><div class="story-choices">
      ${choices.map(([label,energy,cost],i)=>`<button class="secondary" data-action="story_${state.story_step}_${i===0?"a":"b"}"
        ${state.energy<energy || state.coins<cost ? "disabled" : ""}>${label}</button>`).join("")}</div>`;
  }
  return `<div class="page-head"><h1 class="page-title">История мастерской</h1>
    <p class="page-sub">Глав завершено · ${state.story_step}/3</p></div>${stats()}
    <section class="panel story-content">
      <div class="story-illustration"><img src="assets/workshop.webp" alt="Мира у рабочего стола в мастерской"></div>
      ${content}
    </section>
    <button class="text-button" data-page="city">В город</button>`;
}

function cityPage() {
  return `${hero()}${stats()}<div class="home-grid"><section id="actions">
    <div class="section-head"><div><h2>Чем займёмся?</h2><p>Выбери действие для текущего дня.</p></div></div>
    ${eventPanel()}<div class="action-grid">
      ${actionCard("work","Работа",`−${state.track==="engineer"?15:20} энергии · монеты и опыт`,"work")}
      ${actionCard("study","Учёба",`−10 монет · +${state.track==="design"?30:25} опыта`,"study")}
      ${actionCard("rest","Отдых","Новый день · энергия 100","rest")}
    </div>${dailyPanel()}</section><aside class="side-stack">${guide()}${goal()}${storyPanel()}</aside></div>`;
}

function propertyCard(kind, title, price, income, owned, locked) {
  const unavailable = owned || locked || state.coins < price || state.pending_event;
  const caption = owned ? "Уже куплено" : locked ? "Нужен 3-й уровень" : state.coins < price ? "Недостаточно монет" : "Купить";
  return `<article class="property-card"><div class="card-art art-${kind==="home"?"rest":"cafe"}"><img src="assets/${kind==="home"?"rest":"cafe"}.webp" alt=""></div>
    <div class="card-copy"><div class="card-heading">${title}</div><p>${price} монет · +${income} за день</p>
    <button class="secondary" data-action="${kind}" ${unavailable?"disabled":""}>${caption}</button></div></article>`;
}

function propertyPage() {
  return `<div class="page-head"><h1 class="page-title">Имущество</h1><p class="page-sub">Покупай активы и получай доход при переходе к новому дню.</p></div>
    ${stats()}${state.pending_event ? '<p class="page-sub">Сначала заверши событие в разделе «Город».</p><br>' : ""}
    <div class="property-grid">${propertyCard("home","Свой дом",250,10,state.home,false)}
    ${propertyCard("cafe","Городское кафе",600,30,state.cafe,level(state)<3)}</div>`;
}

function profilePage() {
  const careers = ["Стажёр","Специалист","Менеджер","Эксперт"];
  const milestones = achievements(state);
  return `<div class="page-head"><h1 class="page-title">Профиль</h1><p class="page-sub">День ${state.day} · ${career(state)}</p></div>
    ${stats()}<div class="profile-grid"><section class="panel"><div class="goal-head">${icon("level")} Карьера</div>
    <h3>Уровень ${level(state)}</h3><p>${state.xp%50} из 50 опыта до следующего уровня</p>${progress(state.xp%50,"#ae9aff")}
    <div class="career-list">${careers.map((name,i)=>`<div class="career-row ${Math.min(level(state)-1,3)===i?"current":""}"><span class="career-number">${i+1}</span> ${name}</div>`).join("")}</div></section>
    <section class="panel"><div class="goal-head">${icon("coin")} Достижения · ${milestones.filter(([, , earned])=>earned).length}/${milestones.length}</div>
    ${milestones.map(([name,hint,earned])=>`<div class="achievement ${earned?"":"locked"}">${icon(earned?"check":"level")}<div><strong>${name}</strong><small>${hint}</small></div></div>`).join("")}
    <button class="text-button" data-command="help">Открыть обучение</button></section>
    <section class="panel track-panel"><div class="goal-head">${icon("work")} Профессия</div>
      <p>Первый выбор доступен со 2-го уровня. Смена профессии стоит ${trackChangeCost} монет.</p>
      <div class="track-list">${Object.entries(tracks).map(([key,[name,description]]) => {
        const selected = state.track===key;
        const locked = level(state)<2 || (state.track && state.coins<trackChangeCost);
        return `<article class="track-item ${selected?"selected":""}"><h3>${name}</h3><p>${description}</p>
          <button class="secondary" data-action="track_${key}" ${selected||locked||state.pending_event?"disabled":""}>
            ${selected?"Выбрано":level(state)<2?"Со 2-го уровня":state.track?"Сменить":"Выбрать"}</button></article>`;
      }).join("")}</div></section>
    <section class="panel avatar-panel"><div class="goal-head">${icon("user")} Внешность</div>
      <p>Выбери портрет персонажа.</p><div class="avatar-list">
      ${Object.entries(avatars).map(([key,name])=>`<button class="avatar-card ${state.avatar===key?"selected":""}"
        data-action="avatar_${key}" aria-pressed="${state.avatar===key}" ${state.pending_event?"disabled":""}>
        <img src="assets/avatar-${key}.webp" alt=""><strong>${name}</strong></button>`).join("")}
      </div></section></div>`;
}

function render() {
  app.innerHTML = (page==="city" ? cityPage() : page==="property" ? propertyPage() :
    page==="story" ? storyPage() : profilePage()) +
    `<footer class="page-sub" style="margin-top:24px">Прогресс · <span data-save-status>${saveStatus}</span></footer>`;
  app.setAttribute("aria-busy","false");
  document.querySelectorAll(".navigation [data-page]").forEach(b =>
    b.dataset.page===page ? b.setAttribute("aria-current","page") : b.removeAttribute("aria-current"));
}

function go(next) {
  page = next; render(); window.scrollTo({top:0, behavior:"instant"});
}

function focusAction(target) {
  if (page !== "city") go("city");
  const el = target === "event" ? document.querySelector("#event") :
    document.querySelector(`.action-card[data-action="${target}"]`);
  if (el) { el.scrollIntoView({behavior:"smooth",block:"center"}); if (!el.disabled) el.focus({preventScroll:true}); }
  else notify("Сначала заверши текущее событие в городе.");
}

document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.page) { go(b.dataset.page); return; }
  const action = b.dataset.action;
  if (action) {
    const result = applyAction(state, action);
    if (result.changed) { state = result.state; persist(); render(); }
    notify(result.message);
    if (action==="rest" && result.changed) document.querySelector("#event")?.scrollIntoView({behavior:"smooth",block:"center"});
    return;
  }
  const command = b.dataset.command;
  if (command==="help") {
    state = {...state, tutorialHidden:false, tutorial:state.tutorial===4?0:state.tutorial};
    persist(); go("city"); document.querySelector("#tutorial")?.scrollIntoView({behavior:"smooth",block:"center"});
  } else if (command==="skip") {
    state = {...state,tutorialHidden:true}; persist(); render();
  } else if (command==="actions") {
    document.querySelector("#actions")?.scrollIntoView({behavior:"smooth",block:"start"});
  } else if (command?.startsWith("focus-")) focusAction(command.slice(6));
});

async function start() {
  state = readLocal() || newGame();
  await telegram();
  if (cloud) {
    const result = await timedCall(callback => cloud.getItem(SAVE_KEY, callback));
    if (!result || result[0]) { cloud = null; }
    else {
      let remote = null;
      try { remote = normalizeSave(JSON.parse(result[1])); } catch {}
      if (remote && remote.updatedAt >= state.updatedAt) { state = remote; saveStatus = "Сохранено в Telegram"; localSave(); }
      else if (state.updatedAt) { dirty = true; saveCloud(); }
    }
  }
  render();
}

start().catch(() => { render(); notify("Не удалось подключить сохранение Telegram."); });
