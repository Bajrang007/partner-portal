const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs"),
  { pathToFileURL } = require("node:url");
const output =
  process.env.REVIEW_OUTPUT_DIR ||
  path.join(require("node:os").tmpdir(), "project-health-account-review");
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const checks = [];
  const ok = (label) => {
    checks.push(label);
    console.log("PASS " + label);
  };
  async function signIn(id, password) {
    await page.locator("#staffEmail").fill(id);
    await page.locator("#staffPassword").fill(password);
    await page.locator("#loginSubmit").click();
  }
  async function signOut() {
    if (await page.locator("#mobileMenu").isVisible())
      await page.locator("#mobileMenu").click();
    await page.locator("[data-extra=account]").click();
    await page.locator("[data-staff-exit=signout]").click();
  }
  async function entered() {
    await page.locator("#staffAccess").waitFor({ state: "hidden" });
  }
  async function fillForm(id, values) {
    for (const [name, value] of Object.entries(values))
      await page.locator(`${id} [name="${name}"]`).fill(value);
  }
  try {
    await page.goto(
      pathToFileURL(path.resolve(__dirname, "../index.html")).href,
    );
    await page.locator("#signInForm").waitFor();
    assert.doesNotMatch(
      await page.locator("#staffAccess").innerText(),
      /Cityline|Indiranagar/,
    );
    assert.equal(
      await page.locator("#sampleAccounts").evaluate((el) => el.open),
      false,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(output, "login.png"),
      fullPage: true,
    });
    await signIn("admin@example.test", "bad password");
    assert.match(
      await page.locator("#loginMessage").innerText(),
      /Check your login/,
    );
    await page.locator("#becomePartner").click();
    await fillForm("#partnerForm", {
      hospital: "Riverbank Hospital",
      city: "Mysuru",
      phone: "9000000000",
      address: "20 Riverbank Road",
    });
    await page.locator("#partnerSubmit").click();
    await fillForm("#partnerForm", {
      name: "Meera Rao",
      email: "meera@riverbank.test",
      loginId: "riverbank.admin",
      password: "DemoPassword123!",
      confirmPassword: "Mismatch123!",
    });
    await page.locator("#partnerSubmit").click();
    await page
      .getByText("The passwords do not match.", { exact: true })
      .waitFor();
    await page.locator("#accessBack").click();
    assert.equal(
      await page.locator("#partnerForm [name=hospital]").inputValue(),
      "Riverbank Hospital",
    );
    await page.locator("#partnerSubmit").click();
    assert.equal(
      await page.locator("#partnerForm [name=loginId]").inputValue(),
      "riverbank.admin",
    );
    await page
      .locator("#partnerForm [name=confirmPassword]")
      .fill("DemoPassword123!");
    await page.locator("#partnerSubmit").click();
    await page.locator("#pendingPartner").waitFor({ state: "visible" });
    await page.reload();
    await signIn("riverbank.admin", "DemoPassword123!");
    await page.locator("#pendingPartner").waitFor({ state: "visible" });
    assert.equal(await page.locator(".shell").isVisible(), false);
    await page.locator("#previewApproval").click();
    await entered();
    assert.equal(
      await page.locator("#hospitalName").innerText(),
      "Riverbank Hospital",
    );
    assert.doesNotMatch(
      await page.locator("#main").innerText(),
      /Ravi Kumar|Ananya Sharma|Cityline/,
    );
    assert.equal(
      await page.evaluate(() => partnerService.accounts().length),
      1,
    );
    ok(
      "Neutral sign-in, hospital-created credentials, validation and pending partnership flow",
    );
    await page.reload();
    await entered();
    assert.equal(
      await page.locator("#hospitalName").innerText(),
      "Riverbank Hospital",
    );
    await page.locator("[data-nav=schedules]").click();
    await page.locator("[data-action=add-session]").click();
    await page.locator("[data-action=add-doctor]").waitFor();
    await page.locator("[data-settings-tab=team]").click();
    await page.locator("[data-action=add-team]").click();
    await fillForm("#actionForm", {
      name: "Neha Patil",
      email: "neha@riverbank.test",
      loginId: "riverbank.neha",
      password: "InitialPassword123!",
      confirmPassword: "InitialPassword123!",
    });
    await page.locator("#actionSubmit").click();
    await page.locator("#actionDialog").waitFor({ state: "hidden" });
    assert.match(
      await page.locator(".settings-content").innerText(),
      /riverbank.neha/,
    );
    await signOut();
    await signIn("riverbank.neha", "InitialPassword123!");
    await page.locator("#passwordChangeForm").waitFor({ state: "visible" });
    assert.equal(await page.locator(".shell").isVisible(), false);
    await fillForm("#passwordChangeForm", {
      password: "InitialPassword123!",
      confirmPassword: "InitialPassword123!",
    });
    await page.locator("#passwordChangeForm button").click();
    await page
      .getByText("Choose a different password from the initial one.", {
        exact: true,
      })
      .waitFor();
    await fillForm("#passwordChangeForm", {
      password: "PersonalPassword123!",
      confirmPassword: "PersonalPassword123!",
    });
    await page.locator("#passwordChangeForm button").click();
    await entered();
    assert.equal(await page.locator("#staffName").innerText(), "Neha Patil");
    assert.equal(await page.locator("[data-nav=overview]").isVisible(), false);
    assert.equal(await page.locator("[data-nav=payments]").isVisible(), false);
    assert.match(await page.locator("#main").innerText(), /No appointments/);
    await page.locator("[data-extra=account]").click();
    await page.locator("[data-staff-exit=lock]").click();
    await page.reload();
    assert.equal(
      await page.locator("#staffEmail").inputValue(),
      "riverbank.neha",
    );
    await page.locator("#staffPassword").fill("PersonalPassword123!");
    await page.locator("#loginSubmit").click();
    await entered();
    ok(
      "Hospital administrator creates staff accounts; first-use password, lock and hospital scope work",
    );
    await signOut();
    await signIn("reception@example.test", "Demo123!");
    await entered();
    const headers = await page
      .locator(".appointment-table th")
      .allTextContents();
    assert.deepEqual(headers.slice(-2), ["NEXT STEP", "DOCUMENTS"]);
    await page.locator("#appointmentSearch").fill("Ravi");
    await page.locator(".document-shortcut").click();
    await page.locator("#appointmentDialog").waitFor({ state: "visible" });
    assert.equal(
      await page
        .locator("[data-detail-tab=documents]")
        .getAttribute("aria-pressed"),
      "true",
    );
    assert.match(
      await page.locator(".appointment-identity").innerText(),
      /Ravi Kumar/,
    );
    await page.locator("#appointmentDialog .back-button").click();
    assert.equal(await page.locator("#appointmentSearch").inputValue(), "Ravi");
    await page.locator("[data-nav=schedules]").click();
    await page.locator("[data-page-back]").click();
    assert.equal(await page.locator("#appointmentSearch").inputValue(), "Ravi");
    await page.locator("#appointmentSearch").fill("");
    await page.locator('[data-page="1"]').click();
    await page.locator("[data-nav=documents]").click();
    await page.locator("[data-page-back]").click();
    assert.match(await page.locator(".pager").innerText(), /Page 2/);
    await page.locator('[data-page="-1"]').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(output, "appointments.png"),
      fullPage: true,
    });
    ok(
      "Documents opens the matching visit; arrow-only Back preserves search and pagination",
    );
    for (const width of [1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        "appointments fit " + width,
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: path.join(output, `appointments-${width}.png`),
        fullPage: true,
      });
    }
    ok("Appointments and document controls fit desktop, tablet and mobile");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await signOut();
    await signIn("admin@example.test", "Demo123!");
    await entered();
    await page.locator("[data-nav=settings]").click();
    await page.locator("[data-settings-tab=team]").click();
    await page.locator("[data-page-back]").click();
    await page.locator("#profileForm").waitFor();
    await page.locator("#profileForm [name=name]").fill("Unsaved name");
    await page.locator("[data-page-back]").click();
    await page
      .getByRole("button", { name: "Keep editing", exact: true })
      .click();
    assert.equal(
      await page.locator("#profileForm [name=name]").inputValue(),
      "Unsaved name",
    );
    await page.locator("[data-page-back]").click();
    await page
      .getByRole("button", { name: "Discard changes", exact: true })
      .click();
    await page.locator("#main h1").filter({ hasText: "Overview" }).waitFor();
    ok("Settings back navigation protects unsaved changes");
    await signOut();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.locator("#becomePartner").click();
    await fillForm("#partnerForm", {
      hospital: "Preview",
      city: "Mysuru",
      phone: "9000000000",
      address: "Test Road",
    });
    await page.locator("#partnerSubmit").click();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      360,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(output, "registration-mobile.png"),
      fullPage: true,
    });
    assert.deepEqual(errors, []);
    ok("Registration fits mobile with no browser errors");
    console.log(JSON.stringify({ passed: checks.length, output }));
  } catch (e) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(output, "failure.png"),
      fullPage: true,
    });
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
