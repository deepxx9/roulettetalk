import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { ThemePack, MaterialSpec } from '../themes/types';
import Reel, { REEL_RADIUS } from './Reel';
import Lever from './Lever';
import Plates from './Plates';
import { rig } from './rig';

function useMat(spec: MaterialSpec, physical = false) {
  return useMemo(() => {
    const common = {
      color: new THREE.Color(spec.color),
      metalness: spec.metalness,
      roughness: spec.roughness,
      emissive: new THREE.Color(spec.emissive ?? '#000'),
      emissiveIntensity: spec.emissiveIntensity ?? 0,
    };
    return physical || spec.clearcoat
      ? new THREE.MeshPhysicalMaterial({ ...common, clearcoat: spec.clearcoat ?? 0, clearcoatRoughness: 0.08 })
      : new THREE.MeshStandardMaterial(common);
  }, [spec, physical]);
}

/** Rounded-rectangle shape, optionally with a rounded-rectangle hole. */
function roundedRect(w: number, h: number, r: number, hole?: { w: number; h: number; r: number; y: number }) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  if (hole) {
    const p = new THREE.Path();
    const hx = -hole.w / 2, hy = hole.y - hole.h / 2, hr = hole.r;
    p.moveTo(hx + hr, hy);
    p.quadraticCurveTo(hx, hy, hx, hy + hr);
    p.lineTo(hx, hy + hole.h - hr);
    p.quadraticCurveTo(hx, hy + hole.h, hx + hr, hy + hole.h);
    p.lineTo(hx + hole.w - hr, hy + hole.h);
    p.quadraticCurveTo(hx + hole.w, hy + hole.h, hx + hole.w, hy + hole.h - hr);
    p.lineTo(hx + hole.w, hy + hr);
    p.quadraticCurveTo(hx + hole.w, hy, hx + hole.w - hr, hy);
    p.lineTo(hx + hr, hy);
    s.holes.push(p);
  }
  return s;
}

