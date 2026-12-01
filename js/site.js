// Portfolio behaviour. GSAP (ScrollTrigger, Draggable, SplitText, ScrambleText) runs the motion: the hero's skeleton
// (shutter opening, keypoint build-up, pose list), NutriMind's screens stepped through on scroll, the thesis slider, the driver wipe,
// the Spark bars, a detection box that follows you from picture to picture, and headings that decode as they arrive.
// window.FX (portfolio/js/fx.js) adds ThreeUI (the pixel ribbon behind Contact, the Lumen button) and the skills planets.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  gsap.registerPlugin(ScrollTrigger, Draggable, SplitText, ScrambleTextPlugin);

  // Skills, from the CVs. The number is how many projects on this page use the skill; it sets the planet's size and its moons.
  const GROUPS = [
    { name: "Vision and machine learning", colour: "#E58C7A", skills: [
      ["PyTorch", 3, "The two image models in my thesis, YOLO detectors, and NutriMind's own models: the meal-photo pair, the food search and the coach."],
      ["YOLO", 2, "Spotting safety gear (97.5% accuracy) and watching drivers."],
      ["Model testing", 4, "Checking how good a model really is and where it fails: safety gear, driver monitoring, my thesis and NutriMind AI."],
      ["Optimisation", 1, "Meal plans that fit a budget and still hit calorie and protein goals, in NutriMind AI."]] },
    { name: "Working with data", colour: "#5DB08F", skills: [
      ["Python", 5, "Used in five of my six projects: cleaning data, training and testing models, and the NutriMind AI server."],
      ["pandas · NumPy", 2, "Cleaning and checking 1.28 million hotel records; getting image data ready."],
      ["SQL", 2, "Reading 83 tables from the hotel's booking system; the database behind NutriMind AI."],
      ["Spark · Scala", 1, "Air pollution project: cleaning, studying and predicting 500,000 readings."]] },
    { name: "Reports and dashboards", colour: "#4F8FC9", skills: [
      ["Power BI", 1, "The hotel's ten-page report for its managers."],
      ["DAX", 1, "126 calculations behind the hotel report."]] },
  ];
  const SKILLS = GROUPS.flatMap((g, group) => g.skills.map(([name, uses, note]) => ({ name, uses, note, group, colour: g.colour })));
  const PROMPT = "<strong>Pick a skill.</strong>Its note says where I used it.";
  $("#skill-groups").innerHTML = GROUPS.map((g) => `<div><h3><i style="background:${g.colour}"></i>${g.name}</h3><ul class="chips">${
    g.skills.map(([n]) => `<li tabindex="0">${n}</li>`).join("")}</ul></div>`).join("");
  const chips = $$("#skill-groups li");
  let orbits = null, hotelWheel = null, hotelWord = null;
  function pick(i) {
    const s = SKILLS[i];
    $("#skill-reading").innerHTML = s ? `<strong>${s.name}</strong>${s.note}` : PROMPT;
    chips.forEach((c, k) => c.setAttribute("aria-current", String(k === i)));
    orbits?.update({ picked: i ?? null });
  }
  pick(null);
  chips.forEach((c, i) => {
    c.addEventListener("click", () => pick(i));
    c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(i); } });
  });

  // Light and dark. The planets' rings follow; the hero's camera view stays dark in both.
  const FRAME = { light: "#26323B", dark: "#DCE3E8" };
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("hp-theme", t); } catch { /* private window: lasts this visit only */ }
    const b = $("#theme-toggle");
    b.setAttribute("aria-pressed", String(t === "dark"));
    b.innerHTML = t === "dark" ? SUN : MOON;
    orbits?.update({ frame: FRAME[t] });
    hotelWheel?.update({ frame: FX.THEMES[t].frame });
    hotelWord?.update({ theme: t });
  }
  // The new theme is scraped on from the button in the top-right corner: a diagonal edge with torn teeth sweeps across the page.
  $("#theme-toggle").addEventListener("click", () => {
    const go = () => setTheme(theme() === "dark" ? "light" : "dark");
    if (reduced || !document.startViewTransition) return go();
    const W = innerWidth, H = innerHeight, N = 30, R = 16;
    const teeth = Array.from({ length: N + 1 }, (_, i) => (i % 2 ? 1 : -1) * R * (.5 + Math.random()));
    // The uncovered corner: from (W - d, 0) to (W, d), each point pushed off the edge by its tooth.
    const cut = (d) => `polygon(${W}px 0px, ${teeth.map((o, i) => { const s = i / N; return `${(W - d + d * s - o).toFixed(1)}px ${(d * s + o).toFixed(1)}px`; }).join(", ")})`;
    const frames = Array.from({ length: 16 }, (_, k) => ({ clipPath: cut((W + H + 3 * R) * k / 15) }));
    document.startViewTransition(go).ready.then(() => document.documentElement.animate(frames,
      { duration: 950, easing: "cubic-bezier(.7, 0, .3, 1)", pseudoElement: "::view-transition-new(root)" }));
  });

  // WebGL pieces. Without WebGL the camera view stays dark, Contact keeps a plain band and the skills keep their names and notes.
  const webgl = !!(window.FX && document.createElement("canvas").getContext("webgl2"));
  if (webgl) {
    try {
      FX.mountRibbon($("#contact-bg"), { pointerAmount: 1.2, hue: 165, speed: reduced ? 0 : 1 });
      // The ribbon follows the pointer on its own canvas; the text sits on top, so pass the pointer through.
      $("#contact").addEventListener("pointermove", (e) => $("#contact-bg canvas")?.dispatchEvent(new PointerEvent("pointermove", { clientX: e.clientX, clientY: e.clientY })));
      // Hotel: the project's 3D showcase, live. Occupancy by month, October 2025 to September 2026 (already public in the
      // preview), coloured as in the dashboard; a picked paddle turns to the top.
      const OCC = [.34, .14, .19, .21, .20, .22, .24, .42, .78, .67, .56, .60], band = (v) => (v >= .5 ? "#E58C7A" : v >= .3 ? "#E3A93C" : "#4F8FC9");
      let month = null;
      hotelWheel = FX.mountWheel($("#hotel-wheel"), { values: OCC, colour: band, frame: FX.THEMES[theme()].frame, picked: null, still: reduced, distance: 5.6,
        onPick: (i) => hotelWheel.update({ picked: (month = month === i ? null : i) }), onMiss: () => hotelWheel.update({ picked: (month = null) }) });
      hotelWord = FX.mountLogo($("#hotel-word"), { word: "hotel analysis", theme: theme(), still: reduced, className: "showcase-wordmark" });
      orbits = FX.mountOrbits($("#orbits"), { skills: SKILLS, frame: FRAME[theme()], picked: null,
        onPick: pick, onMiss: () => pick(null), still: reduced, distance: 12 });
    } catch (e) { console.warn("Effects unavailable:", e.message); }
  }
  if (!orbits) $("#orbits").closest(".orbit-side").hidden = true;
  if (!hotelWheel) $(".showcase").hidden = true;
  setTheme(theme());

  // ThreeUI's Lumen button for Copy email, recoloured to the coral accent. The plain button stays if the effects bundle is missing.
  let copyButton = null;
  const copyEmail = () => {
    const say = (msg) => { if (copyButton) copyButton.update({ label: msg }); else $("#copy-email").textContent = msg; };
    const done = (msg) => { say(msg); setTimeout(() => say("Copy email"), 2200); };
    navigator.clipboard?.writeText("harshprajapati2783@gmail.com").then(() => done("Copied"), () => done("Copy failed")) ?? done("Copy failed");
  };
  $("#copy-email").addEventListener("click", copyEmail);
  if (window.FX) {
    const glow = (key, label, onClick) => { const box = $(`[data-glow="${key}"]`); box.textContent = ""; return FX.mountButton(box, { label, hue: 112, onClick }); };
    copyButton = glow("copy", "Copy email", copyEmail);
  }

  // Hero: the skeleton over a plain gradient that changes over time. Under it, the model's output for five keypoints
  // (refreshed about six times a second, so it stays readable) and the poses: all of them in turn, or one picked to stay on.
  const camView = $(".cam-view"), cvs = $("#pose"), picker = $(".poses"), poseName = $(".ro-pose");
  // The background: a straight two-colour gradient. GSAP moves its colours from pair to pair (4 s each) and turns it slowly.
  const feed = $("#cam-feed"), TONES = [["#1B2550", "#1D5A63"], ["#1D5A63", "#4B2F94"], ["#4B2F94", "#B9503B"], ["#B9503B", "#1B2550"]];
  gsap.set(feed, { "--g1": TONES[0][0], "--g2": TONES[0][1], "--ga": "160deg" });
  if (!reduced) {
    const shift = gsap.timeline({ repeat: -1, defaults: { duration: 4, ease: "sine.inOut" } });
    [...TONES.slice(1), TONES[0]].forEach(([a, b]) => shift.to(feed, { "--g1": a, "--g2": b }));
    gsap.to(feed, { "--ga": "520deg", duration: 40, ease: "none", repeat: -1 });
  }
  const KEYS = [["nose", "nose"], ["wrR", "right wrist"], ["wrL", "left wrist"], ["knR", "right knee"], ["anL", "left ankle"]];
  $(".ro-list").innerHTML = KEYS.map(([, n]) => `<div><dt>${n}</dt><dd>–</dd></div>`).join("");
  const cells = $$(".ro-list dd");
  let shown = "", lastText = -1;
  const pose = poseFigure(cvs, { onFrame: (Q, f, box, t) => {
    if (f.name !== shown) {
      shown = f.name;
      if (reduced) poseName.textContent = f.name;
      else gsap.to(poseName, { duration: .6, scrambleText: { text: f.name, chars: "lowerCase", speed: .7 } });
      [...picker.children].forEach((li) => { if (li.dataset.name !== "*") li.classList.toggle("on", li.dataset.name === f.name); });
    }
    if (t - lastText > .15 || t < lastText) {
      lastText = t;
      KEYS.forEach(([k], i) => { cells[i].textContent = `${Math.round(Q[k].X)}, ${Math.round(Q[k].Y)}  ${(f.conf - .02 * i).toFixed(2)}`; });
    }
  } });
  picker.innerHTML = `<li data-name="*" class="all on"><button type="button" data-i="-1" aria-pressed="true">all poses</button></li>` +
    pose.names.map((n, i) => `<li data-name="${n}"><button type="button" data-i="${i}" aria-pressed="false">${n}</button></li>`).join("");
  picker.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const i = +b.dataset.i;
    if (i < 0) pose.play(); else pose.hold(i);
    $(".all", picker).classList.toggle("on", i < 0);
    $$("button", picker).forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
  });

  // Opening: the view opens like a shutter, then a scan line runs down it while the model's keypoints appear one by one,
  // the bones grow between them and the detection box lands last. With reduced motion the figure is simply there.
  const scan = $(".scan");
  if (!reduced) {
    const build = { p: 0 };
    pose.reveal(0);
    gsap.timeline({ delay: .3 })
      .fromTo(camView, { clipPath: "inset(50% 0% 50% 0% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", duration: .9, ease: "expo.inOut" })
      .fromTo(scan, { top: "0%", autoAlpha: 1 }, { top: "100%", duration: 1.5, ease: "power1.inOut" }, "-=.15")
      .to(build, { p: 1, duration: 2.3, ease: "none", onUpdate: () => pose.reveal(build.p) }, "<")
      .to(scan, { autoAlpha: 0, duration: .3 }, "<1.3");
  } else scan.remove();

  // Entrances: the name rises line by line, the rest fades up as it scrolls in. Nothing moves with reduced motion.
  if (!reduced) {
    const name = SplitText.create("#name", { type: "lines" });
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(name.lines, { y: 40, autoAlpha: 0, duration: 1, stagger: .1, onComplete: () => name.revert() })
      .from(".hero .lead, .hero .links", { y: 16, autoAlpha: 0, duration: .7, stagger: .08 }, "-=.6")
      .from(".cam", { autoAlpha: 0, y: 24, duration: .9 }, "<");
    $$(".reveal").forEach((el) => gsap.from(el, { y: 28, autoAlpha: 0, duration: .8, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
  }

  // NutriMind: the page holds still while you scroll through the app's four screens. The names under it also switch.
  const shots = $$(".app-frame img"), appSteps = $$(".app-steps li");
  let screen = -1;
  const show = (i) => {
    if (i === screen) return;
    screen = i;
    shots.forEach((s, k) => gsap.to(s, { autoAlpha: k === i ? 1 : 0, duration: reduced ? 0 : .35, overwrite: true }));
    appSteps.forEach((s, k) => s.classList.toggle("on", k === i));
  };
  show(0);
  appSteps.forEach((s, k) => $("button", s).addEventListener("click", () => show(k)));
  if (!reduced) ScrollTrigger.create({ trigger: ".nutri", start: "top top", end: () => "+=" + innerHeight * 2, pin: true,
    onUpdate: (st) => show(Math.min(shots.length - 1, Math.floor(st.progress * shots.length))) });

  // Thesis: one slider from the outline (0) through pix2pix and CycleGAN to the real photo (3); pictures cross-fade between stops.
  const stage = $$(".gen-stage img"), knob = $(".gen-knob"), track = $(".gen-track"), stops = $$(".gen-stops li");
  const NAMES = ["Outline", "pix2pix", "CycleGAN", "Real photo"], KINDS = ["edges", "pix2pix", "cyclegan", "real"];
  const maxX = () => track.clientWidth;
  const setStep = (v) => {
    stage.forEach((img, i) => { img.style.opacity = Math.max(0, 1 - Math.abs(v - i)); });
    const near = Math.round(v);
    stops.forEach((s, i) => s.classList.toggle("on", i === near));
    knob.setAttribute("aria-valuenow", near); knob.setAttribute("aria-valuetext", NAMES[near]);
  };
  const at = () => gsap.getProperty(knob, "x") / maxX() * 3;
  const goTo = (i, duration = .6) => gsap.to(knob, { x: i / 3 * maxX(), duration: reduced ? 0 : duration, ease: "power2.inOut", overwrite: true,
    onUpdate: () => setStep(at()) });
  const [drag] = Draggable.create(knob, { type: "x", bounds: { minX: 0, maxX: maxX() }, onDrag: () => setStep(at()),
    onDragEnd: () => goTo(Math.round(at()), .3) });
  addEventListener("resize", () => { drag.applyBounds({ minX: 0, maxX: maxX() }); gsap.set(knob, { x: Math.round(at()) / 3 * maxX() }); });
  knob.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) { e.preventDefault(); goTo(Math.min(3, Math.max(0, Math.round(at()) + step)), .3); }
  });
  stops.forEach((s, i) => $("button", s).addEventListener("click", () => goTo(i)));
  setStep(0);
  const cars = $$(".gen-cars button");
  cars.forEach((b, car) => b.addEventListener("click", () => {
    stage.forEach((img, i) => { img.src = `img/car${car}_${KINDS[i]}.webp`; });
    cars.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
  }));
  // Played once as it comes into view, so the change from outline to photo is seen without touching anything.
  if (!reduced) ScrollTrigger.create({ trigger: ".gen", start: "top 60%", once: true, onEnter: () => goTo(3, 2.4) });

  // Driver monitoring: drag the line between the two models' detections (pointer anywhere on the picture, or arrow keys).
  const view = $(".wipe-view"), handle = $(".wipe-handle");
  const setX = (pct) => { pct = Math.min(100, Math.max(0, pct)); view.style.setProperty("--x", pct + "%"); handle.setAttribute("aria-valuenow", Math.round(pct)); };
  const fromPointer = (x) => { const r = view.getBoundingClientRect(); setX((x - r.left) / r.width * 100); };
  Draggable.create(handle, { type: "x", trigger: view, cursor: "ew-resize",
    onPress() { fromPointer(this.pointerX); }, onDrag() { fromPointer(this.pointerX); gsap.set(handle, { x: 0 }); } });
  handle.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
    if (step) { e.preventDefault(); setX(+handle.getAttribute("aria-valuenow") + step); }
  });

  // Spark: average fine dust from the Pollution_Realistic README (real runs on made-up data); each pair is a condition and its comparison.
  const PAIRS = [["Rush hour", 50.2, "Rest of the day", 34.8], ["Six worst stations", 46.9, "The other 44", 37.6], ["Marathon days", 59.6, "Days with no event", 37.7]];
  const X0 = 170, BAR = 380, TOP = 65, H = 30, ROW = 2 * H + 46;
  const bar = (label, v, y, cls) => `<text x="0" y="${y + H / 2 + 5}">${label}</text>` +
    `<rect class="${cls}" x="${X0}" y="${y}" width="${(v / TOP * BAR).toFixed(1)}" height="${H}" rx="4"/>` +
    `<text class="num" x="${(X0 + v / TOP * BAR + 10).toFixed(1)}" y="${y + H / 2 + 5}">${v}</text>`;
  $("#spark-chart").insertAdjacentHTML("beforeend", `<svg viewBox="0 0 600 ${(PAIRS.length - 1) * ROW + 2 * H + 6}" aria-hidden="true">${
    PAIRS.map(([a, va, b, vb], r) => bar(a, va, r * ROW, "hi") + bar(b, vb, r * ROW + H + 6, "lo")).join("")}</svg>`);
  if (!reduced) gsap.from("#spark-chart rect", { attr: { width: 0 }, duration: 1, ease: "power2.out", stagger: .08,
    scrollTrigger: { trigger: "#spark-chart", start: "top 75%", once: true } });

  if (!reduced) {
    // Headings and the big numbers decode as they scroll in. Triggers inside the pinned NutriMind section need to know it.
    const pinnedIn = (el) => (el.closest(".nutri") ? ".nutri" : undefined);
    $$(".proj h3, main section h2, .result strong, .tests dd").forEach((el) => {
      const text = el.textContent;
      ScrollTrigger.create({ trigger: el, start: "top 88%", once: true, pinnedContainer: pinnedIn(el),
        onEnter: () => gsap.to(el, { duration: 1.1, scrambleText: { text, chars: /[0-9]/.test(text) ? "0123456789" : "lowerCase", speed: .6, revealDelay: .25 } }) });
    });

    // The hero's detection box follows you down the page: it locks onto each project's picture with a label,
    // trailing a little like a tracker, and lets go between them.
    const tracker = $(".tracker"), tag = $("span", tracker), PAD = 10;
    const to = (prop) => gsap.quickTo(tracker, prop, { duration: .55, ease: "power3.out" });
    const qx = to("x"), qy = to("y"), qw = to("width"), qh = to("height");
    const start = $(".cam-view").getBoundingClientRect();
    gsap.set(tracker, { x: start.left, y: start.top, width: start.width, height: start.height, autoAlpha: 0 });
    // Each frame, follow whichever picture is in the middle of the screen (not toggle order, which races when two swap at once).
    const spots = $$("[data-track]").map((el) => ScrollTrigger.create({ trigger: el, start: "top 70%", end: "bottom 30%", pinnedContainer: pinnedIn(el) }));
    let target = null;
    gsap.ticker.add((time) => {
      // Pictures side by side are in view together (the two L&T frames): the box takes turns, 2.5 seconds on each.
      const live = spots.filter((st) => st.isActive), next = live.length ? live[Math.floor(time / 2.5) % live.length].trigger : null;
      if (next !== target) {
        target = next;
        gsap.to(tracker, { autoAlpha: target ? 1 : 0, duration: .25 });
        if (target) gsap.to(tag, { duration: .6, scrambleText: { text: target.dataset.track, chars: "lowerCase", speed: .8 } });
      }
      if (!target) return;
      const r = target.getBoundingClientRect();
      qx(r.left - PAD); qy(r.top - PAD); qw(r.width + 2 * PAD); qh(r.height + 2 * PAD);
    });
  }
  ScrollTrigger.sort(); // some triggers further down were made before the NutriMind pin; put them back in page order
  ScrollTrigger.refresh();
})();
