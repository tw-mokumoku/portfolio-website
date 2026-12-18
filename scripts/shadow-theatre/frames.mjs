// Optional asset export. With the dev server on port 3000, run
// node scripts/shadow-theatre/frames.mjs with playwright-core, sharp and Chromium available.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const sharp = require("sharp");
const out = fileURLToPath(new URL("../../public/space/theatre/", import.meta.url));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1120 }, reducedMotion: "reduce" });
  // Keep pixels available for export without increasing runtime GPU memory on the site.
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      if (type === "webgl2") options = { ...options, preserveDrawingBuffer: true };
      return context.call(this, type, options);
    };
  });
  await page.goto("http://127.0.0.1:3000/ja");
  const canvas = page.locator("#presence [data-stage=live] canvas");
  await canvas.waitFor();
  const tiles = [];
  const width = 812, height = 700;
  for (const angle of [90, 0, 15, 30, 45, 60, 75]) {
    const encoded = await canvas.evaluate(async (element, angle) => {
      const dial = document.getElementById("rotate-shadow");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(dial, angle);
      dial.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      return element.toDataURL().split(",")[1];
    }, angle);
    const pixels = Buffer.from(encoded, "base64");
    if (pixels.length < 50000) throw new Error("Empty frame at " + angle);
    if (angle === 90) {
      await sharp(pixels).webp({ quality: 91, effort: 5 }).toFile(out + "poster.webp");
    } else {
      tiles.push({
        input: await sharp(pixels).resize(width, height, { fit: "fill" }).png().toBuffer(),
        left: width * ((angle / 15) % 3),
        top: height * Math.floor(angle / 45),
      });
    }
  }
  await sharp({ create: { width: width * 3, height: height * 2, channels: 4, background: "#0000" } })
    .composite(tiles).webp({ quality: 83, effort: 5 }).toFile(out + "frames.webp");
} finally {
  await browser.close();
}
