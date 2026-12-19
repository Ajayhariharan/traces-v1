import { useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sceneScrollState } from "@/animations/scrollAnimations";
import {
  detectWebGLSupport,
  FallbackParallaxBackdrop,
  WebGLErrorBoundary,
} from "@/components/WebGLErrorBoundary";
import { CityScene } from "./City";
import { HeadquartersScene } from "./Headquarters";
import { PortalScene } from "./Portal";

function CameraRig() {
  const { camera } = useThree();
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = sceneScrollState.progress;
    const mx = sceneScrollState.mouseX;
    const my = sceneScrollState.mouseY;

    // Camera journey:
    // 0.00 -> 0.25 : City skyline (z = 22 -> -10)
    // 0.25 -> 0.55 : Through glowing Energy Portal (z = -10 -> -60)
    // 0.55 -> 1.00 : Holographic Command Center & 5 Energy Crystals (z = -60 -> -72)
    let z = 22;
    let y = 2.6;
    let lookZ = -22;

    if (p < 0.25) {
      const t = p / 0.25;
      z = THREE.MathUtils.lerp(22, -6, t);
      y = THREE.MathUtils.lerp(2.8, 1.4, t);
      lookZ = THREE.MathUtils.lerp(-22, -42, t);
    } else if (p < 0.55) {
      const t = (p - 0.25) / 0.3;
      z = THREE.MathUtils.lerp(-6, -66, t);
      y = THREE.MathUtils.lerp(1.4, 2.2, t);
      lookZ = THREE.MathUtils.lerp(-42, -90, t);
    } else {
      const t = (p - 0.55) / 0.45;
      z = THREE.MathUtils.lerp(-66, -73, t);
      y = THREE.MathUtils.lerp(2.2, 3.2, t);
      lookZ = -90;
    }

    targetPos.set(mx * 2.2, y - my * 1.1, z);
    targetLook.set(mx * 1.2, 0.8 - my * 0.5, lookZ);

    const smooth = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(targetPos, smooth);
    camera.lookAt(targetLook);
  });

  return null;
}

export function ExperienceCanvas({ theme = "dark" }: { theme?: "dark" | "light" }) {
  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const isLight = theme === "light";
  const bgHex = isLight ? "#E6EEF8" : "#080B12";

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
  }, []);

  if (!webglReady || contextLost) {
    return <FallbackParallaxBackdrop />;
  }

  return (
    <WebGLErrorBoundary fallback={<FallbackParallaxBackdrop />}>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-screen w-screen overflow-hidden transition-colors duration-300"
        style={{ backgroundColor: bgHex }}
      >
        <Canvas
          camera={{ position: [0, 2.8, 22], fov: 56, near: 0.1, far: 180 }}
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            alpha: false,
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = isLight ? 1.25 : 1.15;
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <color attach="background" args={[bgHex]} />
          <fog attach="fog" args={[bgHex, 18, 72]} />
          <ambientLight intensity={isLight ? 0.95 : 0.35} />
          <directionalLight
            position={[12, 18, 12]}
            intensity={isLight ? 1.4 : 0.95}
            color={isLight ? "#FFFFFF" : "#38BDF8"}
          />
          <directionalLight
            position={[-14, 10, -20]}
            intensity={isLight ? 0.85 : 0.65}
            color="#D6A84F"
          />
          <CameraRig />
          <CityScene />
          <PortalScene />
          <HeadquartersScene />
        </Canvas>
        {/* Atmospheric scrim tuned for crisp readability in both Dark and Light themes */}
        <div
          className="absolute inset-0 transition-all duration-300"
          style={{
            background: isLight
              ? "radial-gradient(circle at 50% 45%, rgba(238,243,250,0.48) 0%, rgba(226,236,248,0.82) 100%)"
              : "radial-gradient(circle at 50% 45%, rgba(8,11,18,0.12) 0%, rgba(8,11,18,0.62) 100%)",
          }}
        />
      </div>
    </WebGLErrorBoundary>
  );
}
