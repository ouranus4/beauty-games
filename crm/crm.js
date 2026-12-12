(() => {
"use strict";

/* ---------- Справочники ---------- */
const L = {
  day: ["Вт", "Чт", "Сб"],
  format: ["Урок", "Практика", "Нетворкинг", "Эфир вопрос-ответ"],
  lesson: ["Идея", "Предложено спикеру", "Согласовано", "Материалы готовы", "Проведено"],
  role: ["Эксперт программы", "Звезда-поддержка", "Судья", "Коуч"],
  contact: ["Не писали", "Написали, ждём", "В диалоге", "Договорились", "Отказ"],
  who: ["Ирина", "Ольга", "Татьяна", "Сергей", "Мария", "Валентин"],
  lang: ["Укр", "Рус", "Оба"],
  niche: ["Перманент", "Косметолог", "Другое"],
  source: ["Амбассадор", "Знакомые Ирины", "Instagram", "TikTok", "YouTube", "Таргет", "Сайт", "Ивент", "Другое"],
  cand: ["Новая", "Написали", "Ответила", "Созвон назначен", "Думает", "Бронь", "Оплатила", "Отказ", "Следующий сезон"],
  pack: ["Старт", "Бизнес", "VIP"],
  ptype: ["Куратор / амбассадор", "Партнёр-продавец", "Бренд / спонсор", "Инфлюенсер"],
  task: ["Нужно сделать", "В работе", "Готово", "Отменено"],
  meet: ["Запланирована", "Прошла", "Отменена"],
  owner: ["Ирина", "Ольга", "Татьяна", "Сергей", "Мария", "Валентин", "Олександра", "Все"],
  touch: ["Сообщение", "Звонок", "Созвон", "Встреча", "Оплата", "Другое"],
  fintype: ["Доход", "Расход"],
  fincat: ["Оплата участницы", "Бронь", "Реклама и таргет", "Сервисы и подписки", "Гонорары спикерам", "Комиссия куратору", "Призы и подарки", "Съёмка и монтаж", "Поездки", "Другое"],
  cur: ["EUR", "UAH", "USD", "GEL"],
  finstatus: ["Оплачено", "Ожидается", "Отменено"],
  roles: ["Основательница", "Руководитель проекта", "Продажи", "Маркетинг и стратегия", "Контент и SMM", "Техника и сайт", "Ведущий", "Эксперт / спикер", "Куратор", "Финансы", "Видео", "Ассистент"],
};
const CAND_OPEN = ["Новая", "Написали", "Ответила", "Созвон назначен", "Думает", "Бронь"];
const TASK_DONE = ["Готово", "Отменено"];
const TONE = {
  ok: ["Доход", "Договорились", "Оплатила", "Проведено", "Согласовано", "Бронь", "Готово", "Прошла"],
  warn: ["В работе", "Запланирована", "В диалоге", "Думает", "Созвон назначен", "Ответила", "Предложено спикеру", "Материалы готовы", "Написали, ждём", "Написали"],
  bad: ["Расход", "Отказ", "Отменено", "Отменена"],
};
const tone = s => TONE.ok.includes(s) ? "ok" : TONE.warn.includes(s) ? "warn" : TONE.bad.includes(s) ? "bad" : "";
const SEASON_START = new Date(2026, 11, 21);

/* ---------- Даты вида «4.12» или «4.12.2026» ---------- */
const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
function parseDay(s) {
  const m = String(s || "").match(/(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?/);
  if (!m) return null;
  let y = m[3] ? +m[3] : TODAY.getFullYear(); if (y < 100) y += 2000;
  const d = new Date(y, +m[2] - 1, +m[1]);
  if (!m[3] && d - TODAY < -183 * 864e5) d.setFullYear(y + 1);
  return d;
}
const overdue = s => { const d = parseDay(s); return !!d && d < TODAY; };
const isToday = s => { const d = parseDay(s); return !!d && +d === +TODAY; };
const money = v => { const n = parseFloat(String(v || "").replace(",", ".").replace(/[^\d.]/g, "")); return isNaN(n) ? 0 : n; };
const eur = n => n.toLocaleString("ru-RU") + " €";
const CUR_SIGN = { EUR: " €", UAH: " ₴", USD: " $", GEL: " ₾" };
const fmtMoney = (v, c) => (Number(v) || 0).toLocaleString("ru-RU") + (CUR_SIGN[c || "EUR"] || " " + c);
function finTotals(list) {
  const t = {};
  for (const r of list) {
    if (r.status === "Отменено") continue;
    const c = r.currency || "EUR", a = Number(r.amount) || 0;
    const x = t[c] = t[c] || { inc: 0, exp: 0, wait: 0 };
    if (r.status === "Ожидается") { if (r.type !== "Расход") x.wait += a; continue; }
    if (r.type === "Расход") x.exp += a; else x.inc += a;
  }
  return t;
}

/* ---------- Сущности ---------- */
const ENT = {
  finance: {
    title: "Финансы", sub: "Доходы и расходы проекта", icon: "coin", one: "операцию",
    status: "type", statuses: L.fintype, nameField: "title", who: "person",
    badge: r => ({ text: (r.type === "Расход" ? "−" : "+") + fmtMoney(r.amount, r.currency), tone: r.status === "Отменено" ? "" : r.type === "Расход" ? "bad" : "ok" }),
    line: r => [r.category, r.date, r.status && r.status !== "Оплачено" ? r.status : ""].filter(Boolean).join(" · "),
    next: r => [r.client, r.note].filter(Boolean).join(" — "),
    sort: (a, b) => (parseDay(b.date) || 0) - (parseDay(a.date) || 0),
    fields: [
      ["title", "За что", "text", 1], ["type", "Тип", L.fintype], ["category", "Категория", L.fincat], ["amount", "Сумма", "num"],
      ["currency", "Валюта", L.cur], ["date", "Дата", "date"], ["status", "Статус", L.finstatus], ["person", "Кто внёс / ответственный", "people"],
      ["client", "Клиент или кому платили"], ["note", "Комментарий", "area"],
    ],
  },
  tasks: {
    title: "Задачи", sub: "Кто что делает и к какому сроку", icon: "ticket", one: "задачу",
    status: "status", statuses: L.task, nameField: "text", who: "owner",
    line: r => [r.due ? "срок " + r.due : "", r.author ? "от: " + r.author : "", r.meeting].filter(Boolean).join(" · "),
    next: r => r.note || "", late: r => !TASK_DONE.includes(r.status) && overdue(r.due),
    sort: (a, b) => (TASK_DONE.includes(a.status) - TASK_DONE.includes(b.status)) || ((parseDay(a.due) || 9e15) - (parseDay(b.due) || 9e15)),
    fields: [
      ["text", "Задача", "text", 1], ["owner", "Кому (кто делает)", "people"], ["due", "Срок", "date"], ["status", "Статус", L.task],
      ["author", "Кто поставил", "people"], ["meeting", "Откуда задача (встреча)"], ["note", "Комментарий", "area"],
    ],
  },
  meetings: {
    title: "Встречи", sub: "Планёрки и созвоны: записи, конспекты, расшифровки", icon: "tv", one: "встречу",
    status: "status", statuses: L.meet, nameField: "title",
    line: r => [r.date, r.time].filter(Boolean).join(", "),
    next: r => [mediaList(r).some(m => !m.audio) ? "видео" : "", mediaList(r).some(m => m.audio) ? "аудио" : "", r.summary ? "конспект" : "", r.transcript ? "расшифровка" : ""].filter(Boolean).join(" · "),
    sort: (a, b) => (parseDay(b.date) || 0) - (parseDay(a.date) || 0),
    fields: [
      ["title", "Название", "text", 1], ["date", "Дата", "date"], ["time", "Время"], ["status", "Статус", L.meet],
      ["participants", "Участники", "area"], ["media", "Видео и аудио: по одному файлу в строке, «Название | ссылка на файл в Google Drive»", "area"],
      ["recording", "Папка с записями (Google Drive)", "link"],
      ["summary", "Конспект", "long"], ["transcript", "Расшифровка", "long"], ["note", "Комментарий", "area"],
    ],
  },
  candidates: {
    title: "Продажи", sub: "Клиенты по этапам и история касаний", icon: "shop", one: "клиента",
    status: "status", statuses: L.cand, board: true, who: "owner",
    line: r => [r.niche, r.location, r.package, r.amount ? r.amount + " €" : ""].filter(Boolean).join(" · "),
    next: r => r.next_step ? (r.next_date ? r.next_date + " — " : "") + r.next_step : "",
    late: r => CAND_OPEN.includes(r.status) && overdue(r.next_date),
    fields: [
      ["name", "Имя", "text", 1], ["contact", "Instagram / Telegram"], ["phone", "Телефон"], ["location", "Страна, город"],
      ["niche", "Ниша", L.niche], ["source", "Источник", L.source], ["referrer", "Кто привёл"],
      ["status", "Этап", L.cand], ["owner", "Ответственный", "people"], ["added_on", "Дата обращения", "date"],
      ["next_step", "Следующий шаг"], ["next_date", "Дата шага", "date"], ["package", "Пакет", L.pack], ["amount", "Сумма, €"],
      ["pain", "Запрос и боль клиента", "area"], ["objection", "Сомнения и возражения", "area"], ["note", "Комментарий", "area"],
    ],
  },
  speakers: {
    title: "Спикеры", sub: "Эксперты программы, звёзды, судьи и коучи", icon: "star", one: "спикера",
    status: "status", statuses: L.contact, who: "writer",
    line: r => [r.role, r.topic, r.week ? "неделя " + r.week : ""].filter(Boolean).join(" · "),
    next: r => r.next_step || r.note || "",
    fields: [
      ["name", "Имя", "text", 1], ["role", "Роль", L.role], ["topic", "Тема / экспертиза"], ["week", "Неделя программы"],
      ["contact", "Instagram / контакт"], ["country", "Страна"], ["lang", "Язык", L.lang], ["writer", "Кто пишет", "people"],
      ["status", "Статус", L.contact], ["terms", "Условия"], ["next_step", "Следующий шаг"], ["note", "Комментарий", "area"],
    ],
  },
  program: {
    title: "Программа", sub: "«От бьюти-мастера до лидера индустрии»: 12 недель онлайна и финал в Тбилиси", icon: "program", one: "неделю или блок",
    status: "status", statuses: L.lesson, nameField: "topic",
    line: r => r.speaker ? "Ведут: " + r.speaker : "Спикер не назначен",
    warn: r => r.gap ? "Не хватает: " + r.gap : "",
    next: r => r.assignment ? "Задание на баллы: " + r.assignment : "",
    group: r => r.block || (r.week ? "Неделя " + r.week : "Без недели"),
    sort: (a, b) => (a.week || 99) - (b.week || 99),
    fields: [
      ["topic", "Тема недели / дня", "text", 1], ["block", "Месяц / блок"], ["week", "Порядок (неделя)", "num"], ["status", "Статус", L.lesson],
      ["content", "Что внутри", "long"], ["assignment", "Задание на баллы", "area"], ["speaker", "Кто ведёт", "area"], ["gap", "Кого не хватает"],
      ["date", "Дата", "date"], ["materials", "Материалы (ссылка)", "link"], ["note", "Комментарий", "area"],
    ],
  },
  schedule: {
    title: "Расписание", sub: "Уроки потока по датам: кто ведёт, ссылка на эфир, запись", icon: "calendar", one: "урок",
    status: "status", statuses: L.lesson, nameField: "title",
    line: r => [r.date ? r.date + (r.time ? ", " + r.time : "") : "дата не назначена", r.format, r.duration].filter(Boolean).join(" · "),
    warn: r => r.speaker ? "" : "Спикер не назначен",
    next: r => r.speaker ? "Ведёт: " + r.speaker : "",
    group: r => r.week ? "Неделя " + r.week + (weekTitle(r.week) ? " · " + weekTitle(r.week) : "") : "Без недели",
    sort: (a, b) => (a.week || 99) - (b.week || 99) || ((parseDay(a.date) || 9e15) - (parseDay(b.date) || 9e15)) || String(a.time || "").localeCompare(String(b.time || "")),
    fields: [
      ["title", "Тема урока", "text", 1], ["week", "Неделя программы", "num"], ["date", "Дата", "date"], ["time", "Время (Киев)"],
      ["format", "Формат", L.format], ["duration", "Длительность"], ["speaker", "Кто ведёт", "speaker"], ["status", "Статус", L.lesson],
      ["link", "Ссылка на эфир (Zoom)", "link"], ["recording", "Запись", "link"], ["materials", "Материалы и задание", "link"], ["note", "Комментарий", "area"],
    ],
  },
  partners: {
    title: "Партнёры", sub: "Кураторы, амбассадоры, бренды и спонсоры", icon: "crown", one: "партнёра",
    status: "status", statuses: L.contact, who: "owner",
    line: r => [r.type, r.country, r.terms].filter(Boolean).join(" · "),
    next: r => r.next_step || "",
    fields: [
      ["name", "Имя / компания", "text", 1], ["type", "Тип", L.ptype], ["country", "Страна"], ["audience", "Аудитория"],
      ["contact", "Контакт"], ["terms", "Условия"], ["owner", "Кто ведёт", "people"], ["status", "Статус", L.contact],
      ["next_step", "Следующий шаг"], ["note", "Комментарий", "area"],
    ],
  },
};
const PAGES = {
  dash: { title: "Дашборд", sub: "Сводка по продажам, задачам и программе", icon: "chart" },
  mine: { title: "Мои задачи", sub: "Что сделать сегодня и дальше: задачи и шаги по моим клиентам", icon: "trophy" },
  stats: { title: "Эффективность", sub: "Кто сколько сделал и успевает ли в срок", icon: "crown" },
  team: { title: "Команда", sub: "Кто есть кто и у кого есть доступ", icon: "team" },
};
const NAV = ["dash", "mine", "candidates", "finance", "tasks", "meetings", "speakers", "program", "schedule", "partners", "stats", "team"];
const TABLES = [...Object.keys(ENT), "touches", "team"];
let PEOPLE = [];

/* ---------- Утилиты ---------- */
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SVGNS = "http://www.w3.org/2000/svg";
function icon(name) {
  const P = window.BG_ICONS || {};
  if (P[name]) { const i = document.createElement("img"); i.className = "pi"; i.src = P[name]; i.alt = ""; i.setAttribute("aria-hidden", "true"); return i; }
  const s = document.createElementNS(SVGNS, "svg"); s.setAttribute("aria-hidden", "true"); const u = document.createElementNS(SVGNS, "use"); u.setAttribute("href", "#i-" + name); s.append(u); return s; }
const PAL = ["#B0245E", "#7D2843", "#8A5A1F", "#2F6E59", "#3C4E8C", "#6B3C8C", "#A0412D", "#26707A"];
function avatar(name, _url, small) {
  const a = el("span", "av" + (small ? " s" : ""));
  const n = String(name || "?").trim();
  let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  a.style.setProperty("--c", PAL[h % PAL.length]);
  a.textContent = n.split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  a.title = n;
  return a;
}
let toastT;
const toast = t => { const x = $("toast"); x.textContent = t; x.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => x.classList.remove("on"), 2600); };
const fmtTime = iso => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
const ERR_RU = {
  "Invalid login credentials": "Неверная почта или пароль.",
  "User already registered": "Такая почта уже зарегистрирована. Войдите.",
  "Email not confirmed": "Почта не подтверждена: откройте письмо и нажмите ссылку.",
};
const errText = e => {
  if (e && (e.code === "invalid_argument" || e.code === "not_granted")) return "Нет прав на это действие. Попросите владельца CRM открыть вам доступ «Редактор».";
  if (e && e.code === "quota_exceeded") return "База заполнена. Удалите старые записи.";
  return ERR_RU[e && e.message] || (e && e.message) || "Не получилось. Попробуйте ещё раз.";
};
function ask(text, okLabel) {
  return new Promise(res => {
    const d = $("ask"); $("askText").textContent = text; $("askOk").textContent = okLabel || "Удалить";
    const done = v => { d.close(); res(v); };
    $("askOk").onclick = () => done(true); $("askNo").onclick = () => done(false);
    d.oncancel = () => res(false);
    d.showModal();
  });
}

/* ---------- Хранилище: Supabase, Claude или демо ---------- */
const CFG = window.BG_CRM || {};
// Ссылка из письма-приглашения: запомнить до того, как Supabase очистит адрес.
let URL_TYPE = (location.hash.match(/type=([a-z]+)/) || [])[1] || "";
function askNewPassword(text) {
  URL_TYPE = "";
  show("auth"); setMode("new");
  $("tabIn").parentElement.hidden = true; $("aEmail").closest("label").hidden = true;
  msg(text, "ok");
}
let api, MODE = "demo";

function supabaseApi() {
  const sb = window.supabase.createClient(CFG.url, CFG.key);
  const unwrap = ({ data, error }) => { if (error) throw error; return data; };
  let profiles = [];
  return {
    auth: true,
    async session() { return (await sb.auth.getSession()).data.session; },
    async signIn(email, password) { unwrap(await sb.auth.signInWithPassword({ email, password })); },
    async signUp(email, password, name) { return unwrap(await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: location.href.split("#")[0] } })); },
    async reset(email) { unwrap(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] })); },
    async setPassword(password) { unwrap(await sb.auth.updateUser({ password })); },
    async signOut() { await sb.auth.signOut(); location.reload(); },
    onRecovery(fn) { sb.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") fn(); }); },
    async me() {
      const s = await this.session(); if (!s) return null;
      const p = unwrap(await sb.from("profiles").select("*").eq("id", s.user.id).maybeSingle());
      if (!p) return null;
      return { id: p.id, email: p.email || "", name: p.name || p.email, title: p.title || "", role: p.title || (p.role === "admin" ? "Админ" : "Команда"), owner: p.role === "admin", admin: p.role === "admin", canWrite: true, status: p.approved ? "active" : "pending" };
    },
    async list(t) { try { return unwrap(await sb.from(t).select("*").order("id")); } catch { return []; } },
    async insert(t, row) { return unwrap(await sb.from(t).insert(row).select().single()); },
    async update(t, id, patch) { return unwrap(await sb.from(t).update(patch).eq("id", id).select().single()); },
    async remove(t, id) { unwrap(await sb.from(t).delete().eq("id", id)); },
    async access() {
      profiles = unwrap(await sb.from("profiles").select("*").order("created_at"));
      return {
        pending: profiles.filter(p => !p.approved).map(p => ({ id: p.id, name: p.name || p.email, role: p.email, at: p.created_at })),
        members: profiles.filter(p => p.approved).map(p => ({ id: p.id, name: p.name || p.email, role: p.title || (p.role === "admin" ? "Админ" : "Команда"), admin: p.role === "admin" })),
      };
    },
    async people() {
      const p = unwrap(await sb.from("profiles").select("id,name,email,title,approved,role").eq("approved", true));
      if (!profiles.length) profiles = p;
      return p.map(x => ({ id: x.id, name: x.name || x.email, title: x.title || "", admin: x.role === "admin" }));
    },
    async setMyProfile(name, title) { unwrap(await sb.rpc("set_my_profile", { new_name: name, new_title: title })); },
    async tgStatus() { return unwrap(await sb.rpc("tg_status")); },
    async tgLink() { return unwrap(await sb.rpc("tg_link")); },
    async tgUnlink() { unwrap(await sb.rpc("tg_unlink")); },
    async updatePerson(id, d) { unwrap(await sb.from("profiles").update({ name: d.name, title: d.title, role: d.admin ? "admin" : "member" }).eq("id", id)); },
    async names() { return Object.fromEntries(profiles.map(p => [p.id, p.name || p.email])); },
    async approve(id) { unwrap(await sb.from("profiles").update({ approved: true }).eq("id", id)); },
    async reject(id) { unwrap(await sb.from("profiles").delete().eq("id", id)); },
    async revoke(id) { unwrap(await sb.from("profiles").update({ approved: false }).eq("id", id)); },
    watch() {},
  };
}

