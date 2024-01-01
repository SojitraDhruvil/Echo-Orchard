const storageKey = "echo-orchard-v1";

const species = {
  lanternmoss: {
    name: "Lanternmoss",
    color: "#f4cb74",
    vibe: "uncertainty that wants one small light",
    keywords: ["maybe", "confused", "lost", "unclear", "unknown", "decide", "choice"],
  },
  clockfern: {
    name: "Clockfern",
    color: "#89ddff",
    vibe: "time pressure trying to become rhythm",
    keywords: ["late", "deadline", "time", "tomorrow", "schedule", "soon", "start"],
  },
  thornmint: {
    name: "Thornmint",
    color: "#ff9bc4",
    vibe: "friction with a boundary inside it",
    keywords: ["angry", "fight", "annoyed", "people", "friend", "family", "client", "boss"],
  },
  glimmerroot: {
    name: "Glimmerroot",
    color: "#8df0b5",
    vibe: "an idea asking for a first root",
    keywords: ["idea", "build", "create", "want", "dream", "learn", "try"],
  },
  fogberry: {
    name: "Fogberry",
    color: "#b8a2ff",
    vibe: "overwhelm asking to be made smaller",
    keywords: ["too much", "overwhelmed", "stress", "anxious", "everything", "avoid", "tired"],
  },
};

const prompts = [
  "A project you keep circling but never landing on.",
  "Something tiny you are avoiding because it represents something huge.",
  "A question your future self would answer with annoying calm.",
  "A task that would be easier if it were 70% less dramatic.",
  "A wish that has not been given a practical doorway yet.",
  "A memory that still has a little hook in your sweater.",
];

const whispers = [
  "The orchard votes for smaller. Almost always smaller.",
  "Make the next move so tiny it feels like cheating.",
  "A foggy thought does not need a perfect plan. It needs a handle.",
  "If it keeps returning, it may be asking for a ritual, not a solution.",
  "You are allowed to begin in draft mode. Most living things do.",
  "Compost is not failure. It is nutrition with better timing.",
];

const form = document.querySelector("#seedForm");
const thoughtInput = document.querySelector("#thoughtInput");
const pressureInput = document.querySelector("#pressureInput");
const clarityInput = document.querySelector("#clarityInput");
const kindInput = document.querySelector("#kindInput");
const pressureValue = document.querySelector("#pressureValue");
const clarityValue = document.querySelector("#clarityValue");
const entryList = document.querySelector("#entryList");
const seedCount = document.querySelector("#seedCount");
const avgPressure = document.querySelector("#avgPressure");
const compostCount = document.querySelector("#compostCount");
const emptyState = document.querySelector("#emptyState");
const promptButton = document.querySelector("#promptButton");
const whisperButton = document.querySelector("#whisperButton");
const exportButton = document.querySelector("#exportButton");
const importFile = document.querySelector("#importFile");
const toast = document.querySelector("#toast");
const canvas = document.querySelector("#orchardCanvas");
const ctx = canvas.getContext("2d");

let state = loadState();
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.entries)) return saved;
  } catch {
    // A corrupted local save should not stop the app from opening.
  }
  return { entries: [], compost: 0 };
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3200);
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function hashText(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return Math.abs(hash >>> 0);
}

