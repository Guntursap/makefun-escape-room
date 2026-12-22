"use strict";
/* The Midnight Observatory — a one-room escape game.
   Everything runs locally from static files; no network, no assets. */

const CODE = "4177"; // hour the clock died (4) + minute (17) + the Seven Sisters (7)

const ITEMS = {
  brassKey:   { icon: "🗝️", name: "Brass key" },
  screwdriver:{ icon: "🪛", name: "Screwdriver" },
  note:       { icon: "📜", name: "Torn note" },
  ironKey:    { icon: "🔑", name: "Iron key" },
  crank:      { icon: "⚙️", name: "Crank handle" },
  starChart:  { icon: "✨", name: "Star chart" },
};

let state;
let timerId = null;

function freshState() {
  return {
    startedAt: Date.now(),
    elapsed: 0,
    inventory: [],
    selected: null,
    plantSearched: false,
    drawerOpen: false,
    ventOpen: false,
    cabinetOpen: false,
    crankTurned: false,
    escaped: false,
    hintsUsed: 0,
    keypad: "",
    keypadAttempts: 0,
  };
}

const $ = (id) => document.getElementById(id);
const has = (item) => state.inventory.includes(item);
const locksOpened = () =>
  (state.drawerOpen ? 1 : 0) + (state.cabinetOpen ? 1 : 0) + (state.escaped ? 1 : 0);

function fmt(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return m + ":" + s;
}

function log(msg, kind) {
  const p = document.createElement("p");
  if (kind) p.className = kind;
  p.textContent = msg;
  $("log").prepend(p);
}

let toastTimer = null;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

function give(item) {
  if (!has(item)) state.inventory.push(item);
  renderInventory();
  toast("Picked up: " + ITEMS[item].name);
  log("You take the " + ITEMS[item].name.toLowerCase() + ".", "good");
}

function renderInventory() {
  const box = $("inventory");
  box.innerHTML = "";
  if (!state.inventory.length) {
    const s = document.createElement("span");
    s.className = "invEmpty";
    s.textContent = "— empty pockets —";
    box.appendChild(s);
  }
  for (const item of state.inventory) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "invItem" + (state.selected === item ? " selected" : "");
    b.title = ITEMS[item].name + " — click to select, then click where to use it";
    b.innerHTML = '<span class="ico">' + ITEMS[item].icon + '</span><span class="nm">' + ITEMS[item].name + "</span>";
    b.addEventListener("click", () => {
      if (item === "note" || item === "starChart") { examineItem(item); return; }
      state.selected = state.selected === item ? null : item;
      $("selectedHint").textContent = state.selected
        ? "Using: " + ITEMS[item].name + " — now click a place in the room."
        : "Click objects in the room to examine them. Select an item, then click where to use it.";
      renderInventory();
    });
    box.appendChild(b);
  }
  $("locks").textContent = (state.escaped ? "🔓 " : "🔒 ") + locksOpened() + " / 3 locks";
}

function openPanel(icon, title, bodyHtml, actions) {
  $("panelIcon").textContent = icon;
  $("panelTitle").textContent = title;
  $("panelBody").innerHTML = bodyHtml;
  const box = $("panelActions");
  box.innerHTML = "";
  for (const a of actions || [{ label: "Close" }]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = a.label;
    if (a.primary) b.className = "primary";
    b.addEventListener("click", () => { if (a.onClick) a.onClick(); else closePanel(); });
    box.appendChild(b);
  }
  $("panelOverlay").hidden = false;
}
function closePanel() { $("panelOverlay").hidden = true; state.keypad = ""; }

function examineItem(item) {
  if (item === "note") {
    openPanel("📜", "Torn note",
      '<div class="note">“The vent behind the books breathes cold air. ' +
      'I hid the iron key where only a screwdriver can follow. — E.”</div>');
  } else if (item === "starChart") {
    openPanel("✨", "Star chart",
      '<div class="note">“The door remembers the night I left: the hour the clock died, ' +
      'the minute it died, and the sisters who watched. Four digits, in that order.”</div>' +
      "<p>Hour… minute… sisters. The room itself holds all three numbers.</p>");
  }
}

