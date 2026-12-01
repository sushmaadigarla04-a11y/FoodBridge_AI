import React, { useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Fallback SVG for reduced-motion or environments without WebGL
export const HeroFallbackSVG: React.FC = () => (
  <svg
    viewBox="0 0 400 300"
    className="w-full h-full max-w-md mx-auto"
    aria-label="Isometric illustration of food donation logistics"
  >
    <rect width="400" height="300" rx="16" fill="#f2efe9" />
    {/* Road loop */}
    <path
      d="M 60 180 Q 200 240 340 180 Q 300 80 200 90 Q 90 100 60 180 Z"
      fill="none"
      stroke="#cccccc"
      strokeWidth="28"
    />
    <path
      d="M 60 180 Q 200 240 340 180 Q 300 80 200 90 Q 90 100 60 180 Z"
      fill="none"
      stroke="#faf8f5"
      strokeWidth="2"
      strokeDasharray="8 6"
    />
    {/* Donor Building (Left) */}
    <rect x="70" y="110" width="60" height="50" rx="4" fill="#2d6a4f" />
    <rect x="85" y="125" width="12" height="15" rx="2" fill="#faf8f5" />
    <rect x="105" y="125" width="12" height="15" rx="2" fill="#faf8f5" />
    <polygon points="65,110 100,80 135,110" fill="#1b4530" />
    {/* NGO Center (Right) */}
    <rect x="270" y="100" width="70" height="60" rx="4" fill="#c77b2a" />
    <rect x="290" y="120" width="30" height="40" rx="2" fill="#faf8f5" />
    <polygon points="265,100 305,70 345,100" fill="#854c1b" />
    {/* Vehicle (Center) */}
    <rect x="180" y="165" width="36" height="20" rx="3" fill="#2d6a4f" />
    <circle cx="188" cy="185" r="5" fill="#2d2d2d" />
    <circle cx="208" cy="185" r="5" fill="#2d2d2d" />
    <rect x="195" y="168" width="16" height="10" rx="1" fill="#faf8f5" />
  </svg>
);

// 3D Scene Components
function SceneContent() {
  const groupRef = useRef<THREE.Group>(null);
  const vehicleRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    // Gentle idle sway
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
    // Vehicle driving in a loop
    if (vehicleRef.current) {
      const t = state.clock.elapsedTime * 0.8;
      const radiusX = 2.4;
      const radiusZ = 1.4;
      vehicleRef.current.position.x = Math.cos(t) * radiusX;
      vehicleRef.current.position.z = Math.sin(t) * radiusZ;
      vehicleRef.current.rotation.y = -t + Math.PI / 2;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.5, 0]}>
      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color="#f2efe9" />
      </mesh>

      {/* Road Loop */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <ringGeometry args={[1.5, 2.7, 32]} />
        <meshStandardMaterial color="#cccccc" />
      </mesh>

      {/* Donor Building (Forest green) */}
      <mesh position={[-2.2, 0.6, -0.5]}>
        <boxGeometry args={[1.2, 1.2, 1.2]} />
        <meshStandardMaterial color="#2d6a4f" />
      </mesh>
      {/* Donor Roof */}
      <mesh position={[-2.2, 1.5, -0.5]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.1, 0.7, 4]} />
        <meshStandardMaterial color="#1b4530" />
      </mesh>

      {/* NGO Center (Terracotta accent) */}
      <mesh position={[2.2, 0.8, -0.5]}>
        <boxGeometry args={[1.4, 1.6, 1.4]} />
        <meshStandardMaterial color="#c77b2a" />
      </mesh>
      {/* NGO Roof */}
      <mesh position={[2.2, 1.9, -0.5]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.2, 0.8, 4]} />
        <meshStandardMaterial color="#854c1b" />
      </mesh>

      {/* Moving Vehicle */}
      <mesh ref={vehicleRef} position={[0, 0.2, 1.4]}>
        <boxGeometry args={[0.7, 0.4, 0.4]} />
        <meshStandardMaterial color="#2d6a4f" />
      </mesh>

      {/* Lighting */}
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
    </group>
  );
}

export const Hero3D: React.FC = () => {
  // Check prefers-reduced-motion
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    return <HeroFallbackSVG />;
  }

  return (
    <div className="w-full h-64 sm:h-80 md:h-96 relative">
      <Suspense fallback={<HeroFallbackSVG />}>
        <Canvas
          orthographic
          camera={{ position: [5, 5, 5], zoom: 45 }}
          className="w-full h-full"
        >
          <SceneContent />
        </Canvas>
      </Suspense>
    </div>
  );
};

export default Hero3D;
