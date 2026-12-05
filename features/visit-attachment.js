/* Keep the original file for simple uploads. Assemble edited pages locally on demand. */
window.createVisitAttachment = function (input, preview) {
  const { PDFDocument, degrees } = window.PDFLib;
  let parts = [];
  let pending = Promise.resolve();
  let issue = "";
  let urls = [];

  function cleanup() {
    urls.forEach((url) => URL.revokeObjectURL(url));
    urls = [];
  }

  function draw() {
    cleanup();
    preview.hidden = false;
    preview.replaceChildren();
    if (issue) {
      const error = document.createElement("p");
      error.className = "error-text";
      error.setAttribute("role", "alert");
      error.textContent = issue;
      preview.append(error);
    }
    parts.forEach((part, index) => {
      const section = document.createElement("section");
      section.className = "attachment-page";
      const title = document.createElement("strong");
      title.textContent = [
        index + 1,
        part.file.name,
        part.pdf ? "Page " + (part.page + 1) : "Photo",
      ].join(" · ");
      section.append(title);
      const url = URL.createObjectURL(part.file);
      urls.push(url);
      const frame = document.createElement(part.pdf ? "iframe" : "img");
      frame.title = title.textContent;
      if (!part.pdf) frame.alt = title.textContent;
      frame.src = part.pdf ? url + "#page=" + (part.page + 1) : url;
      const viewer = document.createElement("div");
      viewer.className = "attachment-viewer";
      frame.style.transform = "rotate(" + part.turn + "deg)";
      viewer.append(frame);
      section.append(viewer);
      const controls = document.createElement("div");
      controls.className = "button-row";
      for (const [label, action, disabled] of [
        [
          "Earlier",
          () =>
            ([parts[index - 1], parts[index]] = [
              parts[index],
              parts[index - 1],
            ]),
          index === 0,
        ],
        [
          "Later",
          () =>
            ([parts[index + 1], parts[index]] = [
              parts[index],
              parts[index + 1],
            ]),
          index === parts.length - 1,
        ],
        ["Rotate", () => (part.turn = (part.turn + 90) % 360), false],
        ["Remove", () => parts.splice(index, 1), false],
      ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button small";
        button.textContent = label;
        button.disabled = disabled;
        button.setAttribute("aria-label", label + " · page " + (index + 1));
        button.onclick = () => {
          action();
          draw();
        };
        controls.append(button);
      }
      section.append(controls);
      preview.append(section);
    });
    input.required = !parts.length;
  }

  async function append(files) {
    issue = "";
    const next = [];
    for (const file of files) {
      if (!file.size || file.size > 10 * 1024 * 1024)
        throw Error("Choose a non-empty file up to 10 MB.");
      const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
      if (String.fromCharCode(...bytes) === "%PDF-") {
        const pdf = await PDFDocument.load(await file.arrayBuffer());
        pdf
          .getPageIndices()
          .forEach((page) => next.push({ file, pdf, page, turn: 0 }));
      } else if (
        (bytes[0] === 255 && bytes[1] === 216) ||
        (bytes[0] === 137 && bytes[1] === 80)
      ) {
        next.push({ file, pdf: null, turn: 0, jpeg: bytes[0] === 255 });
      } else throw Error("Choose a PDF, JPG or PNG.");
    }
    parts.push(...next);
  }

  input.addEventListener("change", () => {
    const files = [...input.files];
    input.value = "";
    preview.hidden = false;
    preview.textContent = "Preparing preview…";
    input.required = false;
    pending = pending
      .then(() => append(files))
      .catch((e) => {
        issue =
          e.message.includes("10 MB") || e.message.startsWith("Choose")
            ? e.message
            : "This file could not be opened. Choose an unlocked PDF or a readable photo.";
      })
      .then(draw);
  });

  async function assemble() {
    await pending;
    if (!parts.length)
      throw Error(issue || "Choose at least one document page.");
    const first = parts[0];
    if (
      parts.every(
        (part, i) =>
          part.file === first.file &&
          !part.turn &&
          (!part.pdf || part.page === i),
      ) &&
      parts.length === (first.pdf?.getPageCount() || 1)
    )
      return first.file;
    const output = await PDFDocument.create();
    for (const part of parts) {
      if (part.pdf) {
        const [page] = await output.copyPages(part.pdf, [part.page]);
        page.setRotation(degrees((page.getRotation().angle + part.turn) % 360));
        output.addPage(page);
      } else {
        const bytes = await part.file.arrayBuffer();
        const image = part.jpeg
          ? await output.embedJpg(bytes)
          : await output.embedPng(bytes);
        const page = output.addPage([image.width, image.height]);
        page.drawImage(image, {
          x: 0,
          y: 0,
          width: image.width,
          height: image.height,
        });
        page.setRotation(degrees(part.turn));
      }
    }
    return new File(
      [await output.save()],
      first.file.name.replace(/\.[^.]+$/, "") + "-pages.pdf",
      { type: "application/pdf" },
    );
  }

  return { assemble, cleanup };
};
