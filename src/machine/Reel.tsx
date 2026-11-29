import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FACES, type ReelId } from '../game/reels';
import type { ThemePack } from '../themes/types';
import { paintStrip } from './reelTexture';
import { rig, TAU } from './rig';

const vert = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The cylinder never rotates; the strip scrolls through it. That keeps lighting fixed like a real
// reel behind glass, and lets us smear the texture along the direction of travel for motion blur.
const frag = /* glsl */ `
  uniform sampler2D map;
  uniform float uAngle;
  uniform float uBlur;
  uniform float uWidth;
  uniform float uGlow;
  varying vec3 vPos;
  const float TAU = 6.28318530718;

  void main() {
    float phi = atan(vPos.y, vPos.z);
    float t = fract((phi + uAngle) / TAU);
    float u = vPos.x / uWidth + 0.5;
    vec3 col = vec3(0.0);
    float wsum = 0.0;
    for (int i = -6; i <= 6; i++) {
      float k = float(i) / 6.0;
      float w = 1.0 - abs(k) * 0.6;
      col += texture2D(map, vec2(u, fract(t + k * uBlur))).rgb * w;
      wsum += w;
    }
    col /= wsum;
    // curvature light: bright across the middle, falling off toward the window edges
    float c = cos(phi);
    float shade = mix(0.25, 1.0, smoothstep(0.55, 0.985, c));
    // soft top key light hotspot
    float spec = exp(-pow((phi - 0.32) * 5.0, 2.0)) * 0.12;
    // ambient occlusion along the reel's side walls
    float ao = smoothstep(0.0, 0.09, u) * smoothstep(1.0, 0.91, u);
    col = col * shade * mix(0.62, 1.0, ao) + spec;
    col *= 1.0 + uGlow;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const REEL_RADIUS = 0.56;

export function faceAngle(face: number): number {
  return TAU * (1 - (face + 0.5) / FACES);
}

export default function Reel({ theme, reel, width, position }: { theme: ThemePack; reel: ReelId; width: number; position: [number, number, number] }) {
  const geom = useMemo(() => {
    const g = new THREE.CylinderGeometry(REEL_RADIUS, REEL_RADIUS, width, 72, 1, true);
    g.rotateZ(Math.PI / 2);
    return g;
  }, [width]);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(paintStrip(theme, reel));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }, [theme, reel]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { map: { value: texture }, uAngle: { value: 0 }, uBlur: { value: 0 }, uWidth: { value: width }, uGlow: { value: 0 } },
        vertexShader: vert,
        fragmentShader: frag,
      }),
    [texture, width],
  );
  useEffect(() => () => { texture.dispose(); mat.dispose(); geom.dispose(); }, [texture, mat, geom]);

  const last = useRef(rig.reelAngle[reel]);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (rig.reelMode[reel] === 'free') rig.reelAngle[reel] += rig.reelVel[reel] * dt;
    const a = rig.reelAngle[reel];
    const vel = Math.abs(a - last.current) / Math.max(dt, 1 / 240);
    last.current = a;
    mat.uniforms.uAngle.value = a;
    // shutter of ~1/40 s, expressed as a fraction of a full turn
    mat.uniforms.uBlur.value = Math.min(0.045, (vel / TAU) * 0.02);
    mat.uniforms.uGlow.value = rig.marqueeFlash * 0.25;
    if (mesh.current) mesh.current.position.y = position[1] - rig.reelBounce[reel] * 0.03;
  });
  return <mesh ref={mesh} geometry={geom} material={mat} position={position} />;
}
