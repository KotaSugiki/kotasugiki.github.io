/** Room art option B — desktop 5120×2880, mobile crop 1620×2880 (x₀=3345px). */

export const MOBILE_BREAKPOINT = 720;

export const ROOM_DESKTOP = {
  scr: [0.7508, 0.9375, 0.4347, 0.6597],
  focal: 0.812,
  width: 5120,
  height: 2880,
  edgePad: 6,
  avif: '/room/room-desktop.avif',
  webp: '/room/room-desktop.webp',
};

export const ROOM_MOBILE = {
  scr: [0.308, 0.8981, 0.4347, 0.6597],
  focal: 0.812,
  width: 1620,
  height: 2880,
  edgePad: 8,
  ensureScreenVisible: true,
  avif: '/room/room-mobile.avif',
  webp: '/room/room-mobile.webp',
};

export function roomVariantForViewport(vw) {
  return vw <= MOBILE_BREAKPOINT ? ROOM_MOBILE : ROOM_DESKTOP;
}

export function clamp(x, a, b) {
  return Math.min(b, Math.max(a, x));
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Single layout pass for stage placement and monitor rect (hotspot / glow).
 * Stage aspect always matches variant art; image uses fill (no object-fit crop).
 */
export function computeGeometry(variant, vw, vh) {
  const aspect = variant.width / variant.height;
  const W = Math.max(vw, vh * aspect);
  const H = W / aspect;
  let L = clamp(vw / 2 - variant.focal * W, vw - W, 0);

  const [, x1] = variant.scr;
  if (variant.ensureScreenVisible) {
    const maxL = vw - x1 * W - variant.edgePad;
    L = Math.min(L, maxL);
  }

  const T = (vh - H) / 2;
  const [x0, , y0, y1] = variant.scr;
  const sw = (x1 - x0) * W;
  const sh = (y1 - y0) * H;
  const mobile = vw <= MOBILE_BREAKPOINT;
  const targetScale = mobile
    ? Math.min((vw - variant.edgePad) / sw, (vh * 0.8) / sh)
    : Math.min((vw - 96) / sw, (vh - 120) / sh);
  const cx = L + ((x0 + x1) / 2) * W;
  const cy = T + ((y0 + y1) / 2) * H;

  const screen = screenPercentStyle(variant.scr);

  return {
    variant,
    stage: { left: L, top: T, width: W, height: H },
    screen,
    hot: screen,
    hint: { left: ((x0 + x1) / 2) * 100, top: y0 * 100 - 1.5 },
    center: [cx, cy],
    targetScale,
  };
}

/** Normalized monitor rect as % of the stage (same box for hit target and glow). */
export function screenPercentStyle(scr) {
  const [x0, x1, y0, y1] = scr;
  return {
    left: x0 * 100,
    top: y0 * 100,
    width: (x1 - x0) * 100,
    height: (y1 - y0) * 100,
  };
}

export const ZOOM_MS = 900;
export const ZOOM_MS_REDUCED = 220;

export function frameFromProgress(geo, progress, vw, vh) {
  const e = easeInOutCubic(progress);
  const s = 1 + (geo.targetScale - 1) * e;
  const [cx, cy] = geo.center;
  const tx = cx * (1 - s) + e * (vw / 2 - cx);
  const ty = cy * (1 - s) + e * (vh / 2 - cy);
  const roomOpacity = 1 - smoothstep(0.18, 0.58, progress);
  const roomPe = progress > 0.62 ? 'none' : 'auto';
  const editorOpacity = smoothstep(0.32, 0.9, progress);
  const editorPe = progress >= 0.94 ? 'auto' : 'none';
  const monitorGlow = 0.12 + 0.88 * smoothstep(0, 0.45, progress);
  const hintHidden = progress > 0.02;

  return {
    zoom: {
      transform: `translate3d(${tx}px, ${ty}px, 0) scale(${s})`,
      filter: `brightness(${1 + 0.22 * e * (1 - smoothstep(0.5, 0.95, progress))})`,
      opacity: 1,
      visibility: progress >= 0.995 ? 'hidden' : 'visible',
    },
    roomUi: {
      opacity: roomOpacity,
      visibility: roomOpacity < 0.02 ? 'hidden' : 'visible',
      pointerEvents: roomPe,
    },
    editor: {
      opacity: editorOpacity,
      visibility: editorOpacity > 0.01 || progress > 0.25 ? 'visible' : 'hidden',
      transform: `scale3d(${0.97 + 0.03 * editorOpacity}, ${0.97 + 0.03 * editorOpacity}, 1)`,
      pointerEvents: editorPe,
    },
    screenGlow: { opacity: monitorGlow, driveOpacity: progress > 0.03 },
    hintHidden,
  };
}

export function preloadRoomArt() {
  for (const variant of [ROOM_DESKTOP, ROOM_MOBILE]) {
    for (const src of [variant.avif, variant.webp]) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    }
  }
}