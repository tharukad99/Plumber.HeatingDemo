/* Aquaflame — interactions & animation (vanilla JS, no dependencies) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  document.body.classList.add("loading");

  /* ---------- Split text into animated words ---------- */
  let wordIndex = 0;
  function splitNode(node) {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span");
          w.className = "word";
          const inner = document.createElement("span");
          inner.textContent = part;
          inner.style.setProperty("--i", wordIndex++);
          w.appendChild(inner);
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== "BR") {
        splitNode(child);
      }
    });
  }
  $$(".split").forEach((el) => { wordIndex = 0; splitNode(el); });

  /* ---------- Reveal delays ---------- */
  $$("[data-delay]").forEach((el) => (el.style.transitionDelay = el.dataset.delay + "s"));

  /* ---------- Preloader ---------- */
  const preloader = $("#preloader");
  const countEl = $("#loadCount");
  const wave = $(".preloader__wave");
  let p = 0;
  const startSite = () => {
    preloader.classList.add("done");
    document.body.classList.remove("loading");
    setTimeout(() => $$(".hero .split, .hero .reveal").forEach((el) => el.classList.add("in")), 250);
    setTimeout(() => (preloader.style.display = "none"), 1300);
  };
  if (reduced) { p = 100; startSite(); }
  else {
    const tick = () => {
      p = Math.min(100, p + Math.random() * 7 + 2);
      countEl.textContent = Math.floor(p);
      wave.style.transform = `translateY(${-p * 1.3}px)`;
      if (p < 100) setTimeout(tick, 40);
      else setTimeout(startSite, 300);
    };
    tick();
  }

  /* ---------- Intersection reveals ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.classList.contains("count")) runCounter(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
  $$(".reveal, .split, .count").forEach((el) => { if (!el.closest(".hero")) io.observe(el); });

  /* ---------- Counters ---------- */
  function runCounter(el) {
    const to = +el.dataset.to, dur = 2000, t0 = performance.now();
    const step = (t) => {
      const k = clamp((t - t0) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(to * eased).toLocaleString();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Custom cursor ---------- */
  const cursor = $("#cursor"), dot = $("#cursorDot");
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; });
  if (finePointer) {
    const loop = () => {
      cx = lerp(cx, mx, 0.16); cy = lerp(cy, my, 0.16);
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    $$("a, button, .card, summary, .chips span, input[type=range]").forEach((el) => {
      el.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
      el.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
      });
      btn.addEventListener("pointerleave", () => (btn.style.transform = ""));
    });
  }

  /* ---------- Spotlight cards ---------- */
  $$(".spot").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- 3D tilt ---------- */
  if (finePointer && !reduced) {
    $$(".tilt").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------- Nav: scroll state, hide on scroll down, active link ---------- */
  const nav = $("#nav"), progress = $("#scrollProgress");
  let lastY = 0;
  const sections = $$("main section[id]");
  const links = $$(".nav__links a");
  function onScroll() {
    const y = scrollY;
    nav.classList.toggle("scrolled", y > 40);
    nav.classList.toggle("hidden", y > lastY && y > 600 && !$("#navLinks").classList.contains("open"));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    let current = "";
    sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = s.id; });
    links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
    updateProcess();
    updatePipes();
  }
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = $("#burger"), navLinks = $("#navLinks");
  burger.addEventListener("click", () => {
    burger.classList.toggle("open");
    navLinks.classList.toggle("open");
  });
  links.forEach((a) => a.addEventListener("click", () => { burger.classList.remove("open"); navLinks.classList.remove("open"); }));

  /* ---------- Hero canvas: rising bubbles & embers ---------- */
  const canvas = $("#heroCanvas");
  const ctx = canvas.getContext("2d");
  let W, H, DPR, particles = [];
  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const count = Math.round(clamp(W / 14, 40, 110));
    particles = Array.from({ length: count }, () => spawn(true));
  }
  function spawn(initial) {
    const x = Math.random() * W;
    const warm = Math.random() < x / W * 0.9 + 0.05; // warmer toward the right
    return {
      x, y: initial ? Math.random() * H : H + 20,
      r: warm ? Math.random() * 1.8 + 0.6 : Math.random() * 4 + 1.5,
      vy: warm ? Math.random() * 0.9 + 0.4 : Math.random() * 0.6 + 0.25,
      sway: Math.random() * Math.PI * 2,
      warm, life: Math.random(),
    };
  }
  let heroVisible = true;
  new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe($("#hero"));
  function draw() {
    if (heroVisible) {
      ctx.clearRect(0, 0, W, H);
      const rect = canvas.getBoundingClientRect();
      const px = mx - rect.left, py = my - rect.top;
      for (const p of particles) {
        p.sway += 0.02;
        p.y -= p.vy;
        p.x += Math.sin(p.sway) * (p.warm ? 0.6 : 0.3);
        const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy);
        if (d < 120) { p.x += (dx / d) * (120 - d) * 0.04; p.y += (dy / d) * (120 - d) * 0.04; }
        if (p.y < -20) Object.assign(p, spawn(false));
        const fade = clamp(p.y / H, 0, 1);
        if (p.warm) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(255,${120 + Math.floor(fade * 60)},60,${0.85 * fade})`;
          ctx.shadowColor = "rgba(255,120,50,.9)"; ctx.shadowBlur = 12;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = `rgba(125,211,252,${0.5 * fade})`; ctx.lineWidth = 1;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.fillStyle = `rgba(255,255,255,${0.5 * fade})`;
          ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(draw);
  }
  resize();
  addEventListener("resize", resize);
  if (!reduced) draw();

  /* ---------- Thermostat ---------- */
  const thermo = $("#thermo"), range = $("#tempRange"), tempVal = $("#tempVal");
  const bar = $("#dialBar"), statusEl = $("#thermoStatus"), saving = $("#saving"), eff = $("#boilerEff");
  const ticksG = $("#ticks");
  const ARC = 414.69, CIRC = 552.92, NT = 36;
  for (let i = 0; i <= NT; i++) {
    const a = (i / NT) * 270 * (Math.PI / 180);
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    l.setAttribute("x1", 110 + Math.cos(a) * 100); l.setAttribute("y1", 110 + Math.sin(a) * 100);
    l.setAttribute("x2", 110 + Math.cos(a) * 106); l.setAttribute("y2", 110 + Math.sin(a) * 106);
    ticksG.appendChild(l);
  }
  const tickEls = $$("line", ticksG);
  const mix = (c1, c2, t) => c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
  function setTemp(v) {
    const t = (v - 12) / 18;
    tempVal.textContent = (+v % 1 ? (+v).toFixed(1) : v);
    bar.style.strokeDasharray = `${ARC * t} ${CIRC}`;
    tickEls.forEach((l, i) => l.classList.toggle("on", i / NT <= t));
    const c = t < 0.5 ? mix([56, 189, 248], [167, 139, 250], t * 2) : mix([167, 139, 250], [255, 138, 61], (t - 0.5) * 2);
    thermo.style.setProperty("--tc", `rgb(${c})`);
    statusEl.textContent = v < 17 ? "Eco" : v <= 23 ? "Heating" : "Boost";
    saving.textContent = `£${Math.max(40, Math.round(520 - v * 10))}/yr`;
    eff.textContent = `${Math.round(97 - t * 5)}%`;
  }
  range.addEventListener("input", (e) => setTemp(e.target.value));
  setTemp(range.value);
  // gentle idle demo animation until the user interacts
  let demo = !reduced, demoT = 0;
  range.addEventListener("pointerdown", () => (demo = false), { once: true });
  setTimeout(function demoLoop() {
    if (!demo) return;
    demoT += 0.05;
    const v = Math.round((21 + Math.sin(demoT) * 3) * 2) / 2;
    range.value = v; setTemp(v);
    setTimeout(demoLoop, 220);
  }, 3500);

  /* ---------- Process steps ---------- */
  const steps = $$(".step"), processFill = $("#processFill"), processSteps = $("#processSteps");
  function updateProcess() {
    const mid = innerHeight * 0.55;
    let active = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) active = i; });
    steps.forEach((s, i) => s.classList.toggle("active", i === active));
    const r = processSteps.getBoundingClientRect();
    const k = clamp((mid - r.top) / r.height, 0, 1);
    processFill.style.transform = `scaleX(${k})`;
  }

  /* ---------- Pipes draw on scroll ---------- */
  const pipes = $$(".pipe--flow");
  pipes.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.dataset.len = L; });
  const pipeSvg = $("#pipes");
  function updatePipes() {
    const r = pipeSvg.getBoundingClientRect();
    const k = clamp((innerHeight - r.top) / (innerHeight * 0.9 + r.height * 0.3), 0, 1);
    pipes.forEach((p, i) => {
      const local = clamp(k * 1.3 - i * 0.12, 0, 1);
      p.style.strokeDashoffset = p.dataset.len * (1 - local);
    });
  }

  /* ---------- Pricing toggle ---------- */
  const toggleBtns = $$(".toggle__btn"), pill = $(".toggle__pill");
  function movePill(btn) {
    pill.style.width = btn.offsetWidth + "px";
    pill.style.transform = `translateX(${btn.offsetLeft - 5}px)`;
  }
  toggleBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      toggleBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      movePill(btn);
      const key = btn.dataset.period === "yearly" ? "y" : "m";
      $$(".price").forEach((el) => {
        el.classList.add("flip");
        setTimeout(() => { el.textContent = (+el.dataset[key]).toFixed(+el.dataset[key] % 1 ? 2 : 0); el.classList.remove("flip"); }, 220);
      });
    })
  );
  addEventListener("load", () => movePill($(".toggle__btn.is-active")));
  addEventListener("resize", () => movePill($(".toggle__btn.is-active")));
  movePill($(".toggle__btn.is-active"));

  /* ---------- Accordion: only one open ---------- */
  $$(".acc").forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) $$(".acc").forEach((o) => o !== d && (o.open = false));
  }));

  /* ---------- Form ---------- */
  const form = $("#bookForm"), toast = $("#toast");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    $$("input[required]", form).forEach((i) => {
      const f = i.closest(".field");
      f.classList.remove("error");
      if (!i.value.trim()) { void f.offsetWidth; f.classList.add("error"); ok = false; }
    });
    if (!ok) return;
    form.reset();
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3500);
  });

  onScroll();
})();
