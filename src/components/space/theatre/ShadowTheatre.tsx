"use client";

import Image from "next/image";
import { Cat, Moon } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { stageCue } from "../spaceAudio";
import styles from "./ShadowTheatre.module.css";

export function ShadowTheatre({ lang }: { lang: "ja" | "en" }) {
  const ja = lang === "ja";
  const [angle, setAngle] = useState(90);
  const [live, setLive] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const target = useRef({ angle: 90, x: 0, y: 0 });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    const element = canvas.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let frame = 0;
    let last = 0;
    let scene: Awaited<ReturnType<typeof import("./render").prepare>> | undefined;
    const current = { ...target.current };

    // Draw only while the dial, the light or the viewport is changing.
    function paint(now: number) {
      frame = 0;
      if (!scene || disposed) return;
      const amount = motion.matches ? 1 : 1 - Math.exp(-Math.min(48, now - last) / 75);
      last = now;
      let moving = false;
      for (const axis of ["angle", "x", "y"] as const) {
        const next = axis !== "angle" && motion.matches ? 0 : target.current[axis];
        const delta = next - current[axis];
        if (Math.abs(delta) < (axis === "angle" ? 0.09 : 0.008) || amount === 1) {
          current[axis] = next;
        } else {
          moving = true;
          current[axis] += delta * amount;
        }
      }
      scene.draw(current.angle, current.x, current.y);
      if (moving) queue();
    }
    function queue() {
      if (!frame && scene && !disposed) frame = requestAnimationFrame(paint);
    }
    const resize = new ResizeObserver(queue);
    function release() {
      disposed = true;
      resize.disconnect();
      motion.removeEventListener("change", queue);
      element.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(frame);
      scene?.dispose();
      scene = undefined;
    }
    function lost() {
      release();
      setLive(false);
    }
    async function start() {
      const context = element.getContext("webgl2", { alpha: true, antialias: true });
      if (!context) return;
      element.addEventListener("webglcontextlost", lost);
      const { prepare } = await import("./render");
      if (disposed) return;
      scene = await prepare(element, context);
      if (disposed) return scene.dispose();
      Object.assign(current, target.current);
      paint(performance.now());
      setLive(true);
      redraw.current = queue;
      resize.observe(element);
      motion.addEventListener("change", queue);
    }
    void start().catch(() => { if (!disposed) lost(); });
    return release;
  }, []);

  function turn(value: number) {
    const next = Math.min(90, Math.max(0, Math.round(value)));
    const old = target.current.angle;
    if (next === old) return;
    if (next === 90 || next === 0) stageCue(next === 90 ? "cat" : "moon");
    else if (Math.floor(old / 15) !== Math.floor(next / 15)) stageCue("dial");
    target.current.angle = next;
    setAngle(next);
    redraw.current();
  }

  function point(event: PointerEvent<HTMLDivElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    target.current.x = Math.max(-1, Math.min(1, (event.clientX - left) * 2 / width - 1));
    target.current.y = Math.max(-1, Math.min(1, (event.clientY - top) * 2 / height - 1));
    const hold = drag.current;
    if (hold && event.currentTarget.hasPointerCapture(event.pointerId)) {
      const dx = event.clientX - hold.x;
      if (Math.abs(dx) > 4) hold.moved = true;
      if (hold.moved) turn(hold.start + 190 * dx / width);
    }
    redraw.current();
  }

  function resetLight() {
    target.current.x = target.current.y = 0;
    redraw.current();
  }

  const tile = Math.round(angle / 15);
  const moon = ja ? "三日月" : "Crescent";
  const cat = ja ? "猫" : "Cat";
  return (
    <div className={styles.theatre} data-stage={live ? "live" : "still"}>
      <div className={styles.stage}>
        <div className={styles.art} aria-hidden>
          {!live && (tile === 6 ?
            <Image src="/space/theatre/poster.webp" alt="" fill unoptimized priority data-space-safe /> :
            <div className={styles.frames} style={{ backgroundPosition: (tile % 3) * 50 + "% " + Math.floor(tile / 3) * 100 + "%" }} />
          )}
          <canvas ref={canvas} style={{ opacity: live ? 1 : 0 }} />
        </div>
        <div className={styles.handle} aria-hidden
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            drag.current = { x: event.clientX, start: angle, moved: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={point}
          onPointerLeave={resetLight}
          onPointerUp={event => {
            if (!event.isPrimary) return;
            if (drag.current && !drag.current.moved) turn(angle > 45 ? 0 : 90);
            drag.current = null;
            resetLight();
          }}
          onLostPointerCapture={() => { drag.current = null; resetLight(); }}
        />
        <div className={styles.dial}>
          <button type="button" aria-pressed={angle === 0} aria-label={moon} title={moon} onClick={() => turn(0)}>
            <Moon size={21} aria-hidden />
          </button>
          <div className={styles.rail}>
            <label htmlFor="rotate-shadow">{ja ? "左右にドラッグして影を回す" : "Drag to turn the shadow"}</label>
            <input id="rotate-shadow" type="range" min="0" max="90" value={angle}
              aria-valuetext={angle === 0 ? moon : angle === 90 ? cat : angle + "°"}
              onChange={event => turn(event.target.valueAsNumber)} />
          </div>
          <button type="button" aria-pressed={angle === 90} aria-label={cat} title={cat} onClick={() => turn(90)}>
            <Cat size={22} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
