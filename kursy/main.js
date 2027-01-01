const CENY = {
  phone: "+7 700 000-00-00", house: 12,
  offset: 5, open: "09:00", close: "21:00", step: 30,
  days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
  holidays: ["01-01", "01-02", "01-07", "03-08", "03-15", "03-21", "03-22", "03-23", "05-01", "05-07", "05-09", "07-06", "10-25", "12-16"],
  kids: "6–11", teens: "12–17",
  firstEnd: "13:30", secondStart: "13:30", secondEnd: "19:00",
  workEnd: "18:00", evening: "18:00",
  road: 30, lead: 60,
  limit: 6, lessons: 12, trial: 0,
  solo: { lessons: 8, minutes: 55, price: 50000, trial: 5000 },
  ielts: { price: 30000 }, club: { price: 1500 },
  courses: {
    enKid: { price: 23000, minutes: 60, groups: ["Пн Ср Пт 10:00", "Вт Чт Сб 15:00", "Пн Ср Пт 18:30"] },
    enTeen: { price: 25000, minutes: 60, groups: ["Вт Чт Сб 10:30", "Пн Ср Пт 16:00", "Вт Чт Сб 19:00"] },
    enAdult: { price: 28000, minutes: 80, groups: ["Пн Ср Пт 09:00", "Вт Чт Сб 18:30", "Пн Ср Пт 19:30"] },
    kkTeen: { price: 26500, minutes: 60, groups: ["Пн Ср Пт 11:00", "Вт Чт Сб 16:00", "Пн Ср Пт 19:00"] },
    kkAdult: { price: 26500, minutes: 60, groups: ["Вт Чт Сб 09:00", "Пн Ср Пт 18:30"] },
    zhTeen: { price: 26500, minutes: 60, groups: ["Вт Чт Сб 11:30", "Пн Ср Пт 17:00", "Вт Чт Сб 18:30"] },
    zhAdult: { price: 26500, minutes: 60, groups: ["Пн Ср Пт 10:30", "Вт Чт Сб 19:30"] }
  }
};

const languages = { en: "Английский", kk: "Казахский", zh: "Китайский" };
const ages = { Kid: `ребёнок ${CENY.kids} лет`, Teen: `подросток ${CENY.teens} лет`, Adult: "взрослый" };
const dayMs = 86400000;
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric"
});

function money(value) {
  return value ? value.toLocaleString("ru-RU").replace(/\s/g, " ") + " ₸" : "бесплатно";
}

function minutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function clock(value) {
  return [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, "0")).join(":");
}

// На этой шкале UTC-поля даты показывают местное время школы.
function schoolTime(now) {
  const local = now + CENY.offset * 3600000;
  const today = Math.floor(local / dayMs) * dayMs;
  return { today, minute: Math.floor((local - today) / 60000) };
}

function weekday(date) {
  return CENY.days[(new Date(date).getUTCDay() + 6) % 7];
}

function isHoliday(date) {
  return CENY.holidays.includes(new Date(date).toISOString().slice(5, 10));
}

function isOpen({ today, minute }) {
  return !!weekday(today) && !isHoliday(today) && minute >= minutes(CENY.open) && minute < minutes(CENY.close);
}

function parseGroup(group) {
  const days = group.split(" ");
  const start = minutes(days.pop());
  return { days, start };
}

function nextDate({ days, start }, { today, minute }) {
  for (let i = 0; i <= 14; i++) {
    const date = today + i * dayMs;
    if (!isHoliday(date) && (i || start >= minute + CENY.lead) && days.includes(weekday(date))) return date;
  }
  throw new Error("Проверьте дни группы");
}

function conflicts(days, start, duration, busy) {
  const end = start + duration;
  const reasons = [];
  if (days.some(day => day !== CENY.days[5])) {
    if (busy.includes("first") && start < minutes(CENY.firstEnd) + CENY.road) reasons.push("первая смена");
    if (busy.includes("second") && start < minutes(CENY.secondEnd) + CENY.road && end > minutes(CENY.secondStart) - CENY.road) reasons.push("вторая смена");
    if (busy.includes("work") && start < minutes(CENY.workEnd) + CENY.road) reasons.push("работа");
  }
  if (end > minutes(CENY.evening) - CENY.road) {
    const nights = days.filter(day => busy.includes(day));
    if (nights.length) reasons.push("вечер " + nights.join(" "));
  }
  return reasons.join(", ");
}

function availableTimes(time, duration, busy) {
  const options = new Map();
  for (let i = 0; i <= 14 && options.size < 6; i++) {
    const date = time.today + i * dayMs;
    const day = weekday(date);
    if (!day || isHoliday(date)) continue;
    const times = [];
    for (let t = minutes(CENY.open); t + duration <= minutes(CENY.close); t += CENY.step) {
      if ((!i && t < time.minute + CENY.lead) || conflicts([day], t, duration, busy)) continue;
      times.push(clock(t));
    }
    if (times.length) options.set(String(date), times);
  }
  return options;
}

