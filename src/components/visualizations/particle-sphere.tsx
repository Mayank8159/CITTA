"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { CognitiveState } from "@/types/citta";

function Field({ state }: { state: CognitiveState }) {
  const group = useRef<Group>(null);
  const points = useMemo(() => {
    const positions = new Float32Array(1500 * 3);
    const links: number[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 1500; i++) {
      const y = 1 - 2 * (i + .5) / 1500;
      const spread = Math.sqrt(1 - y * y);
      const angle = golden * i;
      const radius = 1.19 + .13 * Math.sin(i * 31.17);
      positions.set([Math.cos(angle) * spread * radius, y * radius, Math.sin(angle) * spread * radius], i * 3);
      if (i > 34 && i % 5 === 0) links.push(...positions.slice((i - 34) * 3, (i - 34) * 3 + 3), ...positions.slice(i * 3, i * 3 + 3));
    }
    return { positions, links: new Float32Array(links) };
  }, []);
  useFrame(({ pointer, clock }, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * (.13 + state.arousal * .18);
    group.current.rotation.x += (pointer.y * .55 - group.current.rotation.x) * Math.min(1, delta * 4);
    group.current.rotation.z += (pointer.x * .4 - group.current.rotation.z) * Math.min(1, delta * 3);
    group.current.scale.setScalar(.92 + state.affect.curiosity * .16 + Math.sin(clock.elapsedTime * 1.4) * .023);
  });
  const color = state.valence < 0 ? "#e99b80" : "#edc871";
  return <group ref={group}>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[points.positions, 3]}/></bufferGeometry><pointsMaterial color={color} size={.018 + state.arousal * .018} transparent opacity={.86}/></points>
    <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[points.links, 3]}/></bufferGeometry><lineBasicMaterial color={color} transparent opacity={.17}/></lineSegments>
  </group>;
}
export default function ParticleSphere({ state }: { state: CognitiveState }) {
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 4.6], fov: 41 }} gl={{ alpha: true, antialias: true }}><Field state={state}/></Canvas>;
}
