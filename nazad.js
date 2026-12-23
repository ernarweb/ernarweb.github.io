// Возврат из демо одним нажатием. Без скрипта кнопка остаётся обычной ссылкой.
(() => {
  const link = document.querySelector('.nazad');
  if (!link) return;
  const plain = e => !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

  // Какой по счёту эта страница открыта во вкладке: 1 значит, что возвращаться некуда.
  const place = history.state?.nazad || history.length;
  const keep = () => { try { history.replaceState({ ...history.state, nazad: place }, ''); } catch {} };
  keep();
  addEventListener('hashchange', keep);

  const coarse = matchMedia('(pointer: coarse)').matches;
  const typing = el => el?.matches?.('textarea, select, input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit])');

  // Меню внутри демо не добавляет шагов: кнопка браузера «назад» сразу ведёт к примерам.
  document.addEventListener('click', e => {
    const a = plain(e) && e.target.closest('a[href^="#"]');
    if (!a || a.hash.length < 2) return;
    e.preventDefault();
    // Safari не прокручивает страницу, если адрес уже такой же.
    if (a.hash !== location.hash) { location.replace(a.href); return; }
    const goal = document.getElementById(decodeURIComponent(a.hash.slice(1))) || document.documentElement;
    if (goal !== document.documentElement && !typing(goal)) {
      if (!goal.hasAttribute('tabindex')) goal.tabIndex = -1;
      goal.focus({ preventScroll: true });
    }
    goal.scrollIntoView();
  });

  // Пришли с главной: возвращаемся на то же место, а не загружаем её заново.
  let fromHome = false;
  try {
    const from = new URL(document.referrer), home = new URL('../', location.href);
    fromHome = from.origin === home.origin && from.pathname.replace(/index\.html$/, '') === home.pathname;
  } catch {}
  let asked = 0;
  link.addEventListener('click', e => {
    if (!plain(e) || !fromHome || place < 2) return;
    const now = Date.now();
    // Возврат не сработал за 3 секунды: второе нажатие откроет главную обычной ссылкой.
    if (asked && now - asked > 3000) return;
    e.preventDefault();
    if (asked) return;
    asked = now;
    link.classList.add('idet');
    history.back();
  });
  addEventListener('pageshow', () => { asked = 0; link.classList.remove('idet'); });

  // Кнопка не ложится на чужие кнопки, поля и закреплённые внизу панели:
  // когда страница остановилась, она поднимается на свободное место.
  const GAP = 8, PRESS = 'a, button, input, select, textarea, summary, label, [role=button]';
  const TEXT = 'h1, h2, h3, p, li, dt, dd, th, td, figcaption, address';
  const boxes = (list, limit) => [...document.querySelectorAll(list)].map(el => el !== link && el.getBoundingClientRect())
    .filter(r => r && r.width > 1 && r.height > 1 && r.height < limit && r.bottom > 0 && r.top < innerHeight);
  function bar(x, y) {
    for (let el of document.elementsFromPoint(x, y)) for (; el && el !== document.body; el = el.parentElement) {
      if (el === link) break;
      const s = getComputedStyle(el);
      if ((s.position === 'sticky' || s.position === 'fixed') && parseFloat(s.bottom) < 40 && el.getBoundingClientRect().bottom > innerHeight - 40) return el.getBoundingClientRect();
    }
  }
  let small = false, timer;
  const middle = () => scrollY > 60 && scrollY + innerHeight < document.documentElement.scrollHeight - 90;
  const fold = next => { if (next !== small) link.classList.toggle('malo', small = next); };
  function settle() {
    const side = parseFloat(getComputedStyle(link).right) || 14, low = innerHeight - (parseFloat(getComputedStyle(link).bottom) || 14);
    const right = document.documentElement.clientWidth - side;
    const inside = middle(), press = boxes(PRESS, 170), text = inside ? [] : boxes(TEXT, 1e4);
    const panel = bar(right - 24, low - 24);
    if (panel && panel.height < innerHeight / 2) press.push(panel);
    const free = (width, up, list) => !list.some(r =>
      r.right > right - width - GAP && r.left < right + GAP && r.bottom > low - up - 48 - GAP && r.top < low - up + GAP);
    const find = (width, most, list) => {
      for (let up = 0; up <= most; up += 6) if (free(width, up, list)) return up;
      return -1;
    };
    let up = inside ? -1 : find(Math.max(148, small ? 0 : link.offsetWidth), 96, press.concat(text));
    fold(up < 0);
    // Край широкой строки списка закрыть можно, маленькую кнопку или панель нельзя.
    if (up < 0) up = find(48, 102, press);
    if (up < 0) up = find(48, 150, press.filter(r => r === panel || r.width < 220));
    // Свободного места нет: лучше спрятаться до следующей прокрутки, чем закрыть чужую кнопку.
    link.classList.toggle('net', up < 0);
    if ('translate' in link.style) link.style.translate = up > 0 ? `0 ${-up}px` : '';
    else link.style.transform = up > 0 ? `translateY(${-up}px)` : '';
    // Поле ещё в фокусе, но уже пролистано: клавиатура его не закроет, кнопку пора вернуть.
    const field = coarse && typing(document.activeElement) && document.activeElement.getBoundingClientRect();
    link.classList.toggle('skryt', Boolean(field && field.bottom > 0 && field.top < innerHeight));
  }
  // Второй раз через полсекунды: к этому времени доехали анимации и картинки.
  const later = (ms = 160) => {
    clearTimeout(timer);
    timer = setTimeout(() => { settle(); timer = setTimeout(settle, 600); }, ms);
  };
  addEventListener('scroll', () => { if (middle()) fold(true); later(); }, { passive: true });
  addEventListener('resize', () => later());
  addEventListener('load', () => later(0));
  addEventListener('pageshow', () => later(0));
  for (const type of ['click', 'change', 'input']) document.addEventListener(type, () => later(260));

  if (coarse) {
    addEventListener('focusin', e => link.classList.toggle('skryt', Boolean(typing(e.target))));
    addEventListener('focusout', () => link.classList.remove('skryt'));
  }

  // Место под кнопку в самом низу, чтобы она не легла на текст подвала.
  const footer = [...document.querySelectorAll('footer')].pop();
  if (footer) footer.style.paddingBottom = parseFloat(getComputedStyle(footer).paddingBottom) + 66 + 'px';
  settle();
})();