/* Try to use the selected item on a hotspot. Returns true if handled. */
function useSelectedOn(spot) {
  const item = state.selected;
  if (!item) return false;
  const pair = item + ">" + spot;
  const combos = {
    "brassKey>drawer": () => openDrawer(),
    "screwdriver>vent": () => openVent(),
    "screwdriver>shelf": () => openVent(),
    "ironKey>cabinet": () => openCabinet(),
    "crank>telescope": () => turnCrank(),
  };
  if (combos[pair]) {
    state.selected = null;
    $("selectedHint").textContent =
      "Click objects in the room to examine them. Select an item, then click where to use it.";
    renderInventory();
    combos[pair]();
    return true;
  }
  toast("The " + ITEMS[item].name.toLowerCase() + " doesn't help there.");
  log("That doesn't work here.");
  return true;
}

function openDrawer() {
  if (state.drawerOpen) return examineDrawer();
  state.drawerOpen = true;
  $("drawerLock").setAttribute("fill", "#7ee2a8");
  log("The brass key turns with a soft click. Lock one, open.", "good");
  openPanel("🗄️", "Desk drawer",
    "<p>Inside: a <b>screwdriver</b> and a <b>torn note</b>, folded twice.</p>",
    [{ label: "Take both", primary: true, onClick: () => {
        closePanel(); give("screwdriver"); give("note"); examineItem("note");
      } }]);
  renderInventory();
}
function examineDrawer() {
  openPanel("🗄️", "Desk drawer",
    state.drawerOpen
      ? "<p>Empty now, apart from dust and a paperclip shaped like a comet.</p>"
      : "<p>Locked. A small brass keyhole winks at you. Something small and brass must open it.</p>");
}

function openVent() {
  if (state.ventOpen) {
    openPanel("🕳️", "Vent", "<p>The vent gapes open, empty. Cold air sighs through it.</p>");
    return;
  }
  state.ventOpen = true;
  $("ventPanel").setAttribute("fill", "#22262e");
  log("Four screws later, the vent panel swings open.", "good");
  openPanel("🕳️", "Behind the vent",
    "<p>Taped inside the duct: a heavy <b>iron key</b>. The astronomer really didn't trust anyone.</p>",
    [{ label: "Take the iron key", primary: true, onClick: () => { closePanel(); give("ironKey"); } }]);
}

function openCabinet() {
  if (state.cabinetOpen) {
    openPanel("🚪", "Cabinet", "<p>Bare shelves and the smell of cedar. You took everything useful.</p>");
    return;
  }
  state.cabinetOpen = true;
  $("cabinetLock").setAttribute("fill", "#7ee2a8");
  log("The iron key grinds, then gives. Lock two, open.", "good");
  openPanel("🚪", "Cabinet",
    "<p>Inside: a <b>crank handle</b> and a rolled <b>star chart</b> tied with string.</p>",
    [{ label: "Take both", primary: true, onClick: () => {
        closePanel(); give("crank"); give("starChart"); examineItem("starChart");
      } }]);
  renderInventory();
}

function turnCrank() {
  if (state.crankTurned) {
    openPanel("🔭", "Telescope",
      "<p>Through the lens: the Seven Sisters, bright as ever. Seven of them. You count again, just to be sure.</p>");
    return;
  }
  state.crankTurned = true;
  log("The crank turns; the telescope swings up to the window.", "good");
  openPanel("🔭", "Telescope",
    "<p>The telescope locks onto the painting's constellation, now real in the sky: " +
    "<b>seven</b> bright sisters, exactly as painted. Some numbers hide in plain sight.</p>");
}

