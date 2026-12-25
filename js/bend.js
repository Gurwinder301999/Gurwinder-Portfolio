// This Website is made by GURWINDER SINGH.
// Image bend effect: the photo inside [data-bend] curls as the mouse moves over it.
// Drawn with a 2D canvas (image coordinates stay top-to-bottom, so the photo is
// never flipped). The original <img> stays underneath and is the fallback.
(() => {
  "use strict";
  const reduceMotion = typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const targets = Array.from(document.querySelectorAll("[data-bend]"));
  if (!targets.length) return;

  const STRIP = 2; // device pixels per horizontal strip

  function setup(el) {
    const img = el.querySelector("img");
    if (!img) return;

    const canvas = document.createElement("canvas");
    canvas.className = "bend-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Pre-rendered, upright copy of the photo at the element's size with
    // object-fit: cover and object-position: 50% 22% (same as the CSS).
    const base = document.createElement("canvas");
    const bctx = base.getContext("2d");

    const state = { ready: false, W: 0, H: 0 };
    const cur = { x: 0, y: 0, l: 0 };
    const tgt = { x: 0, y: 0, l: 0 };
    let raf = 0;

    function layout() {
      const cw = el.clientWidth, ch = el.clientHeight;
      if (!cw || !ch || !img.naturalWidth) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(1, Math.round(cw * dpr));
      const H = Math.max(1, Math.round(ch * dpr));
      canvas.width = base.width = W;
      canvas.height = base.height = H;
      state.W = W; state.H = H;

      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      bctx.clearRect(0, 0, W, H);
      bctx.drawImage(img, (W - dw) * 0.5, (H - dh) * 0.22, dw, dh);
      return true;
    }

    function draw() {
      const W = state.W, H = state.H;
      ctx.clearRect(0, 0, W, H);
      // Curl: each horizontal strip shifts sideways more the further it is from the
      // middle, like a sheet bending around a vertical axis.
      const amount = cur.y * W * 0.35;
      for (let y = 0; y < H; y += STRIP) {
        const ny = (y + STRIP / 2) / H - 0.5;
        const shift = amount * (ny * ny) * 4;
        ctx.drawImage(base, 0, y, W, STRIP, shift, y, W, STRIP);
      }
      // Fold shading: one side of the sheet catches light, the other drops into shade.
      const k = Math.min(1, Math.abs(cur.y) * 1.6) * cur.l;
      if (k > 0.001) {
        const g = ctx.createLinearGradient(0, 0, W, 0);
        const light = cur.y > 0 ? "rgba(255,255,255," : "rgba(0,0,0,";
        const dark = cur.y > 0 ? "rgba(0,0,0," : "rgba(255,255,255,";
        g.addColorStop(0, light + (0.14 * k).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(0,0,0,0)");
        g.addColorStop(1, dark + (0.10 * k).toFixed(3) + ")");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }

    function step() {
      raf = 0;
      cur.x += (tgt.x - cur.x) * 0.12;
      cur.y += (tgt.y - cur.y) * 0.12;
      cur.l += (tgt.l - cur.l) * 0.12;
      const settled = Math.abs(tgt.x - cur.x) < 0.002 && Math.abs(tgt.y - cur.y) < 0.002 &&
                      Math.abs(tgt.l - cur.l) < 0.002;
      if (settled) {
        cur.x = tgt.x; cur.y = tgt.y; cur.l = tgt.l;
      }
      draw();
      if (!settled) raf = requestAnimationFrame(step);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }

    function refresh() {
      if (!layout()) return;
      draw();
      if (!state.ready) {
        state.ready = true;
        el.classList.add("bend-ready");
      }
    }

    // The canvas is only created on the first mouse/pen hover, so touch layouts
    // keep the plain <img> (and its mobile entrance animation) untouched.
    let activated = false;
    function activate() {
      if (activated) return;
      activated = true;
      img.insertAdjacentElement("afterend", canvas);
      if (img.complete && img.naturalWidth) refresh();
      else img.addEventListener("load", refresh, { once: true });
    }

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      activate();
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!state.ready) return;
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      tgt.x = ny * 1.2;
      tgt.y = -nx * 1.2;
      tgt.l = 1;
      kick();
    });
    el.addEventListener("pointerleave", () => {
      tgt.x = 0; tgt.y = 0; tgt.l = 0;
      kick();
    });

    const onResize = () => { if (state.ready) { layout(); draw(); } };
    if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(el);
    else window.addEventListener("resize", onResize);
  }

  targets.forEach((el) => {
    try { setup(el); } catch (err) { /* keep the static image if anything fails */ }
  });
})();
