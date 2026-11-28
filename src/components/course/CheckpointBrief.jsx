import { useId } from 'react';
import CodeBlock from './CodeBlock';
import styles from './checkpoint-brief.module.css';

function Inline({ text }) { return <>{text.split(/(`[^`]+`)/g).map((part, index) => part.startsWith('`') ? <code key={index}>{part.slice(1, -1)}</code> : part)}</>; }
function State({ rows, label }) {
  if (!rows.length) return null;
  return <div className={styles.state}><h4>{label}</h4><dl>{rows.map((row, index) => <div key={`${row.label}-${index}`}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl></div>;
}

export default function CheckpointBrief({ brief, headingRef, total, status, interfaceCode, children }) {
  const id = useId();
  if (!brief) return null;
  return <section className={styles.brief} aria-labelledby={`${id}-title`} data-checkpoint-brief>
    <header className={styles.heading}>
      <h2 id={`${id}-title`} ref={headingRef} tabIndex={-1}>{brief.title}</h2>
      <p className={styles.goal}>{brief.goal}</p>
      <ul className={styles.meta} aria-label="Checkpoint details">
        <li>Checkpoint {brief.number} of {total}</li>
        {status && <li className={styles.status}>{status}</li>}
        {brief.caseCount > 0 && <li>{brief.caseCount} {brief.caseCount === 1 ? 'test case' : 'test cases'}</li>}
      </ul>
    </header>
    {children}
    <div className={styles.body}>
      <h3>1. Where to work</h3><p>{brief.startingPoint}</p><ul className={styles.files}>{brief.files.map(path => <li key={path}><code>{path}</code></li>)}</ul>
      <h3>2. What to implement</h3><ol className={styles.tasks}>{brief.tasks.map((task, index) => <li key={index}><Inline text={task} /></li>)}</ol>
      {brief.learningGoal && <details className={styles.details}><summary>How this uses the lesson</summary><p><Inline text={brief.learningGoal} /></p><p><Inline text={brief.connection} /></p></details>}
      <h3>3. Given state and expected result</h3><p>{brief.supplied}</p>
      {brief.suppliedInterfaces && <State rows={brief.suppliedInterfaces} label="Supplied API: already implemented by the test harness" />}
      {brief.example && <div className={styles.example}><div><strong>Given</strong><p>{brief.example.input}</p></div><div><strong>Expected behavior</strong><p>{brief.example.result}</p></div></div>}
      <State rows={brief.inputRows} label="Sample state before your instructions begin" />
      {brief.output && <div className={styles.output}><h4>Expected VGA output for the sample</h4><pre>{brief.output}</pre></div>}
      <State rows={brief.expectedRows} label="Machine state after your code finishes (sample)" />
      {brief.scaffold && <details className={styles.details}><summary>What the assembly lab already supplies</summary><p>{brief.scaffold}</p></details>}
      {interfaceCode && <details className={styles.details} open><summary>Function interface: start here</summary><CodeBlock code={interfaceCode} /></details>}
      {brief.contract && <details className={styles.details}><summary>Exact requirements used by the tests</summary><p>{brief.contract}</p></details>}
      <h3>4. How to finish</h3><ol className={styles.tasks}>{brief.finish.map((item, index) => <li key={index}>{item}</li>)}</ol>
      {brief.scope && <details className={styles.details}><summary>What you have checked, and what comes later</summary><p>{brief.scope}</p></details>}
      <p className={styles.help}>Stuck? Use Check in the workspace for hints or Peek at answer. Comparing an answer never overwrites your files or marks the checkpoint complete.</p>
    </div>
  </section>;
}
