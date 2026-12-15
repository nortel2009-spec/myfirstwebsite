/* ============================================================
 * 科室项目进展门户 · 交互逻辑
 * 模块：主题切换 / hash 路由 / 视图渲染 / 搜索筛选 / 轮播 / 动效 / 表单
 * 依赖：data.js（全局 SITE_DATA）
 * ============================================================ */
"use strict";

/* ---------- 工具函数 ---------- */

/** HTML 转义，防止数据内容破坏页面结构 */
function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[ch]
  );
}

/** 按状态统计项目数量 */
function countByStatus() {
  const counter = { 筹备: 0, 在研: 0, 已完成: 0, 延期: 0 };
  SITE_DATA.projects.forEach((p) => {
    if (counter[p.status] !== undefined) counter[p.status] += 1;
  });
  return counter;
}

/** 数字滚动动画 */
function animateCount(el) {
  const target = Number(el.dataset.count) || 0;
  const duration = 1200;
  const start = performance.now();

  function tick(now) {
    const ratio = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - ratio, 3);
    el.textContent = Math.round(target * eased);
    if (ratio < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/** 给当前视图内的 .reveal / 进度条 / 数字绑定入场效果 */
function initMotion(scope = document) {
  // 滚动入场
  const revealEls = scope.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("revealed"));
  }

  // 数字滚动
  scope.querySelectorAll("[data-count]").forEach(animateCount);

  // 进度条宽度（下一帧再赋宽度，保证过渡生效）
  requestAnimationFrame(() => {
    scope.querySelectorAll(".progress-bar[data-width]").forEach((bar) => {
      bar.style.width = bar.dataset.width + "%";
    });
  });
}

/* ---------- 主题切换 ---------- */

function initTheme() {
  const saved = localStorage.getItem("portal-theme");
  if (saved === "dark") document.body.dataset.theme = "dark";

  document.getElementById("themeToggle").addEventListener("click", () => {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    if (next === "dark") {
      document.body.dataset.theme = "dark";
      localStorage.setItem("portal-theme", "dark");
    } else {
      delete document.body.dataset.theme;
      localStorage.setItem("portal-theme", "light");
    }
  });
}

/* ---------- 图标（内联 SVG） ---------- */
const ICONS = {
  grid: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  chevronLeft:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  chevronRight:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
};

/* ---------- 视图：首页 ---------- */
function renderHome() {
  const d = SITE_DATA;
  const stats = countByStatus();

  const statCards = [
    { label: "在研项目", value: stats.在研, tone: "active" },
    { label: "已完成", value: stats.已完成, tone: "done" },
    { label: "延期项目", value: stats.延期, tone: "delay" },
    { label: "筹备中", value: stats.筹备, tone: "prep" },
  ]
    .map(
      (s) => `
      <div class="stat-card reveal" data-tone="${s.tone}">
        <div class="stat-value num"><span data-count="${s.value}">0</span><span class="unit">个</span></div>
        <div class="stat-label">${esc(s.label)}</div>
      </div>`
    )
    .join("");

  const slides = d.banners
    .map(
      (b) => `
      <div class="carousel-slide" data-theme="${esc(b.theme)}">
        <span class="slide-tag">${esc(b.tag)}</span>
        <h3>${esc(b.title)}</h3>
        <p>${esc(b.desc)}</p>
        <a class="slide-link" href="#/project?id=${esc(b.projectId)}">查看项目详情 →</a>
      </div>`
    )
    .join("");

  const latestNews = d.news
    .slice(0, 3)
    .map(
      (n) => `
      <li class="reveal">
        <a class="news-item" href="#/project?id=${esc(n.projectId)}">
          <time class="num">${esc(n.date)}</time>
          <div>
            <h3>${esc(n.title)}</h3>
            <p>${esc(n.summary)}</p>
          </div>
          <span class="news-arrow">→</span>
        </a>
      </li>`
    )
    .join("");

  const quickLinks = [
    { icon: "grid", title: "项目大厅", desc: "全部项目搜索与筛选", href: "#/projects" },
    { icon: "bell", title: "资讯动态", desc: "通知与进展更新", href: "#/news" },
    { icon: "info", title: "关于科室", desc: "科室简介与职能", href: "#/about" },
    { icon: "mail", title: "留言反馈", desc: "问题建议在线提交", href: "#/message" },
  ]
    .map(
      (q) => `
      <a class="quick-card reveal" href="${q.href}">
        <span class="quick-icon">${ICONS[q.icon]}</span>
        <h3>${esc(q.title)}</h3>
        <p>${esc(q.desc)}</p>
      </a>`
    )
    .join("");

  return `
    <section class="hero">
      <div class="container">
        <span class="hero-eyebrow">${esc(d.site.org)} · ${esc(d.site.portalName)}</span>
        <h1 class="hero-title">${esc(d.site.department)}<br /><em>${esc(d.site.slogan)}</em></h1>
        <p class="hero-desc">${esc(d.site.intro)}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/projects">进入项目大厅</a>
          <a class="btn btn-ghost" href="#/message">留言反馈</a>
        </div>
        <div class="hero-stats">${statCards}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>重点聚焦</h2>
        </div>
        <div class="carousel reveal" id="carousel">
          <div class="carousel-track">${slides}</div>
          <button class="carousel-arrow prev" type="button" aria-label="上一张">${ICONS.chevronLeft}</button>
          <button class="carousel-arrow next" type="button" aria-label="下一张">${ICONS.chevronRight}</button>
          <div class="carousel-dots" role="tablist" aria-label="轮播分页"></div>
        </div>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="section-head">
          <h2>最新进展</h2>
          <a class="more-link" href="#/news">查看全部 →</a>
        </div>
        <ul class="news-list">${latestNews}</ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head"><h2>快捷入口</h2></div>
        <div class="quick-grid">${quickLinks}</div>
      </div>
    </section>`;
}

