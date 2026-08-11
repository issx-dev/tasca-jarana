import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
root.classList.remove('no-js');
root.classList.add('js');

let activeMedia: ReturnType<typeof gsap.matchMedia> | null = null;
let refreshListener: (() => void) | null = null;

const destroyScenes = () => {
  activeMedia?.revert();
  activeMedia = null;

  if (refreshListener) {
    window.removeEventListener('load', refreshListener);
    refreshListener = null;
  }

  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
};

const setupLenis = () => {
  const lenis = new Lenis({
    duration: 1.05,
    easing: (value) => Math.min(1, 1.001 - Math.pow(2, -10 * value)),
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1,
  });

  const onScroll = () => ScrollTrigger.update();
  const onTick = (time: number) => lenis.raf(time * 1000);
  const anchorCleanups: Array<() => void> = [];

  lenis.on('scroll', onScroll);
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;

    const target = document.querySelector(href);
    if (!target) return;

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      lenis.scrollTo(target as HTMLElement, { offset: -70 });
      window.history.pushState(null, '', href);
    };

    anchor.addEventListener('click', onClick);
    anchorCleanups.push(() => anchor.removeEventListener('click', onClick));
  });

  return () => {
    anchorCleanups.forEach((cleanup) => cleanup());
    lenis.off('scroll', onScroll);
    gsap.ticker.remove(onTick);
    lenis.destroy();
  };
};

const reveal = (
  element: HTMLElement | null,
  from: gsap.TweenVars,
  to: gsap.TweenVars,
  trigger: HTMLElement | null = element,
) => {
  if (!element || !trigger) return;

  gsap.fromTo(element, from, {
    ...to,
    scrollTrigger: {
      trigger,
      start: 'top 82%',
      toggleActions: 'play none none none',
      once: true,
    },
  });
};

