const SLOTS = [
  { id: "1", caption: "your smile" },
  { id: "2", caption: "us" },
  { id: "3", caption: "a favorite person" },
  { id: "4", caption: "caught mid-laugh" },
  { id: "5", caption: "home" },
  { id: "6", caption: "still us" },
  { id: "7", caption: "my cute gf" },
  { id: "8", caption: "my favorite view" }
];

const STORAGE_KEY = "thank-you-for-you-v1";

const grid = document.getElementById("gallery-grid");
const fileInput = document.getElementById("file-input");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCap = document.getElementById("lightbox-cap");
const envelope = document.getElementById("envelope");
const after = document.getElementById("after");

let activeSlot = null;
const state = load();

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { slots: {} };
  } catch {
    return { slots: {} };
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function slotData(id) {
  return state.slots[id] || {};
}

function render() {
  grid.innerHTML = "";
  SLOTS.forEach((slot) => {
    const data = slotData(slot.id);
    const caption = data.caption || slot.caption;
    const card = document.createElement("article");
    card.className = "polaroid";
    card.innerHTML = `
      <span class="tape" aria-hidden="true"></span>
      ${data.src ? `<div class="frame-tools">
        <button type="button" data-replace>change</button>
        <button type="button" data-remove>remove</button>
      </div>` : ""}
      <button class="frame" type="button" aria-label="${data.src ? escapeAttr(caption) : "add a photo"}">
        <img alt="${escapeAttr(caption)}" ${data.src ? "" : "hidden"} />
        <span class="empty">
          <span class="plus">+</span>
          <small>add a photo</small>
        </span>
      </button>
      <input class="caption" value="${escapeAttr(caption)}" aria-label="Caption" />
    `;

    const img = card.querySelector("img");
    const frame = card.querySelector(".frame");
    if (data.src) {
      img.src = data.src;
      frame.classList.add("has-photo");
    }

    frame.addEventListener("click", () => {
      if (slotData(slot.id).src) openLightbox(slot.id);
      else pick(slot.id);
    });

    card.querySelector("[data-replace]")?.addEventListener("click", (event) => {
      event.stopPropagation();
      pick(slot.id);
    });

    card.querySelector("[data-remove]")?.addEventListener("click", () => {
      const kept = slotData(slot.id).caption;
      state.slots[slot.id] = kept ? { caption: kept } : {};
      save();
      render();
    });

    const captionInput = card.querySelector(".caption");
    captionInput.addEventListener("input", () => {
      state.slots[slot.id] = { ...slotData(slot.id), caption: captionInput.value };
      img.alt = captionInput.value;
      save();
    });

    grid.appendChild(card);
  });
}

function pick(id) {
  activeSlot = id;
  fileInput.value = "";
  fileInput.click();
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file || !activeSlot) return;
  const src = await shrinkImage(file);
  state.slots[activeSlot] = {
    ...slotData(activeSlot),
    caption: slotData(activeSlot).caption || SLOTS.find((slot) => slot.id === activeSlot).caption,
    src
  };
  save();
  render();
});

function openLightbox(id) {
  const data = slotData(id);
  lightboxImg.src = data.src;
  lightboxImg.alt = data.caption || "";
  lightboxCap.textContent = data.caption || "";
  lightbox.hidden = false;
}

function closeLightbox() {
  lightbox.hidden = true;
  lightboxImg.src = "";
}

lightbox.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]") || event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !lightbox.hidden) closeLightbox();
});

envelope.addEventListener("click", () => {
  const open = envelope.classList.toggle("open");
  envelope.setAttribute("aria-expanded", String(open));
  after.hidden = !open;
});

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const max = 1400;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = () => reject(new Error("Could not read that photo"));
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

render();
