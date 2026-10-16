/** Give existing HTML a paint opportunity before downloading/executing React. */
export function startAfterInitialPaint(hasPrerenderedContent: boolean, start: () => void) {
  if (!hasPrerenderedContent || document.visibilityState !== 'visible' || typeof requestAnimationFrame !== 'function') {
    start();
    return;
  }

  let started = false;
  let frame = 0;
  const begin = () => {
    if (started) return;
    started = true;
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    start();
  };
  const onVisibilityChange = () => {
    // Background tabs may pause animation frames. They must not wait forever.
    if (document.visibilityState !== 'visible') begin();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(begin);
  });
}
