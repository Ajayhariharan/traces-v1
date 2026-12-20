import { useEffect, useRef } from "react";

interface StarDot {
  x: number; // % of stage width (0..100)
  y: number; // % of sky canvas height (0..100 of top 62% of stage)
  strength: number; // 0..1 brightness tier
  r: number;
  g: number;
  b: number;
  speed: number;
  phase: number;
  blinkStyle: "shine" | "blink";
}

// Exact star positions & colors sampled from background.jpg (top 62% sky region, y <= 468px)
const DETECTED_STARS: Array<[number, number, number, number, number, number]> = [
  [56.32, 5.82, 1.0, 230, 245, 255],
  [45.76, 16.14, 1.0, 236, 243, 255],
  [25.67, 14.95, 1.0, 220, 240, 255],
  [33.26, 20.63, 1.0, 216, 226, 251],
  [55.13, 2.91, 0.92, 183, 203, 227],
  [35.04, 11.38, 0.79, 167, 176, 193],
  [39.51, 13.1, 0.78, 162, 176, 202],
  [58.71, 9.92, 0.76, 173, 196, 227],
  [52.83, 18.65, 0.7, 179, 200, 227],
  [50.82, 6.22, 0.67, 140, 149, 166],
  [33.71, 13.1, 0.65, 141, 148, 167],
  [28.57, 11.64, 0.63, 133, 146, 165],
  [33.71, 11.64, 0.57, 125, 133, 152],
  [56.55, 1.06, 0.56, 116, 127, 145],
  [60.34, 15.08, 0.55, 125, 136, 156],
  [57.96, 13.89, 0.54, 151, 177, 210],
  [55.58, 13.1, 0.53, 123, 139, 165],
  [37.43, 11.64, 0.5, 112, 118, 140],
  [69.35, 16.01, 0.49, 129, 130, 160],
  [47.77, 5.95, 0.49, 105, 116, 144],
  [40.92, 7.01, 0.49, 102, 117, 136],
  [44.72, 6.08, 0.49, 103, 111, 132],
  [30.28, 26.46, 0.46, 110, 127, 155],
  [49.48, 20.11, 0.45, 114, 130, 163],
  [55.43, 0.66, 0.43, 93, 102, 119],
  [26.86, 17.06, 0.42, 91, 102, 120],
  [59.0, 15.48, 0.41, 101, 116, 139],
  [38.84, 5.82, 0.41, 87, 99, 115],
  [59.67, 8.6, 0.39, 102, 121, 154],
  [57.81, 11.38, 0.39, 98, 118, 145],
  [42.71, 18.92, 0.39, 95, 105, 132],
  [47.02, 4.89, 0.39, 85, 94, 111],
  [38.69, 23.28, 0.39, 103, 109, 141],
  [47.84, 12.7, 0.38, 86, 101, 122],
  [59.15, 14.68, 0.38, 99, 113, 139],
  [43.82, 24.47, 0.38, 98, 113, 146],
  [30.65, 25.79, 0.38, 91, 106, 129],
  [66.44, 18.39, 0.38, 103, 104, 132],
  [62.28, 12.04, 0.36, 104, 119, 148],
  [41.37, 7.01, 0.35, 80, 91, 111],
  [41.0, 9.92, 0.35, 76, 87, 107],
  [23.59, 14.55, 0.35, 77, 90, 109],
  [52.68, 2.91, 0.34, 76, 85, 102],
  [70.01, 20.5, 0.34, 90, 100, 125],
  [49.18, 11.51, 0.34, 76, 91, 110],
  [29.54, 8.86, 0.34, 76, 87, 105],
  [44.57, 0.79, 0.33, 72, 81, 98],
  [70.83, 18.78, 0.33, 82, 97, 120],
  [71.65, 17.99, 0.32, 80, 92, 114],
  [57.96, 8.2, 0.32, 76, 88, 112],
  [36.46, 3.97, 0.31, 72, 79, 97],
  [29.76, 12.57, 0.3, 69, 80, 98],
  [63.99, 13.76, 0.3, 105, 108, 141],
  [66.15, 2.51, 0.29, 69, 86, 106],
  [43.6, 1.72, 0.29, 65, 74, 89],
  [35.86, 16.53, 0.29, 78, 84, 108],
  [58.63, 11.38, 0.29, 89, 113, 147],
  [62.28, 13.36, 0.29, 96, 115, 145],
  [48.59, 2.51, 0.28, 62, 73, 91],
  [56.55, 17.46, 0.28, 74, 90, 113],
  [61.16, 15.48, 0.28, 77, 83, 105],
  [38.99, 0.66, 0.27, 63, 72, 87],
  [53.87, 13.23, 0.27, 73, 86, 105],
  [28.27, 15.34, 0.27, 63, 76, 93],
  [69.57, 19.71, 0.27, 77, 84, 110],
  [46.5, 8.07, 0.27, 64, 72, 85],
  [51.49, 19.18, 0.26, 81, 100, 133],
  [44.12, 8.86, 0.26, 63, 74, 96],
  [54.09, 5.03, 0.26, 60, 69, 86],
  [50.07, 7.01, 0.26, 60, 68, 87],
  [37.35, 9.92, 0.26, 59, 73, 100],
  [37.13, 13.76, 0.25, 66, 73, 92],
  [33.93, 23.68, 0.25, 67, 75, 98],
  [49.85, 17.99, 0.25, 79, 100, 131],
  [42.34, 6.88, 0.25, 58, 69, 87],
  [39.96, 15.08, 0.25, 70, 78, 101],
  [47.54, 2.78, 0.25, 53, 64, 84],
  [43.45, 14.55, 0.24, 59, 70, 90],
  [59.15, 2.25, 0.24, 54, 71, 89],
  [45.76, 23.15, 0.24, 66, 81, 110],
  [51.56, 7.28, 0.23, 55, 64, 81],
  [52.16, 9.79, 0.22, 57, 66, 83],
  [39.43, 11.51, 0.22, 56, 65, 82],
  [65.1, 17.72, 0.22, 108, 91, 133],
];

