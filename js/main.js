// =========================================================
// GreenNest — interactions & motion
// =========================================================
import { initHero } from "./hero3d.js";
import { initEgg } from "./egg3d.js";

const params = new URLSearchParams(location.search);
const CAPTURE = params.has("capture");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
document.documentElement.classList.add("js");
if (CAPTURE) document.documentElement.classList.add("is-capture");

gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ ease: "expo.out", duration: 1.1 });

window.GN = {};

// ---------------------------------------------------------
// Smooth scroll
// ---------------------------------------------------------
let lenis = null;
if (!REDUCED) {
  lenis = new Lenis({ lerp: 0.095, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.4 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
GN.lenis = lenis;
function scrollToTarget(target, opts = {}) {
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (!el && target !== 0) return;
  if (lenis) lenis.scrollTo(el ?? 0, { offset: el && el.id !== "home" ? -20 : 0, duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
  else (el || document.body).scrollIntoView({ behavior: "smooth" });
}
GN.scrollTo = scrollToTarget;

document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains("js-quote")) return;
  const id = a.getAttribute("href");
  if (id.length < 2) return;
  e.preventDefault();
  closeMenus();
  scrollToTarget(id);
});

// ---------------------------------------------------------
// Toast & basket
// ---------------------------------------------------------
const toastEl = $("#toast");
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add("is-on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2600);
}
const basket = new Map();
const cartCount = $("#cartCount"), cartBtn = $("#cartBtn"), drawer = $("#drawer"), drawerList = $("#drawerList");
function renderBasket() {
  const n = [...basket.values()].reduce((a, b) => a + b, 0);
  cartCount.textContent = n; cartCount.classList.toggle("has", n > 0);
  cartCount.classList.remove("bump"); void cartCount.offsetWidth; cartCount.classList.add("bump");
  drawerList.innerHTML = [...basket.entries()].map(([k, v]) => `<li>${k}<span>× ${v}</span></li>`).join("");
}
function flyToCart(from) {
  const a = from.getBoundingClientRect(), b = cartBtn.getBoundingClientRect();
  const dot = document.createElement("span");
  dot.style.cssText = `position:fixed;z-index:800;left:${a.left + a.width / 2 - 9}px;top:${a.top + a.height / 2 - 11}px;width:18px;height:22px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:linear-gradient(135deg,#FFE08A,#FFB81C 50%,#FF6A1F);box-shadow:0 6px 20px rgba(255,150,30,.6);pointer-events:none`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  gsap.timeline({ onComplete: () => dot.remove() })
    .to(dot, { x: dx, duration: 0.85, ease: "power1.inOut" }, 0)
    .to(dot, { y: dy, duration: 0.85, ease: "back.in(2.2)" }, 0)
    .to(dot, { scale: 0.4, rotation: 220, duration: 0.85, ease: "power2.in" }, 0);
}
function addToBasket(name, from) {
  basket.set(name, (basket.get(name) || 0) + 1);
  if (from) flyToCart(from);
  setTimeout(renderBasket, from ? 780 : 0);
  toast(`${name} added to your basket`);
}
$$("[data-add]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); addToBasket(b.dataset.add, b); }));
function openDrawer() { drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false"); lenis?.stop(); }
function closeDrawer() { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); lenis?.start(); }
cartBtn.addEventListener("click", openDrawer);
$$("[data-close]", drawer).forEach((el) => el.addEventListener("click", closeDrawer));

// ---------------------------------------------------------
// NEST BAR
// ---------------------------------------------------------
const nestbar = $("#nestbar");
const links = $$(".navlink");
const yolk = $(".navlinks__yolk");
const sectionLabel = $("#sectionLabel");
links.forEach((l) => { const r = $(".roll", l); r.innerHTML = `<span>${r.textContent}</span>`; });

let activeLink = links[0];
const yolkX = gsap.quickTo(yolk, "x", { duration: 0.65, ease: "elastic.out(1, 0.75)" });
const yolkW = gsap.quickTo(yolk, "width", { duration: 0.55, ease: "power3.out" });
function moveYolk(link, instant = false) {
  if (!link || !link.offsetParent) return;
  const x = link.offsetLeft, w = link.offsetWidth;
  if (instant) { gsap.set(yolk, { x, width: w, opacity: 1 }); }
  else { yolkX(x); yolkW(w); gsap.to(yolk, { opacity: 1, duration: 0.3 }); }
  links.forEach((l) => l.classList.toggle("is-lit", l === link));
}
links.forEach((l) => {
  l.addEventListener("pointerenter", () => moveYolk(l));
  l.addEventListener("focus", () => moveYolk(l));
});
$(".navlinks").addEventListener("pointerleave", () => moveYolk(activeLink));

function setActive(section) {
  const map = { home: "home", about: "about", lifecycle: "about", services: "services", eggs: "services", technology: "technology", process: "technology", testimonials: "about", pricing: "pricing", gallery: "gallery", faq: "contact", contact: "contact" };
  const target = links.find((l) => l.dataset.section === map[section]);
  if (target && target !== activeLink) {
    activeLink = target;
    links.forEach((l) => l.classList.toggle("is-active", l === target));
    if (!$(".navlinks").matches(":hover")) moveYolk(target);
  }
}
// brand subtitle morphs into the current section name
let currentLabel = "Poultry Farm";
function setLabel(text) {
  if (text === currentLabel) return; currentLabel = text;
  const span = document.createElement("span"); span.textContent = text;
  sectionLabel.appendChild(span);
  const n = sectionLabel.children.length - 1;
  gsap.to(sectionLabel, { y: -13 * n, duration: 0.7, ease: "expo.out", onComplete: () => {
    while (sectionLabel.children.length > 1) sectionLabel.removeChild(sectionLabel.firstChild);
    gsap.set(sectionLabel, { y: 0 });
  } });
}

// hide on scroll down, reveal on scroll up, compact after hero top
let lastY = 0;
const progressBar = $("#scrollProgress");
ScrollTrigger.create({
  start: 0, end: "max",
  onUpdate: (self) => {
    const y = self.scroll();
    gsap.set(progressBar, { scaleX: self.progress });
    nestbar.classList.toggle("is-compact", y > 80);
    const down = y > lastY;
    if (Math.abs(y - lastY) > 6) nestbar.classList.toggle("is-hidden", down && y > 600 && !mega.classList.contains("is-open"));
    lastY = y;
  },
});

// live farm telemetry
const live = { temp: 27.4, eggs: 12480, hum: 62 };
const liveTrack = $("#liveTrack");
let liveIdx = 0;
function paintLive() {
  $$('[data-live="temp"]').forEach((e) => (e.textContent = live.temp.toFixed(1)));
  $$('[data-live="eggs"]').forEach((e) => (e.textContent = live.eggs.toLocaleString("en-US")));
  $$('[data-live="hum"]').forEach((e) => (e.textContent = Math.round(live.hum)));
}
setInterval(() => {
  liveIdx = (liveIdx + 1) % liveTrack.children.length;
  liveTrack.style.transform = `translateY(${-18 * liveIdx}px)`;
}, 2600);
setInterval(() => {
  live.eggs += 1 + Math.floor(Math.random() * 3);
  live.temp = Math.min(27.9, Math.max(27.0, live.temp + (Math.random() - 0.5) * 0.2));
  live.hum = Math.min(64, Math.max(60, live.hum + (Math.random() - 0.5)));
  paintLive();
}, 1500);
paintLive();

// mega menu
const mega = $("#megaMenu"), megaBtn = $(".navlink--mega");
let megaTimer;
function openMega() { clearTimeout(megaTimer); mega.classList.add("is-open"); megaBtn.setAttribute("aria-expanded", "true"); }
function closeMega() { mega.classList.remove("is-open"); megaBtn.setAttribute("aria-expanded", "false"); }
megaBtn.addEventListener("click", () => (mega.classList.contains("is-open") ? closeMega() : openMega()));
if (FINE) {
  megaBtn.addEventListener("pointerenter", () => { megaTimer = setTimeout(openMega, 120); });
  megaBtn.addEventListener("pointerleave", () => { clearTimeout(megaTimer); megaTimer = setTimeout(() => { if (!mega.matches(":hover")) closeMega(); }, 260); });
  mega.addEventListener("pointerleave", () => { megaTimer = setTimeout(closeMega, 200); });
  mega.addEventListener("pointerenter", () => clearTimeout(megaTimer));
}
document.addEventListener("click", (e) => { if (!e.target.closest(".mega, .navlink--mega")) closeMega(); });

// mobile menu
const burger = $("#burger"), mmenu = $("#mobileMenu");
function closeMenus() {
  closeMega();
  if (mmenu.classList.contains("is-open")) { mmenu.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); mmenu.setAttribute("aria-hidden", "true"); lenis?.start(); }
}
burger.addEventListener("click", () => {
  const open = !mmenu.classList.contains("is-open");
  mmenu.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", String(open)); mmenu.setAttribute("aria-hidden", String(!open));
  $$(".mmenu__links a").forEach((a, i) => (a.style.transitionDelay = open ? `${0.18 + i * 0.05}s` : "0s"));
  open ? lenis?.stop() : lenis?.start();
});

// magnetic buttons
if (FINE) $$(".magnetic").forEach((el) => {
  const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" }), yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
  el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.28); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
  el.addEventListener("pointerleave", () => { gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, .4)" }); });
});

// ---------------------------------------------------------
// Command palette (⌘K)
// ---------------------------------------------------------
const cmdk = $("#cmdk"), cmdkInput = $("#cmdkInput"), cmdkList = $("#cmdkList");
const COMMANDS = [
  ...[["Home", "#home", "⌂"], ["Services", "#services", "◆"], ["About GreenNest", "#about", "✦"], ["Farm fresh eggs", "#eggs", "◐"], ["Smart farming technology", "#technology", "⚙"], ["Our process", "#process", "→"], ["Testimonials", "#testimonials", "❝"], ["Plans & pricing", "#pricing", "₦"], ["Gallery", "#gallery", "▣"], ["FAQ", "#faq", "?"], ["Contact & quote", "#contact", "✉"]].map(([label, href, icon]) => ({ group: "Jump to", label, icon, run: () => scrollToTarget(href) })),
  ...[["Premium Eggs (crate)", "₦4,200"], ["Fresh Chicken Meat", "per kg"], ["Day-old Chicks (box)", "box of 50"], ["Quality Feeds (bag)", "25 kg"], ["Family Pack", "₦7,500"], ["Business Pack", "₦35,000/mo"]].map(([label, hint]) => ({ group: "Add to basket", label, hint, icon: "+", run: () => addToBasket(label, cartBtn) })),
  { group: "Actions", label: "Watch the GreenNest film", icon: "▶", run: () => openFilm() },
  { group: "Actions", label: "Call the farm", hint: "+234 803 123 4567", icon: "☎", run: () => (location.href = "tel:+2348031234567") },
  { group: "Actions", label: "Email us", hint: "info@greennestfarm.com", icon: "@", run: () => (location.href = "mailto:info@greennestfarm.com") },
  { group: "Actions", label: "Open basket", icon: "◍", run: () => openDrawer() },
  { group: "Actions", label: "Request a quote", icon: "✎", run: () => openQuote() },
];
let cmdSel = 0, cmdFiltered = COMMANDS;
function renderCmd() {
  const q = cmdkInput.value.trim().toLowerCase();
  cmdFiltered = COMMANDS.filter((c) => !q || (c.label + " " + c.group + " " + (c.hint || "")).toLowerCase().includes(q));
  cmdSel = Math.min(cmdSel, Math.max(0, cmdFiltered.length - 1));
  let html = "", g = "";
  cmdFiltered.forEach((c, i) => {
    if (c.group !== g) { g = c.group; html += `<li class="cmdk__group">${g}</li>`; }
    html += `<li class="cmdk__item${i === cmdSel ? " is-sel" : ""}" role="option" data-i="${i}"><i>${c.icon}</i><span>${c.label}</span>${c.hint ? `<small>${c.hint}</small>` : ""}</li>`;
  });
  cmdkList.innerHTML = html || `<li class="cmdk__group">No results — try “eggs”</li>`;
}
function openCmd() { cmdk.hidden = false; cmdkInput.value = ""; cmdSel = 0; renderCmd(); setTimeout(() => cmdkInput.focus(), 30); lenis?.stop(); }
function closeCmd() { cmdk.hidden = true; lenis?.start(); }
function runCmd(i) { const c = cmdFiltered[i]; if (!c) return; closeCmd(); setTimeout(c.run, 60); }
$("#cmdkBtn").addEventListener("click", openCmd);
cmdkInput.addEventListener("input", () => { cmdSel = 0; renderCmd(); });
cmdkList.addEventListener("click", (e) => { const it = e.target.closest(".cmdk__item"); if (it) runCmd(+it.dataset.i); });
cmdkList.addEventListener("pointermove", (e) => { const it = e.target.closest(".cmdk__item"); if (it && +it.dataset.i !== cmdSel) { cmdSel = +it.dataset.i; renderCmd(); } });
$$("[data-close]", cmdk).forEach((el) => el.addEventListener("click", closeCmd));
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); cmdk.hidden ? openCmd() : closeCmd(); return; }
  if (e.key === "/" && cmdk.hidden && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openCmd(); return; }
  if (!cmdk.hidden) {
    if (e.key === "Escape") closeCmd();
    if (e.key === "ArrowDown") { e.preventDefault(); cmdSel = (cmdSel + 1) % cmdFiltered.length; renderCmd(); $(".is-sel", cmdkList)?.scrollIntoView({ block: "nearest" }); }
    if (e.key === "ArrowUp") { e.preventDefault(); cmdSel = (cmdSel - 1 + cmdFiltered.length) % cmdFiltered.length; renderCmd(); $(".is-sel", cmdkList)?.scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter") { e.preventDefault(); runCmd(cmdSel); }
    return;
  }
  if (e.key === "Escape") { closeMenus(); closeDrawer(); closeFilm(); closeLightbox(); closeQuote(); }
});

