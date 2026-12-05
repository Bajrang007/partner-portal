/* The host supplies staff permissions. Here the entry flow uses fictional accounts. */
window.createStaffAccess = function ({ api, enter, end }) {
  const page = document.querySelector("#staffAccess");
  const shell = document.querySelector(".shell");
  let lockedId = null;
  let mode = "login";
  let idleTimer;
  const idleLimit = 15 * 60 * 1000;
  const warningTime = 60 * 1000;
  const idleNotice = document.createElement("dialog");
  idleNotice.className = "action-dialog";
  idleNotice.setAttribute("aria-labelledby", "lockWarning");
  idleNotice.innerHTML =
    '<div class="dialog-content"><h2 id="lockWarning">Still using this computer?</h2><p>Your workspace will lock in one minute. Save any open changes.</p></div><div class="dialog-actions"><button class="button primary">Keep working</button></div>';
  document.body.append(idleNotice);
  function resetIdle() {
    if (page.hidden === false || idleNotice.open) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      idleNotice.showModal();
      idleTimer = setTimeout(() => leave(true), warningTime);
    }, idleLimit - warningTime);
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

  const sessionKey = "project-health-staff-session";

  function store(value) {
    try {
      if (value) sessionStorage.setItem(sessionKey, value);
      else sessionStorage.removeItem(sessionKey);
    } catch {
      /* This tab still works when session storage is unavailable. */
    }
  }

  function show(next = "login") {
    mode = next;
    shell.hidden = true;
    page.hidden = false;
    page.querySelector("h1").textContent =
      next === "forgot"
        ? "Recover access"
        : lockedId
          ? "Unlock workspace"
          : "Staff sign in";
    page.querySelector("#loginFields").hidden = next !== "login";
    page.querySelector("#staffPassword").required = next === "login";
    page.querySelector("#accountHelp").hidden = next !== "login";
    page.querySelector("#returnLogin").hidden = next === "login";
    page.querySelector("#loginSubmit").textContent =
      next === "forgot"
        ? "Preview recovery request"
        : lockedId
          ? "Unlock workspace"
          : "Sign in";
    page.querySelector("#loginMessage").textContent = "";
    document.querySelector("#sampleAccounts").hidden =
      Boolean(lockedId) || next !== "login";
    document.querySelector("#useDifferentAccount").hidden = !lockedId;
    const list = page.querySelector("#sampleList");
    list.replaceChildren();
    api
      .accounts()
      .filter(
        (m) => ["u1", "u2"].includes(m.id) && m.status.startsWith("Active"),
      )
      .forEach((member) => {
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
      });
    page.querySelector("#staffEmail").readOnly = Boolean(lockedId);
    page.querySelector("#staffPassword").value = "";
    page.querySelector("#staffPassword").type = "password";
    page.querySelector("#sampleHint").textContent = lockedId
      ? "Sample password: Demo123!"
      : "Use fictional account details only.";
    page.querySelector("#showPassword").textContent = "Show";
    document.title = "Staff access · Project Health";
  }

  async function start(member) {
    if (!member || !member.status.startsWith("Active")) return false;
    lockedId = null;
    await enter(member);
    page.querySelector("#staffPassword").value = "";
    store(member.id);
    page.hidden = true;
    shell.hidden = false;
    resetIdle();
    document.querySelector("#main").focus({ preventScroll: true });
    return true;
  }

  async function restore() {
    let id;
    try {
      id = sessionStorage.getItem(sessionKey);
    } catch {}
    if (id && id.startsWith("locked/")) {
      const member = api.accounts().find((m) => m.id === id.slice(7));
      if (member) {
        lockedId = member.id;
        page.querySelector("#staffEmail").value = member.email;
      }
    } else if (await start(api.accounts().find((m) => m.id === id))) return;
    show();
  }

  function leave(lock) {
    clearTimeout(idleTimer);
    const member = api.operator();
    end();
    lockedId = lock ? member.id : null;
    store(lock ? "locked/" + member.id : "");
    page.querySelector("#staffEmail").value = lock ? member.email : "";
    show();
    page.querySelector(lock ? "#staffPassword" : "#staffEmail").focus();
  }

  page.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.dataset.sample) {
      const member = api.accounts().find((m) => m.id === button.dataset.sample);
      if (!member || !member.status.startsWith("Active")) {
        page.querySelector("#loginMessage").textContent =
          "This account is inactive. Choose another sample account.";
        return;
      }
      page.querySelector("#staffEmail").value = member.email;
      page.querySelector("#staffPassword").value = "Demo123!";
      page.querySelector("#loginMessage").textContent = "";
      page.querySelector("#loginSubmit").focus();
    }
    if (button.id === "accountHelp") show("forgot");
    if (button.id === "returnLogin") show();
    if (button.id === "useDifferentAccount") {
      lockedId = null;
      store("");
      page.querySelector("#staffEmail").value = "";
      show();
    }
    if (button.id === "showPassword") {
      const field = page.querySelector("#staffPassword");
      field.type = field.type === "password" ? "text" : "password";
      button.textContent = field.type === "password" ? "Show" : "Hide";
    }
  });
  page.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = page.querySelector("#loginMessage");
    if (mode === "forgot") {
      message.textContent =
        "Recovery request previewed. No email was sent. Use a sample account to continue.";
      return;
    }
    const email = page.querySelector("#staffEmail").value.trim().toLowerCase();
    const member = api.accounts().find((m) => m.email.toLowerCase() === email);
    if (
      !member ||
      (lockedId && member.id !== lockedId) ||
      page.querySelector("#staffPassword").value !== "Demo123!" ||
      !(await start(member))
    ) {
      message.textContent =
        "Check the demo email and password, or choose a sample account below.";
    }
  });
  return { restore, leave };
};
