import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { ThemePack } from '../themes/types';
import Machine from './Machine';
import { rig } from './rig';

const FOV = 26;

export type Focus = 'full' | 'left' | 'top';

function Rig({ focus }: { focus: Focus }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  const t0 = useRef(0);
  const f = useRef({ shiftX: 0, shiftY: 0, room: 1 });
  useEffect(() => {
    (camera as THREE.PerspectiveCamera).fov = FOV;
    camera.updateProjectionMatrix();
  }, [camera]);
  useFrame(({ clock, pointer }, dt) => {
    // Where the machine should sit: the whole screen, the space left of the ticket, or the strip above it.
    const want = focus === 'left' ? { shiftX: 0.2, shiftY: 0, room: 0.6 } : focus === 'top' ? { shiftX: 0, shiftY: 0.31, room: 0.36 } : { shiftX: 0, shiftY: 0, room: 1 };
    const k = 1 - Math.exp(-dt * 5);
    f.current.shiftX += (want.shiftX - f.current.shiftX) * k;
    f.current.shiftY += (want.shiftY - f.current.shiftY) * k;
    f.current.room += (want.room - f.current.room) * k;
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, f.current.shiftX * size.width, f.current.shiftY * size.height, size.width, size.height);
    const aspect = size.width / size.height;
    const half = THREE.MathUtils.degToRad(FOV / 2);
    // fit the cabinet plus lever (~3.6 wide, ~4.1 tall) into the room we have
    const roomW = focus === 'left' ? f.current.room : 1;
    const roomH = focus === 'top' ? f.current.room : 1;
    const needH = 4.7 / 2 / (Math.tan(half) * roomH);
    const needW = 3.8 / 2 / (Math.tan(half) * aspect * roomW);
    let dist = Math.max(needH, needW) * (focus === 'left' ? 1.06 : 1);
    dist *= 1 - rig.camPush * 0.16;
    const t = clock.elapsedTime;
    t0.current = t;
    // a slow idle drift and a little parallax from the pointer make it feel like a real object
    const px = pointer.x * 0.25 + Math.sin(t * 0.25) * 0.08;
    const py = pointer.y * 0.15;
    const target = new THREE.Vector3(0.12, 1.72 + rig.camPush * 0.1, 0);
    const pos = new THREE.Vector3(1.15 + px, 2.25 + py + rig.camPush * -0.15, dist);
    camera.position.lerp(pos, 1 - Math.exp(-dt * 4));
    look.current.lerp(target, 1 - Math.exp(-dt * 5));
    camera.lookAt(look.current);
    if (import.meta.env.DEV) (window as unknown as { __cam: unknown }).__cam = { z: camera.position.z, y: camera.position.y, focus, w: size.width, h: size.height, dist };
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

export default function Scene({ theme, focus = "full" }: { theme: ThemePack; compact?: boolean; focus?: Focus }) {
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
        <Rig focus={focus} />
      </Suspense>
    </Canvas>
  );
}
