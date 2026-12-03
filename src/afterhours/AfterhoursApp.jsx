import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { posts } from '../content.js';
import { BootScreen, shouldRunBoot } from './BootScreen.jsx';
import { EditorBody } from './EditorPages.jsx';
import {
  computeGeometry,
  frameFromProgress,
  preloadRoomArt,
  roomVariantForViewport,
  ZOOM_MS,
  ZOOM_MS_REDUCED,
} from './geometry.js';
import { fileToPath, pathToFile } from './routes.js';

function useWindowSize() {
  const [size, setSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

function applyFrameToDom(refs, frame) {
  const { zoom, roomUi, editor, screenGlow } = frame;
  const { zoomEl, roomUiEl, editorEl, screenGlowEl } = refs;
  if (zoomEl.current) {
    const z = zoomEl.current.style;
    z.transform = zoom.transform;
    z.filter = zoom.filter;
    z.opacity = String(zoom.opacity);
    z.visibility = zoom.visibility;
  }
  if (roomUiEl.current) {
    const r = roomUiEl.current.style;
    r.opacity = String(roomUi.opacity);
    r.visibility = roomUi.visibility;
    r.pointerEvents = roomUi.pointerEvents;
  }
  if (editorEl.current) {
    const ed = editorEl.current.style;
    ed.opacity = String(editor.opacity);
    ed.visibility = editor.visibility;
    ed.transform = editor.transform;
    ed.pointerEvents = editor.pointerEvents;
  }
  if (screenGlowEl.current) {
    if (screenGlow.driveOpacity) {
      screenGlowEl.current.style.opacity = String(screenGlow.opacity);
    } else {
      screenGlowEl.current.style.removeProperty('opacity');
    }
  }
}

function useZoomProgress(refs, geo, vw, vh, initialProgress = 0) {
  const progressRef = useRef(initialProgress);
  const animRef = useRef(null);
  const onProgressRef = useRef(() => {});

  const paint = useCallback(
    (p) => {
      progressRef.current = p;
      applyFrameToDom(refs, frameFromProgress(geo, p, vw, vh));
      onProgressRef.current(p);
    },
    [refs, geo, vw, vh],
  );

  const animateTo = useCallback(
    (target, ms = ZOOM_MS, cb) => {
      cancelAnimationFrame(animRef.current);
      const from = progressRef.current;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = reduce ? ZOOM_MS_REDUCED : ms;
      if (reduce || ms === 0) {
        progressRef.current = target;
        paint(target);
        cb?.();
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, Math.max(0, (now - t0) / duration));
        const eased = easeHermite(k);
        const p = from + (target - from) * eased;
        paint(p);
        if (k < 1) animRef.current = requestAnimationFrame(step);
        else cb?.();
      };
      animRef.current = requestAnimationFrame(step);
    },
    [paint],
  );

  return { progressRef, animateTo, onProgressRef, paint };
}

function easeHermite(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function statusForFile(file) {
  if (file === 'blog/') return 'Folder';
  return 'Markdown';
}

function percentBox(style) {
  return {
    left: `${style.left}%`,
    top: `${style.top}%`,
    width: `${style.width}%`,
    height: `${style.height}%`,
  };
}

export function AfterhoursApp() {
  const { pathname } = useLocation();
  const params = useParams();
  const navigate = useNavigate();
  const { w: vw, h: vh } = useWindowSize();

  const routeFile = useMemo(() => pathToFile(pathname, params.slug), [pathname, params.slug]);
  const inScreenRoute = routeFile !== null && routeFile !== '__missing__';

  const [booting, setBooting] = useState(() => shouldRunBoot(pathname));
  const [phase, setPhase] = useState(inScreenRoute ? 'editor' : 'room');
  const [tabs, setTabs] = useState(() => (inScreenRoute ? [routeFile] : ['README.md']));
  const [active, setActive] = useState(() => routeFile ?? 'README.md');
  const [blogOpen, setBlogOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [pcHover, setPcHover] = useState(false);
  const [hintHidden, setHintHidden] = useState(inScreenRoute);
  const bodyRef = useRef(null);

  const zoomEl = useRef(null);
  const roomUiEl = useRef(null);
  const editorEl = useRef(null);
  const screenGlowEl = useRef(null);
  const refs = useMemo(
    () => ({ zoomEl, roomUiEl, editorEl, screenGlowEl }),
    [],
  );

  const variant = useMemo(() => roomVariantForViewport(vw), [vw]);
  const geo = useMemo(() => computeGeometry(variant, vw, vh), [variant, vw, vh]);
  const screenBox = useMemo(() => percentBox(geo.screen), [geo]);

  const initialProgress = inScreenRoute ? 1 : 0;
  const { progressRef, animateTo, onProgressRef, paint } = useZoomProgress(
    refs,
    geo,
    vw,
    vh,
    initialProgress,
  );

  onProgressRef.current = (p) => {
    setHintHidden(p > 0.02);
    if (p <= 0.02) setPhase('room');
    else if (p >= 0.98) setPhase('editor');
    else setPhase('transition');
  };

  useEffect(() => {
    preloadRoomArt();
  }, []);

  useEffect(() => {
    const e2e = new URLSearchParams(window.location.search).get('e2e') === '1';
    if (!e2e) return undefined;
    window.__AFTERHOURS_E2E__ = {
      setProgress: (p) => {
        const clamped = Math.min(1, Math.max(0, p));
        paint(clamped);
      },
      getProgress: () => progressRef.current,
    };
    return () => {
      delete window.__AFTERHOURS_E2E__;
    };
  }, [paint, progressRef]);

  useLayoutEffect(() => {
    paint(progressRef.current);
  }, [paint, progressRef]);

  const openFile = useCallback(
    (name, { silent = false } = {}) => {
      if (!name) return;
      setTabs((prev) => (prev.includes(name) ? prev : [...prev, name]));
      setActive(name);
      setDrawer(false);
      if (!silent) navigate(fileToPath(name));
    },
    [navigate],
  );

  const enter = useCallback(
    (file = 'README.md', { instant = false } = {}) => {
      openFile(file, { silent: true });
      const path = fileToPath(file);
      animateTo(1, instant ? 0 : ZOOM_MS, () => navigate(path));
    },
    [animateTo, navigate, openFile],
  );

  const leave = useCallback(() => {
    setDrawer(false);
    animateTo(0, ZOOM_MS, () => navigate('/'));
  }, [animateTo, navigate]);

  useLayoutEffect(() => {
    document.body.classList.toggle('drawer', drawer);
    document.body.classList.add('v-close');
    return () => document.body.classList.remove('drawer');
  }, [drawer]);

  useEffect(() => {
    const post = posts.find((p) => p.filename === active);
    if (post) document.title = `${post.title} — Afterhours`;
    else if (active === 'README.md') document.title = '自己紹介 — Afterhours';
    else if (active === 'blog/') document.title = 'ブログ — Afterhours';
    else if (pathname === '/') document.title = 'Afterhours';
  }, [active, pathname]);

  useEffect(() => {
    if (booting) return;
    if (routeFile === null) {
      if (progressRef.current > 0.5) leave();
      return;
    }
    if (routeFile === '__missing__') {
      navigate('/about', { replace: true });
      return;
    }
    openFile(routeFile, { silent: true });
    if (progressRef.current < 1) {
      animateTo(1, progressRef.current > 0 ? ZOOM_MS : 0);
    }
  }, [routeFile, booting, openFile, animateTo, leave, navigate, progressRef]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (drawer) {
        setDrawer(false);
        return;
      }
      if (progressRef.current >= 1) leave();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer, leave, progressRef]);

  const closeTab = (name) => {
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t !== name);
    setTabs(remaining);
    if (active === name) openFile(remaining[remaining.length - 1] ?? 'README.md');
  };

  const onBootDone = useCallback(() => setBooting(false), []);

  const roomInteractive = !booting && phase === 'room';

  return (
    <>
      <div
        id="zoom"
        ref={zoomEl}
        style={
          booting
            ? { transform: 'translate3d(0,0,0) scale(1.04)', filter: 'brightness(1)' }
            : undefined
        }
      >
        <div
          id="stage"
          style={{
            left: geo.stage.left,
            top: geo.stage.top,
            width: geo.stage.width,
            height: geo.stage.height,
          }}
        >
          <picture key={variant.webp}>
            <source srcSet={variant.avif} type="image/avif" />
            <img
              id="bg"
              src={variant.webp}
              alt=""
              width={variant.width}
              height={variant.height}
              decoding="sync"
              fetchPriority="high"
            />
          </picture>
          <div id="vig" aria-hidden="true" />
          <div
            id="scrglow"
            ref={screenGlowEl}
            className={pcHover ? 'on' : undefined}
            aria-hidden="true"
            style={screenBox}
          />
          <button
            type="button"
            id="hot"
            className={pcHover ? 'hov' : undefined}
            disabled={!roomInteractive}
            aria-label="PCをひらく（README.md）"
            style={screenBox}
            onMouseEnter={() => setPcHover(true)}
            onMouseLeave={() => setPcHover(false)}
            onFocus={() => setPcHover(true)}
            onBlur={() => setPcHover(false)}
            onClick={() => enter('README.md')}
          />
          <div
            id="hint"
            style={{
              left: `${geo.hint.left}%`,
              top: `${geo.hint.top}%`,
              display: hintHidden ? 'none' : undefined,
            }}
            aria-hidden="true"
          >
            <div className="pill">
              README.md をひらく
              <i />
            </div>
            <div className="tick" />
          </div>
        </div>
      </div>

      {!booting ? (
        <div id="roomui" ref={roomUiEl}>
          <div id="nav">
            <Link to="/" className="brand">Afterhours</Link>
            <nav aria-label="メイン">
              <Link
                to="/blog"
                onClick={(e) => {
                  if (phase !== 'editor') {
                    e.preventDefault();
                    enter('blog/');
                  }
                }}
              >
                ブログ
              </Link>
              <Link
                to="/about"
                onClick={(e) => {
                  if (phase !== 'editor') {
                    e.preventDefault();
                    enter('README.md');
                  }
                }}
              >
                自己紹介
              </Link>
              <a href="https://github.com/KotaSugiki" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a href="https://x.com/ai_dev_radar_jp" target="_blank" rel="noopener noreferrer">X</a>
            </nav>
          </div>
          <div id="title">
            <h1>Afterhours</h1>
            <div className="nm">杉木 航太</div>
            <div className="tg">
              ローカルLLMの環境構築と、
              <br />
              音に関する機械学習を仕事にしています。
            </div>
          </div>
          <button type="button" id="openbtn" onClick={() => enter('README.md')}>
            ▸ PCをひらく
          </button>
          <div id="esc">Esc ＝ 部屋にもどる</div>
        </div>
      ) : null}

      {!booting ? (
        <div id="editor" ref={editorEl}>
          <button type="button" id="back" onClick={leave}>
            ← 部屋にもどる
            <kbd>Esc</kbd>
          </button>
          <button type="button" id="menu" onClick={() => setDrawer((d) => !d)}>
            ☰ ファイル
          </button>
          <div id="shell">
            <button
              type="button"
              id="scrim"
              aria-label="閉じる"
              onClick={() => setDrawer(false)}
              tabIndex={drawer ? 0 : -1}
            />
            <aside id="tree">
              <div className="root">AFTERHOURS</div>
              <button type="button" className={`it d1 ${active === 'README.md' ? 'act' : ''}`} onClick={() => openFile('README.md')}>
                README.md
              </button>
              <button type="button" className={`it d1 ${active === 'blog/' ? 'act' : ''}`} onClick={() => openFile('blog/')}>
                <span
                  className="fold"
                  onClick={(e) => {
                    e.stopPropagation();
                    setBlogOpen((o) => !o);
                  }}
                  role="presentation"
                >
                  {blogOpen ? '▾' : '▸'}
                </span>
                blog/
              </button>
              {blogOpen
                ? posts.map((post) => (
                  <button
                    key={post.slug}
                    type="button"
                    className={`it d2 ${active === post.filename ? 'act' : ''}`}
                    onClick={() => openFile(post.filename)}
                  >
                    {post.filename}
                  </button>
                ))
                : null}
              <button type="button" className={`it d1 ${active === 'links.md' ? 'act' : ''}`} onClick={() => openFile('links.md')}>
                links.md
              </button>
              <button type="button" className={`it d1 ${active === 'stack.md' ? 'act' : ''}`} onClick={() => openFile('stack.md')}>
                stack.md
              </button>
            </aside>
            <section id="main">
              <div id="tabs">
                {tabs.map((t) => (
                  <div
                    key={t}
                    className={`tab ${t === active ? 'act' : ''}`}
                    role="tab"
                    tabIndex={0}
                    onClick={() => openFile(t)}
                    onKeyDown={(e) => { if (e.key === 'Enter') openFile(t); }}
                  >
                    {t}
                    <span
                      className="x"
                      role="button"
                      tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); closeTab(t); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); closeTab(t); } }}
                    >
                      ×
                    </span>
                  </div>
                ))}
              </div>
              <div id="body" ref={bodyRef}>
                <EditorBody file={active} onOpenFile={openFile} scrollRootRef={bodyRef} />
              </div>
              <div id="status">
                <span>{active}</span>
                <span className="sp" />
                <span>{statusForFile(active)}</span>
                <span>三重 · JST</span>
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {booting ? <BootScreen onDone={onBootDone} /> : null}
    </>
  );
}