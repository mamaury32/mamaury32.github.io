const scenes = [
  { kicker: "UNA HISTORIA PARA TI", title: "Antes de nosotros…", copy: "", art: false },
  { kicker: "", title: "Hubo un tiempo<br />en el que tú y yo…", copy: "éramos dos historias que todavía no se conocían.", art: false },
  { kicker: "", title: "Vivimos días distintos.", copy: "", art: false },
  { kicker: "", title: "Conocimos lugares distintos.", copy: "", art: false },
  { kicker: "", title: "Y durante mucho tiempo…", copy: "", art: false },
  { kicker: "", title: "Entre millones de decisiones…", copy: "", art: true },
  { kicker: "", title: "Y aun así…", copy: "bastaba una pequeña diferencia para no coincidir.", art: true },
  { kicker: "", title: "Entre todas esas posibilidades…", copy: "", art: true },
  { kicker: "", title: "Coincidimos.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Mi universo tiene un<br />lugar que antes no existía.", copy: "Si alguien me preguntara dónde está mi lugar favorito del universo…", art: true, galaxy: true },
  { kicker: "", title: "Te señalaría a ti.", copy: "Andrea", art: true, galaxy: true, name: true },
  { kicker: "", title: "Hay cosas que brillan diferente.", copy: ".", art: true, galaxy: true },
  { kicker: "", title: "Tus ojitos hermosos.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Tus caricias.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Tus besos.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Tus abrazos.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Tu sonrisa.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Dicen que el universo es inmenso.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Y probablemente tengan razón.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Ya no me parece tan grande.", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Entre todas las historias<br />que pudieron existir…", copy: "", art: true, galaxy: true },
  { kicker: "", title: "Fue encontrarte a ti.", copy: "Para Anydydy", art: true, galaxy: true, final: true, name: true }
];

const $ = (selector) => document.querySelector(selector);
const kicker = $("#kicker"), headline = $("#headline"), copy = $("#copy");
const art = $("#scene-art"), memory = $("#memory"), letter = $("#letter");
const count = $("#chapter-count"), next = $("#continue"), universe = $(".universe");
let current = 0, audioContext, soundOn = false;

const progress = $("#progress");
scenes.forEach((scene, index) => {
  const dot = document.createElement("button");
  dot.type = "button"; dot.setAttribute("aria-label", `Ir a la parte ${index + 1}`);
  dot.addEventListener("click", () => showScene(index));
  progress.append(dot);
});

function showScene(index) {
  current = Math.max(0, Math.min(index, scenes.length - 1));
  const scene = scenes[current];
  kicker.textContent = scene.kicker;
  headline.innerHTML = scene.title;
  copy.textContent = scene.copy;
  copy.classList.toggle("name-line", Boolean(scene.name));
  art.hidden = !scene.art;
  memory.hidden = current !== 11;
  letter.hidden = true;
  if (current === 11 && !memory.dataset.ready) {
    memory.innerHTML = '<div class="memory-orbit" aria-label="Tres estrellas de recuerdo"><button type="button" aria-label="Descubrir un recuerdo"></button><button type="button" aria-label="Descubrir un recuerdo"></button><button type="button" aria-label="Descubrir un recuerdo"></button></div><p class="memory-caption" aria-live="polite">&nbsp;</p>';
    memory.dataset.ready = "true";
    const captions = ["Tus abrazos.", "Tu sonrisa.", "Cada instante contigo."];
    memory.querySelectorAll("button").forEach((star, i) => star.addEventListener("click", () => {
      memory.querySelector(".memory-caption").textContent = captions[i];
      star.classList.add("found");
    }));
  }
  universe.classList.toggle("final", Boolean(scene.final));
  universe.classList.toggle("galaxy-awake", Boolean(scene.galaxy));
  universe.classList.toggle("galaxy-full", current >= 11);
  count.innerHTML = `${String(current + 1).padStart(2, "0")} <i>/</i> ${String(scenes.length).padStart(2, "0")}`;
  [...progress.children].forEach((dot, i) => {
    dot.classList.toggle("active", i === current);
    if (i === current) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
  });
  next.querySelector("span:first-child").textContent = current === scenes.length - 1 ? "Volver a vivirlo" : "Continuar";
  const story = $(".story");
  story.style.animation = "none";
  requestAnimationFrame(() => { story.style.animation = ""; });
}

next.addEventListener("click", () => {
  if (current === scenes.length - 1) showScene(0);
  else showScene(current + 1);
});
$("#restart").addEventListener("click", () => showScene(0));

const soundButton = $(".sound-button");
soundButton.addEventListener("click", async () => {
  try {
    if (!audioContext) audioContext = new AudioContext();
    if (audioContext.state === "suspended") await audioContext.resume();
    soundOn = !soundOn;
    soundButton.classList.toggle("is-on", soundOn);
    soundButton.setAttribute("aria-label", soundOn ? "Desactivar sonido" : "Activar sonido");
    soundButton.querySelector(".sound-state").textContent = soundOn ? "ON" : "OFF";
    if (soundOn) playNote();
  } catch { soundButton.querySelector(".sound-state").textContent = "—"; }
});

function playNote() {
  if (!soundOn || !audioContext) return;
  const osc = audioContext.createOscillator(), gain = audioContext.createGain();
  osc.type = "sine"; osc.frequency.value = [261.63, 329.63, 392, 523.25][Math.floor(Math.random() * 4)];
  gain.gain.setValueAtTime(.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.025, audioContext.currentTime + .35);
  gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + 2.8);
  osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + 3);
  setTimeout(playNote, 2200);
}

