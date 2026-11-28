import { useEffect, useRef, useState } from 'react';
import styles from './signal.module.css';

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const blend = (a, b, t) => a + (b - a) * t;

function isVisible(node) {
  const rect = node.getBoundingClientRect();
  return rect.bottom > 40 && rect.top < window.innerHeight && rect.width > 10;
}

function visibleLayers() {
  const home = document.querySelector('#home-title');
  const heading = home || document.querySelector('main h1');
  const candidates = home
    ? [home, home.nextElementSibling, ...Array.from(home.parentElement.parentElement.children).filter((el) => el.tagName === 'SECTION' && !el.contains(home))]
    : [heading, heading?.nextElementSibling, ...Array.from(document.querySelectorAll('main article, main section')).slice(0, 6)];
  return [document.querySelector('.site-header'), ...candidates].filter((node, i, all) => (
    node && isVisible(node) && !all.slice(0, i).some((prev) => prev && (prev.contains(node) || node.contains(prev)))
  )).slice(0, 6);
}

function landingPoint(source, preferred) {
  const heading = preferred || Array.from(document.querySelectorAll('main h1, main h2')).find(isVisible);
  const label = heading || source?.closest('header')?.querySelector('.wordmark') || source;
  const text = heading && document.createTreeWalker(heading, NodeFilter.SHOW_TEXT).nextNode();
  let rect = label?.getBoundingClientRect();
  if (text?.length) {
    const start = text.textContent.search(/\S/);
    if (start >= 0) {
      const glyph = document.createRange();
      glyph.setStart(text, start);
      glyph.setEnd(text, start + 1);
      rect = glyph.getBoundingClientRect();
    }
  }
  return {
    x: clamp(rect ? rect.left + rect.width * (text?.textContent.trim().startsWith("V") ? .24 : .42) : window.innerWidth * .5, 18, window.innerWidth - 18),
    y: clamp(rect ? rect.top + rect.height * .39 : window.innerHeight * .48, 42, window.innerHeight - 24),
    visible: rect && rect.top + rect.height * .39 > 42 && rect.top + rect.height * .39 < window.innerHeight - 24,
  };
}

function traceFor(source, opening) {
  const { innerWidth: width, innerHeight: height } = window;
  const contact = opening ? document.getElementById('signal-opening-contact') :
    source.querySelector('[data-signal-origin]');
  const button = (contact || source).getBoundingClientRect();
  const x = button.left + button.width * .5;
  const y = button.top + button.height * .5;
  const centerX = width * .5, centerY = height * .5;
  const bend = Math.min(104, width * .18);
  return {
    width, height, x, y,
    path: opening
      ? `M ${x} ${y} C ${x + bend * .45} ${y}, ${centerX + bend * .65} ${centerY + bend * .55}, ${centerX} ${centerY}`
      : `M ${x} ${y} C ${x + bend} ${y}, ${x + bend} ${(y + centerY) / 2}, ${(x + centerX) / 2} ${(y + centerY) / 2} S ${centerX - bend * .58} ${centerY}, ${centerX} ${centerY}`,
  };
}

function moveLayers(reverse) {
  const duration = reverse ? 780 : 845;
  return visibleLayers().filter((node) => node.animate).map((node, i) => {
    const rest = { transform: 'none', opacity: 1 };
    const depth = {
      transform: `perspective(910px) translate3d(${i % 2 ? -21 : 17}vw, ${i < 2 ? -12 : 15}vh, ${i % 2 ? -293 : -510}px) rotateX(${i < 2 ? -13 : 14}deg) rotateY(${i % 2 ? 17 : -20}deg)`,
      opacity: reverse ? .025 : .34,
    };
    const split = {
      transform: `perspective(950px) translate3d(${i % 2 ? -3 : 4}vw, ${i < 2 ? -4 : 5}vh, ${-115 - i * 35}px) rotateY(${i % 2 ? 8 : -9}deg)`,
      opacity: .87,
    };
    return node.animate(reverse ? [depth, split, rest] : [rest, split, depth], {
      duration,
      delay: reverse ? 0 : 85,
      easing: reverse ? 'cubic-bezier(.24,.65,.22,1)' : 'cubic-bezier(.3,.08,.2,1)',
      fill: 'both',
    });
  });
}

