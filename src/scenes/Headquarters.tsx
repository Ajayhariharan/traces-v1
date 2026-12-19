import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { siteConfig } from "@/config/site";

const HQ_Z = -84;

function EnergyCrystal({
  color,
  position,
  index,
}: {
  color: string;
  position: [number, number, number];
  index: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime + index * 1.3;
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.15) * 0.55;
      groupRef.current.rotation.y += dt * (0.45 + index * 0.08);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.85;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Faceted Outer Crystal Shell */}
      <mesh>
        <octahedronGeometry args={[1.15, 0]} />
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.0}
          roughness={0.12}
          metalness={0.35}
          transparent
          opacity={0.86}
          clearcoat={1}
        />
      </mesh>

      {/* Bright Inner Energy Core */}
      <mesh scale={0.48}>
        <octahedronGeometry args={[1.15, 0]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>

      {/* Tilted Containment Orbit Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]}>
        <torusGeometry args={[1.75, 0.035, 12, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

export function HeadquartersScene() {
  const commandRingRef = useRef<THREE.Mesh>(null);

  const crystalPositions: Array<[number, number, number]> = [
    [-8.6, 1.2, HQ_Z - 3],
    [-4.3, 2.2, HQ_Z - 6],
    [0, 1.6, HQ_Z - 8],
    [4.3, 2.2, HQ_Z - 6],
    [8.6, 1.2, HQ_Z - 3],
  ];

  useFrame((_state, delta) => {
    if (commandRingRef.current) {
      commandRingRef.current.rotation.z += Math.min(delta, 0.05) * 0.18;
    }
  });

  return (
    <group>
      <pointLight position={[0, 4, HQ_Z + 4]} intensity={4.5} color="#38BDF8" distance={32} />
      <pointLight position={[-10, 2, HQ_Z - 2]} intensity={3.2} color="#C91C31" distance={24} />
      <pointLight position={[10, 2, HQ_Z - 2]} intensity={3.2} color="#8B5CF6" distance={24} />

      {/* Holographic Command Deck Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.5, HQ_Z]}>
        <planeGeometry args={[90, 60]} />
        <meshStandardMaterial color="#070B14" metalness={0.85} roughness={0.28} />
      </mesh>
      <gridHelper args={[72, 36, "#38BDF8", "#1E293B"]} position={[0, -4.45, HQ_Z]} />

      {/* Rotating Holographic Ring Table */}
      <mesh ref={commandRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.35, HQ_Z - 4]}>
        <ringGeometry args={[8.5, 9.1, 96]} />
        <meshBasicMaterial color="#D6A84F" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.38, HQ_Z - 4]}>
        <ringGeometry args={[12.5, 12.7, 96]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>

      {/* Five Floating Energy Crystals — 5 TRACES’27 Cultural Categories */}
      {siteConfig.categories.map((cat, idx) => (
        <EnergyCrystal
          key={cat.id}
          color={cat.crystalColor}
          position={crystalPositions[idx] ?? [0, 1.5, HQ_Z - 5]}
          index={idx}
        />
      ))}
    </group>
  );
}
