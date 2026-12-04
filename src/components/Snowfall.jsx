import { useEffect, useRef, useState } from "react";
import "./Snowfall.css";

export default function Snowfall() {
  const canvasRef = useRef(null);
  const [isDecember] = useState(() => new Date().getMonth() === 11);

  useEffect(() => {
    if (!isDecember) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let lastFrameTime = 0;
    let flakes = [];

    const createFlake = (startInView = false) => ({
      x: Math.random() * width,
      y: startInView ? Math.random() * height : -Math.random() * 40,
      radius: 1 + Math.random() * 1.6,
      speed: reducedMotion ? 80 + Math.random() * 6 : 14 + Math.random() * 14,
      drift: reducedMotion ? -2 + Math.random() * 4 : -7 + Math.random() * 14,
      opacity: 0.45 + Math.random() * 0.6,
    });

    const paintFlakes = () => {
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        context.shadowColor = "rgba(80, 148, 160, 0.55)";
        context.shadowBlur = 5;
        context.fill();
      }
      context.shadowBlur = 0;
    };

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const flakeCount = reducedMotion
        ? Math.min(24, Math.max(16, Math.round(width / 60)))
        : Math.min(90, Math.max(28, Math.round(width / 20)));
      flakes = Array.from({ length: flakeCount }, () => createFlake(true));
    };

    const draw = (time) => {
      const delta = Math.min((time - (lastFrameTime || time)) / 1000, 0.05);
      lastFrameTime = time;

      flakes = flakes.filter((flake) => {
        flake.x += flake.drift * delta;
        flake.y += flake.speed * delta;

        if (flake.x < -5) flake.x = width + 5;
        if (flake.x > width + 5) flake.x = -5;
        return flake.y < height + 5;
      });

      paintFlakes();

      const flakeCount = reducedMotion
        ? Math.min(24, Math.max(16, Math.round(width / 60)))
        : Math.min(90, Math.max(28, Math.round(width / 20)));
      while (flakes.length < flakeCount) {
        flakes.push(createFlake());
      }
      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    animationFrame = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
    };
  }, [isDecember]);

  if (!isDecember) return null;

  return (
    <>
      <canvas ref={canvasRef} className="snowfall-canvas" aria-hidden="true" />
      <div className="santa-flyby" aria-hidden="true">
        🦌🦌🎅🛷
      </div>
    </>
  );
}
