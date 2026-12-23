// Search, level, and version filters
var search = document.getElementById("search");
var level = document.getElementById("level");
var version = document.getElementById("versionSelect");

var tag = "";
function filter() {
  var words = search.value.trim().toLowerCase(),
    shown = 0;
  document.querySelectorAll(".command").forEach(function (card) {
    var text = (
      card.querySelector("h3").textContent +
      " " +
      card.querySelector("p").textContent
    ).toLowerCase();
    card.hidden = !(
      (text + " " + (card.dataset.tags || "").toLowerCase()).includes(words) &&
      (!level.value || card.dataset.level === level.value) &&
      (!tag || (card.dataset.tags || "").split(" ").includes(tag))
    );
    if (!card.hidden) shown++;
  });
  document.getElementById("empty").hidden = shown > 0;
}
search.addEventListener("input", filter);
level.addEventListener("change", filter);
document.querySelector('.footer-links a[href="#guide"]').addEventListener("click", function () {
  document.getElementById("guide").open = true;
});
// Copy commands
function fallbackCopy(text) {
  var area = document.createElement("textarea");
  area.value = text;
  document.body.appendChild(area);
  area.select();
  var ok = document.execCommand("copy");
  area.remove();
  return ok;
}

document.querySelectorAll(".copy").forEach(function (button) {
  button.addEventListener("click", function () {
    var copiedVersion = version.value;
    var text = button
      .closest(".cmd")
      .querySelector('textarea[data-version="' + version.value + '"]').value;
    var done = function (ok) {
      if (copiedVersion !== version.value) return;
      button.textContent = ok ? "Copied ✓" : "Copy";
      setTimeout(function () {
        button.textContent = "Copy";
      }, 1500);
      button.dispatchEvent(
        new CustomEvent("gear:copied", { bubbles: true, detail: { ok: ok } }),
      );
    };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(
        function () {
          done(true);
        },
        function () {
          done(fallbackCopy(text));
        },
      );
    } else done(fallbackCopy(text));
  });
});

// Sets with several commands show one at a time, so every tile stays the same size
document.querySelectorAll(".command").forEach(function (card) {
  var parts = card.querySelectorAll(".cmd");
  if (parts.length < 2) return;
  var pick = document.createElement("select");
  pick.className = "part";
  pick.setAttribute("aria-label", "Choose which command");
  parts.forEach(function (part, i) {
    pick.add(
      new Option(
        i +
          1 +
          " of " +
          parts.length +
          ": " +
          part.querySelector("span").textContent,
        i,
      ),
    );
    part.hidden = i > 0;
  });
  pick.addEventListener("change", function () {
    parts.forEach(function (part, i) {
      part.hidden = i !== Number(pick.value);
    });
  });
  card.insertBefore(pick, parts[0]);
});

// Category tags, version labels, where to paste, and expanding tiles
var TAGS = {
  "OP Item Template": "Item",
  "OP Sword": "Weapon",
  "OP Armor Set": "Armor",
  "Infinite-Flight Elytra": "Armor Misc",
  "OP Tool Kit": "Tool",
  "Reuben the Super Pig": "Mob",
  "Iron Nugget Villager": "Mob",
  "Unstoppable Leather Armor": "Armor",
  "Spiky Speed Boots": "Armor",
  "Launching Wand": "Misc",
  "Tornado Nuke": "Misc",
  "Deadly Sapling": "Troll",
  "Gravity Wand": "Misc",
  "Book of Power": "Misc",
  "Rapid-Fire Crossbow": "Weapon",
  "Disarming Sword": "Weapon",
  "Smurf Cat": "Mob",
  "Five Friend Trolls": "Troll",
  "Repelling Shield": "Armor",
  "Stacked Totems": "Item",
  "XP Fountain": "Potion",
  "OP War Wolf": "Mob",
  "Aimbot Bow": "Weapon",
  "God Tridents": "Weapon",
  "OP Breeze Rod": "Item",
};
var cards = Array.from(document.querySelectorAll(".command"));
var chips = document.getElementById("chips");

