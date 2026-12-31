import { StaticEffectsContext } from "@/lib/adaptiveQuality";
import { useContext, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { visualConfig } from "@/config/visual";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useVisualQuality } from "@/hooks/useVisualQuality";
import { atmosphereFragmentShader, atmosphereVertexShader } from "./shaders/atmosphere";
import { energyStreamFragmentShader, energyStreamVertexShader } from "./shaders/energyStream";
import { particlesFragmentShader, particlesVertexShader } from "./shaders/particles";

/**
 * Nine procedural 3D curve definitions representing the 9 clubs of TRACES'27.
 * Each streams diagonally/horizontally behind the festival card for genuine depth.
 */
const STREAM_CONFIGS = [
  { yBase: -3.2, zBase: -2.4, arc: 1.55, radius: 0.11, speed: 0.72, phase: 0.0, core: "#00E5FF", edge: "#073B38", accent: "#EAFBFF" },
  { yBase: -2.35, zBase: -1.6, arc: -1.2, radius: 0.09, speed: 0.84, phase: 0.8, core: "#39FFD1", edge: "#073B38", accent: "#FFD580" },
  { yBase: -1.45, zBase: -3.2, arc: 1.9, radius: 0.13, speed: 0.62, phase: 1.5, core: "#3377FF", edge: "#071827", accent: "#00E5FF" },
  { yBase: -0.55, zBase: -2.0, arc: -0.95, radius: 0.08, speed: 0.94, phase: 2.3, core: "#00E5FF", edge: "#071827", accent: "#39FFD1" },
  { yBase: 0.35, zBase: -3.6, arc: 1.4, radius: 0.12, speed: 0.68, phase: 3.1, core: "#FFD580", edge: "#073B38", accent: "#EAFBFF" },
  { yBase: 1.25, zBase: -2.2, arc: -1.35, radius: 0.095, speed: 0.88, phase: 3.9, core: "#39FFD1", edge: "#071827", accent: "#00E5FF" },
  { yBase: 2.1, zBase: -3.0, arc: 1.75, radius: 0.115, speed: 0.65, phase: 4.7, core: "#3377FF", edge: "#073B38", accent: "#FFD580" },
  { yBase: 2.95, zBase: -1.9, arc: -1.1, radius: 0.085, speed: 0.92, phase: 5.5, core: "#00E5FF", edge: "#073B38", accent: "#39FFD1" },
  { yBase: 3.7, zBase: -2.8, arc: 1.35, radius: 0.10, speed: 0.76, phase: 6.2, core: "#39FFD1", edge: "#071827", accent: "#EAFBFF" },
] as const;

