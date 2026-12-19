import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface TowerSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
}

export function CityScene() {
  const towersRef = useRef<THREE.InstancedMesh>(null);
  const beaconsRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const towers = useMemo<TowerSpec[]>(() => {
    const list: TowerSpec[] = [];
    const palette = ["#111827", "#0F172A", "#162033", "#1E1B4B"];
    // Deterministic pseudo-random generator for stable skyline across renders
    let seed = 2027;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 150; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (6.5 + rand() * 34);
      const z = 14 - rand() * 44;
      const w = 1.2 + rand() * 2.8;
      const d = 1.2 + rand() * 2.8;
      const distFactor = Math.max(0.45, 1 - Math.abs(x) / 48);
      const h = (3 + rand() * 16) * distFactor + (Math.abs(x) < 12 ? 5 : 0);
      list.push({
        x,
        z,
        w,
        d,
        h,
        color: palette[Math.floor(rand() * palette.length)]!,
      });
    }

    // Centerpiece citadel spire behind the hero typography
    list.push({ x: -11, z: -20, w: 3.2, d: 3.2, h: 24, color: "#151D30" });
    list.push({ x: 11, z: -20, w: 3.2, d: 3.2, h: 22, color: "#151D30" });
    return list;
  }, []);

  const particles = useMemo(() => {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const swatches = [
      new THREE.Color("#38BDF8"),
      new THREE.Color("#D6A84F"),
      new THREE.Color("#C91C31"),
      new THREE.Color("#8B5CF6"),
    ];
    let seed = 53127;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rand() - 0.5) * 60;
      positions[i * 3 + 1] = rand() * 24 - 2;
      positions[i * 3 + 2] = 18 - rand() * 48;
      const c = swatches[Math.floor(rand() * swatches.length)]!;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { positions, colors };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const beaconColors = ["#38BDF8", "#C91C31", "#D6A84F", "#8B5CF6"];

    if (towersRef.current) {
      towers.forEach((t, i) => {
        dummy.position.set(t.x, t.h / 2 - 6, t.z);
        dummy.scale.set(t.w, t.h, t.d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        towersRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(t.color);
        towersRef.current!.setColorAt(i, color);
      });
      towersRef.current.instanceMatrix.needsUpdate = true;
      if (towersRef.current.instanceColor) towersRef.current.instanceColor.needsUpdate = true;
    }

    if (beaconsRef.current) {
      towers.forEach((t, i) => {
        dummy.position.set(t.x, t.h - 5.85, t.z);
        dummy.scale.set(t.w * 0.72, 0.16, t.d * 0.72);
        dummy.updateMatrix();
        beaconsRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(beaconColors[i % beaconColors.length]!);
        beaconsRef.current!.setColorAt(i, color);
      });
      beaconsRef.current.instanceMatrix.needsUpdate = true;
      if (beaconsRef.current.instanceColor) beaconsRef.current.instanceColor.needsUpdate = true;
    }
  }, [towers]);

  useFrame((state, delta) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y += Math.min(delta, 0.05) * 0.025;
      particlesRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.4;
    }
  });

  return (
    <group>
      {/* Horizon energy halo */}
      <mesh position={[0, 3.5, -24]}>
        <torusGeometry args={[12, 0.08, 16, 128]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 3.5, -24.5]}>
        <torusGeometry args={[14.5, 0.05, 16, 128]} />
        <meshBasicMaterial color="#D6A84F" transparent opacity={0.28} />
      </mesh>

      {/* Reflective obsidian ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6.05, -8]}>
        <planeGeometry args={[120, 90]} />
        <meshStandardMaterial color="#060910" metalness={0.78} roughness={0.35} />
      </mesh>
      <gridHelper args={[110, 48, "#38BDF8", "#1E293B"]} position={[0, -6, -8]} />

      {/* Instanced skyscraper silhouettes + glowing rooflines */}
      <instancedMesh ref={towersRef} args={[undefined, undefined, towers.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial metalness={0.65} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={beaconsRef} args={[undefined, undefined, towers.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Floating city embers / arc energy particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particles.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[particles.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.14}
          vertexColors
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