async function claudeApi(db, user) {
  const myId = user ? await user.id() : null;
  const cache = {}, ready = {};
  let onChange = () => {};
  for (const t of TABLES) {
    ready[t] = new Promise(res => {
      const timer = setTimeout(() => { cache[t] = cache[t] || []; res(); }, 10000);
      db.collection(t).onSnapshot(s => {
        cache[t] = s.docs.map(d => ({ ...d.data(), id: d.id }));
        if (!s.metadata.fromCache) { clearTimeout(timer); res(); }
        onChange(t);
      }, () => { clearTimeout(timer); cache[t] = cache[t] || []; res(); });
    });
  }
  const stamp = () => ({ updated_at: new Date().toISOString(), updated_by: myId });
  let memberNames = {};
  return {
    auth: false,
    async session() { return { user: { id: myId } }; },
    async me() {
      const v = user ? await user.me() : { name: "", canEdit: false, isOwner: false, avatarUrl: "" };
      const w = user ? await user.can("data.write") : null;
      const base = { id: myId, name: v.name || "Вы", avatar: v.avatarUrl, owner: !!v.isOwner, admin: !!v.canEdit, canWrite: w !== false };
      if (base.owner) return { ...base, role: "Владелец CRM", status: "active" };
      if (!myId) return { ...base, status: "pending", noId: true };
      const m = await db.doc("members/" + myId).get();
      if (m.exists) { const d = m.data(); return { ...base, name: d.name || base.name, role: d.role || "Команда", status: "active" }; }
      const r = await db.doc("requests/" + myId).get();
      return { ...base, status: r.exists ? "pending" : "new" };
    },
    async list(t) { await ready[t]; return (cache[t] || []).map(r => ({ ...r })); },
    async insert(t, row) { const ref = await db.collection(t).add({ ...row, ...stamp(), created_by: myId }); return { ...row, id: ref.id }; },
    async update(t, id, patch) { await db.collection(t).doc(id).update({ ...patch, ...stamp() }); },
    async remove(t, id) { await db.collection(t).doc(id).delete(); },
    async requestAccess(data) { await db.doc("requests/" + myId).set({ ...data, at: new Date().toISOString() }); },
    async access() {
      const [m, r] = await Promise.all([db.collection("members").get(), db.collection("requests").get()]);
      const members = m.docs.map(d => ({ ...d.data(), id: d.id }));
      memberNames = Object.fromEntries(members.map(x => [x.id, x.name]));
      const known = new Set(members.map(x => x.id));
      return { members, pending: r.docs.map(d => ({ ...d.data(), id: d.id })).filter(x => !known.has(x.id)) };
    },
    async names(ids) {
      const out = { ...memberNames };
      const rest = ids.filter(i => !out[i]);
      if (user && rest.length) { const ps = await user.profiles(rest); for (const i of rest) out[i] = (ps[i] && ps[i].name) || ""; }
      return out;
    },
    async approve(id, req) { await db.doc("members/" + id).set({ name: req.name || "", role: req.role || "", roster: req.roster || null, approved_at: new Date().toISOString(), approved_by: myId }); await db.doc("requests/" + id).delete(); },
    async reject(id) { await db.doc("requests/" + id).delete(); },
    async revoke(id) { await db.doc("members/" + id).delete(); },
    async people() { const m = await db.collection("members").get(); return m.docs.map(d => ({ id: d.id, name: d.data().name, title: d.data().role || "" })); },
    async setMyProfile(name, title) { await db.doc("members/" + myId).update({ name, role: title }); },
    watch(fn) { onChange = fn; },
  };
}

