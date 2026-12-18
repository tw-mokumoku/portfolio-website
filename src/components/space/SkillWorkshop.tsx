"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { FoldVertical, UnfoldVertical } from "lucide-react";
import type { SpaceDict } from "@/dictionaries/space";
import styles from "./SkillWorkshop.module.css";

type WorkshopProps = SpaceDict["skills"] & { lang: "ja" | "en" };

// The band and its label share a button. The drawing uses a continuous 600 × 540 grid.
const parts = [
  { group: "Mobile", name: "吊り手", en: "Handle", y: 0, h: 100, pin: 246, join: 59 },
  { group: "Ops / Craft", name: "笠", en: "Canopy", y: 100, h: 100, pin: 321, join: 26 },
  { group: "Front", name: "火袋", en: "Shade", y: 200, h: 155, pin: 300, join: 0 },
  { group: "Back / Lang", name: "灯火", en: "Flame", y: 355, h: 100, pin: 251, join: -108 },
  { group: "Cloud / Infra", name: "台座", en: "Base", y: 455, h: 85, pin: 310, join: -130 },
];

function LanternParts({ prefix }: { prefix: string }) {
  const metal = "url(#" + prefix + "metal)";
  const edge = "url(#" + prefix + "edge)";
  const wood = "url(#" + prefix + "wood)";
  const paper = "url(#" + prefix + "paper)";

  return (
    <svg width="0" height="0" aria-hidden className={styles.library}>
      <defs>
        <linearGradient id={prefix + "metal"}>
          <stop stopColor="#57311d" />
          <stop offset=".18" stopColor="#d3954e" />
          <stop offset=".34" stopColor="#ffe1a0" />
          <stop offset=".56" stopColor="#bd7434" />
          <stop offset=".8" stopColor="#743c21" />
          <stop offset="1" stopColor="#efb965" />
        </linearGradient>
        <linearGradient id={prefix + "edge"} x2="0" y2="100%">
          <stop stopColor="#ffe3ac" />
          <stop offset=".45" stopColor="#cf8743" />
          <stop offset="1" stopColor="#733718" />
        </linearGradient>
        <linearGradient id={prefix + "wood"} x2="0" y2="100%">
          <stop stopColor="#8e5133" />
          <stop offset=".16" stopColor="#371914" />
          <stop offset=".65" stopColor="#120d0e" />
          <stop offset="1" stopColor="#52261a" />
        </linearGradient>
        <radialGradient id={prefix + "paper"} r="63%" cy="41%">
          <stop stopColor="#fffce3" />
          <stop offset=".46" stopColor="#ffde86" />
          <stop offset=".82" stopColor="#d77331" />
          <stop offset="1" stopColor="#652418" />
        </radialGradient>
        <pattern id={prefix + "grain"} width="7" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 0H7 M0 4H7 M1 1v4 M5 3v5" stroke="#95410f" strokeWidth=".55" opacity=".34" />
        </pattern>

        {/* Hanging ring and its loop of red silk. */}
        <g id={prefix + 0}>
          <path d="M167 76C88 67 157 -10 206 21C263 59 193 87 189 74" fill="none" stroke={metal} strokeWidth="9" />
          <path d="M163 75C104 59 155 9 190 19" stroke="#f8daa1" fill="none" />
          <path d="M172 88V69q8 -14 16 0v19Z" fill={metal} stroke="#2d1712" />
          <path d="M211 25q18 14 11 27m-6 -23q14 11 9 22m-7 -17q4 8 2 16" stroke="#bc3923" fill="none" strokeWidth="3" />
          <path d="M218 37q35 2 27 18t-21 -5q24 4 23 32" stroke="#d6462e" fill="none" strokeWidth="3" />
          <path d="M242 71l9 -2 8 21 -16 2Z" fill="#b63420" />
          <path d="M243 74l8 -1" stroke="#ffbb62" strokeWidth="3" />
          <rect x="163" y="81" width="34" height="6" fill={metal} rx="3" />
        </g>

        {/* Tiered eaves, vents, and copper fastenings. */}
        <g id={prefix + 1}>
          <path d="M150 116h60l5 12 24 11q41 18 82 8l-13 16 -58 15H110l-58 -15 -13 -16q41 10 82 -8l24 -11Z"
            fill={wood} stroke={edge} />
          <path d="M145 128Q105 166 39 147l11 14 61 15 41 -48Zm70 0Q255 166 321 147l-11 14 -61 15 -41 -48Z" fill="#120f12" opacity=".7" />
          <path d="M39 147q32 13 73 14h136q41 -1 73 -14M111 173L154 128M249 173L206 128" fill="none" stroke={metal} strokeWidth="2.5" />
          <path d="M109 166h142v17H109z" fill={wood} stroke={metal} />
          <path d="M121 179h118m-128 -10h138" stroke={metal} strokeWidth="3" />
          <rect x="141" y="115" width="78" height="14" rx="4" fill={metal} />
          {Array.from({ length: 9 }, (_, n) => <rect key={n} x={150 + n * 7} y="119" width="4" height="8" fill="#251716" rx="2" />)}
          {[60, 112, 180, 248, 300].map(x => <circle key={x} cx={x} cy={x === 180 ? 174 : x === 112 || x === 248 ? 165 : 157} r="3.5" fill={edge} />)}
        </g>

        {/* A paper screen, mountains, and a cat cut from black paper. */}
        <g id={prefix + 2}>
          <path id={prefix + "sides"} d="M81 197l32 9h134l32 -9v141l-32 13H113l-32 -13Z" />
          <use href={"#" + prefix + "sides"} fill={paper} />
          <use href={"#" + prefix + "sides"} fill={"url(#" + prefix + "grain)"} />
          <path d="M81 285l31 -14 39 15 43 -10 56 -33 28 16v62H81Z" fill="#c76425" opacity=".46" />
          <path d="M81 296l34 -9 43 16 43 -6 42 -26 37 15v46H81Z" fill="#673020" opacity=".64" />
          <circle cx="180" cy="254" r="35" fill="#fff8d2" opacity=".88" />
          <path d="M201 237q4 -1 7 3q0 -5 6 -7m-21 -3q3 0 5 2q0 -3 4 -5" stroke="#753b26" strokeWidth="1.5" fill="none" />
          <g stroke="#713020" fill="#a8371e" strokeWidth=".8">
            <path d="M114 228q20 12 43 -3q-12 12 -26 11l6 9 -10 -9 -13 -3Z" />
            <path d="M139 231l-6 -6 5 1 3 -8 2 6 5 -2 -2 5 5 1 -10 3ZM126 236l8 6 -5 1 -2 6 -3 -5 -5 1Z" />
          </g>
          <g fill="#241417">
            <path d="M81 301l32 4 32 -2q41 -11 76 0l36 -10 22 4v39l-32 12H113l-32 -12Z" />
            <path d="M163 307q-5 -14 9 -35q-11 -6 -8 -17l-1 -9 10 6q6 -2 14 0l10 -6 -1 11q2 9 -9 15 13 15 8 35Z" />
            <path d="M187 305q25 4 24 -10t6 -11" stroke="#241417" fill="none" strokeWidth="5" strokeLinecap="round" />
            <path d="M168 272q-20 0 -27 9q12 -5 28 -2l22 -3 -1 -5Z" fill="#b63720" />
          </g>
          {[92, 106, 254, 268].map(x =>
            <path key={x} d={"M" + x + " 207v130"} stroke="#351a10" strokeWidth="2" />)}
          {[81, 113, 247, 279].map(x =>
            <rect key={x} x={x - 4} y={x === 81 || x === 279 ? 195 : 204} width="8" height="146" fill={metal} />)}
          <g stroke={metal} fill={wood}>
            <path d="M76 192l37 10h134l37 -10v13l-37 9H113l-37 -9Z" />
            <path d="M76 328l37 11h134l37 -11v12l-37 13H113l-37 -13Z" />
            <rect x="123" y="315" width="114" height="14" rx="2" />
          </g>
          {Array.from({ length: 8 }, (_, n) => <path key={n} d={"M" + (132 + n * 13.6) + " 318l4 4 -4 4 -4 -4Z"} fill={metal} />)}
        </g>

        <g id={prefix + 3} transform="translate(0 13)">
          <ellipse cx="180" cy="427" rx="80" ry="14" fill={metal} />
          <ellipse cx="180" cy="423" rx="78" ry="13" fill={wood} stroke={edge} />
          <path d="M148 423q17 10 64 0l-17 -8q28 -4 33 -22q-44 11 -96 0q6 18 33 22Z" fill={metal} />
          <ellipse cx="180" cy="394" rx="48" ry="6" fill={wood} stroke={edge} />
          <g className={styles.flame}>
            <path d="M180 396q-23 -5 -7 -23q8 -10 5 -20q28 38 2 43" fill="#ffaf40" />
            <path d="M180 395q-13 -2 1 -21q12 20 -1 21" fill="#fffbe2" />
          </g>
        </g>

        <g id={prefix + 4} stroke={edge}>
          <path d="M85 499h31v24H85Zm159 0h31v24h-31Z" fill={metal} />
          <path d="M60 484l47 8h146l47 -8v19l-47 10H107l-47 -10Z" fill={wood} />
          <path d="M60 484l40 -9h160l40 9 -47 10H107Z" fill="#28181a" />
          <path d="M76 467l37 8h134l37 -8v13l-37 7H113l-37 -7Z" fill={wood} />
          <path d="M105 496v14m150 -14v14M71 498l26 5m166 0 26 -5" />
          <path d="M126 502h108" strokeWidth=".6" />
          <circle cx="180" cy="503" r="8" fill={metal} />
          <circle cx="180" cy="503" r="4" fill="#9e2e1d" />
        </g>
      </defs>
    </svg>
  );
}

