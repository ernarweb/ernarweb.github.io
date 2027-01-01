'use strict';

// Всё о группах в одном месте. Названия и цены лежат в таблице на странице (#prices), чтобы их было видно без скрипта.
const places = [
  { street: 'ул. Абая, 77', short: 'Абая, 77', at: 'на Абая' },
  { street: 'ул. Жумабаева, 108', short: 'Жумабаева, 108', at: 'на Жумабаева' }
];
const languages = { ru: 'на русском', kk: 'на казахском' };
const supplies = {
  early: 'Сменная обувь для ребёнка и взрослого, вода.',
  mini: 'Сменная обувь, запасная одежда и перекус.',
  school: 'Сменная обувь, тетрадь в клетку и пенал.',
  english: 'Сменная обувь, тетрадь и карандаши.',
  read: 'Сменная обувь, тетрадь и ручка.',
  art: 'Сменная обувь и фартук. Материалы дадим.',
  speech: 'Сменная обувь и тетрадь для домашних игр.',
  after: 'Сменная обувь, школьный рюкзак и перекус.'
};
const fullDay = ['mini', 'after'];

// place — номер адреса в places, возраст — полных лет, дни — как в getUTCDay(), у группы один интервал времени.
// room и teacher на странице не показаны: по ним проверяем, что кабинет и педагог не заняты дважды.
const groups = [
  { course: 'early',   place: 0, lang: 'ru', min: 1,  max: 2,  days: [1, 3], start: '10:00', end: '10:40', limit: 5,  room: 2, teacher: 'early-1' },
  { course: 'early',   place: 0, lang: 'ru', min: 2,  max: 3,  days: [1, 3], start: '17:00', end: '17:40', limit: 6,  room: 2, teacher: 'early-1' },
  { course: 'early',   place: 0, lang: 'ru', min: 1,  max: 3,  days: [5, 6], start: '10:00', end: '10:40', limit: 5,  room: 2, teacher: 'early-1' },
  { course: 'early',   place: 1, lang: 'kk', min: 1,  max: 2,  days: [2, 4], start: '10:00', end: '10:40', limit: 5,  room: 2, teacher: 'early-2' },
  { course: 'early',   place: 1, lang: 'kk', min: 2,  max: 3,  days: [2, 4], start: '17:00', end: '17:40', limit: 6,  room: 2, teacher: 'early-2' },
  { course: 'early',   place: 1, lang: 'kk', min: 1,  max: 3,  days: [5, 6], start: '10:00', end: '10:40', limit: 5,  room: 2, teacher: 'early-2' },
  { course: 'mini',    place: 0, lang: 'ru', min: 2,  max: 5,  days: [1, 2, 3, 4, 5], start: '09:00', end: '12:30', limit: 12, room: 1, teacher: 'mini-1' },
  { course: 'mini',    place: 1, lang: 'kk', min: 2,  max: 5,  days: [1, 2, 3, 4, 5], start: '09:00', end: '12:30', limit: 12, room: 1, teacher: 'mini-2' },
  { course: 'school',  place: 0, lang: 'ru', min: 5,  max: 6,  days: [2, 4], start: '09:30', end: '10:30', limit: 8,  room: 2, teacher: 'school-1' },
  { course: 'school',  place: 0, lang: 'ru', min: 5,  max: 6,  days: [1, 3], start: '18:00', end: '19:00', limit: 8,  room: 2, teacher: 'school-1' },
  { course: 'school',  place: 0, lang: 'ru', min: 5,  max: 6,  days: [5, 6], start: '12:00', end: '13:00', limit: 8,  room: 2, teacher: 'school-1' },
  { course: 'school',  place: 1, lang: 'kk', min: 5,  max: 6,  days: [1, 3], start: '10:00', end: '11:00', limit: 8,  room: 2, teacher: 'school-2' },
  { course: 'school',  place: 1, lang: 'kk', min: 5,  max: 6,  days: [2, 4], start: '18:00', end: '19:00', limit: 8,  room: 2, teacher: 'school-2' },
  { course: 'english', place: 0, lang: 'ru', min: 7,  max: 9,  days: [1, 3], start: '15:00', end: '16:00', limit: 8,  room: 2, teacher: 'english-1' },
  { course: 'english', place: 1, lang: 'ru', min: 4,  max: 6,  days: [1, 3], start: '16:00', end: '16:45', limit: 8,  room: 2, teacher: 'english-2' },
  { course: 'english', place: 1, lang: 'ru', min: 4,  max: 6,  days: [5, 6], start: '11:00', end: '11:45', limit: 8,  room: 2, teacher: 'english-2' },
  { course: 'english', place: 1, lang: 'ru', min: 10, max: 12, days: [2, 4], start: '15:30', end: '16:30', limit: 8,  room: 2, teacher: 'english-2' },
  { course: 'read',    place: 0, lang: 'ru', min: 9,  max: 12, days: [2, 4], start: '17:30', end: '18:30', limit: 8,  room: 2, teacher: 'read' },
  { course: 'read',    place: 1, lang: 'ru', min: 7,  max: 10, days: [5, 6], start: '13:30', end: '14:30', limit: 8,  room: 2, teacher: 'read' },
  { course: 'art',     place: 0, lang: 'ru', min: 3,  max: 6,  days: [2, 4], start: '16:00', end: '16:50', limit: 6,  room: 2, teacher: 'art' },
  { course: 'art',     place: 1, lang: 'ru', min: 3,  max: 6,  days: [1, 3], start: '17:00', end: '17:50', limit: 6,  room: 2, teacher: 'art' },
  { course: 'art',     place: 0, lang: 'ru', min: 3,  max: 6,  days: [5, 6], start: '11:00', end: '11:50', limit: 6,  room: 2, teacher: 'art' },
  { course: 'art',     place: 1, lang: 'ru', min: 7,  max: 12, days: [1, 3], start: '18:00', end: '19:00', limit: 8,  room: 2, teacher: 'art' },
  { course: 'art',     place: 0, lang: 'ru', min: 7,  max: 12, days: [5, 6], start: '13:30', end: '14:30', limit: 8,  room: 2, teacher: 'art' },
  { course: 'speech',  place: 0, lang: 'ru', min: 3,  max: 10, days: [4], start: '11:00', end: '11:40', limit: 1,  room: 3, teacher: 'speech-1' },
  { course: 'speech',  place: 0, lang: 'ru', min: 3,  max: 10, days: [2], start: '17:00', end: '17:40', limit: 1,  room: 3, teacher: 'speech-1' },
  { course: 'speech',  place: 0, lang: 'ru', min: 3,  max: 10, days: [6], start: '10:30', end: '11:10', limit: 1,  room: 3, teacher: 'speech-1' },
  { course: 'speech',  place: 1, lang: 'kk', min: 3,  max: 10, days: [5], start: '17:00', end: '17:40', limit: 1,  room: 2, teacher: 'speech-2' },
  { course: 'speech',  place: 1, lang: 'kk', min: 3,  max: 10, days: [6], start: '12:00', end: '12:40', limit: 1,  room: 2, teacher: 'speech-2' },
  { course: 'after',   place: 0, lang: 'ru', min: 6,  max: 10, days: [1, 2, 3, 4, 5], start: '13:00', end: '18:00', limit: 12, room: 1, teacher: 'after-1' },
  { course: 'after',   place: 1, lang: 'kk', min: 6,  max: 10, days: [1, 2, 3, 4, 5], start: '13:00', end: '18:00', limit: 12, room: 1, teacher: 'after-2' }
];