function demoApi() {
  const KEY = "bg-crm-demo-v4";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const save = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  let db = load();
  if (!db) {
    db = { seq: 1, members: [{ id: "me", name: "Вы (демо)", role: "Владелец CRM" }], requests: [{ id: "p2", name: "Новый участник", role: "Менеджер по продажам", at: new Date().toISOString() }] };
    const seed = window.BG_SEED || {};
    for (const t of TABLES) db[t] = (seed[t] || []).map(r => ({ ...r, id: String(db.seq++), updated_at: new Date().toISOString() }));
    save(db);
  }
  const stamp = () => ({ updated_at: new Date().toISOString(), updated_by: "me" });
  const params = new URLSearchParams(location.search);
  return {
    auth: false,
    async session() { return { user: { id: "me" } }; },
    async me() {
      if (params.has("onboard")) return { id: "x", name: "Гость", owner: false, admin: false, canWrite: true, status: "new" };
      const m = db.members[0];
      const adm = !params.has("member");
      return { id: "me", name: m.name, title: m.title || "", role: m.title || "Владелец CRM", owner: adm, admin: adm, canWrite: true, status: "active" };
    },
    async list(t) { return (db[t] || []).map(r => ({ ...r })); },
    async insert(t, row) { const r = { ...row, id: String(db.seq++), ...stamp() }; (db[t] = db[t] || []).push(r); save(db); return r; },
    async update(t, id, patch) { Object.assign(db[t].find(x => x.id === id), patch, stamp()); save(db); },
    async remove(t, id) { db[t] = db[t].filter(x => x.id !== id); save(db); },
    async requestAccess(data) { db.requests.push({ id: "x", ...data }); save(db); },
    async access() { return { members: db.members.slice(), pending: db.requests.slice() }; },
    async names() { return Object.fromEntries(db.members.map(m => [m.id, m.name])); },
    async approve(id, req) { db.members.push({ id, name: req.name, role: req.role }); db.requests = db.requests.filter(r => r.id !== id); save(db); },
    async reject(id) { db.requests = db.requests.filter(r => r.id !== id); save(db); },
    async revoke(id) { db.members = db.members.filter(r => r.id !== id); save(db); },
    async tgStatus() { return window.BG_DEMO_TG || null; }, // проверка блока Telegram в демо: BG_DEMO_TG = { ready: true, linked: false }
    async tgLink() { return "https://t.me/demo?start=demo"; },
    async tgUnlink() { window.BG_DEMO_TG.linked = false; },
    async people() { return db.members.map(m => ({ id: m.id, name: m.name, title: m.title || m.role || "", admin: !!m.admin })); },
    async updatePerson(id, d) { Object.assign(db.members.find(m => m.id === id) || {}, { name: d.name, title: d.title, admin: d.admin }); save(db); },
    async setMyProfile(name, title) { Object.assign(db.members[0], { name, title }); save(db); },
    watch() {},
  };
}

async function pickBackend() {
  if (CFG.url && CFG.key && window.supabase && !window.BG_DEMO) { MODE = "supabase"; return supabaseApi(); }
  if (window.claude && typeof window.claude.use === "function") {
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    if (db) { MODE = "claude"; return claudeApi(db, user); }
  }
  MODE = "demo"; return demoApi();
}

function show(id) { for (const x of ["loading", "auth", "onboard", "pending", "app"]) $(x).hidden = x !== id; }

/* ---------- Вход по почте (версия на своём домене) ---------- */
let mode = "in";
function setMode(m) {
  mode = m;
  $("tabIn").setAttribute("aria-selected", m === "in");
  $("tabUp").setAttribute("aria-selected", m === "up");
  $("nameWrap").hidden = m !== "up";
  $("aForgot").hidden = m !== "in";
  $("aPass").autocomplete = m === "up" ? "new-password" : "current-password";
  $("aSubmit").textContent = m === "up" ? "Зарегистрироваться" : m === "new" ? "Сохранить пароль" : "Войти";
  $("aMsg").textContent = "";
}
const msg = (t, cls) => { const m = $("aMsg"); m.textContent = t; m.className = "msg " + (cls || ""); };
function wireAuth() {
  $("tabIn").onclick = () => setMode("in");
  $("tabUp").onclick = () => setMode("up");
  $("authForm").onsubmit = async e => {
    e.preventDefault();
    const email = $("aEmail").value.trim(), pass = $("aPass").value, name = $("aName").value.trim();
    if (mode !== "new" && !email) return msg("Введите почту.", "err");
    if (pass.length < 6) return msg("Пароль: минимум 6 символов.", "err");
    if (mode === "up" && !name) return msg("Введите имя, чтобы команда вас узнала.", "err");
    $("aSubmit").disabled = true;
    try {
      if (mode === "up") {
        const r = await api.signUp(email, pass, name);
        if (r && r.session) return boot();
        msg("Мы отправили письмо на " + email + ". Откройте его, нажмите ссылку и войдите.", "ok");
        setMode("in"); $("aEmail").value = email;
      } else if (mode === "new") { await api.setPassword(pass); toast("Пароль сохранён"); boot(); }
      else { await api.signIn(email, pass); boot(); }
    } catch (err) { msg(errText(err), "err"); }
    finally { $("aSubmit").disabled = false; }
  };
  $("aForgot").onclick = async () => {
    const email = $("aEmail").value.trim();
    if (!email) return msg("Впишите почту, и мы пришлём ссылку для нового пароля.", "err");
    try { await api.reset(email); msg("Ссылка для нового пароля отправлена на " + email + ".", "ok"); } catch (err) { msg(errText(err), "err"); }
  };
  api.onRecovery(() => askNewPassword("Придумайте новый пароль."));
  $("pOut").hidden = false;
  $("pOut").onclick = () => api.signOut();
}

/* ---------- Первый вход: выбрать себя ---------- */
async function showOnboard() {
  show("onboard");
  const roster = (await api.list("team")).sort((a, b) => (a.order || 99) - (b.order || 99));
  const box = $("roster"); box.textContent = "";
  let picked = null;
  const sync = () => {
    const other = $("otherBox").open && $("oName").value.trim();
    $("oSend").disabled = !(picked || other);
  };
  for (const r of roster) {
    const b = el("button", "pick"); b.type = "button"; b.setAttribute("aria-pressed", "false");
    const t = el("span", "pick-t"); t.append(el("span", "pick-n", r.name), el("span", "pick-r", r.role || ""));
    b.append(avatar(r.name), t);
    b.onclick = () => { picked = r; box.querySelectorAll(".pick").forEach(x => x.setAttribute("aria-pressed", x === b)); $("otherBox").open = false; sync(); };
    box.append(b);
  }
  $("otherBox").ontoggle = () => { if ($("otherBox").open) { picked = null; box.querySelectorAll(".pick").forEach(x => x.setAttribute("aria-pressed", "false")); } sync(); };
  $("oName").oninput = sync;
  $("oSend").onclick = async () => {
    const data = picked ? { roster: picked.id, name: picked.name, role: picked.role || "" } : { roster: null, name: $("oName").value.trim(), role: $("oRole").value.trim() };
    $("oSend").disabled = true;
    try { await api.requestAccess(data); boot(); }
    catch (e) { $("oMsg").textContent = errText(e); $("oMsg").className = "msg err"; $("oSend").disabled = false; }
  };
}

/* ---------- Рабочее пространство ---------- */
let ME = null, tab = "dash", rows = {}, names = {}, ACCESS = { members: [], pending: [] }, filter = "all", view = "board";
try { view = localStorage.getItem("bg-crm-view") || "board"; } catch {}
try { const h = location.hash.slice(1); if (NAV.includes(h)) tab = h; } catch {}

async function boot() {
  try {
    const s = await api.session();
    if (!s) { show("auth"); setMode("in"); return; }
    ME = await api.me();
    if (!ME) { show("auth"); setMode("in"); return; }
    if (URL_TYPE === "invite" && api.auth) return askNewPassword("Добро пожаловать! Придумайте пароль для входа в CRM.");
    if (ME.status === "new") return showOnboard();
    if (ME.status === "pending") {
      $("pendingText").textContent = ME.noId
        ? "Чтобы работать в CRM, войдите в claude.ai под той почтой, на которую пришло приглашение."
        : "Владелец CRM получит вашу заявку во вкладке «Команда». После подтверждения нажмите «Проверить».";
      show("pending"); return;
    }
    renderMe();
    $("outBtn").hidden = !api.auth;
    show("app");
    await loadAll();
    greet();
  } catch (err) { show("pending"); $("pendingText").textContent = errText(err); }
}

function renderMe() {
  const c = $("meChip"); c.textContent = "";
  const t = el("span", "me-t"); t.append(el("span", "me-n", ME.name || "Вы"), el("span", "me-r", ME.role || ""));
  c.append(avatar(ME.name, ME.avatar), t);
  c.title = "Мой профиль: имя и роль";
  c.onclick = openProfile;
}

