(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Theme */
  const themeBtn = $('.theme');
  const themeColor = $('meta[name="theme-color"]');
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    themeColor.content = dark ? '#121212' : '#f7f6f2';
  };
  let themeTimer;
  themeBtn.addEventListener('click', () => {
    root.classList.add('theming');
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* storage blocked */ }
    syncTheme();
    clearTimeout(themeTimer);
    themeTimer = setTimeout(() => root.classList.remove('theming'), 500);
  });
  syncTheme();

  /* Mobile menu */
  const burger = $('.burger');
  const menu = $('#menu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
  });

  /* Active section, progress bar, parallax */
  const links = $$('a', menu);
  const sections = links.map(a => $(a.getAttribute('href')));
  const indicator = $('.indicator');
  const progress = $('.progress');
  const layers = $$('[data-parallax]');
  let active = null;
  const moveIndicator = () => {
    if (!active) { indicator.style.opacity = 0; return; }
    indicator.style.opacity = 1;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.parentElement.offsetLeft}px)`;
  };
  const onScroll = () => {
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    let index = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) index = i; });
    if (max - y < 4) index = sections.length - 1;
    const next = links[index] || null;
    if (next !== active) {
      active?.removeAttribute('aria-current');
      active = next;
      active?.setAttribute('aria-current', 'true');
      moveIndicator();
    }
    if (!reduced.matches && y < innerHeight * 1.5) {
      layers.forEach(l => l.style.setProperty('--py', `${y * l.dataset.parallax}px`));
    }
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; onScroll(); });
  }, { passive: true });
  addEventListener('resize', () => { setMenu(false); moveIndicator(); onScroll(); });
  onScroll();

  /* Reveal on scroll */
  const items = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('in'));

  /* Copy email */
  const copy = $('.copy');
  const status = $('.status');
  let copyTimer;
  const legacyCopy = text => {
    const field = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  };
  copy.addEventListener('click', async () => {
    const text = copy.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) { ok = legacyCopy(text); copy.focus(); }
    status.textContent = ok ? 'Email address copied.' : 'Copy failed. Select the address to copy it.';
    copy.textContent = ok ? 'Copied ✓' : 'Copy email';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = 'Copy email'; status.textContent = ''; }, 2500);
  });

  /* Before/after slider */
  $$('.compare input').forEach(input => input.addEventListener('input', () => {
    input.parentElement.style.setProperty('--pos', `${input.value}%`);
  }));

  /* Screenshot viewer */
  const box = $('.lightbox');
  const boxImg = $('img', box);
  $$('[data-zoom]').forEach(btn => btn.addEventListener('click', () => {
    boxImg.src = btn.dataset.zoom;
    boxImg.alt = $('img', btn).alt;
    box.showModal();
    $('.lightbox-scroll', box).scrollTop = 0;
    root.classList.remove('has-cursor'); /* the dialog sits above the custom cursor */
  }));
  $('.close', box).addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });

  /* Pointer effects */
  if (!fine) return;
  const dot = $('.cursor');
  const ring = $('.cursor-ring');
  let x = 0, y = 0, rx = 0, ry = 0, frame = 0;
  const follow = () => {
    rx += (x - rx) * 0.18;
    ry += (y - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    frame = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(follow) : 0;
  };
  addEventListener('pointermove', e => {
    if (reduced.matches || box.open || e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!root.classList.contains('has-cursor')) { rx = x; ry = y; root.classList.add('has-cursor'); }
    dot.style.transform = `translate(${x}px, ${y}px)`;
    root.classList.toggle('on-link', !!e.target.closest('a, button, input'));
    if (!frame) frame = requestAnimationFrame(follow);
  }, { passive: true });
  root.addEventListener('mouseleave', () => root.classList.remove('has-cursor'));

  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', e => {
      if (reduced.matches) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(e.clientX - r.left - r.width / 2) * 0.16}px`);
      el.style.setProperty('--my', `${(e.clientY - r.top - r.height / 2) * 0.24}px`);
    });
    el.addEventListener('pointerleave', () => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); });
  });

  $$('.project-media').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--tx', `${((e.clientX - r.left) / r.width - 0.5) * -14}px`);
      el.style.setProperty('--ty', `${((e.clientY - r.top) / r.height - 0.5) * -10}px`);
    });
    el.addEventListener('pointerleave', () => { el.style.removeProperty('--tx'); el.style.removeProperty('--ty'); });
  });
})();
