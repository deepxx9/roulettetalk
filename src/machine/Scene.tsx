import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { ThemePack } from '../themes/types';
import Machine from './Machine';
import { rig } from './rig';

const FOV = 26;

function Rig({ compact }: { compact: boolean }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  const t0 = useRef(0);
  useEffect(() => {
    (camera as THREE.PerspectiveCamera).fov = FOV;
    camera.updateProjectionMatrix();
  }, [camera]);
  useFrame(({ clock, pointer }) => {
    const aspect = size.width / size.height;
    const half = THREE.MathUtils.degToRad(FOV / 2);
    // fit the cabinet plus lever: ~3.4 wide, ~3.9 tall
    const needH = 4.1 / 2 / Math.tan(half);
    const needW = 3.6 / 2 / (Math.tan(half) * aspect);
    let dist = Math.max(needH, needW) * (compact ? 0.98 : 1.0);
    dist *= 1 - rig.camPush * 0.16;
    const t = clock.elapsedTime;
    t0.current = t;
    // a slow idle drift and a little parallax from the pointer make it feel like a real object
    const px = pointer.x * 0.25 + Math.sin(t * 0.25) * 0.08;
    const py = pointer.y * 0.15;
    const target = new THREE.Vector3(0.12, 1.85 + rig.camPush * 0.1, 0);
    const pos = new THREE.Vector3(1.15 + px, 2.25 + py + rig.camPush * -0.15, dist);
    camera.position.lerp(pos, 0.08);
    look.current.lerp(target, 0.1);
    camera.lookAt(look.current);
  });
  return null;
}

function Studio() {
  // Procedural studio: softboxes and strip lights give the chrome its long, clean reflections.
  return (
    <Environment resolution={256} frames={1} background={false}>
      <color attach="background" args={['#7d7068']} />
      <Lightformer form="rect" intensity={2.4} color="#fff3e6" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
      <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[-5, 2, 1]} rotation-y={Math.PI / 2} scale={[0.7, 7, 1]} />
      <Lightformer form="rect" intensity={2.2} color="#ffe8d0" position={[5, 2, -1]} rotation-y={-Math.PI / 2} scale={[1.2, 7, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#ffb06a" position={[0, 1.5, 6]} scale={[6, 1.2, 1]} />
      <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[2.5, 4, 4]} scale={1.4} />
      <Lightformer form="rect" intensity={0.5} color="#a08f80" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
    </Environment>
  );
}

export default function Scene({ theme, compact }: { theme: ThemePack; compact: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [1.2, 2.2, 14], fov: FOV, near: 0.1, far: 60 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <Suspense fallback={null}>
        <Studio />
        <ambientLight intensity={0.15} />
        <directionalLight position={[3, 6, 5]} intensity={1.1} color="#fff1e0" />
        <Machine theme={theme} onPull={() => {}} />
        <Rig compact={compact} />
      </Suspense>
    </Canvas>
  );
}
