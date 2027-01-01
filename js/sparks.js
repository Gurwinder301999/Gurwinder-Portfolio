// This website is made by Gurwinder Singh
(() => {
  "use strict";
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const frames = Array.from(document.querySelectorAll("[data-bend]"));
  if (!frames.length || !fine.matches || calm.matches) return;

  const MAX = 150;

  frames.forEach((frame) => {
    const canvas = document.createElement("canvas");
    canvas.className = "spark-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sparks = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frameId = 0;
    let running = false;
    let last = 0;
    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;

    function resize() {
      const box = frame.getBoundingClientRect();
      if (!box.width || !box.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.round(box.width * dpr);
      height = Math.round(box.height * dpr);
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
    }

    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      frameId = requestAnimationFrame(step);
    }

    function spawn(x, y, power) {
      const count = 1 + Math.round(power);
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX) return;
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.4 + Math.random() * 1.7) * dpr;
        sparks.push({
          x: x * dpr,
          y: y * dpr,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.65 * dpr,
          r: (1.05 + Math.random() * 2.5) * dpr,
          life: 0,
          ttl: 700 + Math.random() * 820,
          warm: Math.random(),
        });
      }
      start();
    }

    function step(now) {
      const delta = Math.min(48, now - last) || 16;
      last = now;
      if (document.hidden) {
        running = false;
        frameId = requestAnimationFrame(step);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += delta;
        if (s.life >= s.ttl) {
          sparks.splice(i, 1);
          continue;
        }
        const k = 1 - s.life / s.ttl;
        const ease = k * Math.sqrt(k);
        s.vx *= 0.968;
        s.vy = s.vy * 0.968 - 0.014 * dpr;
        s.x += s.vx * (delta / 16);
        s.y += s.vy * (delta / 16);
        const radius = s.r * (0.45 + k * 0.85);
        const warm = s.warm > 0.5;
        const halo = ease * (warm ? 0.26 : 0.2);
        const core = ease * (warm ? 0.85 : 0.7);
        ctx.beginPath();
        ctx.fillStyle = warm
          ? "rgba(255, 224, 173, " + halo.toFixed(3) + ")"
          : "rgba(240, 154, 68, " + halo.toFixed(3) + ")";
        ctx.arc(s.x, s.y, radius * 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = warm
          ? "rgba(255, 246, 224, " + core.toFixed(3) + ")"
          : "rgba(255, 186, 104, " + core.toFixed(3) + ")";
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";

      if (sparks.length) {
        frameId = requestAnimationFrame(step);
      } else {
        running = false;
        frameId = 0;
      }
    }

    frame.appendChild(canvas);
    frame.classList.add("spark-ready");
    resize();

    frame.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const box = frame.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (!hasPointer) {
        hasPointer = true;
        pointerX = x;
        pointerY = y;
        spawn(x, y, 1.1);
        return;
      }
      const travel = Math.hypot(x - pointerX, y - pointerY);
      pointerX = x;
      pointerY = y;
      if (travel < 2.5) return;
      spawn(x, y, Math.min(2.2, 0.25 + travel / 16));
    }, { passive: true });

    frame.addEventListener("pointerdown", (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const box = frame.getBoundingClientRect();
      spawn(event.clientX - box.left, event.clientY - box.top, 3);
    }, { passive: true });

    frame.addEventListener("pointerleave", () => {
      hasPointer = false;
    });

    window.addEventListener("resize", resize, { passive: true });

    if (typeof calm.addEventListener === "function") {
      calm.addEventListener("change", (event) => {
        if (!event.matches) return;
        sparks.length = 0;
        ctx.clearRect(0, 0, width, height);
      });
    }
  });
})();