function isMine(name) {
  if (!name || !ME || !ME.name) return false;
  if (String(name).trim().toLowerCase() === "все") return true;
  const a = String(name).trim().toLowerCase(), b = String(ME.name).trim().toLowerCase();
  return a === b || b.split(/\s+/)[0] === a || a.split(/\s+/)[0] === b.split(/\s+/)[0] && a.split(/\s+/).length === 1;
}
function weekRow(n) { return rows.program.find(r => Number(r.week) === Number(n)); }
function weekTitle(n) { const r = weekRow(n); return r ? String(r.topic || "").replace(/^Неделя\s*\d+\.\s*/, "") : ""; }
function fmtDate(d) { return d.getDate() + "." + (d.getMonth() + 1) + "." + d.getFullYear(); }
function peopleNames() {
  const out = [];
  for (const n of [...PEOPLE.map(p => p.name), ...rows.team.map(r => r.name), ...L.owner]) if (n && !out.includes(n)) out.push(n);
  return out;
}
function greet(force) {
  const key = "bg-crm-hello-" + (ME.id || "x");
  const today = new Date().toDateString();
  let seen = "";
  try { seen = localStorage.getItem(key) || ""; } catch {}
  const needRole = !ME.title;
  if (!force && !needRole && seen === today) return;
  const h = new Date().getHours();
  const hi = h >= 5 && h < 12 ? "Доброе утро" : h >= 12 && h < 17 ? "Добрый день" : h >= 17 && h < 23 ? "Добрый вечер" : "Доброй ночи";
  const first = String(ME.name || "").trim().split(/\s+/)[0] || "";
  $("hTitle").textContent = hi + (first ? ", " + first : "") + "!";
  const av = $("hAv"); av.textContent = ""; av.append(avatar(ME.name));
  $("hWho").textContent = [ME.name, ME.title || (ME.admin ? "Админ" : ""), ME.email].filter(Boolean).join(" · ");

  const box = $("hStats"); box.textContent = "";
  const stat = (label, value, note, cls, fn) => {
    const b = el("button", "h-stat " + (cls || "")); b.type = "button";
    b.append(el("span", "h-v", value), el("span", "h-l", label)); if (note) b.append(el("span", "h-n", note));
    b.onclick = () => { $("hello").close(); fn(); }; box.append(b);
  };
  const ag = myAgenda();
  stat("дел на сегодня", String(ag.today.length + ag.late.length), ag.late.length ? "из них просрочено " + ag.late.length : "без просрочек", ag.late.length ? "bad" : "", () => go("mine"));
  const next = rows.schedule.filter(r => { const d = parseDay(r.date); return d && d >= TODAY; })
    .sort((a, b) => (parseDay(a.date) - parseDay(b.date)) || String(a.time || "").localeCompare(String(b.time || "")))[0];
  stat("ближайший урок", next ? next.date : "—", next ? next.title : "расписания нет", "", () => go("schedule"));
  const fresh = rows.candidates.filter(r => r.status === "Новая").length;
  stat("новые клиенты", String(fresh), "ждут первого сообщения", fresh ? "warn" : "", () => { view = "list"; go("candidates", "Новая"); });
  if (ME.owner || ME.admin) stat("ждут подтверждения", String(ACCESS.pending.length), "заявки в команду", ACCESS.pending.length ? "warn" : "", () => go("team"));

  const role = $("hRoleBox"); role.hidden = !needRole;
  if (needRole) {
    $("hName").value = ME.name || "";
    const sel = $("hRole"); sel.textContent = ""; sel.append(new Option("— выберите свою роль —", ""));
    for (const r of L.roles) sel.append(new Option(r, r));
    $("hRoleOther").value = "";
  }
  const sync = () => { $("hGo").disabled = needRole && !($("hRole").value || $("hRoleOther").value.trim()) || needRole && !$("hName").value.trim(); };
  $("hRole").onchange = sync; $("hRoleOther").oninput = sync; $("hName").oninput = sync; sync();
  $("hMsg").textContent = "";
  $("hGo").textContent = needRole ? "Сохранить и начать" : "Начать работу";
  $("hGo").onclick = async () => {
    if (needRole) {
      const name = $("hName").value.trim(), title = $("hRoleOther").value.trim() || $("hRole").value;
      $("hGo").disabled = true;
      try { await api.setMyProfile(name, title); ME.name = name; ME.title = title; ME.role = title; renderMe(); }
      catch (e) { $("hMsg").textContent = errText(e); $("hGo").disabled = false; return; }
    }
    try { localStorage.setItem(key, today); } catch {}
    $("hello").close();
  };
  $("hello").oncancel = e => { if (needRole) e.preventDefault(); else { try { localStorage.setItem(key, today); } catch {} } };
  $("hello").showModal();
}

let PROF_FOR = null;
function openProfile(person) {
  PROF_FOR = person && person.id && person.id !== ME.id ? person : null;
  const who = PROF_FOR || ME;
  $("pTitle").textContent = PROF_FOR ? "Профиль: " + (PROF_FOR.name || "участник") : "Мой профиль";
  $("pAdminWrap").hidden = $("pRevoke").hidden = !PROF_FOR;
  $("pAdmin").checked = !!(PROF_FOR && PROF_FOR.admin);
  $("pName").value = who.name || "";
  const sel = $("pRole"); sel.textContent = ""; sel.append(new Option("— выберите —", ""));
  for (const r of L.roles) sel.append(new Option(r, r));
  const cur = (PROF_FOR ? PROF_FOR.title : ME.title) || "";
  if (cur && !L.roles.includes(cur)) sel.append(new Option(cur, cur));
  sel.value = cur; $("pRoleOther").value = "";
  $("pMsg").textContent = "";
  $("prof").showModal();
  renderTg();
}

/* Бот CRM в Telegram. Пока он не запущен в базе, блок в профиле скрыт. */
async function renderTg() {
  $("tgBox").hidden = true;
  if (PROF_FOR || !api.tgStatus) return;
  let st = null, link = "";
  try { st = await api.tgStatus(); if (st && st.ready && !st.linked) link = await api.tgLink(); } catch { return; }
  if (!st || !st.ready || PROF_FOR || (!st.linked && !link)) return;
  $("tgText").textContent = st.linked ? "Подключены: бот пишет вам о новых задачах и сроках." : "Бот напишет, когда вам поставят задачу. Откроется Telegram, нажмите там «Старт».";
  $("tgOn").hidden = st.linked; $("tgOff").hidden = !st.linked;
  if (link) $("tgOn").href = link;
  $("tgBox").hidden = false;
}

async function loadAll() {
  const res = await Promise.all(TABLES.map(t => api.list(t)));
  rows = {}; TABLES.forEach((t, i) => rows[t] = res[i]);
  if (ME.owner || ME.admin) { try { ACCESS = await api.access(); } catch { ACCESS = { members: [], pending: [] }; } }
  try { PEOPLE = await api.people(); } catch { PEOPLE = []; }
  const ids = [...new Set(TABLES.flatMap(t => rows[t].flatMap(r => [r.updated_by, r.by])).filter(Boolean))];
  try { names = await api.names(ids); } catch { names = {}; }
  renderNav(); render();
}

function count(k) {
  if (k === "team") return ACCESS.pending.length;
  if (k === "mine") { const m = myAgenda(); return m.late.length + m.today.length; }
  if (k === "tasks") return rows.tasks.filter(r => !TASK_DONE.includes(r.status) && isMine(r.owner)).length;
  if (k === "candidates") return rows.candidates.filter(r => CAND_OPEN.includes(r.status)).length;
  if (ENT[k]) return rows[k].length;
  return 0;
}
function meta(k) { return ENT[k] || PAGES[k]; }
function renderNav() {
  const box = $("tabs"); box.textContent = "";
  for (const k of NAV) {
    if (k === "finance" && !canFin()) continue;
    const m = meta(k);
    const b = el("button", "nav-i"); b.type = "button";
    if (k === tab) b.setAttribute("aria-current", "page");
    b.append(icon(m.icon), el("span", null, m.title));
    const n = count(k);
    if (n) b.append(el("span", "nav-n" + (k === "team" ? " hot" : ""), String(n)));
    b.onclick = () => go(k);
    box.append(b);
  }
  // на телефоне меню листается вбок: держим выбранный раздел на виду
  requestAnimationFrame(() => {
    const on = box.querySelector("[aria-current]");
    if (on) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  });
}
const canFin = () => !!(ME && (ME.owner || ME.admin));
function go(k, f) {
  if (k === "finance" && !canFin()) k = "dash";
  tab = k; filter = f || "all"; $("search").value = "";
  try { history.replaceState(null, "", "#" + k); } catch {}
  renderNav(); render(); scrollTo(0, 0);
}

function render() {
  if (tab === "finance" && !canFin()) tab = "dash";
  const list = $("list"), chips = $("chips"); list.textContent = ""; chips.textContent = "";
  list.className = "list";
  const m = meta(tab);
  $("pageTitle").textContent = m.title; $("pageSub").textContent = m.sub;
  const q = $("search").value.trim().toLowerCase();
  const isDash = tab === "dash", isTeam = tab === "team", isMineTab = tab === "mine";
  $("searchWrap").hidden = isDash;
  $("addBtn").hidden = isDash || isTeam || isMineTab || tab === "stats" || ME.canWrite === false;
  if (tab === "stats") $("searchWrap").hidden = true;
  const E = ENT[tab];
  $("viewBtn").hidden = !(E && E.board);
  $("genBtn").hidden = tab !== "schedule" || ME.canWrite === false;
  if (E && E.board) { $("viewBtn").textContent = ""; $("viewBtn").append(icon(view === "board" ? "list" : "board"), el("span", null, view === "board" ? "Списком" : "Доской")); }
  const old = $("pageActions").querySelector(".countdown"); if (old) old.remove();
  if (isDash) return renderDash(list);
  if (tab === "mine") return renderMine(list, q);
  if (isTeam) return renderTeam(list);
  if (tab === "stats") return renderStats(list);

  const all = rows[tab];
  const counts = {}; for (const r of all) counts[r[E.status] || "—"] = (counts[r[E.status] || "—"] || 0) + 1;
  const board = E.board && view === "board";
  if (!board) {
    const mk = (val, label, n) => {
      const c = el("button", "chip", label); c.type = "button"; if (n != null) c.append(el("b", null, String(n)));
      c.setAttribute("aria-pressed", filter === val); c.onclick = () => { filter = val; render(); }; chips.append(c);
    };
    mk("all", "Все", all.length);
    if (tab === "tasks") {
      const mine = all.filter(r => isMine(r.owner) && !TASK_DONE.includes(r.status)).length;
      const fromMe = all.filter(r => isMine(r.author)).length;
      mk("mine", "Мне", mine); if (fromMe) mk("fromme", "От меня", fromMe);
    }
    if (E.late) { const n = all.filter(E.late).length; if (n) mk("late", "Просрочено", n); }
    for (const s of E.statuses) if (counts[s]) mk(s, s, counts[s]);
  }
  let shown = all.filter(r => (board || filter === "all" || (filter === "late" ? E.late && E.late(r) : filter === "mine" ? isMine(r.owner) && !TASK_DONE.includes(r.status) : filter === "fromme" ? isMine(r.author) : r[E.status] === filter)) &&
    (!q || Object.values(r).some(v => v != null && String(v).toLowerCase().includes(q))));
  if (E.sort) shown.sort(E.sort);

  if (board) {
    list.className = "board";
    for (const s of E.statuses) {
      const col = el("section", "col");
      const items = shown.filter(r => r[E.status] === s);
      const h = el("div", "col-h"); h.append(el("span", "st " + tone(s), s), el("span", "col-n", String(items.length)));
      const sum = items.reduce((a, r) => a + money(r.amount), 0);
      if (sum) h.append(el("span", "col-sum", eur(sum)));
      col.append(h);
      items.sort((a, b) => (parseDay(a.next_date) || 9e15) - (parseDay(b.next_date) || 9e15));
      for (const r of items) col.append(card(r, E, true));
      if (!items.length) col.append(el("div", "col-empty", "Пусто"));
      list.append(col);
    }
    return;
  }
  if (tab === "finance") list.append(finSummary(all));
  if (!shown.length) { list.append(el("div", "empty", all.length ? "В этом фильтре ничего нет." : "Пока пусто. Нажмите «Добавить».")); return; }
  let lastG = null;
  for (const r of shown) {
    if (E.group) { const g = E.group(r); if (g !== lastG) { list.append(el("h2", "group-h", g)); lastG = g; } }
    list.append(card(r, E));
  }
}

