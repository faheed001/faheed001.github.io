/**
 * Antigravity 3D Spatial Card & Gyroscope Depth Engine
 * Empowers cards across the entire frontend with:
 *   - Real-time 3D Pointer Perspective Tilt (rotateX, rotateY, translateZ)
 *   - Dynamic Specular Glare & Hologram Sheen reflections
 *   - Multi-Plane Z-Axis Pop-out Layers (transform: translateZ)
 *   - Interactive Isometric 3D Deck Projection for Live Classroom
 */

export function initSpatialCardEngine() {
  const isReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isReduce) return;

  const CARD_SELECTORS = [
    '.course',
    '.live-card',
    '.cert-card',
    '.chart-card',
    '.cockpit-feature-card',
    '.tile',
    '.plan',
    '.qcard',
    '.stat',
    '.form-card',
    '.capstone-dialog .terminal-window'
  ];

  const selectorString = CARD_SELECTORS.join(', ');

  function attachTiltToElement(el) {
    if (el.dataset.tilt3dBound === 'true') return;
    el.dataset.tilt3dBound = 'true';

    // Inject dynamic 3D glare overlay if not present
    if (!el.querySelector('.card-3d-glare')) {
      const glare = document.createElement('div');
      glare.className = 'card-3d-glare';
      glare.setAttribute('aria-hidden', 'true');
      el.appendChild(glare);
    }

    let isHovered = false;
    let isTouchInteraction = false;
    let touchResetTimer = 0;
    let rect = el.getBoundingClientRect();
    let rafId = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let glareX = 50;
    let glareY = 50;
    let glareOpacity = 0;

    function updateTransform() {
      const targetGlare = isHovered ? (isTouchInteraction ? 0.34 : 0.45) : 0;
      if (!isHovered) {
        curRotX += (0 - curRotX) * 0.14;
        curRotY += (0 - curRotY) * 0.14;
        glareOpacity += (0 - glareOpacity) * 0.14;

        if (Math.abs(curRotX) < 0.04 && Math.abs(curRotY) < 0.04) {
          el.style.transform = '';
          el.style.willChange = '';
          el.style.setProperty('--glare-opacity', '0');
          cancelAnimationFrame(rafId);
          rafId = 0;
          return;
        }
      } else {
        curRotX += (targetRotX - curRotX) * 0.18;
        curRotY += (targetRotY - curRotY) * 0.18;
        glareOpacity += (targetGlare - glareOpacity) * 0.16;

        // Idle-Sleep optimization: when stationary, settle and pause RAF
        if (Math.abs(targetRotX - curRotX) < 0.015 && Math.abs(targetRotY - curRotY) < 0.015 && Math.abs(targetGlare - glareOpacity) < 0.01) {
          curRotX = targetRotX;
          curRotY = targetRotY;
          glareOpacity = targetGlare;
          el.style.transform = isTouchInteraction
            ? `perspective(1200px) rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg) scale3d(0.992, 0.992, 1)`
            : `perspective(1200px) rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg) translateZ(10px) scale3d(1.015, 1.015, 1.015)`;
          el.style.setProperty('--glare-x', `${glareX.toFixed(1)}%`);
          el.style.setProperty('--glare-y', `${glareY.toFixed(1)}%`);
          el.style.setProperty('--glare-opacity', String(targetGlare));
          cancelAnimationFrame(rafId);
          rafId = 0;
          return;
        }
      }

      el.style.transform = isTouchInteraction
        ? `perspective(1200px) rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg) scale3d(0.992, 0.992, 1)`
        : `perspective(1200px) rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg) translateZ(10px) scale3d(1.015, 1.015, 1.015)`;
      el.style.setProperty('--glare-x', `${glareX.toFixed(1)}%`);
      el.style.setProperty('--glare-y', `${glareY.toFixed(1)}%`);
      el.style.setProperty('--glare-opacity', glareOpacity.toFixed(2));

      rafId = requestAnimationFrame(updateTransform);
    }

    function applyPoint(e, touchMode) {
      if (!rect.width || !rect.height) rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const px = Math.max(0, Math.min(1, mouseX / rect.width));
      const py = Math.max(0, Math.min(1, mouseY / rect.height));
      const maxTilt = touchMode ? 4 : 8;
      targetRotY = (px - 0.5) * (maxTilt * 2);
      targetRotX = -(py - 0.5) * (maxTilt * 2);
      glareX = px * 100;
      glareY = py * 100;
      el.style.setProperty('--mouse-x', `${mouseX.toFixed(0)}px`);
      el.style.setProperty('--mouse-y', `${mouseY.toFixed(0)}px`);
    }

    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      isTouchInteraction = false;
      isHovered = true;
      el.style.willChange = 'transform';
      rect = el.getBoundingClientRect();
      if (!rafId) rafId = requestAnimationFrame(updateTransform);
    });

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      clearTimeout(touchResetTimer);
      isTouchInteraction = true;
      isHovered = true;
      el.style.willChange = 'transform';
      rect = el.getBoundingClientRect();
      applyPoint(e, true);
      if (!rafId) rafId = requestAnimationFrame(updateTransform);
    }, { passive: true });

    el.addEventListener('pointermove', (e) => {
      const touchMode = e.pointerType === 'touch';
      if (touchMode && !isHovered) return;
      isTouchInteraction = touchMode;
      applyPoint(e, touchMode);
      if (!rafId && isHovered) {
        rafId = requestAnimationFrame(updateTransform);
      }
    }, { passive: true });

    const releaseTouch = () => {
      clearTimeout(touchResetTimer);
      touchResetTimer = setTimeout(() => {
        isHovered = false;
        targetRotX = 0;
        targetRotY = 0;
        if (!rafId) rafId = requestAnimationFrame(updateTransform);
      }, 140);
    };
    el.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') releaseTouch(); }, { passive: true });
    el.addEventListener('pointercancel', (e) => { if (e.pointerType === 'touch') releaseTouch(); }, { passive: true });

    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') {
        releaseTouch();
        return;
      }
      isHovered = false;
      targetRotX = 0;
      targetRotY = 0;
      if (!rafId) {
        rafId = requestAnimationFrame(updateTransform);
      }
    });
  }

  // Scan and attach to all matching cards
  function bindAllCards() {
    document.querySelectorAll(selectorString).forEach((card) => {
      attachTiltToElement(card);
    });
  }
  bindAllCards();

  // Watch for dynamically added cards (debounced via rAF to avoid DOM thrashing)
  let bindScheduled = false;
  const observer = new MutationObserver(() => {
    if (bindScheduled) return;
    bindScheduled = true;
    requestAnimationFrame(() => {
      bindScheduled = false;
      bindAllCards();
    });
  });
  const coursesGrid = document.getElementById('grid');
  if (coursesGrid) {
    observer.observe(coursesGrid, { childList: true });
  }
}
