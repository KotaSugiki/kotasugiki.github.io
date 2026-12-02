/** Room art option B — desktop 5120×2880, mobile crop 1620×2880 (x₀=3345px). */

export const ROOM_DESKTOP = {
  scr: [0.7508, 0.9375, 0.4347, 0.6597],
  focal: 0.812,
  width: 5120,
  height: 2880,
  edgePad: 6,
};

export const ROOM_MOBILE = {
  scr: [0.308, 0.8981, 0.4347, 0.6597],
  /** Aligns with desktop focal / crop (screen-rect.json). */
  focal: 0.812,
  width: 1620,
  height: 2880,
  edgePad: 8,
  ensureScreenVisible: true,
};

export function roomVariantForViewport(vw) {
  return vw <= 720 ? ROOM_MOBILE : ROOM_DESKTOP;
}

export function clamp(x, a, b) {
  return Math.min(b, Math.max(a, x));
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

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
  const mobile = vw <= 720;
  const targetScale = mobile
    ? Math.min((vw - variant.edgePad) / sw, (vh * 0.8) / sh)
    : Math.min((vw - 96) / sw, (vh - 120) / sh);
  const cx = L + ((x0 + x1) / 2) * W;
  const cy = T + ((y0 + y1) / 2) * H;
  return {
    stage: { left: L, top: T, width: W, height: H },
    hot: {
      left: x0 * 100,
      top: y0 * 100,
      width: (x1 - x0) * 100,
      height: (y1 - y0) * 100,
    },
    hint: { left: ((x0 + x1) / 2) * 100, top: y0 * 100 - 1.5 },
    center: [cx, cy],
    targetScale,
  };
}

export function frameFromProgress(geo, progress, vw, vh) {
  const e = easeInOutCubic(progress);
  const s = 1 + (geo.targetScale - 1) * e;
  const [cx, cy] = geo.center;
  const tx = cx * (1 - s) + e * (vw / 2 - cx);
  const ty = cy * (1 - s) + e * (vh / 2 - cy);
  const roomOpacity = 1 - clamp(progress / 0.3, 0, 1);
  const roomHidden = progress > 0.35;
  const editorOpacity = clamp((progress - 0.58) / 0.42, 0, 1);
  const editorVisible = progress > 0.55;
  const editorInteractive = progress >= 1;
  const zoomHidden = progress >= 1;
  const hintHidden = progress > 0.01;
  return {
    zoom: {
      transform: `translate(${tx}px, ${ty}px) scale(${s})`,
      filter: `brightness(${1 + 0.25 * e})`,
      visibility: zoomHidden ? 'hidden' : 'visible',
    },
    roomUi: {
      opacity: roomOpacity,
      visibility: roomHidden ? 'hidden' : 'visible',
    },
    editor: {
      display: editorVisible ? 'block' : 'none',
      opacity: editorOpacity,
      transform: `scale(${0.965 + 0.035 * clamp(editorOpacity, 0, 1)})`,
      pointerEvents: editorInteractive ? 'auto' : 'none',
    },
    hintHidden,
  };
}