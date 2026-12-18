"use client";

import Image from "next/image";
import { Menu, Music2, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SpaceDict, SpacePanelId } from "@/dictionaries/space";
import { MK_SPOTIFY_EMBED, playSfx, enableCues } from "./spaceAudio";

const sections: SpacePanelId[] = ["presence", "works", "about", "skills", "path", "connect"];

type Props = Pick<SpaceDict, "brand" | "nav" | "audio" | "langSwitch"> & {
  lang: "ja" | "en";
};

export function SpaceHeader({ brand, nav, audio, langSwitch, lang }: Props) {
  const [active, setActive] = useState<SpacePanelId>("presence");
  const [scrolled, setScrolled] = useState(false);
  const [sfx, setSfx] = useState(true);
  const [panel, setPanel] = useState<"menu" | "playlist" | null>(null);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const musicButton = useRef<HTMLButtonElement>(null);
  const nextLang = lang === "ja" ? "en" : "ja";

  useEffect(() => {
    const nodes = sections.map(id => document.getElementById(id)!);
    let last = "";
    const update = () => {
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const visible = nodes.filter(node => node.getBoundingClientRect().top <= window.innerHeight * 0.32);
      const id = atEnd ? "connect" : (visible.at(-1)?.id ?? "presence") as SpacePanelId;
      setScrolled(window.scrollY > 24);
      if (last === id) return;
      if (last && sfx && navigator.userActivation?.hasBeenActive) playSfx("snap", true);
      last = id;
      setActive(id);
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, [sfx]);

  useEffect(() => {
    enableCues(sfx);
    if (!sfx) return;
    const click = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest("a, button, summary")) playSfx("click", true);
    };
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !navigator.userActivation?.hasBeenActive) return;
      const link = e.target instanceof Element && e.target.closest("a, button, summary");
      if (link && !(e.relatedTarget instanceof Node && link.contains(e.relatedTarget))) playSfx("hover", true);
    };
    document.addEventListener("click", click);
    document.addEventListener("pointerover", hover);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("pointerover", hover);
    };
  }, [sfx]);

  useEffect(() => {
    if (!panel) return;
    const closeOutside = (e: Event) => {
      if (e.target instanceof Node && !header.current?.contains(e.target)) setPanel(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPanel(null);
      (panel === "playlist" ? musicButton : menuButton).current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

  const soundLabel = lang === "ja" ? "効果音" : "Sound effects";
  return (
    <header className="space-header" ref={header} data-solid={scrolled || !!panel}>
      <div className="header-inner">
        <a href="#presence" className="space-brand" onClick={() => setPanel(null)}>
          <Image src="/hoodCat.png" width={40} height={40} alt="" data-space-safe priority />
          {brand}
        </a>
        <div className="utilities">
          <button type="button" aria-pressed={sfx} aria-label={soundLabel}
            title={soundLabel} onClick={() => setSfx(v => !v)}>
            {sfx ? <Volume2 /> : <VolumeX />}<span>{sfx ? audio.sfxOn : audio.sfxOff}</span>
          </button>
          <button type="button" ref={musicButton} aria-controls="playlist" aria-expanded={panel === "playlist"}
            aria-label={audio.playlist} title={audio.playlist}
            data-loaded={playerLoaded}
            onClick={() => {
              setPlayerLoaded(true);
              setPanel(panel === "playlist" ? null : "playlist");
            }}>
            <Music2 />
          </button>
          <div className="locale">
            <span>{lang}</span>
            <a href={"/" + nextLang + (active === "presence" ? "" : "#" + active)} hrefLang={nextLang}
              aria-label={langSwitch[nextLang]}>{nextLang}</a>
          </div>
          <button type="button" className="menu-toggle" ref={menuButton}
            aria-expanded={panel === "menu"} aria-controls="section-links" aria-label={lang === "ja" ? "メニュー" : "Menu"}
            onClick={() => setPanel(panel === "menu" ? null : "menu")}>
            {panel === "menu" ? <X /> : <Menu />}
          </button>
        </div>
        <nav id="section-links" aria-label={lang === "ja" ? "ページ内" : "Sections"} data-open={panel === "menu"}>
          {sections.slice(1).map(id => (
            <a href={"#" + id} key={id} aria-current={active === id ? "location" : undefined}
              onClick={() => setPanel(null)}>
              {nav[id].label}<span lang="ja">{nav[id].short}</span>
            </a>
          ))}
        </nav>
        {/* Hiding the popover keeps the music playing while browsing. */}
        {playerLoaded && (
          <aside id="playlist" hidden={panel !== "playlist"} aria-label={audio.playlist}>
            <div>
              {audio.playlist}
              <button type="button" aria-label={audio.close} onClick={() => {
                setPanel(null);
                setPlayerLoaded(false);
                musicButton.current?.focus();
              }}><X size={18} /></button>
            </div>
            <iframe title="Spotify" src={MK_SPOTIFY_EMBED} width="100%" height="152"
              allow="clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
          </aside>
        )}
      </div>
    </header>
  );
}