export function BifrostEnvironment({
  className = "",
  intensity = 1,
}: {
  className?: string;
  intensity?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const intensityRef = useRef<number>(intensity);
  const reducedMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const staticEffects = useContext(StaticEffectsContext);
  const quality = useVisualQuality(!staticEffects && !reducedMotion && !failed);

  useEffect(() => {
    intensityRef.current = Math.max(0.1, Math.min(1, intensity));
  }, [intensity]);

  const shouldUseWebGL =
    visualConfig.livingBifrost && quality.webglAvailable && !reducedMotion;

  useEffect(() => {
    if (!shouldUseWebGL) return;
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / Math.max(height, 1), 0.1, 60);
    camera.position.set(0, 0, 8.8);

    const fallback = () => setFailed(true);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        failIfMajorPerformanceCaveat: true,
      });
    } catch {
      fallback();
      return;
    }
    renderer.debug.onShaderError = fallback;
    renderer.domElement.addEventListener("webglcontextlost", fallback);
    const dpr = Math.min(window.devicePixelRatio || 1, quality.dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.pointerEvents = "none";
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);

    const disposables: { dispose: () => void }[] = [];
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);

    // Layer 3: Atmospheric flowing fog plane
    let fogMat: THREE.ShaderMaterial | null = null;
    if (visualConfig.atmosphericFog) {
      const fogGeo = new THREE.PlaneGeometry(28, 18);
      fogMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeepEmerald: { value: new THREE.Color("#073B38") },
          uCosmicBlue: { value: new THREE.Color("#071827") },
          uBifrostCyan: { value: new THREE.Color("#00E5FF") },
        },
        vertexShader: atmosphereVertexShader,
        fragmentShader: atmosphereFragmentShader,
        transparent: true,
        depthWrite: false,
      });
      const fogMesh = new THREE.Mesh(fogGeo, fogMat);
      fogMesh.position.z = -5.5;
      scene.add(fogMesh);
      disposables.push(fogGeo, fogMat);
    }

    // Layer 4: Nine procedural 3D Bifrost energy streams
    const streamMats: THREE.ShaderMaterial[] = [];
    if (visualConfig.energyStreams) {
      STREAM_CONFIGS.forEach((cfg, idx) => {
        const pts: THREE.Vector3[] = [];
        const span = 18;
        for (let i = 0; i <= 6; i++) {
          const t = i / 6;
          const x = -span / 2 + t * span;
          const y =
            cfg.yBase +
            Math.sin(t * Math.PI * 1.45 + idx * 0.55) * cfg.arc * 0.65 +
            (t - 0.5) * (idx % 2 === 0 ? 1.1 : -1.0);
          const z = cfg.zBase + Math.cos(t * Math.PI * 2 + idx) * 0.85;
          pts.push(new THREE.Vector3(x, y, z));
        }

        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(
          curve,
          quality.streamSegments,
          cfg.radius,
          quality.streamRadialSegments,
          false
        );

        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uSpeed: { value: cfg.speed },
            uPhase: { value: cfg.phase },
            uAmp: { value: 0.16 + (idx % 3) * 0.04 },
            uPointer: { value: pointerCurrent },
            uPointerStrength: { value: visualConfig.interactiveLighting ? 1.0 : 0.0 },
            uColorCore: { value: new THREE.Color(cfg.core) },
            uColorEdge: { value: new THREE.Color(cfg.edge) },
            uColorAccent: { value: new THREE.Color(cfg.accent) },
            uOpacity: { value: quality.tier === "low" ? 0.52 : 0.68 },
          },
          vertexShader: energyStreamVertexShader,
          fragmentShader: energyStreamFragmentShader,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });

        const mesh = new THREE.Mesh(geo, mat);
        scene.add(mesh);
        streamMats.push(mat);
        disposables.push(geo, mat);
      });
    }

    // Layer 2 & 5: Distant stars + foreground glowing sparks
    let particleMat: THREE.ShaderMaterial | null = null;
    if (visualConfig.particleEffects) {
      const count = quality.particleCount;
      const positions = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const phases = new Float32Array(count);
      const colorMix = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        // Deterministic-feeling spread across cosmic depth
        positions[i * 3] = (Math.random() - 0.5) * 26;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        positions[i * 3 + 2] = -8 + Math.random() * 12;
        sizes[i] = 0.7 + Math.random() * (quality.tier === "low" ? 1.8 : 2.5);
        phases[i] = Math.random() * Math.PI * 2;
        colorMix[i] = Math.random();
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      pGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
      pGeo.setAttribute("aColorMix", new THREE.BufferAttribute(colorMix, 1));

      particleMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: dpr },
          uPointer: { value: pointerCurrent },
          uPointerStrength: { value: visualConfig.interactiveLighting ? 1.0 : 0.0 },
          uColorCyan: { value: new THREE.Color("#00E5FF") },
          uColorEmerald: { value: new THREE.Color("#39FFD1") },
          uColorGold: { value: new THREE.Color("#FFD580") },
          uOpacity: { value: quality.tier === "low" ? 0.65 : 0.8 },
        },
        vertexShader: particlesVertexShader,
        fragmentShader: particlesFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(pGeo, particleMat);
      scene.add(points);
      disposables.push(pGeo, particleMat);
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!visualConfig.interactiveLighting) return;
      pointerTarget.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerTarget.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener("resize", onResize, { passive: true });

    let isVisible = true;
    let isTabActive = !document.hidden;
    let rafId = 0;
    let lastOpacityCheck = 0;
    let isOpaqueEnough = true;
    const clock = new THREE.Clock();

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    const onVisibilityChange = () => {
      isTabActive = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Check if container or immediate parent (e.g. sec2BgRef on Home.tsx) is hidden at opacity: 0
    // Avoids wasting phone GPU rendering 9 shader tubes & fBm mist underneath Hammer/Blueprint/Building!
    const checkEffectiveOpacity = (nowMs: number) => {
      if (nowMs - lastOpacityCheck < 180) return isOpaqueEnough;
      lastOpacityCheck = nowMs;
      let el: HTMLElement | null = container;
      let depth = 0;
      while (el && depth < 3) {
        const op = parseFloat(window.getComputedStyle(el).opacity || "1");
        if (op <= 0.015) {
          isOpaqueEnough = false;
          return false;
        }
        el = el.parentElement;
        depth += 1;
      }
      isOpaqueEnough = true;
      return true;
    };

    let lastFrame = -Infinity;
    const renderLoop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(renderLoop);
      if (!isVisible || !isTabActive || !checkEffectiveOpacity(nowMs)) return;

      if (quality.tier === "low" && nowMs - lastFrame < 32) return;
      lastFrame = nowMs;
      const t = clock.getElapsedTime();
      const amp = intensityRef.current;
      pointerCurrent.lerp(pointerTarget, 0.06);

      if (fogMat) fogMat.uniforms.uTime.value = t;
      if (particleMat) {
        particleMat.uniforms.uTime.value = t;
        particleMat.uniforms.uOpacity.value = (quality.tier === "low" ? 0.65 : 0.8) * amp;
      }
      const baseStreamOpacity = quality.tier === "low" ? 0.38 : 0.48;
      for (let i = 0; i < streamMats.length; i++) {
        streamMats[i].uniforms.uTime.value = t;
        streamMats[i].uniforms.uOpacity.value = baseStreamOpacity * amp;
      }

      // Very subtle camera parallax drift
      camera.position.x = pointerCurrent.x * 0.28;
      camera.position.y = pointerCurrent.y * 0.16;
      camera.lookAt(0, 0, -2.0);

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      io.disconnect();
      disposables.forEach((d) => d.dispose());
      canvas.removeEventListener("webglcontextlost", fallback);
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [shouldUseWebGL, quality.dprCap, quality.particleCount, quality.streamRadialSegments, quality.streamSegments, quality.tier]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`bifrost-environment ${className}`}
    >
      {!shouldUseWebGL && (
        <div className="bifrost-css-fallback">
          {!staticEffects && !reducedMotion && (
            <svg width="100%" height="100%" viewBox="0 0 1200 800" preserveAspectRatio="none" fill="none" opacity={intensity}>
              {STREAM_CONFIGS.map(({ core, arc, speed, yBase }, i) => {
                const y = 400 - yBase * 78;
                const bend = arc * 105;
                const curve = (offset: number) =>
                  `M-20 ${y} C340 ${y + offset} 840 ${y - offset} 1220 ${y}`;
                return (
                  <g key={i} stroke={core}>
                    {[12, 2, 1].map((width, layer) => (
                      <path key={width} d={curve(bend)} strokeWidth={width}
                        strokeOpacity={[0.055, 0.22, 0.78][layer]}
                        strokeDasharray={layer === 2 ? "2 23" : undefined}>
                        <animate attributeName="d" dur={`${12 / speed}s`} repeatCount="indefinite"
                          values={`${curve(bend)};${curve(-bend)};${curve(bend)}`}
                          calcMode="spline" keyTimes="0;0.5;1" keySplines=".42 0 .58 1;.42 0 .58 1" />
                        {layer === 2 && <animate attributeName="stroke-dashoffset" from="250" to="0"
                          dur={`${4 / speed}s`} repeatCount="indefinite" />}
                      </path>
                    ))}
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      )}
    </div>
  );
}
