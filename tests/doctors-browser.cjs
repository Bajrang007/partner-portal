const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright"),
  path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
const output =
  process.env.REVIEW_OUTPUT_DIR ||
  path.join(require("node:os").tmpdir(), "project-health-doctors-review");
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.BROWSER_EXECUTABLE ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(7000);
  let checks = 0;
  const ok = (m) => {
    checks++;
    console.log("PASS " + m);
  };
  async function fill(form, values) {
    for (const [name, value] of Object.entries(values))
      await page.locator(`${form} [name=${name}]`).fill(value);
  }
  async function save(form) {
    await page
      .locator(`button[type=submit][form=${form}]:not([name=saveDraft])`)
      .click();
  }
  async function close() {
    await page.locator("[data-doctor-close]").click();
    await page.locator("#doctorWorkspace").waitFor({ state: "hidden" });
  }
  async function shot(name) {
    await page.screenshot({
      path: path.join(output, name + ".png"),
      fullPage: true,
    });
  }
  try {
    await page.goto(
      pathToFileURL(path.resolve(__dirname, "../index.html")).href,
    );
    await page.locator("#staffEmail").fill("admin@example.test");
    await page.locator("#staffPassword").fill("Demo123!");
    await page.locator("#loginSubmit").click();
    await page.locator("#staffAccess").waitFor({ state: "hidden" });
    await page.locator("[data-nav=settings]").click();
    await page.locator("[data-settings-tab=doctors]").click();
    await page.locator("[data-action=add-doctor]").click();
    await fill("#doctorProfileForm", { name: "Dr Kavya Demo" });
    await page.locator("[name=saveDraft]").click();
    await page.locator(".doctor-profile-hero").waitFor();
    assert.match(await page.locator("#doctorWorkspace").innerText(), /Draft/);
    await page.locator("[data-doctor-edit]").click();
    await fill("#doctorProfileForm", {
      specialization: "Paediatrics",
      department: "Child health",
      fee: "650",
      registrationNumber: "DEMO-987",
      registrationCouncil: "Demo registration council",
      degree: "MBBS",
      college: "Demonstration Medical College",
    });
    await page.locator("[data-qualification-add]").click();
    await page.locator("[name=degree]").nth(1).fill("MD");
    await page
      .locator("[name=college]")
      .nth(1)
      .fill("Demonstration Postgraduate College");
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 240;
      c.height = 300;
      const x = c.getContext("2d");
      x.fillStyle = "#e0f0ec";
      x.fillRect(0, 0, 240, 300);
      x.fillStyle = "#366c69";
      x.beginPath();
      x.arc(120, 110, 45, 0, Math.PI * 2);
      x.fill();
      x.fillRect(60, 170, 120, 130);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page
      .locator("#doctorPhotoFile")
      .setInputFiles({
        name: "fictional-profile.png",
        mimeType: "image/png",
        buffer: Buffer.from(png, "base64"),
      });
    await page.locator("#doctorPhotoCrop").waitFor();
    await page.locator("#doctorPhotoCrop").fill("65");
    await save("doctorProfileForm");
    await page.locator(".doctor-profile-hero").waitFor();
    assert.equal(await page.locator(".doctor-profile-hero img").count(), 1);
    assert.match(
      await page.locator("#doctorWorkspace").innerText(),
      /DEMO-987/,
    );
    assert.match(
      await page.locator("#doctorWorkspace").innerText(),
      /Postgraduate College/,
    );
    assert.doesNotMatch(
      await page.locator("#doctorWorkspace").innerText(),
      /Languages|Short introduction/,
    );
    await shot("doctor-profile");
    const doctorId = await page
      .locator("[data-doctor-edit]")
      .getAttribute("data-doctor-edit");
    await close();
    ok(
      "Draft, complete profile, multiple colleges, photo crop and required excluded fields",
    );
    await page.locator("[data-nav=schedules]").click();
    await page.locator("[data-action=add-session]").click();
    await page
      .locator("#doctorSessionForm [name=doctorId]")
      .selectOption(doctorId);
    await fill("#doctorSessionForm", {
      date: "2026-11-06",
      start: "10:00",
      end: "12:00",
      capacity: "8",
    });
    await save("doctorSessionForm");
    await page.locator("#doctorWorkspace").waitFor({ state: "hidden" });
    const card = page
      .locator(".session-card")
      .filter({ hasText: "Dr Kavya Demo" });
    assert.equal(await card.locator("img").count(), 1);
    await card.locator("[data-doctor-profile]").click();
    await page.locator(".doctor-profile-hero").waitFor();
    await close();
    await card.locator("[data-edit-session]").click();
    await fill("#doctorSessionForm", {
      date: "2026-11-07",
      start: "11:00",
      end: "13:00",
    });
    await save("doctorSessionForm");
    await page.locator("#doctorWorkspace").waitFor({ state: "hidden" });
    assert.match(await card.innerText(), /7 November/);
    ok(
      "Schedule avatar opens profile and an empty session date/time can be edited",
    );
    await page.locator("[data-edit-session=s3]").click();
    assert.equal(
      await page.locator("#doctorSessionForm [name=date]").isEnabled(),
      true,
    );
    await fill("#doctorSessionForm", {
      date: "2026-11-08",
      start: "10:00",
      end: "12:00",
      reason: "Hospital requested revised session",
    });
    await save("doctorSessionForm");
    await page.locator(".change-comparison").waitFor();
    assert.equal(await page.locator("[data-session-apply]").isDisabled(), true);
    await page.locator("[data-session-response]").click();
    await page
      .locator("#sessionResponseForm [name=state]")
      .selectOption("accepted");
    await fill("#sessionResponseForm", {
      time: "10:30",
      note: "Patient agreed by phone to new date and time",
    });
    await page.locator("#patientAgreement input").check();
    await save("sessionResponseForm");
    await page.locator("[data-session-apply]").waitFor();
    await shot("session-review");
    await page.locator("[data-session-apply]").click();
    await page.getByText(/1 of 1 patients agreed · applied/).waitFor();
    await close();
    const moved = await page.evaluate(async () =>
      (await partnerService.getData()).appointments.find(
        (a) => a.id === "a1052",
      ),
    );
    assert.equal(moved.date, "2026-11-08");
    assert.equal(moved.time, "10:30");
    assert.equal(moved.rescheduleHistory.length, 1);
    ok(
      "Booked date/time change reviews patient agreement and retains rescheduling history",
    );
    await page.locator("[data-doctor-availability=s1]").click();
    await page
      .locator("#doctorAvailabilityForm [name=kind]")
      .selectOption("absent");
    await fill("#doctorAvailabilityForm", {
      reason: "Doctor cannot attend today",
    });
    await page.locator("[name=reviewed]").check();
    await save("doctorAvailabilityForm");
    await page.locator("[data-availability-patient=a1043]").click();
    await page
      .locator("#availabilityPatientForm [name=action]")
      .selectOption("offer-doctor");
    await page
      .locator("#availabilityPatientForm [name=sessionId]")
      .selectOption("s4");
    await fill("#availabilityPatientForm", {
      time: "10:00",
      note: "Offered Dr Nikhil tomorrow at 10 AM",
    });
    await save("availabilityPatientForm");
    await page.locator("[data-availability-patient=a1043]").click();
    await page
      .locator("#availabilityPatientForm [name=action]")
      .selectOption("accept-offer");
    await page.locator("#offerAgreement input").check();
    await fill("#availabilityPatientForm", {
      note: "Patient accepted the alternative doctor and time",
    });
    await save("availabilityPatientForm");
    await page.locator(".doctor-patient-row").first().waitFor();
    await shot("availability-followup");
    await close();
    assert.match(
      await page.locator("[data-session=s1]").innerText(),
      /Doctor unavailable/,
    );
    const changed = await page.evaluate(async () =>
      (await partnerService.getData()).appointments.find(
        (a) => a.id === "a1043",
      ),
    );
    assert.equal(changed.sessionId, "s4");
    assert.equal(changed.fee, 500);
    ok(
      "Absence pauses bookings and alternative offers require recorded patient agreement",
    );
    await page.locator("[data-doctor-profile]").first().click();
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await shot("profile-mobile");
    await close();
    await page.locator("[data-doctor-availability=s4]").click();
    await page
      .locator("#doctorAvailabilityForm [name=kind]")
      .selectOption("leave");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await shot("availability-mobile");
    await page.locator("[data-doctor-close]").click();
    await page
      .getByRole("button", { name: "Discard changes", exact: true })
      .click();
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator("[data-extra=account]").click();
    await page.locator("[data-staff-exit=signout]").click();
    await page.locator("#staffEmail").fill("reception@example.test");
    await page.locator("#staffPassword").fill("Demo123!");
    await page.locator("#loginSubmit").click();
    await page.locator("#staffAccess").waitFor({ state: "hidden" });
    await page.locator("[data-nav=schedules]").click();
    await page.locator("[data-doctor-profile]").first().click();
    assert.equal(await page.locator("[data-doctor-edit]").count(), 0);
    await close();
    await page.locator("[data-doctor-pause]").first().click();
    await page
      .locator("#doctorPauseForm [name=reason]")
      .fill("Reception verified temporary delay");
    await save("doctorPauseForm");
    await page.locator("#doctorWorkspace").waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    ok(
      "Mobile layout, unsaved edits, front-desk read access and reasoned pause",
    );
    console.log(JSON.stringify({ passed: checks, output }));
  } catch (e) {
    await shot("failure");
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