const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const shortDays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const ages = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const periods = ['Утро', 'День', 'Вечер', 'Суббота'];
const slots = ['утром в будни', 'днём в будни', 'вечером в будни', 'по субботам'];
// Что предложить, если в выбранное время ничего нет: сначала самое близкое по времени.
const nearPeriods = [[1, 3, 2], [2, 0, 3], [3, 1, 0], [2, 1, 0]];
// Праздники с постоянной датой, центр закрыт (месяц-день).
const holidays = ['01-01', '01-02', '01-07', '03-08', '03-15', '03-21', '03-22', '03-23', '05-01', '05-07', '05-09', '07-06', '10-25', '12-16'];

const years = age => age + (age === 1 ? ' год' : age < 5 ? ' года' : ' лет');
const childOf = age => 'ребёнка ' + age + (age === 1 ? ' года' : ' лет');
const ageRange = group => group.min + '–' + years(group.max);
const hours = group => group.start + '–' + group.end;
const language = group => (group.course === 'english' ? 'объясняем ' : '') + languages[group.lang];
const trialName = group => fullDay.includes(group.course) ? 'пробный день' : 'пробное занятие';

function periodOf(group, day) {
  if (day === 6) return 3;
  if (group.start < '12:00') return 0;
  return group.start < '17:00' ? 1 : 2;
}

