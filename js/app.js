/* ============================================
   CHAUDHARY FRUIT COMPANY — APP.JS
   Scroll-driven canvas + GSAP animations
   ============================================ */

(function () {
  "use strict";

  // ---- CONFIG ----
  const FRAME_COUNT = 121;
  const FRAME_EXT = "jpg";
  const FRAME_PATH = "frames/frame_";
  const FRAME_SPEED = 2.0;
  const IMAGE_SCALE = 1.0;
  const MARQUEE_ENTER = 0.44;
  const MARQUEE_LEAVE = 0.90;
  const OVERLAY_ENTER = 0.52;
  const OVERLAY_LEAVE = 0.68;

  // ---- ELEMENTS ----
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderPercent = document.getElementById("loader-percent");
  const canvasWrap = document.getElementById("canvas-wrap");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const darkOverlay = document.getElementById("dark-overlay");
  const marqueeWrap = document.getElementById("marquee");
  const marqueeText = marqueeWrap ? marqueeWrap.querySelector(".marquee-text") : null;
  const heroSection = document.querySelector(".hero-standalone");
  const scrollContainer = document.getElementById("scroll-container");

  // ---- STATE ----
  const frames = new Array(FRAME_COUNT).fill(null);
  let loadedCount = 0;
  let currentFrame = 0;
  let dpr = window.devicePixelRatio || 1;

  // ============================================
  // CANVAS RESIZE — physical pixels, explicit CSS size
  // ============================================
  function resizeCanvas() {
    dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    drawFrame(currentFrame);
  }
  window.addEventListener("resize", resizeCanvas);

  // ============================================
  // FRAME DRAW — physical pixel cover, no gaps
  // ============================================
  function drawFrame(index) {
    const img = frames[index];
    if (!img) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const cw = canvas.width;   // physical pixels
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // ============================================
  // FRAME PRELOADER — TWO PHASE
  // ============================================
  function loadFrame(i) {
    return new Promise((resolve) => {
      const img = new Image();
      const padded = String(i + 1).padStart(4, "0");
      img.src = `${FRAME_PATH}${padded}.${FRAME_EXT}`;
      img.onload = () => {
        frames[i] = img;
        loadedCount++;
        const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
        loaderBar.style.width = pct + "%";
        loaderPercent.textContent = pct + "%";
        resolve();
      };
      img.onerror = () => { loadedCount++; resolve(); };
    });
  }

  function preload() {
    return new Promise((resolve) => {
      // Phase 1: first 10 frames fast
      const phase1 = Array.from({ length: 10 }, (_, i) => loadFrame(i));
      Promise.all(phase1).then(() => {
        resizeCanvas();
        drawFrame(0);
        // Phase 2: remaining frames in background
        const phase2 = Array.from({ length: FRAME_COUNT - 10 }, (_, i) => loadFrame(i + 10));
        Promise.all(phase2).then(resolve);
      });
    });
  }

  // ============================================
  // INIT LENIS
  // ============================================
  function initLenis() {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    return lenis;
  }

  // ============================================
  // HERO TRANSITION — CIRCLE WIPE
  // ============================================
  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        // Hero fades out quickly
        if (heroSection) {
          heroSection.style.opacity = Math.max(0, 1 - p * 18);
        }
        // Canvas reveals via circle
        const wipeProgress = Math.min(1, Math.max(0, (p - 0.01) / 0.07));
        const radius = wipeProgress * 80;
        canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
      },
    });
  }

  // ============================================
  // FRAME SCROLL BINDING
  // ============================================
  function initFrameScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
        const index = Math.min(
          Math.floor(accelerated * FRAME_COUNT),
          FRAME_COUNT - 1
        );
        if (index !== currentFrame) {
          currentFrame = index;
          requestAnimationFrame(() => drawFrame(currentFrame));
        }
      },
    });
  }

  // ============================================
  // DARK OVERLAY
  // ============================================
  function initDarkOverlay() {
    const fadeRange = 0.035;
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;
        if (p >= OVERLAY_ENTER - fadeRange && p <= OVERLAY_ENTER) {
          opacity = (p - (OVERLAY_ENTER - fadeRange)) / fadeRange;
        } else if (p > OVERLAY_ENTER && p < OVERLAY_LEAVE) {
          opacity = 0.9;
        } else if (p >= OVERLAY_LEAVE && p <= OVERLAY_LEAVE + fadeRange) {
          opacity = 0.9 * (1 - (p - OVERLAY_LEAVE) / fadeRange);
        }
        darkOverlay.style.opacity = opacity;
      },
    });
  }

  // ============================================
  // MARQUEE
  // ============================================
  function initMarquee() {
    if (!marqueeText) return;
    gsap.to(marqueeText, {
      xPercent: -25,
      ease: "none",
      scrollTrigger: {
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
      },
    });
    const fadeRange = 0.04;
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;
        if (p >= MARQUEE_ENTER && p <= MARQUEE_ENTER + fadeRange) {
          opacity = (p - MARQUEE_ENTER) / fadeRange;
        } else if (p > MARQUEE_ENTER + fadeRange && p < MARQUEE_LEAVE - fadeRange) {
          opacity = 1;
        } else if (p >= MARQUEE_LEAVE - fadeRange && p <= MARQUEE_LEAVE) {
          opacity = 1 - (p - (MARQUEE_LEAVE - fadeRange)) / fadeRange;
        }
        marqueeWrap.style.opacity = opacity;
      },
    });
  }

  // ============================================
  // SECTION ANIMATIONS
  // ============================================
  function positionSection(section, enterPct, leavePct) {
    const totalH = scrollContainer.offsetHeight;
    const midPct = (enterPct + leavePct) / 2 / 100;
    const midPx = midPct * totalH;
    section.style.top = midPx + "px";
    section.style.transform = "translateY(-50%)";
  }

  function setupSectionAnimation(section) {
    const type = section.dataset.animation;
    const persist = section.dataset.persist === "true";
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;

    const enterPct = parseFloat(section.dataset.enter);
    const leavePct = parseFloat(section.dataset.leave);
    positionSection(section, enterPct, leavePct);

    const children = section.querySelectorAll(
      ".section-label, .hero-word, .section-heading, .section-body, .section-note, " +
      ".section-cta, .stat, .reason-item, .fruit-list li, .testimonial, " +
      ".contact-block, .cta-final-heading, .cta-final-sub, .cta-buttons, " +
      ".footer-bottom"
    );

    const tl = gsap.timeline({ paused: true });

    switch (type) {
      case "fade-up":
        tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-left":
        tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-right":
        tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "scale-up":
        tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out" });
        break;
      case "rotate-in":
        tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" });
        break;
      case "stagger-up":
        tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" });
        break;
      case "clip-reveal":
        tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.15, duration: 1.2, ease: "power4.inOut" });
        break;
      default:
        tl.from(children, { opacity: 0, stagger: 0.1, duration: 0.8, ease: "power2.out" });
    }

    let isVisible = false;
    const fadeRange = 0.03;

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: false,
      onUpdate: (self) => {
        const p = self.progress;
        const inRange = p >= enter - fadeRange && (persist ? true : p <= leave + fadeRange);

        if (inRange && !isVisible) {
          isVisible = true;
          section.classList.add("visible");
          tl.play();
        } else if (!inRange && isVisible && !persist) {
          isVisible = false;
          section.classList.remove("visible");
          tl.reverse();
        }
      },
    });
  }

  // ============================================
  // COUNTER ANIMATIONS
  // ============================================
  function initCounters() {
    document.querySelectorAll(".stat-number").forEach((el) => {
      const target = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0");
      const section = el.closest(".scroll-section");

      ScrollTrigger.create({
        trigger: section,
        start: () => {
          const totalH = scrollContainer.offsetHeight;
          const enterPct = parseFloat(section.dataset.enter) / 100;
          return `${enterPct * totalH}px top`;
        },
        scroller: null,
        once: true,
        onEnter: () => {
          gsap.to(el, {
            textContent: target,
            duration: 2.2,
            ease: "power1.out",
            snap: { textContent: decimals === 0 ? 1 : 0.01 },
            onUpdate: function () {
              const val = parseFloat(el.textContent);
              if (decimals === 0) {
                el.textContent = Math.round(val).toLocaleString();
              } else {
                el.textContent = val.toFixed(decimals);
              }
            },
          });
        },
      });
    });
  }

  // ============================================
  // COUNTER — SIMPLER APPROACH (scroll-progress based)
  // ============================================
  function initCountersSimple() {
    const counters = document.querySelectorAll(".stat-number");
    const section = document.querySelector(".section-stats");
    if (!section) return;

    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    let animated = false;

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const p = self.progress;
        if (p >= enter && !animated) {
          animated = true;
          counters.forEach((el) => {
            const target = parseFloat(el.dataset.value);
            const decimals = parseInt(el.dataset.decimals || "0");
            gsap.to({ val: 0 }, {
              val: target,
              duration: 2.2,
              ease: "power1.out",
              onUpdate: function () {
                const v = this.targets()[0].val;
                el.textContent = decimals === 0
                  ? Math.round(v).toLocaleString()
                  : v.toFixed(decimals);
              },
            });
          });
        } else if (p < enter - 0.05) {
          animated = false;
          counters.forEach((el) => {
            el.textContent = "0";
          });
        }
      },
    });
  }

  // ============================================
  // HERO WORD ANIMATION (on load)
  // ============================================
  function animateHero() {
    const words = document.querySelectorAll(".hero-word");
    const label = document.querySelector(".hero-standalone .section-label");
    const tagline = document.querySelector(".hero-tagline");
    const cta = document.querySelector(".hero-cta");
    const scroll = document.querySelector(".hero-scroll-indicator");

    gsap.from([label], { y: 30, opacity: 0, duration: 0.8, ease: "power3.out", delay: 0.3 });
    gsap.from(words, { y: 80, opacity: 0, stagger: 0.15, duration: 1.1, ease: "power3.out", delay: 0.5 });
    gsap.from([tagline, cta], { y: 30, opacity: 0, stagger: 0.1, duration: 0.8, ease: "power2.out", delay: 1.0 });
    gsap.from(scroll, { opacity: 0, duration: 0.8, delay: 1.5 });
  }

  // ============================================
  // HEADER BLEND
  // ============================================
  function initHeader() {
    const header = document.querySelector(".site-header");
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const p = self.progress;
        if (p > 0.05) {
          header.style.background = "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 100%)";
        } else {
          header.style.background = "transparent";
        }
      },
    });
  }

  // ============================================
  // REPOSITION SECTIONS ON RESIZE
  // ============================================
  function repositionSections() {
    document.querySelectorAll(".scroll-section").forEach((section) => {
      if (!section.dataset.enter || !section.dataset.leave) return;
      positionSection(
        section,
        parseFloat(section.dataset.enter),
        parseFloat(section.dataset.leave)
      );
    });
  }
  window.addEventListener("resize", () => {
    repositionSections();
    ScrollTrigger.refresh();
  });

  // ============================================
  // MAIN INIT
  // ============================================
  function init() {
    gsap.registerPlugin(ScrollTrigger);

    // Init lenis
    initLenis();

    // Setup all scroll sections
    document.querySelectorAll(".scroll-section").forEach(setupSectionAnimation);

    // Core scroll-driven systems
    initHeroTransition();
    initFrameScroll();
    initDarkOverlay();
    initMarquee();
    initCountersSimple();
    initHeader();

    // Animate hero
    animateHero();

    ScrollTrigger.refresh();
  }

  // ============================================
  // BOOT — LOAD THEN INIT
  // ============================================
  preload().then(() => {
    // Hide loader
    loader.classList.add("hidden");
    resizeCanvas();
    drawFrame(0);

    // Small delay to ensure DOM is settled
    setTimeout(init, 80);
  });

})();
