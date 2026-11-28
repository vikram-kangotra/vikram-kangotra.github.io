import styles from '@/styles/editorial.module.css';

function Firmware() {
  return (
    <>
      <rect x="33" y="29" width="145" height="82" rx="5" />
      <rect x="44" y="42" width="122" height="21" rx="2" />
      <rect x="44" y="73" width="122" height="21" rx="2" />
      <path d="M57 52h32m-32 32h32" />
      <circle className={styles.sceneDot} cx="151" cy="52" r="3.5" />
      <circle cx="151" cy="84" r="3.5" />
      <path className={styles.sceneHot} d="M178 53h41l20 25h20" />
      <rect className={styles.sceneHot} x="259" y="53" width="109" height="49" rx="3" />
      <text x="314" y="83" textAnchor="middle">
        FIRMWARE
      </text>
    </>
  );
}

function Network() {
  return (
    <>
      <rect x="27" y="40" width="76" height="58" rx="4" />
      <rect x="297" y="40" width="76" height="58" rx="4" />
      <path d="M45 58h40v17H45ZM59 84h12m242-29h44m-44 14h44m-44 14h44" />
      <path d="M103 62h194m-194 34h194" strokeDasharray="3 6" />
      <path className={styles.sceneHot} d="M109 62h175m-9-7 9 7-9 7m17 27H116m9-7-9 7 9 7" />
      <text x="200" y="48" textAnchor="middle">
        ASK
      </text>
      <text x="200" y="122" textAnchor="middle">
        ANSWER
      </text>
    </>
  );
}

function Installer() {
  return (
    <>
      <path d="m40 56 50-21 50 21-50 22Zm0 0v39l50 22 50-22V56M90 78v39" />
      <path className={styles.sceneHot} d="m66 57 24-10 24 10-24 10ZM140 76h84m-9-7 9 7-9 7" />
      <rect x="246" y="31" width="119" height="86" rx="4" />
      <path d="M246 49h119m-103 14h41m-41 28h87v10h-87z" />
      <path className={styles.sceneHot} d="M262 96h54m-53-20h74" />
      <circle className={styles.sceneDot} cx="256" cy="40" r="2.5" />
    </>
  );
}

function LocalBoot() {
  return (
    <>
      <ellipse cx="87" cy="46" rx="45" ry="15" />
      <path d="M42 46v52c0 8 20 15 45 15s45-7 45-15V46M42 73c0 8 20 15 45 15s45-7 45-15" />
      <path className={styles.sceneHot} d="M132 77h105m-9-7 9 7-9 7" />
      <rect x="247" y="35" width="119" height="79" rx="5" />
      <path d="M247 53h119" />
      <path className={styles.sceneHot} d="m264 71 9 8-9 8m17 0h14" />
      <text x="315" y="102" textAnchor="middle">
        RUNNING
      </text>
    </>
  );
}

const scenes = [Firmware, Network, Installer, LocalBoot];

export default function BootScene({ index }) {
  const Scene = scenes[index];
  return (
    <svg
      data-boot-scene={index}
      aria-hidden="true"
      className={styles.scene}
      viewBox="0 0 400 148"
      fill="none"
    >
      <path
        className={styles.sceneGrid}
        d="M0 24h400M0 50h400M0 76h400M0 102h400M0 128h400M21 0v148m52 0V0m52 0v148m52 0V0m52 0v148m52 0V0m52 0v148m52 0V0"
      />
      <g key={index} className={styles.sceneDrawing}>
        <Scene />
      </g>
    </svg>
  );
}
