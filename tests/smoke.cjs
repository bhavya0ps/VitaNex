const { keys, ready, close } = require("./fixture.cjs"),
  { chromium } = require("playwright-core");
(async () => {
  await ready;
  const pack = (await import("@sparticuz/chromium")).default;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || (await pack.executablePath()),
    args: process.env.CHROME
      ? []
      : pack.args.filter((a) => a !== "--single-process"),
  });
  try {
    async function login(i) {
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      p.setDefaultTimeout(8000);
      await p.goto("http://127.0.0.1:4289");
      await p.fill("#key", keys[i]);
      await p.click("#login button");
      await p.waitForSelector("#heading");
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("overflow");
      return p;
    }
    const p = await login(0);
    await p.click("#controls summary");
    await p.fill("#history", "Sample history");
    await p.click("#edit button");
    await p.waitForSelector("output");
    await p.locator("[data-to]").first().click();
    await p.check("#share");
    await p.click("#request button");
    await p.waitForSelector("#jobs article");
    const h = await login(2);
    await h.getByText(/Shared history/).waitFor();
    await h.click("button.Red");
    await h.waitForSelector("strong.Red");
    await h.click("button[data-v=Acknowledge]");
    await p
      .locator("#jobs small")
      .filter({ hasText: "Acknowledged" })
      .waitFor();
    await h.fill("#f0", "17");
    await h.click("#edit button");
    await h.locator("[data-to]").first().click();
    await h.click("#request button");
    await h.getByText(/A\+ ×/).waitFor();
    const b = await login(4);
    await b.click("button[data-v=Acknowledge]");
    const other = await login(1);
    await other.getByText(/No requests/).waitFor();
    await other.getByText("17", { exact: true }).waitFor();
    await other.click("#lab summary");
    await other.waitForSelector("table");
    await other.selectOption("#sample", "shift");
    await other.getByText(/simulated red cases/).waitFor();
    await other.setViewportSize({ width: 1440, height: 900 });
    await other.click('nav a[href="#audit"]');
    await other.waitForSelector("#audit[open]");
    await other.click("#logout");
    await other.waitForSelector("#login");
    console.log("PASS");
  } finally {
    await browser.close();
  }
})().finally(close);
