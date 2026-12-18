import Image from "next/image";
import { ArrowDown, ArrowUp, ArrowUpRight, Github, Mail } from "lucide-react";
import type { SpaceDict, SpacePanelId } from "@/dictionaries/space";
import { SkillWorkshop } from "./SkillWorkshop";
import { ShadowTheatre } from "./theatre/ShadowTheatre";
import { SpaceHeader } from "./SpaceHeader";
import { WorkGallery } from "./WorkGallery";

type Props = { dict: SpaceDict; lang: "ja" | "en" };

function Hero({ dict, lang }: Props) {
  const hero = dict.presence;
  const japanese = lang === "ja";
  return (
    <section className="valley" id="presence" aria-labelledby="artist-name">
      <ShadowTheatre lang={lang} />
      <div className="embers" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
      </div>
      <div className="space-width valley-inner">
        <div className="valley-copy">
          <p className="role">{hero.role}</p>
          <div className="signature">
            <h1 id="artist-name">{hero.name}</h1>
            <span className="seal" lang="ja" aria-hidden>黙々</span>
          </div>
          <p className="reading" lang={japanese ? "en" : "ja"}>{hero.reading}</p>
          <p className="intro">{hero.line}</p>
          <div className="hero-actions">
            <a className="see-works" href="#works">
              {hero.ctaWorks}<ArrowDown size={17} aria-hidden />
            </a>
            <a className="get-in-touch" href="#connect">
              {hero.ctaConnect}<ArrowUpRight size={17} aria-hidden />
            </a>
          </div>
        </div>
        <div className="valley-foot">
          <a href="#works" className="scroll-cue">Scroll</a>
          <div className="quick-links">
            {dict.connect.links.map(({label, href}) => {
              if (!["GitHub", "X", "Email"].includes(label)) return null;
              return (
                <a key={href} href={href} aria-label={label} title={label}
                  {...(href.startsWith("https:") && { target: "_blank", rel: "noopener noreferrer" })}>
                  {label === "GitHub" ? <Github /> : label === "Email" ? <Mail /> : (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <path d="M3 3h5.5L21 21h-5.5zM20 3 4 21" stroke="currentColor" strokeWidth="1.8" fill="none" />
                    </svg>
                  )}
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Career({ entries }: SpaceDict["path"]) {
  return (
    <ol className="career">
      {entries.map(({ id, org, role, period, points, image }) => (
        <li key={id}>
          <div>
            <p className="period">{period}</p>
            <h3>{org}</h3>
            <p className="position">{role}</p>
            <ul>{points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
          </div>
          {image && (
            <div className="career-mark">
              <Image src={image} alt="" fill sizes="144px" data-space-safe />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

export function SpaceShell({ dict, lang }: Props) {
  function heading(id: SpacePanelId) {
    return (
      <h2 id={id + "-title"} className="section-title">
        {dict.nav[id].label}
        <span lang="ja">{dict.nav[id].short}</span>
      </h2>
    );
  }
  return (
    <div className="space-root">
      <SpaceHeader lang={lang} brand={dict.brand} nav={dict.nav}
        audio={dict.audio} langSwitch={dict.langSwitch} />
      <main>
        <Hero dict={dict} lang={lang} />
        <section id="works" className="space-width chapter" aria-labelledby="works-title">
          <WorkGallery works={dict.works} lang={lang}>{heading("works")}</WorkGallery>
        </section>
        <section id="about" className="about" aria-labelledby="about-title">
          <div className="space-width chapter about-grid">
            <Image src="/space/studio.webp" alt="" data-space-safe width={1402} height={1122}
              sizes="(max-width: 760px) 91vw, (max-width: 1440px) 42vw, 640px" />
            <div>
              {heading("about")}
              <h3>{dict.presence.name}<span>{dict.brand}</span></h3>
              {dict.about.paras.map((para) => <p key={para}>{para}</p>)}
            </div>
          </div>
        </section>
        <section id="skills" className="space-width chapter" aria-labelledby="skills-title">
          {heading("skills")}
          <SkillWorkshop groups={dict.skills.groups} lang={lang} />
        </section>
        <section id="path" className="space-width chapter columns" aria-labelledby="path-title">
          {heading("path")}
          <Career entries={dict.path.entries} />
        </section>
        <section id="connect" className="contact" aria-labelledby="connect-title">
          <div className="space-width chapter columns">
            {heading("connect")}
            <ul className="contact-links">
              {dict.connect.links.map(({ label, href, note, icon }) => (
                <li key={href}>
                  <a href={href} {...(href.startsWith("https:") && { target: "_blank", rel: "noopener noreferrer" })}>
                    {icon && <Image src={icon} width={22} height={22} alt="" />}
                    <span>{label}</span>
                    {note && <small>{note}</small>}
                    <ArrowUpRight size={18} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <footer className="space-width colophon">
        <small>© {dict.brand}</small>
        <a href="#presence">{lang === "ja" ? "トップへ" : "Back to top"} <ArrowUp size={16} aria-hidden /></a>
      </footer>
    </div>
  );
}
