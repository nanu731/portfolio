const assert = require("node:assert/strict"),
  cat = [
    { path: "/", id: "home" },
    { path: "/projects/", id: "projects" },
    { path: "/about/", id: "about" },
    { path: "/contact/", id: "contact" },
    {
      path: "/projects/nba-shot-selection-analytics/",
      id: "nba-shot-selection-analytics",
    },
    { path: "/projects/nba-player-comparison/", id: "nba-player-comparison" },
    { path: "/projects/nba-statistical-twins/", id: "nba-statistical-twins" },
    { path: "/projects/nba-economics/", id: "nba-economics" },
    { path: "/projects/nba-draft-success/", id: "nba-draft-success" },
    { path: "/projects/nba-trade-lab/", id: "nba-trade-lab" },
    { path: "/projects/nfl-qbs-re-evaluated/", id: "nfl-qbs-re-evaluated" },
    { path: "/projects/nfl-run-the-ball/", id: "nfl-run-the-ball" },
    {
      path: "/projects/tennis-shots-and-errors/",
      id: "tennis-shots-and-errors",
    },
    { path: "/projects/tennis-point-phases/", id: "tennis-point-phases" },
    {
      path: "/projects/tennis-challenger-to-atp/",
      id: "tennis-challenger-to-atp",
    },
    { path: "/knicks/", id: "knicks" },
    { path: "/knicks/pd01/", id: "pd01" },
    { path: "/knicks/ts01/", id: "ts01" },
    { path: "/knicks/000/", id: "000" },
    { path: "/knicks/priorities/", id: "priorities" },
    { path: "/knicks/replays/", id: "replays" },
    { path: "/knicks/robinson/", id: "robinson" },
    { path: "/knicks/shot-selection/", id: "shot-selection" },
  ];
const base = process.argv[2] || "http://127.0.0.1:5178",
  wk = process.argv[3] === "wk";
