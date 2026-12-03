import { useEffect, useState } from 'react';

const SESSION_KEY = 'afterhours-boot';

function isE2eMode() {
  return new URLSearchParams(window.location.search).get('e2e') === '1';
}

export function shouldRunBoot(pathname) {
  if (isE2eMode()) return false;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return false;
  if (pathname !== '/' && pathname !== '') return false;
  if (sessionStorage.getItem(SESSION_KEY)) return false;
  return true;
}

export function markBootSeen() {
  sessionStorage.setItem(SESSION_KEY, '1');
}

export function BootScreen({ onDone }) {
  const [out, setOut] = useState(false);

  useEffect(() => {
    markBootSeen();
    const fadeTimer = setTimeout(() => setOut(true), 1350);
    const doneTimer = setTimeout(() => onDone?.(), 1350 + 550);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div id="boot" className={out ? 'out' : ''} aria-live="polite" style={{ display: 'flex' }}>
      <div className="b2 boot-inner">
        <div className="moon2" aria-hidden="true" />
        <h1>Afterhours</h1>
        <div className="bar" aria-hidden="true" />
        <p className="cmd">
          booting afterhours...
          <i aria-hidden="true" />
        </p>
      </div>
    </div>
  );
}