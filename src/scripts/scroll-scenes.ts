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

  document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]').forEach((anchor) => {
    const href = anchor.getAttribute('href');
    if (!href) return;

    const hashIndex = href.indexOf('#');
    if (hashIndex === -1) return;

    const path = href.substring(0, hashIndex);
    const hash = href.substring(hashIndex);
    if (!hash || hash === '#') return;

    const currentPath = window.location.pathname;
    const isCurrentPage =
      !path ||
      path === currentPath ||
      (path === '/' && (currentPath === '/' || currentPath === '' || currentPath === '/index.html'));

    if (isCurrentPage) {
      const target = document.querySelector(hash);
      if (!target) return;

      const onClick = (event: MouseEvent) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        event.preventDefault();
        lenis.scrollTo(target as HTMLElement, { offset: -70 });
        try {
          window.history.pushState(null, '', href);
        } catch {
          // ignore
        }
      };

      anchor.addEventListener('click', onClick);
      anchorCleanups.push(() => anchor.removeEventListener('click', onClick));
    }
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
  const doorFrame = document.querySelector<HTMLElement>('[data-door-frame]');
  const canvas = document.querySelector<HTMLCanvasElement>('[data-door-canvas]');
  const video = document.querySelector<HTMLVideoElement>('[data-door-video]');
  const ambient = document.querySelector<HTMLElement>('[data-door-ambient]');
  const cue = document.querySelector<HTMLElement>('[data-hero-cue]');
  const act1 = document.querySelector<HTMLElement>('[data-hero-act-1]');
  const act3 = document.querySelector<HTMLElement>('[data-hero-act-3]');
  const header = document.querySelector<HTMLElement>('.site-header');

  if (!heroScroll || !heroStage || !canvas) return;

  if (header) {
    gsap.set(header, { autoAlpha: 0, yPercent: -100 });
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const totalFrames = 209;
  const frameImages: Array<HTMLImageElement> = new Array(totalFrames);
  const isFrameLoaded: boolean[] = new Array(totalFrames).fill(false);
  let lastDrawnIndex = -1;

  const getFrameSrc = (idx: number) => {
    const num = String(idx + 1).padStart(3, '0');
    return `/assets/door-frames/frame_${num}.webp`;
  };

  const preloadFrame = (idx: number, onFirstLoad?: () => void): HTMLImageElement => {
    if (frameImages[idx]) return frameImages[idx];

    const img = new Image();
    img.src = getFrameSrc(idx);
    img.onload = () => {
      isFrameLoaded[idx] = true;
      if (onFirstLoad) onFirstLoad();
    };
    frameImages[idx] = img;
    return img;
  };

  const getNearestLoadedFrameIndex = (targetIdx: number): number => {
    if (isFrameLoaded[targetIdx]) return targetIdx;
    for (let offset = 1; offset < totalFrames; offset++) {
      const prev = targetIdx - offset;
      if (prev >= 0 && isFrameLoaded[prev]) return prev;
      const next = targetIdx + offset;
      if (next < totalFrames && isFrameLoaded[next]) return next;
    }
    return -1;
  };

  const doorSequence = { frame: 0 };

  const render = () => {
    const targetIdx = Math.min(totalFrames - 1, Math.max(0, Math.round(doorSequence.frame)));
    const drawIdx = isFrameLoaded[targetIdx] ? targetIdx : getNearestLoadedFrameIndex(targetIdx);

    if (drawIdx >= 0) {
      const img = frameImages[drawIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        lastDrawnIndex = drawIdx;
        return;
      }
    }

    if (video && video.duration) {
      const progress = doorSequence.frame / (totalFrames - 1);
      video.currentTime = progress * video.duration;
      if (video.readyState >= 2) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
    }
  };

  // Immediate frame 1 preload and render
  preloadFrame(0, () => {
    if (lastDrawnIndex === -1) render();
  });
  if (frameImages[0]?.complete) {
    render();
  }

  // Preload keyframe milestones
  preloadFrame(totalFrames - 1);
  for (let i = 0; i < totalFrames; i += 8) {
    preloadFrame(i);
  }

  // Progressively preload all remaining frames
  const loadRemainingFrames = () => {
    let currentIdx = 0;
    const batchSize = 8;

    const loadNextBatch = () => {
      let loadedInBatch = 0;
      while (currentIdx < totalFrames && loadedInBatch < batchSize) {
        if (!frameImages[currentIdx]) {
          preloadFrame(currentIdx);
          loadedInBatch++;
        }
        currentIdx++;
      }
      if (currentIdx < totalFrames) {
        if ('requestIdleCallback' in window) {
          window.requestIdleCallback(() => loadNextBatch(), { timeout: 1000 });
        } else {
          setTimeout(loadNextBatch, 30);
        }
      }
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => loadNextBatch(), { timeout: 500 });
    } else {
      setTimeout(loadNextBatch, 50);
    }
  };

  loadRemainingFrames();

  const pinDistance = isDesktop ? window.innerHeight * 2.2 : window.innerHeight * 1.8;

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: heroScroll,
      pin: heroStage,
      start: 'top top',
      end: () => `+=${Math.round(pinDistance)}`,
      scrub: isDesktop ? 0.35 : 0.25,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  // Timeline orchestration
  timeline
    // 1. Scrub door sequence from frame 0 to 208
    .to(
      doorSequence,
      {
        frame: totalFrames - 1,
        ease: 'none',
        duration: 1,
        onUpdate: render,
      },
      0,
    )
    // 2. Act 1 fades and zooms slightly as doors unlock
    .to(
      act1,
      {
        autoAlpha: 0,
        y: isDesktop ? -30 : -20,
        scale: 1.04,
        ease: 'power1.inOut',
        duration: 0.28,
      },
      0.06,
    )
    // 3. Scroll cue fades immediately
    .to(cue, { autoAlpha: 0, y: 12, duration: 0.12 }, 0)
    // 4. Subtle camera scale
    .to(doorFrame, { scale: isDesktop ? 1.05 : 1.02, ease: 'none', duration: 1 }, 0)
    // 5. Ambient glow adjust
    .to(ambient, { opacity: 0.85, ease: 'none', duration: 0.6 }, 0.25)
    // 6. Header drops down and fades in as doors swing open
    .fromTo(
      header,
      { autoAlpha: 0, yPercent: -100 },
      {
        autoAlpha: 1,
        yPercent: 0,
        ease: 'power2.out',
        duration: 0.22,
      },
      0.24,
    )
    // 7. Act 3 (Welcome inside) settles into focus
    .fromTo(
      act3,
      { autoAlpha: 0, y: isDesktop ? 40 : 25, scale: 0.95 },
      {
        autoAlpha: 1,
        yPercent: 0,
        scale: 1,
        ease: 'power2.out',
        duration: 0.35,
      },
      0.55,
    );
};

