// This website is made by Gurwinder Singh
(() => {
  "use strict";

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const frames = Array.from(document.querySelectorAll("[data-bend]"));
  if (!frames.length || calm.matches) return;

  const OUT = 1400;
  const HOLD = 900;
  const BACK = 1600;
  const CYCLE = 9000;
  const FIRST = 1800;
  const MAX = 3400;
  const TAU = Math.PI * 2;

  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  frames.forEach((frame) => {
    const img = frame.querySelector("img");
    if (!img) return;

    const canvas = document.createElement("canvas");
    canvas.className = "particle-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dots = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let gap = 8;
    let raf = 0;
    let phase = "idle";
    let started = 0;
    let timer = 0;
    let mounted = false;
    let visible = false;

    function build() {
      const box = frame.getBoundingClientRect();
      if (!box.width || !box.height) return false;

      w = box.width;
      h = box.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const off = document.createElement("canvas");
      off.width = canvas.width;
      off.height = canvas.height;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return false;

      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const iw = img.naturalWidth || 1280;
      const ih = img.naturalHeight || 720;
      const s = Math.max(w / iw, h / ih) * 1.12;
      const dw = iw * s;
      const dh = ih * s;
      octx.drawImage(img, (w - dw) / 2, (h - dh) * 0.22, dw, dh);

      const data = octx.getImageData(0, 0, canvas.width, canvas.height).data;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) / 2 - 1.5;

      const collect = (cell) => {
        const list = [];
        for (let y = cell / 2; y < h; y += cell) {
          for (let x = cell / 2; x < w; x += cell) {
            const dx = x - cx;
            const dy = y - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > radius) continue;
            const px = Math.min(canvas.width - 1, Math.round(x * dpr));
            const py = Math.min(canvas.height - 1, Math.round(y * dpr));
            const i = (py * canvas.width + px) * 4;
            list.push({
              hx: x,
              hy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              jit: 0.82 + Math.random() * 0.34,
              ox: (Math.random() - 0.5) * cell * 0.55,
              oy: (Math.random() - 0.5) * cell * 0.55,
              seed: Math.random() * TAU,
              delay: clamp(dist / radius) * 0.55 + Math.random() * 0.12,
              css: "rgb(" + data[i] + "," + data[i + 1] + "," + data[i + 2] + ")"
            });
          }
        }
        return list;
      };

      gap = 6.5;
      let list = collect(gap);
      while (list.length > MAX && gap < 30) {
        gap += 0.5;
        list = collect(gap);
      }

      dots = list;
      return dots.length > 0;
    }

    function launch() {
      const cx = w / 2;
      const cy = h / 2;
      dots.forEach((d) => {
        const angle = Math.atan2(d.hy - cy, d.hx - cx) + (Math.random() - 0.5) * 0.8;
        const mag = (16 + Math.random() * 52) * d.jit;
        d.vx = Math.cos(angle) * mag;
        d.vy = Math.sin(angle) * mag - 20 - Math.random() * 30;
      });
    }

    function paint(p, ts) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const drift = 3.4;
      const reveal = clamp(p / 0.3);

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const kd = d.delay >= 1 ? 1 : clamp((p - d.delay) / (1 - d.delay));
        const e = kd * kd * (3 - 2 * kd);
        const r = gap * (0.47 - 0.23 * e) * d.jit;
        d.x = d.hx + d.ox + d.vx * e + Math.sin(ts * 0.0017 + d.seed) * drift * e;
        d.y = d.hy + d.oy + d.vy * e + Math.cos(ts * 0.0013 + d.seed) * drift * e;
        ctx.globalAlpha = reveal * (1 - 0.2 * e);
        ctx.fillStyle = d.css;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function clear() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      img.style.opacity = "";
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function schedule(delay) {
      if (timer) clearTimeout(timer);
      timer = 0;
      if (!mounted || !visible || document.hidden) return;
      timer = setTimeout(start, delay);
    }

    function start() {
      timer = 0;
      if (!mounted || !visible || document.hidden || raf) return;
      if (!dots.length && !build()) return;
      launch();
      phase = "out";
      started = 0;
      raf = requestAnimationFrame(tick);
    }

    function tick(ts) {
      if (!started) started = ts;
      const t = ts - started;

      if (phase === "out") {
        const k = Math.min(1, t / OUT);
        paint(ease(k), ts);
        img.style.opacity = String(1 - clamp((k - 0.04) / 0.52));
        if (k >= 1) {
          phase = "hold";
          started = ts;
        }
        raf = requestAnimationFrame(tick);
        return;
      }

      if (phase === "hold") {
        paint(1, ts);
        if (t >= HOLD) {
          phase = "back";
          started = ts;
        }
        raf = requestAnimationFrame(tick);
        return;
      }

      const k = Math.min(1, t / BACK);
      paint(1 - ease(k), ts);
      img.style.opacity = String(clamp((k - 0.48) / 0.52));
      if (k >= 1) {
        phase = "idle";
        raf = 0;
        clear();
        schedule(CYCLE);
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    function mount() {
      if (mounted) return false;
      if (!img.complete || !img.naturalWidth) return false;
      if (!build()) return false;
      frame.appendChild(canvas);
      mounted = true;
      return true;
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (!visible) {
          stop();
          if (phase !== "idle") clear();
          phase = "idle";
          if (timer) clearTimeout(timer);
          timer = 0;
          return;
        }
        if (mount() && phase === "idle" && !raf && !timer) schedule(FIRST);
      },
      { threshold: 0.25 }
    );

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stop();
        if (timer) clearTimeout(timer);
        timer = 0;
      } else if (mounted && visible && phase === "idle" && !raf && !timer) {
        schedule(FIRST);
      }
    });

    let rz = 0;
    window.addEventListener("resize", () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        stop();
        clear();
        phase = "idle";
        dots = [];
        mounted = false;
        if (mount() && visible) schedule(FIRST);
      }, 250);
    });

    io.observe(frame);

    function kick() {
      if (frame.getBoundingClientRect().top < window.innerHeight) visible = true;
      if (mount() && visible) schedule(FIRST);
    }

    if (img.complete && img.naturalWidth) kick();
    else img.addEventListener("load", kick, { once: true });
  });
})();
