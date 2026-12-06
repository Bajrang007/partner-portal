const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const path = require("node:path"),
  fs = require("node:fs"),
  { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, ".."),
  output =
    process.env.REVIEW_OUTPUT_DIR ||
    path.join(require("node:os").tmpdir(), "project-health-browser-review");
fs.mkdirSync(output, { recursive: true });
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.BROWSER_EXECUTABLE ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage({
      viewport: { width: 1440, height: 1050 },
      reducedMotion: "reduce",
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const checks = [];
  const ok = (m) => {
    checks.push(m);
    console.log("PASS " + m);
  };
  page.setDefaultTimeout(6000);
  async function login(id) {
    if (!(await page.locator("#sampleAccounts").evaluate((el) => el.open)))
      await page.locator("#sampleAccounts summary").click();
    await page.locator('[data-sample="' + id + '"]').click();
    await page.locator("#loginSubmit").click();
    await page.locator("#staffAccess").waitFor({ state: "hidden" });
  }
  async function signOut() {
    if (await page.locator("#mobileMenu").isVisible())
      await page.locator("#mobileMenu").click();
    await page.locator('[data-extra="account"]').first().click();
    await page.locator('[data-staff-exit="signout"]').click();
  }
  try {
    await page.goto(pathToFileURL(path.join(root, "index.html")).href);
    await login("u1");
    await page.locator("#appointmentSearch").waitFor();
    await page.locator('[data-check-in][data-open="a1044"]').click();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.locator('[data-action="visit-next"]').click();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.locator('[data-detail-tab="payments"]').click();
    await page.locator('[data-action="record-cash"]').click();
    await page.locator('[name="received"]').check();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    assert.match(
      await page.locator("#appointmentDialog").innerText(),
      /Failed online attempt/,
    );
    assert.equal(await page.locator('[data-action="record-cash"]').count(), 0);
    await page.locator('[data-close="appointment"]').first().click();
    ok(
      "Check-in, completion and cash receipt preserve the failed payment history",
    );
    await page.locator("#extraAppointmentFilters summary").click();
    await page.locator("#departmentFilter").selectOption("General medicine");
    await page.locator("#paymentFilter").selectOption("online");
    assert.equal(await page.locator("#appointmentResults tbody tr").count(), 4);
    await page.locator("#appointmentSort").selectOption("patient");
    assert.match(
      await page.locator("#appointmentResults tbody tr").first().innerText(),
      /Aman Singh/,
    );
    ok("Independent department/payment filters and sorting work together");
    await page
      .getByRole("button", { name: "Reset filters", exact: true })
      .click();
    await page.locator('[data-tab="all"]').click();
    assert.match(await page.locator(".table-footer").innerText(), /12/);
    ok("All-date appointment history is reachable");
    await page.locator("#notificationButton").click();
    await page.locator('[data-extra="read-all"]').click();
    await page
      .getByRole("button", { name: "Mark all read" })
      .waitFor({ state: "visible" });
    assert.equal(
      await page.getByRole("button", { name: "Mark all read" }).isDisabled(),
      true,
    );
    await page.reload();
    await page.locator("#notificationButton").click();
    assert.equal(
      await page.getByRole("button", { name: "Mark all read" }).isDisabled(),
      true,
    );
    ok("Notifications support persistent read state");
    await signOut();
    await login("u2");
    await page.locator('[data-nav="overview"]').click();
    await page.locator('[data-range-preset="overview"]').selectOption("all");
    await page
      .locator('[data-range-form="overview"] button[type=submit]')
      .click();
    assert.equal(
      await page.locator(".metric").first().locator("strong").innerText(),
      "12",
    );
    await page
      .locator('[data-range-form="overview"] [name=from]')
      .fill("2026-11-05");
    await page
      .locator('[data-range-form="overview"] [name=to]')
      .fill("2026-11-03");
    await page
      .locator('[data-range-form="overview"] button[type=submit]')
      .click();
    assert.match(await page.locator(".range-error").innerText(), /end date/);
    await page.locator('[data-range-preset="overview"]').selectOption("week");
    await page
      .locator('[data-range-form="overview"] button[type=submit]')
      .click();
    assert.equal(
      await page.locator(".metric").first().locator("strong").innerText(),
      "12",
    );
    ok("Report presets, custom date validation and counts are correct");
    await page.screenshot({
      path: path.join(output, "review-overview.png"),
      fullPage: true,
    });
    await page.locator('[data-nav="payments"]').click();
    await page.locator("#ledgerKind").selectOption("failed");
    assert.match(await page.locator("#ledgerResults").innerText(), /TXN-1044/);
    assert.equal(
      await page.locator("#ledgerResults .settlement-row").count(),
      1,
    );
    await page.locator('[data-extra="transaction"]').click();
    assert.match(
      await page.locator("#actionDialog").innerText(),
      /no money collected/,
    );
    await page.locator('[data-close="action"]').first().click();
    await page.locator('[data-payment-tab="settlements"]').click();
    await page
      .locator(
        '[data-payment-batch="HOSP-001-ONLINE-20261103"]:not([data-payment-section])',
      )
      .click();
    assert.match(await page.locator("#main").innerText(), /₹1,920/);
    assert.match(await page.locator("#main").innerText(), /DEMO-TRANSFER-1103/);
    await page.locator('[data-payment-section="appointments"]').click();
    assert.match(
      await page.locator(".settlement-table").innerText(),
      /TXN-1043/,
    );
    await page.locator("[data-page-back]").click();
    ok("Filtered transactions and linked settlement breakdowns work");
    await page.locator('[data-nav="settings"]').click();
    await page
      .locator("#profileForm [name=name]")
      .fill("Unsaved hospital name");
    await page.locator('[data-nav="appointments"]').click();
    await page.locator("#discardDialog").waitFor({ state: "visible" });
    await page.locator('[data-extra="keep-editing"]').click();
    assert.equal(
      await page.locator("#profileForm [name=name]").inputValue(),
      "Unsaved hospital name",
    );
    await page.locator('[data-nav="appointments"]').click();
    await page.locator('[data-extra="discard"]').click();
    await page.locator("#appointmentSearch").waitFor();
    assert.match(await page.locator("#hospitalName").innerText(), /Cityline/);
    ok("Unsaved form changes can be retained or explicitly discarded");
    await page.locator('[data-nav="schedules"]').click();
    await page.locator("#scheduleDateFilter").fill("2026-11-04");
    assert.equal(await page.locator(".session-card").count(), 2);
    await page.locator('[data-extra="session-details"]').first().click();
    assert.match(await page.locator("#actionDialog").innerText(), /Rohan Sen/);
    await page.locator('[data-close="action"]').first().click();
    await page.locator('[data-extra="all-schedules"]').click();
    await page.locator('[data-toggle-session="s1"]').click();
    await page
      .locator("[name=reason]")
      .fill("Doctor unavailable for remaining new bookings");
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    ok("Schedule date filters, booked-visit details and reasoned pauses work");
    await page.locator('[data-nav="settings"]').click();
    await page.locator('[data-settings-tab="doctors"]').click();
    await page.locator('[data-extra="affiliation"]').first().click();
    await page.locator("[name=reason]").fill("Pause affiliation for review");
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.getByText("Affiliation paused", { exact: true }).waitFor();
    ok("Doctor affiliation can pause without deleting identity or visits");
    await page.locator('[data-settings-tab="team"]').click();
    await page.locator('[data-extra="staff"][data-id="u1"]').click();
    await page.locator("[name=active]").selectOption("yes");
    await page.locator("#actionForm [name=schedule]").check();
    await page.locator("#actionForm input[type=checkbox][required]").check();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    assert.match(await page.locator("#main").innerText(), /Riya Sharma/);
    ok("Administrator can update staff access without deleting history");
    await page.locator('[data-nav="help"]').click();
    await page.locator("#supportForm [name=phone]").fill("9876543210");
    await page
      .locator("#supportForm [name=description]")
      .fill("Please clarify the demo settlement");
    await page.locator("#supportForm button").click();
    await page.locator('[data-extra="support-details"]').click();
    await page
      .locator("[name=message]")
      .fill("Additional fictional reference SET-1103");
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.locator('[data-extra="support-details"]').click();
    assert.match(
      await page.locator("#actionDialog").innerText(),
      /Additional fictional/,
    );
    await page.locator('[data-extra="simulate-support"]').click();
    await page.getByText("Simulated support agent", { exact: true }).waitFor();
    await page.locator('[data-close="action"]').first().click();
    ok("Support request details and local follow-up history work");
    await page.locator('[data-nav="activity"]').click();
    await page.locator("#activityCategory").selectOption("schedule");
    assert.match(
      await page.locator("#activityResults").innerText(),
      /Pause affiliation for review/,
    );
    await page.screenshot({
      path: path.join(output, "review-activity.png"),
      fullPage: true,
    });
    ok("Hospital activity links staff changes and reasons to records");
    await page.locator('[data-nav="appointments"]').click();
    await page.locator("#appointmentSearch").fill("APT-1042");
    await page.locator('[data-open="a1042"]').first().click();
    await page.locator('[data-detail-tab="access"]').click();
    await page.locator('[data-action="simulate-access"]').click();
    await page.locator("[name=sharingReference]").fill("WRONG");
    await page.locator("[name=simulation]").check();
    await page.locator("#actionSubmit").click();
    assert.match(
      await page.locator("#actionError").innerText(),
      /not recognised/,
    );
    await page.locator('[data-action="deny-access"]').click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    assert.match(
      await page.locator("#appointmentDialog").innerText(),
      /Permission declined/,
    );
    assert.equal(await page.locator(".print-record").count(), 0);
    await page.locator('[data-action="simulate-access"]').click();
    await page.locator("[name=sharingReference]").fill("DEMO-RAVI-2026");
    await page.locator("[name=simulation]").check();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.locator(".print-record").waitFor();
    await page.locator('[data-action="revoke-access"]').click();
    assert.equal(await page.locator(".print-record").count(), 0);
    await page
      .locator('#appointmentDialog [data-close="appointment"]')
      .first()
      .click();
    ok("Reference validation, denied access, grant and revocation work");
    await signOut();
    await page.locator("#accountHelp").click();
    await page.locator("#staffEmail").fill("sample@example.test");
    await page.locator("#loginSubmit").click();
    assert.match(
      await page.locator("#loginMessage").innerText(),
      /No email was sent/,
    );
    await page.locator("#accessBack").click();
    await login("u1");
    await page.locator('[data-extra="account"]').first().click();
    await page.locator('[data-staff-exit="lock"]').click();
    await page.reload();
    await page.locator("#staffPassword").fill("Demo123!");
    await page.locator("#loginSubmit").click();
    await page.locator("#appointmentSearch").waitFor();
    ok("Named login, recovery and lock through reload");
    await page.locator('[data-open="a1042"]').first().click();
    await page.locator('[data-detail-tab="documents"]').click();
    await page.locator('[data-action="expect-document"]').click();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.locator('[data-close="appointment"]').first().click();
    await page.locator('[data-nav="documents"]').click();
    assert.match(
      await page.locator("#documentResults").innerText(),
      /APT-1042/,
    );
    await page.locator('[data-open-tab="documents"]').click();
    await page.locator('[data-action="upload"]').click();
    await page.locator("#documentFile").setInputFiles({
      name: "sample.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jmD8AAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await page.getByRole("button", { name: "Rotate · page 1" }).click();
    await page.locator("[name=checked]").check();
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    await page.locator('[data-close="appointment"]').first().click();
    assert.match(
      await page.locator("#documentResults").innerText(),
      /No uploads due/,
    );
    await page.locator('[data-doc-filter="saved"]').click();
    assert.match(
      await page.locator("#documentResults").innerText(),
      /APT-1042/,
    );
    ok("Expected document moves from due list to saved after upload");
    await page.locator('[data-nav="appointments"]').click();
    await page.screenshot({ path: path.join(output, "reception.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#appointmentSearch").fill("");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await page.screenshot({
      path: path.join(output, "review-mobile.png"),
      fullPage: true,
    });
    await signOut();
    await login("u2");
    await page.locator("#mobileMenu").click();
    await page.locator('[data-nav="overview"]').click();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await page.setViewportSize({ width: 360, height: 740 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      360,
    );
    ok("New report controls and mobile navigation fit 360–390px");
    assert.deepEqual(errors, []);
    ok("No browser JavaScript errors");
    console.log(JSON.stringify({ passed: checks.length, checks }));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
