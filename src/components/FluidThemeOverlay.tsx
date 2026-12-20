import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";

const SETTINGS = {
  simResolution: 128,
  dyeResolution: 256,
  velocityDissipation: 0.95,
  dyeDissipation: 0.96,
  pressureIterations: 8,
  curlStrength: 1.8,
  splatRadius: 0.000095,
  splatForce: 2600,
  revealSize: 2.85,
  edgeSoftness: 0.46,
  edgeWidth: 0.02,
} as const;

const VERTEX_PASS_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const VERTEX_MESH_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CURL_SHADER = `
  precision highp float;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  varying vec2 vUv;
  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_SHADER = `
  precision highp float;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;
  varying vec2 vUv;
  void main() {
    float L = texture2D(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
    float C = texture2D(uCurl, vUv).x;
    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    float len = length(force) + 0.0001;
    force = force / len * uCurlStrength * C;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity += force * uDt;
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const ADVECTION_SHADER = `
  precision highp float;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  uniform float uDt;
  uniform float uDissipation;
  varying vec2 vUv;
  vec4 bilerp(sampler2D sam, vec2 uv, vec2 tsize) {
    vec2 st = uv / tsize - 0.5;
    vec2 iuv = floor(st);
    vec2 fuv = fract(st);
    vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
    vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
    vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
    vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
    return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
  }
  void main() {
    vec2 coord = vUv - uDt * texture2D(uVelocity, vUv).xy * uTexelSize;
    vec4 result = uDissipation * bilerp(uSource, coord, uTexelSize);
    gl_FragColor = result;
  }
`;

const SPLAT_SHADER = `
  precision highp float;
  uniform sampler2D uTarget;
  uniform float uAspectRatio;
  uniform vec2 uPoint;
  uniform vec3 uColor;
  uniform float uRadius;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - uPoint;
    p.x *= uAspectRatio;
    vec3 splat = exp(-dot(p, p) / uRadius) * uColor;
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat, 1.0);
  }
`;

const DIVERGENCE_SHADER = `
  precision highp float;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  varying vec2 vUv;
  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const PRESSURE_SHADER = `
  precision highp float;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;
  varying vec2 vUv;
  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float C = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - C) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUB_SHADER = `
  precision highp float;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  varying vec2 vUv;
  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity -= vec2(R - L, T - B) * 0.5;
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const THEME_INVERSION_SHADER = `
  precision highp float;
  uniform sampler2D uDye;
  uniform float uRevealSize;
  uniform float uEdgeSoftness;
  uniform float uEdgeWidth;
  varying vec2 vUv;

  void main() {
    float dye = texture2D(uDye, vUv).r;
    float raw = clamp(dye * uRevealSize, 0.0, 2.5);

    // Outer electric storm blue aura
    float outer = smoothstep(0.08, 0.55, raw);
    // Mid-wave intense cyan lightning field
    float mid = smoothstep(0.32, 0.92, raw);
    // Thin Odinforce gold energy ridge along the fluid crest
    float ridge = smoothstep(0.42, 0.62, raw) * (1.0 - smoothstep(0.68, 1.05, raw));
    // Hot white-blue lightning core only at peak density
    float core = smoothstep(0.95, 1.55, raw);

    vec3 stormBlue = vec3(0.05, 0.42, 0.92);
    vec3 arcCyan = vec3(0.22, 0.74, 0.97);
    vec3 odinGold = vec3(1.0, 0.82, 0.40);
    vec3 lightningWhite = vec3(0.90, 0.97, 1.0);

    vec3 color = mix(stormBlue, arcCyan, mid);
    color = mix(color, odinGold, ridge * 0.85);
    color = mix(color, lightningWhite, core * 0.55);

    float alpha = clamp(outer * 0.24 + mid * 0.16 + ridge * 0.22 + core * 0.18, 0.0, 0.48);
    gl_FragColor = vec4(color, alpha);
  }
`;

interface DoubleFBO {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
  dispose: () => void;
}

/**
 * GPU Navier-Stokes fluid theme-inversion overlay (ported from aj portfolio).
 * Uses mix-blend-mode: difference so moving the cursor reveals Dark over Light and Light over Dark.
 */
export function FluidThemeOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;

    const quadScene = new THREE.Scene();
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const mainScene = new THREE.Scene();
    const mainCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    mainCamera.position.set(0, 0, 5);

    const texType = THREE.HalfFloatType;
    const createRT = (w: number, h: number, filter: THREE.MagnificationTextureFilter) =>
      new THREE.WebGLRenderTarget(w, h, {
        minFilter: filter,
        magFilter: filter,
        format: THREE.RGBAFormat,
        type: texType,
        depthBuffer: false,
        stencilBuffer: false,
      });

    const createDoubleFBO = (
      w: number,
      h: number,
      filter: THREE.MagnificationTextureFilter
    ): DoubleFBO => {
      const fbo: DoubleFBO = {
        read: createRT(w, h, filter),
        write: createRT(w, h, filter),
        swap() {
          const temp = this.read;
          this.read = this.write;
          this.write = temp;
        },
        dispose() {
          this.read.dispose();
          this.write.dispose();
        },
      };
      return fbo;
    };

    const simW = SETTINGS.simResolution;
    const simH = SETTINGS.simResolution;
    const dyeW = SETTINGS.dyeResolution;
    const dyeH = SETTINGS.dyeResolution;

    const velocity = createDoubleFBO(simW, simH, THREE.LinearFilter);
    const pressure = createDoubleFBO(simW, simH, THREE.NearestFilter);
    const dye = createDoubleFBO(dyeW, dyeH, THREE.LinearFilter);
    const curlRT = createRT(simW, simH, THREE.NearestFilter);
    const divergenceRT = createRT(simW, simH, THREE.NearestFilter);

    const simTexelSize = new THREE.Vector2(1 / simW, 1 / simH);
    const dyeTexelSize = new THREE.Vector2(1 / dyeW, 1 / dyeH);

    const makePassMat = (
      frag: string,
      uniforms: Record<string, THREE.IUniform<unknown>>
    ) =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_PASS_SHADER,
        fragmentShader: frag,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });

    const curlMat = makePassMat(CURL_SHADER, {
      uVelocity: { value: null },
      uTexelSize: { value: simTexelSize },
    });
    const vorticityMat = makePassMat(VORTICITY_SHADER, {
      uVelocity: { value: null },
      uCurl: { value: null },
      uTexelSize: { value: simTexelSize },
      uCurlStrength: { value: SETTINGS.curlStrength },
      uDt: { value: 0.016 },
    });
    const advectionMat = makePassMat(ADVECTION_SHADER, {
      uVelocity: { value: null },
      uSource: { value: null },
      uTexelSize: { value: simTexelSize },
      uDt: { value: 1.0 },
      uDissipation: { value: SETTINGS.velocityDissipation },
    });
    const splatMat = makePassMat(SPLAT_SHADER, {
      uTarget: { value: null },
      uAspectRatio: { value: 1.0 },
      uPoint: { value: new THREE.Vector2(0.5, 0.5) },
      uColor: { value: new THREE.Vector3(0, 0, 0) },
      uRadius: { value: SETTINGS.splatRadius },
    });
    const divergenceMat = makePassMat(DIVERGENCE_SHADER, {
      uVelocity: { value: null },
      uTexelSize: { value: simTexelSize },
    });
    const pressureMat = makePassMat(PRESSURE_SHADER, {
      uPressure: { value: null },
      uDivergence: { value: null },
      uTexelSize: { value: simTexelSize },
    });
    const gradientSubMat = makePassMat(GRADIENT_SUB_SHADER, {
      uPressure: { value: null },
      uVelocity: { value: null },
      uTexelSize: { value: simTexelSize },
    });

    const maskMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX_MESH_SHADER,
      fragmentShader: THEME_INVERSION_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uDye: { value: null },
        uRevealSize: { value: SETTINGS.revealSize },
        uEdgeSoftness: { value: SETTINGS.edgeSoftness },
        uEdgeWidth: { value: SETTINGS.edgeWidth },
      },
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMesh = new THREE.Mesh(quadGeo, curlMat);
    quadScene.add(quadMesh);

    const planeGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const planeMesh = new THREE.Mesh(planeGeo, maskMaterial);
    mainScene.add(planeMesh);

    const renderPass = (mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget) => {
      quadMesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(quadScene, quadCamera);
    };

    const targetMouse = { x: 0.5, y: 0.5 };
    const trailMouse = { x: 0.5, y: 0.5 };
    const prevTrail = { x: 0.5, y: 0.5 };
    let pointerActive = false;
    let activeFrames = 0;
    let isClean = true;
    let animId: number | null = null;
    let width = 1;
    let height = 1;

    const isAllowedArea = (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY);
      if (!el) return true;
      if (el.closest("header button, header a, #traces-navigation-sidebar")) {
        return false;
      }
      return true;
    };

    const step = () => {
      if (activeFrames <= 0 && !pointerActive) {
        if (!isClean) {
          renderer.setRenderTarget(null);
          renderer.clear();
          canvas.style.visibility = "hidden";
          isClean = true;
        }
        return;
      }

      activeFrames--;
      const aspect = width / height;

      // Advance lagged emitter behind the live pointer so fluid strictly trails behind the cursor
      const dxLag = targetMouse.x - trailMouse.x;
      const dyLag = targetMouse.y - trailMouse.y;
      const lagDist = Math.hypot(dxLag, dyLag);

      if (pointerActive || lagDist > 0.0006) {
        prevTrail.x = trailMouse.x;
        prevTrail.y = trailMouse.y;

        // Keep emitter trailing slightly behind the cursor head
        trailMouse.x += dxLag * 0.34;
        trailMouse.y += dyLag * 0.34;

        const segX = trailMouse.x - prevTrail.x;
        const segY = trailMouse.y - prevTrail.y;
        const segDist = Math.hypot(segX, segY);

        if (segDist > 0.0004) {
          const steps = Math.min(5, Math.max(1, Math.ceil(segDist / 0.007)));
          // Reverse velocity slightly so fluid wakes backward behind the cursor instead of shooting ahead
          const wakeVx = (-segX * SETTINGS.splatForce) / steps;
          const wakeVy = (-segY * SETTINGS.splatForce) / steps;

          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const px = prevTrail.x + segX * t;
            const py = prevTrail.y + segY * t;

            splatMat.uniforms.uTarget.value = velocity.read.texture;
            splatMat.uniforms.uAspectRatio.value = aspect;
            (splatMat.uniforms.uPoint.value as THREE.Vector2).set(px, py);
            (splatMat.uniforms.uColor.value as THREE.Vector3).set(wakeVx, wakeVy, 0.0);
            splatMat.uniforms.uRadius.value = SETTINGS.splatRadius;
            renderPass(splatMat, velocity.write);
            velocity.swap();

            splatMat.uniforms.uTarget.value = dye.read.texture;
            (splatMat.uniforms.uColor.value as THREE.Vector3).set(1.0, 1.0, 1.0);
            splatMat.uniforms.uRadius.value = SETTINGS.splatRadius;
            renderPass(splatMat, dye.write);
            dye.swap();
          }

          activeFrames = Math.max(activeFrames, 65);
        }

        if (lagDist <= 0.0008) {
          pointerActive = false;
        }
      }

      if (SETTINGS.curlStrength > 0) {
        curlMat.uniforms.uVelocity.value = velocity.read.texture;
        renderPass(curlMat, curlRT);

        vorticityMat.uniforms.uVelocity.value = velocity.read.texture;
        vorticityMat.uniforms.uCurl.value = curlRT.texture;
        vorticityMat.uniforms.uCurlStrength.value = SETTINGS.curlStrength;
        vorticityMat.uniforms.uDt.value = 0.016;
        renderPass(vorticityMat, velocity.write);
        velocity.swap();
      }

      advectionMat.uniforms.uVelocity.value = velocity.read.texture;
      advectionMat.uniforms.uSource.value = velocity.read.texture;
      advectionMat.uniforms.uTexelSize.value = simTexelSize;
      advectionMat.uniforms.uDissipation.value = SETTINGS.velocityDissipation;
      renderPass(advectionMat, velocity.write);
      velocity.swap();

      advectionMat.uniforms.uVelocity.value = velocity.read.texture;
      advectionMat.uniforms.uSource.value = dye.read.texture;
      advectionMat.uniforms.uTexelSize.value = dyeTexelSize;
      advectionMat.uniforms.uDissipation.value = SETTINGS.dyeDissipation;
      renderPass(advectionMat, dye.write);
      dye.swap();

      divergenceMat.uniforms.uVelocity.value = velocity.read.texture;
      renderPass(divergenceMat, divergenceRT);

      renderer.setRenderTarget(pressure.read);
      renderer.clear();
      renderer.setRenderTarget(null);

      pressureMat.uniforms.uDivergence.value = divergenceRT.texture;
      for (let i = 0; i < SETTINGS.pressureIterations; i++) {
        pressureMat.uniforms.uPressure.value = pressure.read.texture;
        renderPass(pressureMat, pressure.write);
        pressure.swap();
      }

      gradientSubMat.uniforms.uPressure.value = pressure.read.texture;
      gradientSubMat.uniforms.uVelocity.value = velocity.read.texture;
      renderPass(gradientSubMat, velocity.write);
      velocity.swap();

      maskMaterial.uniforms.uDye.value = dye.read.texture;
      maskMaterial.uniforms.uRevealSize.value = SETTINGS.revealSize;
      maskMaterial.uniforms.uEdgeSoftness.value = SETTINGS.edgeSoftness;
      maskMaterial.uniforms.uEdgeWidth.value = SETTINGS.edgeWidth;

      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(mainScene, mainCamera);
    };

    const animate = () => {
      if (document.hidden) {
        animId = null;
        return;
      }
      step();
      if (activeFrames > 0 || pointerActive || !isClean) {
        animId = window.requestAnimationFrame(animate);
      } else {
        animId = null;
      }
    };

    const wakeUp = () => {
      if (canvas.style.visibility !== "visible") {
        canvas.style.visibility = "visible";
      }
      if (animId === null && !document.hidden) {
        animId = window.requestAnimationFrame(animate);
      }
    };

    const onPointerInput = (clientX: number, clientY: number) => {
      if (!isAllowedArea(clientX, clientY)) return;
      if (width <= 0 || height <= 0) return;
      const nx = clientX / width;
      const ny = 1.0 - clientY / height;
      if (isClean && !pointerActive) {
        trailMouse.x = nx;
        trailMouse.y = ny;
        prevTrail.x = nx;
        prevTrail.y = ny;
      }
      targetMouse.x = nx;
      targetMouse.y = ny;
      pointerActive = true;
      activeFrames = 65;
      isClean = false;
      wakeUp();
    };

    const handlePointerMove = (e: PointerEvent) => onPointerInput(e.clientX, e.clientY);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        onPointerInput(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);

      renderer.setSize(width, height, false);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const aspect = width / height;
      mainCamera.aspect = aspect;
      mainCamera.fov = 50;
      mainCamera.updateProjectionMatrix();

      const dist = mainCamera.position.z;
      const fovRad = (mainCamera.fov * Math.PI) / 180;
      const planeH = 2 * Math.tan(fovRad / 2) * dist;
      const planeW = planeH * aspect;

      planeMesh.scale.set(planeW, planeH, 1);
      activeFrames = 10;
      isClean = false;
      wakeUp();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("resize", resize);
    resize();

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("resize", resize);
      if (animId !== null) {
        window.cancelAnimationFrame(animId);
      }
      velocity.dispose();
      pressure.dispose();
      dye.dispose();
      curlRT.dispose();
      divergenceRT.dispose();
      curlMat.dispose();
      vorticityMat.dispose();
      advectionMat.dispose();
      splatMat.dispose();
      divergenceMat.dispose();
      pressureMat.dispose();
      gradientSubMat.dispose();
      maskMaterial.dispose();
      quadGeo.dispose();
      planeGeo.dispose();
      renderer.dispose();
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <canvas
      ref={canvasRef}
      id="hero-fluid-interactive-canvas"
      aria-hidden="true"
    />,
    document.body
  );
}
