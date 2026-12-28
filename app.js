/* Ladybugs that wander across the page now and then.
   One or two walk in from an edge every half minute or so, meander across the
   visible area with a crawling wobble, stop to think every now and then, and
   eventually stroll back off screen. */
(function () {
  "use strict";

  var meadow = document.getElementById("meadow");
  if (!meadow) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var SPRITE = "/assets/ladybug.png";
  var MAX_BUGS = 4;                   // never a swarm
  var FIRST_DELAY = [2500, 6000];     // ms before the first visitor
  var GAP = [22000, 58000];           // ms between visits
  var GROUP = [0.52, 0.86];           // <.52 one bug, <.86 two, else three
  var LIFETIME = 16;                  // seconds of wandering before it heads out

  var bugs = [];
  var lastTime = 0;
  var frame = null;
  var timer = null;

  function rand(min, max) { return min + Math.random() * (max - min); }
  function pick(range) { return rand(range[0], range[1]); }
  function viewport() { return { w: window.innerWidth, h: window.innerHeight }; }

  /* Somewhere comfortably inside the frame, where it can actually be seen. */
  function wanderTarget() {
    var v = viewport();
    return { x: rand(v.w * 0.12, v.w * 0.88), y: rand(v.h * 0.12, v.h * 0.88) };
  }

  function entryPoint(size) {
    var v = viewport();
    var pad = size * 1.4;
    var edge = Math.floor(rand(0, 4));
    if (edge === 0) return { x: rand(v.w * 0.15, v.w * 0.85), y: -pad };
    if (edge === 1) return { x: v.w + pad, y: rand(v.h * 0.15, v.h * 0.85) };
    if (edge === 2) return { x: rand(v.w * 0.15, v.w * 0.85), y: v.h + pad };
    return { x: -pad, y: rand(v.h * 0.15, v.h * 0.85) };
  }

  /* Heading straight at the nearest edge. */
  function exitHeading(bug) {
    var v = viewport();
    return [
      { d: bug.y, a: -Math.PI / 2 },
      { d: v.w - bug.x, a: 0 },
      { d: v.h - bug.y, a: Math.PI / 2 },
      { d: bug.x, a: Math.PI }
    ].sort(function (a, b) { return a.d - b.d; })[0].a;
  }

  function spawn() {
    if (bugs.length >= MAX_BUGS) return;

    var size = rand(30, 50);
    var start = entryPoint(size);
    var target = wanderTarget();

    var el = document.createElement("img");
    el.className = "ladybug";
    el.src = SPRITE;
    el.alt = "";
    el.decoding = "async";
    el.style.width = size.toFixed(1) + "px";

    var bug = {
      el: el,
      size: size,
      x: start.x,
      y: start.y,
      heading: Math.atan2(target.y - start.y, target.x - start.x),
      target: target,
      speed: rand(26, 50),
      age: 0,
      wobble: rand(0, Math.PI * 2),
      wobbleRate: rand(7, 11),
      drift: rand(0, Math.PI * 2),
      pause: 0,
      nextPause: rand(3, 8),
      leaving: false
    };

    draw(bug);
    meadow.appendChild(el);
    bugs.push(bug);
    requestAnimationFrame(function () { el.classList.add("is-visible"); });
  }

  function draw(bug) {
    /* The sprite is drawn head-up, so rotate by heading + 90deg to face the
       direction of travel; the sway is the side-to-side of a real crawl. */
    var sway = Math.sin(bug.wobble) * 3.4;
    var bob = Math.sin(bug.wobble * 2) * 0.45;
    var deg = bug.heading * 180 / Math.PI + 90 + sway;
    bug.el.style.transform =
      "translate3d(" + (bug.x - bug.size / 2).toFixed(2) + "px," +
      (bug.y - bug.size / 2 + bob).toFixed(2) + "px,0) rotate(" + deg.toFixed(2) + "deg)";
  }

  function retire(bug) {
    var el = bug.el;
    el.classList.remove("is-visible");
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1000);
  }

  function leave(bug) {
    if (bug.leaving) return;
    bug.leaving = true;
    bug.target = null;
    bug.exit = exitHeading(bug);
    bug.speed *= 1.6;          // a purposeful walk, not a dawdle
    bug.nextPause = Infinity;
  }

  function step(dt) {
    var v = viewport();
    var margin = 160;

    for (var i = bugs.length - 1; i >= 0; i--) {
      var bug = bugs[i];
      bug.age += dt;

      if (bug.pause > 0) {
        bug.pause -= dt;
        bug.wobble += dt * 2.2;            // a twitch while standing still
        draw(bug);
        continue;
      }

      var want;
      if (bug.leaving) {
        want = bug.exit;                   // straight out, never turning back
      } else {
        var dx = bug.target.x - bug.x;
        var dy = bug.target.y - bug.y;
        if (dx * dx + dy * dy < 60 * 60) {
          if (bug.age > LIFETIME) { leave(bug); }
          else { bug.target = wanderTarget(); dx = bug.target.x - bug.x; dy = bug.target.y - bug.y; }
        }
        /* Steer toward the target, but wander around the straight line so the
           path curves the way a real beetle's does. */
        bug.drift += dt * 0.7;
        want = bug.leaving ? bug.exit : Math.atan2(dy, dx) + Math.sin(bug.drift) * 0.5;
      }
      var diff = Math.atan2(Math.sin(want - bug.heading), Math.cos(want - bug.heading));
      bug.heading += Math.max(-1.6 * dt, Math.min(1.6 * dt, diff));

      bug.x += Math.cos(bug.heading) * bug.speed * dt;
      bug.y += Math.sin(bug.heading) * bug.speed * dt;
      bug.wobble += dt * bug.wobbleRate;

      bug.nextPause -= dt;
      if (bug.nextPause <= 0) {
        bug.pause = rand(0.5, 1.8);
        bug.nextPause = rand(4, 10);
      }

      if (!bug.leaving && bug.age > LIFETIME + 8) leave(bug);

      draw(bug);

      var gone =
        bug.x < -margin || bug.x > v.w + margin ||
        bug.y < -margin || bug.y > v.h + margin;
      if ((gone && (bug.leaving || bug.age > 6)) || bug.age > LIFETIME + 45) {
        retire(bug);
        bugs.splice(i, 1);
      }
    }
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (!lastTime) lastTime = now;
    var dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (bugs.length) step(dt);
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!document.hidden) {
        var roll = Math.random();
        var party = roll < GROUP[0] ? 1 : roll < GROUP[1] ? 2 : 3;
        spawn();
        for (var n = 1; n < party; n++) setTimeout(spawn, rand(600, 3200) * n);
      }
      schedule(pick(GAP));
    }, delay);
  }

  function start() {
    if (reduceMotion.matches) return;
    frame = requestAnimationFrame(loop);
    schedule(pick(FIRST_DELAY));
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = null;
    lastTime = 0;
    while (bugs.length) { retire(bugs.pop()); }
  }

  /* Keep targets inside the frame when the window changes shape. */
  window.addEventListener("resize", function () {
    var v = viewport();
    for (var i = 0; i < bugs.length; i++) {
      var bug = bugs[i];
      if (bug.leaving) bug.exit = exitHeading(bug);
      else bug.target = {
        x: Math.min(Math.max(bug.target.x, v.w * 0.12), v.w * 0.88),
        y: Math.min(Math.max(bug.target.y, v.h * 0.12), v.h * 0.88)
      };
    }
  });

  document.addEventListener("visibilitychange", function () {
    /* Reset the clock so nobody teleports after a tab comes back. */
    lastTime = 0;
    if (document.hidden) clearTimeout(timer);
    else if (!reduceMotion.matches) schedule(pick(GAP));
  });

  reduceMotion.addEventListener("change", function () {
    stop();
    start();
  });

  new Image().src = SPRITE;
  start();
})();