/** 首页渲染后初始化轮播 */
function initCarousel() {
  const carousel = document.getElementById("carousel");
  if (!carousel) return;

  const track = carousel.querySelector(".carousel-track");
  const slides = carousel.querySelectorAll(".carousel-slide");
  const dotsBox = carousel.querySelector(".carousel-dots");
  const prevBtn = carousel.querySelector(".carousel-arrow.prev");
  const nextBtn = carousel.querySelector(".carousel-arrow.next");
  let index = 0;
  let timer = null;

  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `切换到第 ${i + 1} 张`);
    dot.addEventListener("click", () => go(i));
    dotsBox.appendChild(dot);
  });

  function go(i) {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dotsBox.querySelectorAll("button").forEach((dot, di) => {
      dot.classList.toggle("active", di === index);
    });
  }

  function play() {
    stop();
    timer = setInterval(() => go(index + 1), 5000);
  }

  function stop() {
    if (timer) clearInterval(timer);
  }

  prevBtn.addEventListener("click", () => go(index - 1));
  nextBtn.addEventListener("click", () => go(index + 1));
  carousel.addEventListener("mouseenter", stop);
  carousel.addEventListener("mouseleave", play);

  // 触屏滑动
  let touchX = 0;
  carousel.addEventListener("touchstart", (e) => {
    touchX = e.touches[0].clientX;
    stop();
  }, { passive: true });
  carousel.addEventListener("touchend", (e) => {
    const delta = e.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) > 40) go(index + (delta < 0 ? 1 : -1));
    play();
  }, { passive: true });

  go(0);
  play();
}

/* ---------- 视图：项目大厅 ---------- */
function projectCardHtml(p) {
  return `
    <article class="project-card reveal">
      <div class="card-top">
        <span class="badge badge-status" data-status="${esc(p.status)}">${esc(p.status)}</span>
        <span class="badge badge-cat">${esc(p.category)}</span>
      </div>
      <h3 class="card-title"><a href="#/project?id=${esc(p.id)}">${esc(p.name)}</a></h3>
      <p class="card-summary">${esc(p.summary)}</p>
      <div>
        <div class="progress"><div class="progress-bar" data-width="${p.progress}"></div></div>
        <div class="progress-meta">
          <span>${esc(p.start)} ~ ${esc(p.end)}</span>
          <span class="pct num">${p.progress}%</span>
        </div>
      </div>
      <dl class="card-meta">
        <dt>负责人</dt><dd>${esc(p.owner)}</dd>
        <dt>优先级</dt><dd>${esc(p.priority)}</dd>
      </dl>
    </article>`;
}

