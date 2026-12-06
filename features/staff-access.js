/* Local account preview. Production authentication and approvals belong to the shared backend. */
window.createStaffAccess = function ({ api, enter, end }) {
  const page = document.querySelector("#staffAccess");
  const shell = document.querySelector(".shell");
  const $ = (selector) => page.querySelector(selector);
  const sessionKey = "project-health-staff-session";
  let lockedId = null,
    mode = "login",
    step = 0,
    busy = false,
    idleTimer;
  const idleNotice = document.createElement("dialog");
  idleNotice.className = "action-dialog";
  idleNotice.setAttribute("aria-labelledby", "lockWarning");
  idleNotice.innerHTML =
    '<div class="dialog-content"><h2 id="lockWarning">Still using this computer?</h2><p>Your workspace will lock in one minute. Save any open changes.</p></div><div class="dialog-actions"><button class="button primary">Keep working</button></div>';
  document.body.append(idleNotice);
  function resetIdle() {
    if (!page.hidden || idleNotice.open) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      idleNotice.showModal();
      idleTimer = setTimeout(() => leave(true), 60000);
    }, 14 * 60000);
  }
  idleNotice.querySelector("button").onclick = () => {
    idleNotice.close();
    resetIdle();
  };
  idleNotice.addEventListener("cancel", (e) => {
    e.preventDefault();
    idleNotice.querySelector("button").click();
  });
  for (const type of ["pointerdown", "keydown", "input"])
    document.addEventListener(type, resetIdle, true);
  function store(value) {
    try {
      if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value));
      else sessionStorage.removeItem(sessionKey);
    } catch {}
  }
  function remember(member, locked = false) {
    store({ key: api.workspaceKey(), id: member.id, locked });
  }
  function show(next = "login") {
    mode = next;
    shell.hidden = true;
    page.hidden = false;
    $("#signInTitle").textContent = {
      login: lockedId ? "Unlock workspace" : "Staff sign in",
      forgot: "Recover access",
      register: "Become a partner",
      pending: "Partnership approval",
      password: "Set your own password",
    }[next];
    $("#accessIntro").textContent = {
      login: "Use the login ID created by your hospital.",
      forgot: "Enter your login ID or work email.",
      register:
        "Start with your hospital, then create your administrator account.",
      pending: "Your application is waiting for review.",
      password: "One last step to get started.",
    }[next];
    $("#signInForm").hidden = !["login", "forgot"].includes(next);
    $("#partnerForm").hidden = next !== "register";
    $("#pendingPartner").hidden = next !== "pending";
    $("#passwordChangeForm").hidden = next !== "password";
    $("#loginFields").hidden = next !== "login";
    $("#staffPassword").required = next === "login";
    $("#accountHelp").hidden = next !== "login" || !!lockedId;
    $("#useDifferentAccount").hidden = !lockedId || next !== "login";
    $("#joinPartner").hidden = next !== "login" || !!lockedId;
    $("#sampleAccounts").hidden = next !== "login" || !!lockedId;
    $("#accessBack").hidden = next === "login";
    const backLabel =
      next === "register" && step === 1
        ? "Back to hospital details"
        : "Back to sign in";
    $("#accessBack").setAttribute("aria-label", backLabel);
    $("#accessBack").title = backLabel;
    $("#loginSubmit").textContent =
      next === "forgot"
        ? "Preview recovery request"
        : lockedId
          ? "Unlock workspace"
          : "Sign in";
    $("#staffEmail").readOnly = !!lockedId;
    $("#staffPassword").value = "";
    $("#staffPassword").type = "password";
    $("#showPassword").textContent = "Show";
    $("#showPassword").setAttribute("aria-label", "Show password");
    for (const id of [
      "loginMessage",
      "partnerError",
      "approvalError",
      "passwordChangeError",
    ])
      $("#" + id).textContent = "";
    document.title = $("#signInTitle").textContent + " · Project Health";
    if (next === "login") {
      const list = $("#sampleList");
      list.replaceChildren();
      for (const member of api.demoAccounts()) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "sample-button";
        button.dataset.sample = member.id;
        const name = document.createElement("span"),
          role = document.createElement("small");
        name.textContent = member.name;
        role.textContent = member.role;
        button.append(name, role);
        list.append(button);
      }
    }
  }
  function registrationStep(next) {
    step = next;
    for (const [index, id] of [
      "hospitalFields",
      "administratorFields",
    ].entries()) {
      $("#" + id).hidden = index !== step;
      $("#" + id).disabled = index !== step;
    }
    page.querySelectorAll("[data-step-label]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.stepLabel) === step);
      if (Number(el.dataset.stepLabel) === step)
        el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    show("register");
    $("#partnerSubmit").textContent =
      step === 0 ? "Continue →" : "Create administrator account";
    $(
      step === 0 ? "#hospitalFields input" : "#administratorFields input",
    ).focus();
  }
  async function start(member) {
    if (!member || !member.status.startsWith("Active")) return false;
    lockedId = null;
    if (member.mustChangePassword) {
      store(null);
      $("#passwordChangeForm").reset();
      show("password");
      return true;
    }
    await enter(member);
    remember(member);
    page.hidden = true;
    shell.hidden = false;
    resetIdle();
    document.querySelector("#main").focus({ preventScroll: true });
    return true;
  }
  async function restore() {
    try {
      const raw = sessionStorage.getItem(sessionKey);
      if (raw) {
        const saved = raw.startsWith("{")
          ? JSON.parse(raw)
          : {
              id: raw.replace("locked/", ""),
              locked: raw.startsWith("locked/"),
            };
        const member = api.restoreWorkspace(saved.key, saved.id);
        if (saved.locked) {
          lockedId = member.id;
          $("#staffEmail").value = member.loginId || member.email;
          api.clearStaff();
        } else if (await start(member)) return;
      }
    } catch {
      store(null);
    }
    show();
  }
  function leave(lock) {
    clearTimeout(idleTimer);
    const member = api.operator();
    if (lock && member) remember(member, true);
    else store(null);
    end();
    lockedId = lock && member ? member.id : null;
    $("#staffEmail").value = lockedId ? member.loginId || member.email : "";
    $("#partnerForm").reset();
    $("#passwordChangeForm").reset();
    show();
    $(lockedId ? "#staffPassword" : "#staffEmail").focus();
  }
  async function perform(button, message, fn) {
    if (busy) return;
    busy = true;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Please wait…";
    $("#accessBack").disabled = true;
    message.textContent = "";
    try {
      await fn();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = label;
      $("#accessBack").disabled = false;
    }
  }
  const discard = document.createElement("dialog");
  discard.className = "action-dialog";
  discard.setAttribute("aria-labelledby", "discardRegistration");
  discard.innerHTML =
    '<div class="dialog-content"><h2 id="discardRegistration">Leave registration?</h2><p>Your hospital details have not been saved.</p></div><div class="dialog-actions"><button class="button" data-stay>Keep editing</button><button class="button primary" data-discard>Discard changes</button></div>';
  document.body.append(discard);
  discard.querySelector("[data-stay]").onclick = () => discard.close();
  discard.querySelector("[data-discard]").onclick = () => {
    discard.close();
    $("#partnerForm").reset();
    $("#partnerForm").removeAttribute("data-dirty");
    show();
    $("#staffEmail").focus();
  };
  page.addEventListener("click", async (e) => {
    const button = e.target.closest("button");
    if (!button || busy) return;
    if (button.dataset.sample) {
      const member = api
        .demoAccounts()
        .find((m) => m.id === button.dataset.sample);
      if (!member) return;
      $("#staffEmail").value = member.email;
      $("#staffPassword").value = "Demo123!";
      $("#loginMessage").textContent = "";
      $("#loginSubmit").focus();
    }
    if (button.id === "accountHelp") show("forgot");
    if (button.id === "becomePartner") registrationStep(0);
    if (button.id === "accessBack") {
      if (mode === "register" && step === 1) {
        registrationStep(0);
        return;
      }
      if (
        mode === "register" &&
        [...$("#partnerForm").elements].some((el) => el.name && el.value)
      ) {
        discard.showModal();
        return;
      }
      api.clearStaff();
      store(null);
      lockedId = null;
      $("#passwordChangeForm").reset();
      show();
      $("#staffEmail").focus();
    }
    if (button.id === "useDifferentAccount") {
      lockedId = null;
      store(null);
      $("#staffEmail").value = "";
      show();
    }
    if (button.id === "showPassword") {
      const field = $("#staffPassword");
      field.type = field.type === "password" ? "text" : "password";
      button.textContent = field.type === "password" ? "Show" : "Hide";
      button.setAttribute("aria-label", button.textContent + " password");
    }
    if (button.id === "previewApproval")
      await perform(button, $("#approvalError"), async () =>
        start(await api.previewApproval()),
      );
  });
  $("#signInForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (mode === "forgot") {
      $("#loginMessage").textContent =
        "Recovery request previewed only. No email was sent. Password recovery will connect to the shared backend.";
      return;
    }
    await perform($("#loginSubmit"), $("#loginMessage"), async () => {
      const result = await api.signIn(
        $("#staffEmail").value,
        $("#staffPassword").value,
      );
      if (result.pending) {
        show("pending");
        return;
      }
      if (lockedId && result.member.id !== lockedId)
        throw Error("Use the account that locked this workspace.");
      await start(result.member);
    });
  });
  $("#partnerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (step === 0) {
      const digits = $("#partnerForm [name=phone]").value.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        $("#partnerError").textContent =
          "Enter a contact number with 10–15 digits.";
        return;
      }
      registrationStep(1);
      return;
    }
    await perform($("#partnerSubmit"), $("#partnerError"), async () => {
      $("#hospitalFields").disabled = false;
      const payload = Object.fromEntries(new FormData(e.target));
      $("#hospitalFields").disabled = true;
      const result = await api.registerHospital(payload);
      $("#staffEmail").value = result.loginId;
      e.target.reset();
      e.target.removeAttribute("data-dirty");
      show("pending");
    });
  });
  $("#passwordChangeForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await perform(e.submitter, $("#passwordChangeError"), async () => {
      const member = await api.changeInitialPassword(
        fd.get("password"),
        fd.get("confirmPassword"),
      );
      e.target.reset();
      e.target.removeAttribute("data-dirty");
      await start(member);
    });
  });
  return { restore, leave };
};