// place === null значит «любой адрес».
const findGroups = (age, period, place) => groups.filter(group => age >= group.min && age <= group.max &&
  (place === null || group.place === place) && group.days.some(day => periodOf(group, day) === period));

// Сначала точное совпадение, потом второй адрес в то же время, потом другое время. Возраст не меняем никогда.
function pickGroups(age, period, place) {
  const steps = [[period, place]];
  if (place !== null) steps.push([period, null]);
  for (const near of nearPeriods[period]) {
    steps.push([near, place]);
    if (place !== null) steps.push([near, null]);
  }
  for (const [time, where] of steps) {
    const found = findGroups(age, time, where);
    if (found.length) return { found, exact: time === period && where === place, period: time, place: where === place ? place : 1 - place };
  }
  return { found: [], exact: false, period, place };
}

function pickText(age, period, place, pick) {
  const count = pick.found.length;
  if (pick.exact) return count === 1 ? 'Подходит 1 вариант' : 'Подходят ' + count + (count < 5 ? ' варианта' : ' вариантов');
  const none = `Для ${childOf(age)} ${slots[period]}${place === null ? '' : ' ' + places[place].at} групп\u00a0нет.`;
  if (!count) return none;
  const where = pick.place !== place ? ' ' + places[pick.place].at : '';
  return `${none} Ближайшее\u00a0— ${pick.period === period ? 'в это же время' : slots[pick.period]}${where}:`;
}

// Весь Казахстан живёт по UTC+5 без перевода часов. Старые телефоны об этом не знают, поэтому считаем сами.
const oneDay = 86400000;
function nowAtCentre(clock = Date.now()) {
  const now = clock + 5 * 3600000;
  // На сегодня записываем не позже чем за полчаса до начала.
  const soon = new Date(now + 1800000);
  const date = Math.floor(now / oneDay) * oneDay;
  return { date, time: soon.getTime() - date >= oneDay ? '24:00' : soon.toISOString().slice(11, 16) };
}

// Три ближайших дня группы. wanted(date) — день, который обязательно должен попасть в список.
function nextDates(group, wanted, clock) {
  const now = nowAtCentre(clock);
  const dates = [];
  for (let i = 0; i <= 42; i++) {
    if (i === 0 && group.start <= now.time) continue;
    const day = new Date(now.date + i * oneDay);
    if (group.days.includes(day.getUTCDay()) && !holidays.includes(day.toISOString().slice(5, 10))) dates.push(day.getTime());
  }
  const first = dates.slice(0, 3);
  const must = wanted && dates.find(wanted);
  if (must && !first.includes(must)) first[2] = must;
  return first;
}

const dateLabel = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const dayOf = date => new Date(date).getUTCDay();

function trialMessage(group, name, age, date, trial) {
  return `Здравствуйте! Хочу записаться на ${trialName(group)} в «Кубарем». ${name}, ребёнку ${years(age)}. ` +
    `${dateLabel.format(date)} (${shortDays[dayOf(date)].toLowerCase()}) в ${group.start}, ${places[group.place].street}, ${language(group)}. ` +
    `Стоит примерно ${trial}. Есть свободное место?`;
}
function wishMessage(age, period, place, found) {
  return `Здравствуйте! Ребёнку ${years(age)}. Удобно ${slots[period]}, ${place === null ? 'подойдёт любой адрес' : places[place].street}. ` +
    (found ? 'Хочу обсудить расписание в «Кубарем».' : 'В расписании «Кубарем» ничего на это время не нашли. Есть ли другие группы?');
}