const setupAbout = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#about');
  const media = document.querySelector<HTMLElement>('[data-about-media]');
  const detail = document.querySelector<HTMLElement>('[data-about-detail]');
  const content = document.querySelector<HTMLElement>('[data-about-content]');

  reveal(
    media,
    { autoAlpha: 0, y: isDesktop ? 30 : 20 },
    { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' },
    section,
  );
  reveal(
    content,
    { autoAlpha: 0, y: isDesktop ? 30 : 20 },
    { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: isDesktop ? 0.08 : 0 },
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
  const items = gsap.utils.toArray<HTMLElement>('[data-blackboard] [data-dish-item]');

  items.forEach((item, index) => {
    const from = { autoAlpha: 0, y: isDesktop ? 20 : 14 };
    const to = {
      autoAlpha: 1,
      y: 0,
      duration: 0.5,
      ease: 'power2.out',
      delay: index * 0.04,
    };

    reveal(item, from, to, section);
  });
};

const setupGallery = (isDesktop: boolean) => {
  const section = document.querySelector<HTMLElement>('#gallery');
  const figures = gsap.utils.toArray<HTMLElement>('[data-gallery-figure]');

  figures.forEach((figure, index) => {
    const image = figure.querySelector<HTMLElement>('[data-gallery-media] img');

    reveal(
      figure,
      { autoAlpha: 0, y: isDesktop ? 24 : 16 },
      { autoAlpha: 1, y: 0, duration: 0.65, ease: 'power2.out', delay: index * 0.05 },
      section,
    );

    if (isDesktop && image) {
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
    { autoAlpha: 0, y: isDesktop ? 28 : 20 },
    { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' },
    section,
  );
  reveal(
    actions,
    { autoAlpha: 0, y: isDesktop ? 28 : 20 },
    { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', delay: 0.1 },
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
    { autoAlpha: 0, y: isDesktop ? 28 : 20 },
    { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out' },
    section,
  );
  reveal(
    location,
    { autoAlpha: 0, y: isDesktop ? 28 : 20 },
    { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out', delay: 0.1 },
    section,
  );

  rows.forEach((row, index) => {
    reveal(
      row,
      { autoAlpha: 0, y: isDesktop ? 16 : 10 },
      { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out', delay: index * 0.03 },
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
        const canvas = document.querySelector<HTMLCanvasElement>('[data-door-canvas]');
        if (canvas) {
          const ctx = canvas.getContext('2d');
          const lastImg = new Image();
          lastImg.src = '/assets/door-frames/frame_209.webp';
          const renderStatic = () => {
            if (ctx && lastImg.complete && lastImg.naturalWidth > 0) {
              canvas.width = lastImg.naturalWidth;
              canvas.height = lastImg.naturalHeight;
              ctx.drawImage(lastImg, 0, 0, canvas.width, canvas.height);
            }
          };
          if (lastImg.complete) {
            renderStatic();
          } else {
            lastImg.onload = renderStatic;
          }
        }
        gsap.set('[data-door-ambient]', { opacity: 0.72 });
        gsap.set('[data-hero-cue] .scroll-line', { animation: 'none' });
        gsap.set('.site-header', { autoAlpha: 1, yPercent: 0 });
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
