export const signalCopy = {
  first: 'I’m a software engineer.',
  second: 'I like finding out what happens',
  phrase: 'one layer down',
};
export const signalTrace = 'M2 3H111L119 11H141L150 20H163';
const keyRhythm = [23, 29, 24, 20, 31, 26, 22];
let keyClock = 90;
let keyIndex = 0;

function typeLine(text, hold, last = false) {
  const chars = Array.from(text);
  return chars.map((char, index) => {
    if (char === ' ') return { char };
    const at = keyClock;
    const end = index === chars.length - 1;
    keyClock += end ? hold : keyRhythm[keyIndex++ % keyRhythm.length] + (chars[index + 1] === ' ' ? 15 : 0);
    return { char, at, dwell: keyClock - at, last: end && last };
  });
}

export const openingType = {
  first: typeLine(signalCopy.first, 160),
  second: typeLine(signalCopy.second, 100),
  phrase: typeLine(signalCopy.phrase + '.', 385, true),
};
export const openingReadMs = keyClock;
export const openingPulseMs = 690;

// The intro must be styled before the application bundles can paint the homepage.
export const openingStyles = `#signal-opening { display: none; }
@media screen and (prefers-reduced-motion: no-preference) {
  @font-face {
    font-family: Manrope;
    src: url('/fonts/manrope-latin.woff2') format('woff2');
    font-style: normal;
    font-weight: 200 800;
    font-display: swap;
  }
  html[data-signal-opening] { background: #f8f5ed; scrollbar-color: transparent transparent; }
  html.dark[data-signal-opening] { background: #101417; color-scheme: dark; }
  html[data-signal-opening] body { display: block; }
  html[data-signal-opening] #__next > :not(dialog) { visibility: hidden; }
  html[data-signal-opening] #signal-opening {
    --opening-ink: #292622;
    --opening-muted: #6b5143;
    --opening-copper: #ad532a;
    --opening-core: #963811;
    --opening-read: ${openingReadMs}ms;
    --opening-pulse: ${openingPulseMs}ms;
    position: fixed;
    inset: 0;
    z-index: 200;
    display: grid;
    place-items: center;
    padding-inline: 16px;
    background:
      radial-gradient(ellipse at center, #c3773013, transparent 50%),
      var(--paper, #f8f5ed);
    color: var(--opening-ink);
  }
  html.dark[data-signal-opening] #signal-opening {
    --opening-ink: #f3eee3;
    --opening-muted: #bbb3a6;
    --opening-copper: #df8c57;
    --opening-core: #ffc792;
    background: radial-gradient(ellipse at center, #252528, #101417 60%);
  }
  #signal-opening p {
    margin: 0;
    padding-bottom: 1em;
    max-width: 900px;
    font: 630 clamp(1.45rem, 4.65vw, 3.4rem)/1.2 Manrope, system-ui, sans-serif;
    letter-spacing: -.046em;
    text-align: center;
  }
  .signal-opening-line, .signal-opening-lead { display: block; }
  .signal-opening-line { text-wrap: balance; }
  .signal-opening-lead { margin-bottom: .28em; color: var(--opening-muted); }
  .signal-opening-label { display: inline-block; position: relative; white-space: nowrap; }
  .signal-opening-words { transition: opacity .38s ease-out; }
  .signal-opening-key {
    position: relative;
    visibility: hidden;
    animation: signal-opening-key 30ms steps(1, start) var(--key-at) forwards;
  }
  .signal-opening-key::after {
    content: '';
    position: absolute;
    inset-inline-end: -.08em;
    inset-block-start: .26em;
    width: max(1px, .032em);
    height: .85em;
    border-radius: 1px;
    background: var(--opening-core);
    opacity: .86;
    visibility: hidden;
    animation: signal-opening-caret var(--key-dwell) step-end var(--key-at);
  }
  .signal-opening-key[data-last]::after { animation-name: signal-opening-caret-last; }
  @keyframes signal-opening-key { to { visibility: visible; } }
  @keyframes signal-opening-caret { from { visibility: visible; } to { visibility: hidden; } }
  @keyframes signal-opening-caret-last {
    0%, 74% { visibility: visible; }
    75%, 100% { visibility: hidden; }
  }
  #signal-opening svg {
    position: absolute;
    left: 0;
    top: calc(100% - .12em);
    width: 100%;
    height: clamp(17px, .65em, 30px);
    overflow: visible;
    color: var(--opening-copper);
    transition: opacity .6s ease-out .1s;
  }
  html[data-signal-opening="playing"] .signal-opening-words,
  html[data-signal-opening="playing"] #signal-opening svg { opacity: 0; }
  .signal-opening-wire, #signal-opening-charge {
    stroke: currentColor;
    stroke-width: 1;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .signal-opening-wire { vector-effect: non-scaling-stroke; }
  .signal-opening-wire, .signal-opening-pad {
    animation: signal-opening-wire var(--opening-pulse) ease-out var(--opening-read) both;
  }
  .signal-opening-pad { fill: currentColor; }
  #signal-opening-charge {
    color: var(--opening-core);
    stroke-width: 1.2;
    stroke-dasharray: 1;
    animation: signal-opening-charge var(--opening-pulse) linear var(--opening-read) both;
  }
  #signal-opening-contact {
    fill: var(--opening-core);
    filter: drop-shadow(0 0 5px var(--opening-copper));
    animation: signal-opening-contact var(--opening-pulse) linear var(--opening-read) both;
  }
  .signal-opening-spark {
    fill: var(--opening-core);
    filter: drop-shadow(0 0 5px var(--opening-copper));
    animation: signal-opening-spark var(--opening-pulse) linear var(--opening-read) both;
  }
  @keyframes signal-opening-wire { from { opacity: 0; } to { opacity: .48; } }
  @keyframes signal-opening-charge { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  @keyframes signal-opening-contact { 0%, 58% { opacity: 0; } 82% { opacity: .2; } 100% { opacity: 1; } }
  @keyframes signal-opening-spark { 0%, 100% { opacity: 0; } 12%, 90% { opacity: 1; } }
}`;
