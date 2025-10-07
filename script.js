/* =========================
   script.js – Interactivity & Effects (fixed)
   ========================= */

/* ---------- Utilities ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const cssVar = (name) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/* ---------- Hover & Click Sounds (moved to top + gated) ---------- */
let audioCtx; // declare before any use
let soundEnabled = false; // enable after first user gesture

function useAudioCtx() {
  if (!audioCtx)
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function beep({ freq = 440, dur = 0.05, vol = 0.08, type = "sine" } = {}) {
  if (!soundEnabled) return; // do nothing until user interacts
  const ctx = useAudioCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur);
}
function hoverSound(scale = 1) {
  beep({ freq: 700 * scale, dur: 0.03, vol: 0.04, type: "triangle" });
}
function clickSound(scale = 1) {
  beep({ freq: 260 * scale, dur: 0.06, vol: 0.06, type: "square" });
}

// Enable sound on first gesture only (avoids autoplay restrictions)
window.addEventListener(
  "pointerdown",
  () => {
    soundEnabled = true;
  },
  { once: true, passive: true }
);

/* ---------- Theme: Dark / Light Toggle (with persistence) ---------- */
(function themeInit() {
  const root = document.documentElement;
  const saved = localStorage.getItem("sd_theme");
  if (saved) {
    if (saved === "dark") root.classList.add("dark");
  } else if (
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    root.classList.add("dark");
  }
  const btn = $("#themeToggle");
  if (btn) {
    btn.addEventListener("click", () => {
      root.classList.toggle("dark");
      localStorage.setItem(
        "sd_theme",
        root.classList.contains("dark") ? "dark" : "light"
      );
      clickSound();
    });
  }
})();

/* ---------- Smooth scrolling for navbar links + Active link highlight ---------- */
const navLinks = $$(".nav-links a");
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    if (link.hash) {
      e.preventDefault();
      const target = document.querySelector(link.hash);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      clickSound();
    }
  });
});

const sections = $$("section[id]");
const primary = cssVar("--primary") || "#3b82f6";
function setActiveLink(id) {
  navLinks.forEach((a) => {
    const isActive = a.getAttribute("href") === `#${id}`;
    a.style.background = "";
    a.style.color = "";
    a.style.borderRadius = "";
    if (isActive) {
      a.style.background = "rgba(59,130,246,.12)";
      a.style.color = primary;
      a.style.borderRadius = "8px";
    }
  });
}
window.addEventListener("scroll", () => {
  let current = sections[0]?.id || "";
  const offset = 120;
  sections.forEach((sec) => {
    if (window.scrollY >= sec.offsetTop - offset) current = sec.id;
  });
  if (current) setActiveLink(current);
});

/* ---------- Typing animation ---------- */
(function typing() {
  const el = $("#typed");
  if (!el) return;
  const text = el.getAttribute("data-text") || el.textContent.trim();
  el.textContent = "";
  let i = 0;
  function type() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      i++;
      hoverSound(0.03); // will be silent until first user gesture
      setTimeout(type, 40 + Math.random() * 40);
    }
  }
  type();
})();

/* ---------- Back-to-top button ---------- */
(function backToTop() {
  const btn = $("#backToTop");
  if (!btn) return;
  const toggle = () =>
    (btn.style.display = window.
scrollY > 400 ? "block" : "none");
  window.addEventListener("scroll", toggle);
  toggle();
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    clickSound();
  });
})();

/* ---------- Section fade-in via IntersectionObserver ---------- */
(function revealOnScroll() {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );
  $$(".reveal").forEach((el) => observer.observe(el));
})();

/* ---------- Button Ripple Effect ---------- */
(function rippleInit() {
  const addRipple = (e) => {
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const wave = document.createElement("span");
    Object.assign(wave.style, {
      position: "absolute",
      left: '${x}px',
      top: '${y}px',
      width: '${size}px',
      height: '${size}px',
      borderRadius: "50%",
      background: "rgba(255,255,255,.35)",
      transform: "scale(0)",
      opacity: "1",
      transition: "transform .45s ease, opacity .6s ease",
      pointerEvents: "none",
    });
    target.appendChild(wave);
    requestAnimationFrame(() => (wave.style.transform = "scale(1.8)"));
    setTimeout(() => (wave.style.opacity = "0"), 200);
    setTimeout(() => wave.remove(), 600);
  };
  $$(".ripple, .btn, button[type='submit']").forEach((b) => {
    b.classList.add("ripple");
    b.addEventListener("pointerdown", (e) => {
      addRipple(e);
      clickSound();
    });
    b.addEventListener("pointerenter", () => hoverSound());
  });
})();

/* ---------- Footer year (auto) ---------- */
const footerP = document.querySelector("footer p");
if (footerP) {
  footerP.innerHTML = `&copy; ${new Date().getFullYear()} Sonam Dechen | All Rights Reserved`;
}