function renderProjects() {
  const statusOptions = ["筹备", "在研", "已完成", "延期"]
    .map((s) => `<option value="${s}">${s}</option>`)
    .join("");
  const catOptions = SITE_DATA.categories
    .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
    .join("");

  return `
    <section class="section">
      <div class="container">
        <div class="page-head">
          <h1>项目大厅</h1>
          <p>共 <strong class="num" id="projectTotal">${SITE_DATA.projects.length}</strong> 个项目，支持关键词搜索与状态、分类筛选</p>
        </div>
        <div class="filter-bar">
          <input type="search" id="searchInput" placeholder="搜索项目名称、负责人或关键词…" aria-label="搜索项目" />
          <select id="statusFilter" aria-label="按状态筛选">
            <option value="">全部状态</option>
            ${statusOptions}
          </select>
          <select id="catFilter" aria-label="按分类筛选">
            <option value="">全部分类</option>
            ${catOptions}
          </select>
        </div>
        <div class="project-grid" id="projectGrid">
          ${SITE_DATA.projects.map(projectCardHtml).join("")}
        </div>
        <div class="empty-state" id="emptyState" hidden>没有符合条件的项目，换个关键词或筛选条件试试。</div>
      </div>
    </section>`;
}

function initFilters() {
  const grid = document.getElementById("projectGrid");
  const empty = document.getElementById("emptyState");
  const totalEl = document.getElementById("projectTotal");
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const catFilter = document.getElementById("catFilter");
  if (!grid) return;

  function applyFilter() {
    const keyword = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;
    const category = catFilter.value;

    const matched = SITE_DATA.projects.filter((p) => {
      const hitKeyword =
        !keyword ||
        [p.name, p.owner, p.summary, p.category].join(" ").toLowerCase().includes(keyword);
      const hitStatus = !status || p.status === status;
      const hitCat = !category || p.category === category;
      return hitKeyword && hitStatus && hitCat;
    });

    grid.innerHTML = matched.map(projectCardHtml).join("");
    empty.hidden = matched.length > 0;
    totalEl.textContent = matched.length;
    initMotion(grid);
  }

  searchInput.addEventListener("input", applyFilter);
  statusFilter.addEventListener("change", applyFilter);
  catFilter.addEventListener("change", applyFilter);
}

/* ---------- 视图：项目详情 ---------- */
function renderDetail(projectId) {
  const p = SITE_DATA.projects.find((item) => item.id === projectId);
  if (!p) {
    return `
      <section class="section">
        <div class="container">
          <a class="back-link" href="#/projects">← 返回项目大厅</a>
          <div class="empty-state">项目不存在或已下线。</div>
        </div>
      </section>`;
  }

  const R = 52;
  const circumference = 2 * Math.PI * R;
  const offset = circumference * (1 - p.progress / 100);

  const timeline = p.timeline
    .map(
      (t) => `
      <li class="timeline-item reveal">
        <span class="timeline-dot"></span>
        <div class="timeline-card">
          <time class="num">${esc(t.date)}</time>
          <h3>${esc(t.title)}</h3>
          <p>${esc(t.content)}</p>
        </div>
      </li>`
    )
    .join("");

  return `
    <section class="section">
      <div class="container">
        <a class="back-link" href="#/projects">← 返回项目大厅</a>

        <div class="detail-head reveal">
          <div>
            <div class="card-top">
              <span class="badge badge-status" data-status="${esc(p.status)}">${esc(p.status)}</span>
              <span class="badge badge-cat">${esc(p.category)}</span>
            </div>
            <h1>${esc(p.name)}</h1>
            <p>${esc(p.summary)}</p>
          </div>
          <div class="ring-progress">
            <svg class="ring-svg" width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
              <defs>
                <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="var(--primary)" />
                  <stop offset="100%" stop-color="var(--accent)" />
                </linearGradient>
              </defs>
              <circle class="ring-track" cx="66" cy="66" r="${R}"></circle>
              <circle class="ring-fill" cx="66" cy="66" r="${R}"
                stroke-dasharray="${circumference.toFixed(1)}"
                stroke-dashoffset="${circumference.toFixed(1)}"
                data-offset="${offset.toFixed(1)}"></circle>
            </svg>
            <div class="ring-num num">${p.progress}%</div>
            <div class="ring-label">当前完成度</div>
          </div>
        </div>

        <dl class="detail-meta">
          <div class="meta-item reveal"><dt>负责人</dt><dd>${esc(p.owner)}</dd></div>
          <div class="meta-item reveal"><dt>项目周期</dt><dd class="num">${esc(p.start)} ~ ${esc(p.end)}</dd></div>
          <div class="meta-item reveal"><dt>项目分类</dt><dd>${esc(p.category)}</dd></div>
          <div class="meta-item reveal"><dt>优先级</dt><dd>${esc(p.priority)}</dd></div>
        </dl>

        <h2 class="timeline-title">里程碑时间线</h2>
        <ol class="timeline">${timeline}</ol>
      </div>
    </section>`;
}

