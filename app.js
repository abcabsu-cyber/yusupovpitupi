'use strict';
(function () {
  // ---------- Карточки «Что ты получишь»: переворот (в начале, чтобы ничто выше не мешало) ----------
  (function () {
    function set(card, on) {
      var f = card.querySelector('.ben-f'), b = card.querySelector('.ben-b');
      card.classList.toggle('on', on);
      if ('inert' in f) { f.inert = on; b.inert = !on; } else { b.setAttribute('aria-hidden', on ? 'false' : 'true'); f.setAttribute('aria-hidden', on ? 'true' : 'false'); }
      var btn = on ? b : f.querySelector('.ben-btn');
      if (btn && card.contains(document.activeElement)) setTimeout(function () { try { btn.focus({ preventScroll: true }); } catch (e) {} }, 50);
    }
    var cards = document.querySelectorAll('.ben');
    for (var i = 0; i < cards.length; i++) set(cards[i], false);
    document.addEventListener('click', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.ben') : null;
      if (card) set(card, !card.classList.contains('on'));
    });
    document.addEventListener('keydown', function (e) {
      var b = e.target && e.target.classList && e.target.classList.contains('ben-b') ? e.target : null;
      if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); set(b.closest('.ben'), false); }
    });
  })();

  // ---------- Скелетон загрузки для картинок и видео ----------
  (function () {
    var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    function fail(img) {
      if (img.dataset.skFail) return;
      img.dataset.skFail = '1';
      var w = img.getAttribute('width'), h = img.getAttribute('height');
      if (w && h) img.style.aspectRatio = w + '/' + h;
      img.classList.add('sk');
      img.src = BLANK;
    }
    function watch(img) {
      if (img.complete && img.naturalWidth > 0) return;
      if (img.complete) { fail(img); return; }
      img.classList.add('sk');
      img.addEventListener('load', function () { if (!img.dataset.skFail) img.classList.remove('sk'); });
      img.addEventListener('error', function () { fail(img); });
    }
    var imgs = document.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) watch(imgs[i]);
    var fr = document.querySelectorAll('.vplayer iframe');
    for (var k = 0; k < fr.length; k++) fr[k].addEventListener('load', function () { this.parentNode.classList.add('ld'); });
  })();
  // Приём заявок: Cloudflare Worker бота (yusupov-funnel). Секретов на сайте нет: подпись sig приходит готовой в ссылке из бота.
  var API = 'https://yusupov-funnel.abc-absu.workers.dev';
  var root = document.querySelector('.root') || document.body;

  // ---------- Связка со ссылкой из бота: ?tg_id=…&sig=…&video=…&utm_* (как на прежней анкете) ----------
  var q = new URLSearchParams(location.search);
  var param = function (k) { var v = (q.get(k) || '').trim(); return v.indexOf('{%') >= 0 ? '' : v; };
  var fromUrl = {
    tg_id: param('tg_id'), sig: param('sig'), video: param('video'),
    utm: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map(function (k) { return q.get(k) ? k + '=' + q.get(k) : ''; }).filter(Boolean).join('&').slice(0, 300)
  };
  var okTg = function (v) { return /^\d{5,15}$/.test(v || ''); };
  var okSig = function (v) { return /^[A-Za-z0-9_-]{16,32}$/.test(v || ''); };
  var okVid = function (v) { return /^[a-z0-9_-]{1,32}$/i.test(v || ''); };
  if (!okTg(fromUrl.tg_id)) fromUrl.tg_id = '';
  if (!okSig(fromUrl.sig)) fromUrl.sig = '';
  if (!okVid(fromUrl.video)) fromUrl.video = '';
  var ref = fromUrl, TTL = 7 * 24 * 3600 * 1000;
  try {
    var saved = JSON.parse(localStorage.getItem('p2p_ref') || 'null');
    if (saved && (!saved.ts || Date.now() - saved.ts > TTL || !okTg(saved.tg_id))) { saved = null; localStorage.removeItem('p2p_ref'); }
    if (fromUrl.tg_id) {
      if (!fromUrl.video && saved && saved.tg_id === fromUrl.tg_id && saved.video) fromUrl.video = saved.video;
      localStorage.setItem('p2p_ref', JSON.stringify(Object.assign({ ts: Date.now() }, fromUrl)));
    } else if (saved) {
      ref = { tg_id: saved.tg_id, sig: okSig(saved.sig) ? saved.sig : '', video: okVid(saved.video) ? saved.video : '', utm: String(saved.utm || '').slice(0, 300) };
    } else if (fromUrl.utm) { ref = fromUrl; }
  } catch (e) { /* localStorage недоступен */ }
  // Убираем ID и подпись из адресной строки, чтобы они не уходили дальше при пересылке ссылки
  try {
    if (q.has('tg_id') || q.has('sig')) history.replaceState(null, '', location.pathname + location.hash);
  } catch (e) {}
  // Отмечаем переход из бота: бот увидит, что анкету открыли
  if (fromUrl.tg_id && fromUrl.sig) {
    fetch(API + '/visit', { method: 'POST', body: new URLSearchParams({ tg_id: ref.tg_id, sig: ref.sig, video: ref.video, utm: ref.utm }), keepalive: true }).catch(function () {});
  }

  // ---------- Меню на телефоне ----------
  var menu = document.getElementById('MENU'), burger = document.querySelector('.burger');
  function setMenu(open) { if (!menu) return; menu.hidden = !open; if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false'); }

  // ---------- Всплывающая форма с выбранным тарифом ----------
  var modal = document.getElementById('MODAL'), lastFocus = null;
  function openModal(tariff) {
    if (!modal) return;
    lastFocus = document.activeElement;
    var f = document.getElementById('MFORM');
    if (f && f._api) { f._api.setTariff(tariff); f._api.showForm(); }
    modal.hidden = false; document.body.style.overflow = 'hidden';
    var ov = modal.querySelector('.overlay'); if (ov) ov.scrollTop = 0;
    var x = modal.querySelector('.xbtn'); if (x) x.focus();
  }
  function closeModal() { if (!modal || modal.hidden) return; modal.hidden = true; document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  var refs = {};
  document.querySelectorAll('[data-ref]').forEach(function (el) { refs[el.dataset.ref] = el; });
  var scrollBy = function (el, dir) { if (el) el.scrollBy({ left: dir * 560, behavior: 'smooth' }); };
  var acts = {
    toggleMenu: function () { setMenu(menu && menu.hidden); },
    closeMenu: function () { setMenu(false); },
    prev: function () { scrollBy(refs.setTrack, -1); }, next: function () { scrollBy(refs.setTrack, 1); },
    progPrev: function () { scrollBy(refs.setProg, -1); }, progNext: function () { scrollBy(refs.setProg, 1); },
    openStd: function () { openModal('Стандарт'); }, openPrem: function () { openModal('Премиум'); }, openVip: function () { openModal('VIP'); },
    close: closeModal,
    closeBg: function (e) { if (e.target === e.currentTarget) closeModal(); }
  };
  document.querySelectorAll('[data-act]').forEach(function (el) {
    var fn = acts[el.dataset.act]; if (fn) el.addEventListener('click', fn);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeModal(); setMenu(false); } });

  // ---------- Формы заявки ----------
  var uid = function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12); };
  function filterInput(el, bad, oneAt) {
    if (!el) return;
    el.addEventListener('input', function () {
      var v = el.value, c = v.replace(bad, '');
      if (oneAt) c = c.replace(/(?!^)@/g, '');
      if (c !== v) el.value = c;
    });
  }
  function initForm(box) {
    var f = box.querySelector('form'), done = box.querySelector('.af-done');
    var tariff = box.dataset.tariff || 'Премиум', formId = uid(), startedAt = 0, busy = false;
    var pills = box.querySelectorAll('.tpill');
    function setTariff(t) {
      tariff = t;
      pills.forEach(function (p) { var on = p.dataset.t === t; p.classList.toggle('on', on); p.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }
    pills.forEach(function (p) { p.addEventListener('click', function () { setTariff(p.dataset.t); }); });
    f.querySelectorAll('input[name=experience]').forEach(function (r) {
      r.addEventListener('change', function () { f.querySelectorAll('.rd').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); });
    });
    var rng = f.elements.readiness, out = f.querySelector('.rdo');
    rng.addEventListener('input', function () { out.textContent = rng.value; });
    filterInput(f.elements.telegram, /[^A-Za-z0-9_@]/g, true);
    filterInput(f.elements.instagram, /[^A-Za-z0-9_.]/g);
    filterInput(f.elements.whatsapp, /[^\d\s()+\-]/g);
    f.addEventListener('focusin', function () { if (!startedAt) startedAt = Date.now(); });
    f.addEventListener('input', function () { if (!startedAt) startedAt = Date.now(); });
    f.addEventListener('input', function (e) { var fl = e.target.closest('.fl'); if (fl) fl.classList.remove('bad'); });
    var err = f.querySelector('.snd-err'), btn = f.querySelector('.sub');
    function showForm() { done.hidden = true; f.hidden = false; }
    box.querySelector('.again').addEventListener('click', function () {
      f.reset(); out.textContent = '5'; f.querySelectorAll('.rd').forEach(function (l) { l.classList.remove('on'); });
      formId = uid(); startedAt = 0; showForm();
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var el = f.elements, ok = true;
      var need = function (cond, node) { if (!cond) { node.closest('.fl').classList.add('bad'); ok = false; } };
      need(el.name_age_city.value.trim().length >= 2, el.name_age_city);
      need(el.deposit.value.trim(), el.deposit);
      need(!!f.querySelector('input[name=experience]:checked'), el.experience[0]);
      need(/[A-Za-z0-9_]{3,}/.test(el.telegram.value), el.telegram);
      need(/\d{6,}/.test(el.whatsapp.value.replace(/\D/g, '')), el.whatsapp);
      need(el.agree.checked, el.agree);
      if (!ok) { var bad = f.querySelector('.fl.bad'); if (bad) bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      var call = el.call.value.trim(), goal = el.goal.value.trim();
      var body = new URLSearchParams({
        tg_id: ref.tg_id || '', sig: ref.sig || '', video: ref.video || '', utm: ref.utm || '',
        form_id: formId,
        name_age_city: el.name_age_city.value.trim(),
        deposit: el.deposit.value.trim(),
        experience: f.querySelector('input[name=experience]:checked').value,
        telegram: el.telegram.value.trim(),
        whatsapp: el.whatsapp_cc.value + ' ' + el.whatsapp.value.trim(),
        instagram: el.instagram.value.trim(),
        call: /\d/.test(call) ? el.call_cc.value + ' ' + call : call,
        goal: ('Тариф: ' + tariff + (goal ? '. ' + goal : '')).slice(0, 1000),
        readiness: el.readiness.value,
        website: el.website.value,
        t_ms: String(startedAt ? Date.now() - startedAt : 0)
      });
      busy = true; btn.disabled = true; btn.textContent = 'Отправляем…'; err.hidden = true;
      send(body).then(function (res) {
        busy = false; btn.disabled = false; btn.textContent = 'Отправить заявку';
        if (res !== 'ok') {
          err.textContent = res === 'rate' ? 'Слишком много попыток. Подожди минуту и нажми ещё раз.'
            : res === 'timeout' ? 'Сервер долго отвечает. Возможно, заявка уже ушла — нажми ещё раз, дубля не будет.'
            : 'Не удалось отправить. Проверь интернет и нажми ещё раз.';
          err.hidden = false; return;
        }
        try { localStorage.removeItem('p2p_ref'); } catch (x) {}
        box.querySelector('.done-t').textContent = tariff;
        f.hidden = true; done.hidden = false;
        done.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });
    box._api = { setTariff: setTariff, showForm: showForm };
  }
  // «Принято» показываем только при ответе сервера {"ok":true}
  function send(body) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 45000);
    return fetch(API + '/form', { method: 'POST', body: body, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) {
        if (r.ok && j && j.ok === true) return 'ok';
        return j && j.error === 'rate' ? 'rate' : 'error';
      }); })
      .catch(function (e) { return e && e.name === 'AbortError' ? 'timeout' : 'error'; })
      .finally(function () { clearTimeout(timer); });
  }
  document.querySelectorAll('.lead-form').forEach(initForm);

  // ---------- Тарифы: веер с листанием свайпом ----------
  // Карточки лежат друг на друге (grid 1/1). p — дробный номер тарифа в центре.
  // Пока палец на экране — карточки идут за ним (transform прямо в touchmove).
  // Доводка в центр — CSS-переход (.settle): его считает видеочип на частоте экрана (до 120 Гц),
  // поэтому он не подтормаживает, даже если браузер занят. Классы карточек меняются только в покое.
  (function () {
    var sc = document.querySelector('#tarify .tscroll');
    if (!sc) return;
    var cards = [].slice.call(sc.querySelectorAll('.tcard'));
    var dots = [].slice.call(document.querySelectorAll('#tarify .tdots button'));
    var n = cards.length, still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DUR = 520, p = 1, cur = -1, dot = -1, G = {}, anim = null, endT = 0;
    function geo() {
      var w = cards[0].offsetWidth, wide = sc.clientWidth > 900;
      G = { X: wide ? w * 0.8 : w * 0.46, R: wide ? 5 : 7, Y: wide ? 26 : 34, S: 0.1, unit: wide ? w * 0.8 : w * 0.62 };
    }
    function render() {
      for (var i = 0; i < n; i++) {
        var o = i - p, a = Math.abs(o), sg = o < 0 ? -1 : 1, m = Math.min(a, 1.5), m1 = Math.min(a, 1), k = cards[i].style;
        k.transform = 'translate3d(' + (sg * G.X * m).toFixed(2) + 'px,' + (G.Y * m1).toFixed(2) + 'px,0) rotate(' + (sg * G.R * m).toFixed(3) + 'deg) scale(' + (1 - G.S * m1).toFixed(4) + ')';
        k.zIndex = String(20 - Math.round(a * 4));
        k.opacity = a > 1.5 ? String(Math.max(0, 1 - (a - 1.5) * 4)) : '1';
      }
      var c = Math.max(0, Math.min(n - 1, Math.round(p)));
      if (c !== dot) { dot = c; dots.forEach(function (b, i) { b.classList.toggle('on', i === c); b.setAttribute('aria-selected', i === c ? 'true' : 'false'); }); }
    }
    function mark() { // классы карточек — только когда всё стоит (смена класса пересчитывает стили всей карточки)
      cur = Math.round(p);
      cards.forEach(function (el, i) { el.classList.toggle('side', i !== cur); el.setAttribute('aria-hidden', i !== cur ? 'true' : 'false'); el.style.visibility = Math.abs(i - p) > 1.6 ? 'hidden' : ''; });
    }
    // кривая перехода cubic-bezier(.22,.9,.28,1) — чтобы знать, где карточки, если палец поймал их на ходу
    function bez(x) {
      var x1 = .22, y1 = .9, x2 = .28, y2 = 1, t = x;
      for (var i = 0; i < 8; i++) {
        var cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t - x;
        var dx = 3 * x1 * (1 - t) * (1 - t) + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
        if (Math.abs(cx) < 1e-4 || !dx) break; t -= cx / dx; t = Math.max(0, Math.min(1, t));
      }
      return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t;
    }
    function nowP() {
      if (!anim) return p;
      var k = Math.min(1, (performance.now() - anim.t) / DUR);
      return anim.from + (anim.to - anim.from) * bez(k);
    }
    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      cards.forEach(function (el) { el.style.visibility = ''; });
      var from = nowP();
      if (still || Math.abs(from - i) < 0.001) { sc.classList.remove('settle', 'moving'); p = i; anim = null; render(); mark(); return; }
      sc.classList.add('settle', 'moving');
      void sc.offsetWidth;
      anim = { from: from, to: i, t: performance.now() };
      p = i; render();
      clearTimeout(endT);
      endT = setTimeout(function () { anim = null; sc.classList.remove('settle', 'moving'); mark(); }, DUR + 40);
    }
    function grab() { // палец поймал карточки во время доводки — останавливаем их там, где они сейчас
      if (anim) { p = nowP(); anim = null; clearTimeout(endT); }
      sc.classList.remove('settle'); sc.classList.add('moving');
      cards.forEach(function (el) { el.style.visibility = ''; });
      render();
    }
    // общий обработчик жеста: start → move → end
    var d = null, dragged = false;
    function start(x, y) { d = { x: x, y: y, on: false, p0: p, hist: [] }; }
    function move(x, y, t) {  // вернёт true, если это горизонтальный свайп и прокрутку страницы надо запретить
      if (!d) return false;
      var dx = x - d.x, dy = y - d.y;
      if (!d.on) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return false;
        if (Math.abs(dy) > Math.abs(dx)) { d = null; return false; }   // вертикально — это прокрутка страницы
        d.on = true; d.x = x; dx = 0; grab(); d.p0 = p; sc.classList.add('drag');
      }
      var q = d.p0 - dx / G.unit;
      if (q < 0) q = q / (1 - q * 2.5);                                  // резинка на краях
      if (q > n - 1) q = (n - 1) + (q - n + 1) / (1 + (q - n + 1) * 2.5);
      p = q; render();
      d.hist.push([t, x]); if (d.hist.length > 5) d.hist.shift();
      return true;
    }
    function end() {
      if (!d) return;
      var was = d.on, h = d.hist, base = Math.round(d.p0); d = null;
      sc.classList.remove('drag');
      if (!was) return;
      var vel = h.length > 1 ? (h[h.length - 1][1] - h[0][1]) / Math.max(16, h[h.length - 1][0] - h[0][0]) : 0;
      var to = Math.round(p);
      if (p - base > 0.1 || vel < -0.2) to = base + 1;                   // чуть потянул или смахнул — доводим следующий
      else if (p - base < -0.1 || vel > 0.2) to = base - 1;
      dragged = true; setTimeout(function () { dragged = false; }, 350);
      go(to);
    }
    // телефон: touch-события, чтобы на горизонтальном свайпе запретить прокрутку страницы
    sc.addEventListener('touchstart', function (e) { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY); else d = null; }, { passive: true });
    sc.addEventListener('touchmove', function (e) {
      if (!d || e.touches.length !== 1) return;
      if (move(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp) && e.cancelable) e.preventDefault();
    }, { passive: false });
    sc.addEventListener('touchend', end);
    sc.addEventListener('touchcancel', end);
    // компьютер: мышь
    sc.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) { start(e.clientX, e.clientY); } });
    window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && d) move(e.clientX, e.clientY, e.timeStamp); });
    window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') end(); });
    sc.addEventListener('click', function (ev) { if (dragged) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    dots.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
    cards.forEach(function (k, i) {
      k.addEventListener('click', function (e) { if (i !== cur) { e.preventDefault(); e.stopPropagation(); go(i); } }, true);
    });
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth === lastW) return; lastW = window.innerWidth; geo(); render(); });
    geo(); render(); mark();
  })();

  // ---------- Программа: карточки одной высоты, короткие чуть крупнее шрифтом ----------
  (function () {
    var mods = [].slice.call(document.querySelectorAll('#programma .mod'));
    if (!mods.length) return;
    var MIN = 13.5, MAX = 16.5, t = 0;
    function natural(m) { m.classList.add('fit'); var h = m.offsetHeight; m.classList.remove('fit'); return h; }
    function size(m, px) { m.querySelector('.dots-l').style.fontSize = px ? px + 'px' : ''; }
    function fit() {
      mods.forEach(function (m) { size(m, 0); });
      var target = Math.max.apply(null, mods.map(function (m) { size(m, MIN); return natural(m); }));
      mods.forEach(function (m) {
        var lo = MIN, hi = MAX;
        for (var i = 0; i < 7; i++) { var mid = (lo + hi) / 2; size(m, mid); if (natural(m) <= target) lo = mid; else hi = mid; }
        size(m, Math.max(MIN, Math.floor(lo * 4) / 4));
      });
    }
    var lastW = window.innerWidth;
    function later() { if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(t); t = setTimeout(fit, 150); }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', later);
  })();

  // ---------- Появление блоков при прокрутке (только телефон) ----------
  var mq = window.matchMedia('(max-width: 640px) and (prefers-reduced-motion: no-preference)');
  var anims = null, live = [], raf = 0;
  var SEL = '.mlogo,.hc-pre,.ttl-a,.ttl-r,.hc-text,.hc-facts,.hc-cta,.hp-ig,.h2,.lead,.ctarow>*,.who-p>img,.who-t>*,.get-v>.big,.get>.h3,.get>.p,.bens>.ben,.playbtn,.ohead>*,.case>*,.step>*,.stc,.oq,.orow .h3,.orow .p,.mod>*,.tvis>.coin,.tbody>*,.tfoot>*,.guar>*,.q-left>.dcard>*,.a-photo>img,.a-grid .ghost,.faq summary,.ftr .wrap>*';
  var DELAY = { mlogo: 300, 'hc-cta': 350, 'hp-ig': 150 };
  function check() {
    raf = 0; if (!anims) return;
    var edge = window.innerHeight - 24;
    anims.forEach(function (a, el) {
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      if (r.top - 100 < edge) { a.play(); anims.delete(el); live.push(a); }
    });
  }
  function onScroll() { if (!raf) raf = requestAnimationFrame(check); }
  function start() {
    if (!Element.prototype.animate) return;
    anims = new Map(); live = [];
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll);
    root.querySelectorAll(SEL).forEach(function (el) {
      if (el.closest('#MODAL,#MENU')) return;
      // Внутри горизонтальной ленты сдвиг по вертикали растягивает ленту, и карточки начинают «гулять» под пальцем — анимируем ленту целиком.
      var tr = el.closest('.track,.tscroll'); if (tr) { if (anims.has(tr)) return; el = tr; }
      var d = Object.keys(DELAY).find(function (k) { return el.classList.contains(k); });
      var a = el.animate([{ opacity: 0, translate: '0 100px' }, { opacity: 1, translate: '0 0' }], { duration: 1150, delay: d ? DELAY[d] : 0, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      a.pause(); anims.set(el, a);
    });
    onScroll();
  }
  function stop() {
    window.removeEventListener('scroll', onScroll, { capture: true }); window.removeEventListener('resize', onScroll);
    if (anims) { anims.forEach(function (a) { a.cancel(); }); live.forEach(function (a) { a.cancel(); }); }
    anims = null;
  }
  if (mq.matches) start();
  mq.addEventListener && mq.addEventListener('change', function () { stop(); if (mq.matches) start(); });
})();
