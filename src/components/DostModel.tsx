import { useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Box3, Group, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

function RobotModel() {
  const root = useRef<Group>(null);
  const gltf = useLoader(GLTFLoader, "/models/dost-robot.glb");
  const robot = useMemo(() => {
    const model = gltf.scene.clone(true);
    const bounds = new Box3().setFromObject(model);
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const scale = 1.65 / size.y;
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    return model;
  }, [gltf.scene]);

  useFrame(({ clock }) => {
    if (!root.current) return;
    root.current.position.y = 0.2 + Math.sin(clock.elapsedTime * 1.2) * 0.025;
    root.current.rotation.y = Math.sin(clock.elapsedTime * 0.45) * 0.08;
  });

  return <group ref={root}><primitive object={robot} /></group>;
}

export default function DostModel() {
  return (
    <Canvas className="dost-robot-canvas" camera={{ position: [0, 0.18, 4.3], fov: 34 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={1.5} />
      <directionalLight position={[-3, 5, 5]} intensity={2.4} />
      <directionalLight position={[3, 1, -2]} intensity={1.1} color="#ffd7e6" />
      <RobotModel />
    </Canvas>
  );
}
