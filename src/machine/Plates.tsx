import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemePack } from '../themes/types';
import { LABELS, resultValue, type ReelId } from '../game/reels';
import { useGame } from '../state/game';
import { rig } from './rig';

const W = 512, H = 200;

function label(reel: ReelId, v: string | number): string {
  const table = [LABELS.difficulty, LABELS.time, LABELS.prep, LABELS.twist][reel] as Record<string | number, string>;
  return table[v] ?? '';
}

function paintPlate(ctx: CanvasRenderingContext2D, theme: ThemePack, text: string, lit: boolean) {
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, lit ? '#fff4dc' : '#2a2421');
  g.addColorStop(1, lit ? '#e8cfa4' : '#110e0c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (!text) return;
  let size = 92;
  ctx.font = `${size}px ${theme.lettering.display}`;
  while (ctx.measureText(text).width > W - 36 && size > 30) {
    size -= 2;
    ctx.font = `${size}px ${theme.lettering.display}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.machine.reelInk;
  ctx.fillText(text, W / 2, H / 2 + 4);
}

/** Small enamel nameplates under each reel that flip over to spell out what you landed. */
export default function Plates({ theme, xs, y, z, width }: { theme: ThemePack; xs: number[]; y: number; z: number; width: number }) {
  const result = useGame((s) => s.result);
  const plates = useMemo(
    () =>
      xs.map(() => {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return { c, t, front: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [xs.join(',')],
  );
  const back = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a1513', roughness: 0.35, metalness: 0.2 }), []);
  const lastText = useRef<string[]>(['', '', '', '']);

  useEffect(() => {
    lastText.current = ['', '', '', ''];
    plates.forEach((p, i) => {
      const text = result ? label(i as ReelId, resultValue(result, i as ReelId)) : '';
      if (text === lastText.current[i] && text) return;
      lastText.current[i] = text;
      paintPlate(p.c.getContext('2d')!, theme, text, true);
      p.t.needsUpdate = true;
    });
  }, [result, plates, theme]);

  const groups = useRef<(THREE.Group | null)[]>([]);
  const shown = useRef([0, 0, 0, 0]);
  useFrame((_, dt) => {
    groups.current.forEach((g, i) => {
      if (!g) return;
      const want = rig.plates[i] && result ? 1 : 0;
      // critically-damped-ish follow with a little overshoot
      shown.current[i] += (want - shown.current[i]) * Math.min(1, dt * 9);
      g.rotation.x = (1 - shown.current[i]) * Math.PI;
    });
  });

  const h = 0.155;
  return (
    <group>
      {xs.map((x, i) => (
        <group key={i} position={[x, y, z]} ref={(g) => { groups.current[i] = g; }}>
          <mesh material={plates[i].front} position={[0, 0, 0.011]}>
            <planeGeometry args={[width - 0.02, h]} />
          </mesh>
          <mesh material={back} rotation-x={Math.PI} position={[0, 0, -0.011]}>
            <planeGeometry args={[width - 0.02, h]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
