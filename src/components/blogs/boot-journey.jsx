import { useState } from 'react';
import styles from '@/styles/editorial.module.css';
import BootScene from './boot-scene';

const steps = [
  {
    name: 'Power on',
    owner: 'Firmware',
    question: 'How do I start?',
    result: 'Chooses the network as the boot source.',
    check: 'Did it try the network at all?',
    icon: 'M0-12v12m-8-8a12 12 0 1 0 16 0',
  },
  {
    name: 'Find a route',
    owner: 'Network',
    question: 'How do I connect?',
    result: 'Receives network settings and learns where to fetch a boot program.',
    check: 'Did it get an address and learn what to fetch?',
    icon: 'M0-11v9m-11 10V1h22v7M-15 8h8v6h-8Zm22 0h8v6H7Z',
  },
  {
    name: 'Start setup',
    owner: 'Boot program',
    question: 'What do I run?',
    result: 'Loads the installation environment and hands off control.',
    check: 'Did the installer actually start?',
    icon: 'm-12-8 12-6 12 6-12 6Zm0 0v16l12 6 12-6V-8M0-2v16',
  },
  {
    name: 'Boot the OS',
    owner: 'Local system',
    question: 'Can I run on my own?',
    result: 'Reboots into the system written to disk in this example.',
    check: 'Did it start from disk, or return to setup?',
    icon: 'M-14-10h28v20h-28Zm5 5 6 5-6 5m9 0h8',
  },
];
const positions = [58, 178, 298, 418];

export default function BootJourney() {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  return (
    <figure className={styles.journey} aria-labelledby="boot-journey-title">
      <figcaption id="boot-journey-title">
        <strong>From power-on to a working OS</strong>
      </figcaption>
      <svg aria-hidden="true" className={styles.route} viewBox="0 0 476 94" fill="none">
        <path className={styles.routeLine} d="M58 66h360" />
        <path
          className={styles.routeTravelled}
          d="M58 66h360"
          pathLength="1"
          style={{ strokeDashoffset: 1 - index / 3 }}
        />
        {steps.map(({ name, icon }, i) => (
          <g
            key={name}
            transform={`translate(${positions[i]} 32)`}
            className={i === index ? styles.currentNode : styles.routeNode}
          >
            <path d={icon} />
            <circle cx="0" cy="34" r="3" />
          </g>
        ))}
        <circle
          r="6"
          cy="66"
          cx="0"
          className={styles.routeSignal}
          style={{ transform: `translateX(${positions[index]}px)` }}
        />
      </svg>
      <div className={styles.journeySteps} role="group" aria-label="Boot stages">
        {steps.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === index}
            aria-controls="boot-stage-detail"
            onClick={() => setIndex(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={styles.stageNavigation}>
        <span>
          Stage {index + 1} of {steps.length}
        </span>
        <button type="button" onClick={() => setIndex((current) => (current + 1) % steps.length)}>
          {index === steps.length - 1 ? 'Restart' : 'Next stage'}
        </button>
      </div>
      <div className={styles.stagePanel}>
        <BootScene index={index} />
        <div
          className={styles.stageDetail}
          id="boot-stage-detail"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className={styles.stageOwner}>{step.owner} has control</span>
          <strong>{step.question}</strong>
          <span className={styles.stageResult}>{step.result}</span>
          <span className={styles.stageCheck}>
            <b>Check</b> {step.check}
          </span>
        </div>
      </div>
    </figure>
  );
}
