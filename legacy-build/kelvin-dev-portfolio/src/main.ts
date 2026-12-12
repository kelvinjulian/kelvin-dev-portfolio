import '@fontsource/inter/latin-300.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-500-italic.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/source-serif-4/latin-600.css';
import './styles/tokens.css';
import './styles/hero.css';
import './styles/sections.css';
import { initMotion } from './motion/setup';
import { initHeroMotion } from './motion/heroMotion';
import { initSectionMotion } from './motion/sectionMotion';

function setupStageScaling(): void {
  const wrap = document.getElementById('stage-wrap');
  const stage = document.getElementById('stage');
  if (!wrap || !stage) return;

  const fit = () => {
    const w = wrap.clientWidth;
    if (w > 0) {
      stage.style.setProperty('--s', (w / 906).toFixed(4));
    }
  };

  fit();
  window.addEventListener('resize', fit);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(fit).observe(wrap);
  }
}

function setupMobileDrawer(): void {
  const toggleBtn = document.getElementById('menu-toggle');
  const closeBtn = document.getElementById('menu-close');
  const drawer = document.getElementById('mobile-drawer');
  if (!toggleBtn || !closeBtn || !drawer) return;

  const setOpen = (open: boolean) => {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    drawer.inert = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      closeBtn.focus();
    } else {
      toggleBtn.focus();
    }
  };

  toggleBtn.addEventListener('click', () => setOpen(true));
  closeBtn.addEventListener('click', () => setOpen(false));
  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      setOpen(false);
    }
  });
}

setupStageScaling();
setupMobileDrawer();

const { reducedMotion } = initMotion();
initHeroMotion(reducedMotion);
initSectionMotion(reducedMotion);