function chooseSpecies(text, kind, pressure, clarity) {
  const lower = text.toLowerCase();
  const scores = Object.fromEntries(Object.keys(species).map((key) => [key, 0]));

  for (const [key, item] of Object.entries(species)) {
    for (const keyword of item.keywords) {
      if (lower.includes(keyword)) scores[key] += 3;
    }
  }

  if (kind === "idea") scores.glimmerroot += 4;
  if (kind === "task") scores.clockfern += 3;
  if (kind === "question") scores.lanternmoss += 3;
  if (kind === "memory") scores.thornmint += 2;
  if (pressure >= 8) scores.fogberry += 3;
  if (clarity <= 3) scores.lanternmoss += 2;
  if (text.length > 210) scores.fogberry += 2;

  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

function makeAction(text, type, pressure, clarity) {
  const words = text
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter((word) => word.length > 3);
  const anchor = words.slice(0, 5).join(" ") || "the thing";

  const actionBank = {
    lanternmoss: [
      `Write three possible meanings of “${anchor}” and circle the least scary one.`,
      `Open a blank note and name the unknowns. Stop after seven bullets.`,
      `Ask: “What would make this 10% clearer by tonight?” Then do only that.`,
    ],
    clockfern: [
      `Set a 9-minute timer and create the roughest first version of “${anchor}.”`,
      `Block one calendar-sized crumb: 12 minutes, one location, one deliverable.`,
      `Make a “before I sleep” checkpoint with exactly one visible result.`,
    ],
    thornmint: [
      `Write the boundary in one sentence without explaining it yet.`,
      `Draft the message you will not send. Then extract the one clean request.`,
      `Name what you can control here, and make that part 5% kinder.`,
    ],
    glimmerroot: [
      `Make a toy version of “${anchor}” using whatever is already nearby.`,
      `Give the idea a title, a first user, and a deliberately ugly first step.`,
      `Create a 20-minute prototype ritual: sketch, test, stop.`,
    ],
    fogberry: [
      `Choose one corner of “${anchor}” and make it physically visible: note, folder, list, timer.`,
      `Delete, defer, or shrink one piece before doing any work.`,
      `Do the version that would still count if your energy stayed low.`,
    ],
  };

  const pressurePrefix = pressure >= 8 ? "Emergency smallness: " : "";
  const claritySuffix = clarity <= 3 ? " No plan beyond that is required yet." : "";
  return `${pressurePrefix}${randomFrom(actionBank[type])}${claritySuffix}`;
}

function makeReframe(type, pressure, clarity) {
  const item = species[type];
  const openings = [
    `This is ${item.vibe}.`,
    `The orchard reads this as ${item.vibe}.`,
    `Under the noise, this looks like ${item.vibe}.`,
  ];
  const pressureLine =
    pressure > 7
      ? "It is loud because it wants relief, not because it deserves the whole room."
      : "It does not need to become a life chapter today.";
  const clarityLine =
    clarity < 5
      ? "Trade certainty for a handle you can actually hold."
      : "The shape is visible enough for a small experiment.";
  return `${randomFrom(openings)} ${pressureLine} ${clarityLine}`;
}

function createEntry() {
  const thought = thoughtInput.value.trim();
  if (!thought) return;

  const pressure = Number(pressureInput.value);
  const clarity = Number(clarityInput.value);
  const kind = kindInput.value;
  const type = chooseSpecies(thought, kind, pressure, clarity);

  const entry = {
    id: crypto.randomUUID(),
    thought,
    kind,
    type,
    pressure,
    clarity,
    reframe: makeReframe(type, pressure, clarity),
    action: makeAction(thought, type, pressure, clarity),
    createdAt: new Date().toISOString(),
  };

  state.entries.unshift(entry);
  saveState();
  render();
  form.reset();
  pressureInput.value = 5;
  clarityInput.value = 4;
  updateSliderLabels();
  thoughtInput.focus();
  showToast(`${species[type].name} planted. It brought one tiny next action.`);
}

function updateEntryAction(id) {
  state.entries = state.entries.map((entry) =>
    entry.id === id
      ? {
          ...entry,
          action: makeAction(entry.thought, entry.type, entry.pressure, entry.clarity),
          reframe: makeReframe(entry.type, entry.pressure, entry.clarity),
        }
      : entry,
  );
  saveState();
  render();
  showToast("The specimen shifted. New tiny action generated.");
}

function compostEntry(id) {
  const target = state.entries.find((entry) => entry.id === id);
  state.entries = state.entries.filter((entry) => entry.id !== id);
  state.compost += 1;
  saveState();
  render();
  showToast(`${target ? species[target.type].name : "Specimen"} composted into future courage.`);
}

function formatDate(isoDate) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(isoDate));
}

function renderStats() {
  seedCount.textContent = state.entries.length;
  compostCount.textContent = state.compost;
  const average = state.entries.length
    ? state.entries.reduce((sum, entry) => sum + entry.pressure, 0) / state.entries.length
    : 0;
  avgPressure.textContent = average.toFixed(1);
  emptyState.style.display = state.entries.length ? "none" : "grid";
}

