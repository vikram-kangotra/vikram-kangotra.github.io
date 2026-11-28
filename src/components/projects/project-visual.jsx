import styles from '@/styles/project-drawing.module.css';

function Compiler() {
  return (
    <>
      <path d="M135 69h36l12-14h54l12 14h36" />
      <rect x="45" y="38" width="90" height="62" rx="4" />
      <rect x="285" y="38" width="90" height="62" rx="4" />
      <path
        className={styles.accent}
        d="m76 60-10 9 10 9m28-18 10 9-10 9m-10-24-8 28m220-26h38m-38 13h49m-49 13h31m-164-29 12-14h54l12 14-12 14h-54Z"
      />
      <text x="90" y="124">
        SOURCE
      </text>
      <text x="210" y="124">
        LOWER
      </text>
      <text x="330" y="124">
        LLVM IR
      </text>
    </>
  );
}

function Network() {
  return (
    <>
      <path d="M91 70h125m0 0 107-34M216 70l107 34m-107-34V25m0 45v45" strokeDasharray="4 5" />
      <path className={styles.accent} d="M91 70h125l107 34" />
      <circle cx="91" cy="70" r="15" />
      <circle cx="216" cy="70" r="20" />
      <circle cx="216" cy="25" r="5" />
      <circle cx="216" cy="115" r="5" />
      <circle cx="323" cy="36" r="10" />
      <circle className={styles.accent} cx="323" cy="104" r="13" />
      <rect className={styles.ping} x="133" y="65" width="12" height="10" rx="1" />
      <text x="91" y="117">
        PACKET
      </text>
      <text x="334" y="132">
        DECODE
      </text>
    </>
  );
}

function OperatingSystem() {
  return (
    <>
      <path d="m143 95 67-22 67 22-67 23Zm0 0v9l67 24 67-24v-9M210 118v10" />
      <path d="m149 67 61-21 61 21-61 20Zm0 0v8l61 22 61-22v-8M210 87v10" />
      <path
        className={styles.accent}
        d="m158 40 52-18 52 18-52 18Zm17 0 35-11 35 11-35 11Zm87 0 24-13h37m-52 40 23-5h34m-51 33 20 4h35"
      />
      <text x="354" y="31">
        WASM
      </text>
      <text x="361" y="66">
        KERNEL
      </text>
      <text x="369" y="103">
        MACHINE
      </text>
    </>
  );
}

function Library() {
  return (
    <>
      <path d="M75 93 122 52h89l-47 41Zm0 0v13h89l47-41V52M164 93v13m-67-34h90m-83 10 47-40m-19 46 47-40m-75 32h87M211 66h35m54 0h44" />
      <rect x="246" y="48" width="54" height="36" rx="4" />
      <circle cx="348" cy="66" r="7" />
      <path className={styles.accent} d="m118 78 20-17h27l-20 17Zm97-12h24m25 6 5-10 6 14 5-9h10" />
      <text x="128" y="129">
        TENSORS
      </text>
      <text x="282" y="111">
        AUTOGRAD
      </text>
    </>
  );
}

function Sudoku() {
  return (
    <>
      <path d="M92 23h108v108H92Zm36 0v108m36-108v108M92 59h108M92 95h108" />
      <path d="M232 76h36m-8-8 8 8-8 8" />
      <rect className={styles.accent} x="128" y="59" width="36" height="36" rx="2" />
      <text x="110" y="45">
        4
      </text>
      <text x="182" y="82">
        2
      </text>
      <text x="110" y="117">
        7
      </text>
      <text className={styles.accentText} x="146" y="82">
        6
      </text>
      <text x="333" y="68">
        RULE OUT
      </text>
      <text x="333" y="86">
        THE REST
      </text>
    </>
  );
}

function Engine() {
  return (
    <>
      <rect x="53" y="51" width="80" height="40" rx="4" />
      <path d="M133 71h35m0-37v74m0-74h22m-22 37h22m-22 37h22m79-74h23v74h-23m0-37h66" />
      <rect x="190" y="21" width="79" height="26" rx="2" />
      <rect x="190" y="58" width="79" height="26" rx="2" />
      <rect x="190" y="95" width="79" height="26" rx="2" />
      <circle className={styles.accent} cx="353" cy="71" r="17" />
      <path className={styles.accent} d="m346 71 5 5 9-10" />
      <text x="93" y="75">
        ENTITY
      </text>
      <text x="229" y="39">
        MODEL
      </text>
      <text x="229" y="76">
        STATE
      </text>
      <text x="229" y="113">
        DATA
      </text>
      <text x="353" y="118">
        SYSTEM
      </text>
    </>
  );
}

const drawings = {
  compiler: Compiler,
  network: Network,
  os: OperatingSystem,
  library: Library,
  sudoku: Sudoku,
  engine: Engine,
};

export default function ProjectVisual({ visual }) {
  const Drawing = drawings[visual] || Compiler;
  return (
    <div className={styles.field} aria-hidden="true">
      <svg viewBox="0 0 420 150" className={styles.drawing} fill="none">
        <Drawing />
      </svg>
    </div>
  );
}
