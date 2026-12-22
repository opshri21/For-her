import {
  TOTAL_FRAMES,
  YOUTUBE_TRACK_ID,
  HERO_CAPTIONS,
  EDITORIAL_PREFACE,
  EDITORIAL_PASSAGES,
  computeHeroFrameIndex,
  createWishState,
  blowOutCandle,
  relightCandle,
} from './birthday-logic.js';
import { YouTubeBackgroundPlayer } from './youtube-audio.js';

/* =============================================================
   BACKGROUND AUDIO: SWING LYNN INSTRUMENTAL (YOUTUBE AUTOPLAY)
   ============================================================= */
const soundBtn = document.getElementById('sound-btn');
const soundBtnText = document.getElementById('sound-btn-text');

function updateSoundButtonUI({ playing, awaitingGesture, unavailable }) {
  if (soundBtn) {
    soundBtn.classList.toggle('is-playing', Boolean(playing));
    soundBtn.setAttribute('aria-pressed', String(Boolean(playing)));
    if (unavailable) {
      soundBtn.setAttribute('data-audio-state', 'unavailable');
    } else if (playing) {
      soundBtn.setAttribute('data-audio-state', 'playing');
    } else if (awaitingGesture) {
      soundBtn.setAttribute('data-audio-state', 'awaiting-touch');
    } else {
      soundBtn.setAttribute('data-audio-state', 'paused');
    }
  }
  if (soundBtnText) {
    if (playing) {
      soundBtnText.textContent = 'Swing Lynn';
    } else if (awaitingGesture) {
      soundBtnText.textContent = 'Tap Anywhere';
    } else {
      soundBtnText.textContent = 'Sound Off';
    }
  }
}

const bgAudio = new YouTubeBackgroundPlayer(YOUTUBE_TRACK_ID, updateSoundButtonUI);
bgAudio.init();

if (soundBtn) {
  soundBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    bgAudio.toggle();
  });
}

/* =============================================================
   SMOOTH SCROLL (LENIS + GSAP SCROLLTRIGGER) & PROGRESS BAR
   ============================================================= */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;

if (window.gsap && window.ScrollTrigger) {
  window.gsap.registerPlugin(window.ScrollTrigger);
}

if (!prefersReducedMotion && !isTouchDevice && window.Lenis && window.gsap && window.ScrollTrigger) {
  try {
    const lenis = new window.Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  } catch (err) {
    console.warn('Lenis initialization skipped:', err);
  }
}

const progressBar = document.getElementById('scroll-progress-bar');
function updateScrollProgress() {
  if (!progressBar) return;
  const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = totalScroll > 0 ? window.scrollY / totalScroll : 0;
  progressBar.style.transform = `scaleY(${Math.min(1, Math.max(0, progress))})`;
}
window.addEventListener('scroll', updateScrollProgress, { passive: true });
updateScrollProgress();

/* =============================================================
   DESKTOP-ONLY CURSOR
   ============================================================= */
const cursorDot = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');

if (!isTouchDevice && cursorDot && cursorRing) {
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;

  window.addEventListener(
    'mousemove',
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursorDot.style.left = `${mouseX}px`;
      cursorDot.style.top = `${mouseY}px`;
    },
    { passive: true }
  );

  function updateCursor() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;
    cursorRing.style.left = `${ringX}px`;
    cursorRing.style.top = `${ringY}px`;
    requestAnimationFrame(updateCursor);
  }
  updateCursor();
}

/* =============================================================
   HERO ROSE CANVAS SCRUBBER & SYNCHRONIZED CAPTIONS
   ============================================================= */
const heroCanvas = document.getElementById('hero-canvas');
const heroCtx = heroCanvas ? heroCanvas.getContext('2d', { alpha: false }) : null;
const loaderFill = document.getElementById('loader-fill');
const loaderPercent = document.getElementById('loader-percent');
const initialLoader = document.getElementById('initial-loader');

const frames = new Array(TOTAL_FRAMES + 1);
let currentRenderedIndex = 1;
let targetRenderIndex = 1;
let canvasRafPending = false;

function getFramePath(idx) {
  return `frames/frame_${String(idx).padStart(4, '0')}.jpg`;
}