function renderEntries() {
  entryList.innerHTML = state.entries
    .map((entry) => {
      const item = species[entry.type];
      return `
        <article class="entry-card" style="--species-color: ${item.color}">
          <div class="card-top">
            <div>
              <div class="species">${item.name}</div>
              <div class="date">${entry.kind} · ${formatDate(entry.createdAt)}</div>
            </div>
            <div class="date">P${entry.pressure} / C${entry.clarity}</div>
          </div>
          <p class="thought">${escapeHtml(entry.thought)}</p>
          <div class="reframe">${escapeHtml(entry.reframe)}</div>
          <div class="action"><strong>Next tiny action</strong>${escapeHtml(entry.action)}</div>
          <div class="card-actions">
            <button class="tiny-button" data-action="nudge" data-id="${entry.id}" type="button">Nudge</button>
            <button class="tiny-button danger" data-action="compost" data-id="${entry.id}" type="button">Compost</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
    return map[character];
  });
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawOrchard(time = 0) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);

  drawGround(width, height, time);
  state.entries.forEach((entry, index) => drawSpecimen(entry, index, width, height, time));
  requestAnimationFrame(drawOrchard);
}

function drawGround(width, height, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "rgba(255,255,255,0.03)");
  gradient.addColorStop(1, "rgba(141,240,181,0.08)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  for (let index = 0; index < 38; index += 1) {
    const x = ((index * 97 + 43) % Math.max(width, 1)) + Math.sin(time / 1800 + index) * 8;
    const y = height - 30 - ((index * 29) % Math.max(height * 0.58, 1));
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (index % 4) * 0.018})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (index % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpecimen(entry, index, width, height, time) {
  const item = species[entry.type];
  const seed = hashText(entry.id + entry.thought);
  const x = 56 + (seed % Math.max(width - 112, 80));
  const band = Math.floor(seed / 13) % 100;
  const y = height - 56 - (band / 100) * (height - 170);
  const size = 18 + entry.pressure * 2.6 + entry.clarity;
  const sway = Math.sin(time / (740 + (seed % 500)) + index) * (3 + entry.pressure * 0.3);

  ctx.save();
  ctx.translate(x + sway, y);

  ctx.strokeStyle = "rgba(248,244,233,0.38)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * 1.2);
  ctx.bezierCurveTo(-8, size * 0.7, 12, size * 0.2, 0, -size * 0.48);
  ctx.stroke();

  const petals = 5 + (seed % 4);
  for (let petal = 0; petal < petals; petal += 1) {
    const angle = (Math.PI * 2 * petal) / petals + time / 5000;
    const px = Math.cos(angle) * size * 0.48;
    const py = Math.sin(angle) * size * 0.32;
    ctx.fillStyle = withAlpha(item.color, 0.68);
    ctx.beginPath();
    ctx.ellipse(px, py - size * 0.5, size * 0.22, size * 0.42, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = withAlpha(item.color, 0.96);
  ctx.shadowColor = item.color;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(0, -size * 0.5, size * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "rgba(8,13,23,0.78)";
  ctx.beginPath();
  ctx.arc(-size * 0.1, -size * 0.56, size * 0.045, 0, Math.PI * 2);
  ctx.arc(size * 0.12, -size * 0.56, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function withAlpha(hex, alpha) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function render() {
  renderStats();
  renderEntries();
}

function updateSliderLabels() {
  pressureValue.textContent = pressureInput.value;
  clarityValue.textContent = clarityInput.value;
}

function exportGarden() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `echo-orchard-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast("Garden export prepared.");
}

function importGarden(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported.entries)) throw new Error("Missing entries array");
      state = {
        entries: imported.entries.filter((entry) => entry.id && entry.thought && species[entry.type]),
        compost: Number(imported.compost || 0),
      };
      saveState();
      render();
      showToast("Garden imported.");
    } catch {
      showToast("That file does not look like an Echo Orchard export.");
    }
  });
  reader.readAsText(file);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  createEntry();
});

[pressureInput, clarityInput].forEach((input) => input.addEventListener("input", updateSliderLabels));

promptButton.addEventListener("click", () => {
  thoughtInput.value = randomFrom(prompts);
  thoughtInput.focus();
});

whisperButton.addEventListener("click", () => showToast(randomFrom(whispers)));

entryList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  if (button.dataset.action === "nudge") updateEntryAction(button.dataset.id);
  if (button.dataset.action === "compost") compostEntry(button.dataset.id);
});

exportButton.addEventListener("click", exportGarden);

importFile.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) importGarden(file);
  importFile.value = "";
});

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
updateSliderLabels();
render();
requestAnimationFrame(drawOrchard);