export function SkillWorkshop({ groups, lang }: WorkshopProps) {
  const [selected, select] = useState(2);
  const [assembled, setAssembled] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const prefix = useId();
  const ja = lang === "ja";
  const ordered = parts.map(part => groups.find(group => group.title === part.group)!);

  function choose(index: number) {
    setAssembled(false);
    select(index);
  }

  return (
    <div className={styles.workshop}>
      <div className={styles.bench} data-assembled={assembled}>
        <LanternParts prefix={prefix} />
        <div className={styles.diagram} role="tablist" aria-orientation="vertical"
          aria-label={ja ? "行灯の部品で技術を選ぶ" : "Explore skills by lantern part"}>
          {parts.map((part, i) => (
            <button key={part.group} id={prefix + "tab" + i} ref={el => { buttons.current[i] = el; }}
              role="tab" type="button" aria-selected={i === selected}
              aria-label={`0${i + 1} ${part.group} · ${ja ? part.name : part.en}`}
              aria-controls={prefix + "panel" + i} tabIndex={i === selected ? 0 : -1}
              style={{ top: part.y / 5.4 + "%", height: part.h / 5.4 + "%" }}
              onClick={() => choose(i)}
              onKeyDown={event => {
                const offset = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
                const next = event.key === "Home" ? 0 : event.key === "End" ? parts.length - 1 :
                  offset ? (i + offset + parts.length) % parts.length : null;
                if (next === null) return;
                event.preventDefault();
                choose(next);
                buttons.current[next]?.focus();
              }}>
              <svg aria-hidden viewBox={`0 ${part.y} 600 ${part.h}`}>
                <g className={styles.pin}>
                  <path d={`M${part.pin} ${part.y + part.h / 2} H362`} stroke="currentColor" strokeDasharray="4 5" />
                  <circle cx={part.pin} cy={part.y + part.h / 2} r="4" fill="currentColor" />
                </g>
                <use href={"#" + prefix + i} className={styles.piece}
                  style={{ transform: assembled ? "translateY(" + part.join + "px)" : undefined }} />
              </svg>
              <span className={styles.label}><span>0{i + 1}</span>{part.group}</span>
            </button>
          ))}
        </div>
        <button className={styles.assemble} type="button" onClick={() => setAssembled(!assembled)}>
          {assembled ? <UnfoldVertical size={16} /> : <FoldVertical size={16} />}
          {assembled ? (ja ? "分解する" : "Take apart") : (ja ? "組み立てる" : "Assemble")}
        </button>
      </div>
      <div className={styles.index}>
        {ordered.map((group, i) => (
          <div id={prefix + "panel" + i} key={group.title} role="tabpanel" tabIndex={0}
            aria-labelledby={prefix + "tab" + i} hidden={selected !== i}>
            <div className={styles.heading}>
              <span>0{i + 1}　{ja ? parts[i].name : parts[i].en}</span>
              <h3>{group.title}</h3>
              <span>{group.items.length}{ja ? " 種" : " skills"}</span>
            </div>
            <ul>
              {group.items.map(({ name, src }) => (
                <li key={name}>
                  {src ? <Image src={src} width={18} height={18} alt="" data-space-safe />
                    : <span className={styles.monogram} aria-hidden>{name.slice(0, 2)}</span>}
                  {name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
