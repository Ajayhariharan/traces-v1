import { clamp, lerp, smoothstep, valueNoise1D } from "./seededNoise";

export interface WorldRenderState {
  width: number;
  height: number;
  storyProgress: number; // 0..1 from ScrollTrigger
  ambientTime: number; // continuous seconds from rAF
  skyPlate: HTMLImageElement | null;
  nightPlate: HTMLImageElement | null;
  cameraZoom: number; // 1.0..1.35
  cameraPanY: number; // normalized vertical offset
  energyAwaken: number; // 0..1
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  overscan = 1.08,
  offsetX = 0,
  offsetY = 0
) {
  const iw = img.naturalWidth || 16;
  const ih = img.naturalHeight || 9;
  const scale = Math.max(w / iw, h / ih) * overscan;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) * 0.5 + offsetX;
  const dy = (h - dh) * 0.5 + offsetY;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * Fullscreen living mountain world renderer.
 * Every layer (sky, sun, clouds, distant peaks, midground peaks, fog, foreground cliffs)
 * renders independently with parallax and continuous ambient drift.
 */
export function renderLivingWorld(
  ctx: CanvasRenderingContext2D,
  state: WorldRenderState
): void {
  const { width: w, height: h, storyProgress: p, ambientTime: t } = state;
  const isPortrait = h > w * 1.05;

  // Transition weight from sunset world -> midnight storm mountain world (0.80 -> 0.90)
  const nightMix = smoothstep(0.8, 0.91, p);
  // Subtle fade into existing dark #team-roster background at exit (0.965 -> 1.0)
  const exitDarken = smoothstep(0.965, 1.0, p);
  // Entry wipe-in from yellow diagonal hero stripes (0.0 -> 0.08)
  const entryReveal = smoothstep(0.0, 0.08, p);

  // 1. SKY BASE (always extends to every edge of viewport — zero borders)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (nightMix < 0.99) {
    skyGrad.addColorStop(0, "#7c1f0e");
    skyGrad.addColorStop(0.32, "#c84617");
    skyGrad.addColorStop(0.62, "#e87822");
    skyGrad.addColorStop(1, "#1e2e3d");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Painted sunset sky plate (if loaded) — softly drifts with ambient wind
  if (state.skyPlate && nightMix < 0.98) {
    ctx.save();
    ctx.globalAlpha = 1 - nightMix;
    drawCoverImage(
      ctx,
      state.skyPlate,
      w,
      h,
      1.08 + (state.cameraZoom - 1) * 0.25,
      Math.sin(t * 0.09) * 14,
      state.cameraPanY * h * 0.08
    );
    ctx.restore();
  }

  // 2. GIANT ANIMATED SUN & CORONA RAYS (positioned higher on portrait screens)
  if (nightMix < 0.96) {
    const sunX = w * 0.5;
    const sunY = h * (isPortrait ? 0.34 : 0.38) + state.cameraPanY * h * 0.14;
    const sunR = Math.min(w, h) * (isPortrait ? 0.2 : 0.225) * (0.96 + 0.04 * state.cameraZoom);
    const pulse = 1 + Math.sin(t * 1.45) * 0.025 + state.energyAwaken * 0.08;

    ctx.save();
    ctx.globalAlpha = (1 - nightMix) * (0.35 + 0.65 * entryReveal);

    // Outer volumetric solar bloom
    const bloom = ctx.createRadialGradient(sunX, sunY, sunR * 0.35, sunX, sunY, sunR * 2.4 * pulse);
    bloom.addColorStop(0, "rgba(255, 240, 168, 0.82)");
    bloom.addColorStop(0.32, "rgba(255, 164, 52, 0.42)");
    bloom.addColorStop(0.68, "rgba(220, 74, 18, 0.14)");
    bloom.addColorStop(1, "rgba(220, 74, 18, 0)");
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Slowly rotating soft crepuscular rays
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.025);
    const rayCount = 12;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2;
      const rLen = sunR * (1.85 + 0.45 * Math.sin(t * 0.8 + i * 1.7));
      ctx.save();
      ctx.rotate(ang);
      const rGrad = ctx.createLinearGradient(0, 0, rLen, 0);
      rGrad.addColorStop(0, "rgba(255, 232, 148, 0.14)");
      rGrad.addColorStop(1, "rgba(255, 180, 60, 0)");
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(sunR * 0.5, -sunR * 0.05);
      ctx.lineTo(rLen, -sunR * 0.22);
      ctx.lineTo(rLen, sunR * 0.22);
      ctx.lineTo(sunR * 0.5, sunR * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Crisp luminous sun disc
    const disc = ctx.createRadialGradient(sunX, sunY - sunR * 0.12, sunR * 0.1, sunX, sunY, sunR * pulse);
    disc.addColorStop(0, "#fffbe0");
    disc.addColorStop(0.55, "#ffe078");
    disc.addColorStop(0.88, "#ff9d2f");
    disc.addColorStop(1, "rgba(255, 120, 24, 0.2)");
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 3. DRIFTING ATMOSPHERIC CLOUDS (move continuously even when scrolling stops!)
  if (nightMix < 0.95) {
    ctx.save();
    ctx.globalAlpha = (1 - nightMix) * 0.42;
    const cloudCount = isPortrait ? 5 : 8;
    for (let i = 0; i < cloudCount; i++) {
      const speed = 0.012 + (i % 3) * 0.008;
      const cx = (((i / cloudCount) + t * speed * (i % 2 === 0 ? 1 : -0.65)) % 1.4 - 0.2) * w;
      const cy = h * (0.14 + (i % 4) * 0.095) + state.cameraPanY * h * 0.09;
      const cw = w * (0.24 + (i % 3) * 0.1);
      const ch = h * (0.045 + (i % 2) * 0.025);
      const cg = ctx.createRadialGradient(cx, cy, cw * 0.1, cx, cy, cw * 0.65);
      cg.addColorStop(0, i % 2 === 0 ? "rgba(255, 168, 72, 0.36)" : "rgba(110, 28, 18, 0.42)");
      cg.addColorStop(1, "rgba(90, 20, 12, 0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.65, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Night mountain plate crossfade for finale (0.80 -> 0.91)
  if (nightMix > 0.01) {
    ctx.save();
    ctx.globalAlpha = nightMix;
    const nGrad = ctx.createLinearGradient(0, 0, 0, h);
    nGrad.addColorStop(0, "#050911");
    nGrad.addColorStop(0.55, "#0b1726");
    nGrad.addColorStop(1, "#060b0d");
    ctx.fillStyle = nGrad;
    ctx.fillRect(0, 0, w, h);

    if (state.nightPlate) {
      drawCoverImage(
        ctx,
        state.nightPlate,
        w,
        h,
        1.06 + (p - 0.8) * 0.2,
        Math.sin(t * 0.07) * 10,
        (p - 0.85) * 18
      );
    }

    // Dual-side subtle horizon glow (blue left, amber right)
    const blueGlow = ctx.createRadialGradient(w * 0.18, h * 0.45, 0, w * 0.18, h * 0.45, w * 0.46);
    blueGlow.addColorStop(0, "rgba(0, 168, 255, 0.22)");
    blueGlow.addColorStop(1, "rgba(0, 80, 180, 0)");
    ctx.fillStyle = blueGlow;
    ctx.fillRect(0, 0, w, h);

    const goldGlow = ctx.createRadialGradient(w * 0.82, h * 0.45, 0, w * 0.82, h * 0.45, w * 0.46);
    goldGlow.addColorStop(0, "rgba(255, 166, 36, 0.22)");
    goldGlow.addColorStop(1, "rgba(180, 72, 0, 0)");
    ctx.fillStyle = goldGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }

  // 4. MULTI-DEPTH PARALLAX MOUNTAINS (procedural ink-outlined silhouettes)
  // Fade mountain cliffs outward as the camera flies in for the close-up clasp (0.48 -> 0.68)
  const landscapePresence = (1 - smoothstep(0.49, 0.66, p)) * (1 - nightMix);
  if (landscapePresence > 0.01) {
    const camScale = lerp(1.0, 1.38, smoothstep(0.28, 0.56, p));
    const camDrop = smoothstep(0.32, 0.58, p) * h * 0.22;

    ctx.save();
    ctx.globalAlpha = landscapePresence;

    // Distant atmospheric blue ridge (slowest parallax)
    drawMountainRidge(ctx, w, h, h * 0.64 + camDrop * 0.35, h * 0.16, 1.0, "#243b4d", "#152532", 11, t * 0.02);

    // Midground jagged ridge (moderate parallax)
    drawMountainRidge(ctx, w, h, h * 0.72 + camDrop * 0.65, h * 0.19, 1.6, "#162634", "#090f15", 29, t * 0.04);

    // Drifting valley mist ribbon between midground and cliffs
    const fogGrad = ctx.createLinearGradient(0, h * 0.58, 0, h * 0.94);
    fogGrad.addColorStop(0, "rgba(255, 224, 178, 0)");
    fogGrad.addColorStop(0.55, `rgba(218, 228, 236, ${(0.18 + 0.07 * Math.sin(t * 0.55)).toFixed(3)})`);
    fogGrad.addColorStop(1, "rgba(18, 28, 38, 0.05)");
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, h * 0.56, w, h * 0.44);

    // Foreground Left Cliff (Ajay's perch) & Right Cliff (Gokul's perch)
    const spreadOut = smoothstep(0.38, 0.62, p) * w * 0.34;
    const cliffY = h * (isPortrait ? 0.72 : 0.7) + camDrop * 1.1;
    const cliffW = w * (isPortrait ? 0.36 : 0.29) * Math.min(1.18, camScale);

    drawCliff(ctx, -spreadOut, cliffY, cliffW, h - cliffY + 80, "left", state.energyAwaken, t);
    drawCliff(ctx, w + spreadOut, cliffY, cliffW, h - cliffY + 80, "right", state.energyAwaken, t);

    ctx.restore();
  }

  // 5. ENTRY: Subtle golden diagonal brush reveal from the yellow OUR TEAM hero (0.0 -> 0.08)
  if (entryReveal < 0.99) {
    ctx.save();
    ctx.globalAlpha = 1 - entryReveal;
    ctx.fillStyle = "#080907";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.24);
    const barW = w * 1.6;
    const offset = entryReveal * w * 0.9;
    ctx.fillStyle = "rgba(246, 255, 0, 0.26)";
    ctx.fillRect(-barW * 0.5 - offset, -h * 0.16, barW, h * 0.08);
    ctx.fillStyle = "rgba(255, 196, 48, 0.32)";
    ctx.fillRect(-barW * 0.5 + offset, h * 0.08, barW, h * 0.06);
    ctx.restore();
  }

  // 6. EXIT: Smooth fade into existing dark #team-roster background (#060b0d)
  if (exitDarken > 0.005) {
    ctx.save();
    ctx.globalAlpha = exitDarken;
    ctx.fillStyle = "#060b0d";
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawMountainRidge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseY: number,
  amp: number,
  freq: number,
  fill: string,
  stroke: string,
  seed: number,
  drift: number
) {
  const steps = 28;
  ctx.beginPath();
  ctx.moveTo(-20, h + 20);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = lerp(-20, w + 20, u);
    const n1 = valueNoise1D(u * 4.5 * freq + seed + drift);
    const n2 = valueNoise1D(u * 11.2 * freq + seed * 2.1);
    const valleyDip = 0.55 + 0.45 * Math.pow(Math.abs(u - 0.5) * 2, 1.3);
    const y = baseY - (n1 * 0.72 + n2 * 0.28) * amp * valleyDip;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w + 20, h + 20);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCliff(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  topY: number,
  cliffW: number,
  cliffH: number,
  side: "left" | "right",
  energyAwaken: number,
  t: number
) {
  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(anchorX, topY + cliffH);
  ctx.lineTo(anchorX, topY + 6);
  ctx.lineTo(anchorX + dir * cliffW * 0.45, topY - 4);
  ctx.lineTo(anchorX + dir * cliffW * 0.86, topY + 2);
  ctx.lineTo(anchorX + dir * cliffW, topY + 18);
  ctx.lineTo(anchorX + dir * cliffW * 0.82, topY + cliffH * 0.42);
  ctx.lineTo(anchorX + dir * cliffW * 0.92, topY + cliffH);
  ctx.closePath();

  const grad = ctx.createLinearGradient(anchorX, topY, anchorX + dir * cliffW, topY + cliffH * 0.6);
  if (side === "left") {
    grad.addColorStop(0, "#101b27");
    grad.addColorStop(0.75, "#193046");
    grad.addColorStop(1, "#0d1620");
  } else {
    grad.addColorStop(0, "#241812");
    grad.addColorStop(0.75, "#422713");
    grad.addColorStop(1, "#140f0c");
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "#080b10";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Warm rim light across top cliff ledge facing the central sunset
  ctx.beginPath();
  ctx.moveTo(anchorX, topY + 6);
  ctx.lineTo(anchorX + dir * cliffW * 0.45, topY - 4);
  ctx.lineTo(anchorX + dir * cliffW * 0.86, topY + 2);
  ctx.lineTo(anchorX + dir * cliffW, topY + 18);
  ctx.strokeStyle = side === "left" ? "rgba(105, 224, 255, 0.55)" : "rgba(255, 196, 68, 0.62)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Luminous elemental cracks glowing beneath their feet as power awakens
  if (energyAwaken > 0.05) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 7.2 + (side === "left" ? 0 : 2.1));
    ctx.strokeStyle =
      side === "left"
        ? `rgba(0, 225, 255, ${(clamp(energyAwaken) * pulse * 0.92).toFixed(3)})`
        : `rgba(255, 190, 40, ${(clamp(energyAwaken) * pulse * 0.92).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    const fx = anchorX + dir * cliffW * 0.56;
    ctx.beginPath();
    ctx.moveTo(fx, topY + 2);
    ctx.lineTo(fx + dir * 18, topY + 22);
    ctx.lineTo(fx + dir * 6, topY + 46);
    ctx.moveTo(fx, topY + 2);
    ctx.lineTo(fx - dir * 24, topY + 28);
    ctx.lineTo(fx - dir * 14, topY + 54);
    ctx.stroke();
  }

  ctx.restore();
}