function findClosestLoadedFrame(target) {
  for (let offset = 1; offset <= TOTAL_FRAMES; offset++) {
    const left = target - offset;
    if (left >= 1 && frames[left]?.complete && frames[left].naturalWidth > 0) {
      return frames[left];
    }
    const right = target + offset;
    if (right <= TOTAL_FRAMES && frames[right]?.complete && frames[right].naturalWidth > 0) {
      return frames[right];
    }
  }
  return null;
}

function renderFrame(index) {
  if (!heroCanvas || !heroCtx) return;
  currentRenderedIndex = index;
  let img = frames[index];
  if (!img || !img.complete || img.naturalWidth === 0) {
    img = findClosestLoadedFrame(index);
  }
  if (!img) return;

  const cw = heroCanvas.width;
  const ch = heroCanvas.height;
  if (!cw || !ch) return;

  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const isPortrait = ch > cw;
  const ratio = isPortrait
    ? Math.max(cw / imgW, (ch * 0.68) / imgH)
    : Math.max(cw / imgW, ch / imgH);

  const drawW = imgW * ratio;
  const drawH = imgH * ratio;
  const shiftX = (cw - drawW) / 2;
  const shiftY = (ch - drawH) / 2;

  heroCtx.fillStyle = '#060204';
  heroCtx.fillRect(0, 0, cw, ch);
  heroCtx.imageSmoothingEnabled = true;
  heroCtx.imageSmoothingQuality = 'high';
  heroCtx.drawImage(img, shiftX, shiftY, drawW, drawH);
}

function requestFrameRender(index) {
  targetRenderIndex = index;
  if (!canvasRafPending) {
    canvasRafPending = true;
    requestAnimationFrame(() => {
      renderFrame(targetRenderIndex);
      canvasRafPending = false;
    });
  }
}

function resizeHeroCanvas() {
  if (!heroCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  heroCanvas.width = Math.round(window.innerWidth * dpr);
  heroCanvas.height = Math.round(window.innerHeight * dpr);
  renderFrame(currentRenderedIndex);
}
window.addEventListener('resize', resizeHeroCanvas, { passive: true });

function loadSingleFrame(i) {
  if (frames[i]) return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      frames[i] = img;
      if (currentRenderedIndex === i) {
        requestFrameRender(i);
      }
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = getFramePath(i);
  });
}

function dismissLoader() {
  if (initialLoader) {
    initialLoader.classList.add('loaded');
    initialLoader.setAttribute('aria-hidden', 'true');
  }
}

async function startProgressivePreload() {
  resizeHeroCanvas();

  const skipPreloader = new URLSearchParams(window.location.search).get('autostart') === '1';
  if (skipPreloader) {
    dismissLoader();
  }

  const initialCount = 24;
  let initialLoaded = 0;
  const initialBatch = [];
  for (let i = 1; i <= initialCount; i++) {
    initialBatch.push(
      loadSingleFrame(i).then(() => {
        initialLoaded++;
        const pct = Math.min(100, Math.round((initialLoaded / initialCount) * 100));
        if (loaderFill) loaderFill.style.width = `${pct}%`;
        if (loaderPercent) loaderPercent.textContent = `${pct}%`;
        if (i === 1) renderFrame(1);
      })
    );
  }
  await Promise.all(initialBatch);
  renderFrame(1);

  if (!skipPreloader) {
    window.setTimeout(dismissLoader, 240);
  }

  const keyframeBatch = [];
  for (let i = 30; i <= TOTAL_FRAMES; i += 10) {
    keyframeBatch.push(loadSingleFrame(i));
  }
  await Promise.all(keyframeBatch);

  const secondaryBatch = [];
  for (let i = 35; i <= TOTAL_FRAMES; i += 10) {
    secondaryBatch.push(loadSingleFrame(i));
  }
  await Promise.all(secondaryBatch);

  const CHUNK_SIZE = 12;
  for (let i = initialCount + 1; i <= TOTAL_FRAMES; i += CHUNK_SIZE) {
    const chunk = [];
    for (let j = i; j < i + CHUNK_SIZE && j <= TOTAL_FRAMES; j++) {
      if (!frames[j]) {
        chunk.push(loadSingleFrame(j));
      }
    }
    if (chunk.length > 0) {
      await Promise.all(chunk);
      await new Promise((r) => setTimeout(r, 16));
    }
  }
}