export default function InsideChip({ source, automatic, pathType, finish, cancel }) {
  const dialog = useRef(null);
  const label = useRef(null);
  const canvas = useRef(null);
  const [phase, setPhase] = useState('entering');
  const [trace, setTrace] = useState(null);
  const head = useRef(null);
  const tail = useRef(null);
  const tailLight = useRef(null);
  const tailGradient = useRef(null);
  const path = useRef(null);
  const restoreScroll = useRef(null);
  const seam = useRef(null);

  useEffect(() => {
    const node = dialog.current;
    const surface = canvas.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const paper = !document.documentElement.classList.contains('dark');
    node.dataset.paper = String(paper);
    let active = true;
    let timer;
    let frame;
    let watchdog;
    let drawDie;
    let mountDie;
    let resize;
    let entryDone = false;
    let dieStarted = false;
    let outbound = true;
    let animations = [];
    let position = [window.innerWidth / 2, window.innerHeight / 2];
    let trail = [];
    const startingScroll = window.scrollY;
    restoreScroll.current = null;

    function paintPulse(x, y, scale = 1, opacity = 1) {
      position = [x, y];
      head.current.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`;
      head.current.style.opacity = opacity;
      const now = performance.now();
      trail = trail.filter((point) => now - point.at < 145);
      trail.push({ x, y, at: now });
      // Compose the same ray above the document and the canvas.
      const from = trail[0];
      const spread = Math.hypot(x - from.x, y - from.y);
      const points = trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      tailGradient.current.setAttribute('x1', from.x);
      tailGradient.current.setAttribute('y1', from.y);
      tailGradient.current.setAttribute('x2', x);
      tailGradient.current.setAttribute('y2', y);
      tail.current.setAttribute('points', points);
      tailLight.current.setAttribute('points', points);
      const intensity = opacity * smooth(spread / 24);
      tail.current.style.opacity = intensity;
      tailLight.current.style.opacity = intensity * .48;
    }

    function clearLayers() { animations.forEach((animation) => animation.cancel()); animations = []; }
    function revealOpening() { if (automatic) delete document.documentElement.dataset.signalOpening; }

    function sizeDie() {
      if (!active || !mountDie) return;
      const { width, height } = surface.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(1, 1400 / width, 950 / height);
      const w = Math.round(width * scale), h = Math.round(height * scale);
      if (drawDie && surface.width === w && surface.height === h) return;
      surface.width = w;
      surface.height = h;
      drawDie = mountDie(surface, pathType);
    }

    function cutOpen(t) {
      const { innerWidth: w, innerHeight: h } = window;
      const distance = Math.hypot(w, h);
      const across = blend(6, distance * .71, smooth(t));
      const down = blend(1, distance * .69, smooth((t - .11) / .89));
      // Beveled cut in screen coordinates, centered on the projection of the live core.
      const points = [
        [-1,-.38], [-.66,-.83], [.60,-1], [1,-.59],
        [1,.38], [.64,.86], [-.61,1], [-1,.56],
      ].map(([u,v]) => [w*.5 + u*across, h*.5 + v*down + u*across*.11]);
      surface.style.clipPath = `polygon(${points.map(([x,y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(',')})`;
      seam.current.setAttribute('points', points.map(([x,y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
      seam.current.style.opacity = .88 * Math.sin(Math.PI * t) ** .52;
    }

    function closeCut() {
      surface.style.removeProperty('clip-path');
      seam.current.style.opacity = '0';
    }

    function targetPixel() {
      const title = document.getElementById('home-title');
      if (title) {
        const v = landingPoint(source, title);
        const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 68;
        const titleRect = title.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        const firstLine = range.getClientRects()[0];
        if (!firstLine || !v.visible || v.y < headerBottom + 10 || titleRect.top >= window.innerHeight) {
          restoreScroll.current = startingScroll;
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      }
      return landingPoint(source, title);
    }

    function restPixel(result = 'fallback') {
      if (!active) return;
      outbound = false;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(watchdog);
      clearLayers();
      closeCut();
      const point = targetPixel();
      revealOpening();
      trail = [];
      window.clearTimeout(timer);
      paintPulse(point.x, point.y, .58);
      setPhase('still');
      timer = window.setTimeout(() => finish(result), 400);
    }

    function drawSafely(options) {
      try { return drawDie.render(options); }
      catch {
        // A failed frame must not leave a full-screen overlay covering the site.
        restPixel();
        return null;
      }
    }

    function land() {
      if (!active || !outbound) return;
      outbound = false;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(watchdog);
      clearLayers();
      closeCut();
      let target = targetPixel();
      let viewport = [window.innerWidth, window.innerHeight];
      const origin = position.map((value, axis) => value / viewport[axis]);
      const feather = paper ? 142 : 86;
      function aimReveal() {
        node.style.setProperty('--reveal-x', `${target.x}px`);
        node.style.setProperty('--reveal-y', `${target.y}px`);
      }
      aimReveal();
      node.style.setProperty('--reveal-feather', `${feather}px`);
      node.style.setProperty('--reveal-radius', `${-feather}px`);
      setPhase('landing');
      revealOpening();
      if (!automatic) animations = moveLayers(true);
      let start;
      let lastPaint = -Infinity;
      let opticalRest = false;
      function resolve(now) {
        if (!active) return;
        if (start === undefined) start = now;
        const elapsed = now - start;
        const t = smooth(elapsed / 670);
        if (viewport[0] !== window.innerWidth || viewport[1] !== window.innerHeight) {
          viewport = [window.innerWidth, window.innerHeight];
          // Measure the finished glyph after reflow, without flashing the
          // unanimated page between frames.
          const timings = animations.map((animation) => animation.currentTime);
          animations.forEach((animation) => { animation.currentTime = animation.effect.getTiming().duration; });
          try { target = targetPixel(); }
          finally { animations.forEach((animation, i) => { animation.currentTime = timings[i]; }); }
          aimReveal();
          trail = [];
          try { sizeDie(); }
          catch { restPixel(); return; }
          opticalRest = false;
          lastPaint = -Infinity;
        }
        // Shift the lens with the ray. Its selected subpixel tracks the
        // same screen coordinate from the last chip frame into the glyph.
        const px = blend(origin[0] * viewport[0], target.x, t);
        const py = blend(origin[1] * viewport[1], target.y, t) - Math.sin(t * Math.PI) * 34;
        const handoff = smooth(elapsed / 740);
        if (dieStarted && drawDie && !opticalRest && (now - lastPaint >= 15 || handoff === 1)) {
          const rendered = drawSafely({
            angle: blend(.22, 0, handoff), skim: 1, reveal: 0, progress: 1,
            locatingMemory: 0, screen: 1, logic: 0, tagClock: 1, decision: 0, handoff,
            anchor: [px * surface.width / window.innerWidth, py * surface.height / window.innerHeight],
          });
          if (!rendered) return;
          lastPaint = now;
          opticalRest = handoff === 1;
        }
        paintPulse(px, py,
          blend(1, .58, t), 1 - smooth((elapsed - 1290) / 160));
        // The actual page comes through the framebuffer from the landed pixel outward.
        const reach = Math.hypot(Math.max(target.x, window.innerWidth - target.x),
          Math.max(target.y, window.innerHeight - target.y));
        const reveal = smooth((elapsed - 630) / 760);
        node.style.setProperty('--reveal-radius', `${blend(-feather, reach + feather, reveal).toFixed(1)}px`);
        node.style.setProperty('--reveal-edge', String(smooth(reveal * 7) * (1 - smooth((reveal - .83) / .17))));
        if (elapsed < 1450) frame = requestAnimationFrame(resolve);
        else finish();
      }
      frame = requestAnimationFrame(resolve);
    }

    function startDie() {
      if (!active || !outbound || !entryDone || !drawDie || dieStarted) return;
      dieStarted = true;
      window.clearTimeout(watchdog);
      const crossing = 390;
      cutOpen(0);
      setPhase('crossing');
      let first;
      let lastPaint = -Infinity;
      let below = false;
      const cold = pathType === 'cold';
      const { decode, compare, probe, memory, output } = drawDie.markers;
      const duration = cold ? 4510 : 3160;
      function animate(now) {
        if (!active) return;
        if (first === undefined) first = now;
        const elapsed = now - first;
        const cut = clamp(elapsed / crossing, 0, 1);
        const t = clamp((elapsed - crossing) / (duration - crossing), 0, 1);
        if (!below && cut < 1) cutOpen(cut);
        else if (!below) {
          below = true;
          closeCut();
          setPhase('die');
        }
        // Follow the display up to 60 Hz. The animation clock stays real-time
        // when a frame is missed, rather than extending the experience.
        if (now - lastPaint >= 15 || t === 1) {
          lastPaint = now;
          const lookup = .33, depart = cold ? .46 : .347, response = cold ? .67 : .54, toDisplay = .84;
          const leg = (from, to, start, end) => blend(from, to, smooth((t - start) / (end - start)));
          let read;
          if (t < .09) read = leg(0, decode, 0, .09);
          else if (t < .11) read = decode;
          else if (t < .188) read = leg(decode, compare, .11, .188);
          else if (t < .274) read = compare;
          else if (t < lookup) read = leg(compare, probe, .274, lookup);
          else if (t < depart) read = probe;
          else if (t < response) read = leg(probe, memory, depart, response);
          else if (t < toDisplay) read = leg(memory, output, response, toDisplay);
          else read = leg(output, 1, toDisplay, .98);
          // Stay tight on the pulse. Cold memory earns the only wide reveal.
          const reveal = cold ? smooth((t - .33) / .23) * (1 - smooth((t - .72) / .22))
            : .53 * smooth((t - .31) / .24) * (1 - smooth((t - .71) / .23));
          const skim = smooth((t - .61) / .19);
          const screen = smooth((t - .80) / .20);
          const logic = smooth((t - .025) / .07) * (1 - smooth((t - .277) / .063));
          const tagClock = clamp((t - .172) / .104, 0, 1);
          const decision = smooth((t - .29) / .05) * (1 - smooth((t - depart - .08) / .17));
          const point = drawSafely({
            angle: blend(blend(-.54, .46, smooth(t)), .22, screen), skim, reveal, screen, logic, progress: read,
            tagClock, decision,
            locatingMemory: cold ? smooth((t - lookup) / .14) * (1 - smooth((t - depart) / .24)) : 0,
          });
          if (!point) return;
          paintPulse(point[0] / surface.width * window.innerWidth, point[1] / surface.height * window.innerHeight);
          if (t === 1) { land(); return; }
        }
        frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }

    function startEntry() {
      let flight = traceFor(source, automatic);
      let length;
      setTrace(flight);
      paintPulse(flight.x, flight.y);
      if (!automatic) animations = moveLayers(false);
      let first;
      function enter(now) {
        if (!active) return;
        if (first === undefined) first = now;
        const elapsed = now - first;
        const t = clamp(elapsed / 940, 0, 1);
        const fired = smooth((elapsed - 110) / 830);
        if (flight.width !== window.innerWidth || flight.height !== window.innerHeight) {
          flight = traceFor(source, automatic);
          length = undefined;
          trail = [];
          if (path.current) {
            path.current.setAttribute('d', flight.path);
            path.current.ownerSVGElement.setAttribute('viewBox', `0 0 ${flight.width} ${flight.height}`);
          }
          setTrace(flight);
        }
        if (path.current) {
          if (length === undefined) length = path.current.getTotalLength();
          const p = path.current.getPointAtLength(fired * length);
          path.current.style.strokeDashoffset = 1 - fired;
          paintPulse(p.x, p.y);
        }
        if (t < 1) frame = requestAnimationFrame(enter);
        else {
          paintPulse(window.innerWidth / 2, window.innerHeight / 2);
          entryDone = true;
          startDie();
        }
      }
      frame = requestAnimationFrame(enter);
    }

    function reduce() { if (motion.matches) restPixel('reduced_motion'); }

    node.showModal();
    if (automatic) document.documentElement.dataset.signalOpening = 'playing';
    label.current?.focus({ preventScroll: true });
    motion.addEventListener('change', reduce);
    if (motion.matches) {
      restPixel('reduced_motion');
    } else {
      startEntry();
      // If the graphics chunk is slow or unavailable, still complete the journey.
      watchdog = window.setTimeout(restPixel, 2300);
      import('./renderer').then(({ createDieRenderer }) => {
        if (!active || !outbound || motion.matches) return;
        mountDie = createDieRenderer;
        const size = () => {
          if (!active || !outbound) return;
          try {
            sizeDie();
            startDie();
          } catch { restPixel(); }
        };
        size();
        if ('ResizeObserver' in window) {
          resize = new ResizeObserver(size);
          resize.observe(surface);
        }
      }).catch(() => { /* The landing fallback runs on the watchdog. */ });
    }
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.clearTimeout(watchdog);
      window.cancelAnimationFrame(frame);
      resize?.disconnect();
      clearLayers();
      motion.removeEventListener('change', reduce);
      node.close();
    };
  }, [automatic, finish, pathType, source]);

  function dismiss() {
    if (restoreScroll.current !== null) window.scrollTo({ top: restoreScroll.current, behavior: 'instant' });
    cancel();
  }

  return (
    <dialog ref={dialog} className={styles.dialog} data-phase={phase}
      data-opening={automatic ? '' : undefined} aria-labelledby="signal-title"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={automatic ? dismiss : undefined}
      onWheel={automatic ? dismiss : undefined}
      onTouchMove={automatic ? dismiss : undefined}>
      <h2 className="sr-only" id="signal-title" tabIndex={-1} ref={label}>Follow the Signal</h2>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {phase === 'landing' && <div className={styles.rasterEdge} aria-hidden="true" />}
      {phase === 'entering' && trace && <svg className={styles.trace} viewBox={`0 0 ${trace.width} ${trace.height}`} aria-hidden="true">
        <path ref={path} className={styles.flightLine} d={trace.path} pathLength="1" />
        <circle className={styles.launchRing} cx={trace.x} cy={trace.y} r="11" />
      </svg>}
      <svg className={styles.ray} aria-hidden="true">
        <defs>
          <linearGradient ref={tailGradient} id="signal-tail-light" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ff7b39" stopOpacity="0" />
            <stop offset=".52" stopColor="#ff9f5c" stopOpacity=".45" />
            <stop offset="1" stopColor="#ffe3bc" />
          </linearGradient>
        </defs>
        <polygon ref={seam} className={styles.cutSeam} />
        <polyline ref={tailLight} className={styles.rayBloom} stroke="url(#signal-tail-light)" />
        <polyline ref={tail} className={styles.rayTail} stroke="url(#signal-tail-light)" />
      </svg>
      <div ref={head} className={styles.pixel} aria-hidden="true" />
    </dialog>
  );
}
