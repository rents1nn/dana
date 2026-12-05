/* Dana: интерактив страницы
   1. Аккордеоны услуг и вопросов (открыт один пункт)
   2. Мобильное меню
   3. Стрелки ленты отзывов
   4. Бегущая лента образов
   5. Бесконечная лента портфолио (движется сама, можно листать вручную)
   6. Перетаскивание лент мышью на десктопе */

(() => {
  // ---------- 1. Аккордеоны ----------
  document.querySelectorAll('[data-accordion]').forEach((list) => {
    const items = [...list.children];
    items.forEach((item) => {
      const head = item.querySelector('button');
      head.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach((other) => {
          other.classList.remove('is-open');
          other.querySelector('button').setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          item.classList.add('is-open');
          head.setAttribute('aria-expanded', 'true');
        }
      });
    });
  });

  // ---------- 2. Мобильное меню ----------
  const menu = document.getElementById('mobile-menu');
  const openBtn = document.querySelector('.header__menu');
  const closeBtn = menu.querySelector('.mmenu__close');

  const setMenu = (open) => {
    menu.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    (open ? closeBtn : openBtn).focus();
  };
  openBtn.addEventListener('click', () => setMenu(true));
  closeBtn.addEventListener('click', () => setMenu(false));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) setMenu(false);
  });

  // ---------- 3. Стрелки отзывов ----------
  const reviews = document.querySelector('[data-reviews]');
  const arrows = document.querySelectorAll('[data-scroll]');
  if (reviews) {
    const step = () => {
      const card = reviews.querySelector('.review');
      const gap = parseFloat(getComputedStyle(reviews).columnGap) || 0;
      return card ? card.offsetWidth + gap : 300;
    };
    const update = () => {
      const max = reviews.scrollWidth - reviews.clientWidth - 2;
      arrows.forEach((btn) => {
        const dir = Number(btn.dataset.scroll);
        btn.disabled = dir < 0 ? reviews.scrollLeft <= 2 : reviews.scrollLeft >= max;
      });
    };
    arrows.forEach((btn) =>
      btn.addEventListener('click', () =>
        reviews.scrollBy({ left: Number(btn.dataset.scroll) * step(), behavior: 'smooth' })
      )
    );
    reviews.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // ---------- 4. Бегущая лента образов ----------
  // Копируем образы второй раз: лента сдвигается ровно на половину и начинается заново без скачка.
  document.querySelectorAll('[data-marquee]').forEach((track) => {
    [...track.children].forEach((item) => {
      const copy = item.cloneNode(true);
      copy.alt = '';
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    });
  });

  // ---------- 5. Бесконечная лента портфолио ----------
  // Три одинаковых набора фото подряд. Пользователь всегда в среднем: дойдя до соседнего,
  // незаметно переносим прокрутку на ширину набора назад или вперёд.
  document.querySelectorAll('[data-loop]').forEach((el) => {
    const originals = [...el.children];
    const copy = (item) => {
      const c = item.cloneNode(true);
      c.alt = '';
      c.setAttribute('aria-hidden', 'true');
      return c;
    };
    // все фото лежат в одной дорожке: сама она движется анимацией, а лента вокруг листается вручную
    const track = document.createElement('div');
    track.className = 'loop-track';
    track.append(...originals.map(copy), ...originals, ...originals.map(copy));
    el.append(track);

    const setWidth = () => originals[0].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
    let width = setWidth();
    let progress = 0; // положение внутри набора, 0..1
    el.scrollLeft = width;
    // браузер может сам сдвинуть ленту после вставки копий, поэтому ставим позицию ещё раз
    requestAnimationFrame(() => (el.scrollLeft = width));

    const recentre = () => {
      // запас в 1px: позиция прокрутки бывает дробной
      if (el.scrollLeft < width - 1) el.scrollLeft += width;
      else if (el.scrollLeft >= width * 2 - 1) el.scrollLeft -= width;
    };
    let idle;
    el.addEventListener('scroll', () => {
      progress = (el.scrollLeft % width) / width;
      // у самого края переносим сразу, иначе после остановки, чтобы не сбить инерцию пальца
      if (el.scrollLeft < width * 0.25 || el.scrollLeft > width * 2.5 - el.clientWidth) recentre();
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (!el.classList.contains('is-dragging')) recentre();
      }, 150);
    }, { passive: true });

    // медленное самостоятельное движение. Двигаем дорожку анимацией transform:
    // в отличие от прокрутки по кадрам, она умеет сдвигаться на доли пикселя и не дёргается
    const SPEED = 30; // пикселей в секунду
    const DELAY = 700; // пауза после того, как пользователь отпустил ленту
    const RAMP = 900; // плавный разгон
    const RAMP_PATH = (SPEED * RAMP) / 2000; // путь за время разгона
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hold = { hover: false, press: false, touch: false, focus: false };
    let motion = null;
    let timer;

    const shift = (x) => ({ transform: `translate3d(${-x}px, 0, 0)` });

    const start = () => {
      if (motion || calm.matches || Object.values(hold).some(Boolean)) return;
      const from = (((el.scrollLeft - width) % width) + width) % width;
      // пока дорожка движется, прокрутка стоит в начале среднего набора
      el.scrollLeft = width;
      const lead = width - el.scrollLeft; // поправка на округление прокрутки
      const ramp = track.animate([shift(from + lead), shift(from + lead + RAMP_PATH)], {
        duration: RAMP,
        easing: 'cubic-bezier(0.333, 0, 0.667, 0.333)',
      });
      const run = track.animate([shift(lead), shift(lead + width)], {
        duration: (width / SPEED) * 1000,
        delay: RAMP,
        iterations: Infinity,
        iterationStart: ((from + RAMP_PATH) % width) / width,
      });
      motion = { ramp, run, from };
    };

    // останавливаем анимацию и переносим пройденный путь в обычную прокрутку
    const stop = () => {
      if (!motion) return;
      const { ramp, run, from } = motion;
      const time = Number(run.currentTime) || 0;
      const path = time < RAMP
        ? RAMP_PATH * (time / RAMP) ** 2
        : RAMP_PATH + (SPEED * (time - RAMP)) / 1000;
      motion = null;
      ramp.cancel();
      run.cancel();
      progress = ((from + path) % width) / width;
      el.scrollLeft = width * (1 + progress);
    };

    const wait = () => {
      stop();
      clearTimeout(timer);
      timer = setTimeout(start, DELAY);
    };
    const set = (key, value) => {
      if (hold[key] === value) return;
      hold[key] = value;
      wait();
    };
    el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && set('hover', true));
    el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && set('hover', false));
    el.addEventListener('pointerdown', (e) => e.pointerType === 'mouse' && set('press', true));
    window.addEventListener('pointerup', () => set('press', false));
    window.addEventListener('pointercancel', () => set('press', false));
    el.addEventListener('touchstart', () => set('touch', true), { passive: true });
    const touchEnd = (e) => set('touch', e.targetTouches.length > 0);
    el.addEventListener('touchend', touchEnd, { passive: true });
    el.addEventListener('touchcancel', touchEnd, { passive: true });
    el.addEventListener('focus', () => el.matches(':focus-visible') && set('focus', true));
    el.addEventListener('blur', () => set('focus', false));
    el.addEventListener('wheel', wait, { passive: true });
    // прокрутка, пока лента стоит, это прокрутка пользователя (в том числе по инерции)
    el.addEventListener('scroll', () => !motion && wait(), { passive: true });
    wait();

    window.addEventListener('resize', () => {
      stop();
      width = setWidth();
      el.scrollLeft = width * (1 + progress);
      wait();
    });

    // перед появлением на экране догружаем все фото, чтобы при прокрутке не было пустых мест
    new IntersectionObserver((entries, observer) => {
      if (!entries[0].isIntersecting) return;
      el.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
      observer.disconnect();
    }, { rootMargin: '800px' }).observe(el);
  });

  // ---------- 6. Перетаскивание лент мышью ----------
  document.querySelectorAll('.scroller').forEach((el) => {
    let startX = 0;
    let lastX = 0;
    let moved = false;
    let active = false;

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || el.scrollWidth <= el.clientWidth) return;
      active = true;
      moved = false;
      startX = e.clientX;
      lastX = e.clientX;
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        el.classList.add('is-dragging');
        el.setPointerCapture(e.pointerId);
      }
      if (moved) {
        el.scrollLeft -= e.clientX - lastX;
        lastX = e.clientX;
      }
    });
    const stop = () => {
      active = false;
      el.classList.remove('is-dragging');
    };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('dragstart', (e) => e.preventDefault());
  });
})();
