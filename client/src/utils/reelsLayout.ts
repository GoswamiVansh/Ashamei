const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;
const phase = (progress: number, start: number, end: number) => {
  const t = clamp((progress - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Equal visible depth produces the same trigger from either viewport edge. */
export function getReelsVisibility(journey: number, sectionHeight: number, viewportHeight: number) {
  const sectionTop = viewportHeight - clamp(journey, 0, 1) * (sectionHeight + viewportHeight);
  const visibleHeight = Math.min(sectionTop + sectionHeight, viewportHeight) - Math.max(sectionTop, 0);
  return clamp(visibleHeight / Math.max(1, Math.min(sectionHeight, viewportHeight)), 0, 1);
}

/** Arrive when the section fills the view; allow a small margin for navigation. */
export function getReelsEntranceTarget(visibility: number, expanded: boolean) {
  return expanded ? visibility > 0.1 : visibility >= 0.9;
}

/** A single geometry timeline for the opening deck and expanded gallery. */
export function getReelsLayout(width: number, height: number, progress: number) {
  const p = clamp(progress, 0, 1);
  const galleryProgress = phase(p, 0.12, 1);
  const font = Math.min(clamp(width * 0.057, 49, 82), height * 0.09);
  const galleryX = mix(width * 0.355, 0, galleryProgress);
  const galleryWidth = width - galleryX;
  // Keep the gallery and portraits anchored vertically. Only horizontal
  // transforms and the reveal width change while the introduction rises.
  const galleryTop = 130;
  // The opening deck must also fit tall/narrow desktop and tablet viewports,
  // including the active portrait's 1.035 scale and its leading inset.
  const cardHeight = Math.min(height - galleryTop - 36, 800, (width * 0.645 - 24) / (0.64 * 1.035));
  const cardWidth = cardHeight * 0.64;
  const openingInset = Math.max(8, cardWidth * 0.0175 + 2);
  return {
    font, galleryX, galleryWidth, cardHeight, cardWidth,
    galleryTop,
    // Swiper keeps its final viewport and slide sizes during the morph. Align
    // its active card to the opening deck using transforms, without reflowing it.
    trackX: galleryProgress === 1 ? 0 : (galleryWidth - width) * 0.5 - (galleryWidth - cardWidth) * 0.5 * (1 - galleryProgress) + openingInset * (1 - galleryProgress),
    gap: mix(-cardWidth * 0.48, -cardWidth * 0.18, galleryProgress),
    indicatorsTop: height - 20,
  };
}

export type ReelsLayout = ReturnType<typeof getReelsLayout>;

/** Move the same three title phrases into one centered line without reflow. */
export function getReelsHeadingLayout(width: number, height: number, progress: number, wordWidths: readonly number[]) {
  const p = clamp(progress, 0, 1);
  const font = getReelsLayout(width, height, p).font;
  const compactFont = clamp(width * 0.035, 32, 46);
  const targetScale = compactFont / font;
  const widths = [2.7, 5, 3.1].map((fallback, index) => wordWidths[index] || font * fallback);
  const gap = compactFont * 0.24;
  const totalWidth = widths.reduce((sum, value) => sum + value, 0) * targetScale + gap * 2;
  // Spread the phrases before their rows converge, keeping every word legible.
  const across = phase(p, 0, 0.65);
  const upward = phase(p, 0.14, 1);
  const scale = mix(1, targetScale, across);
  let offset = (width - totalWidth) / 2;
  const words = widths.map((wordWidth, index) => {
    const targetX = offset;
    offset += wordWidth * targetScale + gap;
    return {
      x: mix(width * 0.155 - wordWidth / 2, targetX, across),
      y: mix(height * 0.06 + 40.5 + index * font * 1.02, 44, upward),
      scale,
    };
  });
  return {
    words,
    eyebrowX: mix(0, width * 0.345, phase(p, 0, 1)),
    eyebrowY: mix(height * 0.06, 12, phase(p, 0, 1)),
    descriptionY: height * 0.06 + 40.5 + font * 3.06 + 26 - 24 * phase(p, 0, 0.35),
    descriptionOpacity: 1 - phase(p, 0, 0.25),
  };
}
