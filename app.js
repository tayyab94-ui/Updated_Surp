(() => {
  "use strict";

  // ==========================================
  // 1. HTML ELEMENTS AND CANVAS
  // ==========================================

  const canvas = document.getElementById("art");
  const ctx = canvas.getContext("2d", { alpha: false });

  const playButton = document.getElementById("play");
  const replayButton = document.getElementById("replay");
  const modeButton = document.getElementById("mode");

  const buffer = document.createElement("canvas");
  const bctx = buffer.getContext("2d", { alpha: false });

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const C = {
    pink: "#d7789b",
    pale: "#f0c5d2",
    white: "#f7e4dc",
    rose: "#9e4d60",
    wine: "#713c4d",
    clay: "#b96b63",
    leaf: "#405b3e",
    olive: "#788052"
  };

  let W = 0;
  let H = 0;
  let DPR = 1;

  let playing = true;
  let mode = "mosaic";
  let startTime = performance.now();
  let pausedAt = 0;
  let raf = 0;
  let rotation = 0;

  let dragging = false;
  let lastX = 0;

  const clamp = (v, min = 0, max = 1) =>
    Math.max(min, Math.min(max, v));

  const smooth = v => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  };

  const rand = n => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };


  // ==========================================
  // 2. CANVAS RESIZE
  // ==========================================

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);

    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    buffer.width = Math.max(1, Math.round(W));
    buffer.height = Math.max(1, Math.round(H));

    draw(performance.now());
  }


  // ==========================================
  // 3. FLOWER PETALS
  // ==========================================

  function petal(g, x, y, length, width, angle, color) {
    g.save();

    g.translate(x, y);
    g.rotate(angle);

    const grad = g.createLinearGradient(
      0, -width * 0.2,
      length * 0.85, width * 0.3
    );

    grad.addColorStop(0, color);
    grad.addColorStop(0.58, C.pink);
    grad.addColorStop(1, C.white);

    g.fillStyle = grad;

    g.beginPath();
    g.moveTo(0, 0);

    g.bezierCurveTo(
      length * 0.2, -width * 0.85,
      length * 0.78, -width * 0.72,
      length, -width * 0.04
    );

    g.bezierCurveTo(
      length * 0.86, width * 0.62,
      length * 0.35, width * 0.92,
      0, 0
    );

    g.closePath();
    g.fill();

    g.strokeStyle = "rgba(111,48,70,0.4)";
    g.lineWidth = 1;

    g.beginPath();
    g.moveTo(3, 0);
    g.quadraticCurveTo(
      length * 0.45, -width * 0.03,
      length * 0.88, -width * 0.02
    );
    g.stroke();

    g.restore();
  }


  // ==========================================
  // 4. ROSE FLOWER
  // ==========================================

  function rose(g, x, y, r, seed) {
    g.save();
    g.translate(x, y);

    const base = g.createRadialGradient(
      -r * 0.2, -r * 0.25, r * 0.08,
      0, 0, r * 1.1
    );

    base.addColorStop(0, C.pale);
    base.addColorStop(0.55, C.rose);
    base.addColorStop(1, C.wine);

    g.fillStyle = base;

    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();

    for (let layer = 3; layer >= 0; layer--) {
      const count = layer === 0 ? 7 : 8;

      const rr = r * (0.9 - layer * 0.17);
      const length = r * (0.75 - layer * 0.13);
      const width = r * (0.48 - layer * 0.07);

      for (let k = 0; k < count; k++) {
        const angle =
          k * Math.PI * 2 / count +
          layer * 0.39 +
          seed * 0.13;

        petal(
          g,
          Math.cos(angle) * rr * 0.15,
          Math.sin(angle) * rr * 0.15,
          length,
          width,
          angle,
          layer === 0
            ? C.white
            : layer === 1
              ? C.clay
              : layer === 2
                ? C.rose
                : C.wine
        );
      }
    }

    const core = g.createRadialGradient(
      -r * 0.1, -r * 0.1, 1,
      0, 0, r * 0.34
    );

    core.addColorStop(0, "#f2c4c7");
    core.addColorStop(0.5, "#a64d60");
    core.addColorStop(1, "#633443");

    g.fillStyle = core;

    g.beginPath();
    g.arc(0, 0, r * 0.31, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }


  // ==========================================
  // 5. LILY FLOWER
  // ==========================================

  function lily(g, x, y, r, seed) {
    g.save();
    g.translate(x, y);

    for (let k = 0; k < 6; k++) {
      const angle = k * Math.PI / 3 + seed * 0.17;

      petal(
        g,
        Math.cos(angle) * r * 0.04,
        Math.sin(angle) * r * 0.04,
        r * (0.98 + (k % 2) * 0.1),
        r * 0.42,
        angle,
        k % 2 ? C.pale : C.pink
      );
    }

    for (let k = 0; k < 5; k++) {
      const angle = k * 2.4 + seed;

      g.strokeStyle = "#f3d9b5";
      g.lineWidth = 1.5;

      g.beginPath();
      g.moveTo(0, 0);

      g.lineTo(
        Math.cos(angle) * r * 0.43,
        Math.sin(angle) * r * 0.43
      );

      g.stroke();

      g.fillStyle = "#e8b45d";

      g.beginPath();
      g.arc(
        Math.cos(angle) * r * 0.43,
        Math.sin(angle) * r * 0.43,
        2.4,
        0,
        Math.PI * 2
      );
      g.fill();
    }

    g.restore();
  }


  // ==========================================
  // 6. LEAVES
  // ==========================================

  function leaf(g, x, y, length, angle, seed) {
    g.save();

    g.translate(x, y);
    g.rotate(angle);

    const grad = g.createLinearGradient(0, 0, length, 0);

    grad.addColorStop(0, "#263d2c");
    grad.addColorStop(0.5, seed % 2 ? C.leaf : C.olive);
    grad.addColorStop(1, "#a1a16c");

    g.fillStyle = grad;

    g.beginPath();
    g.moveTo(0, 0);

    g.quadraticCurveTo(
      length * 0.4, -length * 0.25,
      length, 0
    );

    g.quadraticCurveTo(
      length * 0.45, length * 0.27,
      0, 0
    );

    g.fill();

    g.strokeStyle = "rgba(210,205,145,0.45)";
    g.lineWidth = 1;

    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(length * 0.93, 0);
    g.stroke();

    g.restore();
  }


  // ==========================================
  // 7. BUTTERFLIES
  // ==========================================

  function butterfly(g, x, y, t, scale = 0.8) {
    g.save();

    g.translate(x, y);
    g.scale(scale, scale);

    g.rotate(Math.sin(t * 0.8) * 0.22);

    const flap = reduceMotion
      ? Math.sin(t * 2) * 0.12
      : Math.sin(t * 13) * 0.55;

    for (const side of [-1, 1]) {
      g.save();

      g.scale(side, 1);
      g.rotate(flap);

      g.fillStyle = "#397bc6";
      g.strokeStyle = "#a8d7ff";
      g.lineWidth = 1.5;

      // Upper wing
      g.beginPath();
      g.moveTo(0, 0);

      g.bezierCurveTo(
        13, -30,
        45, -29,
        38, -5
      );

      g.bezierCurveTo(
        31, 12,
        12, 13,
        0, 0
      );

      g.fill();
      g.stroke();

      // Lower wing
      g.beginPath();
      g.moveTo(0, 0);

      g.bezierCurveTo(
        12, 5,
        28, 31,
        13, 35
      );

      g.bezierCurveTo(
        -3, 34,
        -8, 12,
        0, 0
      );

      g.fill();
      g.stroke();

      g.restore();
    }

    // Butterfly body
    g.strokeStyle = "#d8ecff";
    g.lineWidth = 2;

    g.beginPath();
    g.moveTo(0, -5);
    g.lineTo(0, 13);
    g.stroke();

    g.restore();
  }


  // ==========================================
  // 8. COMPLETE BOUQUET
  // ==========================================

  function bouquet(g, cx, cy, unit, elapsed, ribbonProgress) {
    g.save();

    g.translate(cx, cy);
    g.scale(unit, unit);

    // Stems
    for (let i = 0; i < 15; i++) {
      const angle = i * 2.399;

      const x = Math.cos(angle) * 100;
      const y = -190 + Math.sin(angle) * 52;

      g.strokeStyle = "#465a3c";
      g.lineWidth = 5;

      g.beginPath();
      g.moveTo(0, 205);

      g.quadraticCurveTo(
        x * 0.6,
        y + 100,
        x,
        y
      );

      g.stroke();

      leaf(
        g,
        x * 0.55,
        y + 80,
        100 + (i % 3) * 18,
        angle + 0.3,
        i
      );
    }

    // Flower positions
    const flowers = [
      [-170, -190, 72, "l"],
      [-72, -245, 79, "r"],
      [42, -250, 86, "l"],
      [158, -194, 74, "r"],

      [-225, -105, 65, "r"],
      [-112, -120, 70, "l"],
      [8, -130, 76, "r"],
      [125, -115, 73, "l"],
      [224, -95, 61, "r"],

      [-170, -25, 59, "l"],
      [-54, -35, 64, "r"],
      [70, -22, 66, "l"],
      [176, -10, 58, "r"]
    ];

    // Flowers bloom one after another.
    flowers.forEach((f, i) => {
      const delay = 1 + i * 0.48;

      const bloom = smooth(
        (elapsed - delay) / 2.8
      );

      const flowerScale = 0.08 + 0.92 * bloom;

      g.save();

      g.translate(f[0], f[1]);

      g.rotate(
        (1 - bloom) * (i % 2 ? -0.18 : 0.18)
      );

      g.scale(flowerScale, flowerScale);

      g.globalAlpha = 0.12 + 0.88 * bloom;

      if (f[3] === "l") {
        lily(g, 0, 0, f[2], i + 2);
      } else {
        rose(g, 0, 0, f[2], i + 3);
      }

      g.restore();
    });

    // Wrapping paper
    const wrap = g.createLinearGradient(
      -235, -5, 240, 410
    );

    wrap.addColorStop(0, "#e2bdc9");
    wrap.addColorStop(0.28, "#9e6b81");
    wrap.addColorStop(0.55, "#d5a6b7");
    wrap.addColorStop(1, "#775064");

    g.fillStyle = wrap;

    g.beginPath();

    g.moveTo(-260, -45);

    g.quadraticCurveTo(
      -80, 35,
      0, 10
    );

    g.quadraticCurveTo(
      150, 25,
      260, -45
    );

    g.lineTo(72, 360);

    g.quadraticCurveTo(
      0, 405,
      -72, 360
    );

    g.closePath();
    g.fill();

    // Decorative paper folds
    for (let i = 0; i < 9; i++) {
      const x = -240 + i * 60;

      g.strokeStyle = i % 2
        ? "rgba(255,224,231,0.22)"
        : "rgba(62,35,53,0.23)";

      g.lineWidth = 3;

      g.beginPath();
      g.moveTo(x, -36);

      g.quadraticCurveTo(
        x * 0.36,
        130,
        x * 0.18,
        350
      );

      g.stroke();
    }

    g.strokeStyle = "rgba(255,229,236,0.35)";
    g.lineWidth = 3;

    g.beginPath();
    g.moveTo(-250, -35);

    g.quadraticCurveTo(
      0, 75,
      250, -35
    );

    g.stroke();

    // Paper neck
    g.fillStyle = "#a36f85";

    g.beginPath();
    g.moveTo(-70, 335);

    g.quadraticCurveTo(
      0, 360,
      70, 335
    );

    g.lineTo(55, 425);

    g.quadraticCurveTo(
      0, 450,
      -55, 425
    );

    g.closePath();
    g.fill();

    // Ribbon and bow
    g.save();

    g.globalAlpha = ribbonProgress;

    g.fillStyle = "#e5c3ce";
    g.strokeStyle = "#f1dce2";
    g.lineWidth = 3;

    // Left loop
    g.beginPath();
    g.ellipse(-42, 376, 48, 24, -0.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Right loop
    g.beginPath();
    g.ellipse(43, 376, 48, 24, 0.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Centre knot
    g.beginPath();
    g.arc(0, 376, 19, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Left ribbon tail
    g.beginPath();
    g.moveTo(-10, 390);

    g.quadraticCurveTo(
      -35, 424,
      -42, 462
    );

    g.quadraticCurveTo(
      -12, 440,
      2, 400
    );

    g.closePath();
    g.fill();
    g.stroke();

    // Right ribbon tail
    g.beginPath();
    g.moveTo(10, 390);

    g.quadraticCurveTo(
      37, 425,
      48, 457
    );

    g.quadraticCurveTo(
      19, 440,
      -2, 400
    );

    g.closePath();
    g.fill();
    g.stroke();

    g.restore();
    g.restore();
  }


  // ==========================================
  // 9. ANIMATION RENDERING
  // ==========================================

  function renderScene(now) {
    const elapsed = Math.max(
      0,
      (now - startTime) / 1000
    );

    // Bouquet rises from the bottom.
    const lift = smooth(elapsed / 13.5);

    const riseY = (1 - lift) * H * 0.66;

    const growth = 0.72 + 0.28 * lift;

    // Ribbon appears near the end.
    const ribbon = smooth(
      (elapsed - 11) / 2.2
    );

    const zoom = 1 +
      (W < 600 ? 0.06 : 0.1) *
      Math.sin(Math.min(elapsed / 18, 1) * Math.PI);

    const sway = reduceMotion
      ? 0
      : Math.sin(now / 1000 * 0.32) * 0.018;

    const cx = W * 0.5;
    const baseY = H * 0.57;

    bctx.fillStyle = "#000";
    bctx.fillRect(0, 0, W, H);

    bctx.save();

    bctx.translate(cx, baseY + riseY);

    bctx.scale(
      zoom * growth,
      zoom * growth
    );

    bctx.rotate(sway + rotation);

    bctx.translate(-cx, -baseY);

    const unit = Math.min(
      W / 700,
      H / 850
    ) * (W < 700 ? 1.05 : 1.18);

    bouquet(
      bctx,
      cx,
      baseY,
      unit,
      elapsed,
      ribbon
    );

    // Two butterflies orbit in opposite directions.
    const orbitX = Math.min(
      190 * unit,
      W * 0.31
    );

    const orbitY = 145 * unit;

    const orbitCenterY = baseY - 185 * unit;

    const speed = reduceMotion ? 0.34 : 0.78;

    const angle = now / 1000 * speed;

    butterfly(
      bctx,
      cx + Math.cos(angle) * orbitX,
      orbitCenterY + Math.sin(angle) * orbitY,
      now / 1000 * 1.15
    );

    butterfly(
      bctx,
      cx + Math.cos(-angle + Math.PI) * orbitX,
      orbitCenterY + Math.sin(-angle + Math.PI) * orbitY,
      now / 1000 * 1.15 + Math.PI
    );

    bctx.restore();
  }


  // ==========================================
  // 10. PIXEL / MOSAIC / ASCII EFFECT
  // ==========================================

  function quantize() {

    // Smooth mode
    if (mode === "smooth") {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(buffer, 0, 0, W, H);
      return;
    }

    const cell = W < 520
      ? (mode === "ascii" ? 7 : 5.5)
      : (mode === "ascii" ? 8 : 6.2);

    const cols = Math.ceil(W / cell);
    const rows = Math.ceil(H / cell);

    const small = document.createElement("canvas");

    small.width = cols;
    small.height = rows;

    const sc = small.getContext("2d", {
      willReadFrequently: true
    });

    sc.drawImage(buffer, 0, 0, cols, rows);

    const data = sc.getImageData(
      0, 0, cols, rows
    ).data;

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    // Subtle dark pixel background
    const bgCell = W < 520 ? 7 : 9;

    for (let by = 0; by < H; by += bgCell) {
      for (let bx = 0; bx < W; bx += bgCell) {

        const n = rand(
          Math.floor(bx / bgCell) * 7919 +
          Math.floor(by / bgCell) * 104729
        );

        if (n > 0.57) {
          const v = Math.floor(3 + n * 7);

          ctx.fillStyle = `rgb(${v},${v},${v})`;

          ctx.fillRect(
            bx,
            by,
            bgCell - 1,
            bgCell - 1
          );
        }
      }
    }

    ctx.textBaseline = "middle";

    const chars = " .,:;-=+*#%@";

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {

        const i = (y * cols + x) * 4;

        const r = data[i];
        const green = data[i + 1];
        const b = data[i + 2];

        const lum = (
          0.2126 * r +
          0.7152 * green +
          0.0722 * b
        ) / 255;

        if (lum < 0.045) continue;

        const xx = x * cell;
        const yy = y * cell;

        ctx.fillStyle = `rgb(${r},${green},${b})`;

        ctx.fillRect(
          xx,
          yy,
          cell + 0.35,
          cell + 0.35
        );

        if (mode === "mosaic" && lum > 0.24) {

          const ch = String.fromCharCode(
            48 + ((x * 7 + y * 11) % 10)
          );

          ctx.fillStyle =
            `rgba(255,238,242,${0.16 + lum * 0.28})`;

          ctx.font = `${Math.max(5, cell * 0.75)}px monospace`;

          ctx.fillText(
            ch,
            xx + cell * 0.12,
            yy + cell * 0.52
          );

        } else if (mode === "ascii") {

          const ch = chars[
            Math.min(
              chars.length - 1,
              Math.floor(lum * (chars.length - 1))
            )
          ];

          ctx.fillStyle =
            `rgba(255,240,244,${0.5 + lum * 0.35})`;

          ctx.font = `${cell + 1}px monospace`;

          ctx.fillText(
            ch,
            xx,
            yy + cell * 0.52
          );
        }
      }
    }
  }


  // ==========================================
  // 11. DRAW AND ANIMATION LOOP
  // ==========================================

  function draw(now) {
    renderScene(now);
    quantize();
  }

  function loop(now) {
    if (playing) {
      draw(now);
    }

    raf = requestAnimationFrame(loop);
  }


  // ==========================================
  // 12. PLAY / PAUSE BUTTON
  // ==========================================

  playButton.addEventListener("click", () => {

    playing = !playing;

    if (playing) {

      // Keep animation timing correct after pausing.
      startTime += performance.now() - pausedAt;

      playButton.textContent = "Ⅱ";

      playButton.setAttribute(
        "aria-label",
        "Pause animation"
      );

    } else {

      pausedAt = performance.now();

      playButton.textContent = "▶";

      playButton.setAttribute(
        "aria-label",
        "Play animation"
      );
    }
  });


  // ==========================================
  // 13. REPLAY BUTTON
  // ==========================================

  replayButton.addEventListener("click", () => {

    startTime = performance.now();

    playing = true;

    playButton.textContent = "Ⅱ";

    playButton.setAttribute(
      "aria-label",
      "Pause animation"
    );

    draw(performance.now());
  });


  // ==========================================
  // 14. CHANGE DISPLAY MODE
  // ==========================================

  modeButton.addEventListener("click", () => {

    const modes = [
      "mosaic",
      "ascii",
      "smooth"
    ];

    const currentIndex = modes.indexOf(mode);

    mode = modes[
      (currentIndex + 1) % modes.length
    ];

    modeButton.textContent = mode.toUpperCase();

    draw(performance.now());
  });


  // ==========================================
  // 15. MOUSE / TOUCH INTERACTION
  // ==========================================

  canvas.addEventListener("pointerdown", e => {

    dragging = true;

    lastX = e.clientX;

    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", e => {

    if (!dragging) return;

    rotation += (e.clientX - lastX) * 0.003;

    lastX = e.clientX;

    draw(performance.now());
  });

  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });

  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });


  // ==========================================
  // 16. START EVERYTHING
  // ==========================================

  window.addEventListener(
    "resize",
    resize,
    { passive: true }
  );

  resize();

  raf = requestAnimationFrame(loop);

})();