assert.equal(new URL(base).hostname, "127.0.0.1");
const { chromium, webkit } = require(
  process.env.PROJECT_STANDARD_PLAYWRIGHT || "playwright",
);
(async () => {
  const browser = await (wk
    ? webkit.launch({ executablePath: process.env.PROJECT_STANDARD_WEBKIT })
    : chromium.launch({ channel: "chrome" }));
  const tasks = (wk ? [375, 820] : [320, 390, 820, 1366]).flatMap((w) =>
    cat.map((x, i) => ({ x, i, w })),
  );
  async function run() {
    while (tasks.length) {
      const { x, i, w } = tasks.shift(),
        p = await browser.newPage({
          viewport: { width: w, height: w < 500 ? 800 : 990 },
          hasTouch: w < 1000,
          reducedMotion: w === 320 ? "reduce" : "no-preference",
        });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error" && /Content Security Policy/.test(m.text()))
          errors.push(m.text().slice(0, 140));
      });
      const l = (s) => p.locator(s).first(),
        click = async (s) => l(s).click(),
        pick = async (name) =>
          p
            .locator(".study-pick,.nx-action")
            .filter({ hasText: name })
            .first()
            .click(),
        check = async (s) => l(s).waitFor({ state: "visible" });
      p.setDefaultTimeout(12500);
      try {
        await p.goto(base + x.path, {
          timeout: 22000,
          waitUntil: "domcontentloaded",
        });
        if (w === 320)
          await p.evaluate(
            () => (document.documentElement.style.fontSize = "200%"),
          );
        await p.waitForTimeout(460);
        switch (i) {
          case 0:
            await click(".poster:not([inert]) .nx-action");
            await l("#nx-query").fill("zzzz");
            assert.equal(await p.locator(".nx-results a:visible").count(), 0);
            await l("#nx-query").fill("trade");
            assert.equal(await p.locator(".nx-results a:visible").count(), 1);
            await p.keyboard.press("Escape");
            await click(".poster:not([inert]) .nx-action");
            await p.keyboard.press("Enter");
            await p.waitForURL("**/nba-trade-lab/");
            break;
          case 1:
            await pick("Titles only");
            await click("button[data-prefix=nba]");
            await pick("Show questions");
            await check("button[data-prefix=nba][aria-pressed=true]");
            break;
          case 2:
            assert.equal(await p.locator("main .nx-action").count(), 2);
            break;
          case 3:
            await l("#contact-message").fill("Draft");
            await l(".nx-select").selectOption({ index: 1 });
            assert.ok(
              (await l("#contact-message").inputValue()).endsWith("Draft"),
            );
            break;
          case 4:
            await p
              .locator(".p-choices button")
              .filter({ hasText: /^10%/ })
              .first()
              .click();
            await pick("Pin estimate");
            await check(".study-snapshot strong");
            await p
              .locator(".p-choices button")
              .filter({ hasText: /^25%/ })
              .first()
              .click();
            assert.match(
              await l(".study-snapshot").innerText(),
              /10% requested/,
            );
            assert.equal(await l("#relocation-share").inputValue(), "25");
            await pick("Unpin estimate");
            break;
          case 5:
            await pick("Stephen Curry");
            await check("button[aria-pressed=true].study-pick");
            await pick("Kevin Durant");
            break;
          case 6:
            await pick("View twin map");
            await check(".twins-map[open]");
            await pick("Guess the twin");
            break;
          case 7:
            await pick("Wins");
            assert.equal(await l("[data-mb-metric]").inputValue(), "war");
            await pick("Impact rate");
            break;
          case 8:
            for (let v of [14, 30, 60, 1]) {
              await pick(new RegExp("^#" + v + "$"));
              assert.equal(
                await l("#draft-pick-select").inputValue(),
                String(v),
              );
              assert.equal(
                await l(".study-pick[aria-pressed=true]").innerText(),
                "#" + v,
              );
            }
            break;
          case 9:
            await pick("passing swaps");
            assert.ok(await l("#onlyFits").isChecked());
            await l("#lookup").fill("zzz");
            await click("#clearPicker");
            assert.equal(await l("#lookup").inputValue(), "");
            assert.equal(await l("#onlyFits").isChecked(), false);
            break;
          case 10:
            await check(".study-attrs button");
            for (const b of await p.locator(".study-attrs button").all()) {
              await b.click();
              assert.equal(await b.getAttribute("aria-pressed"), "true");
            }
            break;
          case 11:
            await pick("Never");
            await pick("Always");
            assert.equal(await l("#clock").inputValue(), "100");
            break;
          case 12:
            await click(".study-play");
            await p.waitForTimeout(300);
            await click(".study-play");
            break;
          case 13:
            await click(".sports-stages button");
            await check(".phase:focus");
            break;
          case 14:
            await pick("Rank hard");
            await pick("Restore original");
            break;
          case 15:
            await pick("Bridges");
            assert.equal(await l("#question").inputValue(), "Bridges");
            await l("#question").fill("");
            await pick("Rebounds");
            break;
          case 16:
          case 17:
          case 18:
            await click(".nx-limit summary");
            await check(".nx-limit[open] p");
            break;
          case 19:
            await pick("First 5");
            await pick("Show all ranks");
            break;
          case 20:
            await l(".nx-select").selectOption({ index: 1 });
            await check("details[open] summary:focus");
            break;
          case 21:
          case 22:
            await click(".nx-report button");
            await check("details[open] summary:focus");
            break;
        }
        let overflow = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (overflow > 1 || errors.length) process.exitCode = 1;
        console.log(
          overflow > 1 || errors.length ? "CHECK" : "PASS",
          w,
          i,
          x.id,
          overflow,
          errors.join(" ").slice(0, 160),
        );
      } catch (e) {
        process.exitCode = 1;
        console.log(
          "FAIL",
          w,
          i,
          x.id,
          e.message.slice(0, 680).replaceAll("\n", " "),
          errors.join(" ").slice(0, 100),
        );
      }
      await p.close();
    }
  }
  await Promise.all([run(), run(), run()]);
  await browser.close();
})();