// ---------------------------------------------------------
// Film modal
// ---------------------------------------------------------
const film = $("#film"), filmVideo = $("#filmVideo");
function openFilm() { film.hidden = false; lenis?.stop(); filmVideo.play().catch(() => {}); }
function closeFilm() { if (film.hidden) return; film.hidden = true; filmVideo.pause(); lenis?.start(); }
$$(".js-film").forEach((b) => b.addEventListener("click", openFilm));
$$("[data-close]", film).forEach((el) => el.addEventListener("click", closeFilm));

// ---------------------------------------------------------
// Cursor
// ---------------------------------------------------------
if (FINE && !CAPTURE) {
  const cur = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring"), label = $(".cursor__label");
  const dx = gsap.quickTo(dot, "x", { duration: 0.08 }), dy = gsap.quickTo(dot, "y", { duration: 0.08 });
  const rx = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3.out" }), ry = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3.out" });
  window.addEventListener("pointermove", (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("[data-cursor], a, button, summary, label");
    cur.classList.toggle("is-label", !!(t && t.dataset.cursor));
    cur.classList.toggle("is-hover", !!(t && !t.dataset.cursor));
    if (t && t.dataset.cursor) label.textContent = t.dataset.cursor;
  });
} else $(".cursor").remove();

// ---------------------------------------------------------
// LIFE CYCLE 3D + lifecycle UI
// ---------------------------------------------------------
const steps = $$("#lifeSteps li"), dayEl = $("#lifeDay");
let lastDay = -1;
try {
  GN.hero = initHero({
    canvas: $("#heroCanvas"), section: $("#lifeStage"), capture: CAPTURE, layout: "stage",
    onStage: ({ stage, progress, day }) => {
      steps.forEach((li, i) => {
        li.classList.toggle("is-active", i === stage);
        li.classList.toggle("is-done", i < stage);
        li.querySelector("s").style.transform = `scaleX(${progress[i]})`;
      });
      if (day !== lastDay) { dayEl.textContent = `Day ${String(day).padStart(2, "0")}`; lastDay = day; }
    },
  });
} catch (err) { console.warn("WebGL unavailable", err); $("#lifecycle").classList.add("no-webgl"); }

