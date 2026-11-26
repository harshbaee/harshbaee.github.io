// A pose-detection figure for the hero: one body rig moves through 18 everyday poses and turns in 3D, drawn as
// keypoints and bones inside a detection box ("person, standing 0.97"). Plain canvas, no model files.
// Colours come from --pose-ink and --pose-paper on the canvas or its parents.
// opts.onFrame(Q, f, box, t) hands out each frame's keypoints in canvas pixels.
// It plays all the poses in turn; hold(i) blends into pose i and stays there, play() goes back to all of them.
// reveal(p), p from 0 to 1, builds the drawing up for the opening: keypoints one by one, then the bones, then the box.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function poseFigure(cv, opts = {}) {
  const g = cv.getContext("2d"), CORAL = "#E58C7A", MINT = "#5DB08F";
  const V = (x, y, z) => ({ x, y, z });
  const at = (o, d, l) => V(o.x + d.x * l, o.y + d.y * l, o.z + d.z * l);
  // A limb hanging down, swung out to the side by `out` and forwards by `fwd` (radians).
  const dir = (side, out, fwd) => V(side * Math.sin(out), -Math.cos(out) * Math.cos(fwd), Math.cos(out) * Math.sin(fwd));
  const leg = (h = 0, k = .06, a = .05, sa = a) => ({ h, k, a, sa });  // hip forwards, knee bend, out to the side (shin: sa)
  const arm = (s = .05, b = .12, e = .15, f = 0) => ({ s, b, e, f });  // shoulder forwards, out to the side, elbow bend, forearm lift
  const POSES = [
    // Every pose keeps moving a little: weight shifts, breathing, head and arm movements.
    ["standing", .97, (t) => { const s = Math.sin(t * 1.1);
      return { lean: .015 * Math.sin(t * .9), head: .06 * Math.sin(t * .7), breathe: .008 * Math.sin(t * 2), legs: [leg(0, .06, .05 + .015 * s), leg(0, .06, .05 - .015 * s)],
        arms: [arm(.05 + .08 * s, .12 + .04 * Math.sin(t * 1.6), .15 + .1 * s), arm(.05 - .08 * s, .12 + .04 * Math.sin(t * 1.3), .15 - .1 * s)] }; }],
    ["walking", .95, (t) => { const p = t * 4.2, step = (q) => leg(.42 * Math.sin(q), .06 + .6 * Math.max(0, Math.sin(q + 1.6)), .04);
      return { legs: [step(p), step(p + Math.PI)], arms: [arm(-.38 * Math.sin(p), .1, .4), arm(.38 * Math.sin(p), .1, .4)] }; }],
    ["waving", .93, (t) => ({ lean: .03 * Math.sin(t * 3), head: .08 * Math.sin(t * 4.5), legs: [leg(0, .06, .08), leg(0, .06, .08)],
      arms: [arm(.05 + .1 * Math.sin(t * 3), .12, .2), arm(.25, 1.35 + .12 * Math.sin(t * 4.5), .05, 1.25 + .38 * Math.sin(t * 9))] })],
    ["running", .91, (t) => { const p = t * 7, stride = (q) => leg(.15 + .75 * Math.sin(q), .25 + 1.3 * Math.max(0, Math.sin(q + 1.3)), .04);
      return { lean: .22, legs: [stride(p), stride(p + Math.PI)], arms: [arm(-.75 * Math.sin(p), .12, 1.45), arm(.75 * Math.sin(p), .12, 1.45)], air: .05 * Math.abs(Math.sin(p)) }; }],
    ["jumping", .92, (t) => { const q = Math.sin(t * 5.4), up = Math.max(0, q), dip = Math.max(0, -q);
      const l = leg(.7 * dip, 1.4 * dip + .1 * up, .06 + .32 * up), a = arm(-.5 * dip, .15 + 2.4 * up, .2);
      return { lean: .25 * dip, legs: [l, l], arms: [a, a], air: .28 * up }; }],
    ["kicking", .90, (t) => { const up = Math.max(0, Math.sin(t * 4)), cock = Math.max(0, Math.cos(t * 4)) * up, a = arm(.75, .25, 1.75);
      return { lean: -.18 * up, legs: [leg(.1 + 1.35 * up, .1 + 1.5 * cock, .06), leg(-.08, .12, .06)], arms: [a, a] }; }],
    ["boxing", .92, (t) => { const s = Math.sin(t * 6), jab = (p) => arm(.75 + .8 * p, .25 - .15 * p, 1.75 * (1 - p));
      return { turn: .35, lean: .12, breathe: .012 * Math.abs(Math.cos(t * 6)), legs: [leg(.3, .25, .14), leg(-.25, .25, .14)], arms: [jab(Math.max(0, s)), jab(Math.max(0, -s))] }; }],
    ["lunging", .93, (t) => { const d = .5 + .5 * Math.sin(t * 2.4), a = arm(1.45, .14, 0);
      return { lean: .06, legs: [leg(.95 + .3 * d, .8 + .45 * d, .07), leg(-.3 - .15 * d, .63 + .08 * d, .07)], arms: [a, a] }; }],
    ["crouching", .94, (t) => { const s = Math.sin(t * 2.4);
      return { lean: .55 + .05 * s, head: -.35 + .1 * Math.sin(t * 1.2), breathe: .02 * s, legs: [leg(1.2, 2.25, .18), leg(1.2, 2.25, .18)],
        arms: [arm(.95 + .25 * s, .18, .7 - .3 * s), arm(.95 - .25 * s, .18, .7 + .3 * s)] }; }],
    // Floor poses are seen side on (turn). Elbows flare out as the body drops; the tilt keeps hands and toes on the floor.
    ["push-up", .91, (t) => { const b = .15 + .8 * (.5 + .5 * Math.sin(t * 3)), lean = Math.acos((.3 * Math.cos(b) + .19) / 1.39), a = arm(0, b, 0, -b);
      return { turn: 1.3, lean, head: -.25, hands: true, legs: [leg(-lean, 0), leg(-lean, 0)], arms: [a, a] }; }],
    ["crawling", .88, (t) => { const s = Math.sin(t * 3.2);
      return { turn: 1.3, lean: 1.5, head: -.7, hands: true, legs: [leg(.1 + .25 * s, 1.6 + .2 * s, .1), leg(.1 - .25 * s, 1.6 - .2 * s, .1)], arms: [arm(-.25 * s, .08, .1), arm(.25 * s, .08, .1)] }; }],
    ["kneeling", .89, (t) => { const s = Math.sin(t * 3); // tying a lace: one hand works, the body rocks a little
      return { lean: .05 + .05 * Math.sin(t * 1.5), head: -.1 + .1 * Math.sin(t * 1.5), legs: [leg(1.45, 1.45, .06), leg(-.05, 1.6, .06)],
        arms: [arm(.7 + .25 * s, .12, 1 + .35 * s), arm(.15 + .1 * Math.sin(t * 1.5), .1, .2)] }; }],
    ["lying", .87, (t) => ({ turn: 1.3, lean: -1.5, head: .25, breathe: .01 * Math.sin(t * 1.6),
      legs: [leg(2.15 + .08 * Math.sin(t * 1.2), 1.45, .06), leg(1.52 + .06 * Math.sin(t * .9), .04, .06)],
      arms: [arm(1.45 + .3 * Math.sin(t * 1.3), .25, .2 + .2 * Math.sin(t * 1.3)), arm(1.45, .25, 0)] })],
    ["meditating", .93, (t) => ({ head: .12 + .03 * Math.sin(t * 1.4), breathe: .008 * Math.sin(t * 1.4),
      legs: [leg(1.57, 0, .9, -1.25), leg(1.57, 0, .9, -1.25)],
      arms: [arm(.5, .35 + .06 * Math.sin(t * 1.4), .2 + .05 * Math.sin(t * 1.4)), arm(.5, .35 + .06 * Math.sin(t * 1.4 + 1), .2 + .05 * Math.sin(t * 1.4 + 1))] })],
    ["sitting", .96, (t) => { const s = Math.sin(t * 2.4), g = Math.sin(t * 1.8); // legs swing, one hand talks
      return { lean: .08 + .03 * g, head: .08 * g, legs: [leg(1.5, 1.45 + .3 * s, .1), leg(1.5, 1.45 - .3 * s, .1)],
        arms: [arm(.55 + .2 * g, .12, .85 + .3 * g), arm(.55, .12, .85)] }; }],
    ["bending", .90, (t) => ({ lean: 1.15 + .1 * (1 + Math.sin(t * 1.8)), head: .15, legs: [leg(-.05, .02, .07), leg(-.05, .02, .07)],
      arms: [arm(.1 + .25 * Math.sin(t * 1.8), .06, .05), arm(.1 - .25 * Math.sin(t * 1.8), .06, .05)] })],
    ["balancing", .91, (t) => { const s = Math.sin(t * 1.5);
      return { lean: .03 * s, legs: [leg(1.45, 1.55, .08), leg(-.02, .04, .03)], arms: [arm(0, 1.48 + .1 * s, 0), arm(0, 1.48 - .1 * s, 0)] }; }],
    ["stretching", .95, (t) => { const s = Math.sin(t * 2); // reach left, reach right, up on the toes
      return { air: .03 * Math.max(0, s), head: -.1 + .1 * s, legs: [leg(0, .04, .14 + .04 * s), leg(0, .04, .14 - .04 * s)],
        arms: [arm(0, 2.85 + .18 * s, .05), arm(0, 2.85 - .18 * s, .05)] }; }],
  ];
  // Joint positions in metres for one pose, standing on the ground (y = 0); also returns how high it is off the ground.
  function rig(p) {
    const lean = p.lean || 0, up = V(0, Math.cos(lean), Math.sin(lean)), J = {}, hl = lean + (p.head || 0);
    J.pelvis = V(0, 1 + (p.breathe || 0), 0);
    J.neck = at(J.pelvis, up, .56);
    J.head = at(J.neck, V(0, Math.cos(hl), Math.sin(hl)), .16);
    // The face keypoints a pose model also finds (COCO's 17): nose, eyes and ears. They show which way the head faces.
    const fwd = V(0, -Math.sin(hl), Math.cos(hl)), face = (x, f, u) => V(J.head.x + x, J.head.y + fwd.y * f + Math.cos(hl) * u, J.head.z + fwd.z * f + Math.sin(hl) * u);
    J.nose = face(0, .1, -.01); J.eyeL = face(-.035, .085, .03); J.eyeR = face(.035, .085, .03); J.earL = face(-.09, 0, .01); J.earR = face(.09, 0, .01);
    [-1, 1].forEach((side, n) => {
      const k = n ? "R" : "L", l = p.legs[n], a = p.arms[n];
      const hip = J["hip" + k] = V(side * .1, J.pelvis.y - .03, 0);
      const knee = J["kn" + k] = at(hip, dir(side, l.a, l.h), .45);
      const ankle = J["an" + k] = at(knee, dir(side, l.sa, l.h - l.k), .44);
      J["to" + k] = V(ankle.x, ankle.y - .05, ankle.z + .12);
      const sh = J["sh" + k] = at(at(J.pelvis, up, .5), V(side, 0, 0), .22);
      const el = J["el" + k] = at(sh, dir(side, a.b, a.s), .3);
      J["wr" + k] = at(el, dir(side, a.b + a.f, a.s + a.e), .27);
    });
    const lift = .02 - Math.min(J.toL.y, J.toR.y, J.knL.y, J.knR.y, p.hands ? Math.min(J.wrL.y, J.wrR.y) : 9) + (p.air || 0);
    // A body along the floor is centred between head and feet, so it stays inside the canvas when seen side on.
    const mx = p.turn ? (J.head.x + (J.toL.x + J.toR.x) / 2) / 2 : 0, mz = p.turn ? (J.head.z + (J.toL.z + J.toR.z) / 2) / 2 : 0;
    for (const k in J) { J[k].y += lift; J[k].x -= mx; J[k].z -= mz; }
    return [J, p.air || 0, p.turn || 0];
  }
  const SITTING = POSES.findIndex((p) => p[0] === "sitting");
  const [SIT] = rig(POSES[SITTING][2](0)), seat = SIT.hipL.y - .08, z0 = -.2, z1 = SIT.knL.z - .04;
  const CHAIR = [[[-.24, seat, z0], [.24, seat, z0], [.24, seat, z1], [-.24, seat, z1], [-.24, seat, z0]], [[-.24, seat + .5, z0], [.24, seat + .5, z0]],
    [[-.24, 0, z0], [-.24, seat + .5, z0]], [[.24, 0, z0], [.24, seat + .5, z0]], [[-.24, 0, z1], [-.24, seat, z1]], [[.24, 0, z1], [.24, seat, z1]]]
    .map((line) => line.map(([x, y, z]) => V(x, y, z)));
  const BONES = [["hipL", "hipR"], ["shL", "shR"], ["pelvis", "neck"], ["neck", "head"], ["shL", "elL"], ["elL", "wrL"], ["hipL", "knL"], ["knL", "anL"], ["anL", "toL"],
    ["shR", "elR"], ["elR", "wrR"], ["hipR", "knR"], ["knR", "anR"], ["anR", "toR"], ["nose", "eyeL"], ["eyeL", "earL"], ["nose", "eyeR"], ["eyeR", "earR"]];
  const KEYS = ["nose", "eyeL", "eyeR", "earL", "earR", "shL", "shR", "elL", "elR", "wrL", "wrR", "hipL", "hipR", "knL", "knR", "anL", "anR"];
  const HOLD = 2.6, BLEND = .7, STEP = HOLD + BLEND;
  // Each pose holds, then blends into the next; the detector is a little less sure mid-change.
  // A picked pose: hold it, blending in from wherever the figure was when it was picked.
  let fixed = null, from = null, since = 0, lastF = null;
  function frameAt(t) {
    if (fixed !== null) {
      const [B, airB, turnB] = rig(POSES[fixed][2](t)), w = from ? Math.min(1, Math.max(0, (t - since) / BLEND)) : 1, e = (1 - Math.cos(Math.PI * w)) / 2, J = {};
      for (const j in B) J[j] = from ? V(from.J[j].x + (B[j].x - from.J[j].x) * e, from.J[j].y + (B[j].y - from.J[j].y) * e, from.J[j].z + (B[j].z - from.J[j].z) * e) : B[j];
      const [name, conf] = POSES[fixed], air = from ? from.air + (airB - from.air) * e : airB, turn = from ? from.turn + (turnB - from.turn) * e : turnB;
      return { J, air, turn, name, sit: fixed === SITTING ? e : (from?.sit || 0) * (1 - e), conf: Math.min(.99, conf + .006 * Math.sin(t * 3)) };
    }
    const n = POSES.length, k = Math.floor(t / STEP) % n, next = (k + 1) % n, local = t % STEP;
    const w = local < HOLD ? 0 : (1 - Math.cos(Math.PI * (local - HOLD) / BLEND)) / 2;
    const [A, airA, turnA] = rig(POSES[k][2](t)), [B, airB, turnB] = w ? rig(POSES[next][2](t)) : [A, airA, turnA], J = {};
    for (const j in A) J[j] = V(A[j].x + (B[j].x - A[j].x) * w, A[j].y + (B[j].y - A[j].y) * w, A[j].z + (B[j].z - A[j].z) * w);
    const [name, conf] = POSES[w < .5 ? k : next];
    return { J, air: airA + (airB - airA) * w, turn: turnA + (turnB - turnA) * w, name, sit: (k === SITTING ? 1 - w : 0) + (next === SITTING ? w : 0),
      conf: Math.min(.99, conf * (1 - .1 * Math.sin(Math.PI * w)) + .006 * Math.sin(t * 3)) };
  }
  let W = 0, H = 0, ink = "", paper = "", yaw = -.3, aim = 0, box = null, t0 = performance.now(), last = t0, held = 0, intro = 1;
  const part = (a, b) => Math.min(1, Math.max(0, (intro - a) / (b - a))); // how far the opening is through one stage
  function label([x0, y0, x1, y1], text, col, alpha) {
    y0 = Math.max(24, y0);
    g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.font = "700 13px Satoshi, 'Segoe UI', sans-serif";
    g.fillStyle = col; g.fillRect(x0 - 1, y0 - 22, g.measureText(text).width + 14, 22);
    g.fillStyle = "#1F2A32"; g.fillText(text, x0 + 6, y0 - 7);
  }
  function draw(now = performance.now()) {
    if (!W || !H) return;
    if (!ink) { // colours come from the canvas's own box: the hero's dark camera view
          const cs = getComputedStyle(cv);
      ink = cs.getPropertyValue("--pose-ink").trim(); paper = cs.getPropertyValue("--pose-paper").trim();
    }
    const t = reduced ? held : Math.max(0, now - t0) / 1000, dt = Math.min((now - last) / 1000, .1), f = (lastF = frameAt(t));
    last = now;
    if (!reduced) yaw += (-.2 + .6 * Math.sin(t * .22) + aim - yaw) * (1 - Math.exp(-dt * 2));
    // Room above the head for the arms up, and the label; a jump may reach the label.
    const sc = Math.min((H - 44) / 2.4, W / 1.9), cx = W / 2, gy = H - 14, co = Math.cos(yaw + f.turn), si = Math.sin(yaw + f.turn);
    const P = (q) => { const x = q.x * co + q.z * si, z = -q.x * si + q.z * co, k = 4 / (4 - z); return { X: cx + x * sc * k, Y: gy - q.y * sc * k, z }; }; // feet stay on the ground line
    const depth = (z) => Math.max(.35, Math.min(1, .7 + z * 1.2));
    g.clearRect(0, 0, W, H);
    const S = P(V(f.J.pelvis.x, 0, f.J.pelvis.z)), rx = .34 * sc * Math.max(.4, 1 - f.air * 1.6);
    g.globalAlpha = .14 * part(0, .3); g.fillStyle = ink; g.beginPath(); g.ellipse(S.X, S.Y, rx, rx * .2, 0, 0, 7); g.fill();
    let chairBox = null;
    if (f.sit > .02) {
      g.globalAlpha = .55 * f.sit * part(.8, 1); g.strokeStyle = ink; g.lineWidth = 2;
      const pts = CHAIR.map((line) => { const ps = line.map(P); g.beginPath(); ps.forEach((p, i) => (i ? g.lineTo(p.X, p.Y) : g.moveTo(p.X, p.Y))); g.stroke(); return ps; }).flat();
      chairBox = [Math.min(...pts.map((p) => p.X)) - 6, Math.min(...pts.map((p) => p.Y)) - 6, Math.max(...pts.map((p) => p.X)) + 6, Math.max(...pts.map((p) => p.Y)) + 6];
    }
    const Q = {};
    for (const j in f.J) Q[j] = P(f.J[j]);
    g.lineCap = "round"; g.lineWidth = Math.max(3, sc * .03);
    const grow = part(.45, .8); // in the opening each bone grows out from its first joint
    if (grow > 0) BONES.forEach(([a, b]) => {
      g.globalAlpha = depth((Q[a].z + Q[b].z) / 2);
      g.strokeStyle = a.endsWith("L") && b.endsWith("L") ? MINT : a.endsWith("R") && b.endsWith("R") ? CORAL : ink;
      g.beginPath(); g.moveTo(Q[a].X, Q[a].Y); g.lineTo(Q[a].X + (Q[b].X - Q[a].X) * grow, Q[a].Y + (Q[b].Y - Q[a].Y) * grow); g.stroke();
    });
    g.globalAlpha = .5 * grow; g.lineWidth = 2; g.strokeStyle = ink; g.beginPath(); g.arc(Q.head.X, Q.head.Y, .11 * sc, 0, 7); g.stroke();
    g.fillStyle = paper; g.strokeStyle = ink;
    // In the opening the 17 keypoints pop in one after another.
    KEYS.forEach((k, i) => { const pop = part(.04 + i * .022, .1 + i * .022); if (!pop) return;
      g.globalAlpha = depth(Q[k].z) * pop; g.beginPath(); g.arc(Q[k].X, Q[k].Y, Math.max(i < 5 ? 2.5 : 3.5, sc * (i < 5 ? .016 : .026)) * (.3 + .7 * pop), 0, 7); g.fill(); g.stroke(); });
    // The box trails the body a little, like a tracker.
    const xs = Object.values(Q).map((p) => p.X), ys = Object.values(Q).map((p) => p.Y), pad = sc * .07;
    const want = [Math.min(...xs) - pad, Math.min(...ys) - .1 * sc - pad, Math.max(...xs) + pad, Math.max(...ys) + pad * .6];
    box = !box || reduced ? want : box.map((v, i) => v + (want[i] - v) * (1 - Math.exp(-dt * 10)));
    if (chairBox) label(chairBox, "chair 0.88", MINT, f.sit * part(.8, 1));
    if (intro > .8) label(box, `person, ${f.name} ${f.conf.toFixed(2)}`, CORAL, part(.8, 1));
    opts.onFrame?.(Q, f, box, t);
    g.globalAlpha = 1;
  }
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    g.setTransform(d, 0, 0, d, 0, 0);
  }
  new ResizeObserver(() => { fit(); draw(); }).observe(cv);
  if (!reduced) {
    if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", (e) => { aim = (e.clientX / innerWidth - .5) * .8; }, { passive: true });
    // Draw only while the first page is on screen.
    let raf = 0;
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    // Read the latest entry: pinning the hero moves the canvas, which can queue "hidden" then "shown" in one batch.
    new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      cancelAnimationFrame(raf);
      if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }).observe(cv);
  }
  return { draw: () => draw(), names: POSES.map((p) => p[0]),
    reveal(p) { intro = p; draw(); },
    hold(i) { from = reduced ? null : lastF; since = reduced ? held : (performance.now() - t0) / 1000; fixed = i; draw(); },
    // Back to all the poses, carrying on from the held one into the next.
    play() { if (fixed === null) return; t0 = performance.now() - (fixed * STEP + HOLD) * 1000; held = (fixed + 1) * STEP + 1; fixed = null; from = null; draw(); } };
}
window.poseFigure = poseFigure;
