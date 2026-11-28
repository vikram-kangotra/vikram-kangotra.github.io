/* eslint-env es6 */
import { useEffect } from 'react';
import styles from '@/styles/workbench.module.css';

const clamp = (value) => Math.min(1, Math.max(0, value));

export default function ScrollStory({ storyRef }) {
  useEffect(() => {
    const story = storyRef.current;
    if (!story) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const targets = [...story.querySelectorAll('[data-scroll-reveal]')];
    const revealed = new WeakSet();
    const active = new Set();
    let observer;
    let resize;
    let frame = 0;

    function update() {
      frame = 0;
      const { clientHeight, scrollHeight } = document.documentElement;
      const scrollable = scrollHeight - clientHeight;
      const y = window.scrollY;
      const progress = scrollable > 0 ? clamp(y / scrollable) : 0;
      story.style.setProperty('--story-progress', progress);
    }

    function queueUpdate() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    function stop() {
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
      window.cancelAnimationFrame(frame);
      frame = 0;
      observer?.disconnect();
      resize?.disconnect();
      for (const animation of active) animation.cancel();
      active.clear();
      story.style.removeProperty('--story-progress');
    }

    function configure() {
      stop();
      if (motion.matches) return;

      window.addEventListener('scroll', queueUpdate, { passive: true });
      window.addEventListener('resize', queueUpdate);
      if ('ResizeObserver' in window) {
        resize = new ResizeObserver(queueUpdate);
        resize.observe(story);
      }
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
          (entries) => {
            for (const { target, isIntersecting } of entries) {
              if (!isIntersecting || revealed.has(target)) continue;
              revealed.add(target);
              observer.unobserve(target);
              if (!target.animate || target.contains(document.activeElement)) continue;
              const animation = target.animate(
                [
                  { opacity: 0.6, transform: 'translateY(18px)' },
                  { opacity: 1, transform: 'translateY(0)' },
                ],
                { duration: 580, easing: 'cubic-bezier(.22,1,.36,1)' }
              );
              active.add(animation);
              animation.onfinish = animation.oncancel = () => active.delete(animation);
            }
          },
          { threshold: 0.12 }
        );
        targets.forEach((target) => {
          if (!revealed.has(target)) observer.observe(target);
        });
      }
      queueUpdate();
    }

    configure();
    motion.addEventListener('change', configure);
    return () => {
      motion.removeEventListener('change', configure);
      stop();
    };
  }, [storyRef]);

  return <div className={styles.scrollSignal} aria-hidden="true" />;
}
