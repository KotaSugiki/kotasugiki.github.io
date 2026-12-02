import { useEffect, useRef, useState } from 'react';

function usePostTocSpy(bodyRef, headings, enabled) {
  const [active, setActive] = useState(headings[0]?.text ?? '');

  useEffect(() => {
    if (!enabled || headings.length < 2) return undefined;
    const container = bodyRef?.current;
    if (!container) return undefined;
    const nodes = headings.map((h) => document.getElementById(h.id)).filter(Boolean);
    const onScroll = () => {
      let cur = headings[0]?.text ?? '';
      const top = container.getBoundingClientRect().top + 140;
      for (const node of nodes) {
        if (node.getBoundingClientRect().top <= top) cur = node.textContent?.trim() ?? cur;
      }
      setActive(cur);
    };
    onScroll();
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, [bodyRef, enabled, headings]);

  return active;
}

export function PostToc({ headings, mobileOnly = false, bodyRef, enabled = true }) {
  const active = usePostTocSpy(bodyRef ?? { current: null }, headings, enabled && !mobileOnly);

  if (headings.length < 2) return null;

  const links = (asMobile) => headings.map((h) => (
    <a
      key={h.id}
      href={`#${h.id}`}
      data-h={h.text}
      className={!asMobile && active === h.text ? 'on' : undefined}
      onClick={(e) => {
        e.preventDefault();
        const target = document.getElementById(h.id);
        const scrollRoot = bodyRef?.current ?? document.getElementById('body');
        if (target && scrollRoot) {
          const y = target.offsetTop - 30;
          scrollRoot.scrollTo({ top: y, behavior: 'smooth' });
        }
      }}
    >
      {h.text}
    </a>
  ));

  if (mobileOnly) {
    return (
      <details className="tocm">
        <summary>目次 ▾</summary>
        {links(true)}
      </details>
    );
  }

  return (
    <nav className="toc" aria-label="目次">
      <div className="h">目次</div>
      {links(false)}
    </nav>
  );
}