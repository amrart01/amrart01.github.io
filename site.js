// Each project has its own page, opened by its #name. Everything else is the home page.
const root = document.documentElement;
root.classList.add('js');
const home = document.getElementById('home');
const bar = document.getElementById('bar');
const siteTitle = document.title;
const cases = new Map([...document.querySelectorAll('.case')].map((el) => [el.id, el]));
let homeScroll = 0;
let current = null;

function route(first) {
  const name = location.hash.slice(1);
  const next = cases.get(name) || null;
  const jump = document.getElementById(name);
  if (!next && name === 'contact') {
    jump.scrollIntoView();
    bar.classList.remove('away');
    last = window.scrollY;
    return;
  }
  const from = current;
  if (from) from.classList.remove('open');
  current = next;
  home.hidden = Boolean(next);
  document.title = next ? `${next.dataset.title}, Amr Hamed` : siteTitle;
  bar.classList.remove('away');
  if (next) {
    next.classList.add('open');
    window.scrollTo(0, 0);
    if (!first) next.querySelector('h2').focus({ preventScroll: true });
  } else if (from && (name === 'work' || name === '')) {
    // Coming back from a project: return to the place it was opened from.
    window.scrollTo(0, homeScroll || (jump ? jump.offsetTop : 0));
  } else if (jump) {
    if (name === 'top') window.scrollTo(0, 0);
    else jump.scrollIntoView();
  } else if (!first) {
    window.scrollTo(0, 0);
  }
  last = window.scrollY;
}
let last = window.scrollY;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
home.addEventListener('click', (event) => {
  if (event.target.closest('.card')) homeScroll = window.scrollY;
});
window.addEventListener('hashchange', () => route(false));
route(true);

// Mark the section being read in the top bar.
const links = [...bar.querySelectorAll('nav a')];
// A button shape that slides inside `host` to the item under the pointer, else to the item `resting` returns.
function slidingPill(host, items, resting) {
  const pill = host.querySelector('.pill');
  let pointed = null;
  function move() {
    const on = pointed || resting();
    items.forEach((item) => item.classList.toggle('on', item === on));
    pill.classList.toggle('hot', Boolean(pointed));
    pill.style.setProperty('--x', `${on.offsetLeft}px`);
    pill.style.setProperty('--w', `${on.offsetWidth}px`);
  }
  function point(item) {
    pointed = item;
    move();
  }
  items.forEach((item) => {
    item.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') point(item); });
    item.addEventListener('focus', () => { if (item.matches(':focus-visible')) point(item); });
    item.addEventListener('blur', () => point(null));
  });
  host.addEventListener('pointerleave', () => point(null));
  const sizes = new ResizeObserver(move);
  [host, ...items].forEach((el) => sizes.observe(el));
  requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.add('ready')));
  return move;
}
// In the top bar it rests on the current section, or on Contact at the top of the page.
const movePill = slidingPill(bar.querySelector('nav'), links, () => links.find((link) => link.hasAttribute('aria-current')) || links[links.length - 1]);

// A link that was just chosen stays marked until the reader scrolls, even where two sections fit on screen.
let picked = '';
links.forEach((link) => link.addEventListener('click', () => {
  picked = link.getAttribute('href');
  markSection();
}));
['wheel', 'touchmove', 'keydown'].forEach((type) => window.addEventListener(type, () => { picked = ''; }, { passive: true }));
home.addEventListener('click', () => { picked = ''; });
bar.querySelector('.brand').addEventListener('click', () => { picked = ''; });