const shortDate = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "UTC", day: "numeric", month: "long"
});

function booking(state, time) {
  const { lang, age, mode, group, busy } = state;
  const course = CENY.courses[lang + age];
  const title = languages[lang] + ", " + ages[age];
  const groups = (course ? course.groups : []).map(line => {
    const slot = parseGroup(line);
    const reason = conflicts(slot.days, slot.start, course.minutes, busy);
    return { ...slot, reason, price: course.price, date: reason ? null : nextDate(slot, time) };
  });
  let hint = "";
  if (!course) hint = "Для этого возраста групп пока нет. Можно заниматься индивидуально.";
  else if (groups.every(slot => slot.reason)) hint = "Ни одна группа не подходит. Можно попросить другое время или заниматься индивидуально.";

  const view = { groups, hint, title, picked: "", terms: "", message: "", href: "" };
  const personal = mode === "solo";
  const tariff = personal ? CENY.solo : course;
  if (!tariff) return view;
  const count = personal ? CENY.solo.lessons : CENY.lessons;
  const size = personal ? "" : `, до ${CENY.limit} человек`;
  const trial = personal ? "Пробное стоит " + money(CENY.solo.trial) : "Пробное в группе " + money(CENY.trial);
  view.terms = `От ${money(tariff.price)} в месяц, ${count} занятий по ${tariff.minutes} минут${size}. ${trial}.`;
  let date, format, when;
  if (mode === "group") {
    const slot = groups[group];
    if (!slot || slot.reason) return view;
    date = slot.date;
    view.picked = clock(slot.start) + " · " + slot.days.join(" ");
    format = `Группа, ${slot.days.join(", ")} с ${clock(slot.start)} до ${clock(slot.start + tariff.minutes)}`;
    when = clock(slot.start);
  } else {
    format = personal ? "Индивидуально" : "Ищу группу в другое время";
    view.options = availableTimes(time, tariff.minutes, busy);
    view.day = view.options.has(state.day) ? state.day : view.options.keys().next().value;
    view.times = view.options.get(view.day) || [];
    view.time = view.day === state.day && view.times.includes(state.time) ? state.time : "";
    if (!view.time) return view;
    date = Number(view.day);
    when = view.time;
    view.picked = when + " · " + shortDate.format(date);
  }
  const ask = personal ? "Подтвердите, пожалуйста, время и стоимость." : "Подтвердите, пожалуйста, место в группе, время и стоимость.";
  view.message = `Здравствуйте! Хочу записаться на пробное занятие.\n${title}. ${format}.\nПодойдёт ${dateFormat.format(date)} в ${when}.\n${view.terms}\n${ask}`;
  view.href = "https://wa.me/" + CENY.phone.replace(/\D/g, "") + "?text=" + encodeURIComponent(view.message);
  return view;
}

function setText(node, value) {
  if (node.textContent !== value) node.textContent = value;
}

function setOptions(select, values, label, value) {
  if (select.options.length !== values.length || values.some((v, i) => select.options[i].value !== v)) {
    select.textContent = "";
    select.append(...values.map(v => new Option(label(v), v)));
  }
  if (select.value !== value) select.value = value;
}

function makeSlot(index, slot) {
  const label = document.createElement("label");
  label.className = "slot";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "group";
  input.value = String(index);
  const line = document.createElement("span");
  line.className = "line";
  function cell(name, text) {
    const element = document.createElement("span");
    element.className = name;
    element.textContent = text;
    line.append(element);
    return element;
  }
  cell("hour", clock(slot.start));
  cell("days", slot.days.join(" "));
  cell("price", "от " + money(slot.price) + "/мес.");
  const trial = cell("trial", "");
  const reason = cell("reason", "");
  label.append(input, line);
  return { label, input, reason, trial };
}