function initRing() {
  const ring = document.querySelector(".ring-fill");
  if (!ring) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ring.style.strokeDashoffset = ring.dataset.offset;
    });
  });
}

/* ---------- 视图：资讯动态 ---------- */
function renderNews() {
  const items = SITE_DATA.news
    .map(
      (n) => `
      <li class="reveal">
        <a class="news-item" href="#/project?id=${esc(n.projectId)}">
          <time class="num">${esc(n.date)}</time>
          <div>
            <h3>${esc(n.title)}</h3>
            <p>${esc(n.summary)}</p>
          </div>
          <span class="news-arrow">→</span>
        </a>
      </li>`
    )
    .join("");

  return `
    <section class="section">
      <div class="container">
        <div class="page-head">
          <h1>资讯动态</h1>
          <p>科室项目相关通知与进展更新，点击可跳转对应项目详情</p>
        </div>
        <ul class="news-list">${items}</ul>
      </div>
    </section>`;
}

/* ---------- 视图：关于科室 ---------- */
function renderAbout() {
  const a = SITE_DATA.about;
  const s = SITE_DATA.site;

  return `
    <section class="section">
      <div class="container">
        <div class="page-head">
          <h1>关于科室</h1>
          <p>${esc(s.org)} · ${esc(s.department)}</p>
        </div>
        <div class="about-grid">
          <div class="about-card reveal">
            <h2>科室简介</h2>
            ${a.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
          </div>
          <div class="about-card reveal">
            <h2>主要职能</h2>
            <ul class="function-list">
              ${a.functions.map((f) => `<li>${esc(f)}</li>`).join("")}
            </ul>
          </div>
        </div>
        <div class="contact-card reveal">
          <div><div class="c-label">办公地址</div><div class="c-value">${esc(s.contact.address)}</div></div>
          <div><div class="c-label">联系电话</div><div class="c-value num">${esc(s.contact.phone)}</div></div>
          <div><div class="c-label">电子邮箱</div><div class="c-value">${esc(s.contact.email)}</div></div>
        </div>
      </div>
    </section>`;
}

