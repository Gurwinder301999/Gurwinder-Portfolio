// This Website is made by GURWINDER SINGH.
// Image bend effect: the photo inside [data-bend] curls like a sheet of paper
// as the mouse moves across it. Uses a small WebGL shader; if WebGL is missing
// or reduced motion is requested, the plain <img> is left untouched.
(() => {
  "use strict";
  const reduceMotion = typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const targets = Array.from(document.querySelectorAll("[data-bend]"));
  if (!targets.length) return;

  const VS = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const FS = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;    // canvas size in device pixels
uniform vec2 uDisp;   // displayed image size (object-fit: cover)
uniform vec2 uOff;    // displayed image offset (object-position)
uniform vec2 uBend;   // bend amount: x = curl around vertical axis, y = around horizontal
uniform float uLift;  // 0..1 strength of the fold shading
void main() {
  // element-space coordinates, top-left origin, -0.5..0.5
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = px / uRes - 0.5;
  // bend: edges of the sheet curve away from the centre line
  p.y += uBend.x * p.x * p.x;
  p.x += uBend.y * p.y * p.y;
  // back to image pixels, then to texture coordinates
  vec2 imgPx = (p + 0.5) * uRes - uOff;
  vec2 uv = clamp(imgPx / uDisp, 0.001, 0.999);
  vec3 c = texture2D(uTex, uv).rgb;
  // fold shading: one side of the curl catches light, the other falls into shade
  float fold = uBend.x * p.x + uBend.y * p.y;
  c *= clamp(1.0 + fold * uLift * 1.6, 0.72, 1.12);
  // match the CSS filter applied to the original <img>
  c = (c - 0.5) * 1.05 + 0.5;
  c *= 0.98;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  function setup(el) {
    const img = el.querySelector("img");
    if (!img) return;

    const canvas = document.createElement("canvas");
    canvas.className = "bend-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false }) ||
               canvas.getContext("experimental-webgl", { alpha: false, antialias: false });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VS);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); // image rows already run top to bottom, matching the shader
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const U = {
      tex: gl.getUniformLocation(prog, "uTex"),
      res: gl.getUniformLocation(prog, "uRes"),
      disp: gl.getUniformLocation(prog, "uDisp"),
      off: gl.getUniformLocation(prog, "uOff"),
      bend: gl.getUniformLocation(prog, "uBend"),
      lift: gl.getUniformLocation(prog, "uLift"),
    };
    gl.uniform1i(U.tex, 0);

    const state = { ready: false, W: 0, H: 0 };
    const cur = { x: 0, y: 0, l: 0 };
    const tgt = { x: 0, y: 0, l: 0 };
    let raf = 0;

    // Mirror the CSS cover + object-position (50% 22%) so the canvas lines up with the <img>.
    function layout() {
      const cw = el.clientWidth, ch = el.clientHeight;
      if (!cw || !ch || !img.naturalWidth) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(1, Math.round(cw * dpr));
      const H = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      state.W = W; state.H = H;
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      gl.viewport(0, 0, W, H);
      gl.uniform2f(U.res, W, H);
      gl.uniform2f(U.disp, dw, dh);
      gl.uniform2f(U.off, (W - dw) * 0.5, (H - dh) * 0.22);
      return true;
    }

    function upload() {
      if (!img.complete || !img.naturalWidth) return false;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      return true;
    }

    function draw() {
      gl.uniform2f(U.bend, cur.x, cur.y);
      gl.uniform1f(U.lift, cur.l);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function step() {
      raf = 0;
      cur.x += (tgt.x - cur.x) * 0.12;
      cur.y += (tgt.y - cur.y) * 0.12;
      cur.l += (tgt.l - cur.l) * 0.12;
      draw();
      const settled = Math.abs(tgt.x - cur.x) < 0.002 && Math.abs(tgt.y - cur.y) < 0.002 &&
                      Math.abs(tgt.l - cur.l) < 0.002;
      if (settled) {
        cur.x = tgt.x; cur.y = tgt.y; cur.l = tgt.l;
        draw();
      } else {
        raf = requestAnimationFrame(step);
      }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }

    function refresh() {
      if (!layout() || !upload()) return;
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
