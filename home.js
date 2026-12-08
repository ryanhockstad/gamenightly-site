/* Homepage behavior: the live crew card, the cover entrance, the hero Jogu (pointer tracking, excited over "Add to Discord") and the pinned "How it works" stage. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Crew card: the brand book's voice table, played out ----------
     Push (Looking) → Joined → Nudge → Joined → Locked. "Can't" plays Uh-oh. */
  var card = document.getElementById("crew");
  if (card) {
    var jogu = card.querySelector("[data-jogu]");
    var msg = card.querySelector("[data-msg]");
    var time = card.querySelector("[data-time]");
    var kicker = card.querySelector("[data-kicker]");
    var lockBtn = card.querySelector("[data-lock]");
    var cantBtn = card.querySelector("[data-cant]");
    var replay = document.querySelector("[data-replay]");
    var timers = [];

    var LABEL = { in: "In", maybe: "Maybe", none: "No reply", out: "Declined" };
    var START = { You: "in", Ryan: "in", Alex: "in", Jordan: "none", Sam: "maybe", Dev: "out" };

    function setStatus(name, s) {
      var li = card.querySelector('[data-p="' + name + '"]');
      li.querySelector(".dot").className = "dot dot-" + s;
      li.querySelector("em").textContent = LABEL[s];
      li.classList.toggle("is-nudged", false);
    }
    function count() {
      return card.querySelectorAll(".crew-list .dot-in").length;
    }
    function say(html, mood, opts) {
      msg.innerHTML = html;
      if (jogu.jogu) jogu.jogu.setMood(mood);
      card.classList.toggle("is-locked", mood === "locked");
      card.classList.toggle("is-off", mood === "uhoh");
      if (opts && opts.time) time.textContent = opts.time;
    }
    function clear() {
      timers.forEach(clearTimeout);
      timers = [];
    }
    function reset() {
      clear();
      Object.keys(START).forEach(function (n) { setStatus(n, START[n]); });
      kicker.textContent = "This week";
      lockBtn.disabled = false;
      cantBtn.disabled = false;
      lockBtn.textContent = "Lock Thursday";
      say("Thursday 9pm. 3 of 6 can make it.", "looking", { time: "Thu 21:00 PT · 3/6" });
    }
    function locked() {
      clear();
      kicker.textContent = "Jogu found a night";
      lockBtn.disabled = true;
      cantBtn.disabled = true;
      lockBtn.textContent = "Locked";
      say('<span class="crt" data-text="Locked.">Locked.</span> Server’s up Thursday at 9. Calendars updated.', "locked",
        { time: "Thu 21:00 PT · " + count() + "/6 · Locked" });
    }
    function off() {
      clear();
      setStatus("You", "out");
      lockBtn.disabled = true;
      cantBtn.disabled = true;
      say("Thursday’s off. Next best: Saturday 10pm, 5 of 6.", "uhoh", { time: "Sat 22:00 PT · 5/6" });
      kicker.textContent = "Next best";
    }
    function play() {
      reset();
      var step = reduce.matches ? 3200 : 2600;
      var at = function (n, fn) { timers.push(setTimeout(fn, step * n)); };
      at(1, function () {
        setStatus("Jordan", "in");
        say("Jordan’s in. One to go.", "joined", { time: "Thu 21:00 PT · 4/6" });
      });
      at(2, function () {
        card.querySelector('[data-p="Sam"]').classList.add("is-nudged");
        say("Sam, one tap and Thursday locks.", "nudge");
      });
      at(3, function () {
        setStatus("Sam", "in");
        say("Sam’s in. That’s 5 of 6.", "joined", { time: "Thu 21:00 PT · 5/6" });
      });
      at(4, locked);
    }

    lockBtn.addEventListener("click", locked);
    cantBtn.addEventListener("click", off);
    if (replay) replay.addEventListener("click", play);

    // Start when the card is on screen.
    if ("IntersectionObserver" in window) {
      var started = false;
      new IntersectionObserver(function (entries, obs) {
        if (!started && entries[0].isIntersecting) { started = true; obs.disconnect(); play(); }
      }, { threshold: 0.5 }).observe(card);
    } else {
      play();
    }
  }

  /* ---------- Cover entrance: CRT power-on, then Jogu comes online ----------
     The <head> script adds .intro-wait (skipped with reduce motion). Once the fonts are in,
     .intro-play runs the CSS sequence in home.css; Jogu lands at about 2.1 s. */
  var root = document.documentElement;
  var hero = document.getElementById("hero-jogu");
  var excited = false;
  if (root.classList.contains("intro-wait")) {
    var started = false;
    var go = function () {
      if (started) return;
      started = true;
      root.classList.remove("intro-wait");
      root.classList.add("intro-play");
      // Jogu blinks awake and does a happy pop as it lands.
      setTimeout(function () {
        if (!hero || !hero.jogu || excited) return;
        hero.jogu.blinkUntil = performance.now() + 140;
        hero.jogu.setMood("joined");
      }, 1900);
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 1200);
  }

  /* ---------- Excited Jogu ----------
     The hero Jogu's eyes follow the pointer (data-track in jogu.js). Over an "Add to Discord"
     button (data-excite) a Jogu gets excited: happy eyes, hopping until the pointer leaves.
     data-excite="closer-jogu" names which Jogu; empty means the hero one. Afterwards the Jogu
     goes back to its own mood (data-jogu) and its own looping. */
  document.querySelectorAll("[data-excite]").forEach(function (btn) {
    var host = document.getElementById(btn.getAttribute("data-excite") || "hero-jogu");
    if (!host) return;
    var restMood = host.getAttribute("data-jogu") || "open";
    var restLoop = host.hasAttribute("data-loop");
    var excite = function (on) {
      if (!host.jogu) return;
      if (host === hero) excited = on;
      var loop = on || restLoop;
      host.jogu.loop = loop;
      host.toggleAttribute("data-loop", loop);
      host.jogu.setMood(on ? "locked" : restMood);
    };
    btn.addEventListener("pointerenter", function () { excite(true); });
    btn.addEventListener("pointerleave", function () { excite(false); });
    btn.addEventListener("focusin", function () { excite(true); });
    btn.addEventListener("focusout", function () { excite(false); });
  });

  /* ---------- How it works: pinned stage on desktop ---------- */
  if (reduce.matches) return;
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var core = document.querySelector(".core-pin");
  if (!core || core.closest("[hidden]")) return;
  var header = document.querySelector(".home-header");
  var screens = document.querySelectorAll(".core-screen");
  var cards = document.querySelectorAll(".core-card");
  var lockJogu = document.getElementById("lock-jogu");
  var pinned = window.matchMedia("(min-width: 900px)");
  var ticking = false, lastActive = -1;

  function update() {
    ticking = false;
    if (!pinned.matches) return;
    var head = header.offsetHeight;
    var r = core.getBoundingClientRect();
    var cp = clamp((head - r.top) / (core.offsetHeight - (window.innerHeight - head)));
    core.style.setProperty("--cp", cp.toFixed(4));
    var active = Math.round(cp * (cards.length - 1));
    cards.forEach(function (c, i) { c.classList.toggle("is-active", i === active); });
    screens.forEach(function (s, i) { s.classList.toggle("is-past", i < active); s.classList.toggle("is-active", i === active); });
    // The "night locked" moment replays each time the last step comes in.
    if (active !== lastActive && active === screens.length - 1 && lockJogu && lockJogu.jogu) lockJogu.jogu.setMood("locked");
    lastActive = active;
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  document.documentElement.classList.add("js-motion");
  update();
})();