const SKY_HEIGHT_RATIO = 0.62;

function buildStars(): StarDot[] {
  const list: StarDot[] = DETECTED_STARS.map(([x, yStagePct, s, r, g, b], idx) => ({
    x: x / 100,
    y: yStagePct / (100 * SKY_HEIGHT_RATIO),
    strength: s,
    r: Math.min(255, r + 40),
    g: Math.min(255, g + 40),
    b: Math.min(255, b + 35),
    speed: s > 0.55 ? 1.1 + (idx % 5) * 0.28 : 1.8 + (idx % 7) * 0.45,
    phase: (idx * 1.37) % (Math.PI * 2),
    blinkStyle: s >= 0.53 ? "shine" : "blink",
  }));

  // Deterministic micro-twinkle dots across the central starry sky opening
  let seed = 202701;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 36; i++) {
    const xPct = 28 + rand() * 38;
    const yStagePct = 1.5 + rand() * 21;
    list.push({
      x: xPct / 100,
      y: yStagePct / (100 * SKY_HEIGHT_RATIO),
      strength: 0.16 + rand() * 0.24,
      r: 205 + Math.floor(rand() * 50),
      g: 222 + Math.floor(rand() * 33),
      b: 255,
      speed: 2.0 + rand() * 2.8,
      phase: rand() * Math.PI * 2,
      blinkStyle: "blink",
    });
  }
  return list;
}