function markSection() {
  const line = window.innerHeight * 0.3;
  const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 80;
  let here = current ? '#work' : '';
  links.forEach((link) => {
    const hash = link.getAttribute('href');
    const box = document.querySelector(hash).getBoundingClientRect();
    if (box.height && box.top <= line) here = hash;
  });
  if (atEnd) here = '#contact';
  if (picked) here = picked;
  links.forEach((link) => {
    if (link.getAttribute('href') === here) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  movePill();
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
window.addEventListener('hashchange', markSection);
markSection();

// Top bar steps out of the way while reading down and returns on the way up.
window.addEventListener('scroll', () => {
  const y = Math.max(0, window.scrollY);
  if (Math.abs(y - last) < 6) return;
  bar.classList.toggle('away', y > last && y > 120);
  last = y;
}, { passive: true });

// Show the focus ring on the filter only to someone moving with the Tab key.
window.addEventListener('keydown', (event) => { if (event.key === 'Tab') root.classList.add('keys'); });
window.addEventListener('pointerdown', () => root.classList.remove('keys'));

// Slow, even scroll: eases in, keeps one calm speed, eases out.
// Any scroll, touch, click or key from the reader takes over at once.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
let glide = 0;
function stopGlide() {
  cancelAnimationFrame(glide);
}
function glideTo(target) {
  stopGlide();
  const from = window.scrollY;
  const distance = Math.max(0, Math.min(target, root.scrollHeight - window.innerHeight)) - from;
  const ramp = 1.8;
  const speed = Math.min(window.innerHeight * 0.24, Math.abs(distance) / ramp);
  if (!speed) return;
  const time = Math.abs(distance) / speed + ramp;
  const eased = (t) => speed * (t / 2 - (ramp / (2 * Math.PI)) * Math.sin((Math.PI * t) / ramp));
  const travelled = (t) => {
    if (t < ramp) return eased(t);
    if (t > time - ramp) return Math.abs(distance) - eased(time - t);
    return speed * (t - ramp / 2);
  };
  let t = 0;
  let before = 0;
  function step(now) {
    // A slow frame pauses the motion instead of making it jump.
    t = Math.min(time, t + (before ? Math.min(0.05, (now - before) / 1000) : 0));
    before = now;
    window.scrollTo(0, from + Math.sign(distance) * travelled(t));
    if (t < time) glide = requestAnimationFrame(step);
  }
  glide = requestAnimationFrame(step);
}
['wheel', 'touchstart', 'pointerdown', 'keydown', 'hashchange'].forEach((type) => window.addEventListener(type, stopGlide, { passive: true }));

// Work filter: shows one kind of project, then glides past all of it, down to the last project.
const filters = [...document.querySelectorAll('.filter button')];
const moveFilter = slidingPill(document.querySelector('.filter'), filters, () => filters.find((b) => b.getAttribute('aria-pressed') === 'true'));
filters.forEach((button) => button.addEventListener('click', () => {
  filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  document.querySelectorAll('.group').forEach((group) => {
    group.hidden = button.dataset.show !== 'all' && group.id !== button.dataset.show;
  });
  moveFilter();
  const shown = [...document.querySelectorAll('.group:not([hidden])')];
  if (calm.matches) {
    window.scrollTo(0, window.scrollY + shown[0].querySelector('h3').getBoundingClientRect().top - 32);
    return;
  }
  // Load the pictures ahead so they are ready when the page reaches them.
  shown.forEach((group) => group.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }));
  glideTo(window.scrollY + shown[shown.length - 1].getBoundingClientRect().bottom - window.innerHeight + 40);
}));

// Post viewer: opens a post large and steps through the posts of the same set.
const viewer = document.getElementById('viewer');
const image = document.getElementById('viewer-img');
const count = document.getElementById('viewer-count');
let set = [];
let at = 0;
function show(i) {
  at = (i + set.length) % set.length;
  image.src = set[at].getAttribute('href');
  image.alt = set[at].querySelector('img').alt;
  count.textContent = `${at + 1} / ${set.length}`;
}
document.querySelectorAll('.posts').forEach((list) => {
  const posts = [...list.querySelectorAll('.post')];
  posts.forEach((post, i) => post.addEventListener('click', (event) => {
    event.preventDefault();
    set = posts;
    show(i);
    viewer.showModal();
  }));
});
document.getElementById('prev').addEventListener('click', () => show(at - 1));
document.getElementById('next').addEventListener('click', () => show(at + 1));
document.getElementById('close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') show(at - 1);
  if (event.key === 'ArrowRight') show(at + 1);
});
