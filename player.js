const $ = s => document.querySelector(s);
const room = $('#room'), wall = $('#wall'), dialog = $('dialog'), film = $('dialog video');
const clips = [...wall.children];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let featured = clips[1].firstElementChild, current = 0, inRoom = true;
let aimX = 0, aimY = 0, x = 0, y = 0, radius = 0;

// Bend the videos around the inside of a cylinder, with the viewer standing near its centre.
function build() {
  const W = room.clientWidth, H = room.clientHeight, phone = W <= 800 || W <= H;
  const rows = phone ? [4, 4, 4, 3] : [8, 7];
  const gap = phone ? 6 : 12, band = phone ? 0 : Math.min(W * .085, 150);
  const head = Math.max(74, W * .086 + 48);
  const space = phone ? H - head - 104 : H - 96 - band;
  const h = Math.min((space - gap * (rows.length - 1)) / rows.length, phone ? W / 4 * 1.7 : W / 8 * 1.5);
  const w = h * 9 / 16;
  radius = phone ? W * 1.5 : W * .74;
  room.style.setProperty('--depth', (phone ? W * 2.4 : W * .8) + 'px');
  wall.style.setProperty('--w', w + 'px');
  wall.style.setProperty('--h', h + 'px');
  const block = rows.length * h + (rows.length - 1) * gap + band;
  const shift = phone ? (head - 104) / 2 : -18;
  let i = 0;
  rows.forEach((count, r) => {
    const top = -block / 2 + h / 2 + r * (h + gap) + (!phone && r ? band : 0) + shift;
    for (let c = 0; c < count; c++) {
      const angle = (c - (count - 1) / 2) * (w + gap) / radius * 180 / Math.PI;
      clips[i++].style.setProperty('--at', `translateY(${top}px) translateZ(${radius}px) rotateY(${-angle}deg) translateZ(${-radius}px)`);
    }
  });
}
build();
addEventListener('resize', build);

room.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  aimX = e.clientX / innerWidth - .5;
  aimY = e.clientY / innerHeight - .5;
});
clips.forEach(clip => {
  const light = () => { featured = clip.firstElementChild; };
  clip.addEventListener('pointerenter', light);
  clip.addEventListener('focus', light);
});

const glow = $('#glow').getContext('2d'), halo = $('dialog canvas').getContext('2d');
const paint = (ctx, source, ease) => {
  if (source.readyState < 2) return;
  ctx.globalAlpha = ease;
  ctx.drawImage(source, 0, 0, ctx.canvas.width, ctx.canvas.height);
};
let frame = 0;
function tick(t) {
  if (inRoom && !dialog.open) {
    const drift = calm ? 0 : Math.sin(t / 5200) * .12;
    x += ((calm ? 0 : aimX) + drift - x) * .06;
    y += ((calm ? 0 : aimY) - y) * .06;
    wall.style.transform = `translateZ(${radius}px) rotateY(${x * 13}deg) rotateX(${-y * 5}deg) translateZ(${-radius}px)`;
    if (frame++ % 4 === 0) paint(glow, featured, .08);
  } else if (dialog.open && frame++ % 4 === 0) paint(halo, film, .15);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// One video holds all fifteen loops in a 5 by 3 grid, so the browser decodes a single file.
const reel = $('#reel'), tiles = clips.map(c => c.firstElementChild.getContext('2d'));
function draw() {
  if (reel.readyState < 2) return;
  tiles.forEach((tile, i) => tile.drawImage(reel, i % 5 * 320, Math.floor(i / 5) * 568, 320, 568, 0, 0, 320, 568));
}
const eachFrame = reel.requestVideoFrameCallback
  ? run => reel.requestVideoFrameCallback(run)
  : run => setTimeout(() => requestAnimationFrame(run), 30);
eachFrame(function next() { if (!reel.paused) draw(); eachFrame(next); });
reel.addEventListener('loadeddata', draw);

// The wall rests while it is off screen or a film is open.
function rest() {
  if (inRoom && !dialog.open && !calm) reel.play().catch(() => {});
  else reel.pause();
}
new IntersectionObserver(([room]) => { inRoom = room.isIntersecting; rest(); }).observe(room);

// Player
function load(i) {
  current = (i + clips.length) % clips.length;
  const clip = clips[current];
  $('#title').textContent = clip.dataset.title;
  $('#kind').textContent = clip.dataset.kind;
  film.poster = clip.getAttribute('href').replace('assets/', 'assets/loops/').replace('.mp4', '.jpg');
  film.src = clip.href;
  film.play().catch(() => {}); // Controls stay available if the browser blocks playback.
}
function morph(clip, change) {
  if (!document.startViewTransition || calm) return change();
  clip.style.viewTransitionName = dialog.open ? '' : 'film';
  const move = document.startViewTransition(() => {
    change();
    clip.style.viewTransitionName = dialog.open ? '' : 'film';
  });
  move.finished.finally(() => { clip.style.viewTransitionName = ''; });
}
clips.forEach((clip, i) => clip.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  load(i);
  morph(clip, () => { dialog.showModal(); rest(); });
}));
const shut = () => morph(clips[current], () => dialog.close());
$('#prev').onclick = () => load(current - 1);
$('#next').onclick = () => load(current + 1);
$('#close').onclick = shut;
dialog.addEventListener('click', e => { if (e.target === dialog || e.target.tagName === 'CANVAS') shut(); });
dialog.addEventListener('keydown', e => {
  if (e.target === film) return;
  if (e.key === 'ArrowLeft') load(current - 1);
  if (e.key === 'ArrowRight') load(current + 1);
});
dialog.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); rest(); });
