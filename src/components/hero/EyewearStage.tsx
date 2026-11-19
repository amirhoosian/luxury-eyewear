"use client";

import "./clockDeprecation";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import EyewearModel from "./EyewearModel";
import { createShadowTexture, type Pointer2D } from "./eyewearGeometry";

type EyewearStageProps = {
  active: boolean;
  compact: boolean;
  lightTheme: boolean;
  reducedMotion: boolean;
  onReady: () => void;
};

function applyEnvironment(gl: THREE.WebGLRenderer, scene: THREE.Scene): () => void {
  const generator = new THREE.PMREMGenerator(gl);
  const target = generator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = target.texture;
  return () => {
    scene.environment = null;
    target.dispose();
    generator.dispose();
  };
}

function StudioEnvironment() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const cleanup = applyEnvironment(gl, scene);
    invalidate();
    return cleanup;
  }, [gl, scene, invalidate]);
  return null;
}

function ResumeRender({ active }: { active: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  return null;
}

function StudioShadow({ lightTheme }: { lightTheme: boolean }) {
  const texture = useMemo(() => createShadowTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, -0.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.3, 1.5]} />
      <meshBasicMaterial map={texture} transparent opacity={lightTheme ? 0.5 : 0.55} depthWrite={false} />
    </mesh>
  );
}

export default function EyewearStage({ active, compact, lightTheme, reducedMotion, onReady }: EyewearStageProps) {
  const pointer = useRef<Pointer2D["current"]>({ x: 0, y: 0 });

  useEffect(() => {
    if (compact || reducedMotion || typeof window.matchMedia !== "function") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [compact, reducedMotion]);

  const frameloop = !active ? "demand" : reducedMotion ? "demand" : "always";

  return (
    <Canvas
      className="hero-canvas"
      frameloop={frameloop}
      dpr={compact ? [1, 1.25] : [1, 1.75]}
      performance={{ min: 0.6 }}
      camera={{ position: [0, 0.1, compact ? 3.45 : 3.05], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        onReady();
      }}
    >
      <ResumeRender active={active} />
      <StudioEnvironment />
      <ambientLight intensity={0.35} />
      <directionalLight position={[2.8, 3.4, 2.6]} intensity={lightTheme ? 2.5 : 2.1} color="#ffe9d0" />
      <directionalLight position={[0.4, 2.8, 1.8]} intensity={lightTheme ? 0.9 : 0.75} color="#fff3e2" />
      <directionalLight position={[-3, 1.8, -2.6]} intensity={lightTheme ? 1.2 : 1.5} color="#dfe9f5" />
      <pointLight position={[0, 1.4, 2.6]} intensity={0.55} color="#fff6e8" />
      <EyewearModel pointer={pointer} reducedMotion={reducedMotion} compact={compact} />
      <StudioShadow lightTheme={lightTheme} />
    </Canvas>
  );
}
