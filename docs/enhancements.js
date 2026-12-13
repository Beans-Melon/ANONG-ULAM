(() => {
  const WEEKLY_STORAGE_KEY = "anong-ulam-weekly-plan-v1";
  const PANTRY_STORAGE_KEY = "anong-ulam-pantry-v1";
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const SLOTS = ["Breakfast", "Lunch", "Dinner"];
  const PORK_PATTERN = /\b(pork|pig|baboy|lechon|sisig|bacon|ham|longganisa|tocino|dinuguan|liempo|pata|bagnet|chicharon|chorizo|lard|bicol express)\b/i;

  const DEFAULT_PANTRY_STAPLES = [
    "chicken",
    "beef",
    "fish",
    "shrimp",
    "egg",
    "tofu",
    "garlic",
    "onion",
    "tomato",
    "ginger",
    "soy sauce",
    "vinegar",
    "coconut milk",
    "calamansi",
    "potato",
    "kangkong",
  ];

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  function isPorkFreeDish(text) {
    return !PORK_PATTERN.test(text || "");
  }

  function extractMinutes(text) {
    const match = (text || "").match(/(\d+)\s*(?:min|mins|m)\b/i);
    return match ? Number(match[1]) : null;
  }

  function rankByPantry(dishes, pantryItems) {
    const normalized = (pantryItems || [])
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (normalized.length === 0) return [];
    return dishes
      .map((dish) => {
        const hay = `${dish.name} ${dish.text || ""}`.toLowerCase();
        const matches = normalized.filter((item) => hay.includes(item));
        return { ...dish, matchCount: matches.length, matchedItems: matches };
      })
      .filter((d) => d.matchCount > 0)
      .sort((a, b) => b.matchCount - a.matchCount);
  }

  function buildWeeklyPlan(dishNames, { porkFree = false } = {}) {
    const pool = (dishNames || []).filter((n) => !porkFree || isPorkFreeDish(n));
    if (pool.length === 0) return {};
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const plan = {};
    let idx = 0;
    for (const day of DAYS) {
      plan[day] = {};
      for (const slot of SLOTS) {
        plan[day][slot] = shuffled[idx % shuffled.length];
        idx++;
      }
    }
    return plan;
  }

  function formatWeeklyShareText(plan) {
    const lines = ["ANONG ULAM • Weekly Meal Plan", ""];
    for (const day of DAYS) {
      const entry = plan[day];
      if (!entry) continue;
      lines.push(`${day}:`);
      for (const slot of SLOTS) {
        if (entry[slot]) lines.push(`  - ${slot}: ${entry[slot]}`);
      }
    }
    return lines.join("\n");
  }

  function applyLazyImages(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("img:not([loading])").forEach((img) => {
      img.setAttribute("loading", "lazy");
      img.setAttribute("decoding", "async");
    });
  }

  function mountEnhancements() {
    if (typeof document === "undefined" || document.getElementById("au-toolkit")) return;

    let filterPorkFree = false;
    let filterQuick = false;
    let pantryItems = loadJson(PANTRY_STORAGE_KEY, []);
    let weeklyPlan = loadJson(WEEKLY_STORAGE_KEY, {});

    function escapeText(value) {
      return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    }
    function getDishCards() {
      return Array.from(document.querySelectorAll("article.card"));
    }

    function getDishTitles() {
      const cards = getDishCards().filter(card=>card.style.display!=="none");
      const titles = cards
        .map((c) => {
          const h = c.querySelector(".card-title, h2, h3, .dish-title");
          return h ? h.textContent.trim() : "";
        })
        .filter(Boolean);
      return titles;
    }

    function applyCardFilters() {
      const cards = getDishCards();
      cards.forEach((card) => {
        const text = card.textContent+" "+card.dataset.ingredients;
        const hidePork = filterPorkFree && !isPorkFreeDish(text);
        const mins = Number(card.dataset.minutes);
        const hideQuick = filterQuick && (!mins || mins > 30);
        card.style.display = hidePork || hideQuick ? "none" : "";
      });
    }

    const bar = document.createElement("div");
    bar.id = "au-toolkit";
    bar.className = "au-toolkit";
    bar.innerHTML = `
      <button type="button" class="au-pill" data-action="pork-free" aria-pressed="false">Hide pork</button>
      <button type="button" class="au-pill" data-action="quick" aria-pressed="false">≤30m</button>
      <button type="button" class="au-pill" data-action="pantry">Pantry</button>
      <button type="button" class="au-pill" data-action="calendar">Weekly Plan</button>
      <button type="button" class="au-pill" data-action="share">Share</button>
    `;

    const dialog = document.createElement("dialog");
    dialog.id = "au-toolkit-dialog";
    dialog.className = "au-dialog";
    const tools = document.createElement("details");
    tools.className = "au-tools";
    const summary = document.createElement("summary");
    summary.textContent = "Meal tools";
    tools.append(summary, bar);
    function attachTools() {
      if (!tools.isConnected) document.querySelector("main .hero")?.after(tools);
    }
    attachTools();
    document.body.appendChild(dialog);

    function showToast(msg) {
      let toast = document.getElementById("au-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "au-toast";
        toast.className = "au-toast";
        document.body.appendChild(toast);
      }
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(toast._t);
      toast._t = setTimeout(() => toast.classList.remove("show"), 2400);
    }

    function openPantryModal() {
      const dishes = getDishCards().filter(card=>card.style.display!=="none").map((c) => ({
        name: (c.querySelector(".card-title, h2, h3") || {}).textContent?.trim() || "Dish",
        text: c.dataset.ingredients || "",
      }));
      const ranked = rankByPantry(dishes, pantryItems).slice(0, 8);

      dialog.innerHTML = `
        <div class="au-dialog-head">
          <h3>What's in my fridge?</h3>
          <button type="button" class="au-close" data-close>✕</button>
        </div>
        <p class="au-dialog-sub">Select ingredients you already have to find matching dishes:</p>
        <div class="au-chip-grid">
          ${DEFAULT_PANTRY_STAPLES.map((item) => {
            const active = pantryItems.includes(item);
            return `<button type="button" class="au-chip ${active ? "active" : ""}" data-pantry="${item}">${item}</button>`;
          }).join("")}
        </div>
        <div class="au-results">
          ${
            pantryItems.length === 0
              ? `<p class="au-muted">Tap ingredients above to match recipes.</p>`
              : ranked.length === 0
              ? `<p class="au-muted">No visible dishes matched yet. Try clearing other filters.</p>`
              : ranked
                  .map(
                    (d) =>
                      `<div class="au-result-row"><strong>${escapeText(d.name)}</strong><span>${d.matchCount} match${d.matchCount > 1 ? "es" : ""}</span></div>`
                  )
                  .join("")
          }
        </div>
      `;
      dialog.showModal();
    }

    function openCalendarModal() {
      dialog.innerHTML = `
        <div class="au-dialog-head">
          <h3>7-Day Weekly Meal Plan</h3>
          <button type="button" class="au-close" data-close>✕</button>
        </div>
        <div class="au-dialog-actions">
          <button type="button" class="au-pill active" data-autofill>Auto-fill Week</button>
          <button type="button" class="au-pill" data-clear-week>Clear</button>
        </div>
        <div class="au-week-grid">
          ${DAYS.map((day) => {
            const entry = weeklyPlan[day] || {};
            return `<div class="au-day-card">
              <strong>${day}</strong>
              ${SLOTS.map((slot) => `<div class="au-slot"><span>${slot}</span><em>${escapeText(entry[slot] || "—")}</em></div>`).join("")}
            </div>`;
          }).join("")}
        </div>
      `;
      dialog.showModal();
    }

    bar.addEventListener("click", async (ev) => {
      const btn = ev.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === "pork-free") {
        filterPorkFree = !filterPorkFree;
        btn.setAttribute("aria-pressed", String(filterPorkFree));
        btn.classList.toggle("active", filterPorkFree);
        applyCardFilters();
        showToast(filterPorkFree ? "Pork keywords hidden · verify ingredients" : "Pork-free filter OFF");
      } else if (action === "quick") {
        filterQuick = !filterQuick;
        btn.setAttribute("aria-pressed", String(filterQuick));
        btn.classList.toggle("active", filterQuick);
        applyCardFilters();
        showToast(filterQuick ? "Under 30 mins filter ON" : "Speed filter OFF");
      } else if (action === "pantry") {
        openPantryModal();
      } else if (action === "calendar") {
        openCalendarModal();
      } else if (action === "share") {
        const text =
          Object.keys(weeklyPlan).length > 0
            ? formatWeeklyShareText(weeklyPlan)
            : "ANONG ULAM • Check out my meal plan and grocery list!";
        try {
          const link = "https://beans-melon.github.io/ANONG-ULAM/";
          if (navigator.share) {
            await navigator.share({ title: "Anong Ulam Meal Plan", text, url:link });
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text+"\n"+link);
            showToast("Meal plan copied for WhatsApp / SMS!");
          }
        } catch {
          showToast("Share canceled.");
        }
      }
    });

    dialog.addEventListener("click", (ev) => {
      if (ev.target.matches("[data-close]") || ev.target === dialog) {
        dialog.close();
        return;
      }
      const pantryBtn = ev.target.closest("[data-pantry]");
      if (pantryBtn) {
        const item = pantryBtn.dataset.pantry;
        if (pantryItems.includes(item)) {
          pantryItems = pantryItems.filter((x) => x !== item);
        } else {
          pantryItems = [...pantryItems, item];
        }
        saveJson(PANTRY_STORAGE_KEY, pantryItems);
        openPantryModal();
        return;
      }
      if (ev.target.matches("[data-autofill]")) {
        weeklyPlan = buildWeeklyPlan(getDishTitles(), { porkFree: filterPorkFree });
        saveJson(WEEKLY_STORAGE_KEY, weeklyPlan);
        openCalendarModal();
        showToast("7-day meal plan generated!");
        return;
      }
      if (ev.target.matches("[data-clear-week]")) {
        weeklyPlan = {};
        saveJson(WEEKLY_STORAGE_KEY, weeklyPlan);
        openCalendarModal();
      }
    });

    // Observe DOM for lazy image attributes and re-applying active filters
    applyLazyImages(document);
    const observer = new MutationObserver(() => {
      attachTools();
      applyLazyImages(document);
      if (filterPorkFree || filterQuick) applyCardFilters();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountEnhancements);
    } else {
      mountEnhancements();
    }
  }

  const exportsObj = {
    isPorkFreeDish,
    extractMinutes,
    rankByPantry,
    buildWeeklyPlan,
    formatWeeklyShareText,
  };

  if (typeof window !== "undefined") {
    window.AnongUlamEnhancements = exportsObj;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exportsObj;
  }
})();
