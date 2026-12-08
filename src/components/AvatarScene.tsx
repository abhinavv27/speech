import { useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import type { Group, Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SignClip } from "../content/isl/types";

function AvatarModel() {
  const breathing = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (breathing.current) breathing.current.position.y = 0.1 + Math.sin(clock.elapsedTime * 1.2) * 0.012;
  });

  return (
    <group ref={breathing} position={[0, 0.1, 0]} scale={0.72}>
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
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.16, 1.12, 0.432]} scale={[0.061, 0.071, 0.028]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color="#fffaf3" roughness={0.5} />
          </mesh>
          <mesh position={[side * 0.16, 1.12, 0.457]} scale={[0.027, 0.037, 0.018]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#263a30" roughness={0.45} />
          </mesh>
          <mesh position={[side * 0.169, 1.132, 0.473]} scale={[0.009, 0.011, 0.006]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[side * 0.16, 1.235, 0.411]} rotation={[0, 0, side * -0.12]}>
            <capsuleGeometry args={[0.018, 0.075, 4, 8]} />
            <meshStandardMaterial color="#684b3e" roughness={0.8} />
          </mesh>
          <mesh position={[side * 0.475, 1.02, 0.005]} scale={[0.105, 0.14, 0.075]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#c9886d" roughness={0.82} />
          </mesh>
          <mesh position={[side * 0.485, 1.02, 0.066]} scale={[0.043, 0.075, 0.018]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#b97861" roughness={0.85} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.99, 0.464]} scale={[0.047, 0.071, 0.05]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#c9886d" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.77, 0.444]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.075, 0.009, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#965e4d" roughness={0.7} />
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

function ReviewedRig({ clip }: { clip: SignClip }) {
  const gltf = useLoader(GLTFLoader, clip.animationAsset);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const nodes = useMemo(() => {
    const result = new Map<string, Object3D>();
    scene.traverse((node) => result.set(node.name, node));
    return result;
  }, [scene]);
  useFrame(({ clock }) => {
    const time = (clock.elapsedTime * 1000) % clip.durationMs;
    const frames = clip.keyframes;
    if (!frames.length) return;
    const nextIndex = frames.findIndex((frame) => frame.atMs >= time);
    const right = nextIndex < 0 ? frames[frames.length - 1] : frames[nextIndex];
    const left = nextIndex <= 0 ? frames[0] : frames[nextIndex - 1];
    const span = Math.max(1, right.atMs - left.atMs);
    const t = Math.min(1, Math.max(0, (time - left.atMs) / span));
    for (const pose of right.poses) {
      const before = left.poses.find((candidate) => candidate.bone === pose.bone);
      const bone = nodes.get(pose.bone);
      if (!bone) continue;
      bone.rotation.set(...pose.rotation.map((value, axis) => {
        const start = before?.rotation[axis as 0 | 1 | 2] ?? value;
        return start + (value - start) * t;
      }) as [number, number, number]);
    }
  });
  return <primitive object={scene} />;
}

function AvatarContent({ clip }: { clip?: SignClip }) {
  if (clip && /\.(glb|vrm)$/i.test(clip.animationAsset)) return <ReviewedRig clip={clip} />;
  return <AvatarModel />;
}

export default function AvatarScene({ clip }: { clip?: SignClip }) {
  return (
    <Canvas className="avatar-canvas" camera={{ position: [0, 0.45, 4.65], fov: 35 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={1.5} />
      <directionalLight position={[-3, 5, 5]} intensity={2.1} />
      <directionalLight position={[4, 1, -2]} intensity={0.75} color="#d7ebdc" />
      <AvatarContent clip={clip} />
    </Canvas>
  );
}
