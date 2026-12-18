"use client";

export type SfxKind = "hover" | "click" | "snap";

let ctx: AudioContext | null = null;
let lastSnapAt = 0;
let unlockChain: Promise<void> | null = null;

function getCtx() {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

export async function unlockAudio() {
  const c = getCtx();
  if (!c) return;
  if (c.state !== "suspended") return;
  if (!unlockChain) {
    unlockChain = c
      .resume()
      .catch(() => undefined)
      .finally(() => {
        unlockChain = null;
      });
  }
  await unlockChain;
}

/** Fire-and-forget SFX. Drops while suspended so resume does not dump a queue. */
export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") {
    void unlockAudio();
    return;
  }
  if (c.state !== "running") return;

  if (kind === "snap") {
    const t = performance.now();
    if (t - lastSnapAt < 140) return;
    lastSnapAt = t;
  }

  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);

  if (kind === "hover") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.018, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.start(now);
    osc.stop(now + 0.09);
    return;
  }

  if (kind === "snap") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.03, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.18);
    return;
  }

  osc.type = "sine";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(740, now + 0.05);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.035, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  osc.start(now);
  osc.stop(now + 0.14);
}

export const MK_SPOTIFY_PLAYLIST_ID = "3nn7gH8cUuGARPp4irtpkf";
export const MK_SPOTIFY_URI = `spotify:playlist:${MK_SPOTIFY_PLAYLIST_ID}`;
export const MK_SPOTIFY_EMBED = `https://open.spotify.com/embed/playlist/${MK_SPOTIFY_PLAYLIST_ID}?utm_source=generator&theme=0`;

// Each scene has a small motif. Playback starts inside an explicit interaction.
let cuesEnabled = true;
export function enableCues(value: boolean) {
  cuesEnabled = value;
}
const motifs: Record<string, number[]> = {
  bokushu: [196, 293.66, 392],
  kageeshi: [659.26, 493.88, 739.99],
  chill: [220, 329.63, 415.3, 493.88],
  kawaii: [587.33, 880, 987.77, 1174.66],
  moon: [659.26, 987.77],
  cat: [440, 554.37, 659.26],
  dial: [224],
};

export function stageCue(id: string) {
  if (!cuesEnabled) return;
  const c = getCtx();
  if (!c) return;
  void unlockAudio();
  const click = id === "dial";
  const duration = click ? 0.06 : 0.78;
  (motifs[id] ?? [293.66, 440]).forEach((hz, index) => {
    const t = c.currentTime + index * 0.092;
    const voice = c.createOscillator();
    voice.frequency.value = hz;
    voice.type = click ? "triangle" : "sine";
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(click ? 0.03 : 0.044, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    voice.connect(gain).connect(c.destination);
    voice.start(t);
    voice.stop(t + duration);
  });
}