/* ---------- Contact form: validate + confetti ---------- */
(function contactForm() {
  const form = $("#contactForm");
  const canvas = $("#confetti");
  const contact = $("#contact");
  if (!form || !canvas || !contact) return;

  // Ensure proper positioning context
  contact.style.position = contact.style.position || "relative";
  canvas.style.position = "absolute";
  canvas.style.left = "0";
  canvas.style.top = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";

  // Prefill from localStorage
  try {
    $("#name").value = localStorage.getItem("sd_last_name") || "";
    $("#email").value = localStorage.getItem("sd_last_email") || "";
  } catch {}

  function validate() {
    const name = $("#name");
    const email = $("#email");
    const message = $("#message");
    if (!name.value.trim())
      return { ok: false, el: name, msg: "Please enter your name." };
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    if (!emailOk)
      return {
        ok: false,
        el: email,
        msg: "Please enter a valid email address.",
      };
    if (!message.value.trim())
      return { ok: false, el: message, msg: "Please enter your message." };
    return { ok: true };
  }

  function popConfetti() {
    const ctx = canvas.getContext("2d");
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width,
      H = rect.height;
    const colors = [
      "#3b82f6",
      "#2563eb",
      "#7c3aed",
      "#a78bfa",
      "#22c55e",
      "#f59e0b",
      "#ef4444",
    ];
    const parts = Array.from({ length: 120 }, () => ({
      x: W / 2,
      y: 20,
      vx: (Math.random() - 0.5) * 6,
      vy: Math.random() * 3 + 2,
      size: Math.random() * 6 + 4,
      color: colors[(Math.random() * colors.length) | 0],
      life: 80 + Math.
random() * 40,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.2,
    }));

    let frame = 0;
    (function tick() {
      frame++;
      ctx.clearRect(0, 0, W, H);
      parts.forEach((p) => {
        p.vy += 0.08;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life--;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });
      if (frame < 180) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W, H);
    })();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = validate();
    if (!res.ok) {
      alert(res.msg);
      res.el.focus();
      return;
    }
    try {
      localStorage.setItem("sd_last_name", $("#name").value.trim());
      localStorage.setItem("sd_last_email", $("#email").value.trim());
    } catch {}
    alert(
      `Thank you, ${$(
        "#name"
      ).value.trim()}! Your message has been prepared. (Demo only — no backend configured.)`
    );
    popConfetti();
    form.reset();
    clickSound(0.9);
  });
})();

/* ---------- Navbar subtle shadow on scroll ---------- */
(function navbarShadow() {
  const navbar = $(".navbar");
  if (!navbar) return;
  const setShadow = () => {
    navbar.style.boxShadow =
      window.scrollY > 4 ? "0 2px 12px rgba(0,0,0,.06)" : "none";
  };
  setShadow();
  window.addEventListener("scroll", setShadow);
})();

/* ---------- Link & Button sound hints (now that audio is gated) ---------- */
$$("a, .btn, button, .nav-links a").forEach((el) => {
  el.addEventListener("pointerenter", () => hoverSound(), { passive: true });
});

/* ---------- Mouse Trail (canvas) ---------- */
(function mouseTrail() {
  const canvas = $("#mouseTrail");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let W, H, dpr;
  const points = [];
  function resize() {
    dpr = Math.max(1, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  let lastMove = 0;
  window.addEventListener(
    "pointermove",
    (e) => {
      const now = performance.now();
      if (now - lastMove < 12) return;
      lastMove = now;
      points.push({ x: e.clientX, y: e.clientY, life: 1 });
    },
    { passive: true }
  );

  (function draw() {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      p.life -= 0.02;
      if (p.life <= 0) {
        points.splice(i, 1);
        i--;
        continue;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6 * p.life, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(124,58,237,${0.25 * p.life})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  })();
})();

/* ---------- Floating Background Particles (canvas) ---------- */
(function bgParticles() {
  const canvas = $("#bgParticles");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let W, H, dpr;
  function resize() {
    dpr = Math.max(1, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  const count = Math.min(100, Math.floor((W * H) / 18000));
  const dots = Array.from({ length: count }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.8 + 0.8,
    vx: (Math.random() - 0.5) * 0.15,
    vy: (Math.random() - 0.5) * 0.15,
    hue: Math.random() * 360,
  }));

  (function tick() {
    ctx.clearRect(0, 0, W, H);
    // lines
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
const a = dots[i],
          b = dots[j];
        const dx = a.x - b.x,
          dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120) {
          ctx.strokeStyle = `rgba(99,102,241, ${0.08 * (1 - dist / 120)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    // dots
    const isDark = document.documentElement.classList.contains("dark"); // fixed
    dots.forEach((d) => {
      d.x += d.vx;
      d.y += d.vy;
      if (d.x < -10) d.x = W + 10;
      if (d.x > W + 10) d.x = -10;
      if (d.y < -10) d.y = H + 10;
      if (d.y > H + 10) d.y = -10;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${d.hue}, 90%, ${isDark ? 70 : 40}%, .25)`;
      ctx.fill();
    });
    requestAnimationFrame(tick);
  })();
})();

/* ---------- Minor niceties ---------- */
window.addEventListener("load", () => {
  document.documentElement.classList.remove("no-js");
});