// ---------------------------------------------------------
// HERO real-photo story reel: Arrive -> Lay (21-day incubation) -> Hatch -> Thrive
// ---------------------------------------------------------
const reelEl = $("#heroReel");
const shots = $$(".reel__shot", reelEl), frames = shots.map((s) => $(".reel__frame", s));
const heroSteps = $$("#heroSteps li"), heroDay = $("#heroDay");
function layoutReel() {
  const r = reelEl.getBoundingClientRect(), W = r.width, H = r.height, mob = innerWidth <= 1100;
  shots.forEach((sh, i) => {
    const ar = +sh.dataset.ar, [fx, fy] = sh.dataset.focus.split(" ").map(Number);
    const [tx, ty, s] = (mob ? sh.dataset.m : sh.dataset.d).split(" ").map(Number);
    const w = Math.max(W, H * ar) * s, h = w / ar;
    const x = Math.min(0, Math.max(W - w, tx * W - fx * w)), y = Math.min(0, Math.max(H - h, ty * H - fy * h));
    Object.assign(frames[i].style, { width: `${w}px`, height: `${h}px`, left: `${x}px`, top: `${y}px`, transformOrigin: `${fx * 100}% ${fy * 100}%` });
    sh._fx = ((x + fx * w) / W) * 100; sh._fy = ((y + fy * h) / H) * 100;
  });
  reelEl.style.setProperty("--fx", `${shots[1]._fx}%`); reelEl.style.setProperty("--fy", `${shots[1]._fy}%`);
}
layoutReel();
addEventListener("resize", () => { layoutReel(); reel.invalidate(); });
const TAGS = [
  ["Meet the mothers", "Healthy, free-range laying hens"],
  ["Laid fresh this morning", "Kept warm & safe for 21 days"],
  ["Day 21 · Hatching", "New life breaks through the shell"],
  ["Free-range flock", "Mother hen & 6 healthy chicks"],
];
const STAGE_T = [[0, 5.4], [5.4, 10.6], [10.6, 13.0], [13.0, 22]];
let heroStage = -1, heroLastDay = -1;
function onReel() {
  const t = reel.time();
  let st = STAGE_T.findIndex(([a, b]) => t >= a && t < b); if (st < 0) st = 3;
  heroSteps.forEach((li, i) => {
    li.classList.toggle("is-active", i === st); li.classList.toggle("is-done", i < st);
    const [a, b] = STAGE_T[i]; li.querySelector("s").style.transform = `scaleX(${Math.min(1, Math.max(0, (t - a) / (b - a)))})`;
  });
  const day = t < 6.6 ? 0 : Math.round(1 + 20 * Math.min(1, (t - 6.6) / 3.8));
  if (day !== heroLastDay) { heroDay.textContent = `Day ${String(day).padStart(2, "0")}`; heroLastDay = day; }
  if (st !== heroStage) {
    heroStage = st;
    $("#heroTagT").textContent = TAGS[st][0]; $("#heroTagS").textContent = TAGS[st][1];
    gsap.fromTo(".hero__tag", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out", overwrite: "auto" });
  }
}
const [s1, s2, s3] = shots, [f1, f2, f3] = frames;
const night = $(".reel__night", reelEl), flash = $(".reel__flash", reelEl);
const warm = $(".reel__warm", reelEl), burst = $(".reel__burst", reelEl);
const crack1 = $$(".reel__crack .c1", reelEl), crack2 = $$(".reel__crack .c2", reelEl), pip = $(".reel__crack .pip", reelEl);
const reel = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: "none" }, onUpdate: onReel });
const shake = (at, n = 6, amp = 3) => { for (let k = 0; k < n; k++) reel.to(f2, { x: k % 2 ? -amp : amp, y: k % 3 ? amp * 0.4 : -amp * 0.4, duration: 0.045 }, at + k * 0.045); reel.to(f2, { x: 0, y: 0, duration: 0.06 }, at + n * 0.045); };
reel
  // 01 Arrive
  .set(s1, { autoAlpha: 1, zIndex: 3 }, 0).set([s2, s3], { autoAlpha: 0 }, 0)
  .set([crack1, crack2], { strokeDashoffset: 1 }, 0).set(pip, { scale: 0, transformOrigin: "50% 50%" }, 0).set(burst, { scale: 0, opacity: 0 }, 0).set(warm, { opacity: 0 }, 0)
  .fromTo(f1, { scale: 1 }, { scale: 1.14, duration: 6.6, ease: "sine.inOut" }, 0)
  // 02 Lay: an egg-shaped iris opens onto the nest
  .set(s2, { autoAlpha: 1, zIndex: 4, clipPath: () => `ellipse(0% 0% at ${s2._fx}% ${s2._fy}%)` }, 5.0)
  .to(s2, { clipPath: () => `ellipse(120% 150% at ${s2._fx}% ${s2._fy}%)`, duration: 1.4, ease: "expo.inOut" }, 5.0)
  .fromTo(f2, { scale: 1.3 }, { scale: 1, duration: 1.8, ease: "expo.out" }, 5.1)
  .set(s1, { autoAlpha: 0 }, 6.5)
  .set(s2, { clipPath: "none" }, 6.5)
  // incubation: 21 days in 3.8s, day/night cycles, warmth on the egg, slow push-in
  .to(f2, { scale: 1.5, duration: 4.4, ease: "sine.inOut" }, 6.6)
  .to(warm, { opacity: 1, duration: 1.2, ease: "sine.inOut" }, 6.6);
