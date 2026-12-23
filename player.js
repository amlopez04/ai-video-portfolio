const dialog = document.querySelector('dialog');
const video = dialog.querySelector('video');

document.querySelectorAll('.film').forEach(link => {
  link.addEventListener('click', event => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.querySelector('#current').textContent = link.querySelector('h3').textContent;
    video.src = link.href;
    dialog.showModal();
    video.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
  });
});

dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
});
