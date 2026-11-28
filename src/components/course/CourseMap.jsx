import Link from 'next/link';
import {
  FiBox,
  FiCode,
  FiCpu,
  FiDatabase,
  FiHardDrive,
  FiLayers,
  FiTerminal,
} from 'react-icons/fi';
import styles from './course-overview.module.css';

const marks = {
  'x86 Assembly': FiCode,
  Foundations: FiCpu,
  Memory: FiLayers,
  Processes: FiBox,
  Storage: FiHardDrive,
  Userland: FiTerminal,
  Beyond: FiDatabase,
};

export default function CourseMap({ groups, activePhase, onSelect, total }) {
  return (
    <nav id="course-map" className={styles.courseMap} aria-label="Course map">
      <div className={styles.mapIntro}>
        <p className={styles.mapKicker}>Course map</p>
        <p>Pick a subject to narrow the library.</p>
        <Link
          prefetch={false}
          shallow
          scroll={false}
          href="/learn/os"
          aria-current={activePhase === 'all' ? 'true' : undefined}
          onClick={onSelect('all')}
        >
          All {total} chapters
        </Link>
      </div>
      <ol className={styles.mapTrack}>
        {groups.map(({ phase, key, label, chapters, complete }) => {
          const Mark = marks[phase] || FiCode;
          return (
            <li key={phase}>
              <Link
                prefetch={false}
                shallow
                scroll={false}
                href={{ pathname: '/learn/os', query: { subject: key } }}
                aria-current={activePhase === phase ? 'true' : undefined}
                onClick={onSelect(phase)}
              >
                <span className={styles.mapNode} aria-hidden="true">
                  <Mark />
                </span>
                <strong>{label}</strong>
                <span className={styles.mapCount}>
                  {complete
                    ? `${complete}/${chapters.length} complete`
                    : `${chapters.length} ${chapters.length === 1 ? 'chapter' : 'chapters'}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className={styles.mapHint}>Scroll across to see all subjects.</p>
    </nav>
  );
}