function chooseTag(name) {
  tag = name;
  chips.querySelectorAll("button").forEach(function (b) {
    b.setAttribute("aria-pressed", b.dataset.tag === tag);
  });
  filter();
}
function chip(label, value) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "chip";
  b.textContent = label;
  b.dataset.tag = value;
  b.addEventListener("click", function () {
    chooseTag(value);
  });
  return b;
}
[
  "",
  "Weapon",
  "Armor",
  "Tool",
  "Mob",
  "Troll",
  "Misc",
  "Potion",
  "Item",
].forEach(function (name) {
  chips.appendChild(chip(name || "All", name));
});

// Chat takes up to 256 characters; anything longer needs a command block
function labels() {
  document.querySelectorAll(".cmd").forEach(function (part) {
    var text = part.querySelector(
      'textarea[data-version="' + version.value + '"]',
    ).value;
    var long =
      text.length > 256 ||
      /command block|repeating|chain/i.test(
        part.querySelector("span").textContent,
      );
    var where = part.querySelector(".where");
    where.textContent = long ? "Use a command block" : "Paste in chat";
    where.classList.toggle("block", long);
  });
  document.querySelectorAll(".ver").forEach(function (v) {
    v.textContent = "Java " + version.value;
  });
}

// Build card tags, labels, and expand controls
cards.forEach(function (card) {
  var tags = TAGS[card.querySelector("h3").textContent] || "Item";
  card.dataset.tags = tags;
  var row = document.createElement("div");
  row.className = "tags";
  var ver = document.createElement("span");
  ver.className = "ver";
  row.appendChild(ver);
  tags.split(" ").forEach(function (name) {
    row.appendChild(chip(name, name));
  });
  card.querySelector("h3").after(row);

  card.querySelectorAll(".cmd").forEach(function (part) {
    var where = document.createElement("span");
    where.className = "where";
    part.querySelector(".row").after(where);
    part.querySelector("details").open = true;
  });

  var more = document.createElement("button");
  more.type = "button";
  more.className = "expand";
  more.textContent = "Show commands";
  more.setAttribute("aria-expanded", "false");
  more.addEventListener("click", function () {
    var open = card.classList.toggle("open");
    more.textContent = open ? "Hide commands" : "Show commands";
    more.setAttribute("aria-expanded", open);
    var pick = card.querySelector(".part");
    card.querySelectorAll(".cmd").forEach(function (part, n) {
      part.hidden = !open && pick !== null && n !== Number(pick.value);
    });
    if (open) card.scrollIntoView({ block: "nearest" });
    if (open && !motion.matches && card.animate) {
      card.querySelectorAll(".cmd").forEach(function (part, i) {
        part.animate([{ opacity: .35, translate: "0 8px" }, { opacity: 1, translate: "0 0" }],
          { duration: 260, delay: Math.min(i, 4) * 38, fill: "backwards", easing: "ease-out" });
      });
    }
  });
  card.appendChild(more);
});
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let refreshAnimations = [];

function refreshVersion() {
  // Swap the actual commands immediately, including filtered and expanded cards.
  document.body.dataset.version = version.value;
  labels();
  refreshAnimations.forEach(function (animation) { animation.cancel(); });
  refreshAnimations = [];
  let count = 0;
  let order = 0;
  cards.forEach(function (card) {
    card.querySelectorAll(".copy").forEach(function (button) {
      button.textContent = "Copy";
    });
    if (card.hidden) return;
    count++;
    if (motion.matches || !card.animate) return;
    const rect = card.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top >= innerHeight) return;
    const delay = Math.min(order++, 7) * 36;
    refreshAnimations.push(card.animate([
      { opacity: .44, translate: "0 10px", scale: ".985", borderColor: "#c39aff" },
      { opacity: 1, translate: "0 0", scale: "1", offset: .7 },
      { opacity: 1, translate: "0 0", scale: "1" }
    ], { duration: 440, delay, fill: "backwards", easing: "cubic-bezier(.2,.75,.25,1)" }));
    refreshAnimations.push(card.querySelector(".ver").animate([
      { backgroundColor: "#7efc20", color: "#101b0c", scale: "1.08" },
      { backgroundColor: "transparent", color: "#7efc20", scale: "1" }
    ], { duration: 580, delay, easing: "ease-out" }));
  });
  document.dispatchEvent(new CustomEvent("gear:version", {
    detail: { version: version.selectedOptions[0].text, count: count }
  }));
}
version.addEventListener("change", refreshVersion);
document.body.dataset.version = version.value;
labels();