function card(r, E, compact) {
  const late = E.late && E.late(r);
  const c = el("button", "card" + (late ? " late" : "")); c.type = "button";
  const top = el("div", "card-top");
  top.append(el("div", "card-name", r[E.nameField || "name"] || "Без названия"));
  if (E.badge) { const b = E.badge(r); top.append(el("span", "st money " + b.tone, b.text)); }
  else if (r[E.status] && !compact) top.append(el("span", "st " + tone(r[E.status]), r[E.status]));
  c.append(top);
  const line = E.line(r); if (line) c.append(el("div", "card-sub", line));
  const wn = E.warn && E.warn(r); if (wn) c.append(el("div", "card-sub gap", wn));
  const nx = E.next(r), who = E.who && r[E.who];
  if (nx || who) {
    const f = el("div", "card-foot");
    const n = el("div", "card-next");
    if (nx) { n.append(icon(late ? "alert" : tab === "meetings" ? "link" : "clock"), el("span", null, nx)); }
    f.append(n);
    if (who) f.append(avatar(who, null, true));
    c.append(f);
  }
  c.onclick = () => openForm(r);
  return c;
}

/* ---------- Мои задачи ---------- */
function myAgenda() {
  const week = new Date(TODAY); week.setDate(TODAY.getDate() + 7);
  const items = [];
  for (const r of rows.tasks) {
    if (!isMine(r.owner) || TASK_DONE.includes(r.status)) continue;
    const hasMeet = r.meeting && rows.meetings.some(m => m.title === r.meeting);
    items.push({ kind: "task", r, d: parseDay(r.due), title: r.text, sub: [r.author ? "от " + r.author : "", r.meeting ? (hasMeet ? "📎 " : "") + r.meeting + (hasMeet ? " — конспект и запись внутри" : "") : "", r.note].filter(Boolean).join(" · ") });
  }
  for (const r of rows.candidates) {
    if (!isMine(r.owner) || !CAND_OPEN.includes(r.status) || !(r.next_step || r.next_date)) continue;
    items.push({ kind: "client", r, d: parseDay(r.next_date), title: (r.next_step || "Следующий шаг") + " — " + r.name, sub: ["клиент", r.status, r.contact].filter(Boolean).join(" · ") });
  }
  for (const r of rows.schedule) {
    if (!r.speaker || !isMine(String(r.speaker).split(/[,(;]/)[0].trim())) continue;
    const d = parseDay(r.date); if (!d || d < TODAY) continue;
    items.push({ kind: "lesson", r, d, title: "Урок: " + r.title, sub: [r.time, r.format].filter(Boolean).join(" · ") });
  }
  const out = { late: [], today: [], week: [], later: [], nodate: [] };
  for (const it of items) {
    if (!it.d) out.nodate.push(it);
    else if (it.d < TODAY) out.late.push(it);
    else if (+it.d === +TODAY) out.today.push(it);
    else if (it.d <= week) out.week.push(it);
    else out.later.push(it);
  }
  for (const k in out) out[k].sort((a, b) => (a.d || 9e15) - (b.d || 9e15));
  out.fromMe = rows.tasks.filter(r => isMine(r.author) && !isMine(r.owner) && !TASK_DONE.includes(r.status));
  return out;
}

function agendaRow(it) {
  const row = el("div", "ag-row ag-" + it.kind);
  if (it.kind === "done") {
    const ck = el("button", "ag-check on"); ck.type = "button"; ck.title = "Вернуть в работу";
    ck.onclick = async () => { ck.disabled = true; try { await api.update("tasks", it.r.id, { status: "Нужно сделать" }); toast("Вернула в работу: " + it.r.text); await loadAll(); } catch (e) { toast(errText(e)); ck.disabled = false; } };
    row.append(ck);
  } else if (it.kind === "task") {
    const ck = el("button", "ag-check"); ck.type = "button"; ck.title = "Отметить «Готово»";
    ck.onclick = async () => { ck.disabled = true; try { await api.update("tasks", it.r.id, { status: "Готово" }); toast("Готово: " + it.r.text); await loadAll(); } catch (e) { toast(errText(e)); ck.disabled = false; } };
    row.append(ck);
  } else {
    const ic = el("span", "ag-ic"); ic.append(icon(it.kind === "client" ? "shop" : it.kind === "given" ? "ticket" : "calendar")); row.append(ic);
  }
  const b = el("button", "ag-main"); b.type = "button";
  b.append(el("span", "ag-t", it.title)); if (it.sub) b.append(el("span", "ag-s", it.sub));
  b.onclick = () => openIn(it.kind === "task" || it.kind === "given" || it.kind === "done" ? "tasks" : it.kind === "client" ? "candidates" : "schedule", it.r);
  row.append(b);
  if (it.kind === "done") { row.append(el("span", "ag-d ok", "готово")); return row; }
  const dt = it.kind === "task" || it.kind === "given" ? it.r.due : it.kind === "client" ? it.r.next_date : it.r.date;
  row.append(el("span", "ag-d" + (it.d && it.d < TODAY ? " bad" : it.d && +it.d === +TODAY ? " warn" : ""), dt || "без срока"));
  return row;
}

/* дата, когда задачу закрыли: done_at из базы, иначе последнее изменение */
function doneDay(r) {
  if (r.status !== "Готово") return null;
  const d = new Date(r.done_at || r.updated_at || 0);
  return isNaN(d) || !+d ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function sameName(a, b) {
  a = String(a || "").trim().toLowerCase(); b = String(b || "").trim().toLowerCase();
  if (!a || !b) return false;
  return a === b || a.split(/\s+/)[0] === b.split(/\s+/)[0] && (a.split(/\s+/).length === 1 || b.split(/\s+/).length === 1);
}
function fmtDay(d) { return d ? String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") : ""; }

function renderMine(list, q) {
  list.className = "mine";
  const a = myAgenda();
  const match = it => !q || [it.title, it.sub].some(v => v && v.toLowerCase().includes(q));
  const head = el("div", "ag-head");
  const total = a.late.length + a.today.length;
  head.append(el("p", "ag-hi", total ? "На сегодня " + total + " " + (total === 1 ? "дело" : total < 5 ? "дела" : "дел") + (a.late.length ? ", из них просрочено " + a.late.length : "") + "." : "На сегодня всё сделано. Ниже то, что впереди."));
  const add = el("button", "btn small", "Поставить задачу себе"); add.type = "button";
  add.onclick = () => { tab = "tasks"; renderNav(); render(); openForm(null); const o = $("f-owner"); if (o) o.value = ME.name; };
  head.append(add);
  list.append(head);
  const block = (title, items, cls, empty) => {
    const sec = el("section", "ag-sec " + (cls || ""));
    const h = el("h3", "ag-h"); h.append(el("span", null, title), el("span", "ag-n", String(items.length))); sec.append(h);
    const its = items.filter(match);
    if (!its.length) sec.append(el("p", "muted ag-empty", empty));
    for (const it of its) sec.append(agendaRow(it));
    list.append(sec);
  };
  if (a.late.length) block("Просрочено", a.late, "bad", "");
  block("Сегодня", a.today, "today", "На сегодня задач со сроком нет.");
  block("На этой неделе", a.week, "", "На неделю ничего не запланировано.");
  if (a.later.length) block("Позже", a.later, "", "");
  if (a.nodate.length) block("Без срока", a.nodate, "", "");
  const weekAgo = new Date(TODAY); weekAgo.setDate(TODAY.getDate() - 7);
  const done = rows.tasks.filter(r => r.status === "Готово" && isMine(r.owner) && (doneDay(r) || 0) >= weekAgo)
    .sort((x, y) => doneDay(y) - doneDay(x))
    .map(r => ({ kind: "done", r, d: doneDay(r), title: r.text, sub: ["сделано " + fmtDay(doneDay(r)), parseDay(r.due) ? (doneDay(r) <= parseDay(r.due) ? "в срок" : "срок был " + r.due) : ""].filter(Boolean).join(" · ") }));
  if (done.length) block("Сделано за 7 дней", done, "done", "");
  if (a.fromMe.length) block("Я поставила другим", a.fromMe.map(r => ({ kind: "given", r, d: parseDay(r.due), title: r.text + " → " + (r.owner || "без исполнителя"), sub: r.status })), "", "");
}

/* ---------- Эффективность ---------- */
let statsPeriod = 7;
function personStats(name, since) {
  const mine = rows.tasks.filter(r => sameName(r.owner, name));
  const done = mine.filter(r => { const d = doneDay(r); return d && (!since || d >= since); });
  const withDue = done.filter(r => parseDay(r.due));
  const onTime = withDue.filter(r => doneDay(r) <= parseDay(r.due)).length;
  const open = mine.filter(r => !TASK_DONE.includes(r.status));
  const late = open.filter(r => overdue(r.due));
  const given = rows.tasks.filter(r => sameName(r.author, name) && !sameName(r.owner, name)).length;
  const clients = rows.candidates.filter(r => sameName(r.owner, name));
  return { name, done: done.length, withDue: withDue.length, onTime, open: open.length, late: late.length, given,
    clientsOpen: clients.filter(r => CAND_OPEN.includes(r.status)).length, paid: clients.filter(r => r.status === "Оплатила").length,
    lastDone: done.map(doneDay).sort((a, b) => b - a)[0] || null };
}
function renderStats(list) {
  list.className = "stats";
  const chips = $("chips");
  for (const [v, label] of [[7, "7 дней"], [30, "30 дней"], [0, "Всё время"]]) {
    const c = el("button", "chip", label); c.type = "button"; c.setAttribute("aria-pressed", statsPeriod === v);
    c.onclick = () => { statsPeriod = v; render(); }; chips.append(c);
  }
  const since = statsPeriod ? new Date(TODAY.getTime() - statsPeriod * 864e5) : null;
  const names = [];
  const add = n => { if (!n || String(n).trim().toLowerCase() === "все") return; if (!names.some(x => sameName(x, n))) names.push(n); };
  rows.team.slice().sort((a, b) => (a.order || 99) - (b.order || 99)).forEach(r => add(r.name));
  PEOPLE.forEach(p => add(p.name));
  rows.tasks.forEach(r => add(r.owner));
  const admin = !!(ME.owner || ME.admin);
  let people = names.map(n => personStats(n, since)).filter(p => p.done || p.open || p.clientsOpen || p.paid);
  const team = people.reduce((a, p) => ({ done: a.done + p.done, withDue: a.withDue + p.withDue, onTime: a.onTime + p.onTime, open: a.open + p.open, late: a.late + p.late }), { done: 0, withDue: 0, onTime: 0, open: 0, late: 0 });
  const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  const per = statsPeriod ? "за " + statsPeriod + " дней" : "за всё время";

  const tiles = el("div", "tiles");
  tiles.append(
    tile("trophy", "Команда сделала", String(team.done), "", "задач " + per, team.done ? "good" : "", () => go("tasks", "Готово"), true),
    tile("calendar", "Вовремя", pct(team.onTime, team.withDue), "", team.withDue ? team.onTime + " из " + team.withDue + " задач со сроком" : "нет закрытых задач со сроком", "", () => go("tasks", "Готово")),
    tile("ticket", "В работе", String(team.open), "", "открытых задач у команды", "", () => go("tasks")),
    tile("star", "Просрочено", String(team.late), "", team.late ? "нужно перенести или закрыть" : "без просрочек", team.late ? "bad" : "good", () => go("tasks", "late")),
  );
  list.append(tiles);

  if (!admin) people = people.filter(p => sameName(p.name, ME.name));
  people.sort((a, b) => b.done - a.done || a.late - b.late || b.open - a.open);
  const max = Math.max(1, ...people.map(p => p.done));
  list.append(el("h2", "group-h", admin ? "По людям, " + per : "Мои результаты, " + per));
  if (!people.length) { list.append(el("div", "empty", "Пока нет задач, по которым можно посчитать.")); return; }
  const grid = el("div", "eff-grid");
  for (const p of people) {
    const c = el("button", "card eff" + (p.late ? " late" : "")); c.type = "button";
    const top = el("div", "person-top"); const t = el("div", "person-t");
    const role = (rows.team.find(r => sameName(r.name, p.name)) || {}).role || (PEOPLE.find(x => sameName(x.name, p.name)) || {}).title || "";
    t.append(el("div", "card-name", p.name), el("div", "card-sub", [role, p.lastDone ? "последняя закрытая " + fmtDay(p.lastDone) : ""].filter(Boolean).join(" · ")));
    top.append(avatar(p.name), t); c.append(top);
    const bar = el("div", "eff-bar"); const fill = el("span"); fill.style.width = Math.round(p.done / max * 100) + "%"; bar.append(fill); c.append(bar);
    const nums = el("div", "eff-nums");
    const num = (v, l, cls) => { const d = el("div", "eff-n " + (cls || "")); d.append(el("b", null, v), el("span", null, l)); nums.append(d); };
    num(String(p.done), "сделано", p.done ? "ok" : "");
    num(pct(p.onTime, p.withDue), "в срок");
    num(String(p.open), "в работе");
    num(String(p.late), "просрочено", p.late ? "bad" : "");
    c.append(nums);
    const extra = [p.clientsOpen ? "клиентов в работе: " + p.clientsOpen : "", p.paid ? "оплатили: " + p.paid : "", p.given ? "поставил(а) задач другим: " + p.given : ""].filter(Boolean).join(" · ");
    if (extra) c.append(el("div", "card-sub", extra));
    c.onclick = () => { tab = "tasks"; filter = "all"; renderNav(); render(); $("search").value = p.name.split(/\s+/)[0]; render(); };
    grid.append(c);
  }
  list.append(grid);
  list.append(el("p", "muted eff-note", "«В срок» считается по закрытым задачам, у которых был срок. " + (admin ? "Карточки всех людей видят только админы, остальные видят свои цифры и общие по команде." : "")));
}

/* ---------- Дашборд ---------- */
function tile(ic, label, value, unit, note, cls, onclick, gold) {
  const t = el("button", "tile " + (cls || "")); t.type = "button"; t.onclick = onclick;
  const top = el("div", "tile-top"); const i = el("span", "tile-i" + (gold ? " gold" : "")); i.append(icon(ic));
  top.append(el("span", "tile-l", label), i);
  const v = el("div", "tile-v", value); if (unit) v.append(el("small", null, unit));
  t.append(top, v);
  if (note) t.append(el("div", "tile-n", note));
  return t;
}
function panel(ic, title, extra) {
  const p = el("section", "panel"); const h = el("h3", "panel-h"); const s = el("span"); s.append(icon(ic), title); h.append(s);
  if (extra) h.append(el("small", null, extra));
  p.append(h); return p;
}
function bars(box, data, onclick) {
  const f = el("div", "funnel");
  const max = Math.max(1, ...data.map(d => d[1]));
  for (const [label, n, cls] of data) {
    const row = el(onclick ? "button" : "div", "bar-row"); if (onclick) { row.type = "button"; row.onclick = () => onclick(label); }
    const track = el("div", "bar-track"); const fill = el("div", "bar-fill " + (cls || "")); fill.style.width = (n / max * 100) + "%";
    track.append(fill); row.append(el("span", "bar-l", label), track, el("span", "bar-n", String(n)));
    f.append(row);
  }
  if (!data.length) f.append(el("p", "muted", "Пока нет данных."));
  box.append(f); return box;
}
function rowsList(box, items, empty) {
  const r = el("div", "rows");
  if (!items.length) r.append(el("p", "muted", empty));
  for (const it of items) {
    const b = el("button", "row"); b.type = "button"; b.onclick = it.fn;
    if (it.av) b.append(avatar(it.av, null, true));
    const m = el("span", "row-m", it.main); if (it.small) m.append(el("small", null, it.small));
    b.append(m);
    if (it.count != null) b.append(el("span", "row-c", String(it.count)));
    if (it.side) b.append(el("span", "row-s " + (it.cls || ""), it.side));
    r.append(b);
  }
  box.append(r); return box;
}
/* Видео и аудио встречи: строки «Название | ссылка на файл Google Drive» */
function driveId(url) {
  const m = String(url || "").match(/\/file\/d\/([\w-]{10,})/) || String(url || "").match(/[?&]id=([\w-]{10,})/);
  return m ? m[1] : "";
}
function mediaList(r) {
  return String((r && r.media) || "").split(/\n+/).map(line => {
    const parts = line.split("|"); const url = (parts.length > 1 ? parts.slice(1).join("|") : parts[0]).trim();
    const title = parts.length > 1 ? parts[0].trim() : "";
    const id = driveId(url); if (!id) return null;
    return { title: title || "Запись", id, url, audio: /аудио|audio|mp3|m4a/i.test(title + " " + url) };
  }).filter(Boolean);
}
function mediaBox(list) {
  const box = el("div", "full media-box");
  for (const m of list) {
    const it = el("figure", "media" + (m.audio ? " audio" : ""));
    const cap = el("figcaption");
    cap.append(el("span", null, m.title));
    const a = el("a", "open-link", "Открыть на Drive ↗"); a.href = "https://drive.google.com/file/d/" + m.id + "/view"; a.target = "_blank"; a.rel = "noopener"; cap.append(a);
    const f = document.createElement("iframe");
    f.src = "https://drive.google.com/file/d/" + m.id + "/preview"; f.loading = "lazy"; f.allow = "autoplay; fullscreen"; f.allowFullscreen = true;
    f.title = m.title;
    it.append(cap, f); box.append(it);
  }
  return box;
}

function openIn(t, r) { tab = t; renderNav(); render(); openForm(r); }

function renderDash(list) {
  list.className = "dash";
  const days = Math.ceil((SEASON_START - TODAY) / 864e5);
  if (days > 0) {
    const cd = el("div", "countdown"); cd.append(icon("calendar"), el("b", null, String(days)), el("span", null, "дн. до старта сезона 21.12"));
    $("pageActions").prepend(cd);
  }
  const C = rows.candidates, T = rows.tasks, S = rows.speakers, P = rows.program, M = rows.meetings;
  const open = C.filter(r => CAND_OPEN.includes(r.status));
  const paid = C.filter(r => r.status === "Оплатила");
  const paidSum = paid.reduce((a, r) => a + money(r.amount), 0);
  const pipeSum = open.reduce((a, r) => a + money(r.amount), 0);
  const tOpen = T.filter(r => !TASK_DONE.includes(r.status));
  const tLate = tOpen.filter(r => overdue(r.due));
  const sOk = S.filter(r => r.status === "Договорились").length;
  const pSpk = P.filter(r => r.speaker).length, pGap = P.filter(r => r.gap).length;

  const tiles = el("div", "tiles");
  tiles.append(...[
    tile("coin", "Клиенты в работе", String(open.length), "", pipeSum ? "в воронке " + eur(pipeSum) : "всего в базе " + C.length, "", () => go("candidates")),
    tile("trophy", "Оплатили", String(paid.length), "", paidSum ? eur(paidSum) : "оплат пока нет", paid.length ? "good" : "", () => { view = "list"; go("candidates", "Оплатила"); }, true),
    tile("calendar", "Открытые задачи", String(tOpen.length), "", tLate.length ? "просрочено " + tLate.length : "без просрочек", tLate.length ? "bad" : "good", () => go("tasks", tLate.length ? "late" : "all")),
    canFin() && (() => {
      const ft = finTotals(rows.finance), cur = Object.keys(ft)[0] || "EUR", x = ft[cur] || { inc: 0, exp: 0, wait: 0 };
      const bal = x.inc - x.exp;
      return tile("coin", "Баланс проекта", fmtMoney(bal, cur), "", "доход " + fmtMoney(x.inc, cur) + " · расход " + fmtMoney(x.exp, cur) + (Object.keys(ft).length > 1 ? " · есть другие валюты" : ""), bal < 0 ? "bad" : bal > 0 ? "good" : "", () => go("finance"), true);
    })(),
  ].filter(Boolean));
  list.append(tiles);

  const grid = el("div", "panels");
  const funnel = bars(panel("chart", "Воронка продаж", C.length + " в базе"),
    L.cand.map(s => [s, C.filter(r => r.status === s).length, s === "Отказ" ? "bad" : s === "Оплатила" ? "ok" : s === "Следующий сезон" ? "muted" : ""]).filter(d => d[1]),
    s => { view = "list"; go("candidates", s); });
  funnel.classList.add("wide"); grid.append(funnel);

  const byOwner = {};
  for (const r of tOpen) { const o = r.owner || "Без исполнителя"; (byOwner[o] = byOwner[o] || [0, 0]); byOwner[o][0]++; if (overdue(r.due)) byOwner[o][1]++; }
  grid.append(rowsList(panel("team", "Задачи по людям", tOpen.length + " открыто"),
    Object.entries(byOwner).sort((a, b) => b[1][0] - a[1][0]).map(([o, [n, late]]) => ({
      av: o, main: o, count: n, side: late ? late + " просроч." : "", cls: late ? "bad" : "",
      fn: () => { go("tasks"); $("search").value = o === "Без исполнителя" ? "" : o; render(); },
    })), "Все задачи закрыты."));

  const steps = open.filter(r => r.next_date || r.next_step)
    .sort((a, b) => (parseDay(a.next_date) || 9e15) - (parseDay(b.next_date) || 9e15)).slice(0, 6)
    .map(r => ({ av: r.owner, main: r.name, small: r.next_step || "", side: r.next_date || "без даты", cls: overdue(r.next_date) ? "bad" : isToday(r.next_date) ? "warn" : "", fn: () => openIn("candidates", r) }));
  grid.append(rowsList(panel("ticket", "Ближайшие шаги по клиентам"), steps, "Нет запланированных шагов. Откройте клиента и впишите следующий шаг с датой."));

  const meets = M.slice().sort((a, b) => (parseDay(a.date) || 0) - (parseDay(b.date) || 0));
  const next = meets.filter(r => r.status === "Запланирована");
  const past = meets.filter(r => r.status === "Прошла").reverse();
  const mItems = [];
  if (next[0]) mItems.push({ main: next[0].title, small: "следующая", side: [next[0].date, next[0].time].filter(Boolean).join(", "), cls: "warn", fn: () => openIn("meetings", next[0]) });
  for (const r of past.slice(0, 3)) mItems.push({ main: r.title, small: [r.recording ? "запись" : "", r.summary ? "конспект" : ""].filter(Boolean).join(" · "), side: r.date || "", fn: () => openIn("meetings", r) });
  grid.append(rowsList(panel("tv", "Встречи"), mItems, "Встреч пока нет."));
  const upcoming = rows.schedule.filter(r => { const d = parseDay(r.date); return d && d >= TODAY; })
    .sort((a, b) => (parseDay(a.date) - parseDay(b.date)) || String(a.time || "").localeCompare(String(b.time || ""))).slice(0, 5)
    .map(r => ({ main: r.title, small: r.speaker ? "ведёт " + r.speaker : "спикер не назначен", side: [r.date, r.time].filter(Boolean).join(", "), cls: r.speaker ? "" : "warn", fn: () => openIn("schedule", r) }));
  grid.append(rowsList(panel("calendar", "Ближайшие уроки"), upcoming, rows.schedule.length ? "Ближайших уроков нет." : "Расписание ещё не собрано: раздел «Расписание» → «Собрать сетку»."));

  const src = {}; for (const r of C) if (r.source) src[r.source] = (src[r.source] || 0) + 1;
  grid.append(bars(panel("shop", "Откуда приходят клиенты"), Object.entries(src).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v, ""])));
  grid.append(bars(panel("program", "Программа", pGap ? "дыр в спикерах: " + pGap : pSpk + " из " + P.length + " со спикером"),
    L.lesson.map(s => [s, P.filter(r => r.status === s).length, tone(s)]).filter(d => d[1]), s => go("program", s)));
  list.append(grid);
}

function finSummary(all) {
  const box = el("section", "fin-sum");
  const ft = finTotals(all);
  const curs = Object.keys(ft);
  if (!curs.length) { box.append(el("p", "muted", "Пока нет операций. Нажмите «Добавить», чтобы записать первую оплату или расход.")); return box; }
  for (const c of curs) {
    const x = ft[c], card = el("div", "fin-c");
    card.append(el("div", "fin-cur", c));
    const row = (l, v, cls) => { const d = el("div", "fin-r " + (cls || "")); d.append(el("span", null, l), el("b", null, fmtMoney(v, c))); card.append(d); };
    row("Доход", x.inc, "ok"); row("Расход", x.exp, "bad"); row("Итого", x.inc - x.exp, x.inc - x.exp < 0 ? "bad" : "total");
    if (x.wait) row("Ожидается", x.wait, "warn");
    box.append(card);
  }
  return box;
}

/* ---------- Команда ---------- */
function renderTeam(list) {
  list.className = "team-grid";
  const q = $("search").value.trim().toLowerCase();
  const match = (...v) => !q || v.some(x => x && String(x).toLowerCase().includes(q));
  if (ME.owner && MODE !== "supabase") {
    const h = el("section", "howto");
    const t = el("h3"); t.append(icon("shield"), "Как добавить человека в CRM"); h.append(t);
    [["1. Пригласить", "Кнопка «Поделиться» вверху страницы → почта человека → уровень «Редактор»."],
     ["2. Вход по почте", "Человек открывает ссылку из письма и входит в claude.ai по коду: так подтверждается почта."],
     ["3. Выбрать себя", "При первом входе он выбирает себя в списке команды."],
     ["4. Подтвердить", "Заявка появится здесь. Нажмите «Подтвердить», и ему откроются все разделы."]]
      .forEach(([b, s]) => { const st = el("div", "step"); st.append(el("b", null, b), el("span", null, s)); h.append(st); });
    list.append(h);
  }
  const canManage = ME.owner;
  const pend = ACCESS.pending.filter(p => match(p.name, p.role));
  if (pend.length) {
    list.append(el("h2", "group-h", "Ждут подтверждения"));
    for (const p of pend) {
      const c = el("div", "card person");
      const top = el("div", "person-top"); const t = el("div", "person-t");
      t.append(el("div", "card-name", p.name || "Без имени"), el("div", "card-sub", [p.role, p.at ? "заявка " + fmtTime(p.at) : ""].filter(Boolean).join(" · ")));
      top.append(avatar(p.name), t, el("span", "st warn", "Ждёт")); c.append(top);
      if (canManage) {
        const a = el("div", "person-actions");
        const ok = el("button", "btn primary small", "Подтвердить"); ok.type = "button";
        ok.onclick = async () => { try { await api.approve(p.id, p); toast("Доступ открыт: " + (p.name || "")); await loadAll(); } catch (e) { toast(errText(e)); } };
        const no = el("button", "btn ghost small", "Отклонить"); no.type = "button";
        no.onclick = async () => { if (!await ask("Отклонить заявку " + (p.name || "") + "?", "Отклонить")) return; try { await api.reject(p.id); toast("Заявка отклонена"); await loadAll(); } catch (e) { toast(errText(e)); } };
        a.append(ok, no); c.append(a);
      }
      list.append(c);
    }
  }
  const linked = new Map(ACCESS.members.map(m => [m.roster, m]));
  const roster = rows.team.slice().sort((a, b) => (a.order || 99) - (b.order || 99)).filter(r => match(r.name, r.role, r.area));
  list.append(el("h2", "group-h", "Кто уже в CRM"));
  for (const p of PEOPLE.filter(x => match(x.name, x.title))) {
    const c = el("div", "card person"); const top = el("div", "person-top"); const t = el("div", "person-t");
    t.append(el("div", "card-name", p.name || "Без имени"), el("div", "card-sub", p.title || "роль не выбрана"));
    top.append(avatar(p.name), t);
    if (p.admin) top.append(el("span", "st ok", "Админ"));
    c.append(top);
    if (p.id === ME.id) { const a = el("div", "person-actions"); const b = el("button", "btn small", "Изменить мою роль"); b.type = "button"; b.onclick = openProfile; a.append(b); c.append(a); }
    else { const a = el("div", "person-actions");
      if (ME.owner || ME.admin) { const e = el("button", "btn small ghost", "Изменить"); e.type = "button"; e.onclick = () => openProfile(p); a.append(e); }
      const b = el("button", "btn small", "Поставить задачу"); b.type = "button"; b.onclick = () => { tab = "tasks"; renderNav(); render(); openForm(null); const o = $("f-owner"); if (o) o.value = p.name; }; a.append(b); c.append(a); }
    list.append(c);
  }
  if (!PEOPLE.length) list.append(el("div", "empty", "Пока никто не вошёл."));
  list.append(el("h2", "group-h", "Команда проекта"));
  for (const r of roster) {
    const m = linked.get(r.id);
    const c = el("div", "card person");
    const top = el("div", "person-top"); const t = el("div", "person-t");
    t.append(el("div", "card-name", r.name), el("div", "card-sub", [r.role, r.location].filter(Boolean).join(" · ")));
    top.append(avatar(r.name), t);
    if (ME.owner || ME.admin) top.append(el("span", "st " + (m ? "ok" : ""), m ? "В CRM" : "Не входил"));
    c.append(top);
    if (r.area) c.append(el("div", "card-sub", r.area));
    if (m && canManage && MODE !== "supabase") {
      const a = el("div", "person-actions");
      const rv = el("button", "btn ghost small", "Закрыть доступ"); rv.type = "button";
      rv.onclick = async () => { if (!await ask("Закрыть доступ для " + r.name + "? Чтобы человек совсем не видел CRM, уберите его и в меню «Поделиться».", "Закрыть")) return; try { await api.revoke(m.id); toast("Доступ закрыт"); await loadAll(); } catch (e) { toast(errText(e)); } };
      a.append(rv); c.append(a);
    }
    list.append(c);
  }
  const extra = ACCESS.members.filter(m => !m.roster && match(m.name, m.role));
  for (const m of extra) {
    const c = el("div", "card person"); const top = el("div", "person-top"); const t = el("div", "person-t");
    t.append(el("div", "card-name", m.name || "Без имени"), el("div", "card-sub", m.role || ""));
    top.append(avatar(m.name), t, el("span", "st ok", "В CRM")); c.append(top);
    if (canManage && m.id !== ME.id) {
      const a = el("div", "person-actions"); const rv = el("button", "btn ghost small", "Закрыть доступ"); rv.type = "button";
      rv.onclick = async () => { if (!await ask("Закрыть доступ для " + (m.name || "") + "?", "Закрыть")) return; try { await api.revoke(m.id); toast("Доступ закрыт"); await loadAll(); } catch (e) { toast(errText(e)); } };
      a.append(rv); c.append(a);
    }
    list.append(c);
  }
  if (!roster.length && !extra.length) list.append(el("div", "empty", "Команда пока не заполнена."));
}

/* ---------- Карточка записи ---------- */
let editing = null, editTab = null;
function openForm(r) {
  const E = ENT[tab]; editing = r || null; editTab = tab;
  $("dlgTitle").textContent = r ? (r[E.nameField || "name"] || "Запись") : "Добавить " + E.one;
  const box = $("dlgFields"); box.textContent = "";
  for (const [k, label, type, req] of E.fields) {
    const lab = el("label", ["area", "long", "link"].includes(type) ? "full" : "", label + (req ? " *" : ""));
    let inp;
    if (type === "speaker") {
      inp = el("select"); inp.append(new Option("—", ""));
      const opts = []; for (const n of [...rows.speakers.map(x => x.name), ...peopleNames()]) if (n && !opts.includes(n)) opts.push(n);
      for (const o of opts) inp.append(new Option(o, o));
      const cur = r && r[k]; if (cur && !opts.includes(cur)) inp.append(new Option(cur, cur));
    } else if (type === "people") {
      inp = el("select"); inp.append(new Option("—", ""));
      const opts = peopleNames();
      for (const o of opts) inp.append(new Option(o, o));
      const cur = r && r[k]; if (cur && !opts.includes(cur)) inp.append(new Option(cur, cur));
    } else if (Array.isArray(type)) {
      inp = el("select"); inp.append(new Option("—", ""));
      for (const o of type) inp.append(new Option(o, o));
      const cur = r && r[k]; if (cur && !type.includes(cur)) inp.append(new Option(cur, cur));
    } else if (type === "area" || type === "long") { inp = el("textarea"); if (type === "long") inp.className = "tall"; }
    else { inp = el("input"); inp.type = type === "num" ? "number" : type === "link" ? "url" : "text"; if (type === "date") inp.placeholder = "напр. 4.12"; }
    inp.name = k; inp.id = "f-" + k;
    inp.value = r && r[k] != null ? r[k] : (k === E.status && !r ? E.statuses[0] : "");
    if (req) inp.required = true;
    if (ME.canWrite === false) inp.disabled = true;
    lab.append(inp);
    if (type === "link") {
      const a = el("a", "open-link", "Открыть ↗"); a.target = "_blank"; a.rel = "noopener";
      const sync = () => { const v = inp.value.trim(); a.hidden = !/^https:\/\//.test(v); if (!a.hidden) a.href = v; };
      inp.addEventListener("input", sync); sync(); lab.append(a);
    }
    box.append(lab);
  }
  if (editTab === "meetings" && r) { const ml = mediaList(r); if (ml.length) box.prepend(mediaBox(ml)); }
  const mt = editTab === "tasks" && r && r.meeting ? rows.meetings.find(m => m.title === r.meeting) : null;
  if (mt) {
    const bar = el("div", "full meet-bar");
    bar.append(el("span", "meet-l", "Задача со встречи «" + mt.title + "»"));
    const ob = el("button", "btn small", mediaList(mt).length ? "Запись и конспект" : "Конспект встречи"); ob.type = "button";
    ob.onclick = () => { $("dlg").close(); openIn("meetings", mt); };
    bar.append(ob);
    if (/^https:\/\//.test(mt.recording || "")) { const a = el("a", "btn small ghost", "Папка ↗"); a.href = mt.recording; a.target = "_blank"; a.rel = "noopener"; bar.append(a); }
    box.prepend(bar);
  }
  const hist = $("dlgHist"); hist.hidden = !(editTab === "candidates" && r); hist.textContent = "";
  if (!hist.hidden) renderHistory(hist, r);
  const who = r && r.updated_by ? names[r.updated_by] : "";
  $("dlgMeta").textContent = r && r.updated_at ? "Изменено " + fmtTime(r.updated_at) + (who ? " · " + who : "") : "";
  $("dlgDel").hidden = !(r && (ME.owner || ME.admin));
  $("dlgSave").hidden = ME.canWrite === false;
  $("dlg").showModal();
  const first = box.querySelector("input,select,textarea"); if (first && !r) first.focus();
}

function renderHistory(box, r) {
  box.append(el("h3", "hist-h", "История касаний"));
  if (ME.canWrite !== false) {
    const row = el("div", "hist-add");
    const sel = el("select"); sel.id = "hType"; for (const o of L.touch) sel.append(new Option(o, o));
    const inp = el("input"); inp.id = "hText"; inp.placeholder = "Что было: о чём договорились, что ответила";
    const b = el("button", "btn small", "Записать"); b.type = "button";
    const add = async () => {
      const text = inp.value.trim(); if (!text) { inp.focus(); return; }
      b.disabled = true;
      try { await api.insert("touches", { cid: r.id, type: sel.value, text, at: new Date().toISOString(), by: ME.id }); inp.value = ""; await refreshHistory(r); toast("Записано в историю"); }
      catch (e) { toast(errText(e)); } finally { b.disabled = false; }
    };
    b.onclick = add; inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); add(); } };
    row.append(sel, inp, b); box.append(row);
  }
  const ul = el("ul", "hist"); ul.id = "histList"; box.append(ul);
  fillHistory(ul, r);
}
function fillHistory(ul, r) {
  ul.textContent = "";
  const items = rows.touches.filter(t => String(t.cid) === String(r.id)).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  if (!items.length) ul.append(el("li", "muted", "Пока пусто. Запишите первое касание: сообщение, звонок или созвон."));
  for (const t of items) {
    const li = el("li");
    li.append(el("span", "hist-meta", [fmtTime(t.at), t.type, names[t.by] || ""].filter(Boolean).join(" · ")), el("span", "hist-t", t.text || ""));
    ul.append(li);
  }
}
async function refreshHistory(r) {
  rows.touches = await api.list("touches");
  const ids = rows.touches.map(t => t.by).filter(b => b && !(b in names));
  if (ids.length) Object.assign(names, await api.names(ids));
  const ul = $("histList"); if (ul) fillHistory(ul, r);
}

