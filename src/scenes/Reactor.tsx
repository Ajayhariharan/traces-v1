import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function ReactorScene({ charge }: { charge: number }) {
  const outerRingRef = useRef<THREE.Group>(null);
  const midRingRef = useRef<THREE.Group>(null);
  const innerCoreRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.Points>(null);

  const ratio = Math.min(1, Math.max(0, charge / 100));

  const sparkPositions = useMemo(() => {
    const count = 240;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 1.6 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * 1.4;
      pos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      pos[i * 3 + 1] = Math.sin(phi) * r * 0.7;
      pos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    return pos;
  }, []);

  const coilAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = 0.5 + ratio * 2.4;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * speed * 0.45;
      outerRingRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.7) * 0.14;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.z -= dt * speed * 0.85;
      midRingRef.current.rotation.y = Math.cos(state.clock.elapsedTime * 0.9) * 0.2;
    }
    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y += dt * (1.2 + ratio * 3.0);
      innerCoreRef.current.rotation.x += dt * 0.8;
      const pulse = 0.85 + ratio * 0.25 + Math.sin(state.clock.elapsedTime * (4 + ratio * 8)) * 0.05;
      innerCoreRef.current.scale.setScalar(pulse);
    }
    if (sparksRef.current) {
      sparksRef.current.rotation.y += dt * (0.2 + ratio * 0.8);
    }
  });

  return (
    <group>
      <ambientLight intensity={0.28} />
      <pointLight position={[0, 0, 3]} intensity={2.5 + ratio * 5} color="#38BDF8" distance={14} />
      <pointLight position={[3, 2, 2]} intensity={1.5 + ratio * 2.5} color="#D6A84F" distance={12} />
      <pointLight position={[-3, -2, 1]} intensity={1.4 + ratio * 2} color="#C91C31" distance={12} />

      {/* Outer mechanical housing ring + 12 magnetic coils */}
      <group ref={outerRingRef}>
        <mesh>
          <torusGeometry args={[2.1, 0.09, 20, 96]} />
          <meshStandardMaterial
            color="#1E293B"
            metalness={0.85}
            roughness={0.22}
            emissive="#38BDF8"
            emissiveIntensity={0.25 + ratio * 0.85}
          />
        </mesh>
        {coilAngles.map((angle) => (
          <group
            key={angle}
            position={[Math.cos(angle) * 2.1, Math.sin(angle) * 2.1, 0]}
            rotation={[0, 0, angle]}
          >
            <mesh>
              <boxGeometry args={[0.32, 0.14, 0.28]} />
              <meshStandardMaterial
                color="#0F172A"
                metalness={0.9}
                roughness={0.2}
                emissive={ratio > 0.7 ? "#D6A84F" : "#38BDF8"}
                emissiveIntensity={0.4 + ratio * 1.4}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Mid counter-rotating energy arc */}
      <group ref={midRingRef}>
        <mesh>
          <torusGeometry args={[1.45, 0.055, 16, 80]} />
          <meshStandardMaterial
            color="#D6A84F"
            metalness={0.75}
            roughness={0.18}
            emissive="#D6A84F"
            emissiveIntensity={0.45 + ratio * 1.6}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.22, 0.03, 12, 64]} />
          <meshStandardMaterial
            color="#8B5CF6"
            emissive="#8B5CF6"
            emissiveIntensity={0.5 + ratio * 1.8}
          />
        </mesh>
      </group>

      {/* Pulsating core */}
      <mesh ref={innerCoreRef}>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial
          color="#E0F2FE"
          emissive={ratio > 0.92 ? "#D6A84F" : "#38BDF8"}
          emissiveIntensity={1.0 + ratio * 2.8}
          wireframe={false}
          roughness={0.1}
          metalness={0.2}
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.88, 1]} />
        <meshBasicMaterial color="#38BDF8" wireframe transparent opacity={0.3 + ratio * 0.45} />
      </mesh>

      {/* Charging spark field */}
      <points ref={sparksRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[sparkPositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color={ratio > 0.8 ? "#D6A84F" : "#38BDF8"}
          size={0.055}
          transparent
          opacity={0.45 + ratio * 0.5}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
