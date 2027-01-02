/* global MutationObserver, ResizeObserver, cancelAnimationFrame, clearInterval, clearTimeout, devicePixelRatio, document, requestAnimationFrame, setInterval, setTimeout, window */
// The viewport and the laid-out canvas can settle on different frames on mobile.
export function followDisplay(view, resize) {
  let frame,
    settle,
    watch,
    previous = '';
  function sync() {
    const c = view(),
      width = c.clientWidth,
      height = c.clientHeight;
    const stamp = [width, height, devicePixelRatio].join('/');
    if (!width || !height || previous === stamp) return;
    previous = stamp;
    resize();
  }
  function queue() {
    sync();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(sync);
    clearTimeout(settle);
    settle = setTimeout(sync, 330);
  }
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(sync);
    observer.observe(view());
    observer.observe(document.getElementById('app'));
  }
  window.visualViewport?.addEventListener('resize', queue);
  for (const type of ['resize', 'orientationchange', 'pageshow'])
    window.addEventListener(type, queue);
  // Some suspended mobile webviews delay both resize and animation callbacks.
  // While a menu is open, guard against a stale backing store even in that case.
  const panel = document.getElementById('panel');
  new MutationObserver(() => {
    clearInterval(watch);
    if (!panel.hidden)
      watch = setInterval(() => {
        if (!document.hidden) sync();
      }, 150);
    queue();
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  queue();
}
