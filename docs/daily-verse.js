/* ANONG-ULAM — discreet daily Bible verse under the hero buttons.
   Rotates by day of year (local date). Public-domain KJV wording. */
(function () {
  "use strict";
  var VERSES = [
    ["Give us this day our daily bread.", "Matthew 6:11"],
    ["He satisfieth the longing soul, and filleth the hungry soul with goodness.", "Psalm 107:9"],
    ["They that seek the LORD shall not want any good thing.", "Psalm 34:10"],
    ["The eyes of all wait upon thee; and thou givest them their meat in due season.", "Psalm 145:15"],
    ["Thou openest thine hand, and satisfiest the desire of every living thing.", "Psalm 145:16"],
    ["Every man should eat and drink, and enjoy the good of all his labour, it is the gift of God.", "Ecclesiastes 3:13"],
    ["Whether therefore ye eat, or drink, or whatsoever ye do, do all to the glory of God.", "1 Corinthians 10:31"],
    ["My God shall supply all your need according to his riches in glory by Christ Jesus.", "Philippians 4:19"],
    ["Trust in the LORD with all thine heart; and lean not unto thine own understanding.", "Proverbs 3:5"],
    ["In all thy ways acknowledge him, and he shall direct thy paths.", "Proverbs 3:6"],
    ["O taste and see that the LORD is good: blessed is the man that trusteth in him.", "Psalm 34:8"],
    ["The LORD is my shepherd; I shall not want.", "Psalm 23:1"],
    ["In every thing give thanks: for this is the will of God in Christ Jesus concerning you.", "1 Thessalonians 5:18"],
    ["Whatsoever ye do, do it heartily, as to the Lord, and not unto men.", "Colossians 3:23"]
  ];

  function verseForToday(now) {
    var d = now || new Date();
    // Continuous epoch-day count (local calendar date), so the verse
    // changes every day with no repeat/backwards jump at New Year and
    // no DST drift. +1 offset preserves the Dec 19, 2026 verse.
    var day = Math.floor(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
    );
    return VERSES[(day + 1) % VERSES.length];
  }

  function makeVerse(extraClass) {
    var v = verseForToday();
    var p = document.createElement("p");
    p.className = "daily-verse" + (extraClass ? " " + extraClass : "");
    var q = document.createElement("span");
    q.className = "daily-verse-text";
    q.textContent = "\u201C" + v[0] + "\u201D";
    var ref = document.createElement("span");
    ref.className = "daily-verse-ref";
    ref.textContent = v[1];
    p.appendChild(q);
    p.appendChild(document.createTextNode(" "));
    p.appendChild(ref);
    return p;
  }

  function mount() {
    var done = false;
    // 1) Under the hero buttons (approved placement).
    var heroCopy = document.querySelector(".hero-copy");
    if (heroCopy && !heroCopy.querySelector(".daily-verse")) {
      var foot = heroCopy.querySelector(".hero-foot");
      var heroVerse = makeVerse("");
      if (foot) heroCopy.insertBefore(heroVerse, foot);
      else heroCopy.appendChild(heroVerse);
    }
    if (heroCopy && heroCopy.querySelector(".daily-verse")) done = true;
    // 2) Same verse above the dish list, so it is visible in the
    //    Tipid Hacks / All dishes list view (hero is scrolled past there).
    var catalog = document.querySelector(".catalog");
    if (catalog && !catalog.querySelector(".daily-verse-list")) {
      var head = catalog.querySelector(".section-head");
      if (head && head.parentNode === catalog) {
        catalog.insertBefore(makeVerse("daily-verse-list"), head.nextSibling);
      }
    }
    return done;
  }

  function refreshVerses() {
    var v = verseForToday();
    var nodes = document.querySelectorAll(".daily-verse");
    for (var i = 0; i < nodes.length; i++) {
      var q = nodes[i].querySelector(".daily-verse-text");
      var ref = nodes[i].querySelector(".daily-verse-ref");
      if (q) q.textContent = "\u201C" + v[0] + "\u201D";
      if (ref) ref.textContent = v[1];
    }
  }

  function scheduleMidnightRefresh() {
    var now = new Date();
    var next = new Date(
      now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5
    );
    setTimeout(function () {
      refreshVerses();
      mount();
      scheduleMidnightRefresh();
    }, next - now);
  }

  function init() {
    mount();
    scheduleMidnightRefresh();
    // Keep watching: the app re-renders the catalog on category switch,
    // which can drop the manually inserted list verse.
    var root = document.getElementById("root") || document.body;
    var pending = false;
    var observer = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; mount(); }, 50);
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { VERSES: VERSES, verseForToday: verseForToday };
  }
})();
