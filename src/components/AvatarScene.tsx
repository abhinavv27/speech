import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";

function AvatarModel() {
  const breathing = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (breathing.current) breathing.current.position.y = Math.sin(clock.elapsedTime * 1.2) * 0.018;
  });

  return (
    <group ref={breathing} position={[0, -0.45, 0]}>
      <mesh position={[0, -0.48, 0]} castShadow>
        <capsuleGeometry args={[0.54, 1.12, 8, 20]} />
        <meshStandardMaterial color="#34634d" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.36, 20]} />
        <meshStandardMaterial color="#c9886d" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.48, 32, 28]} />
        <meshStandardMaterial color="#d9a184" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.29, -0.035]} scale={[1.03, 0.57, 0.93]} castShadow>
        <sphereGeometry args={[0.49, 32, 24]} />
        <meshStandardMaterial color="#2b4437" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.65, 0.48]}>
        <sphereGeometry args={[0.035, 12, 12]} />
        <meshStandardMaterial color="#344138" />
      </mesh>
      <mesh position={[0, 0.56, 0.49]}>
        <torusGeometry args={[0.075, 0.008, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#854f42" />
      </mesh>
      <Arm side="left" />
      <Arm side="right" />
    </group>
  );
}

function Arm({ side }: { side: "left" | "right" }) {
  const direction = side === "left" ? -1 : 1;
  return (
    <group position={[direction * 0.47, 0.16, 0]} rotation={[0, 0, direction * -0.11]}>
      <mesh position={[direction * 0.2, -0.35, 0]} rotation={[0, 0, direction * -0.07]} castShadow>
        <capsuleGeometry args={[0.14, 0.49, 6, 14]} />
        <meshStandardMaterial color="#c9886d" roughness={0.83} />
      </mesh>
      <mesh position={[direction * 0.25, -0.82, 0.02]} castShadow>
        <sphereGeometry args={[0.17, 20, 16]} />
        <meshStandardMaterial color="#d9a184" roughness={0.82} />
      </mesh>
      {[0, 1, 2, 3].map((finger) => (
        <mesh key={finger} position={[direction * (0.14 + finger * 0.075), -1.01 - (finger === 1 || finger === 2 ? 0.025 : 0), 0.02]} rotation={[0, 0, direction * 0.02]}>
          <capsuleGeometry args={[0.027, finger === 0 ? 0.12 : 0.15, 4, 8]} />
          <meshStandardMaterial color="#d9a184" roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
}

export default function AvatarScene() {
  return (
    <Canvas className="avatar-canvas" camera={{ position: [0, 0.45, 4.65], fov: 35 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={1.5} />
      <directionalLight position={[-3, 5, 5]} intensity={2.1} />
      <directionalLight position={[4, 1, -2]} intensity={0.75} color="#d7ebdc" />
      <AvatarModel />
    </Canvas>
  );
}
