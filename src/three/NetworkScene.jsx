import React, { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Float, Line, OrbitControls, Stars } from "@react-three/drei";

function Node({ position, color, scale = 0.09 }) {
  return (
    <Float speed={1.3} rotationIntensity={0.35} floatIntensity={0.45}>
      <mesh position={position}>
        <icosahedronGeometry args={[scale, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} roughness={0.25} />
      </mesh>
    </Float>
  );
}

function Network() {
  const nodes = useMemo(() => Array.from({ length: 23 }, (_, index) => {
    const angle = (index / 23) * Math.PI * 2;
    const radius = 1.1 + (index % 4) * 0.22;
    return [Math.cos(angle) * radius, Math.sin(angle * 1.7) * 0.75, Math.sin(angle) * radius * 0.65];
  }), []);
  return (
    <>
      <ambientLight intensity={0.65} />
      <pointLight position={[3, 3, 3]} intensity={2.2} color="#7c8cff" />
      <pointLight position={[-3, -2, 1]} intensity={1.7} color="#18d6c2" />
      <Stars radius={30} depth={12} count={450} factor={2} fade speed={0.5} />
      {nodes.map((position, index) => (
        <React.Fragment key={index}>
          <Node position={position} color={index % 5 === 0 ? "#ff647c" : index % 2 ? "#19d8c5" : "#8a8dff"} scale={index % 5 === 0 ? 0.12 : 0.075} />
          {index % 2 === 0 && <Line points={[position, nodes[(index + 5) % nodes.length]]} color="#53617d" transparent opacity={0.42} lineWidth={0.7} />}
        </React.Fragment>
      ))}
      <OrbitControls enablePan={false} minDistance={3} maxDistance={7} autoRotate autoRotateSpeed={0.45} />
    </>
  );
}

export default function NetworkScene() {
  return <Canvas fallback={<div className="scene-fallback">3D visualization is unavailable in this browser.</div>} camera={{ position: [0, 0, 4.4], fov: 48 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "low-power" }}>
    <Network />
  </Canvas>;
}
