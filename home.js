/* Homepage behavior: the live crew card, Jogu reactions (data-enter, data-cue) and the pinned "How it works" stage. */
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

  /* ---------- Jogu reacts to the page ----------
     data-enter="mood" on a Jogu: plays that mood the first time it scrolls into view.
     data-cue="mood" on a card or button: Jogu takes that mood on hover or focus, then
     goes back. data-cue-for names the Jogu by id; without it, the Jogu inside is used. */
  function joguOf(el) { return el && el.jogu; }
  function baseMood(host) { return host.getAttribute("data-jogu") || "open"; }

  var enterers = document.querySelectorAll("[data-enter]");
  if (enterers.length && "IntersectionObserver" in window) {
    var eo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        eo.unobserve(en.target);
        var host = en.target;
        setTimeout(function () { if (joguOf(host)) host.jogu.setMood(host.getAttribute("data-enter")); }, 250);
      });
    }, { threshold: 0.8 });
    enterers.forEach(function (n) { eo.observe(n); });
  }

  document.querySelectorAll("[data-cue]").forEach(function (el) {
    var id = el.getAttribute("data-cue-for");
    var host = id ? document.getElementById(id) : el.querySelector("[data-jogu]");
    if (!host) return;
    var mood = el.getAttribute("data-cue");
    var on = function () { if (joguOf(host)) host.jogu.setMood(mood); };
    var off = function () {
      if (!joguOf(host)) return;
      // A Jogu that already reacted on entering keeps that look; others go back to their base.
      host.jogu.setMood(host.hasAttribute("data-enter") ? host.getAttribute("data-enter") : baseMood(host));
    };
    el.addEventListener("pointerenter", on);
    el.addEventListener("pointerleave", off);
    el.addEventListener("focusin", on);
    el.addEventListener("focusout", off);
  });

  /* ---------- How it works: pinned stage on desktop ---------- */
  if (reduce.matches) return;
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var core = document.querySelector(".core-pin");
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
