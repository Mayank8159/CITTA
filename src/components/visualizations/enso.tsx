"use client";

import { useEffect, useRef } from "react";
import { useMotionAllowed } from "@/hooks/use-motion";
import { useCitta } from "@/store/citta-store";

const width = 600;
const height = 520;
const centerX = 300;
const centerY = 259;
const baseRadius = 142;
const tau = Math.PI * 2;
const strands = [-7, 0, 8];

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const random = randomSequence(821);
const fibers = Array.from({ length: 175 }, () => ({
  phase: random() * tau, length: .28 + random() ** 2 * 5.0, radius: (random() - .5) * 59,
  wave: 1 + random() * 8, alpha: .04 + random() * .34, width: .2 + random() * .85,
}));
const dust = Array.from({ length: 5900 }, () => ({
  phase: random() * tau, radius: (random() + random() + random() - 1.5) * 79,
  alpha: .09 + random() * .62, size: .22 + random() ** 5 * 1.6,
}));
const stars = Array.from({ length: 190 }, () => ({
  x: random() * width, y: random() * height, alpha: random() * .42, size: .25 + random() * .65,
}));
const motes = Array.from({ length: 85 }, () => ({
  phase: random() * tau, speed: .24 + random() * .38, radius: (random() - .5) * 55,
  size: .6 + random() * 1.15, shimmer: random() * tau,
}));

function radiusAt(angle: number) {
  return baseRadius + Math.sin(angle * 3 + .7) * 7 + Math.sin(angle * 5 - .9) * 3 + Math.cos(angle * 2) * 4;
}

function drawBase(context: CanvasRenderingContext2D, light: boolean) {
  const colors = light ? ["#745014", "#88551e", "#a46214"] : ["#ffdf8e", "#f09a39", "#ffbc53"];
  context.clearRect(0, 0, width, height);
  const glow = context.createRadialGradient(centerX, centerY, 58, centerX, centerY, 230);
  glow.addColorStop(0, "transparent");
  glow.addColorStop(.52, light ? "rgba(211,143,41,.10)" : "rgba(193,106,24,.16)");
  glow.addColorStop(1, "transparent");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = light ? "#886647" : "#b69258";
  context.globalAlpha = .26;
  context.lineWidth = .6;
  for (const orbit of [101, 181, 202, 219]) {
    context.beginPath();
    context.arc(centerX, centerY, orbit, 0, tau);
    context.stroke();
  }
  context.globalAlpha = .16;
  context.beginPath();
  context.moveTo(centerX - 228, centerY);
  context.lineTo(centerX + 228, centerY);
  context.moveTo(centerX, centerY - 228);
  context.lineTo(centerX, centerY + 228);
  context.stroke();

  context.fillStyle = colors[0];
  for (const star of stars) {
    context.globalAlpha = star.alpha;
    context.fillRect(star.x, star.y, star.size, star.size);
  }
  for (const [index, fiber] of fibers.entries()) {
    context.beginPath();
    context.strokeStyle = colors[index % colors.length];
    context.lineWidth = fiber.width;
    context.globalAlpha = fiber.alpha;
    for (let point = 0; point <= 57; point++) {
      const angle = fiber.phase + point / 57 * fiber.length;
      const radius = radiusAt(angle) + fiber.radius * (.64 + .32 * Math.sin(angle + .7)) + Math.sin(angle * 4 + fiber.phase) * fiber.wave;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      if (point === 0) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.stroke();
  }
  for (const [index, point] of dust.entries()) {
    const angle = point.phase;
    const radius = radiusAt(angle) + point.radius * (.54 + .35 * Math.sin(angle + .7));
    context.globalAlpha = point.alpha * (.68 + .32 * Math.sin(angle - .3));
    context.fillStyle = colors[index % colors.length];
    context.fillRect(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius, point.size, point.size);
  }
  context.globalAlpha = 1;
}

function drawSweep(context: CanvasRenderingContext2D, head: number, strength: number, light: boolean) {
  const segments = 42;
  const tailLength = 1.65;
  context.lineCap = "round";
  for (const offset of strands) {
    context.strokeStyle = light ? (offset === 0 ? "#8d5017" : "#ad701e") : (offset === 0 ? "#ffe4a0" : "#f6a844");
    context.lineWidth = offset === 0 ? 2.3 : 1.15;
    for (let index = 1; index <= segments; index++) {
      const progress = index / segments;
      const angle = head - tailLength * (1 - progress);
      const previous = angle - tailLength / segments;
      const swell = Math.sin(progress * Math.PI) * 9;
      const fromRadius = radiusAt(previous) + offset + swell * Math.sin(previous * 5 + head);
      const toRadius = radiusAt(angle) + offset + swell * Math.sin(angle * 5 + head);
      context.globalAlpha = strength * progress ** 2 * (offset === 0 ? .9 : .55);
      context.beginPath();
      context.moveTo(centerX + Math.cos(previous) * fromRadius, centerY + Math.sin(previous) * fromRadius);
      context.lineTo(centerX + Math.cos(angle) * toRadius, centerY + Math.sin(angle) * toRadius);
      context.stroke();
    }
  }

  const x = centerX + Math.cos(head) * radiusAt(head);
  const y = centerY + Math.sin(head) * radiusAt(head);
  const halo = context.createRadialGradient(x, y, 0, x, y, 29);
  halo.addColorStop(0, light ? "rgba(166,96,19,.48)" : "rgba(255,204,108,.46)");
  halo.addColorStop(1, "transparent");
  context.globalAlpha = strength;
  context.fillStyle = halo;
  context.fillRect(x - 29, y - 29, 58, 58);
}

function drawMotion(context: CanvasRenderingContext2D, elapsed: number, light: boolean) {
  const head = elapsed * .59 - .95;
  drawSweep(context, head + Math.PI, .42, light);
  drawSweep(context, head, 1, light);
  context.fillStyle = light ? "#9b571b" : "#ffe1a1";
  for (const mote of motes) {
    const angle = mote.phase + elapsed * mote.speed;
    const radius = radiusAt(angle) + mote.radius + 4 * Math.sin(elapsed * 1.5 + mote.shimmer);
    context.globalAlpha = .25 + .53 * ((1 + Math.sin(elapsed * 1.8 + mote.shimmer)) / 2);
    context.fillRect(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius, mote.size, mote.size);
  }
  context.globalAlpha = 1;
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
    if (!animate) {
      drawBase(context, light);
      return;
    }

    const backdrop = document.createElement("canvas");
    backdrop.width = width;
    backdrop.height = height;
    const backdropContext = backdrop.getContext("2d");
    if (!backdropContext) {
      drawBase(context, light);
      return;
    }
    drawBase(backdropContext, light);

    let frame = 0;
    let elapsed = 0;
    let previousTime: number | undefined;
    const paint = () => {
      context.clearRect(0, 0, width, height);
      context.drawImage(backdrop, 0, 0);
      drawMotion(context, elapsed, light);
    };
    const tick = (time: number) => {
      if (previousTime !== undefined) elapsed += Math.min(time - previousTime, 50) / 1000;
      previousTime = time;
      paint();
      frame = requestAnimationFrame(tick);
    };

    paint();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!frame) frame = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = undefined;
      }
    });
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animate, light]);

  return <div className={`enso-art ${className}`} role="img" aria-label="A golden Enso made of fine neural filaments and particles">
    <div className="enso-fallback" aria-hidden="true"/>
    <canvas ref={ref} width={width} height={height} aria-hidden="true"/>
  </div>;
}