function init() {
  const find = selector => document.querySelector(selector);
  const inputs = find("#inputs");
  const picker = find("#picker");
  const groups = find("#groups");
  const modes = document.querySelectorAll("[data-mode]");
  const preference = find("#preference");
  const day = find("#day");
  const time = find("#time");
  const send = find("#send");
  const state = { mode: "group", group: -1, day: "", time: "" };
  let rows = [];
  let notice = "";

  function reset(mode = "group", group = -1) {
    Object.assign(state, { mode, group, day: "", time: "" });
  }

  function render() {
    const now = schoolTime(Date.now());
    const age = inputs.querySelector("[name=age]:checked").value;
    const lang = inputs.querySelector("[name=lang]:checked").value;
    const changed = age !== state.age || lang !== state.lang;
    if (changed) {
      reset();
      state.age = age;
      state.lang = lang;
    }
    state.busy = Array.from(inputs.querySelectorAll("[type=checkbox]:checked"), box => box.value);
    find("#clear").disabled = !state.busy.length;
    const view = booking(state, now);
    if (changed) {
      rows = view.groups.map((slot, i) => makeSlot(i, slot));
      groups.textContent = "";
      groups.append(...rows.map(row => row.label));
    }
    if (state.group >= 0 && !view.href) {
      reset();
      notice = "В выбранное время вы заняты. Выберите другую группу.";
    }
    rows.forEach((row, i) => {
      const slot = view.groups[i];
      row.input.disabled = !!slot.reason;
      row.input.checked = i === state.group;
      // Одна причина видна сразу, полный список доступен в подписи.
      row.label.title = slot.reason;
      setText(row.reason, slot.reason ? "Занято: " + slot.reason.split(", ")[0] : "");
      setText(row.trial, slot.reason ? "" : "Пробное " + weekday(slot.date) + ", " + shortDate.format(slot.date));
    });
    setText(find("#hint"), view.hint);
    for (const button of modes) {
      button.hidden = button.dataset.mode === "request" && !rows.length;
      button.setAttribute("aria-pressed", String(state.mode === button.dataset.mode));
    }
    preference.hidden = !view.options;
    if (view.options) {
      if (state.time && !view.time) notice = "Это время уже не подходит. Выберите другое.";
      state.day = view.day;
      state.time = view.time;
      setText(find("#terms"), view.terms);
      setOptions(day, Array.from(view.options.keys()), v => weekday(Number(v)) + ", " + shortDate.format(Number(v)), state.day);
      setOptions(time, ["", ...view.times], v => v || "Выберите", state.time);
    }
    const heading = rows.length ? "Выберите группу" : "Индивидуально";
    const caption = rows.length ? "До " + CENY.limit + " человек в группе, пробное " + money(CENY.trial) : "Пробное " + money(CENY.solo.trial);
    setText(find("#picked"), view.picked || (view.options ? "Выберите время" : heading));
    setText(find("#caption"), view.picked || view.options ? view.title : caption);
    find("#jump").hidden = !view.href;
    find("#application").hidden = !view.href;
    setText(find("#message"), view.message);
    setText(find("#notice"), notice);
    if (view.href) {
      if (send.getAttribute("href") !== view.href) send.href = view.href;
    } else {
      send.removeAttribute("href");
    }
    setText(find("#status"), isOpen(now) ? "Сейчас школа открыта." : "Сейчас школа закрыта.");
  }

  function change(event) {
    const control = event.target;
    notice = "";
    if (control.name === "group") reset("group", Number(control.value));
    if (control === day) {
      state.day = day.value;
      state.time = "";
    }
    if (control === time) state.time = time.value;
    render();
  }
  inputs.addEventListener("change", change);
  picker.addEventListener("change", change);
  find("#clear").addEventListener("click", () => {
    for (const box of inputs.querySelectorAll("[type=checkbox]")) box.checked = false;
    notice = "";
    render();
  });
  for (const button of modes) button.addEventListener("click", () => {
    notice = "";
    reset(state.mode === button.dataset.mode ? "group" : button.dataset.mode);
    render();
  });
  send.addEventListener("click", event => {
    const old = send.getAttribute("href");
    render();
    if (!old || old !== send.getAttribute("href")) {
      event.preventDefault();
      notice = "Время изменилось. Проверьте заявку перед отправкой.";
      render();
      if (!send.getAttribute("href")) time.focus();
    }
  });
  render();
  find("#fallback").hidden = true;
  inputs.hidden = picker.hidden = false;
  for (const details of document.querySelectorAll("[data-course]")) {
    details.open = false;
    const key = details.dataset.course;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = key === "solo" ? "Выбрать время" : "Сравнить с моей неделей";
    button.addEventListener("click", () => {
      notice = "";
      if (key === "solo") {
        reset("solo");
        render();
        day.focus({ preventScroll: true });
        preference.scrollIntoView({ block: "center" });
      } else {
        inputs.querySelector(`[value="${key.slice(0, 2)}"]`).checked = true;
        inputs.querySelector(`[value="${key.slice(2)}"]`).checked = true;
        reset();
        render();
        inputs.querySelector("[name=age]:checked").focus({ preventScroll: true });
        find("#week").scrollIntoView({ block: "start" });
      }
    });
    details.querySelector(".times").append(button);
  }
  const refresh = () => { if (!document.hidden) render(); };
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  let lastMinute = Math.floor(Date.now() / 60000);
  window.setInterval(() => {
    const minute = Math.floor(Date.now() / 60000);
    if (minute !== lastMinute) {
      lastMinute = minute;
      refresh();
    }
  }, 1000);
}

if (typeof document !== "undefined") init();
