document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

/* ---------- Mobile navigation ---------- */
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Theme toggle ---------- */
const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");

function syncThemeLabel() {
  const dark = root.getAttribute("data-theme") === "dark";
  themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
}

themeToggle.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
  syncThemeLabel();
});
syncThemeLabel();

/* ---------- Active nav link ---------- */
const sectionLinks = new Map(
  [...navLinks.querySelectorAll("a")].map(link => [link.getAttribute("href").slice(1), link])
);

const navObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      sectionLinks.forEach(link => link.classList.remove("active"));
      sectionLinks.get(entry.target.id)?.classList.add("active");
    }
  });
}, { rootMargin: "-40% 0px -55% 0px" });

sectionLinks.forEach((_, id) => {
  const section = document.getElementById(id);
  if (section) navObserver.observe(section);
});

/* ---------- Scroll progress bar ---------- */
const progress = document.getElementById("progress");
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = max > 0 ? `${(window.scrollY / max) * 100}%` : "0";
}
window.addEventListener("scroll", updateProgress, { passive: true });
updateProgress();

/* ---------- Reveal on scroll (staggered inside grids) ---------- */
document.querySelectorAll(".stagger").forEach(group => {
  group.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${i * 90}ms`;
  });
});

const revealObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      el.classList.add("in");
      obs.unobserve(el);
      // Once revealed, drop the reveal timing so hover effects respond instantly.
      setTimeout(() => {
        el.style.transitionDelay = "";
        el.classList.add("done");
      }, 1000);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

/* ---------- Mouse-follow glow on cards ---------- */
document.querySelectorAll(".glow").forEach(card => {
  card.addEventListener("mousemove", e => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });
});

/* ---------- Typing effect ---------- */
const typedEl = document.getElementById("typed");
const words = JSON.parse(typedEl.dataset.words);

if (!reduceMotion) {
  let wordIndex = 0;
  let charIndex = words[0].length;
  let deleting = true;

  const tick = () => {
    const word = words[wordIndex];
    typedEl.textContent = word.slice(0, charIndex);
    let delay = deleting ? 45 : 85;

    if (!deleting && charIndex === word.length) {
      deleting = true;
      delay = 1600;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      delay = 300;
    } else {
      charIndex += deleting ? -1 : 1;
    }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 1800);
}

/* ---------- Count-up numbers ---------- */
document.querySelectorAll("[data-count]").forEach(el => {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  if (reduceMotion) return;
  el.textContent = `0${suffix}`;
  const start = performance.now();
  const step = now => {
    const t = Math.min((now - start) / 1400, 1);
    el.textContent = `${Math.round(target * (1 - Math.pow(1 - t, 3)))}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

/* ---------- Particle network background ---------- */
const canvas = document.getElementById("bg");
const ctx = canvas.getContext("2d");
let particles = [];
let running = true;
const mouse = { x: -9999, y: -9999 };

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * ratio;
  canvas.height = canvas.offsetHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(90, Math.floor((canvas.offsetWidth * canvas.offsetHeight) / 14000));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.offsetWidth,
    y: Math.random() * canvas.offsetHeight,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.4
  }));
}

function drawParticles() {
  if (!running) return;
  const w = canvas.offsetWidth;
  const h = canvas.offsetHeight;
  const rgb = getComputedStyle(root).getPropertyValue("--particle").trim();
  ctx.clearRect(0, 0, w, h);

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > w) p.vx *= -1;
    if (p.y < 0 || p.y > h) p.vy *= -1;
    const dx = p.x - mouse.x;
    const dy = p.y - mouse.y;
    const d = Math.hypot(dx, dy);
    if (d < 120 && d > 0) {
      p.x += (dx / d) * 1.2;
      p.y += (dy / d) * 1.2;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${rgb},.8)`;
    ctx.fill();
  });

  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const d = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
      if (d < 130) {
        ctx.strokeStyle = `rgba(${rgb},${0.22 * (1 - d / 130)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(drawParticles);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
document.getElementById("home").addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});
document.getElementById("home").addEventListener("mouseleave", () => { mouse.x = mouse.y = -9999; });

if (reduceMotion) {
  running = false;
} else {
  // Pause the animation while the hero is off-screen.
  new IntersectionObserver(([entry]) => {
    const wasRunning = running;
    running = entry.isIntersecting;
    if (running && !wasRunning) requestAnimationFrame(drawParticles);
  }).observe(document.getElementById("home"));
  requestAnimationFrame(drawParticles);
}

/* ---------- Live GitHub data ---------- */
const GH_USER = "nainkuruvillajacob";
const LANG_COLORS = { Python: "#3572A5", JavaScript: "#f1e05a", HTML: "#e34c26", CSS: "#563d7c", "C#": "#178600", C: "#555555", TypeScript: "#3178c6" };

function timeAgo(iso) {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso)) / 1000));
  const units = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [name, size] of units) {
    if (seconds >= size) {
      const n = Math.floor(seconds / size);
      return `${n} ${name}${n > 1 ? "s" : ""} ago`;
    }
  }
  return "just now";
}

async function fetchGitHub(path) {
  const key = `gh:${path}`;
  const cached = sessionStorage.getItem(key);
  if (cached) return JSON.parse(cached);
  const res = await fetch(`https://api.github.com${path}`);
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const data = await res.json();
  sessionStorage.setItem(key, JSON.stringify(data));
  return data;
}

function repoCard(repo) {
  const a = document.createElement("a");
  a.className = "gh-repo";
  a.href = repo.html_url;
  a.target = "_blank";
  a.rel = "noopener";

  const title = document.createElement("h3");
  title.textContent = repo.name;
  const meta = document.createElement("div");
  meta.className = "gh-meta";

  if (repo.language) {
    const lang = document.createElement("span");
    const dot = document.createElement("i");
    dot.className = "lang-dot";
    dot.style.background = LANG_COLORS[repo.language] || "";
    lang.append(dot, repo.language);
    meta.append(lang);
  }
  const updated = document.createElement("span");
  updated.textContent = `Updated ${timeAgo(repo.pushed_at)}`;
  meta.append(updated);

  a.append(title);
  if (repo.description) {
    const desc = document.createElement("p");
    desc.textContent = repo.description;
    a.append(desc);
  }
  a.append(meta);
  return a;
}

async function loadGitHub() {
  const list = document.getElementById("gh-list");
  const status = document.getElementById("gh-status");
  try {
    const [user, repos] = await Promise.all([
      fetchGitHub(`/users/${GH_USER}`),
      fetchGitHub(`/users/${GH_USER}/repos?sort=pushed&per_page=12`)
    ]);
    const shown = repos.filter(r => !r.fork && r.name !== `${GH_USER}.github.io`).slice(0, 6);

    document.getElementById("gh-repos").textContent = user.public_repos;
    document.getElementById("gh-followers").textContent = user.followers;
    document.getElementById("gh-updated").textContent = repos.length ? timeAgo(repos[0].pushed_at) : "–";

    if (shown.length) {
      list.replaceChildren(...shown.map(repoCard));
    } else {
      status.textContent = "No public repositories to show yet.";
    }
  } catch {
    status.textContent = "Couldn't load live GitHub data right now. See my profile on GitHub instead.";
    const link = document.createElement("a");
    link.href = `https://github.com/${GH_USER}`;
    link.textContent = " github.com/" + GH_USER;
    link.className = "project-links";
    status.append(link);
  }
}
loadGitHub();