startProgressivePreload();

function applyTextRange(element, progress, start, end, isOpeningTitle = false) {
  if (!element) return;
  if (isOpeningTitle && progress <= 0.08) {
    element.style.opacity = '1';
    element.style.transform = 'translate3d(0, 0, 0)';
    return;
  }
  if (isOpeningTitle && progress > 0.08 && progress <= end) {
    const fadeOut = 1 - (progress - 0.08) / (end - 0.08);
    element.style.opacity = String(Math.max(0, fadeOut));
    element.style.transform = `translate3d(0, ${(1 - fadeOut) * -16}px, 0)`;
    return;
  }
  if (progress < start || progress > end) {
    element.style.opacity = '0';
    element.style.transform = 'translate3d(0, 24px, 0)';
    return;
  }
  const local = (progress - start) / (end - start);
  const factor = Math.sin(local * Math.PI);
  const translateY = (1 - factor) * 20;
  element.style.opacity = String(factor);
  element.style.transform = `translate3d(0, ${translateY}px, 0)`;
}

function updateHeroByProgress(progress) {
  const targetFrame = computeHeroFrameIndex(progress, TOTAL_FRAMES);
  requestFrameRender(targetFrame);

  for (const caption of HERO_CAPTIONS) {
    const el = document.getElementById(caption.id);
    applyTextRange(el, progress, caption.start, caption.end, caption.id === 'hero-text-1');
  }
}

updateHeroByProgress(0);

if (window.ScrollTrigger) {
  window.ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      updateHeroByProgress(Math.max(0.05, self.progress));
    },
  });
} else {
  const heroEl = document.getElementById('hero');
  window.addEventListener(
    'scroll',
    () => {
      if (!heroEl) return;
      const rect = heroEl.getBoundingClientRect();
      const maxScroll = heroEl.offsetHeight - window.innerHeight;
      const p = maxScroll > 0 ? Math.min(1, Math.max(0, -rect.top / maxScroll)) : 0;
      updateHeroByProgress(Math.max(0.05, p));
    },
    { passive: true }
  );
}

/* =============================================================
   EDITORIAL LETTER & PHILOSOPHICAL PASSAGES FOR AFEEZA
   ============================================================= */
const letterStream = document.getElementById('letter-stream');

if (letterStream) {
  const fragment = document.createDocumentFragment();

  const prefaceEl = document.createElement('section');
  prefaceEl.className = 'letter-preface reveal-block';
  prefaceEl.innerHTML = `
    <p class="letter-eyebrow">${EDITORIAL_PREFACE.eyebrow}</p>
    <h2 class="letter-main-title">${EDITORIAL_PREFACE.heading}</h2>
    <div class="editorial-rule" aria-hidden="true"></div>
    <p class="letter-lead">${EDITORIAL_PREFACE.leadParagraph}</p>
  `;
  fragment.appendChild(prefaceEl);

  EDITORIAL_PASSAGES.forEach((item, index) => {
    if (item.type === 'pullquote') {
      const figure = document.createElement('figure');
      figure.className = 'editorial-pullquote reveal-block';
      figure.setAttribute('data-testid', `pullquote-${index}`);
      figure.innerHTML = `
        <div class="pullquote-rule" aria-hidden="true"></div>
        <blockquote>“${item.quote}”</blockquote>
        <div class="pullquote-rule" aria-hidden="true"></div>
      `;
      fragment.appendChild(figure);
    } else {
      const section = document.createElement('article');
      section.className = 'editorial-chapter reveal-block';
      section.setAttribute('data-testid', `chapter-${item.roman}`);

      const marker = document.createElement('div');
      marker.className = 'chapter-roman';
      marker.textContent = item.roman;

      const title = document.createElement('h3');
      title.className = 'chapter-title';
      title.textContent = item.title;

      section.appendChild(marker);
      section.appendChild(title);

      item.paragraphs.forEach((text) => {
        const p = document.createElement('p');
        p.className = 'chapter-prose';
        p.textContent = text;
        section.appendChild(p);
      });

      fragment.appendChild(section);
    }
  });

  letterStream.appendChild(fragment);

  const revealBlocks = Array.from(letterStream.querySelectorAll('.reveal-block'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            const idx = revealBlocks.indexOf(entry.target);
            for (let i = 0; i <= idx; i++) {
              revealBlocks[i].classList.add('is-visible');
              observer.unobserve(revealBlocks[i]);
            }
          }
        });
      },
      { threshold: 0.08, rootMargin: '140px 0px 80px 0px' }
    );
    revealBlocks.forEach((block) => observer.observe(block));
  } else {
    revealBlocks.forEach((block) => block.classList.add('is-visible'));
  }
}