for (let k = 0; k < 3; k++) reel.to(night, { opacity: 0.62, duration: 0.6, ease: "sine.inOut" }, 6.75 + k * 1.25).to(night, { opacity: 0, duration: 0.6, ease: "sine.inOut" }, 7.35 + k * 1.25);
// 03 Hatch: the shell cracks, then bursts into light
shake(10.6, 6, 2.5);
reel
  .to(pip, { scale: 1, duration: 0.12, ease: "back.out(3)" }, 10.62)
  .to(crack1, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, 10.7)
  .to(f2, { scale: 1.7, duration: 2.2, ease: "power1.in" }, 10.8)
  .to(warm, { opacity: 0.4, duration: 0.6 }, 10.8);
shake(11.45, 8, 3.5);
reel
  .to(pip, { scale: 1.35, duration: 0.14, ease: "back.out(2.5)" }, 11.47)
  .to(crack2, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }, 11.5);
shake(12.05, 10, 4.5);
reel
  .to(burst, { scale: 11, opacity: 1, duration: 0.75, ease: "expo.in" }, 12.2)
  .to(flash, { opacity: 1, duration: 0.22, ease: "power2.in" }, 12.78)
  // 04 Thrive
  .set(s3, { autoAlpha: 1, zIndex: 5 }, 13.0).set(s2, { autoAlpha: 0 }, 13.0)
  .to(flash, { opacity: 0, duration: 1.2, ease: "power2.out" }, 13.0)
  .fromTo(f3, { scale: 1.16 }, { scale: 1, duration: 2.4, ease: "expo.out" }, 13.0)
  .to(f3, { scale: 1.07, duration: 6.2, ease: "sine.inOut" }, 15.4)
  // loop back to the start with a slow dissolve
  .set(s1, { zIndex: 6 }, 20.6).set(f1, { scale: 1 }, 20.6)
  .fromTo(s1, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, ease: "power2.inOut" }, 20.6)
  .set({}, {}, 22);
