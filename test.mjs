import { chromium } from "playwright";
const silent = process.argv.includes("--silent");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  await p.goto(`http://127.0.0.1:${process.env.TOWN_UI_PORT ?? 3000}`);
  await p.waitForTimeout(2500);
  if (silent) await p.locator(".voice").selectOption("");
  await p.waitForSelector(".start:enabled", { timeout: 120000 });
  if (!silent) await p.screenshot({ path: "studio.png" });
  await p.locator(".shot").nth(2).click();
  const initial = +(await p.locator(".track input").inputValue());
  await p.locator(".start").click();
  await p.waitForFunction(
    (v) => +document.querySelector(".track input").value > v + 0.55,
    initial,
    { timeout: 90000 },
  );
  console.log(await p.locator(".controls").innerText());
  await p.locator(".start").click();
  if (!process.argv.includes("--preview")) {
    const download = p.waitForEvent("download", { timeout: 400000 });
    await p.locator(".primary").click();
    await (
      await download
    ).saveAs(silent ? "test-silent.mp4" : "Lucky Catch.mp4");
  }
} finally {
  await browser.close();
}
