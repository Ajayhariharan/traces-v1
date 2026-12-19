import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PORTAL_Z = -42;

export function PortalScene() {
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const ring3 = useRef<THREE.Mesh>(null);
  const tunnelRef = useRef<THREE.Points>(null);

  const tunnelStars = useMemo(() => {
    const count = 650;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#D6A84F"),
      new THREE.Color("#38BDF8"),
      new THREE.Color("#8B5CF6"),
      new THREE.Color("#C91C31"),
    ];
    let seed = 8841;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i += 1) {
      const r = 4.2 + rand() * 8.5;
      const angle = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = Math.sin(angle) * r;
      positions[i * 3 + 2] = PORTAL_Z + 18 - rand() * 44;
      const c = palette[Math.floor(rand() * palette.length)]!;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { positions, colors };
  }, []);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (ring1.current) ring1.current.rotation.z += dt * 0.65;
    if (ring2.current) ring2.current.rotation.z -= dt * 0.95;
    if (ring3.current) ring3.current.rotation.z += dt * 1.25;
    if (tunnelRef.current) tunnelRef.current.rotation.z += dt * 0.14;
  });

  return (
    <group>
      <pointLight position={[0, 0, PORTAL_Z]} color="#D6A84F" intensity={6} distance={28} />
      <pointLight position={[0, 0, PORTAL_Z - 6]} color="#8B5CF6" intensity={5} distance={28} />

      {/* Outer Gold Plasma Ring */}
      <mesh ref={ring1} position={[0, 0, PORTAL_Z]}>
        <torusGeometry args={[6.8, 0.18, 20, 128]} />
        <meshStandardMaterial
          color="#D6A84F"
          emissive="#D6A84F"
          emissiveIntensity={2.2}
          roughness={0.18}
          metalness={0.7}
        />
      </mesh>

      {/* Mid Arc-Blue Ring */}
      <mesh ref={ring2} position={[0, 0, PORTAL_Z - 3.5]}>
        <torusGeometry args={[5.4, 0.12, 18, 128]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={2.4}
          roughness={0.15}
        />
      </mesh>

      {/* Inner Cosmic Purple + Crimson Ring */}
      <mesh ref={ring3} position={[0, 0, PORTAL_Z - 7]}>
        <torusGeometry args={[4.1, 0.1, 16, 96]} />
        <meshStandardMaterial
          color="#8B5CF6"
          emissive="#C91C31"
          emissiveIntensity={2.0}
          roughness={0.15}
        />
      </mesh>

      {/* Portal translucent vortex plane */}
      <mesh position={[0, 0, PORTAL_Z - 0.2]}>
        <ringGeometry args={[3.9, 6.9, 64]} />
        <meshBasicMaterial
          color="#D6A84F"
          transparent
          opacity={0.12}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Warp starfield tunnel */}
      <points ref={tunnelRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[tunnelStars.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[tunnelStars.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.16}
          vertexColors
          transparent
          opacity={0.92}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
