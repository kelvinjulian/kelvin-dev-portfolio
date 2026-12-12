import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initHeroMotion(reducedMotion: boolean): void {
  const statEls = document.querySelectorAll<HTMLElement>('.stat-n[data-count]');

  if (reducedMotion) {
    statEls.forEach((el) => {
      const target = el.dataset.count ?? '0';
      const suffix = el.dataset.suffix ?? '';
      el.textContent = `${target}${suffix}`;
    });
    return;
  }

  // 1. Prepare SVG stroke-dashoffset for decorative lines
  const decoPaths = document.querySelectorAll<SVGGeometryElement>('.deco-draw');
  decoPaths.forEach((path) => {
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
  });

  // 2. Hero Load Timeline (keep text opacity 1 immediately for instant FCP/LCP; animate crisp motion)
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  tl.from('[data-hero-title] .line-inner', {
    yPercent: 95,
    duration: 0.75,
    stagger: 0.07,
    ease: 'power4.out',
    clearProps: 'transform',
  })
    .from(
      '[data-hero-use]',
      {
        scale: 0.94,
        duration: 0.5,
        ease: 'back.out(1.6)',
        clearProps: 'transform',
      },
      '-=0.4'
    )
    .from(
      '[data-hero-lead], [data-hero-cta]',
      {
        y: 16,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      },
      '-=0.45'
    )
    .from(
      '.dev-slot',
      {
        y: 34,
        opacity: 0,
        duration: 0.85,
        stagger: 0.08,
        ease: 'expo.out',
        clearProps: 'opacity',
      },
      0.08
    )
    .to(
      decoPaths,
      {
        strokeDashoffset: 0,
        duration: 1.2,
        stagger: 0.1,
        ease: 'power2.inOut',
      },
      0.12
    )
    .from(
      '.deco-node',
      {
        scale: 0,
        transformOrigin: 'center center',
        duration: 0.4,
        stagger: 0.1,
        ease: 'back.out(1.8)',
        clearProps: 'transform',
      },
      0.6
    );

  // 3. Hero Scroll Parallax on device slots & backdrop shapes
  const parallaxItems = document.querySelectorAll<HTMLElement>('.stage [data-parallax]');
  parallaxItems.forEach((el) => {
    const speed = Number(el.dataset.parallax ?? '0.2');
    gsap.to(el, {
      y: () => -90 * speed,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-wrap',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  });

  // 4. Stats count-up when visible
  const statsBar = document.getElementById('hero-stats');
  if (statsBar && statEls.length > 0) {
    ScrollTrigger.create({
      trigger: statsBar,
      start: 'top 96%',
      once: true,
      onEnter: () => {
        statEls.forEach((el) => {
          const target = Number(el.dataset.count ?? '0');
          const suffix = el.dataset.suffix ?? '';
          const counter = { val: 0 };
          gsap.to(counter, {
            val: target,
            duration: 1.1,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent = `${Math.round(counter.val)}${suffix}`;
            },
          });
        });
      },
    });
  }

  // 5. Magnetic "SEE MY WORK" circle button
  const magneticBtn = document.querySelector<HTMLElement>('[data-magnetic]');
  if (magneticBtn && window.matchMedia('(pointer: fine)').matches) {
    magneticBtn.addEventListener('mousemove', (e) => {
      const rect = magneticBtn.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      const maxPull = 12;
      const pullX = Math.max(-maxPull, Math.min(maxPull, relX * 0.28));
      const pullY = Math.max(-maxPull, Math.min(maxPull, relY * 0.28));
      gsap.to(magneticBtn, {
        x: pullX,
        y: pullY,
        duration: 0.3,
        ease: 'power2.out',
      });
    });

    magneticBtn.addEventListener('mouseleave', () => {
      gsap.to(magneticBtn, {
        x: 0,
        y: 0,
        duration: 0.55,
        ease: 'elastic.out(1, 0.45)',
      });
    });
  }
}