GN.reel = reel; GN.reelSeek = (t) => { reel.pause(); reel.seek(t, false); onReel(); };
function startReel() {
  if (REDUCED) { reel.progress(0.8).pause(); return; }
  reel.play(0);
  ScrollTrigger.create({ trigger: ".hero", start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? reel.resume() : reel.pause()) });
}
gsap.to(".hero__reel", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
gsap.to(".hero__copy", { yPercent: -10, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "40% top", end: "bottom top", scrub: true } });
if (!REDUCED && matchMedia("(pointer: fine)").matches) {
  const px = gsap.quickTo(".reel__shot", "x", { duration: 1.4, ease: "power3.out" });
  const py = gsap.quickTo(".reel__shot", "y", { duration: 1.4, ease: "power3.out" });
  $(".hero").addEventListener("pointermove", (e) => { const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5; px(-nx * 14); py(-ny * 10); });
}
(() => {
  const cv = $("#heroMotes"), ctx = cv.getContext("2d");
  if (!ctx || REDUCED) return;
  let W = 0, H = 0, dpr = 1, on = true;
  const N = innerWidth < 720 ? 26 : 56;
  const motes = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), z: Math.random(), s: 0.4 + Math.random(), ph: Math.random() * 6.28 }));
  const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.5); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener("resize", size);
  ScrollTrigger.create({ trigger: ".hero", start: "top top", end: "bottom top", onToggle: (s) => (on = s.isActive) });
  gsap.ticker.add((time, dt) => {
    if (!on) return;
    const k = Math.min(dt, 50) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const m of motes) {
      m.y -= k * (0.012 + m.z * 0.03); m.x += k * (0.006 + Math.sin(time * 0.6 + m.ph) * 0.01);
      if (m.y < -0.05) { m.y = 1.05; m.x = 0.3 + Math.random() * 0.75; }
      if (m.x > 1.05) m.x = -0.05;
      const r = (1 + m.z * 5) * m.s, a = (0.12 + 0.35 * (1 - m.z)) * (0.6 + 0.4 * Math.sin(time * 1.3 + m.ph)) * Math.min(1, m.x * 2.2);
      const x = m.x * W, y = m.y * H, g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
      g.addColorStop(0, `rgba(255,226,150,${a})`); g.addColorStop(0.4, `rgba(255,190,90,${a * 0.45})`); g.addColorStop(1, "rgba(255,170,60,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 6.283); ctx.fill();
    }
  });
})();

// Life-cycle stage: cinematic widen on scroll
gsap.fromTo(".life__stage", { clipPath: "inset(10% 7% 10% 7% round 48px)" }, { clipPath: "inset(0% 0% 0% 0% round 36px)", ease: "none", scrollTrigger: { trigger: ".life__stage", start: "top 92%", end: "top 30%", scrub: true } });
gsap.from(".life__stage .lifecycle", { y: 40, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".life__stage", start: "top 60%" } });

// ---------------------------------------------------------
// Preloader → intro
// ---------------------------------------------------------
const pre = $("#preloader");
function intro() {
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  const count = { v: 0 };
  tl.to(count, { v: 100, duration: CAPTURE ? 1.2 : 1.5, ease: "power2.inOut", onUpdate: () => ($("#preloaderCount").textContent = Math.round(count.v)) })
    .to(".preloader__egg", { rotation: 0, duration: 0.2, ease: "power2.out", animation: "none" }, ">-0.05")
    .set(".preloader__egg", { animation: "none" })
    .to(".preloader__top", { y: -46, x: 6, rotation: 18, transformOrigin: "50% 100%", duration: 0.7, ease: "back.out(2)" })
    .to(".preloader__yolk", { scale: 1, duration: 0.6, ease: "back.out(3)" }, "<0.05")
    .to(".preloader__bottom", { y: 30, opacity: 0, duration: 0.5, ease: "power2.in" }, "<0.15")
    .to(".preloader__yolk", { scale: 40, duration: 0.9, ease: "expo.in" }, ">-0.05")
    .to(pre, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, ">-0.25")
    .add(startReel, "<0.05")
    .fromTo(".hero__reel", { scale: 1.1, filter: "blur(12px) brightness(.5)" }, { scale: 1, filter: "blur(0px) brightness(1)", duration: 2.4, ease: "expo.out", clearProps: "filter,scale" }, "<")
    .add(() => { document.body.classList.remove("is-loading"); lenis?.start(); }, "<0.2")
    .from(".nestbar__shell", { y: -100, opacity: 0, duration: 1.2 }, "<0.25")
    .from(".hero__eyebrow", { y: 20, opacity: 0 }, "<0.1")
    .from(".hero__title .word", { yPercent: 115, rotate: 4, duration: 1.3, stagger: 0.07 }, "<0.05")
    .from(".hero__lead", { y: 26, opacity: 0 }, "<0.45")
    .from(".hero__ctas > *", { y: 26, opacity: 0, stagger: 0.08 }, "<0.08")
    .from(".lifecycle--hero", { x: 40, opacity: 0 }, "<0.1")
    .from(".hero__script", { opacity: 0, rotate: -20, scale: 0.8 }, "<0.1")
    .from(".stat", { y: 40, opacity: 0, stagger: 0.08 }, "<0.05")
    .add(countUp, "<");
  tl.add(() => pre.remove());
}
function countUp() {
  $$(".stat__num").forEach((el) => {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), suf = el.dataset.suffix || "";
    const o = { v: 0 };
    gsap.to(o, { v: to, duration: 2.2, ease: "power3.out", onUpdate: () => (el.textContent = o.v.toFixed(dec) + suf) });
  });
}
if (REDUCED) { pre.remove(); document.body.classList.remove("is-loading"); countUp(); }
else if (document.fonts && !CAPTURE) document.fonts.ready.then(intro); else intro();

