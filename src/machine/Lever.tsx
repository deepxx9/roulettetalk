import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemePack } from '../themes/types';
import { rig } from './rig';
import { leverInput } from './leverInput';

export const LEVER_MAX = 1.75; // radians of travel

export default function Lever({ theme, position, chrome }: { theme: ThemePack; position: [number, number, number]; onPull: () => void; chrome: THREE.Material }) {
  const arm = useRef<THREE.Group>(null);
  const ball = useRef<THREE.Mesh>(null);
  const ballMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: theme.machine.leverBall.color,
        metalness: theme.machine.leverBall.metalness,
        roughness: theme.machine.leverBall.roughness,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      }),
    [theme],
  );
  const hitMat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);

  useFrame(() => {
    if (arm.current) arm.current.rotation.x = rig.lever * LEVER_MAX;
    if (ball.current) {
      // the ball squashes against the pull, then stretches on release
      const s = 1 + rig.leverHover * 0.06;
      const st = Math.max(-0.2, Math.min(0.25, leverInput.stretch));
      ball.current.scale.set(s * (1 - st * 0.5), s * (1 + st), s * (1 - st * 0.5));
    }
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    leverInput.begin(e.clientY);
  };

  return (
    <group position={position}>
      {/* hub on the side of the cabinet */}
      <mesh rotation-z={Math.PI / 2} position={[0.08, 0, 0]} material={chrome}>
        <cylinderGeometry args={[0.2, 0.22, 0.16, 40]} />
      </mesh>
      <mesh rotation-z={Math.PI / 2} position={[0.19, 0, 0]} material={chrome}>
        <cylinderGeometry args={[0.13, 0.17, 0.08, 40]} />
      </mesh>
      <group ref={arm} position={[0.24, 0, 0]}>
        <mesh position={[0, 0.55, 0]} material={chrome}>
          <cylinderGeometry args={[0.05, 0.07, 1.1, 24]} />
        </mesh>
        <mesh position={[0, 0.08, 0]} material={chrome}>
          <sphereGeometry args={[0.085, 24, 16]} />
        </mesh>
        <mesh ref={ball} position={[0, 1.22, 0]} material={ballMat}>
          <sphereGeometry args={[0.21, 40, 28]} />
        </mesh>
        {/* generous invisible grab area for fingers */}
        <mesh
          position={[0, 0.95, 0]}
          material={hitMat}
          onPointerDown={down}
          onPointerOver={() => { document.body.style.cursor = 'grab'; rig.leverHover = 1; }}
          onPointerOut={() => { document.body.style.cursor = ''; rig.leverHover = 0; }}
        >
          <boxGeometry args={[0.7, 1.1, 0.7]} />
        </mesh>
      </group>
    </group>
  );
}
