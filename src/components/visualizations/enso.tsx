"use client";

import { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/hooks/use-motion";
import { useCitta } from "@/store/citta-store";

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const random = randomSequence(821);
const tau = Math.PI * 2;
const fibers = Array.from({ length: 175 }, () => ({
  phase: random() * tau, length: .28 + random() ** 2 * 5.0, radius: (random() - .5) * 59,
  wave: 1 + random() * 8, alpha: .04 + random() * .34, width: .2 + random() * .85,
}));
const dust = Array.from({ length: 5900 }, () => ({
  phase: random() * tau, radius: (random() + random() + random() - 1.5) * 79,
  alpha: .09 + random() * .62, size: .22 + random() ** 5 * 1.6,
}));
const stars = Array.from({ length: 190 }, () => ({
  x: random() * 600, y: random() * 520, alpha: random() * .42, size: .25 + random() * .65,
}));

function radiusAt(angle: number, baseline: number) {
  return baseline + Math.sin(angle * 3 + .7) * 7 + Math.sin(angle * 5 - .9) * 3 + Math.cos(angle * 2) * 4;
}

export function Enso({ className = "", still = false }: { className?: string; still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const motionAllowed = useMotionAllowed();
  const animate = motionAllowed && !still;
  const light = useCitta((store) => store.settings.theme === "light");
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const colors = light ? ["#745014", "#88551e", "#a46214"] : ["#ffdf8e", "#f09a39", "#ffbc53"];
    let frame = 0;
    let renderTime = -200;
    function draw(time: number) {
      if (!canvas || !context) return;
      if (time - renderTime < 43) { if (animate) frame = requestAnimationFrame(draw); return; }
      renderTime = time;
      const x = 300, y = 259, base = 142;
      const pulse = animate ? Math.sin(time * .00037) * .045 : 0;
      context.clearRect(0, 0, 600, 520);
      const glow = context.createRadialGradient(x, y, 58, x, y, 230);
      glow.addColorStop(0, "transparent");
      glow.addColorStop(.52, light ? "rgba(211,143,41,.10)" : "rgba(193,106,24,.16)");
      glow.addColorStop(1, "transparent");
      context.fillStyle = glow;
      context.fillRect(0, 0, 600, 520);
      context.strokeStyle = light ? "#886647" : "#b69258";
      context.globalAlpha = .26;
      context.lineWidth = .6;
      for (const orbit of [101, 181, 202, 219]) {
        context.beginPath();
        context.arc(x, y, orbit, 0, tau);
        context.stroke();
      }
      context.globalAlpha = .16;
      context.beginPath();
      context.moveTo(x - 228, y); context.lineTo(x + 228, y);
      context.moveTo(x, y - 228); context.lineTo(x, y + 228);
      context.stroke();
      for (const star of stars) {
        context.globalAlpha = star.alpha;
        context.fillStyle = colors[0];
        context.fillRect(star.x, star.y, star.size, star.size);
      }
      for (const [index, fiber] of fibers.entries()) {
        context.beginPath();
        context.strokeStyle = colors[index % 3];
        context.lineWidth = fiber.width;
        context.globalAlpha = Math.max(.025, fiber.alpha + pulse);
        for (let point = 0; point <= 57; point++) {
          const angle = fiber.phase + point / 57 * fiber.length;
          const radius = radiusAt(angle, base) + fiber.radius * (.64 + .32 * Math.sin(angle + .7)) + Math.sin(angle * 4 + fiber.phase) * fiber.wave;
          const px = x + Math.cos(angle) * radius;
          const py = y + Math.sin(angle) * radius;
          if (point === 0) context.moveTo(px, py); else context.lineTo(px, py);
        }
        context.stroke();
      }
      for (const [index, point] of dust.entries()) {
        const angle = point.phase + pulse;
        const radius = radiusAt(angle, base) + point.radius * (.54 + .35 * Math.sin(angle + .7));
        context.globalAlpha = point.alpha * (.68 + .32 * Math.sin(angle - .3));
        context.fillStyle = colors[index % 3];
        context.fillRect(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, point.size, point.size);
      }
      context.globalAlpha = 1;
      if (animate) frame = requestAnimationFrame(draw);
    }
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, [animate, light]);
  return <div className={`enso-art ${className}`} role="img" aria-label="A golden Enso made of fine neural filaments and particles">
    <div className="enso-fallback" aria-hidden="true"/>
    <canvas ref={ref} width={600} height={520} aria-hidden="true"/>
  </div>;
}
