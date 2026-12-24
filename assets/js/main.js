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

  /* Playful hero: the character tilts and drifts with the pointer while the
     orb, ring, dots and labels move at their own depths (ported from the original). */
  const visual = $('.hero-visual');
  const [figure, orb, ringEl, copyCol] = ['.figure', '.orb', '.ring', '.hero-copy'].map(q => $(q));
  const depth = [['.f1', 25, 20], ['.f2', 38, -28], ['.f3', -30, -22], ['.d1', 50, 40], ['.d2', -42, -35], ['.d3', 32, -45]]
    .map(([q, dx, dy]) => [$(q), dx, dy]);
  const moving = [figure, orb, ringEl, copyCol, ...depth.map(d => d[0])];
  let tx = 0, ty = 0, cx = 0, cy = 0, vx = 0, vy = 0, px = null, py = null;
  let rotX = 0, rotY = 0, rotZ = 0, zoom = 1, time = 0, last = 0, loop = 0, heroSeen = true;
  const move = (el, mx, my, extra = '') => { el.style.transform = `translate3d(${mx}px, ${my}px, 0) ${extra}`; };
  const animate = now => {
    const step = Math.min((now - (last || now)) / 16.7, 3); /* same speed on any refresh rate */
    last = now;
    const ease = k => 1 - (1 - k) ** step;
    time += 0.016 * step;
    cx += (tx - cx) * ease(0.075);
    cy += (ty - cy) * ease(0.075);
    vx *= 0.9 ** step;
    vy *= 0.9 ** step;
    rotX += (-cy * 7 - vy * 0.025 - rotX) * ease(0.08);
    rotY += (cx * 8 + vx * 0.035 - rotY) * ease(0.08);
    rotZ += (cx * 2.5 - rotZ) * ease(0.08);
    zoom += (1 + Math.max(0, 0.035 - Math.hypot(cx, cy) * 0.02) - zoom) * ease(0.08);
    const size = Math.min(1, visual.offsetWidth / 620); /* gentler on small screens */
    move(figure, (cx * 72 + Math.sin(time * 0.8) * 5) * size, (cy * 50 + Math.sin(time * 0.65) * 7) * size,
      `rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${zoom})`);
    move(orb, (cx * -35 + Math.sin(time * 0.55) * 5) * size, (cy * -28 + Math.cos(time * 0.5) * 6) * size);
    move(ringEl, cx * 48 * size, cy * 40 * size, `rotate(${time * 2 + cx * 10}deg) scale(${1 + Math.abs(cx + cy) * 0.025})`);
    depth.forEach(([el, dx, dy]) => move(el, cx * dx * size, cy * dy * size));
    move(copyCol, cx * -8 * size, cy * -5 * size);
    loop = requestAnimationFrame(animate);
  };
  const runHero = () => {
    const run = heroSeen && !reduced.matches;
    if (run && !loop) { last = 0; loop = requestAnimationFrame(animate); }
    if (!run && loop) { cancelAnimationFrame(loop); loop = 0; }
    if (reduced.matches) moving.forEach(el => { el.style.transform = ''; });
  };
  const rest = () => { tx = ty = 0; px = py = null; visual.classList.remove('active'); };
  const clamp = n => Math.max(-0.75, Math.min(0.75, n));
  const aim = e => {
    if (reduced.matches || !heroSeen) return;
    const r = visual.getBoundingClientRect();
    tx = clamp((e.clientX - r.left) / r.width - 0.5);
    ty = clamp((e.clientY - r.top) / r.height - 0.5);
    if (px !== null) { vx = e.clientX - px; vy = e.clientY - py; }
    px = e.clientX;
    py = e.clientY;
    visual.classList.add('active');
  };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e); }, { passive: true });
  visual.addEventListener('pointerdown', aim, { passive: true });
  visual.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') aim(e); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(type => visual.addEventListener(type, e => { if (e.pointerType !== 'mouse') rest(); }));
  root.addEventListener('mouseleave', rest);
  reduced.addEventListener('change', runHero);
  new IntersectionObserver(([entry]) => { heroSeen = entry.isIntersecting; runHero(); }).observe($('.hero'));
  runHero();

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
