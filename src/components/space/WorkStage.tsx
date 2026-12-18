import Image from "next/image";
import type { SpaceDict } from "@/dictionaries/space";
import styles from "./WorkStage.module.css";

export type Work = SpaceDict["works"]["items"][number];

// Local art from each project. The same shots appear in the programme.
const sets: Record<string, string> = {
  bokushu: "/bokushu/assets/img/bg-b2.webp",
  kageeshi: "/kageeshi/assets/img/bg-battle.webp",
  chill: "/space/acts/rooftop.webp",
};

export function sceneImage(work: Work) {
  return sets[work.id] ?? work.image;
}

function Props({ id }: Pick<Work, "id">) {
  switch (id) {
    case "bokushu":
      return (
        <>
          <div className={styles.inkpot} />
          <div className={styles.walk}><div className={styles.stray} /></div>
          <div className={styles.embers} />
        </>
      );
    case "kageeshi":
      return (
        <>
          <div className={styles.torii} />
          <div className={styles.spirit}><div className={styles.thunderCat} /></div>
          <div className={styles.lantern} />
          <div className={styles.embers} />
        </>
      );
    case "chill":
      return <><div className={styles.rain} /><div className={styles.record} /></>;
    case "kawaii":
      return (
        <div className={styles.stars}>
          {Array.from({ length: 6 }, (_, i) => <i key={i} />)}
        </div>
      );
    case "wiki":
      return <div className={styles.leaf}><span>覚書</span></div>;
    case "bar-wiki":
      return <div className={styles.radar}><i /><i /><i /></div>;
    case "lifeline":
      return <div className={styles.dial} />;
    case "portfolio1":
      return <div className={styles.chat}><i /><i /><i /></div>;
    default:
      return null;
  }
}

export function WorkStage({ work }: { work: Work }) {
  return (
    <div className={styles.stage} data-scene={work.id} aria-hidden="true">
      <div className={styles.set}>
        <Image src={sceneImage(work)} fill data-space-safe alt=""
          sizes="(max-width: 720px) 100vw, (min-width: 1500px) 940px, 70vw" />
      </div>
      <Props id={work.id} />
    </div>
  );
}
