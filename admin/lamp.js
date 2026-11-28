(() => {
  const loginView = document.getElementById("login-view");
  const cordLine = document.getElementById("cord-line");
  const cordHandle = document.getElementById("cord-handle");
  const lampShade = document.getElementById("lamp-shade");
  const lampHint = document.getElementById("lamp-hint");
  const emailInput = document.getElementById("admin-email");

  if (!loginView || !cordLine || !cordHandle) return;

  const BASE_Y2 = 216;
  const MAX_PULL = 70;
  const TRIGGER_PULL = 32;

  let isOn = false;
  let isDragging = false;
  let startY = 0;
  let currentPull = 0;
  let moved = false;
  let animFrame = null;

  // Soft mechanical lamp click sound (Web Audio API, no external file)
  function playClickSound(turningOn) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(turningOn ? 620 : 420, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(turningOn ? 240 : 150, ctx.currentTime + 0.045);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.055);
    } catch (_) {
      // Ignore if audio is blocked
    }
  }

  function renderCord(dy) {
    currentPull = dy;
    cordLine.setAttribute("y2", String(BASE_Y2 + dy));
    cordHandle.setAttribute("transform", `translate(0, ${dy})`);
  }

  function springBack() {
    cancelAnimationFrame(animFrame);
    let velocity = 0;
    const stiffness = 0.22;
    const damping = 0.68;

    function step() {
      const force = -currentPull * stiffness;
      velocity = (velocity + force) * damping;
      currentPull += velocity;

      if (Math.abs(currentPull) < 0.35 && Math.abs(velocity) < 0.35) {
        renderCord(0);
        return;
      }
      renderCord(Math.max(-6, currentPull));
      animFrame = requestAnimationFrame(step);
    }

    animFrame = requestAnimationFrame(step);
  }

  function toggleLamp() {
    isOn = !isOn;
    loginView.classList.toggle("lamp-on", isOn);
    playClickSound(isOn);

    if (lampHint) {
      lampHint.textContent = isOn
        ? "Pull cord again to turn off"
        : "Pull the cord (or click) to turn on";
    }

    if (isOn && emailInput) {
      setTimeout(() => emailInput.focus(), 380);
    }
  }

  function quickPullAndToggle() {
    cancelAnimationFrame(animFrame);
    let progress = 0;
    let toggled = false;

    function pullDown() {
      progress += 0.18;
      const dy = Math.sin(Math.min(progress, 1) * (Math.PI / 2)) * 44;
      renderCord(dy);
      if (progress < 1) {
        animFrame = requestAnimationFrame(pullDown);
      } else {
        if (!toggled) {
          toggled = true;
          toggleLamp();
        }
        springBack();
      }
    }

    animFrame = requestAnimationFrame(pullDown);
  }

  // Drag OR Click on Pull Cord
  cordHandle.addEventListener("pointerdown", (e) => {
    cancelAnimationFrame(animFrame);
    isDragging = true;
    moved = false;
    startY = e.clientY;
    cordHandle.setPointerCapture(e.pointerId);
  });

  cordHandle.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dy = Math.max(0, Math.min(MAX_PULL, e.clientY - startY));
    if (dy > 5) moved = true;
    renderCord(dy);
  });

  function finishDrag() {
    if (!isDragging) return;
    isDragging = false;

    if (!moved) {
      quickPullAndToggle();
      return;
    }

    if (currentPull >= TRIGGER_PULL) {
      toggleLamp();
    }
    springBack();
  }

  cordHandle.addEventListener("pointerup", finishDrag);
  cordHandle.addEventListener("pointercancel", finishDrag);

  // Clicking the lamp shade or pressing Enter/Space also pulls the cord
  if (lampShade) {
    lampShade.addEventListener("click", quickPullAndToggle);
  }

  cordHandle.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      quickPullAndToggle();
    }
  });
})();