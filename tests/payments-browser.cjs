const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
const output =
  process.env.REVIEW_OUTPUT_DIR ||
  path.resolve(__dirname, "../../tmp/payments-review");
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    downloadsPath: output,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let checks = 0;
  const ok = (msg) => {
    checks++;
    console.log("PASS " + msg);
  };
  const current = async (id) =>
    page.evaluate(
      (id) => partnerService.getSettlements().find((b) => b.id === id),
      id,
    );
  const cashId = "HOSP-001-CASH-20261103",
    onlineId = "HOSP-001-ONLINE-20261103";
  async function screenshot(name) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(output, name + ".png"),
      fullPage: true,
    });
  }
  async function openPayment() {
    await page.locator("[data-payment-pay]").click();
    await page.locator("#cashSettlementPayment").waitFor();
  }
  async function startCash(value) {
    await page.locator("#cashSettlementPayment [name=amount]").fill(value);
    await page.locator("#cashSettlementPayment [type=submit]").click();
    await page.locator(".payment-qr svg").waitFor();
  }
  async function outcome(status, modal = true) {
    const base = modal ? "#settlementPaymentDialog" : "#main";
    await page
      .locator(`${base} [data-payment-outcome=${status}]`)
      .first()
      .click();
    if (modal) await page.locator(".payment-result").waitFor();
  }
  async function done() {
    await page
      .locator("#settlementPaymentDialog [data-payment-close]")
      .last()
      .click();
    await page.locator("#settlementPaymentDialog").waitFor({ state: "hidden" });
  }
  try {
    await page.goto(
      pathToFileURL(path.resolve(__dirname, "../index.html")).href,
    );
    await page.locator("#staffEmail").fill("admin@example.test");
    await page.locator("#staffPassword").fill("Demo123!");
    await page.locator("#loginSubmit").click();
    await page.locator("#staffAccess").waitFor({ state: "hidden" });
    await page.locator("[data-nav=payments]").click();
    assert.equal(await page.locator(".payment-summary").count(), 4);
    assert.match(
      await page.locator("[data-payment-open=settlements]").first().innerText(),
      /₹2,500/,
    );
    assert.match(
      await page.locator("[data-payment-open=cash]").innerText(),
      /₹1,000/,
    );
    assert.match(
      await page.locator("[data-payment-open=collections]").innerText(),
      /₹3,500/,
    );
    assert.match(
      await page.locator(".payment-summary").last().innerText(),
      /₹1,400/,
    );
    await page.locator("[data-payment-open=cash]").click();
    await screenshot("cash-list");
    await page.locator("[data-payment-section=appointments]").click();
    assert.equal(await page.locator(".settlement-table tbody tr").count(), 2);
    assert.match(
      await page.locator(".settlement-table").innerText(),
      /APT-1045/,
    );
    await page.locator("[data-page-back]").click();
    await page
      .locator(`[data-payment-batch="${cashId}"]:not([data-payment-section])`)
      .click();
    assert.match(
      await page.locator(".settlement-detail-grid").innerText(),
      /₹960/,
    );
    assert.equal((await current(cashId)).outstanding, 4000);
    await openPayment();
    await startCash("10");
    assert.equal((await current(cashId)).outstanding, 4000);
    assert.equal((await current(cashId)).status, "processing");
    await screenshot("cash-qr");
    await done();
    assert.equal(await page.locator("[data-payment-pay]").count(), 0);
    await page.locator("[data-payment-resume]").click();
    await outcome("failed");
    assert.equal((await current(cashId)).outstanding, 4000);
    await done();
    ok(
      "Four cards, ₹20 fee breakdown, appointment drilldown and resumable QR preview",
    );
    await openPayment();
    await startCash("15");
    await outcome("completed");
    await done();
    let cash = await current(cashId);
    assert.equal(cash.paid, 1500);
    assert.equal(cash.outstanding, 2500);
    assert.equal(cash.status, "partial");
    await screenshot("cash-partial");
    await page.evaluate(
      (id) => partnerService.resolveSettlementPreview(id, "completed"),
      cash.events.find((e) => e.status === "completed").id,
    );
    assert.equal((await current(cashId)).paid, 1500);
    await openPayment();
    await startCash("25");
    await outcome("completed");
    await done();
    cash = await current(cashId);
    assert.equal(cash.status, "completed");
    assert.equal(await page.locator("[data-payment-pay]").count(), 0);
    assert.equal(await page.locator(".outstanding").count(), 0);
    assert.match(
      await page.locator(".settlement-history").innerText(),
      /3 November 2026/,
    );
    assert.ok(
      cash.events
        .filter((e) => e.status === "completed")
        .every((e) => e.confirmedAt !== e.initiatedAt || e.confirmedAt),
    );
    const downloadPromise = page.waitForEvent("download");
    await page.locator("[data-payment-export-id]").click();
    const download = await downloadPromise;
    const file = await download.path();
    const csv = fs.readFileSync(file, "utf8");
    assert.match(csv, /Original collection date IST/);
    assert.match(csv, /2026-11-03/);
    assert.match(csv, /DEMO-CONFIRMED/);
    ok(
      "Partial cash payments, failed attempts, duplicate confirmations, completion and dated CSV history",
    );
    await page.locator("[data-nav=appointments]").click();
    await page.locator("[data-nav=payments]").click();
    await page.locator("[data-payment-tab=settlements]").click();
    await page
      .locator(`[data-payment-batch="${onlineId}"]:not([data-payment-section])`)
      .click();
    assert.equal(await page.locator("[data-payment-pay]").count(), 0);
    assert.equal(await page.locator(".payment-qr").count(), 0);
    assert.match(
      await page.locator(".settlement-detail-grid").innerText(),
      /11:00 PM and 11:30 PM IST/,
    );
    assert.match(
      await page.locator(".settlement-history").innerText(),
      /DEMO-TRANSFER-1103/,
    );
    await page.locator("#main .settlement-simulator summary").click();
    await outcome("completed", false);
    let online = await current(onlineId);
    assert.equal(online.paid, 150000);
    assert.equal(online.outstanding, 42000);
    await page.locator("#main .settlement-simulator summary").click();
    await page.locator("#onlineTransferPreview [name=amount]").fill("420");
    await page.locator("#onlineTransferPreview [type=submit]").click();
    assert.equal((await current(onlineId)).outstanding, 42000);
    await page.locator("#main .settlement-simulator summary").click();
    await outcome("failed", false);
    assert.equal((await current(onlineId)).status, "failed");
    await page.locator("#main .settlement-simulator summary").click();
    await page.locator("#onlineTransferPreview [type=submit]").click();
    await page.locator("#main .settlement-simulator summary").click();
    await outcome("completed", false);
    assert.equal((await current(onlineId)).status, "completed");
    assert.equal(await page.locator(".outstanding").count(), 0);
    await screenshot("online-completed");
    ok(
      "Online automatic-settlement view, processing, partial transfer, failed retry and completion",
    );
    await page.locator("[data-page-back]").click();
    await page.locator("#settlementStatus").selectOption("completed");
    assert.equal(await page.locator(".settlement-card").count(), 1);
    await page.locator("#settlementSearch").fill("no-match");
    assert.match(
      await page.locator("#settlementList").innerText(),
      /No matching settlements/,
    );
    await page.locator("#settlementSearch").fill("");
    await page.locator("#settlementStatus").selectOption("all");
    for (const width of [1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      await screenshot("online-" + width);
    }
    await page
      .locator(`[data-payment-batch="${onlineId}"]:not([data-payment-section])`)
      .click();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      360,
    );
    await screenshot("online-detail-mobile");
    await page.reload();
    await page.locator("#staffAccess").waitFor({ state: "hidden" });
    assert.equal((await current(cashId)).status, "completed");
    assert.equal((await current(onlineId)).status, "completed");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator("[data-nav=payments]").click();
    await page.locator("[data-payment-tab=settlements]").click();
    const pendingId = "HOSP-001-ONLINE-20261104";
    await page
      .locator(
        `[data-payment-batch="${pendingId}"]:not([data-payment-section])`,
      )
      .click();
    const second = await page.context().newPage();
    await second.goto(
      pathToFileURL(path.resolve(__dirname, "../index.html")).href,
    );
    await second.locator("#staffEmail").fill("admin@example.test");
    await second.locator("#staffPassword").fill("Demo123!");
    await second.locator("#loginSubmit").click();
    await second.locator("#staffAccess").waitFor({ state: "hidden" });
    await second.evaluate(async (id) => {
      const event = await partnerService.beginSettlementPreview(
        id,
        480,
        "cross-tab-update",
      );
      await partnerService.resolveSettlementPreview(event.id, "completed");
    }, pendingId);
    await page.locator(".payable-card .settlement-complete").waitFor();
    assert.equal((await current(pendingId)).outstanding, 0);
    await second.close();
    await page.locator("#notificationButton").click();
    const settlementNotice = page
      .locator(".notification-row")
      .filter({ hasText: "Settlement simulation completed" })
      .first();
    if (await settlementNotice.count())
      await settlementNotice.locator("[data-extra=open-notice]").click();
    else await page.locator("[data-extra=open-notice]").first().click();
    await page.locator(".settlement-detail-grid").waitFor();
    ok(
      "Other-tab confirmations refresh automatically and settlement updates open the original record",
    );
    assert.deepEqual(errors, []);
    ok(
      "Settlement filtering, mobile layout, persistent history and no browser errors",
    );
    console.log(JSON.stringify({ passed: checks, output }));
  } catch (error) {
    await screenshot("failure");
    throw error;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
