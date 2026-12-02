import { firefox } from "playwright-core";
import { mkdirSync } from "node:fs";

const exe =
  process.env.SERIO_FIREFOX ??
  "/home/solution/.cache/ms-playwright/firefox-1572/firefox/firefox";
const base = process.env.SERIO_URL ?? "http://localhost:3000";
const out = process.env.SERIO_OUT ?? "internal/refs";

mkdirSync(out, { recursive: true });

const browser = await firefox.launch({ executablePath: exe });

const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await desktop.goto(base, { waitUntil: "networkidle" });
await desktop.waitForTimeout(2400);
await desktop.screenshot({ path: `${out}/landing-hero.png` });

const scrollStatement = async (f) => {
  await desktop.evaluate((ff) => {
    const el = document.querySelector(".statement");
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + (el.offsetHeight - window.innerHeight) * ff,
      behavior: "instant",
    });
  }, f);
  await desktop.waitForTimeout(800);
};

await scrollStatement(0.99);
await desktop.screenshot({ path: `${out}/landing-statement.png` });

await desktop.evaluate(() => {
  const el = document.querySelector("#how");
  window.scrollTo({
    top:
      el.getBoundingClientRect().top +
      window.scrollY +
      (el.offsetHeight - window.innerHeight) * 0.9,
    behavior: "instant",
  });
});
await desktop.waitForTimeout(900);
await desktop.screenshot({ path: `${out}/landing-workflow.png` });

await desktop.evaluate(() => {
  const el = document.querySelector("#ledger");
  window.scrollTo({
    top: el.getBoundingClientRect().top + window.scrollY - 40,
    behavior: "instant",
  });
});
await desktop.waitForTimeout(900);
await desktop.screenshot({ path: `${out}/landing-ledger.png` });

await desktop.evaluate(() =>
  window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
);
await desktop.waitForTimeout(900);
await desktop.screenshot({ path: `${out}/landing-footer.png` });

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
await mobile.goto(base, { waitUntil: "networkidle" });
await mobile.waitForTimeout(2400);
await mobile.screenshot({ path: `${out}/landing-mobile.png`, fullPage: true });

await browser.close();
console.log(`shots written to ${out}`);
