/* Jogu: the presence dot, come to life.
   Draws Jogu from the brand book's construction rules (sections 05–08):
   - Body: a perfect circle at rest (r 86 in a 200 box); it only bends in motion.
   - Eyes: circles on an invisible sphere, ±26° from center, 12° base elevation.
     Turning moves them along the sphere; each is scaled by cos(angle).
     Eye height is 1.12× its width.
   - Lids: straight cuts in body color (happy from below, sleepy from above,
     sad from above sloping outward, focus a deep cut from above).
   - No mouth, no shading. One flat ground ellipse in #1C1E23.
   Usage: <div data-jogu="hi" data-ground data-track data-loop></div>
   data-track: eyes follow the pointer. data-loop: the mood's motion repeats
   (as in the brand book); otherwise it plays once, then Jogu breathes. */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var D = Math.PI / 180;
  var R = 86, CX = 100, CY = 102, EYE_W = 14.5, EYE_H = 16.24, E0 = 12;
  var LIME = "#C8F03C", BASEMENT = "#0D0E10", GROUND = "#1C1E23";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(pointer: fine)");
  var uid = 0;
  var all = [];

  var MOODS = {
    open:     { alt: "open",                 lids: [null, null] },
    hi:       { alt: "saying hi",            lids: ["happy", "happy"] },
    looking:  { alt: "looking around",       lids: [null, null], scan: "look" },
    checking: { alt: "checking calendars",   lids: [null, null], scan: "check" },
    joined:   { alt: "happy, a friend joined", lids: [null, null], motion: "pop" },
    locked:   { alt: "celebrating, night locked", lids: ["happy", "happy"], motion: "lock" },
    nudge:    { alt: "winking",              lids: ["happy", null], yaw: 10, motion: "tilt" },
    sleepy:   { alt: "sleepy",               lids: ["sleepy", "sleepy"], pitch: -15, motion: "sag" },
    uhoh:     { alt: "uh-oh",                lids: ["sad", "sad"], pitch: -13, motion: "shake" },
    focus:    { alt: "focused",              lids: ["focus", "focus"] }
  };

  function el(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // One eye on the sphere. side: -1 left, +1 right. yaw/elev in degrees.
  function eyeAt(yaw, elev, side) {
    var t = (yaw + side * 26) * D, e = elev * D;
    var ct = Math.cos(t), ce = Math.cos(e);
    return {
      x: CX + R * ce * Math.sin(t),
      y: CY - R * Math.sin(e),
      rx: Math.max(0.01, EYE_W * ct),
      ry: EYE_H * (1 - 0.6 * (1 - ce / Math.cos(E0 * D))),
      rot: (-0.92 * Math.atan(Math.sin(t) * Math.sin(e))) / D,
      visible: ct > 0.06
    };
  }

  // Straight lid cut, in body color, for one eye.
  function lidFor(type, g, side) {
    if (!type) return null;
    var w = 58, y, rot = g.rot * 0.35;
    if (type === "happy") y = g.y + 0.2 * g.ry;
    else if (type === "sleepy") y = g.y + 0.12 * g.ry - w;
    else if (type === "focus") y = g.y + 0.42 * g.ry - w;
    else if (type === "sad") { y = g.y - 0.12 * g.ry - w; rot = side * 24; }
    return { x: g.x - w / 2, y: y, w: w, rot: rot };
  }

  function Jogu(host) {
    this.host = host;
    this.mood = host.getAttribute("data-jogu") || "open";
    this.loop = host.hasAttribute("data-loop");
    this.track = host.hasAttribute("data-track");
    this.yaw = 0; this.pitch = 0;          // current look (degrees, pitch relative to E0)
    this.tYaw = 0; this.tPitch = 0;        // target look
    this.pointerAt = 0;
    this.blinkUntil = 0;
    this.nextBlink = performance.now() + 1200 + Math.random() * 3000;
    this.visible = true;
    this.build(host.hasAttribute("data-ground"));
    this.setMood(this.mood, { silent: true });
    host.jogu = this;
    all.push(this);
  }

  Jogu.prototype.build = function (ground) {
    var id = "jogu-clip-" + (++uid);
    var svg = el("svg", { viewBox: "0 0 200 200", class: "jogu-svg", role: "img", focusable: "false" });
    var defs = el("defs", {});
    var cp = el("clipPath", { id: id });
    cp.appendChild(el("circle", { cx: CX, cy: CY, r: R }));
    defs.appendChild(cp);
    svg.appendChild(defs);
    if (ground) svg.appendChild(el("ellipse", { cx: 100, cy: 193, rx: 62, ry: 5, fill: GROUND }));
    var body = el("g", { class: "jogu-body" });
    body.appendChild(el("circle", { cx: CX, cy: CY, r: R, fill: LIME }));
    var face = el("g", { "clip-path": "url(#" + id + ")" });
    this.eyes = [];
    this.lids = [];
    for (var i = 0; i < 2; i++) {
      var eye = el("ellipse", { fill: BASEMENT });
      var lid = el("rect", { fill: LIME });
      face.appendChild(eye);
      face.appendChild(lid);
      this.eyes.push(eye);
      this.lids.push(lid);
    }
    body.appendChild(face);
    svg.appendChild(body);
    this.host.textContent = "";
    this.host.appendChild(svg);
    this.svg = svg;
    this.body = body;
    var self = this;
    body.addEventListener("animationend", function () {
      if (!self.loop) self.setMotion(null);
    });
  };

  Jogu.prototype.draw = function () {
    var m = MOODS[this.mood];
    var blinking = performance.now() < this.blinkUntil;
    for (var i = 0; i < 2; i++) {
      var side = i === 0 ? -1 : 1;
      var g = eyeAt(this.yaw, E0 + this.pitch, side);
      var ry = blinking ? g.ry * 0.08 : g.ry;
      var e = this.eyes[i];
      e.setAttribute("cx", g.x.toFixed(2));
      e.setAttribute("cy", g.y.toFixed(2));
      e.setAttribute("rx", g.rx.toFixed(2));
      e.setAttribute("ry", ry.toFixed(2));
      e.setAttribute("transform", "rotate(" + g.rot.toFixed(2) + " " + g.x.toFixed(2) + " " + g.y.toFixed(2) + ")");
      e.style.display = g.visible ? "" : "none";
      var lid = lidFor(m.lids[i], g, side), r = this.lids[i];
      if (!lid) { r.style.display = "none"; continue; }
      r.style.display = "";
      r.setAttribute("x", lid.x.toFixed(2));
      r.setAttribute("y", lid.y.toFixed(2));
      r.setAttribute("width", lid.w);
      r.setAttribute("height", lid.w);
      r.setAttribute("transform", "rotate(" + lid.rot.toFixed(2) + " " + g.x.toFixed(2) + " " + g.y.toFixed(2) + ")");
    }
  };

  Jogu.prototype.setMotion = function (motion) {
    var b = this.body, all = ["m-pop", "m-lock", "m-hop", "m-tilt", "m-sag", "m-shake", "m-breathe"];
    var id = this.motionId = (this.motionId || 0) + 1; // a quick mood change cancels any motion still queued
    all.forEach(function (c) { b.classList.remove(c); });
    if (reduce.matches) return;
    if (!motion) { b.classList.add("m-breathe"); return; }
    if (motion === "lock" && this.loop) motion = "hop";
    var self = this;
    // Restart the animation even if the same class is applied again.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (self.motionId !== id) return;
        all.forEach(function (c) { b.classList.remove(c); });
        b.classList.add("m-" + motion);
      });
    });
  };

  // Change expression. Eyes travel along the sphere; with reduce motion, cross-fade only.
  Jogu.prototype.setMood = function (mood, opts) {
    opts = opts || {};
    if (!MOODS[mood]) return;
    var self = this, m = MOODS[mood];
    var apply = function () {
      self.mood = mood;
      self.tYaw = m.yaw || 0;
      self.tPitch = m.pitch || 0;
      if (reduce.matches || opts.silent) { self.yaw = self.tYaw; self.pitch = self.tPitch; }
      self.svg.setAttribute("aria-label", "Jogu, " + m.alt);
      self.setMotion(m.motion || null);
      self.draw();
    };
    if (reduce.matches && !opts.silent) {
      this.svg.classList.add("jogu-fading");
      setTimeout(function () { apply(); self.svg.classList.remove("jogu-fading"); }, 160);
    } else {
      apply();
    }
  };

  Jogu.prototype.tick = function (now, dt) {
    var m = MOODS[this.mood];
    if (!reduce.matches) {
      var tracking = this.track && now - this.pointerAt < 2500;
      if (!tracking) {
        if (m.scan === "look") {
          var p = (now / 3000) * Math.PI * 2;
          this.tYaw = 34 * Math.sin(p);
          this.tPitch = 3 * Math.cos(2 * p);
        } else if (m.scan === "check") {
          var q = (now / 2600) * Math.PI * 2;
          this.tYaw = 40 * Math.sin(q);
          this.tPitch = 21;
        } else {
          this.tYaw = m.yaw || 0;
          this.tPitch = m.pitch || 0;
        }
      }
      if (now > this.nextBlink) {
        this.blinkUntil = now + 120;
        this.nextBlink = now + 4200 + (Math.random() - 0.5) * 1200;
      }
      // Eye travel settles in about 180 ms.
      var k = 1 - Math.exp(-dt / 60);
      this.yaw += (this.tYaw - this.yaw) * k;
      this.pitch += (this.tPitch - this.pitch) * k;
    }
    this.draw();
  };

  Jogu.prototype.lookAt = function (clientX, clientY) {
    var r = this.host.getBoundingClientRect();
    var dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2);
    var clamp = function (v) { return Math.max(-1, Math.min(1, v)); };
    this.tYaw = clamp(dx / 420) * 34;
    this.tPitch = clamp(-dy / 420) * 26;
    this.pointerAt = performance.now();
  };

  // ---- shared loop ----
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(64, now - last);
    last = now;
    for (var i = 0; i < all.length; i++) if (all[i].visible) all[i].tick(now, dt);
    requestAnimationFrame(frame);
  }

  function mountAll(root) {
    var nodes = (root || document).querySelectorAll("[data-jogu]");
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.target.jogu) en.target.jogu.visible = en.isIntersecting; });
    }, { rootMargin: "100px" }) : null;
    nodes.forEach(function (n) {
      if (n.jogu) return;
      new Jogu(n);
      if (io) io.observe(n);
    });
  }

  window.addEventListener("pointermove", function (ev) {
    if (!finePointer.matches || reduce.matches) return;
    for (var i = 0; i < all.length; i++) if (all[i].track && all[i].visible) all[i].lookAt(ev.clientX, ev.clientY);
  }, { passive: true });

  reduce.addEventListener && reduce.addEventListener("change", function () {
    all.forEach(function (j) { j.setMood(j.mood, { silent: true }); });
  });

  window.Jogu = { mount: mountAll, moods: Object.keys(MOODS) };
  mountAll();
  requestAnimationFrame(frame);
})();