function marqueeTexture(theme: ThemePack) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 300;
  const ctx = c.getContext('2d')!;
  // backlit frosted panel: hot centre, warm falloff, a little film grain
  const g = ctx.createRadialGradient(512, 150, 40, 512, 150, 620);
  g.addColorStop(0, '#fff1d6');
  g.addColorStop(0.45, '#ffc58d');
  g.addColorStop(1, '#e07a3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 300);
  ctx.globalAlpha = 0.06;
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : '#7a3a10';
    ctx.fillRect(Math.random() * 1024, Math.random() * 300, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.font = `150px ${theme.lettering.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  // drop shadow layer for depth
  ctx.fillStyle = 'rgba(120,40,0,0.35)';
  ctx.fillText(theme.lettering.marqueeText, 512 + 6, 162 + 9);
  ctx.lineWidth = 14;
  ctx.strokeStyle = theme.lettering.marqueeInk;
  ctx.strokeText(theme.lettering.marqueeText, 512, 158);
  const tg = ctx.createLinearGradient(0, 90, 0, 220);
  tg.addColorStop(0, '#fffaf0');
  tg.addColorStop(0.55, '#ffd9a8');
  tg.addColorStop(1, '#f39c52');
  ctx.fillStyle = tg;
  ctx.fillText(theme.lettering.marqueeText, 512, 158);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(30,18,10,0.85)');
  g.addColorStop(0.5, 'rgba(30,18,10,0.4)');
  g.addColorStop(1, 'rgba(30,18,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function glassTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // two diagonal studio reflections across the glass
  ctx.translate(128, 64);
  ctx.rotate(-0.5);
  const streak = (x: number, w: number, a: number) => {
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w, -200, w * 2, 400);
  };
  streak(-70, 26, 0.32);
  streak(-30, 8, 0.22);
  streak(90, 40, 0.1);
  return new THREE.CanvasTexture(c);
}

export default function Machine({ theme, onPull }: { theme: ThemePack; onPull: () => void }) {
  const P = theme.machine.proportions;
  const chrome = useMat(theme.machine.body);
  const trim = useMat(theme.machine.trim);
  const enamel = useMat(theme.machine.face, true);
  const black = useMemo(() => new THREE.MeshStandardMaterial({ color: '#050404', roughness: 0.9 }), []);
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: '#141110', roughness: 0.6 }), []);
  const marqueeTex = useMemo(() => marqueeTexture(theme), [theme]);
  const marqueeMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: marqueeTex, toneMapped: false }),
    [marqueeTex],
  );
  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: shadowTexture(),
        color: new THREE.Color('#ffae66'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.55,
      }),
    [],
  );
  const shadowMat = useMemo(() => new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), []);
  const glassMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: glassTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }),
    [],
  );

  const bodyY = 0.42 + P.height / 2;
  const faceZ = P.depth / 2;
  const win = { w: 1.8, h: 0.9, y: bodyY + 0.16 };
  const frameDepth = 0.3;
  const frameGeom = useMemo(() => {
    const shape = roundedRect(P.width - 0.34, P.height - 0.42, 0.16, { w: win.w, h: win.h, r: 0.1, y: win.y - bodyY });
    const g = new THREE.ExtrudeGeometry(shape, { depth: frameDepth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 6, curveSegments: 18 });
    return g;
  }, [P, win.w, win.h, win.y, bodyY]);
  const bezelGeom = useMemo(() => {
    const shape = roundedRect(win.w + 0.16, win.h + 0.16, 0.16, { w: win.w, h: win.h, r: 0.1, y: 0 });
    return new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 8, curveSegments: 20 });
  }, [win.w, win.h]);

  const marqueeGeom = useMemo(() => {
    const w = P.width - 0.42, h = P.marqueeHeight - 0.18;
    const g = new THREE.ShapeGeometry(roundedRect(w, h, 0.1), 16);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / w + 0.5;
      uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }, [P]);
  const paylineMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#c81f2c', roughness: 0.25, clearcoat: 1 }), []);
  const reelW = 0.4;
  const gap = 0.035;
  const reelZ = faceZ + frameDepth + 0.04 - REEL_RADIUS - 0.04;
  // stable identity: Plates builds its canvases from this array
  const reelXs = useMemo(() => [0, 1, 2, 3].map((i) => (i - 1.5) * (reelW + gap)), []);

  const group = useRef<THREE.Group>(null);
  const squashGroup = useRef<THREE.Group>(null);
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const bulbCount = 34;
  const bulbPositions = useMemo(() => {
    const out: [number, number, number][] = [];
    // a ring of bulbs set into the chrome around the marquee glass
    const cy = bodyY + P.height / 2 + P.marqueeHeight / 2 - 0.06;
    const hw = (P.width - 0.42) / 2 + 0.09, hh = (P.marqueeHeight - 0.18) / 2 + 0.08;
    const z = (P.depth - 0.3) / 2 - 0.08 + 0.02;
    const per = 2 * (hw * 2 + hh * 2);
    for (let i = 0; i < bulbCount; i++) {
      let d = (i / bulbCount) * per;
      let x = 0, y = 0;
      if (d < hw * 2) { x = -hw + d; y = hh; }
      else if ((d -= hw * 2) < hh * 2) { x = hw; y = hh - d; }
      else if ((d -= hh * 2) < hw * 2) { x = hw - d; y = -hh; }
      else { d -= hw * 2; x = -hw; y = -hh + d; }
      out.push([x, cy + y, z]);
    }
    return out;
  }, [P, bodyY, faceZ]);
  const bulbColor = useMemo(() => new THREE.Color(), []);
  const bulbMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = squashGroup.current;
    if (g) {
      const s = rig.squash;
      g.scale.set(1 + s * 0.55, 1 - s, 1 + s * 0.55);
      g.rotation.z = rig.wobble;
      g.rotation.x = rig.tilt;
      g.position.y = rig.hop;
    }
    if (group.current) {
      group.current.position.x = (Math.random() - 0.5) * rig.shake * 0.04;
      group.current.position.y = (Math.random() - 0.5) * rig.shake * 0.03;
    }
    // marquee breathing + flashes
    const m = rig.marquee * (0.92 + Math.sin(t * 1.7) * 0.04) + rig.marqueeFlash * 0.9;
    marqueeMat.color.setScalar(m);
    glowMat.opacity = 0.35 + rig.marqueeFlash * 0.5 + Math.sin(t * 1.7) * 0.03;
    // bulb chase patterns
    const mesh = bulbs.current;
    if (mesh) {
      for (let i = 0; i < bulbCount; i++) {
        let on = 0.35;
        const sp = rig.bulbSpeed;
        switch (rig.bulbMode) {
          case 'idle':
            on = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 * sp - i * 0.55));
            break;
          case 'spin':
            on = (Math.floor(t * 14 * sp) + i) % 3 === 0 ? 1.4 : 0.25;
            break;
          case 'tease':
            on = (Math.floor(t * 22) + i) % 2 === 0 ? 1.6 : 0.15;
            break;
          case 'win':
            on = Math.floor(t * 8) % 2 === i % 2 ? 1.6 : 0.3;
            break;
          case 'jackpot':
            on = Math.floor(t * 16) % 2 === 0 ? 2 : 0.4;
            break;
          case 'off':
            on = 0.15;
        }
        const col = theme.machine.bulbs[i % theme.machine.bulbs.length];
        bulbColor.set(col).multiplyScalar(on);
        mesh.setColorAt(i, bulbColor);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });

  const bulbDummy = useMemo(() => new THREE.Object3D(), []);
  const setBulbs = (mesh: THREE.InstancedMesh | null) => {
    bulbs.current = mesh;
    if (!mesh) return;
    bulbPositions.forEach((p, i) => {
      bulbDummy.position.set(...p);
      bulbDummy.updateMatrix();
      mesh.setMatrixAt(i, bulbDummy.matrix);
      mesh.setColorAt(i, new THREE.Color(theme.machine.bulbs[0]));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  const marqueeY = bodyY + P.height / 2 + P.marqueeHeight / 2 - 0.06;

  return (
    <group ref={group}>
      {/* contact shadow */}
      <mesh rotation-x={-Math.PI / 2} position={[0.1, 0.002, 0.15]} material={shadowMat} scale={[3.9, 2.4, 1]}>
        <planeGeometry />
      </mesh>
      <group ref={squashGroup}>
        {/* rubber feet */}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (P.width / 2 - 0.25), 0.07, sz * (P.depth / 2 - 0.22)]} scale={[1, 0.55, 1]} material={rubber}>
            <sphereGeometry args={[0.15, 20, 14]} />
          </mesh>
        )))}
        {/* plinth */}
        <RoundedBox args={[P.width + 0.16, 0.34, P.depth + 0.12]} radius={0.15} smoothness={5} position={[0, 0.26, 0]} material={chrome} />
        {/* coin tray */}
        <group position={[0, 0.5, faceZ + 0.12]}>
          <RoundedBox args={[1.5, 0.24, 0.42]} radius={0.1} smoothness={5} material={trim} />
          <RoundedBox args={[1.3, 0.16, 0.32]} radius={0.07} smoothness={4} position={[0, 0.06, 0.03]} material={black} />
        </group>
        {/* main body */}
        <RoundedBox args={[P.width, P.height, P.depth]} radius={P.radius} smoothness={6} position={[0, bodyY, 0]} material={chrome} />
        {/* enamel face with the reel window cut out */}
        <mesh geometry={frameGeom} material={enamel} position={[0, bodyY, faceZ - 0.04]} />
        {/* recess behind reels */}
        <mesh position={[0, win.y, reelZ - REEL_RADIUS * 0.2]} material={black}>
          <planeGeometry args={[win.w + 0.1, win.h + 0.1]} />
        </mesh>
        {reelXs.map((x, i) => (
          <Reel key={i} theme={theme} reel={i as 0 | 1 | 2 | 3} width={reelW} position={[x, win.y, reelZ]} />
        ))}
        {/* glass + chrome bezel */}
        <mesh position={[0, win.y, faceZ + frameDepth + 0.07]} material={glassMat}>
          <planeGeometry args={[win.w, win.h]} />
        </mesh>
        <mesh geometry={bezelGeom} material={trim} position={[0, win.y, faceZ + frameDepth + 0.01]} />
        {/* payline pointers either side of the middle row */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (win.w / 2 + 0.13), win.y, faceZ + frameDepth + 0.08]} rotation-z={s > 0 ? Math.PI / 2 : -Math.PI / 2} material={paylineMat}>
            <coneGeometry args={[0.055, 0.11, 3]} />
          </mesh>
        ))}
        <Plates theme={theme} xs={reelXs} y={win.y - win.h / 2 - 0.2} z={faceZ + frameDepth + 0.07} width={reelW} />
        {/* buttons */}
        {[-0.62, -0.2, 0.22].map((x, i) => (
          <group key={i} position={[x, bodyY - P.height / 2 + 0.42, faceZ + frameDepth + 0.04]}>
            <mesh rotation-x={Math.PI / 2} material={trim}>
              <cylinderGeometry args={[0.11, 0.12, 0.06, 32]} />
            </mesh>
            <mesh position={[0, 0, 0.04]} scale={[1, 1, 0.45]} material={i === 2 ? enamel : chrome}>
              <sphereGeometry args={[0.085, 24, 16]} />
            </mesh>
          </group>
        ))}
        {/* coin slot */}
        <group position={[0.68, bodyY - P.height / 2 + 0.42, faceZ + frameDepth + 0.03]}>
          <RoundedBox args={[0.34, 0.2, 0.05]} radius={0.04} smoothness={3} material={trim} />
          <mesh position={[0, 0, 0.03]} material={black}>
            <planeGeometry args={[0.04, 0.13]} />
          </mesh>
        </group>
        {/* marquee */}
        <group position={[0, marqueeY, -0.08]}>
          <RoundedBox args={[P.width - 0.08, P.marqueeHeight, P.depth - 0.3]} radius={0.22} smoothness={6} material={chrome} />
          <mesh position={[0, 0, (P.depth - 0.3) / 2 + 0.002]} material={marqueeMat} geometry={marqueeGeom} />
          <mesh position={[0, 0, (P.depth - 0.3) / 2 + 0.25]} material={glowMat} scale={[3.6, 1.6, 1]}>
            <planeGeometry />
          </mesh>
        </group>
        <instancedMesh ref={setBulbs} args={[undefined, undefined, bulbCount]} material={bulbMat}>
          <sphereGeometry args={[0.038, 12, 8]} />
        </instancedMesh>
        <Lever theme={theme} position={[P.width / 2 + 0.02, bodyY - 0.05, 0.05]} onPull={onPull} chrome={trim} />
      </group>
    </group>
  );
}