/* ---------- 视图：留言反馈 ---------- */
function renderMessage() {
  return `
    <section class="section">
      <div class="container message-wrap">
        <div class="page-head">
          <h1>留言反馈</h1>
          <p>项目咨询、进度异议或合作建议，都可以在这里提交</p>
        </div>
        <p class="form-tip">演示说明：当前为纯前端表单，提交后仅展示成功提示；正式提交通道将在上线时接入（飞书问卷或 Formspree）。</p>
        <form class="message-form reveal" id="messageForm" novalidate>
          <div class="form-row">
            <label>姓名 <span style="color:#dc2626">*</span>
              <input type="text" name="name" maxlength="20" placeholder="请输入您的姓名" autocomplete="name" required />
            </label>
            <label>联系电话
              <input type="tel" name="phone" maxlength="15" placeholder="选填，方便我们回访" autocomplete="tel" />
            </label>
          </div>
          <label>反馈类型
            <select name="type">
              <option>项目咨询</option>
              <option>进度异议</option>
              <option>合作建议</option>
              <option>其他</option>
            </select>
          </label>
          <label>留言内容 <span style="color:#dc2626">*</span>
            <textarea name="content" maxlength="500" placeholder="请描述您的问题或建议（500 字以内）" required></textarea>
          </label>
          <div class="form-foot">
            <span class="char-count num"><span id="charCount">0</span>/500</span>
            <button class="btn btn-primary" type="submit">提交留言</button>
          </div>
          <p class="form-error" id="formError" role="alert"></p>
          <div class="form-success" id="formSuccess" role="status" hidden>✓ 提交成功！演示环境下数据未实际上传，正式上线后将直达科室管理员。</div>
        </form>
      </div>
    </section>`;
}

function initMessageForm() {
  const form = document.getElementById("messageForm");
  if (!form) return;

  const errorEl = document.getElementById("formError");
  const successEl = document.getElementById("formSuccess");
  const charCount = document.getElementById("charCount");
  const contentInput = form.elements.content;

  contentInput.addEventListener("input", () => {
    charCount.textContent = contentInput.value.length;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errorEl.textContent = "";
    successEl.hidden = true;

    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const content = contentInput.value.trim();

    if (!name) {
      errorEl.textContent = "请填写姓名。";
      form.elements.name.focus();
      return;
    }
    if (!content) {
      errorEl.textContent = "请填写留言内容。";
      contentInput.focus();
      return;
    }
    if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) {
      errorEl.textContent = "联系电话格式不正确，请检查后重试。";
      form.elements.phone.focus();
      return;
    }

    successEl.hidden = false;
    form.reset();
    charCount.textContent = "0";
    successEl.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

/* ---------- 路由 ---------- */
const ROUTES = {
  home: { render: renderHome, nav: "home" },
  projects: { render: renderProjects, nav: "projects" },
  project: { render: (params) => renderDetail(params.get("id")), nav: "projects" },
  news: { render: renderNews, nav: "news" },
  about: { render: renderAbout, nav: "about" },
  message: { render: renderMessage, nav: "message" },
};

function parseHash() {
  const raw = location.hash.replace(/^#/, "") || "/home";
  const [path, query] = raw.split("?");
  const cleanPath = path.replace(/^\//, "") || "home";
  return { path: cleanPath, params: new URLSearchParams(query || "") };
}

function setActiveNav(navKey) {
  document.querySelectorAll(".main-nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.route === navKey);
  });
}

function router() {
  const { path, params } = parseHash();
  const route = ROUTES[path] || ROUTES.home;
  const app = document.getElementById("app");

  app.innerHTML = route.render(params);
  setActiveNav(route.nav);
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });

  // 视图级初始化
  initMotion(app);
  initCarousel();
  initFilters();
  initRing();
  initMessageForm();

  // 移动端路由切换后收起菜单
  document.getElementById("mainNav").classList.remove("open");
  document.getElementById("navToggle").setAttribute("aria-expanded", "false");
}

/* ---------- 启动 ---------- */
function fillSiteInfo() {
  const s = SITE_DATA.site;
  document.title = `${s.department} · ${s.portalName}`;
  document.getElementById("brandDept").textContent = s.department;
  document.getElementById("brandOrg").textContent = s.portalName;
  document.getElementById("footerDept").textContent = `${s.org} · ${s.department}`;
  document.getElementById("footerOrg").textContent = "示例页面 · 数据为虚构演示内容，上线前请置换为真实材料";
  document.getElementById("footerAddr").textContent = "📍 " + s.contact.address;
  document.getElementById("footerContact").textContent =
    "☎ " + s.contact.phone + "　·　✉ " + s.contact.email;
}

function initHeader() {
  const header = document.getElementById("siteHeader");
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");

  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 8);
  }, { passive: true });

  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  fillSiteInfo();
  initTheme();
  initHeader();
  router();
  window.addEventListener("hashchange", router);
});
