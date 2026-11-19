"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createFrontGeometry, createLensGeometry, createTempleGeometry, frameSpec, type Pointer2D } from "./eyewearGeometry";

type EyewearModelProps = {
  pointer: Pointer2D;
  reducedMotion: boolean;
  compact: boolean;
};

function easeOutCubic(value: number): number {
  return 1 - Math.pow(1 - value, 3);
}

export default function EyewearModel({ pointer, reducedMotion, compact }: EyewearModelProps) {
  const group = useRef<THREE.Group>(null);
  const startTime = useRef(-1);
  const smoothed = useRef({ x: 0, y: 0 });

  const front = useMemo(() => createFrontGeometry(), []);
  const lens = useMemo(() => createLensGeometry(), []);
  const temple = useMemo(() => createTempleGeometry(), []);
  const acetate = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#1b1d20", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 }),
    [],
  );
  const gold = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#d0ab72", metalness: 1, roughness: 0.2, envMapIntensity: 1.8 }),
    [],
  );
  const lensMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#3a3126",
        transparent: true,
        opacity: 0.46,
        roughness: 0.03,
        metalness: 0,
        envMapIntensity: 2.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      front.dispose();
      lens.dispose();
      temple.dispose();
      acetate.dispose();
      gold.dispose();
      lensMaterial.dispose();
    };
  }, [acetate, front, gold, lens, lensMaterial, temple]);

  useEffect(() => {
    if (!reducedMotion || !group.current) return;
    group.current.rotation.set(0.12, -0.52, 0.02);
  }, [reducedMotion]);

  useFrame((state, delta) => {
    if (reducedMotion || !group.current) return;
    const time = state.clock.elapsedTime;
    if (startTime.current < 0) startTime.current = time;
    const elapsed = time - startTime.current;
    const intro = easeOutCubic(Math.min(elapsed / 1.6, 1));
    const drift = compact ? 0.11 : 0.17;
    const float = compact ? 0.018 : 0.03;
    const smooth = Math.min(1, delta * 2.5);
    smoothed.current.x += (pointer.current.x - smoothed.current.x) * smooth;
    smoothed.current.y += (pointer.current.y - smoothed.current.y) * smooth;
    group.current.rotation.y = -0.52 + Math.sin(time * 0.21) * drift + smoothed.current.x * 0.16;
    group.current.rotation.x = 0.12 + Math.sin(time * 0.16) * 0.035 + smoothed.current.y * 0.09;
    group.current.rotation.z = 0.02 + Math.sin(time * 0.24) * 0.015;
    group.current.position.y = Math.sin(time * 0.55) * float - (1 - intro) * 0.14;
    group.current.scale.setScalar((0.94 + 0.06 * intro) * (compact ? 0.92 : 1));
  });

  const templeX = frameSpec.hingeX - 0.015;
  return (
    <group ref={group} rotation={[0.12, -0.52, 0.02]} scale={compact ? 0.94 : 1}>
      <mesh geometry={front} material={acetate} />
      {[-1, 1].map((side) => (
        <mesh key={`lens-${side}`} geometry={lens} material={lensMaterial} position={[side * frameSpec.lensOffsetX, 0, 0.014]} />
      ))}
      {[-1, 1].map((side) => (
        <mesh
          key={`temple-${side}`}
          geometry={temple}
          material={acetate}
          position={[side === 1 ? templeX : -templeX - 0.056, frameSpec.hingeY, -0.004]}
          rotation={[0, Math.PI / 2, 0]}
        />
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`hinge-${side}`} material={gold} position={[side * frameSpec.hingeX, frameSpec.hingeY, 0]}>
          <boxGeometry args={[0.072, 0.09, 0.072]} />
        </mesh>
      ))}
      <mesh material={gold} position={[0, 0.16, 0.052]}>
        <boxGeometry args={[0.13, 0.034, 0.02]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`pad-${side}`} material={acetate} position={[side * 0.1, -0.02, -0.05]} rotation={[0.12, side * -0.38, 0]}>
          <boxGeometry args={[0.034, 0.092, 0.036]} />
        </mesh>
      ))}
    </group>
  );
}