// ---------------------------------------------------------
// Headline & reveal animations
// ---------------------------------------------------------
function setupReveals() {
  $$(".split").forEach((h) => {
    const s = SplitText.create(h, { type: "lines", linesClass: "sl", mask: "lines" });
    gsap.from(s.lines, { yPercent: 110, rotate: 2.5, duration: 1.25, stagger: 0.09, scrollTrigger: { trigger: h, start: "top 86%" } });
  });
  ScrollTrigger.batch(".reveal-up", {
    start: "top 90%",
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, overwrite: true }),
  });
}
if (!REDUCED) (document.fonts ? document.fonts.ready : Promise.resolve()).then(setupReveals);

// Marquee — velocity-reactive
(() => {
  const row = $(".marquee__row"), track = $(".marquee__track");
  row.appendChild(track.cloneNode(true));
  const tracks = $$(".marquee__track", row);
  let x = 0, dir = -1, skew = 0;
  const w = () => track.offsetWidth;
  gsap.ticker.add((time, dtMs) => {
    const v = ScrollTrigger.getAll().length ? (lenis ? lenis.velocity : 0) : 0;
    if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
    const speed = (60 + Math.min(600, Math.abs(v) * 40)) * (dtMs / 1000);
    x += dir * speed; const W = w(); if (x <= -W) x += W; if (x > 0) x -= W;
    skew += ((Math.max(-12, Math.min(12, v * 0.6))) - skew) * 0.1;
    tracks.forEach((t) => { t.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`; });
  });
})();

// Service cards: entrance + 3D tilt + glare
gsap.fromTo(".card", { y: 90, rotateX: -18, opacity: 0, transformOrigin: "50% 100%" }, { y: 0, rotateX: 0, opacity: 1, duration: 1.3, stagger: 0.12, scrollTrigger: { trigger: ".cards", start: "top 82%" } });
if (FINE) $$(".tilt").forEach((card) => {
  const rx = gsap.quickTo(card, "rotationX", { duration: 0.6, ease: "power3.out" }), ry = gsap.quickTo(card, "rotationY", { duration: 0.6, ease: "power3.out" });
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    rx((0.5 - py) * 14); ry((px - 0.5) * 14);
    card.style.setProperty("--gx", `${px * 100}%`); card.style.setProperty("--gy", `${py * 100}%`);
  });
  card.addEventListener("pointerleave", () => { rx(0); ry(0); });
});

// About parallax
gsap.to(".about .parallax-img", { yPercent: -16, ease: "none", scrollTrigger: { trigger: ".about__frame", start: "top bottom", end: "bottom top", scrub: true } });
gsap.from(".about__frame", { clipPath: "inset(18% 18% 18% 18% round 40px)", duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: ".about__frame", start: "top 80%" } });
gsap.from(".about__float", { y: 120, rotate: 8, opacity: 0, duration: 1.4, scrollTrigger: { trigger: ".about__media", start: "top 70%" } });
gsap.from(".about__badge", { scale: 0, rotate: -120, duration: 1.4, ease: "back.out(1.6)", scrollTrigger: { trigger: ".about__media", start: "top 65%" } });
gsap.to(".about__float", { yPercent: -30, ease: "none", scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: true } });

// Eggs 3D section (pinned, scroll-scrubbed)
try {
  const egg = initEgg({ canvas: $("#eggCanvas"), capture: CAPTURE });
  GN.egg = egg;
  const callouts = $$(".eggs__callout");
  const mmEgg = gsap.matchMedia();
  const updateEgg = (p) => {
    egg.setProgress(p);
    callouts.forEach((c, i) => { const k = Math.min(1, Math.max(0, (p - 0.55 - i * 0.07) / 0.12)); c.style.opacity = k; c.style.transform = `translateY(${(1 - k) * 24}px) scale(${0.9 + k * 0.1})`; });
    $(".eggs__hint").style.opacity = 1 - Math.min(1, p * 4);
  };
  mmEgg.add("(min-width: 721px)", () => {
    ScrollTrigger.create({ trigger: ".eggs", start: "top top", end: "+=130%", pin: ".eggs__pin", scrub: true, onUpdate: (self) => updateEgg(self.progress) });
  });
  mmEgg.add("(max-width: 720px)", () => {
    ScrollTrigger.create({ trigger: ".eggs__stage", start: "top 85%", end: "bottom 25%", scrub: true, onUpdate: (self) => updateEgg(self.progress) });
  });
} catch (err) { console.warn(err); }

// Tech dashboard
ScrollTrigger.create({
  trigger: "#dash", start: "top 75%", once: true,
  onEnter: () => {
    $("#dash").classList.add("is-in");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.from(".dash > *", { y: 50, opacity: 0, stagger: 0.08, duration: 1.2 })
      .to(".gauge__val", { strokeDashoffset: 157 * (1 - 0.56), duration: 1.8 }, 0.3)
      .to(".ring__val", { strokeDashoffset: 163.4 * (1 - 0.62), duration: 1.8 }, 0.4)
      .to(".spark__line", { strokeDashoffset: 0, duration: 2, ease: "power2.inOut" }, 0.4)
      .to(".spark__fill", { opacity: 1, duration: 1 }, 1.4)
      .fromTo(".spark__dot", { scale: 0, opacity: 0, transformOrigin: "center" }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(3)" }, 2.2)
      .from(".dash__box", { scale: 0.6, opacity: 0, stagger: 0.2, duration: 0.8, ease: "back.out(2)" }, 0.8);
  },
});
gsap.to(".dash__scan img", { scale: 1.12, ease: "none", scrollTrigger: { trigger: "#dash", start: "top bottom", end: "bottom top", scrub: true } });

// Process — horizontal scroll on desktop
const mm = gsap.matchMedia();
mm.add("(min-width: 1101px)", () => {
  const track = $(".process__track");
  const dist = () => track.scrollWidth - window.innerWidth + 40;
  const tween = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: ".process", start: "top top", end: () => "+=" + dist(), pin: ".process__pin", scrub: 0.6, invalidateOnRefresh: true } });
  gsap.to(".process__line span", { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".process", start: "top top", end: () => "+=" + dist(), scrub: 0.6 } });
  gsap.fromTo(".step__media", { clipPath: "inset(100% 0 0 0 round 28px)" }, { clipPath: "inset(0% 0 0 0 round 28px)", duration: 1.3, ease: "expo.inOut", stagger: 0.12, scrollTrigger: { trigger: ".process", start: "top 70%" } });
});
mm.add("(max-width: 1100px)", () => {
  gsap.to(".process__line span", { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".process__track", start: "top 80%", end: "bottom 40%", scrub: true } });
});

// Testimonials carousel (drag + auto)
(() => {
  const track = $("#testiTrack"), cards = $$(".quote", track), dots = $("#testiDots");
  let idx = 0, x = 0, timer;
  cards.forEach((_, i) => { const b = document.createElement("button"); b.setAttribute("aria-label", `Testimonial ${i + 1}`); b.addEventListener("click", () => go(i)); dots.appendChild(b); });
  const maxIdx = () => cards.length - 1;
  function go(i, user = true) {
    idx = (i + cards.length) % cards.length;
    x = -cards[idx].offsetLeft;
    const maxX = -(track.scrollWidth - track.parentElement.offsetWidth);
    gsap.to(track, { x: Math.max(maxX, x), duration: 1.1, ease: "expo.out" });
    cards.forEach((c, k) => c.classList.toggle("is-current", k === idx));
    $$("button", dots).forEach((d, k) => d.classList.toggle("is-on", k === idx));
    if (user) restart();
  }
  function restart() { clearInterval(timer); timer = setInterval(() => go(idx + 1 > maxIdx() ? 0 : idx + 1, false), 5000); }
  $("#testiPrev").addEventListener("click", () => go(idx - 1));
  $("#testiNext").addEventListener("click", () => go(idx + 1));
  let sx = 0, dragging = false, startX = 0;
  const vp = $(".testi__viewport");
  vp.addEventListener("pointerdown", (e) => { dragging = true; sx = e.clientX; startX = gsap.getProperty(track, "x"); vp.setPointerCapture(e.pointerId); clearInterval(timer); });
  vp.addEventListener("pointermove", (e) => { if (dragging) gsap.set(track, { x: startX + (e.clientX - sx) }); });
  const end = (e) => { if (!dragging) return; dragging = false; const d = e.clientX - sx; if (Math.abs(d) > 60) go(idx + (d < 0 ? 1 : -1)); else go(idx); };
  vp.addEventListener("pointerup", end); vp.addEventListener("pointercancel", end);
  go(0, false); restart();
  gsap.fromTo(".quote", { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 1.1, clearProps: "transform,opacity", scrollTrigger: { trigger: ".testi__viewport", start: "top 85%" } });
})();

// Pricing: billing switch + spotlight + entrance
(() => {
  const opts = $$(".switch__opt"), thumb = $(".switch__thumb");
  const place = (b) => gsap.set(thumb, { x: b.offsetLeft - 5, width: b.offsetWidth });
  requestAnimationFrame(() => place(opts[0]));
  window.addEventListener("resize", () => place($(".switch__opt.is-on")));
  opts.forEach((b) => b.addEventListener("click", () => {
    opts.forEach((o) => o.classList.toggle("is-on", o === b)); place(b);
    const mode = b.dataset.billing;
    $$(".plan__price b[data-once]").forEach((el) => {
      const from = parseFloat(el.textContent.replace(/,/g, "")), to = parseFloat(el.dataset[mode].replace(/,/g, ""));
      const o = { v: from };
      gsap.to(o, { v: to, duration: 0.9, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("en-US")) });
    });
    $$(".plan__price .per[data-once]").forEach((el) => (el.textContent = el.dataset[mode]));
  }));
  $$(".spot").forEach((p) => p.addEventListener("pointermove", (e) => { const r = p.getBoundingClientRect(); p.style.setProperty("--mx", `${e.clientX - r.left}px`); p.style.setProperty("--my", `${e.clientY - r.top}px`); }));
  gsap.fromTo(".plan", { y: 100, opacity: 0 }, { y: (i, el) => (el.classList.contains("plan--hot") && innerWidth > 1100 ? -14 : 0), opacity: 1, stagger: 0.12, duration: 1.3, clearProps: "transform,opacity", scrollTrigger: { trigger: ".plans", start: "top 85%" } });
})();

// Gallery strip: auto-drift + drag + lightbox with prev/next
const lightbox = document.createElement("div");
lightbox.className = "lightbox";
lightbox.innerHTML = `<img alt="" /><button class="roundbtn lightbox__prev" aria-label="Previous photo"><svg viewBox="0 0 20 20"><path d="M12 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="roundbtn lightbox__next" aria-label="Next photo"><svg viewBox="0 0 20 20"><path d="M8 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="lightbox__cap"></span>`;
document.body.appendChild(lightbox);
const galleryItems = $$(".strip__item").map((f) => ({ src: $("img", f).getAttribute("src"), cap: $("figcaption", f).textContent }));
let lbIdx = 0;
function showLightbox(i) {
  lbIdx = (i + galleryItems.length) % galleryItems.length;
  const img = $("img", lightbox);
  img.src = galleryItems[lbIdx].src;
  img.alt = galleryItems[lbIdx].cap;
  $(".lightbox__cap", lightbox).textContent = `${String(lbIdx + 1).padStart(2, "0")} / ${String(galleryItems.length).padStart(2, "0")} — ${galleryItems[lbIdx].cap}`;
  if (!lightbox.classList.contains("is-open")) { lightbox.classList.add("is-open"); lenis?.stop(); }
  gsap.fromTo(img, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.6 });
}
function closeLightbox() { if (!lightbox.classList.contains("is-open")) return; lightbox.classList.remove("is-open"); lenis?.start(); }
lightbox.addEventListener("click", (e) => {
  if (e.target.closest(".lightbox__prev")) return showLightbox(lbIdx - 1);
  if (e.target.closest(".lightbox__next")) return showLightbox(lbIdx + 1);
  closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("is-open")) return;
  if (e.key === "ArrowRight") showLightbox(lbIdx + 1);
  if (e.key === "ArrowLeft") showLightbox(lbIdx - 1);
});
$(".js-gallery-all")?.addEventListener("click", () => showLightbox(0));
(() => {
  const strip = $(".strip"), track = $(".strip__track");
  if (!strip || !track) return;
  const originals = $$(".strip__item", track);
  originals.forEach((n) => { const c = n.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); });
  let x = 0, vx = 0, dragging = false, moved = false, lastX = 0, hover = false, visible = false;
  $$(".strip__item", track).forEach((f, i) => f.addEventListener("click", () => { if (!moved) showLightbox(i % originals.length); }));
  strip.addEventListener("pointerenter", () => (hover = true));
  strip.addEventListener("pointerleave", () => (hover = false));
  strip.addEventListener("pointerdown", (e) => { dragging = true; moved = false; lastX = e.clientX; vx = 0; });
  addEventListener("pointermove", (e) => { if (!dragging) return; const d = e.clientX - lastX; lastX = e.clientX; if (Math.abs(d) > 2) moved = true; x += d; vx = d; });
  addEventListener("pointerup", () => (dragging = false));
  strip.addEventListener("dragstart", (e) => e.preventDefault());
  ScrollTrigger.create({ trigger: strip, start: "top bottom", end: "bottom top", onToggle: (s) => (visible = s.isActive) });
  gsap.ticker.add((t, dt) => {
    if (!visible || REDUCED) return;
    const k = Math.min(dt / 16.67, 3);
    if (!dragging) { vx *= 0.94; x += vx * k - (hover ? 0.18 : 0.75) * k - Math.min(Math.abs(lenis?.velocity || 0) * 0.3, 14); }
    const H = track.scrollWidth / 2;
    if (H > 0) { while (x <= -H) x += H; while (x > 0) x -= H; }
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
  gsap.from(originals, { y: 90, opacity: 0, rotate: 2.5, duration: 1.3, ease: "expo.out", stagger: 0.07, scrollTrigger: { trigger: strip, start: "top 88%" } });
})();

// FAQ: smooth accordion (one open at a time)
$$(".acc").forEach((d) => {
  const sum = $("summary", d), body = $(".acc__body", d);
  sum.addEventListener("click", (e) => {
    e.preventDefault();
    if (d.open) {
      gsap.to(body, { height: 0, duration: 0.5, ease: "power3.inOut", onComplete: () => { d.open = false; gsap.set(body, { clearProps: "height" }); } });
    } else {
      $$(".acc[open]").forEach((o) => { if (o !== d) { const b = $(".acc__body", o); gsap.to(b, { height: 0, duration: 0.45, ease: "power3.inOut", onComplete: () => { o.open = false; gsap.set(b, { clearProps: "height" }); } }); } });
      d.open = true; gsap.from(body, { height: 0, duration: 0.6, ease: "power3.out" });
    }
  });
});

// CTA parallax + form
gsap.to(".cta__bg", { yPercent: -8, scale: 1.25, ease: "none", scrollTrigger: { trigger: ".cta", start: "top bottom", end: "bottom top", scrub: true } });
gsap.fromTo(".cta__band", { y: 80, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 1.4, scrollTrigger: { trigger: ".cta", start: "top 88%" } });
gsap.from([".cta__icon", ".cta__copy", ".cta__actions"], { x: -40, opacity: 0, stagger: 0.12, duration: 1.2, delay: 0.2, scrollTrigger: { trigger: ".cta", start: "top 85%" } });
const quoteModal = $("#quoteModal");
function openQuote() {
  closeMenus();
  quoteModal.hidden = false;
  lenis?.stop();
  gsap.fromTo(".quote-modal__panel", { y: 40, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "expo.out" });
  gsap.fromTo(".quote-modal__backdrop", { opacity: 0 }, { opacity: 1, duration: 0.4 });
  setTimeout(() => $("input[name=name]", quoteModal)?.focus({ preventScroll: true }), 120);
}
function closeQuote() { if (quoteModal.hidden) return; quoteModal.hidden = true; lenis?.start(); }
$$(".js-quote").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openQuote(); }));
$$("[data-close]", quoteModal).forEach((el) => el.addEventListener("click", closeQuote));
GN.openQuote = openQuote;
$("#quoteForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.currentTarget, ok = $(".qform__ok", f), label = $(".qform__label", f);
  let bad = false;
  $$("input[required]", f).forEach((i) => { const err = !i.value.trim(); i.closest(".field").classList.toggle("is-error", err); bad ||= err; });
  if (bad) { gsap.fromTo(f, { x: -10 }, { x: 0, duration: 0.6, ease: "elastic.out(1, .3)" }); ok.style.color = "var(--comb)"; ok.textContent = "Please add your name and phone number."; return; }
  label.textContent = "Sending…";
  setTimeout(() => {
    label.textContent = "Request sent ✓"; ok.style.color = ""; ok.textContent = `Thanks ${$("input[name=name]", f).value.split(" ")[0]}! Our farm team will reach out shortly.`;
    toast("Quote request received"); f.reset();
    setTimeout(() => (label.textContent = "Get My Quote"), 3500);
  }, 900);
});

// Footer wordmark fills with yolk as you arrive
gsap.to(".footer__word span", { backgroundPosition: "0% 0%", ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true } });
gsap.from(".footer__word span", { yPercent: 40, ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true } });
$("#toTop").addEventListener("click", () => scrollToTarget("#home"));
$("#year").textContent = new Date().getFullYear();

// section tracking is created last so it measures after every pin spacer exists
function setupSectionTracking() {
  $$("main > section[id]").forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec, start: "top 45%", end: "bottom 45%",
      onToggle: (self) => { if (self.isActive) { setActive(sec.id); setLabel(`${String(i + 1).padStart(2, "0")} — ${sec.dataset.label || sec.id}`); } },
    });
  });
}
setupSectionTracking();
window.addEventListener("load", () => ScrollTrigger.refresh());
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => ScrollTrigger.refresh(), 100));