function createTileableNoise(w: number, h: number, baseFx: number, baseFy: number, seed: number): Float32Array {
  const out = new Float32Array(w * h);
  let state = seed >>> 0;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  let amp = 0.55;
  let norm = 0;
  for (let o = 0; o < 5; o++) {
    const fx = baseFx << o;
    const fy = baseFy << o;
    const grid = new Float32Array(fx * fy);
    for (let i = 0; i < grid.length; i++) grid[i] = rand();

    for (let py = 0; py < h; py++) {
      const gy = (py / h) * fy;
      const y0 = Math.floor(gy) % fy;
      const y1 = (y0 + 1) % fy;
      const ty = gy - Math.floor(gy);
      const uy = ty * ty * (3 - 2 * ty);

      for (let px = 0; px < w; px++) {
        const gx = (px / w) * fx;
        const x0 = Math.floor(gx) % fx;
        const x1 = (x0 + 1) % fx;
        const tx = gx - Math.floor(gx);
        const ux = tx * tx * (3 - 2 * tx);

        const c00 = grid[y0 * fx + x0]!;
        const c10 = grid[y0 * fx + x1]!;
        const c01 = grid[y1 * fx + x0]!;
        const c11 = grid[y1 * fx + x1]!;

        const v = (c00 * (1 - ux) + c10 * ux) * (1 - uy) + (c01 * (1 - ux) + c11 * ux) * uy;
        out[py * w + px]! += v * amp;
      }
    }
    norm += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i]! /= norm;
  return out;
}

