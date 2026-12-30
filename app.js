const $ = id => document.getElementById(id);
let ctx, clips = {}, steps = [], index = 0, spent = 0, since = null, switched = false, timer = null;

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Take one exercise from each group in turn, so every session is mixed.
function pick(count, withBand) {
  const pool = shuffle(EXERCISES.filter(e => withBand || !e.band));
  const groups = shuffle([...new Set(pool.map(e => e.group))]);
  const chosen = [];
  for (let i = 0; chosen.length < count && pool.length; i++) {
    const at = pool.findIndex(e => e.group === groups[i % groups.length]);
    if (at >= 0) chosen.push(pool.splice(at, 1)[0]);
  }
  return shuffle(chosen);
}

// The exercises listed on the start page are the ones Start will run.
let session = [];
function reshuffle() {
  session = pick(SETTINGS.exercises, $("band").checked);
  $("list").replaceChildren(...session.map(ex => {
    const item = document.createElement("li");
    item.textContent = ex.name;
    return item;
  }));
}

function buildSteps(chosen) {
  const list = [];
  chosen.forEach((ex, i) => {
    list.push({ kind: i ? "rest" : "ready", length: i ? SETTINGS.rest : SETTINGS.ready, ex, number: i + 1 });
    list.push({ kind: "work", length: SETTINGS.work, ex, number: i + 1 });
  });
  return list;
}

function tone(freq, length, delay = 0) {
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.9, at + 0.02);
  gain.gain.setValueAtTime(0.9, at + length - 0.05);
  gain.gain.linearRampToValueAtTime(0, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

async function say(key, delay = 0) {
  const step = index;
  try {
    if (!clips[key]) {
      const data = await (await fetch("audio/" + key + ".m4a")).arrayBuffer();
      clips[key] = await ctx.decodeAudioData(data);
    }
    if (step !== index) return;           // skipped while the clip was loading
    const source = ctx.createBufferSource();
    source.buffer = clips[key];
    source.connect(ctx.destination);
    source.start(ctx.currentTime + delay);
  } catch (e) { console.warn("Could not play clip " + key, e); }
}

const clipFor = ex => String(ex.id).padStart(2, "0");
const elapsed = () => spent + (since === null ? 0 : (Date.now() - since) / 1000);

function enter(i) {
  index = i;
  spent = 0;
  since = Date.now();
  switched = false;
  $("pause").textContent = "Pause";
  const step = steps[i];
  if (step.kind === "work") {
    tone(880, 0.5);
  } else {
    if (step.kind === "rest") tone(440, 0.8);
    say(clipFor(step.ex), step.kind === "rest" ? 1 : 0.2);
  }
  $("count").textContent = `Exercise ${step.number} of ${steps.length / 2}`;
  $("name").textContent = step.ex.name;
  $("text").textContent = step.ex.text;
  $("picture").src = step.ex.images[0];
  $("picture").alt = step.ex.name;
  draw();
}

function draw() {
  const step = steps[index], past = elapsed();
  const phase = { ready: "Get ready", rest: "Rest. Up next:", work: "Work" }[step.kind];
  $("phase").textContent = step.kind === "work" && step.ex.switchSides
    ? (switched ? "Work: second side" : "Work: first side") : phase;
  $("time").textContent = Math.max(0, Math.ceil(step.length - past));
  // Full at the start of each countdown, empty at zero.
  $("bar").style.width = Math.max(0, 100 * (1 - past / step.length)) + "%";
  // Two-image moves (Cat-Cow) alternate while working.
  if (step.ex.images.length > 1) {
    const frame = step.kind === "work" ? Math.floor(past / 4) % step.ex.images.length : 0;
    if ($("picture").getAttribute("src") !== step.ex.images[frame]) $("picture").src = step.ex.images[frame];
  }
}

function tick() {
  if (since === null) return;
  const step = steps[index], past = elapsed();
  if (step.kind === "work" && step.ex.switchSides && !switched && past >= step.length / 2) {
    switched = true;
    tone(660, 0.18);
    tone(660, 0.18, 0.28);
  }
  if (past >= step.length) return next();
  draw();
}

function next() {
  if (index + 1 < steps.length) return enter(index + 1);
  finish();
}

function finish() {
  clearInterval(timer);
  since = null;
  index = steps.length;
  tone(880, 0.25);
  tone(1100, 0.6, 0.3);
  say("done", 1.1);
  $("phase").textContent = "Done";
  $("time").textContent = "✓";
  $("bar").style.width = "0";
  $("pause").hidden = $("skip").hidden = true;
  $("quit").textContent = "Back to start";
}

function pause() {
  if (since === null) return;
  spent = elapsed();
  since = null;
  $("pause").textContent = "Resume";
}

async function keepAwake() {
  // Only available on a secure (https) address.
  try { if (navigator.wakeLock) await navigator.wakeLock.request("screen"); } catch (e) { console.warn(e); }
}

$("start").onclick = () => {
  // Set up sound directly from the tap, mixing with other apps such as a podcast.
  if (navigator.audioSession) navigator.audioSession.type = "ambient";
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  keepAwake();
  steps = buildSteps(session);
  $("home").hidden = true;
  $("workout").hidden = false;
  $("pause").hidden = $("skip").hidden = false;
  $("quit").textContent = "End workout";
  clearInterval(timer);
  enter(0);
  timer = setInterval(tick, 100);
};

$("pause").onclick = () => {
  ctx.resume();
  if (since !== null) return pause();
  since = Date.now();
  $("pause").textContent = "Pause";
  keepAwake();
};

// Skip moves past the current exercise, or starts it early during a rest.
$("skip").onclick = () => { ctx.resume(); next(); };

$("quit").onclick = () => {
  clearInterval(timer);
  since = null;
  index = -1;
  $("workout").hidden = true;
  $("home").hidden = false;
  // A finished session gets a fresh list; ending early keeps the same one.
  if (steps.length && $("phase").textContent === "Done") reshuffle();
};

$("shuffle").onclick = $("band").onchange = reshuffle;
reshuffle();

document.addEventListener("visibilitychange", () => {
  if (document.hidden && !$("workout").hidden) pause();
  else if (!document.hidden && ctx) { ctx.resume(); keepAwake(); }
});
