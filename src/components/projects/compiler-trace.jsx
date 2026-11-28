import { useEffect, useState } from 'react';
import styles from '@/styles/compiler-trace.module.css';

const stages = [
  {
    name: 'Source',
    detail: 'The input is a function with one argument.',
    code: 'fn scale(x) {\n  (x + 2) * 3\n}',
  },
  {
    name: 'Syntax tree',
    detail: 'The compiler recognizes addition inside multiplication.',
    code: 'Multiply\n  ├─ Add(x, 2)\n  └─ Integer(3)',
  },
  {
    name: 'LLVM IR',
    detail: 'Each operation becomes a separate instruction.',
    code: '%sum = add i32 %x, 2\n%result = mul i32 %sum, 3\nret i32 %result',
  },
];

export default function CompilerTrace() {
  const [stage, setStage] = useState(0);
  const [running, setRunning] = useState(false);
  const last = stages.length - 1;
  const current = stages[stage];

  useEffect(() => {
    if (!running) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => {
      if (!motion.matches) return;
      setStage(last);
      setRunning(false);
    };
    finish();
    motion.addEventListener('change', finish);
    const timer = window.setTimeout(() => {
      setStage(stage + 1);
      if (stage + 1 === last) setRunning(false);
    }, 620);
    return () => {
      window.clearTimeout(timer);
      motion.removeEventListener('change', finish);
    };
  }, [last, running, stage]);

  function runTrace() {
    if (running) {
      setRunning(false);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStage(last);
      return;
    }
    setStage(0);
    setRunning(true);
  }

  return (
    <section className={styles.feature} aria-labelledby="compiler-trace-title">
      <header className={styles.featureHeader}>
        <h2 id="compiler-trace-title">Follow one expression</h2>
        <button type="button" className={styles.run} onClick={runTrace}>
          {running ? 'Stop trace' : 'Run trace'}
        </button>
      </header>
      <div className={styles.diagram}>
        <div className={styles.track} role="group" aria-label="Compiler stages">
          <span aria-hidden="true" className={styles.progress} style={{ '--step': stage }} />
          {stages.map(({ name }, index) => (
            <button
              type="button"
              className={styles.stage}
              key={name}
              aria-pressed={index === stage}
              aria-controls="compiler-trace-output"
              onClick={() => {
                setRunning(false);
                setStage(index);
              }}
            >
              <span>{name}</span>
            </button>
          ))}
        </div>
        <div
          className={styles.traceOutput}
          id="compiler-trace-output"
          aria-live="polite"
          aria-atomic="true"
        >
          <p className={styles.traceCaption} key={current.name}>
            <strong>{current.name}</strong>
            <span>{current.detail}</span>
          </p>
          <pre>
            <code>{current.code}</code>
          </pre>
        </div>
      </div>
      <div className={styles.featureFooter}>
        <span>Illustrative compiler trace</span>
      </div>
    </section>
  );
}