/* =============================================================
   MAKE A WISH CANDLE & CHRISTMAS FINALE
   ============================================================= */
let wishState = createWishState(true);

const candleTrigger = document.getElementById('candle-trigger');
const wishActionBtn = document.getElementById('wish-action-btn');
const finaleCard = document.getElementById('finale-card');
const finaleKicker = document.getElementById('finale-kicker');
const finaleHeading = document.getElementById('finale-heading');
const finaleSubtext = document.getElementById('finale-subtext');

function fireBirthdayConfetti() {
  if (typeof window.confetti !== 'function' || prefersReducedMotion) return;
  const colors = ['#7a1128', '#c9a675', '#f5ece6', '#d94b68', '#fceade'];

  window.confetti({
    particleCount: 110,
    spread: 85,
    origin: { y: 0.62 },
    colors,
  });

  window.setTimeout(() => {
    window.confetti({
      particleCount: 75,
      angle: 60,
      spread: 65,
      origin: { x: 0.08, y: 0.72 },
      colors,
    });
    window.confetti({
      particleCount: 75,
      angle: 120,
      spread: 65,
      origin: { x: 0.92, y: 0.72 },
      colors,
    });
  }, 240);
}

function sendWishNotification() {
  try {
    fetch('/api/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: '🎂🎄 Afeeza blew out her birthday candle on BLOOM!',
        embeds: [
          {
            title: 'Birthday & Christmas Wish Made',
            description: 'Afeeza celebrated her birthday & Christmas page.',
            color: 13214325,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    }).catch(() => {});
  } catch {
    // Ignore optional webhook failure
  }
}

function syncFinaleUI() {
  const lit = wishState.candleLit;
  if (finaleCard) {
    finaleCard.setAttribute('data-candle', lit ? 'lit' : 'blown');
    finaleCard.classList.toggle('is-celebrated', !lit);
  }
  if (candleTrigger) {
    candleTrigger.setAttribute('aria-pressed', String(!lit));
    candleTrigger.setAttribute(
      'aria-label',
      lit ? 'Tap candle to blow it out and make a wish' : 'Candle blown out — tap to light again'
    );
  }
  if (finaleKicker) {
    finaleKicker.textContent = lit ? 'Make a Birthday Wish' : 'Forever & Always';
  }
  if (finaleHeading) {
    finaleHeading.textContent = lit
      ? 'Close your eyes, Afeeza, and make a wish.'
      : 'Happy Birthday & Merry Christmas, Afeeza.';
  }
  if (finaleSubtext) {
    finaleSubtext.textContent = lit
      ? 'Tap below to blow out your candle before we step into this new year together.'
      : 'Nobody can ever take your place. May every prayer you hold find you softly—until my last breath, always yours.';
  }
  if (wishActionBtn) {
    wishActionBtn.textContent = lit ? 'Blow Out Candle' : 'Light Candle Again';
  }
}

function handleCandleInteraction() {
  bgAudio.unlockWithSound();
  if (wishState.candleLit) {
    wishState = blowOutCandle(wishState);
    syncFinaleUI();
    fireBirthdayConfetti();
    sendWishNotification();
  } else {
    wishState = relightCandle(wishState);
    syncFinaleUI();
  }
}

if (candleTrigger) {
  candleTrigger.addEventListener('click', handleCandleInteraction);
}
if (wishActionBtn) {
  wishActionBtn.addEventListener('click', handleCandleInteraction);
}

syncFinaleUI();

window.addEventListener('load', () => {
  if (window.ScrollTrigger) {
    window.ScrollTrigger.refresh();
  }
});
