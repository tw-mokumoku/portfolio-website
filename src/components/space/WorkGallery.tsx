"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type Touch } from "react";
import type { SpaceDict } from "@/dictionaries/space";
import { stageCue } from "./spaceAudio";
import { WorkStage, sceneImage, type Work } from "./WorkStage";
import styles from "./WorkGallery.module.css";

type Works = SpaceDict["works"];
type Filter = keyof Works["filters"];

const number = (n: number) => String(n).padStart(2, "0");
const target = (work: Work) => work.external ? { target: "_blank", rel: "noopener noreferrer" } : {};

function parallax(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frame = event.currentTarget;
  const { left, top, width, height } = frame.getBoundingClientRect();
  frame.style.setProperty("--x", String(2 * (event.clientX - left) / width - 1));
  frame.style.setProperty("--y", String(2 * (event.clientY - top) / height - 1));
}

export function WorkGallery({ works, lang, children }: {
  works: Works;
  lang: "ja" | "en";
  children: ReactNode;
}) {
  const ja = lang === "ja";
  const [selected, setSelected] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const programme = useRef<HTMLUListElement>(null);
  const swipe = useRef<Touch | null>(null);
  const visible = works.items.filter(item => selected === "all" || item.category === selected);
  const work = visible[index];
  const action = work.category === "games" ? (ja ? "遊ぶ" : "Play")
    : work.category === "video" ? (ja ? "観る" : "Watch")
    : work.category === "music" ? (ja ? "聴く" : "Listen") : (ja ? "作品を見る" : "Visit");

  // Reveal the selected miniature without moving the page vertically.
  useEffect(() => {
    const list = programme.current;
    const item = list?.children[index] as HTMLElement | undefined;
    if (!list || !item) return;
    if (item.offsetLeft < list.scrollLeft || item.offsetLeft + item.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    }
  }, [selected, index]);

  function turn(step: number) {
    const next = (index + step + visible.length) % visible.length;
    if (next !== index) {
      setIndex(next);
      stageCue(visible[next].id);
    }
    return next;
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = turn(event.key === "ArrowRight" ? 1 : -1);
    if (event.target instanceof HTMLButtonElement && event.target.hasAttribute("data-act")) {
      programme.current?.children[next].querySelector("button")?.focus({ preventScroll: true });
    }
  }

  return (
    <>
      <div className="gallery-head">
        {children}
        <div className="filters" role="group" aria-label={ja ? "作品の種類" : "Filter projects"}>
          {(Object.keys(works.filters) as Filter[]).map(key => (
            <button key={key} type="button" aria-pressed={key === selected}
              onClick={() => {
                if (key === selected) return;
                const first = works.items.find(item => key === "all" || key === item.category);
                if (first && first.id !== work.id) stageCue(first.id);
                setSelected(key);
                setIndex(0);
              }}>
              {works.filters[key]}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.gallery} onKeyDown={onKeyDown} role="group"
        aria-label={ja ? "作品のプレビュー" : "Project previews"}>
        <div className={styles.frame} onPointerMove={parallax}
          onPointerLeave={({ currentTarget }) => {
            currentTarget.style.removeProperty("--x");
            currentTarget.style.removeProperty("--y");
          }}
          onTouchStart={({ touches }) => { swipe.current = touches.length === 1 ? touches[0] : null; }}
          onTouchCancel={() => { swipe.current = null; }}
          onTouchEnd={({ changedTouches }) => {
            const start = swipe.current;
            swipe.current = null;
            if (!start) return;
            const dx = changedTouches[0].clientX - start.clientX;
            const dy = changedTouches[0].clientY - start.clientY;
            if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) turn(dx < 0 ? 1 : -1);
          }}>
          <WorkStage key={work.id} work={work} />
          <div className={styles.copy} aria-live="polite" aria-atomic="true">
            <p className={styles.info}>
              <span>ACT {number(index + 1)} <small>/ {number(visible.length)}</small></span>
              {works.filters[work.category]} <span>{work.period}</span>
            </p>
            <h3 className={work.title.length > 16 ? styles.long : undefined}>{work.title}</h3>
            <p className={styles.concept}>{work.concept}</p>
          </div>
          <div className={styles.controls}>
            {/* The games are static pages with full document navigation. */}
            <a data-visit href={work.href} className={styles.visit} {...target(work)}>
              {work.category !== "web" && <Play size={14} fill="currentColor" aria-hidden />}
              {action}<span className="sr-only"> {work.title}</span>
              {work.category === "web" && <ArrowUpRight size={17} aria-hidden />}
            </a>
            <button type="button" data-turn="prev" onClick={() => turn(-1)} aria-label={ja ? "前の作品" : "Previous project"}>
              <ArrowLeft size={21} aria-hidden />
            </button>
            <button type="button" data-turn="next" onClick={() => turn(1)} aria-label={ja ? "次の作品" : "Next project"}>
              <ArrowRight size={21} aria-hidden />
            </button>
          </div>
        </div>
        <ul ref={programme} className={styles.programme} aria-label={ja ? "演目一覧" : "Programme"}>
          {visible.map((item, i) => (
            <li key={item.id}>
              <button type="button" data-act={item.id} aria-pressed={index === i}
                aria-label={ja ? item.title + "をプレビュー" : "Preview " + item.title}
                onClick={() => turn(i - index)}>
                <Image src={sceneImage(item)} alt="" fill data-space-safe sizes="(max-width: 1200px) 140px, 160px" />
                <span>{number(i + 1)}</span>
              </button>
              <a href={item.href} className="work" data-project={item.id} {...target(item)}>
                {item.title}<ArrowUpRight size={15} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
