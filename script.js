/* Dana: интерактив страницы
   1. Аккордеоны услуг и вопросов (открыт один пункт)
   2. Мобильное меню
   3. Стрелки ленты отзывов
   4. Бегущая лента образов
   5. Перетаскивание лент мышью на десктопе */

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

  // ---------- 5. Перетаскивание лент мышью ----------
  document.querySelectorAll('.scroller').forEach((el) => {
    let startX = 0;
    let startScroll = 0;
    let moved = false;
    let active = false;

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || el.scrollWidth <= el.clientWidth) return;
      active = true;
      moved = false;
      startX = e.clientX;
      startScroll = el.scrollLeft;
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        el.classList.add('is-dragging');
        el.setPointerCapture(e.pointerId);
      }
      if (moved) el.scrollLeft = startScroll - dx;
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