const setupHero = (isDesktop: boolean) => {
  const heroScroll = document.querySelector<HTMLElement>('[data-hero-scroll]');
  const heroStage = document.querySelector<HTMLElement>('[data-hero-stage]');
  const doorBg = document.querySelector<HTMLElement>('[data-door-bg]');
  const doorLeft = document.querySelector<HTMLElement>('[data-door-left]');
  const doorRight = document.querySelector<HTMLElement>('[data-door-right]');
  const ambient = document.querySelector<HTMLElement>('[data-door-ambient]');
  const cue = document.querySelector<HTMLElement>('[data-hero-cue]');
  const copy = document.querySelector<HTMLElement>('[data-hero-copy]');

  if (!heroScroll || !heroStage || !doorLeft || !doorRight) return;

  gsap.set(doorLeft, { transformOrigin: 'left center', rotateY: 0, opacity: 1 });
  gsap.set(doorRight, { transformOrigin: 'right center', rotateY: 0, opacity: 1 });

  if (isDesktop) {
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: heroScroll,
        pin: heroStage,
        start: 'top top',
        end: '+=95%',
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    timeline
      .to(cue, { autoAlpha: 0, y: 10, ease: 'none' }, 0)
      .to(doorLeft, { rotateY: -78, ease: 'none' }, 0.12)
      .to(doorRight, { rotateY: 78, ease: 'none' }, 0.12)
      .to(doorBg, { scale: 1.08, ease: 'none' }, 0.12)
      .to(ambient, { opacity: 0.72, ease: 'none' }, 0.2);

    reveal(copy, { autoAlpha: 0, y: 42 }, { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out' });
    return;
  }

  const mobileDoorTrigger = {
    trigger: heroStage,
    start: 'top top',
    end: 'bottom top',
    scrub: 0.45,
    invalidateOnRefresh: true,
  };

  gsap.to(doorLeft, { rotateY: -62, ease: 'none', scrollTrigger: mobileDoorTrigger });
  gsap.to(doorRight, { rotateY: 62, ease: 'none', scrollTrigger: mobileDoorTrigger });
  gsap.to(doorBg, { scale: 1.04, ease: 'none', scrollTrigger: mobileDoorTrigger });
  gsap.to(ambient, { opacity: 0.76, ease: 'none', scrollTrigger: mobileDoorTrigger });

  reveal(copy, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' });
};

const setupAbout = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#about');
  const media = document.querySelector<HTMLElement>('[data-about-media]');
  const detail = document.querySelector<HTMLElement>('[data-about-detail]');
  const content = document.querySelector<HTMLElement>('[data-about-content]');

  reveal(
    media,
    { autoAlpha: 0, x: isDesktop ? -42 : 0, y: isDesktop ? 0 : 24 },
    { autoAlpha: 1, x: 0, y: 0, duration: 0.8, ease: 'power3.out' },
    section,
  );
  reveal(
    content,
    { autoAlpha: 0, x: isDesktop ? 42 : 0, y: isDesktop ? 0 : 20 },
    { autoAlpha: 1, x: 0, y: 0, duration: 0.8, ease: 'power3.out', delay: isDesktop ? 0.08 : 0 },
    section,
  );

  if (isDesktop && detail) {
    gsap.to(detail, {
      yPercent: -10,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });
  }
};

const setupMenu = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#menu');
  const featured = gsap.utils.toArray<HTMLElement>('[data-menu-featured] .featured-dish');
  const categories = gsap.utils.toArray<HTMLElement>('[data-menu-categories] .menu-category');

  featured.forEach((dish, index) => {
    const from = isDesktop
      ? { autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' }
      : { autoAlpha: 0, y: 24 };
    const to = isDesktop
      ? { autoAlpha: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'power3.out', delay: index * 0.08 }
      : { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out', delay: index * 0.05 };

    reveal(dish, from, to, section);
  });

  categories.forEach((category, index) => {
    reveal(
      category,
      { autoAlpha: 0, x: isDesktop ? 34 : 0, y: isDesktop ? 0 : 18 },
      { autoAlpha: 1, x: 0, y: 0, duration: 0.7, ease: 'power3.out', delay: index * 0.05 },
      category,
    );
  });
};

const setupGallery = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#gallery');
  const figures = gsap.utils.toArray<HTMLElement>('[data-gallery-figure]');

  figures.forEach((figure, index) => {
    const isLead = figure.classList.contains('gallery-lead');
    const image = figure.querySelector<HTMLElement>('[data-gallery-media] img');

    if (isLead) {
      reveal(
        figure,
        { autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' },
        { autoAlpha: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.85, ease: 'power3.out' },
        section,
      );
    } else {
      reveal(
        figure,
        { autoAlpha: 0, x: isDesktop ? 28 : 0, y: isDesktop ? 0 : 18 },
        { autoAlpha: 1, x: 0, y: 0, duration: 0.65, ease: 'power2.out', delay: index * 0.05 },
        section,
      );
    }

    if (image) {
      gsap.to(image, {
        yPercent: isDesktop ? -8 : -3,
        ease: 'none',
        scrollTrigger: {
          trigger: figure,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    }
  });
};

const setupReserve = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#reserve');
  const copy = document.querySelector<HTMLElement>('[data-reserve-copy]');
  const actions = document.querySelector<HTMLElement>('[data-reserve-actions]');
  const details = document.querySelector<HTMLElement>('[data-reserve-details]');

  reveal(
    copy,
    { autoAlpha: 0, x: isDesktop ? -36 : 0, y: isDesktop ? 0 : 20 },
    { autoAlpha: 1, x: 0, y: 0, duration: 0.7, ease: 'power3.out' },
    section,
  );
  reveal(
    actions,
    { autoAlpha: 0, x: isDesktop ? 36 : 0, y: isDesktop ? 0 : 20 },
    { autoAlpha: 1, x: 0, y: 0, duration: 0.7, ease: 'power3.out', delay: 0.1 },
    section,
  );
  reveal(
    details,
    { autoAlpha: 0, y: 18 },
    { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' },
    details,
  );
};

const setupInfo = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#info');
  const hours = document.querySelector<HTMLElement>('[data-info-hours]');
  const location = document.querySelector<HTMLElement>('[data-info-location]');
  const rows = gsap.utils.toArray<HTMLElement>('[data-info-hours] .hours-row');

  reveal(
    hours,
    { autoAlpha: 0, clipPath: 'inset(0 0 0 100%)' },
    { autoAlpha: 1, clipPath: 'inset(0 0 0 0%)', duration: 0.75, ease: 'power3.out' },
    section,
  );
  reveal(
    location,
    { autoAlpha: 0, x: isDesktop ? 36 : 0, y: isDesktop ? 0 : 20 },
    { autoAlpha: 1, x: 0, y: 0, duration: 0.75, ease: 'power3.out', delay: 0.1 },
    section,
  );

  rows.forEach((row, index) => {
    reveal(
      row,
      { autoAlpha: 0, x: isDesktop ? 20 : 0, y: isDesktop ? 0 : 10 },
      { autoAlpha: 1, x: 0, y: 0, duration: 0.45, ease: 'power2.out', delay: index * 0.04 },
      hours,
    );
  });
};

export const initScrollScenes = () => {
  destroyScenes();

  const media = gsap.matchMedia();
  activeMedia = media;

  media.add(
    {
      desktop: '(min-width: 901px)',
      mobile: '(max-width: 900px)',
      reduced: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const conditions = context.conditions as {
        desktop?: boolean;
        mobile?: boolean;
        reduced?: boolean;
      };
      const isDesktop = Boolean(conditions.desktop);
      const isReduced = Boolean(conditions.reduced);

      if (isReduced) {
        gsap.set('[data-door-left]', { rotateY: -72, transformOrigin: 'left center' });
        gsap.set('[data-door-right]', { rotateY: 72, transformOrigin: 'right center' });
        gsap.set('[data-door-ambient]', { opacity: 0.72 });
        gsap.set('[data-hero-cue] .scroll-line', { animation: 'none' });
        return;
      }

      const cleanups: Array<() => void> = [];
      if (isDesktop) cleanups.push(setupLenis());

      setupHero(isDesktop);
      setupAbout(isDesktop);
      setupMenu(isDesktop);
      setupGallery(isDesktop);
      setupReserve(isDesktop);
      setupInfo(isDesktop);

      return () => cleanups.reverse().forEach((cleanup) => cleanup());
    },
  );

  refreshListener = () => ScrollTrigger.refresh();
  if (document.readyState === 'complete') {
    requestAnimationFrame(refreshListener);
  } else {
    window.addEventListener('load', refreshListener, { once: true });
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initScrollScenes, { once: true });
} else {
  initScrollScenes();
}
