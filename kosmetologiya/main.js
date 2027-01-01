"use strict";

const CENY = {
  lipsPrice: 45000, lipsMin: 60, lipsDays: 14, lipsMl: 1,
  botulinumMin: 30, botulinumDays: 14,
  foreheadPrice: 16000, browPrice: 16000, eyesPrice: 20000,
  bioPrice: 30000, bioMin: 60, bioDays: 10,
  onsetMin: 3, onsetMax: 5, papulesMin: 1, papulesMax: 3, intervalMin: 10, intervalMax: 14,
  consultPrice: 8000, consultMin: 30, consultDays: 1,
  manualPrice: 18000, manualMin: 90, manualDays: 7,
  ultraPrice: 15000, ultraMin: 60, ultraDays: 2,
  combiPrice: 20000, combiMin: 100, combiDays: 7,
  maskPrice: 14000, maskMin: 50, maskDays: 2,
  peelPrice: 15000, peelMin: 45, peelDays: 10,
  laserDays: 3,
  lipPrice: 2500, lipMin: 15,
  underarmsPrice: 4000, underarmsMin: 20,
  legsPrice: 9000, legsMin: 40,
  armsPrice: 8000, armsMin: 35,
  bikiniPrice: 8000, bikiniMin: 30,
  adult: 18,
  courseMin: 6, courseMax: 12, pauseMinWeeks: 4, pauseMaxWeeks: 6,
  redMinHours: 2, redMaxHours: 24, shaveMinHours: 12, shaveMaxHours: 24,
  waxMinWeeks: 3, waxMaxWeeks: 4, sunWeeks: 2,
  offset: 5, open: "09:00", close: "20:00", step: 30, lead: 60
};

// Даты без времени храним как YYYY-MM-DD. В арифметике календаря нет часового пояса устройства.
const DAY = 86400000;
const iso = ms => new Date(ms).toISOString().slice(0, 10);
const shift = (date, days) => iso(Date.parse(date) + days * DAY);
const money = value => value.toLocaleString("ru-RU") + " ₸";
const pad = n => String(n).padStart(2, "0");
const formatTime = minutes => pad(Math.floor(minutes / 60)) + ":" + pad(minutes % 60);
const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const words = (date, options = { day: "numeric", month: "long", year: "numeric" }) =>
  new Date(date).toLocaleDateString("ru-RU", { timeZone: "UTC", ...options });

function localClock(ms = Date.now()) {
  const now = new Date(ms + CENY.offset * 3600000);
  return { today: iso(now), minute: now.getUTCHours() * 60 + now.getUTCMinutes(), pastMinute: ms % 60000 !== 0 };
}

function validDate(date, today) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today &&
    Number.isFinite(Date.parse(date)) && iso(date) === date;
}

function slots(date, duration, now) {
  const times = [];
  if (!duration || !validDate(date, now.today)) return times;
  const last = minutes(CENY.close) - duration;
  for (let t = minutes(CENY.open); t <= last; t += CENY.step) {
    if (date !== now.today || t >= now.minute + CENY.lead + (now.pastMinute ? 1 : 0)) times.push(formatTime(t));
  }
  return times;
}

function yearAhead(today) {
  const next = String(Number(today.slice(0, 4)) + 1) + today.slice(4);
  return validDate(next, today) ? next : next.slice(0, 8) + "28";
}

function quote(id, zones = []) {
  const items = id === "laser" || id === "botulinum" ? zones : [id];
  const sum = suffix => items.reduce((total, key) => total + CENY[key + suffix], 0);
  // У лазера время складывается, у врача один приём на все выбранные зоны.
  const duration = items.length && id === "botulinum" ? CENY.botulinumMin : sum("Min");
  return { price: sum("Price"), duration, days: CENY[id + "Days"] };
}

function windowFor(eventDate, offer, now) {
  const last = shift(eventDate, -offer.days);
  const first = slots(now.today, offer.duration, now).length ? now.today : shift(now.today, 1);
  return { first, last, late: first > last || !slots(first, offer.duration, now).length };
}

// В списке всегда показана начальная цена за одну зону.
// Точный расчёт в заявке не меняет порядок и высоту строк календаря.
function schedule(date, entries, now) {
  const groups = new Map();
  const late = [];
  for (const entry of entries) {
    const { last, late: missed } = windowFor(date, entry.offer, now);
    if (missed) {
      late.push(entry);
      continue;
    }
    if (!groups.has(last)) groups.set(last, []);
    groups.get(last).push(entry);
  }
  return { groups: [...groups].sort(([a], [b]) => a.localeCompare(b)), late };
}

