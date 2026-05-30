const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const selectedGame = document.querySelector("#selectedGame");
const tournamentRegisterLinks = document.querySelectorAll(".tournament-register");
const revealTargets = document.querySelectorAll(
  ".tournament-card, .player-card, .mini-leaderboard, .registration-portal, .team-table, .dashboard-grid article",
);
const countdownDays = document.querySelector("#countdownDays");
const countdownHours = document.querySelector("#countdownHours");
const countdownMinutes = document.querySelector("#countdownMinutes");
const countdownSeconds = document.querySelector("#countdownSeconds");

const SLOT_REFRESH_MS = 30000;
const TOURNAMENT_START = new Date("2026-05-29T20:00:00+05:30").getTime();
const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTLlchlh4hhlaCcgFAQB4sTokwNe5USoT5yZpD0Bjz0zUtmHbk6p4XZuwGZLfHjN6ro-YPn1tRFkGhD/pub?output=csv";
const GAME_COLUMN = "Which game is your team registering for?";

navToggle.addEventListener("click", () => {
  const isOpen = siteNav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

siteNav.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    siteNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }
});

tournamentRegisterLinks.forEach((link) => {
  link.addEventListener("click", () => {
    const game = link.dataset.registerGame;
    selectedGame.textContent = `${game} selected. Click Register Now to open the official form.`;
  });
});

async function refreshSlots() {
  try {
    const data = await getLiveSlotData();

    Object.entries(data.games || {}).forEach(([game, details]) => {
      updateSlotNode(game, details);
    });
  } catch (error) {
    document.querySelectorAll(".slot-count").forEach((slotNode) => {
      slotNode.textContent = "Live slots unavailable";
    });
  }
}

async function getLiveSlotData() {
  try {
    const response = await fetch(`${SHEET_CSV_URL}&cache=${Date.now()}`);
    if (!response.ok) {
      throw new Error("Sheet unavailable");
    }

    const csvText = await response.text();
    return buildSlotDataFromCsv(csvText);
  } catch (error) {
    const response = await fetch(`slots.json?cache=${Date.now()}`);
    if (!response.ok) {
      throw error;
    }

    return response.json();
  }
}

function buildSlotDataFromCsv(csvText) {
  const rows = parseCsv(csvText);
  const [headers, ...entries] = rows;
  const gameIndex = headers.findIndex((header) => header.trim() === GAME_COLUMN);
  const counts = {
    bgmi: 0,
    freefire: 0,
  };

  if (gameIndex === -1) {
    throw new Error("Game column not found");
  }

  entries.forEach((row) => {
    const game = normalizeGame(row[gameIndex]);

    if (game && counts[game] !== undefined) {
      counts[game] += 1;
    }
  });

  return {
    games: {
      bgmi: {
        capacity: 50,
        registered: counts.bgmi,
      },
      freefire: {
        capacity: 50,
        registered: counts.freefire,
      },
    },
  };
}

function parseCsv(csvText) {
  const rows = [];
  let row = [];
  let value = "";
  let insideQuotes = false;

  for (let index = 0; index < csvText.length; index += 1) {
    const character = csvText[index];
    const nextCharacter = csvText[index + 1];

    if (character === '"' && nextCharacter === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === "," && !insideQuotes) {
      row.push(value);
      value = "";
    } else if ((character === "\n" || character === "\r") && !insideQuotes) {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1;
      }

      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
  }

  if (value || row.length) {
    row.push(value);
    rows.push(row);
  }

  return rows.filter((csvRow) => csvRow.some((cell) => cell.trim()));
}

function normalizeGame(gameName = "") {
  const normalized = gameName.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (normalized.includes("bgmi")) return "bgmi";
  if (normalized.includes("freefire")) return "freefire";

  return "";
}

function updateSlotNode(game, details) {
  const capacity = Number(details.capacity || 50);
  const registered = Number(details.registered || 0);
  const available = Math.max(capacity - registered, 0);
  const slotNode = document.querySelector(`[data-slot-game="${game}"]`);
  const heroSlotNode = document.querySelector(`[data-hero-slot-game="${game}"]`);

  if (heroSlotNode) {
    heroSlotNode.textContent = available;
  }

  if (!slotNode) return;

  slotNode.textContent = `${available} / ${capacity} Available`;
  slotNode.classList.toggle("slots-low", available > 0 && available <= 10);
  slotNode.classList.toggle("slots-full", available === 0);
}

refreshSlots();
window.setInterval(refreshSlots, SLOT_REFRESH_MS);

function updateCountdown() {
  const remaining = Math.max(TOURNAMENT_START - Date.now(), 0);
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  countdownDays.textContent = String(days).padStart(2, "0");
  countdownHours.textContent = String(hours).padStart(2, "0");
  countdownMinutes.textContent = String(minutes).padStart(2, "0");
  countdownSeconds.textContent = String(seconds).padStart(2, "0");
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.18,
  },
);

revealTargets.forEach((target, index) => {
  target.style.transitionDelay = `${Math.min(index * 70, 280)}ms`;
  revealObserver.observe(target);
});