function openKeypad() {
  state.keypad = "";
  openPanel("🔢", "Exit door keypad",
    "<p>A four-digit code. The light above it glows red. " +
    (has("starChart")
      ? "Hour the clock died, minute it died, the sisters who watched…"
      : "You have no idea what the code could be — yet.") +
    '</p><div class="keypadDisplay" id="kpDisplay">____</div>' +
    '<div class="keypad" id="kpGrid"></div>' +
    "<p style='font-size:13px;color:#9aa6cc'>You can also type digits on your keyboard. Esc closes.</p>",
    [{ label: "Step back" }]);
  const grid = $("kpGrid");
  for (const k of ["1","2","3","4","5","6","7","8","9","C","0","⌫"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = k;
    b.addEventListener("click", () => keypadPress(k));
    grid.appendChild(b);
  }
}

function keypadPress(k) {
  if (state.escaped) return;
  if (k === "C") state.keypad = "";
  else if (k === "⌫") state.keypad = state.keypad.slice(0, -1);
  else if (/^[0-9]$/.test(k) && state.keypad.length < 4) state.keypad += k;
  const disp = $("kpDisplay");
  if (!disp) return;
  disp.textContent = (state.keypad + "____").slice(0, 4);
  if (state.keypad.length === 4) {
    if (state.keypad === CODE) {
      disp.style.color = "#7ee2a8";
      setTimeout(escapeRoom, 450);
    } else {
      state.keypadAttempts += 1;
      disp.classList.add("err");
      log("The keypad buzzes. Wrong code (attempt " + state.keypadAttempts + ").", "bad");
      setTimeout(() => {
        state.keypad = "";
        const d = $("kpDisplay");
        if (d) { d.textContent = "____"; d.classList.remove("err"); }
      }, 650);
    }
  }
}

function escapeRoom() {
  state.escaped = true;
  clearInterval(timerId);
  $("keypadLight").setAttribute("fill", "#7ee2a8");
  closePanel();
  renderInventory();
  const hints = state.hintsUsed;
  $("winText").innerHTML =
    "The keypad chirps green, the bolt slides back, and cold dawn air rushes in.<br><br>" +
    "⏱️ Escaped in <b>" + fmt(state.elapsed) + "</b> · 💡 Hints used: <b>" + hints +
    "</b> · 🔢 Wrong codes: <b>" + state.keypadAttempts + "</b><br>" +
    (hints === 0 ? "Flawless — the astronomer would be furious." :
     hints <= 2 ? "Sharp eyes. The sisters approve." : "Out is out. Dawn forgives everything.");
  $("winOverlay").hidden = false;
  log("You escaped in " + fmt(state.elapsed) + "!", "good");
}

const SPOTS = {
  painting() {
    openPanel("🖼️", "The Seven Sisters",
      "<p>Seven bright stars, joined by a careful hand. The plaque reads <i>“The Seven Sisters”</i>. " +
      "Someone loved this constellation enough to count it.</p>");
  },
  clock() {
    openPanel("🕰️", "Wall clock",
      "<p>Stopped dead. The hands point to <b>4:17</b> and have clearly pointed there for a long time. " +
      "Whatever happened in this room, it happened at 4:17.</p>");
  },
  plant() {
    if (!state.plantSearched) {
      state.plantSearched = true;
      openPanel("🪴", "Potted fern",
        "<p>You dig in the soil like a raccoon. Your fingers close on something small, cold and <b>brass</b>.</p>",
        [{ label: "Take the brass key", primary: true, onClick: () => { closePanel(); give("brassKey"); } }]);
    } else {
      openPanel("🪴", "Potted fern", "<p>Just soil and roots now. The fern judges you silently.</p>");
    }
  },
  desk() {
    openPanel("🪔", "Desk",
      "<p>Star charts, a green lamp, a globe. The papers are all dated the same night — and all stop mid-sentence. " +
      "The drawer's brass keyhole is the interesting part.</p>");
  },
  drawer() {
    if (state.drawerOpen) return examineDrawer();
    if (has("brassKey")) return openDrawer();
    examineDrawer();
  },
  shelf() {
    openPanel("📚", "Bookshelf",
      "<p>Astronomy, optics, one suspicious cookbook. Low on the right, a <b>vent panel</b> is screwed shut — " +
      "four flat-head screws, and cold air leaking around the edges.</p>");
  },
  vent() {
    if (state.ventOpen) return openVent();
    if (has("screwdriver")) return openVent();
    openPanel("🕳️", "Vent panel",
      "<p>Screwed shut with four flat-head screws. You'd need a <b>screwdriver</b> — fingernails won't cut it.</p>");
  },
  telescope() {
    if (state.crankTurned) return turnCrank();
    if (has("crank")) return turnCrank();
    openPanel("🔭", "Telescope",
      "<p>A beautiful brass telescope, aimed at the floor. The crank handle that raises it is missing — " +
      "a square socket waits where it should be.</p>");
  },
  cabinet() {
    if (state.cabinetOpen) return openCabinet();
    if (has("ironKey")) return openCabinet();
    openPanel("🚪", "Cabinet",
      "<p>Tall, cedar, and locked with a heavy <b>iron</b> lock. Whatever is inside, someone wanted it kept.</p>");
  },
  door() { openKeypad(); },
};

const HINTS = [
  "Gardeners hide spare keys in plant pots. Astronomers, apparently, too.",
  "A brass key wants a brass keyhole. Check the desk.",
  "Read the torn note. Then look low on the bookshelf, where the cold air leaks.",
  "The iron key fits the tall cabinet. Take what you find there and read the star chart.",
  "The star chart names three numbers: an hour, a minute, and a count of sisters. The clock and the painting hold them.",
  "The clock died at 4:17. The painting shows seven sisters. Hour, minute, sisters: 4 · 17 · 7.",
];

function showHint() {
  const idx = Math.min(state.hintsUsed, HINTS.length - 1);
  state.hintsUsed += 1;
  openPanel("💡", "Hint " + (idx + 1) + " of " + HINTS.length, "<p>" + HINTS[idx] + "</p>");
  log("Hint used (" + state.hintsUsed + ").");
}

function showHelp() {
  openPanel("☾", "How to play",
    "<p><b>Goal:</b> open three locks and escape the observatory.</p>" +
    "<p>🖱️ <b>Click</b> anything in the room to examine it. Items you find go to your <b>inventory</b> below.</p>" +
    "<p>🎒 Click an inventory item to select it, then click where to use it — or simply click a locked thing while carrying its key. Click notes and charts to read them.</p>" +
    "<p>⌨️ <b>Esc</b> closes panels. On the keypad, type <b>0–9</b> on your keyboard.</p>" +
    "<p>👀 The final code hides in plain sight. Look at the room the way the astronomer did.</p>");
}

function start() {
  state = freshState();
  $("log").innerHTML = "";
  $("winOverlay").hidden = true;
  closePanel();
  $("keypadLight").setAttribute("fill", "#e24a4a");
  $("drawerLock").setAttribute("fill", "#c9a24d");
  $("cabinetLock").setAttribute("fill", "#9aa3b2");
  $("ventPanel").setAttribute("fill", "#5b6472");
  $("selectedHint").textContent =
    "Click objects in the room to examine them. Select an item, then click where to use it.";
  renderInventory();
  log("The door clicks shut behind you. Three locks. One room. Dawn is coming.");
  clearInterval(timerId);
  $("timer").textContent = "00:00";
  timerId = setInterval(() => {
    if (state.escaped) return;
    state.elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
    $("timer").textContent = fmt(state.elapsed);
  }, 500);
}

document.querySelectorAll("#hotspots > *").forEach((el) => {
  el.addEventListener("click", () => {
    if (state.escaped) return;
    const spot = el.getAttribute("data-spot");
    if (useSelectedOn(spot)) return;
    SPOTS[spot]();
  });
});
$("panelClose").addEventListener("click", closePanel);
$("panelOverlay").addEventListener("click", (e) => { if (e.target === $("panelOverlay")) closePanel(); });
$("hintBtn").addEventListener("click", showHint);
$("helpBtn").addEventListener("click", showHelp);
$("restartBtn").addEventListener("click", start);
$("againBtn").addEventListener("click", start);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closePanel(); return; }
  if (!$("panelOverlay").hidden && $("kpDisplay")) {
    if (/^[0-9]$/.test(e.key)) keypadPress(e.key);
    else if (e.key === "Backspace") keypadPress("⌫");
  }
});

start();