const priceText = price => "от " + money(price);

function message({ id, event, date, service, areas, visit, time, price, duration, personal }) {
  return [
    "Здравствуйте! Хочу записаться в кабинет «Ясно».",
    (event === "Другое" ? "К дате: " : event + ": ") + words(date),
    service + (id === "laser" ? ", один сеанс" : "") + ".",
    areas.length && "Зоны: " + areas.join(", ") + ".",
    "Желаемый приём: " + words(visit) + " в " + time + " по времени Петропавловска.",
    duration + " мин, " + priceText(price) + ".",
    personal && "Есть вопросы по здоровью, обсужу лично.",
    "Пожалуйста, подтвердите день, время и стоимость."
  ].filter(Boolean).join("\n");
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function startPlanner() {
  const get = id => document.getElementById(id);
  const date = get("event-date"), visit = get("visit"), time = get("time");
  const tape = get("tape"), areas = get("areas"), link = get("wa");
  const eventName = () => get("events").querySelector(":checked").value;
  const shortNames = {
    lips: "Губы, " + CENY.lipsMl + " мл", manual: "Механическая чистка", ultra: "УЗ-чистка",
    combi: "Комби-чистка", peel: "Пилинг"
  };
  const entries = [...document.querySelectorAll("[data-service]")].map(service => {
    const id = service.id;
    const name = service.querySelector(".name").textContent;
    const rows = [...service.querySelectorAll("[data-zone]")];
    const keys = rows.map(row => row.dataset.zone);
    const offer = quote(id, keys.slice(0, 1));
    let field;
    if (rows.length) {
      field = element("fieldset", "");
      field.append(element("legend", "Выберите зоны"));
      rows.forEach((row, index) => {
        const label = element("label", "", "check");
        const box = document.createElement("input");
        box.type = "checkbox";
        box.value = keys[index];
        box.checked = index === 0;
        label.append(box, ...[...row.children].map(child => child.cloneNode(true)));
        field.append(label);
      });
      field.hidden = true;
      areas.append(field);
    }
    return { service, id, name, title: shortNames[id] || name, rows, field, offer };
  });

  let now = localClock();
  let selected = entries[0];
  let drawn = "";
  let available = [];
  date.value = shift(now.today, Math.max(...entries.map(entry => entry.offer.days)) + 1);

  function describe() {
    get("chosen-name").textContent = selected.name;
    get("picked").textContent = selected.title;
    const description = get("description");
    description.textContent = "";
    for (const p of selected.service.querySelectorAll(".info p:not(.facts)")) {
      description.append(element("p", p.textContent));
    }
    for (const entry of entries) {
      if (entry.field) entry.field.hidden = entry !== selected;
    }
    for (const button of tape.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.id === selected.id));
    }
  }

  function choose(entry) {
    selected = entry;
    get("guide").classList.add("chosen");
    refresh(true);
    describe();
  }

  function drawTape(dateChanged) {
    const { groups, late } = schedule(date.value, entries, now);
    const state = [date.value, now.today, ...late.map(entry => entry.id)].join("|");
    if (drawn === state) return;
    drawn = state;
    available = [];
    const fragment = document.createDocumentFragment();
    for (const [last, group] of groups) {
      const heading = element("h4", "До " + words(last, {
        day: "numeric", month: "long", year: last.slice(0, 4) !== now.today.slice(0, 4) ? "numeric" : undefined
      }));
      const days = group[0].offer.days;
      heading.append(element("small", "за " + days + (days === 1 ? " день" : days < 5 ? " дня" : " дней")));
      fragment.append(heading);
      for (const entry of group) {
        available.push(entry);
        const button = element("button", "", "procedure");
        button.type = "button";
        button.dataset.id = entry.id;
        const title = element("span", entry.title);
        title.append(element("small", (entry.id === "laser" ? "от " : "") + entry.offer.duration + " мин"));
        button.append(title, element("b", "от " + money(entry.offer.price)));
        button.onclick = () => choose(entry);
        fragment.append(button);
      }
    }
    tape.textContent = "";
    tape.append(fragment);
    const allLate = !available.length;
    const lateNames = late.map(entry => {
      if (entry.id === "lips") return "губы";
      return entry.id === "ultra" ? entry.title : entry.title.toLowerCase();
    });
    get("guide").hidden = get("timing").hidden = allLate;
    get("outlook").textContent = allLate ? "К этой дате уже поздно на все процедуры. Выберите другой день." :
      late.length ? "Уже поздно: " + lateNames.join(", ") + "." : "";
    if (dateChanged && !allLate && !available.includes(selected)) selected = available[0];
    describe();
  }

  function clearMessage() {
    link.removeAttribute("href");
    get("send").hidden = true;
    get("preview").textContent = "";
  }

  function updateRequest(reset) {
    get("changed").textContent = "";
    const { id, rows, field, name } = selected;
    const checked = field ? [...field.querySelectorAll(":checked")] : [];
    const zones = checked.map(box => box.value);
    const offer = quote(id, zones);
    const { first, last, late } = windowFor(date.value, offer, now);
    const cost = offer.duration + " мин · " + priceText(offer.price);
    get("cost").textContent = offer.price ? cost : "Выберите хотя бы одну зону.";
    const sun = eventName() === "Отпуск" && (id === "laser" || id === "peel");
    get("notice").textContent = !offer.price ? "" : late ?
      (id === "laser" && available.includes(selected) ? "Сегодня на эти зоны не хватит времени." :
        "На эту процедуру уже поздно. Выберите другую дату или процедуру.") :
      "Приём до " + words(last) + " включительно." + (sun ? " Уточните у косметолога, когда можно загорать." : "");
    get("booking").hidden = late || !offer.price;
    if (reset) visit.value = last;
    if (get("booking").hidden) return clearMessage();

    visit.min = first;
    visit.max = last;
    const valid = validDate(visit.value, first) && visit.value <= last;
    const times = valid ? slots(visit.value, offer.duration, now) : [];
    const wanted = time.value;
    if ([...time.options].map(option => option.value).join() !== times.join()) {
      time.options.length = 0;
      for (const value of times) time.add(new Option(value, value));
      if (times.includes(wanted)) time.value = wanted;
    }
    time.disabled = !times.length;
    get("total").textContent = times.length ? cost : first === last ? "Выберите " + words(last) : "Выберите день с " + words(first) + " по " + words(last);
    if (!times.length || !times.includes(time.value)) return clearMessage();

    const preview = message({
      id, event: eventName(), date: date.value, service: name,
      areas: rows.filter(row => zones.includes(row.dataset.zone)).map(row => row.firstElementChild.textContent.toLowerCase()),
      visit: visit.value, time: time.value, ...offer, personal: get("personal").checked
    });
    get("preview").textContent = preview;
    link.href = "https://wa.me/77000000000?text=" + encodeURIComponent(preview);
    get("send").hidden = false;
  }

  function refresh(reset = false, dateChanged = false) {
    now = localClock();
    date.min = now.today;
    date.max = yearAhead(now.today);
    const valid = validDate(date.value, now.today) && date.value <= date.max;
    get("date-warning").textContent = valid ? "" : "Выберите дату от сегодняшнего дня до " + words(date.max);
    get("result").hidden = !valid;
    if (!valid) return clearMessage();
    drawTape(dateChanged);
    get("choice").hidden = !available.length;
    if (!available.length) return clearMessage();
    updateRequest(reset);
  }

  function tick() {
    const current = localClock();
    if (current.today !== now.today || current.minute !== now.minute || current.pastMinute !== now.pastMinute) refresh();
  }

  date.oninput = date.onchange = () => refresh(true, true);
  get("events").onchange = areas.onchange = visit.oninput = visit.onchange =
    time.onchange = get("personal").onchange = () => refresh();
  link.onclick = e => {
    const previous = link.href;
    refresh();
    if (previous !== link.href || !link.hasAttribute("href")) {
      e.preventDefault();
      if (link.hasAttribute("href")) get("changed").textContent = "Время изменилось. Проверьте заявку и нажмите ещё раз.";
    }
  };
  refresh(true, true);
  for (const entry of entries) {
    const pick = entry.service.querySelector(".pick");
    pick.hidden = false;
    pick.onclick = e => {
      e.preventDefault();
      choose(entry);
      const target = get("result").hidden || get("choice").hidden ? get("plan") : get("choice");
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    };
  }
  get("planner").hidden = false;
  get("fallback").hidden = true;
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("pageshow", tick);
  window.addEventListener("focus", tick);
  setInterval(tick, 1000);
}

if (typeof document !== "undefined") startPlanner();