const canvas = $(".stars"), ctx = canvas.getContext("2d");
const galaxyCanvas = $(".galaxy"), galaxyCtx = galaxyCanvas.getContext("2d");
let width, height, stars = [], galaxyWidth, galaxyHeight, galaxyParticles = [];
function seedStars() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = canvas.clientWidth; height = canvas.clientHeight;
  canvas.width = width * dpr; canvas.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const amount = Math.floor((width * height) / 1900);
  stars = Array.from({ length: amount }, () => ({
    x: Math.random() * width, y: Math.random() * height,
    r: Math.random() * 1.25 + .2, a: Math.random() * .7 + .18,
    speed: Math.random() * .009 + .002, phase: Math.random() * Math.PI * 2,
    hue: Math.random() > .84 ? 42 : (Math.random() > .52 ? 250 : 220)
  }));
  galaxyWidth = galaxyCanvas.clientWidth; galaxyHeight = galaxyCanvas.clientHeight;
  galaxyCanvas.width = galaxyWidth * dpr; galaxyCanvas.height = galaxyHeight * dpr;
  galaxyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Many small lights follow curved spiral arms around a soft, bright galactic core.
  const radiusMax = Math.min(galaxyWidth * .46, galaxyHeight * .47);
  galaxyParticles = Array.from({ length: Math.floor(radiusMax * 2.4) }, () => {
    const arm = Math.floor(Math.random() * 3);
    const radius = 10 + Math.pow(Math.random(), .76) * radiusMax;
    return { arm, radius, angle: arm * Math.PI * 2 / 3 + radius * .023 + (Math.random() - .5) * .58,
      size: Math.random() * 1.6 + .25, alpha: Math.random() * .62 + .14,
      driftX: (Math.random() - .5) * radius * .007, driftY: (Math.random() - .5) * radius * .007,
      hue: Math.random() > .83 ? 43 + Math.random() * 15 : (Math.random() > .54 ? 255 : 205) };
  });
}
let frame = 0;
function drawStars() {
  ctx.clearRect(0, 0, width, height); frame += 1;
  for (const s of stars) {
    const alpha = s.a * (.65 + .35 * Math.sin(frame * s.speed + s.phase));
    ctx.beginPath(); ctx.fillStyle = `hsla(${s.hue}, 75%, 88%, ${alpha})`;
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  drawGalaxy(frame);
  requestAnimationFrame(drawStars);
}
function drawGalaxy(tick) {
  const w = galaxyWidth, h = galaxyHeight;
  if (!w || !h) return;
  galaxyCtx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, rotation = tick * .00023;
  const coreRadius = Math.min(w, h) * .135;
  const core = galaxyCtx.createRadialGradient(cx, cy, 0, cx, cy, coreRadius * 2.9);
  core.addColorStop(0, "rgba(255,242,214,.48)");
  core.addColorStop(.13, "rgba(235,216,255,.27)");
  core.addColorStop(.42, "rgba(143,121,223,.13)");
  core.addColorStop(1, "rgba(83,67,170,0)");
  galaxyCtx.fillStyle = core;
  galaxyCtx.fillRect(cx - coreRadius * 3, cy - coreRadius * 3, coreRadius * 6, coreRadius * 6);
  galaxyCtx.save();
  galaxyCtx.translate(cx, cy);
  galaxyCtx.rotate(rotation);
  galaxyCtx.scale(1, .43);
  for (const p of galaxyParticles) {
    const angle = p.angle + p.radius * .0018 * Math.sin(tick * .012 + p.arm);
    const x = Math.cos(angle) * p.radius + p.driftX;
    const y = Math.sin(angle) * p.radius + p.driftY;
    const twinkle = .72 + .28 * Math.sin(tick * .025 + p.angle * 8);
    galaxyCtx.beginPath();
    galaxyCtx.fillStyle = `hsla(${p.hue}, 78%, 83%, ${p.alpha * twinkle})`;
    galaxyCtx.shadowColor = `hsla(${p.hue}, 85%, 78%, .65)`;
    galaxyCtx.shadowBlur = p.size > 1.2 ? 7 : 2;
    galaxyCtx.arc(x, y, p.size, 0, Math.PI * 2);
    galaxyCtx.fill();
  }
  galaxyCtx.restore();
}
new ResizeObserver(seedStars).observe(canvas);
new ResizeObserver(seedStars).observe(galaxyCanvas);
showScene(0); drawStars();

