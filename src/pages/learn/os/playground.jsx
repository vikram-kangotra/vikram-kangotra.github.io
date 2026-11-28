import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { FiArrowLeft } from 'react-icons/fi';
import { SEO } from '@/components/ui';
import CourseShell from '@/components/course/CourseShell';
import BootMachine from '@/components/course/BootMachine';
import { loadPlayground } from '@/course/playground';
import styles from '@/components/course/playground.module.css';

export default function Playground() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!router.isReady) return;
    setWorkspace(null); setError('');
    try { setWorkspace(loadPlayground(router.query.workspace)); }
    catch (caught) { setError(caught.message); }
  }, [router.isReady, router.query.workspace]);

  const isCopy = workspace && workspace.id !== 'main';

  return <CourseShell immersive context="Playground">
    <SEO title="x86 Playground: OS from Scratch" description="Write assembly and C, manage your project files, run a real x86 machine, and download your compiled binary. An independent workspace for experimenting." path="/learn/os/playground" />
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}><h1>{isCopy ? workspace.title : 'x86 playground'}</h1>{isCopy && <p>Independent playground copy</p>}</div>
        {isCopy && <Link className={styles.back} href="/learn/os/playground"><FiArrowLeft aria-hidden="true" /> My scratchpad</Link>}
      </header>
      {error ? <div className={styles.message} role="alert"><h2>Workspace unavailable</h2><p>{error}</p><Link href="/learn/os/playground">Open my scratchpad</Link></div>
        : workspace ? <div className={styles.workspace}><h2 className={styles.srOnly}>Project workspace</h2><BootMachine key={workspace.id} chapterSlug={`playground-${workspace.id}`} playground={workspace} /></div>
          : <div className={`${styles.workspace} ${styles.message}`} role="status">Opening your saved workspace…</div>}
      <footer className={styles.footer}>Playground files stay separate from course drafts. Export your project to keep a backup.</footer>
    </div>
  </CourseShell>;
}
Playground.coursePage = true;
