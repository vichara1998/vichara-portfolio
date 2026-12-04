import { useEffect, useRef, useState } from "react";
import "./Snowfall.css";

function getVisibleTextRects() {
  const rects = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const textNode = walker.currentNode;
    if (!textNode.textContent.trim()) continue;

    const element = textNode.parentElement;
    if (!element || element.closest("svg, script, style, noscript, textarea, input, .snowfall-canvas")) {
      continue;
    }

    const style = window.getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      continue;
    }

    const range = document.createRange();
    range.selectNode(textNode);
    for (const rect of range.getClientRects()) {
      if (rect.width > 2 && rect.height > 2 && rect.bottom >= 0 && rect.top <= window.innerHeight) {
        rects.push(rect);
      }
    }
  }

  return rects;
}

export default function Snowfall() {
  const canvasRef = useRef(null);
  const [isDecember] = useState(() => new Date().getMonth() === 11);

  useEffect(() => {
    if (!isDecember || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let lastFrameTime = 0;
    let lastTextScan = 0;
    let scrollTimeout;
    let textRects = [];
    let flakes = [];

    const createFlake = (startInView = false) => ({
      x: Math.random() * width,
      y: startInView ? Math.random() * height : -Math.random() * 40,
      radius: 1 + Math.random() * 1.6,
      speed: 22 + Math.random() * 34,
      drift: -7 + Math.random() * 14,
      opacity: 0.45 + Math.random() * 0.5,
      landedAt: null,
    });

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const flakeCount = Math.min(90, Math.max(28, Math.round(width / 20)));
      flakes = Array.from({ length: flakeCount }, () => createFlake(true));
      textRects = getVisibleTextRects();
    };

    const refreshTextRects = () => {
      textRects = getVisibleTextRects();
      lastTextScan = performance.now();
    };

    const handleScroll = () => {
      window.clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(refreshTextRects, 120);
    };

    const draw = (time) => {
      const delta = Math.min((time - (lastFrameTime || time)) / 1000, 0.05);
      lastFrameTime = time;
      if (time - lastTextScan > 1000) refreshTextRects();

      context.clearRect(0, 0, width, height);
      flakes = flakes.filter((flake) => {
        if (flake.landedAt !== null) {
          if (time - flake.landedAt < 2600) {
            flake.opacity = flake.landedOpacity * (1 - (time - flake.landedAt) / 2600);
            return true;
          }
          return false;
        }

        const previousY = flake.y;
        flake.x += flake.drift * delta;
        flake.y += flake.speed * delta;

        const textRect = textRects.find((rect) =>
          flake.x >= rect.left - flake.radius &&
          flake.x <= rect.right + flake.radius &&
          previousY + flake.radius < rect.top &&
          flake.y + flake.radius >= rect.top
        );

        if (textRect) {
          flake.y = textRect.top - flake.radius * 0.35;
          flake.landedAt = time;
          flake.landedOpacity = flake.opacity;
        }

        if (flake.x < -5) flake.x = width + 5;
        if (flake.x > width + 5) flake.x = -5;
        return flake.y < height + 5;
      });

      for (const flake of flakes) {
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        context.shadowColor = "rgba(80, 148, 160, 0.55)";
        context.shadowBlur = 5;
        context.fill();
      }
      context.shadowBlur = 0;

      while (flakes.length < Math.min(90, Math.max(28, Math.round(width / 20)))) {
        flakes.push(createFlake());
      }
      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    animationFrame = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(scrollTimeout);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isDecember]);

  if (!isDecember) return null;

  return <canvas ref={canvasRef} className="snowfall-canvas" aria-hidden="true" />;
}