function wireApp() {
  $("addBtn").onclick = () => openForm(null);
  $("search").oninput = () => render();
  $("viewBtn").onclick = () => { view = view === "board" ? "list" : "board"; try { localStorage.setItem("bg-crm-view", view); } catch {} render(); };
  $("outBtn").onclick = () => api.signOut();
  $("pRevoke").onclick = async () => {
    if (!PROF_FOR) return;
    if (!await ask("Закрыть доступ для " + (PROF_FOR.name || "") + "? Человек увидит экран «Заявка на подтверждении», пока вы снова его не подтвердите.", "Закрыть")) return;
    try { await api.revoke(PROF_FOR.id); $("prof").close(); toast("Доступ закрыт"); await loadAll(); } catch (e) { $("pMsg").textContent = errText(e); }
  };
  $("pSave").onclick = async () => {
    const name = $("pName").value.trim(), title = $("pRoleOther").value.trim() || $("pRole").value;
    if (!name) { $("pMsg").textContent = "Впишите имя."; return; }
    $("pSave").disabled = true;
    if (PROF_FOR) {
      try { await api.updatePerson(PROF_FOR.id, { name, title, admin: $("pAdmin").checked }); $("prof").close(); toast("Сохранено: " + name); await loadAll(); }
      catch (e) { $("pMsg").textContent = errText(e); }
      finally { $("pSave").disabled = false; }
      return;
    }
    try { await api.setMyProfile(name, title); ME.name = name; ME.title = title; ME.role = title || ME.role; renderMe(); $("prof").close(); toast("Профиль сохранён"); await loadAll(); }
    catch (e) { $("pMsg").textContent = errText(e); }
    finally { $("pSave").disabled = false; }
  };
  $("pClose").onclick = () => $("prof").close();
  $("tgOff").onclick = async () => {
    try { await api.tgUnlink(); toast("Уведомления отключены"); await renderTg(); } catch (e) { $("pMsg").textContent = errText(e); }
  };
  // вернулись из Telegram: показываем, что подключилось
  document.addEventListener("visibilitychange", () => { if (!document.hidden && $("prof").open) renderTg(); });
  $("genBtn").onclick = () => { $("gMsg").textContent = ""; $("gn").showModal(); };
  $("gClose").onclick = () => $("gn").close();
  $("gGo").onclick = async () => {
    const start = parseDay($("gStart").value), time = $("gTime").value.trim() || "19:00", sat = $("gSat").value.trim() || "11:00";
    if (!start) { $("gMsg").textContent = "Впишите дату первого вторника, например 12.01.2027."; return; }
    if (start.getDay() !== 2) { $("gMsg").textContent = "Эта дата не вторник. Впишите дату вторника первой недели."; return; }
    const weeks = Math.max(1, Math.min(12, Number($("gWeeks").value) || 12));
    const plan = [];
    for (let w = 1; w <= weeks; w++) {
      const pr = weekRow(w) || {}, topic = weekTitle(w) || "Тема недели " + w, spk = pr.speaker || null;
      const base = new Date(start); base.setDate(start.getDate() + (w - 1) * 7);
      const d = k => { const x = new Date(base); x.setDate(base.getDate() + k); return fmtDate(x); };
      plan.push({ week: w, date: d(0), time, format: "Урок", duration: "60 мин + 30 мин вопросы", title: topic, speaker: spk, status: "Идея" });
      plan.push({ week: w, date: d(2), time, format: "Урок", duration: "60 мин + 30 мин вопросы", title: topic + " (часть 2)", speaker: spk, status: "Идея" });
      plan.push({ week: w, date: d(4), time: sat, format: "Практика", duration: "90 мин", title: "Практика: " + (pr.assignment || "задание недели"), speaker: null, status: "Идея" });
    }
    if (rows.schedule.length && !await ask("В расписании уже есть " + rows.schedule.length + " уроков. Добавить ещё " + plan.length + "?", "Добавить")) return;
    $("gGo").disabled = true; $("gMsg").textContent = "Создаю " + plan.length + " уроков…";
    try { for (const row of plan) await api.insert("schedule", row); $("gn").close(); toast("Расписание собрано: " + plan.length + " уроков"); await loadAll(); }
    catch (e) { $("gMsg").textContent = errText(e); }
    finally { $("gGo").disabled = false; }
  };
  $("pReload").onclick = () => boot();
  $("dlgForm").addEventListener("submit", async e => {
    if (e.submitter && e.submitter.value !== "save") return;
    e.preventDefault();
    const E = ENT[editTab], data = {};
    for (const [k, , type] of E.fields) {
      const v = $("dlgFields").querySelector(`[name="${k}"]`).value.trim();
      data[k] = v === "" ? null : type === "num" ? Number(v) : v;
    }
    const req = E.fields.find(f => f[3]);
    if (req && !data[req[0]]) { toast("Заполните поле «" + req[1] + "»"); return; }
    $("dlgSave").disabled = true;
    try {
      if (editing) {
        const before = editing[E.status];
        await api.update(editTab, editing.id, data);
        if (editTab === "candidates" && before !== data.status) {
          await api.insert("touches", { cid: editing.id, type: "Этап", text: (before || "—") + " → " + (data.status || "—"), at: new Date().toISOString(), by: ME.id });
        }
      } else {
        if (editTab === "tasks" && !data.author) data.author = ME.name;
        if (editTab === "finance" && !data.person) data.person = ME.name;
        if (editTab === "finance" && !data.currency) data.currency = "EUR";
        await api.insert(editTab, data);
      }
      $("dlg").close(); toast(editing ? "Сохранено" : "Добавлено"); await loadAll();
    } catch (err) { toast(errText(err)); }
    finally { $("dlgSave").disabled = false; }
  });
  $("dlgDel").onclick = async () => {
    if (!editing) return;
    if (!await ask("Удалить запись? Вернуть её будет нельзя. Если человек отказался, лучше поставьте статус «Отказ».")) return;
    try { await api.remove(editTab, editing.id); $("dlg").close(); toast("Удалено"); await loadAll(); } catch (e) { toast(errText(e)); }
  };
}

/* ---------- Старт ---------- */
(async () => {
  const P = window.BG_ICONS || {};
  document.querySelectorAll("[data-i]").forEach(e => { const u = P[e.dataset.i]; if (u) e.style.backgroundImage = "url(" + u + ")"; else e.hidden = true; });
  api = await pickBackend();
  $("demoBar").hidden = MODE !== "demo";
  if (api.auth) wireAuth();
  wireApp();
  let pending = false;
  setInterval(async () => {
    if (document.hidden || !ME || ME.status !== "active" || [...document.querySelectorAll("dialog")].some(d => d.open)) return;
    try { await loadAll(); } catch {}
  }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ME && ME.status === "active" && ![...document.querySelectorAll("dialog")].some(d => d.open)) loadAll().catch(() => {}); });
  api.watch(() => {
    if (pending || !ME || ME.status !== "active") return; pending = true;
    setTimeout(async () => { pending = false; if (!$("dlg").open) await loadAll(); }, 400);
  });
  boot();
})();
})();
