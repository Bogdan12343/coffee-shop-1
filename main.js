import { initSideRays } from "../side-rays.js";
import { initLenisWithScrollTrigger } from "../lenis-scroll.js";
import {
  initSiteAnimations,
  gsap,
  Draggable,
  Flip,
  InertiaPlugin,
  Observer,
  ScrollTrigger,
  SplitText
} from "../shared-animations.js";

const MENU_CATALOG = Object.freeze({
  guji: "Ethiopia Guji Pour-Over",
  cortado: "Honey Cinnamon Cortado",
  tonic: "Iced Espresso Yuzu Tonic",
  cardamom: "Cardamom Velvet Oat Latte",
  nyeri: "Kenya Nyeri V60 Flight",
  crema: "Velvet Crema House Double",
  cascara: "Cold Steeped Cascara Spritz",
  "guji-bag": "Guji Lot 14 Whole Bean Bag"
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function waitForFontsWithCap(timeoutMs = 450) {
  if (!document.fonts?.ready) {
    return Promise.resolve();
  }
  return Promise.race([
    document.fonts.ready,
    new Promise((resolve) => {
      window.setTimeout(resolve, timeoutMs);
    })
  ]);
}

function escapeText(str) {
  return String(str).replace(/[&<>"']/g, (ch) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
    return map[ch] || ch;
  });
}

function initCaffeaLumina() {
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = Boolean(reducedMotionQuery.matches);

  let activeFilter = "all";
  let showAllRoasts = false;
  const favorites = new Set();

  // 1. Mount SideRays WebGL2 inside #hero-rays tuned for crisp contrast over #FAF6F0
  const sideRays = initSideRays("#hero-rays", {
    rayColor1: "#FFC46B",
    rayColor2: "#96c8ff",
    origin: "top-right",
    speed: 1.5,
    intensity: 1.65,
    spread: 2.0,
    density: 4.5,
    followMouse: true,
    lightMode: true,
    opacity: 0.72,
    maxDevicePixelRatio: 2
  });

  // 2. Initialize Lenis Smooth Scroll paired with ScrollTrigger
  const lenisHandle = initLenisWithScrollTrigger({
    anchors: true,
    allowNestedScroll: true
  });

  // 3. Initialize shared GSAP animations (ScrollSmoother disabled)
  const siteAnimHandle = initSiteAnimations({
    enableSmoother: false,
    anchorSelector: "a[data-gsap-scroll]",
    scrollOffset: () => 96
  });

  // Prevent Lenis window anchor handler from double-scrolling GSAP ScrollToPlugin links
  const onDocumentBubbleClick = (event) => {
    const gsapAnchor = event.target?.closest?.("a[data-gsap-scroll]");
    if (gsapAnchor) {
      event.stopPropagation();
    }
  };
  document.addEventListener("click", onDocumentBubbleClick);

  // DOM References
  const progressFill = document.getElementById("scroll-progress-fill");
  const primaryNav = document.getElementById("primary-nav");
  const navLinks = Array.from(document.querySelectorAll("[data-nav-section]"));
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");

  const menuGrid = document.getElementById("menu-grid");
  const filterChips = Array.from(document.querySelectorAll("[data-filter]"));
  const menuCards = Array.from(document.querySelectorAll(".menu-card"));
  const menuEmpty = document.getElementById("menu-empty");
  const menuToggleAllBtn = document.getElementById("menu-toggle-all-btn");
  const menuToggleLabel = document.getElementById("menu-toggle-label");
  const savedCountEl = document.getElementById("saved-count");
  const likeInputs = Array.from(document.querySelectorAll(".uv-like__input[data-like-id]"));
  const quickSelectButtons = Array.from(document.querySelectorAll("[data-quick-select]"));

  const heroSection = document.getElementById("hero");
  const flightViewport = document.getElementById("flight-viewport");
  const flightTrack = document.getElementById("flight-track");
  const flightCards = Array.from(document.querySelectorAll(".flight-card"));
  const flightPrevBtn = document.getElementById("flight-prev-btn");
  const flightNextBtn = document.getElementById("flight-next-btn");
  const flightStatus = document.getElementById("flight-status");
  const flightProgressFill = document.getElementById("flight-progress-fill");

  const quickBar = document.getElementById("hero-quick-bar");
  const quickDrink = document.getElementById("quick-drink");
  const quickPrep = document.getElementById("quick-prep");
  const quickSize = document.getElementById("quick-size");

  const starRadios = Array.from(document.querySelectorAll('input[name="guest-rating"]'));
  const ratingLiveLabel = document.getElementById("rating-live-label");
  const guestReviewForm = document.getElementById("guest-review-form");
  const testimonialsGrid = document.getElementById("testimonials-grid");

  const memberForm = document.getElementById("uv-member-form");
  const memberEmail = document.getElementById("club-email");
  const memberStatus = document.getElementById("club-form-status");
  const oauthButtons = Array.from(document.querySelectorAll("[data-oauth-provider]"));

  const drawer = document.getElementById("order-drawer");
  const drawerBackdrop = document.getElementById("drawer-backdrop");
  const drawerScroll = document.getElementById("drawer-scroll");
  const closeDrawerBtn = document.getElementById("close-drawer-btn");
  const savedListEl = document.getElementById("drawer-saved-list");
  const ordPrepSelect = document.getElementById("ord-prep");
  const ordSizeSelect = document.getElementById("ord-size");
  const ordItemSelect = document.getElementById("ord-item");

  const drawerTriggers = [
    document.getElementById("header-order-btn"),
    document.getElementById("cta-order-btn"),
    document.getElementById("footer-order-link")
  ].filter(Boolean);

  let isDrawerOpen = false;
  let previouslyFocusedEl = null;

  // Scroll Progress Bar
  const updateProgressBar = (progress) => {
    if (!progressFill) return;
    progressFill.style.transform = `scaleX(${clamp(Number(progress) || 0, 0, 1)})`;
  };

  lenisHandle.lenis?.on("scroll", ({ progress }) => {
    updateProgressBar(progress);
  });

  // Expanded 8-Product Menu Filtering & Show All Roasts Toggle (animated via GSAP Flip)
  function updateMenuDisplay(animateTransition = false) {
    const shouldFlip = Boolean(animateTransition && !prefersReducedMotion && Flip && menuGrid);
    let prevState = null;

    if (shouldFlip) {
      gsap.killTweensOf(menuCards);
      const visibleNow = menuCards.filter((card) => !card.hidden);
      if (visibleNow.length > 0) {
        gsap.set(visibleNow, { opacity: 1, clearProps: "transform" });
      }
      menuGrid.classList.add("is-flipping");
      prevState = Flip.getState(menuCards);
    }

    let visibleCount = 0;

    for (const card of menuCards) {
      const cat = card.dataset.category;
      const id = card.dataset.itemId;
      const isFeatured = card.dataset.featured === "true";

      let show = false;
      if (activeFilter === "all") {
        show = showAllRoasts || isFeatured;
      } else if (activeFilter === "saved") {
        show = favorites.has(id);
      } else {
        show = cat === activeFilter;
      }

      card.hidden = !show;
      if (show) {
        visibleCount += 1;
      }
    }

    for (const chip of filterChips) {
      chip.setAttribute("aria-pressed", String(chip.dataset.filter === activeFilter));
    }

    if (menuToggleAllBtn && menuToggleLabel) {
      const expanded = activeFilter === "all" && showAllRoasts;
      menuToggleAllBtn.setAttribute("aria-expanded", String(expanded));
      menuToggleLabel.textContent = expanded ? "Show Featured 4" : "Show All Roasts";
    }

    if (menuEmpty) {
      menuEmpty.hidden = visibleCount > 0;
    }

    if (shouldFlip && prevState) {
      for (const card of menuCards) {
        if (!card.hidden) {
          card.style.opacity = "1";
        }
      }
      Flip.from(prevState, {
        duration: 0.55,
        ease: "power3.out",
        stagger: 0.035,
        scale: false,
        prune: true,
        clearProps: "transform,opacity",
        onEnter: (elements) =>
          gsap.fromTo(
            elements,
            { opacity: 0, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.04,
              ease: "power3.out",
              clearProps: "transform,opacity"
            }
          ),
        onComplete: () => {
          menuGrid.classList.remove("is-flipping");
          for (const card of menuCards) {
            if (!card.hidden) {
              gsap.set(card, { clearProps: "opacity,transform" });
            }
          }
          ScrollTrigger.refresh();
        }
      });
    } else {
      menuGrid?.classList.remove("is-flipping");
      for (const card of menuCards) {
        if (!card.hidden) {
          gsap.set(card, { clearProps: "opacity,transform" });
        }
      }
      ScrollTrigger.refresh();
    }
  }

  function syncSavedState() {
    if (savedCountEl) savedCountEl.textContent = String(favorites.size);
    if (savedListEl) {
      if (favorites.size === 0) {
        savedListEl.textContent = "No favorites checked yet — tap any heart on the menu.";
      } else {
        savedListEl.textContent = Array.from(favorites)
          .map((id) => MENU_CATALOG[id] || id)
          .join(" · ");
      }
    }
    if (activeFilter === "saved") {
      updateMenuDisplay(true);
    }
  }

  for (const input of likeInputs) {
    input.addEventListener("change", () => {
      const id = input.dataset.likeId;
      if (!id) return;
      if (input.checked) {
        favorites.add(id);
      } else {
        favorites.delete(id);
      }
      syncSavedState();
    });
  }

  for (const chip of filterChips) {
    chip.addEventListener("click", () => {
      activeFilter = chip.dataset.filter || "all";
      updateMenuDisplay(true);
    });
  }

  menuToggleAllBtn?.addEventListener("click", () => {
    if (activeFilter !== "all") {
      activeFilter = "all";
      showAllRoasts = true;
    } else {
      showAllRoasts = !showAllRoasts;
    }
    updateMenuDisplay(true);
  });

  // Hero Quick-Filter & Order Bar
  quickDrink?.addEventListener("change", () => {
    activeFilter = quickDrink.value || "all";
    updateMenuDisplay(true);
  });

  quickBar?.addEventListener("submit", (event) => {
    event.preventDefault();
    activeFilter = quickDrink?.value || "all";
    updateMenuDisplay(false);
    if (ordPrepSelect && quickPrep) ordPrepSelect.value = quickPrep.value;
    if (ordSizeSelect && quickSize) ordSizeSelect.value = quickSize.value;
    openDrawer(null, event.submitter || quickBar);
  });

  // Card Quick Add Buttons
  for (const btn of quickSelectButtons) {
    btn.addEventListener("click", () => {
      openDrawer(btn.dataset.quickSelect || null, btn);
    });
  }

  // Draggable + InertiaPlugin Interactive Tasting-Flight Slider
  const hasInertia = Boolean(InertiaPlugin);
  let currentFlightX = 0;
  let currentFlightIndex = 0;
  let flightDraggable = null;
  let flightResizeObserver = null;

  function getFlightMetrics() {
    if (!flightViewport || !flightTrack || flightCards.length === 0) {
      return { minX: 0, step: 300, count: 0 };
    }
    const minX = Math.min(0, flightViewport.clientWidth - flightTrack.scrollWidth);
    const cardWidth = flightCards[0]?.offsetWidth || 300;
    const computedGap = parseFloat(window.getComputedStyle(flightTrack).columnGap || window.getComputedStyle(flightTrack).gap || "18");
    const step = cardWidth + (Number.isFinite(computedGap) ? computedGap : 18);
    return { minX, step, count: flightCards.length };
  }

  function getFlightStops() {
    const { minX, step } = getFlightMetrics();
    if (minX >= -1) return [0];
    const stops = [0];
    let nextX = -step;
    while (nextX > minX + 12) {
      stops.push(nextX);
      nextX -= step;
    }
    stops.push(minX);
    return stops;
  }

  function findNearestStopIndex(xVal) {
    const stops = getFlightStops();
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < stops.length; i += 1) {
      const dist = Math.abs(xVal - stops[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return { bestIdx, stops };
  }

  function snapFlightX(xVal) {
    const { bestIdx, stops } = findNearestStopIndex(xVal);
    return stops[bestIdx] ?? 0;
  }

  function syncFlightUI(xVal) {
    const { minX, count } = getFlightMetrics();
    if (count === 0) return;

    currentFlightX = clamp(xVal, minX, 0);
    const { bestIdx, stops } = findNearestStopIndex(currentFlightX);
    currentFlightIndex = bestIdx;

    const progress = minX < 0 ? Math.abs(currentFlightX) / Math.abs(minX) : 1;
    const modeLabel = hasInertia ? "Inertia Drag" : "Drag or Slide";

    if (flightStatus) {
      if (stops.length >= count) {
        flightStatus.textContent = `Sample ${bestIdx + 1} / ${count} · ${modeLabel}`;
      } else {
        flightStatus.textContent = `Slide ${bestIdx + 1} / ${stops.length} · ${count} Samples · ${modeLabel}`;
      }
    }

    if (flightProgressFill) {
      const minScale = 1 / Math.max(1, stops.length);
      const scaleVal = clamp(minScale + progress * (1 - minScale), minScale, 1);
      flightProgressFill.style.transform = `scaleX(${scaleVal})`;
    }

    if (flightPrevBtn) {
      flightPrevBtn.disabled = bestIdx <= 0;
    }
    if (flightNextBtn) {
      flightNextBtn.disabled = bestIdx >= stops.length - 1;
    }
  }

  function moveFlightToIndex(idx, instant = false) {
    if (!flightTrack) return;
    const stops = getFlightStops();
    if (stops.length === 0) return;

    const clampedIdx = clamp(idx, 0, stops.length - 1);
    const targetX = stops[clampedIdx];

    if (instant || prefersReducedMotion) {
      gsap.set(flightTrack, { x: targetX });
      flightDraggable?.update();
      syncFlightUI(targetX);
      return;
    }

    gsap.to(flightTrack, {
      x: targetX,
      duration: 0.65,
      ease: "power3.out",
      overwrite: "auto",
      onUpdate: () => {
        const liveX = Number(gsap.getProperty(flightTrack, "x")) || 0;
        flightDraggable?.update();
        syncFlightUI(liveX);
      },
      onComplete: () => {
        flightDraggable?.update();
        syncFlightUI(targetX);
      }
    });
  }

  if (flightTrack && flightViewport && flightCards.length > 0) {
    syncFlightUI(0);

    if (!prefersReducedMotion && Draggable) {
      flightDraggable = Draggable.create(flightTrack, {
        type: "x",
        bounds: { minX: getFlightMetrics().minX, maxX: 0 },
        edgeResistance: 0.72,
        inertia: hasInertia,
        dragClickables: false,
        allowNativeTouchScrolling: true,
        ...(hasInertia
          ? {
              throwResistance: 1400,
              maxDuration: 0.75,
              minDuration: 0.25,
              snap: { x: (endVal) => snapFlightX(endVal) }
            }
          : {}),
        onPress() {
          gsap.killTweensOf(flightTrack);
          flightTrack.classList.add("is-dragging");
        },
        onDrag() {
          syncFlightUI(this.x);
        },
        onThrowUpdate() {
          syncFlightUI(this.x);
        },
        onRelease() {
          flightTrack.classList.remove("is-dragging");
          if (!hasInertia) {
            const snapped = snapFlightX(this.x);
            gsap.to(flightTrack, {
              x: snapped,
              duration: 0.5,
              ease: "power3.out",
              overwrite: "auto",
              onUpdate: () => {
                flightDraggable?.update();
                syncFlightUI(Number(gsap.getProperty(flightTrack, "x")) || 0);
              },
              onComplete: () => {
                flightDraggable?.update();
                syncFlightUI(snapped);
              }
            });
          } else {
            syncFlightUI(this.x);
          }
        },
        onThrowComplete() {
          syncFlightUI(this.x);
        }
      })[0];
    }

    flightPrevBtn?.addEventListener("click", () => {
      moveFlightToIndex(currentFlightIndex - 1);
    });

    flightNextBtn?.addEventListener("click", () => {
      moveFlightToIndex(currentFlightIndex + 1);
    });

    flightViewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        moveFlightToIndex(currentFlightIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        moveFlightToIndex(currentFlightIndex - 1);
      }
    });

    if (typeof ResizeObserver === "function") {
      flightResizeObserver = new ResizeObserver(() => {
        const { minX } = getFlightMetrics();
        const stops = getFlightStops();
        const snappedX = clamp(stops[clamp(currentFlightIndex, 0, stops.length - 1)] ?? 0, minX, 0);
        gsap.set(flightTrack, { x: snappedX });
        flightDraggable?.applyBounds({ minX, maxX: 0 });
        flightDraggable?.update();
        syncFlightUI(snappedX);
      });
      flightResizeObserver.observe(flightViewport);
    }
  }

  // Uiverse 5-Star Rating Radio + Review Form
  function getSelectedStars() {
    const checked = starRadios.find((r) => r.checked);
    return checked ? Number(checked.value) : 5;
  }

  for (const radio of starRadios) {
    radio.addEventListener("change", () => {
      const val = getSelectedStars();
      if (ratingLiveLabel) {
        ratingLiveLabel.textContent = `${val} / 5 ${val === 1 ? "Star" : "Stars"} Selected`;
      }
    });
  }

  function setFieldError(inputEl, errId, msg) {
    const errEl = document.getElementById(errId);
    if (!inputEl || !errEl) return;
    errEl.textContent = msg;
    if (msg) {
      inputEl.setAttribute("aria-invalid", "true");
    } else {
      inputEl.removeAttribute("aria-invalid");
    }
  }

  guestReviewForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const revName = document.getElementById("rev-name");
    const revNote = document.getElementById("rev-note");
    const revStatus = document.getElementById("rev-form-status");
    if (!revName || !revNote || !revStatus) return;

    const nameVal = revName.value.trim();
    const noteVal = revNote.value.trim();
    let firstInvalid = null;

    if (nameVal.length < 2) {
      setFieldError(revName, "rev-name-error", "Please enter your name.");
      firstInvalid = firstInvalid || revName;
    } else {
      setFieldError(revName, "rev-name-error", "");
    }

    if (noteVal.length < 8) {
      setFieldError(revNote, "rev-note-error", "Share a brief note (at least 8 characters).");
      firstInvalid = firstInvalid || revNote;
    } else {
      setFieldError(revNote, "rev-note-error", "");
    }

    if (firstInvalid) {
      revStatus.textContent = "";
      firstInvalid.focus();
      return;
    }

    const stars = getSelectedStars();
    if (testimonialsGrid) {
      const card = document.createElement("blockquote");
      card.className = "review-card";
      card.innerHTML = `
        <div>
          <div class="review-stars">${stars}.0 / 5.0 · Verified Tasting</div>
          <p class="review-quote">“${escapeText(noteVal)}”</p>
        </div>
        <footer class="review-author">
          <strong>${escapeText(nameVal)}</strong>
          <span>Morning Bar Guest</span>
        </footer>
      `;
      testimonialsGrid.appendChild(card);
    }

    revStatus.textContent = `Thank you, ${nameVal} — your ${stars}-star review was added above.`;
    guestReviewForm.reset();
    const fiveStar = document.getElementById("uv-star-5");
    if (fiveStar) fiveStar.checked = true;
    if (ratingLiveLabel) ratingLiveLabel.textContent = "5 / 5 Stars Selected";
  });

  // Uiverse Member Auth Form (Google + Facebook + Email)
  for (const btn of oauthButtons) {
    btn.addEventListener("click", () => {
      const provider = btn.dataset.oauthProvider || "OAuth";
      if (memberStatus) {
        memberStatus.textContent = `${provider} sign-in preview ready — enter an email below or proceed in app.`;
      }
    });
  }

  memberForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!memberEmail || !memberStatus) return;
    const emailVal = memberEmail.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError(memberEmail, "club-email-error", "Enter a valid email address.");
      memberStatus.textContent = "";
      memberEmail.focus();
      return;
    }
    setFieldError(memberEmail, "club-email-error", "");
    memberStatus.textContent = `Magic club link sent to ${emailVal}.`;
    memberForm.reset();
  });

  // Mobile Menu
  function setMobileNavOpen(open) {
    if (!primaryNav || !mobileMenuBtn) return;
    primaryNav.classList.toggle("is-open", open);
    mobileMenuBtn.setAttribute("aria-expanded", String(open));
  }

  mobileMenuBtn?.addEventListener("click", () => {
    setMobileNavOpen(mobileMenuBtn.getAttribute("aria-expanded") !== "true");
  });

  for (const link of navLinks) {
    link.addEventListener("click", () => setMobileNavOpen(false));
  }

  // Slide-Over Order & Table Drawer
  function openDrawer(selectedItem = null, triggerEl = null) {
    if (!drawer) return;
    if (selectedItem && ordItemSelect) {
      ordItemSelect.value = selectedItem;
    } else if (favorites.size > 0 && ordItemSelect) {
      const firstFav = Array.from(favorites)[0];
      if (MENU_CATALOG[firstFav]) ordItemSelect.value = MENU_CATALOG[firstFav];
    }
    if (isDrawerOpen) return;
    isDrawerOpen = true;
    previouslyFocusedEl = triggerEl || document.activeElement;
    drawer.hidden = false;
    window.requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      closeDrawerBtn?.focus();
    });
    for (const t of drawerTriggers) {
      if (t.tagName === "BUTTON") t.setAttribute("aria-expanded", "true");
    }
  }

  function closeDrawer() {
    if (!drawer || !isDrawerOpen) return;
    isDrawerOpen = false;
    drawer.classList.remove("is-open");
    for (const t of drawerTriggers) {
      if (t.tagName === "BUTTON") t.setAttribute("aria-expanded", "false");
    }
    const hideFn = () => {
      if (!isDrawerOpen) drawer.hidden = true;
    };
    if (prefersReducedMotion) {
      hideFn();
    } else {
      window.setTimeout(hideFn, 340);
    }
    if (previouslyFocusedEl && typeof previouslyFocusedEl.focus === "function") {
      previouslyFocusedEl.focus();
    }
  }

  document.getElementById("header-order-btn")?.addEventListener("click", (e) => openDrawer(null, e.currentTarget));
  document.getElementById("cta-order-btn")?.addEventListener("click", (e) => openDrawer(null, e.currentTarget));
  document.getElementById("footer-order-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    openDrawer(null, e.currentTarget);
  });

  closeDrawerBtn?.addEventListener("click", closeDrawer);
  drawerBackdrop?.addEventListener("click", closeDrawer);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (isDrawerOpen) {
        event.preventDefault();
        closeDrawer();
      } else if (primaryNav?.classList.contains("is-open")) {
        setMobileNavOpen(false);
        mobileMenuBtn?.focus();
      }
    }
  });

  // Drawer Order Form Validation
  const drawerOrderForm = document.getElementById("drawer-order-form");
  const ordName = document.getElementById("ord-name");
  const ordEmail = document.getElementById("ord-email");
  const ordStatus = document.getElementById("ord-form-status");

  drawerOrderForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!ordName || !ordEmail || !ordStatus) return;

    const nameVal = ordName.value.trim();
    const emailVal = ordEmail.value.trim();
    let firstInvalid = null;

    if (nameVal.length < 2) {
      setFieldError(ordName, "ord-name-error", "Please enter your name.");
      firstInvalid = firstInvalid || ordName;
    } else {
      setFieldError(ordName, "ord-name-error", "");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError(ordEmail, "ord-email-error", "Enter a valid email address.");
      firstInvalid = firstInvalid || ordEmail;
    } else {
      setFieldError(ordEmail, "ord-email-error", "");
    }

    if (firstInvalid) {
      ordStatus.textContent = "";
      firstInvalid.focus();
      return;
    }

    const prep = ordPrepSelect?.value || "10:00 AM";
    const size = ordSizeSelect?.value || "2 Cups";
    const item = ordItemSelect?.value || "Ethiopia Guji Pour-Over";

    ordStatus.textContent = `Order confirmed for ${nameVal}: ${item} (${size} · ${prep}).`;
    drawerOrderForm.reset();
    drawerScroll?.scrollTo?.({ top: drawerScroll.scrollHeight, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  // GSAP SplitText, ScrollTrigger & Observer Choreography
  const splitInstances = [];
  let gsapContext = null;
  let gestureObserver = null;
  let heroScrollProgress = 0;

  const rayMoodProxy = {
    intensityDelta: 0,
    tiltOffset: 0,
    glow: 0.55,
    spread: 2.0
  };

  function syncHeroRays() {
    if (prefersReducedMotion) return;
    const baseIntensity = 1.65 * (1 - heroScrollProgress * 0.25);
    const baseTilt = heroScrollProgress * 0.2;
    sideRays.updateOptions({
      intensity: clamp(baseIntensity + rayMoodProxy.intensityDelta, 0.75, 2.2),
      tilt: clamp(baseTilt + rayMoodProxy.tiltOffset, -0.5, 0.5),
      glow: clamp(rayMoodProxy.glow, 0.35, 0.85),
      spread: clamp(rayMoodProxy.spread, 1.6, 2.3)
    });
  }

  waitForFontsWithCap(450).then(() => {
    gsapContext = gsap.context(() => {
      // Active section nav tracking (drives Underline Slide-In)
      for (const link of navLinks) {
        const secId = link.dataset.navSection;
        const secEl = secId ? document.getElementById(secId) : null;
        if (!secEl) continue;
        ScrollTrigger.create({
          trigger: secEl,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: ({ isActive }) => {
            if (isActive) {
              for (const item of navLinks) item.removeAttribute("aria-current");
              link.setAttribute("aria-current", "true");
            }
          }
        });
      }

      ScrollTrigger.create({
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          updateProgressBar(self.progress);
        }
      });

      ScrollTrigger.create({
        trigger: "#hero",
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          if (prefersReducedMotion) return;
          heroScrollProgress = self.progress;
          syncHeroRays();
        }
      });

      if (prefersReducedMotion) {
        return;
      }

      // Passive GSAP Observer detects directional wheel/touch gestures without hijacking scroll
      if (Observer) {
        gestureObserver = Observer.create({
          target: window,
          type: "wheel,touch",
          preventDefault: false,
          tolerance: 14,
          onDown: () => {
            document.documentElement.dataset.scrollDir = "down";
            if (heroSection) heroSection.dataset.gestureMood = "warm-descent";
            gsap.to(rayMoodProxy, {
              intensityDelta: 0.1,
              tiltOffset: 0.08,
              glow: 0.64,
              spread: 2.1,
              duration: 0.65,
              ease: "power2.out",
              overwrite: "auto",
              onUpdate: syncHeroRays
            });
          },
          onUp: () => {
            document.documentElement.dataset.scrollDir = "up";
            if (heroSection) heroSection.dataset.gestureMood = "crisp-ascent";
            gsap.to(rayMoodProxy, {
              intensityDelta: -0.06,
              tiltOffset: -0.06,
              glow: 0.48,
              spread: 1.92,
              duration: 0.65,
              ease: "power2.out",
              overwrite: "auto",
              onUpdate: syncHeroRays
            });
          }
        });
      }

      const kineticHeadings = Array.from(document.querySelectorAll("[data-kinetic-split]"));
      for (const heading of kineticHeadings) {
        const split = SplitText.create(heading, {
          type: "lines,words",
          mask: "lines"
        });
        splitInstances.push(split);

        if (split.words.length > 0) {
          const isImmediate = heading.hasAttribute("data-kinetic-immediate");
          gsap.from(split.words, {
            opacity: 0,
            yPercent: 105,
            duration: 0.7,
            stagger: 0.045,
            ease: "power3.out",
            clearProps: "transform",
            ...(isImmediate
              ? {}
              : {
                  scrollTrigger: {
                    trigger: heading,
                    start: "top 88%",
                    once: true
                  }
                })
          });
        }
      }

      const floatCard = document.getElementById("hero-float-card");
      if (floatCard) {
        gsap.to(floatCard, {
          y: -14,
          ease: "none",
          scrollTrigger: {
            trigger: "#hero",
            start: "top top",
            end: "bottom top",
            scrub: 1
          }
        });
      }
    });

    ScrollTrigger.refresh();
  });

  const onReducedMotionChange = () => {
    window.location.reload();
  };
  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);
  }

  updateMenuDisplay(false);
  syncSavedState();

  window.addEventListener("pagehide", () => {
    document.removeEventListener("click", onDocumentBubbleClick);
    gestureObserver?.kill();
    flightDraggable?.kill();
    flightResizeObserver?.disconnect();
    for (const split of splitInstances) {
      split.revert();
    }
    gsapContext?.revert();
    siteAnimHandle.destroy();
    lenisHandle.destroy();
    sideRays.destroy();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCaffeaLumina, { once: true });
} else {
  initCaffeaLumina();
}
