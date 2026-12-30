const film = document.querySelector('#film');
const now = document.querySelector('#now');
const clips = [...document.querySelectorAll('#wall > a')];

// Only one video ever exists on the page. Everything else is a still.
function show(clip) {
  clips.forEach(c => c.removeAttribute('aria-current'));
  clip.setAttribute('aria-current', 'true');
  document.body.style.backgroundColor = clip.style.getPropertyValue('--c');
  now.children[0].textContent = clip.dataset.title;
  now.children[1].textContent = clip.dataset.kind;
  film.poster = clip.querySelector('img').getAttribute('src');
  film.src = clip.href;
  film.scrollIntoView({block: 'nearest'});
  film.muted = false;
  film.play().catch(() => {}); // Controls stay available if the browser blocks playback.
}
clips.forEach(clip => clip.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  show(clip);
}));

if (matchMedia('(prefers-reduced-motion: reduce)').matches) { film.autoplay = false; film.pause(); }
new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && film.getBoundingClientRect().bottom <= 0) film.pause(); }).observe(film);