function buildCloudLayerCanvas(opts: {
  w: number;
  h: number;
  seed1: number;
  seed2: number;
  baseFx: number;
  maxAlpha: number;
  topMaskPower: number;
  clearStarCenter: boolean;
}): HTMLCanvasElement {
  const { w, h, seed1, seed2, baseFx, maxAlpha, topMaskPower, clearStarCenter } = opts;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const n1 = createTileableNoise(w, h, baseFx, 3, seed1);
  const n2 = createTileableNoise(w, h, baseFx - 1, 3, seed2);
  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  for (let y = 0; y < h; y++) {
    const yn = y / h;
    // Fade smoothly toward bottom sky horizon so clouds tuck naturally behind mountain ridges
    const vertEnv = Math.pow(Math.max(0, 1 - yn * 0.92), topMaskPower) * Math.min(1, yn / 0.08 + 0.35);

    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const dRaw = (n1[idx]! - 0.44) / 0.35;
      const density = dRaw <= 0 ? 0 : Math.pow(Math.min(1, dRaw), 1.35);

      const rimPink = Math.max(0, Math.min(1, (n2[idx]! - 0.48) / 0.32)) * density;
      const rimBlue = Math.max(0, Math.min(1, (0.52 - n2[idx]!) / 0.32)) * density;

      let alpha = density * vertEnv * maxAlpha;
      if (clearStarCenter) {
        // Keep a bit thinner over top-center starry patch while still allowing wispy edges to pass
        const xn = x / w;
        const distCenter = Math.hypot((xn - 0.5) * 1.4, (yn - 0.22) * 2.2);
        const hole = Math.min(1, Math.max(0.35, distCenter * 1.1));
        alpha *= hole;
      }

      const off = idx * 4;
      data[off] = Math.min(255, Math.round(38 + rimPink * 155 + rimBlue * 28));
      data[off + 1] = Math.min(255, Math.round(42 + rimPink * 48 + rimBlue * 88));
      data[off + 2] = Math.min(255, Math.round(76 + rimPink * 94 + rimBlue * 145));
      data[off + 3] = Math.min(255, Math.round(alpha));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}

/**
 * Sky animation layer inside the locked 16:9 stage:
 * - Gently blinking and shining stars aligned directly over the sky star dots
 * - Slowly drifting seamless pink/indigo storm cloud wisps behind the TRACES logo & mountains
 */
export function SkyAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const stars = buildStars();
    const highClouds = buildCloudLayerCanvas({
      w: 448,
      h: 224,
      seed1: 1103,
      seed2: 2909,
      baseFx: 5,
      maxAlpha: 132,
      topMaskPower: 0.85,
      clearStarCenter: true,
    });
    const lowMistClouds = buildCloudLayerCanvas({
      w: 448,
      h: 224,
      seed1: 4721,
      seed2: 8317,
      baseFx: 4,
      maxAlpha: 112,
      topMaskPower: 0.55,
      clearStarCenter: false,
    });

    let width = 1;
    let height = 1;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.min(2688, Math.round(rect.width)));
      height = Math.max(1, Math.min(1000, Math.round(rect.height)));
      canvas.width = Math.min(2688, Math.round(width * dpr));
      canvas.height = Math.min(1664, Math.round(height * dpr));
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawFourPointStar = (cx: number, cy: number, r: number, alpha: number, rgb: string) => {
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      const inner = r * 0.16;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : inner;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const startTime = performance.now();
    let rafId = 0;

    const drawWrappedCloud = (cloud: HTMLCanvasElement, offsetNormX: number, yTop: number, drawH: number, alpha: number) => {
      const wrap = ((offsetNormX % 1) + 1) % 1;
      const sx = wrap * width;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(cloud, sx - width, yTop, width + 1, drawH);
      ctx.drawImage(cloud, sx, yTop, width + 1, drawH);
      ctx.restore();
    };

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const elapsedSec = (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling & blinking stars in the clear sky opening
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const scaleUnit = width / 900;

      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]!;
        const wave = 0.5 + 0.5 * Math.sin(elapsedSec * st.speed + st.phase);
        const harmonic = 0.5 + 0.5 * Math.sin(elapsedSec * (st.speed * 1.93) + st.phase * 2.1);

        const px = st.x * width;
        const py = st.y * height;
        const rgb = `${st.r}, ${st.g}, ${st.b}`;

        if (st.blinkStyle === "shine") {
          const shine = 0.25 + 0.75 * (wave * 0.72 + harmonic * 0.28);
          const haloR = (4.5 + st.strength * 7.5) * scaleUnit * (0.78 + 0.38 * shine);
          const halo = ctx.createRadialGradient(px, py, 0, px, py, haloR);
          halo.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * shine).toFixed(3)})`);
          halo.addColorStop(0.28, `rgba(${rgb}, ${(0.46 * shine).toFixed(3)})`);
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(px, py, haloR, 0, Math.PI * 2);
          ctx.fill();

          if (shine > 0.58) {
            const rayAlpha = ((shine - 0.58) / 0.42) * 0.75;
            const rayR = (4.2 + st.strength * 4.5) * scaleUnit * (0.85 + 0.25 * shine);
            drawFourPointStar(px, py, rayR, rayAlpha, rgb);
          }
        } else {
          // Crisp star blink pulse
          const blink = Math.pow(wave, 2.2) * 0.8 + harmonic * 0.2;
          if (blink < 0.14) continue;
          const dotR = (1.1 + st.strength * 1.9) * scaleUnit * (0.75 + 0.45 * blink);
          const dot = ctx.createRadialGradient(px, py, 0, px, py, dotR * 2.2);
          dot.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * blink).toFixed(3)})`);
          dot.addColorStop(0.4, `rgba(${rgb}, ${(0.45 * blink).toFixed(3)})`);
          dot.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = dot;
          ctx.beginPath();
          ctx.arc(px, py, dotR * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. Two slowly drifting seamless storm-cloud & horizon-mist layers
      // Upper wispy storm clouds drifting slowly right (~85s per full width)
      drawWrappedCloud(highClouds, elapsedSec / 85, 0, height * 0.88, 0.58);
      // Lower horizon storm clouds drifting slowly left (~62s per full width)
      drawWrappedCloud(lowMistClouds, -elapsedSec / 62, height * 0.2, height * 0.8, 0.52);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        left: 0,
        top: 0,
        width: "100%",
        height: "62%",
      }}
      className="pointer-events-none absolute z-[3] select-none"
    />
  );
}
