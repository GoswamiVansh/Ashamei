export interface CardStackGeometry {
  offsets: number[];
  heights: number[];
  pinTop: number;
  peek: number;
  viewportHeight: number;
}

/** A tall card pins only after its bottom (including its CTA) has scrolled into view. */
export function getCardStackGeometry(heights: number[], viewportHeight: number, headerHeight: number, gap: number, peek: number): CardStackGeometry {
  const safeHeights = heights.map(height => Math.max(0, height));
  const safeViewport = Math.max(1, viewportHeight);
  const safePeek = Math.max(0, peek);
  const stackDepth = Math.max(0, safeHeights.length - 1) * safePeek;
  const pinTop = Math.min(headerHeight + 24, safeViewport - Math.max(0, ...safeHeights) - 28 - stackDepth);
  let offset = 0;
  const offsets = safeHeights.map(height => {
    const start = offset;
    offset += height + Math.max(0, gap);
    return start;
  });
  return { offsets, heights: safeHeights, pinTop, peek: safePeek, viewportHeight: safeViewport };
}

/** Direct scroll interpolation is reversible and cannot overshoot like a spring. */
export function getCardStackDepth(index: number, scrollPosition: number, geometry: CardStackGeometry): number {
  let depth = 0;
  for (let next = index + 1; next < geometry.offsets.length; next++) {
    const end = geometry.offsets[next] - (geometry.pinTop + next * geometry.peek);
    const range = Math.max(1, Math.min(geometry.heights[index] * 0.65, geometry.viewportHeight * 0.55, 400));
    const progress = Math.max(0, Math.min(1, (scrollPosition - (end - range)) / range));
    depth += progress * progress * (3 - 2 * progress);
  }
  return depth;
}

/** Each rail marker is reached when its corresponding card reaches its measured pin. */
export function getCardStackProgress(scrollPosition: number, geometry: CardStackGeometry): number {
  const intervals = geometry.offsets.length - 1;
  if (intervals <= 0) return 0;

  let start = geometry.offsets[0] - geometry.pinTop;
  if (scrollPosition <= start) return 0;

  for (let index = 1; index <= intervals; index++) {
    const end = geometry.offsets[index] - (geometry.pinTop + index * geometry.peek);
    if (scrollPosition < end) {
      const fraction = Math.max(0, Math.min(1, (scrollPosition - start) / Math.max(1, end - start)));
      return (index - 1 + fraction) / intervals;
    }
    start = end;
  }
  return 1;
}

/** Keep the shared sticky boundary below the sidebar through the final card's pin. */
export function getCardStackTailSpace(geometry: CardStackGeometry, sidebarHeight: number, sidebarTop: number, holdDistance = 0): number {
  const lastIndex = geometry.heights.length - 1;
  if (lastIndex < 0) return 12;

  const lastPinTop = geometry.pinTop + lastIndex * geometry.peek;
  const lastCardBottom = lastPinTop + Math.max(0, geometry.heights[lastIndex]);
  const sidebarBottom = sidebarHeight > 0 ? sidebarTop + sidebarHeight : 0;
  return Math.max(12, sidebarBottom - lastCardBottom) + Math.max(0, holdDistance);
}
