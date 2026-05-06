/* ============================================================
   JOB-DETAIL.JS — Single Job Detail Page Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

(async function () {

  /* ── Load data ─────────────────────────────────────────── */
  let allJobs   = [];
  let allSkills = [];
  let allUsers  = [];

  try {
    const [jr, sr, ur] = await Promise.all([
      fetch('../DemoData/portal_data_jobs.json'),
      fetch('../DemoData/portal_data_skills_quizzes.json'),
      fetch('../DemoData/portal_data_users.json'),
    ]);
    allJobs   = (await jr.json()).jobs;
    allSkills = (await sr.json()).skills;
    allUsers  = (await ur.json()).users;
  } catch (e) { console.error(e); }

  /* ── Get job ID from URL ───────────────────────────────── */
  const params = new URLSearchParams(window.location.search);
  const jobId  = params.get('id');
  const job    = allJobs.find(j => j.id === jobId);

  /* ── Session ───────────────────────────────────────────── */
  const user       = Store.getUser();
  const isLoggedIn = !!user;

  /* ── Build navbar ──────────────────────────────────────── */
  const navRight    = document.getElementById('nav-right');
  const navDashLink = document.getElementById('nav-dashboard-link');

  if (isLoggedIn) {
    navDashLink.style.display = '';
    navDashLink.href = user.role === 'client'
      ? './client-dashboard.html'
      : user.role === 'admin' ? './admin.html' : './freelancer-dashboard.html';

    const initials = user.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
    navRight.innerHTML = `
      <div class="nav-user-info">
        <div class="nav-user-name">${user.name}</div>
        <div class="nav-user-role">${user.role}</div>
      </div>
      <div class="nav-avatar">${user.profile_image ? `<img src="${user.profile_image}" alt="">` : initials}</div>
      <button class="filter-btn" id="nav-logout">Log Out</button>
    `;
    document.getElementById('nav-logout').addEventListener('click', () => {
      Store.clearUser(); window.location.href = '../index.html';
    });
  } else {
    navRight.innerHTML = `<a href="../index.html" class="btn-login-full" style="width:auto;height:36px;padding:0 18px;">Sign In</a>`;
  }

  /* ── Render page ───────────────────────────────────────── */
  const content = document.getElementById('page-content');

  if (!job) {
    content.innerHTML = `
      <a href="./jobs.html" class="back-link">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        Back to Jobs
      </a>
      <div class="not-found">
        <div class="not-found-title">Job Not Found</div>
        <p class="not-found-desc">This job may have been removed or the link is invalid.</p>
        <a href="./jobs.html" class="btn-login-full" style="width:160px;margin:0 auto;">Browse Jobs</a>
      </div>`;
    return;
  }

  const skill  = allSkills.find(s => s.id === job.required_skill_id);
  const client = allUsers.find(u => u.id === job.client_id);
  const skillName = skill ? skill.name : job.required_skill_id;
  const postedDate = new Date(job.posted_on).toLocaleDateString('en-US', {
    year:'numeric', month:'long', day:'numeric'
  });

  const clientInitials = (client?.name||'C').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();

  content.innerHTML = `
    <a href="./jobs.html" class="back-link">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
      Back to Jobs
    </a>

    <div class="detail-layout">

      <!-- Left: job info -->
      <div class="detail-main">
        <div class="detail-meta">
          <span class="detail-skill-badge">${skillName}</span>
          <span class="detail-date">Posted ${postedDate}</span>
        </div>
        <h1 class="detail-title">${job.title}</h1>

        <p class="detail-section-label">Project Description</p>
        <p class="detail-desc">${job.description}</p>

        <div class="detail-divider"></div>

        <p class="detail-section-label">Required Skill</p>
        <p class="detail-desc" style="margin-bottom:0;">${skillName}${skill ? ` — ${skill.description}` : ''}</p>
      </div>

      <!-- Right: sidebar -->
      <div class="detail-sidebar">
        <div class="sidebar-card">
          <div class="sidebar-budget">${job.budget}</div>
          <div class="sidebar-budget-label">Project Budget</div>

          <div class="sidebar-divider"></div>

          <div class="sidebar-meta-row">
            <span class="sidebar-meta-key">Status</span>
            <span class="sidebar-meta-val">${capitalise(job.status)}</span>
          </div>
          <div class="sidebar-meta-row">
            <span class="sidebar-meta-key">Posted</span>
            <span class="sidebar-meta-val">${postedDate}</span>
          </div>
          <div class="sidebar-meta-row">
            <span class="sidebar-meta-key">Applicants</span>
            <span class="sidebar-meta-val">${(job.applicants||[]).length}</span>
          </div>

          <div class="sidebar-divider"></div>

          <div class="cta-section" id="cta-section">
            ${buildCTA(job)}
          </div>
        </div>

        <div class="client-panel">
          <div class="client-panel-label">Posted by</div>
          <div class="client-info">
            <div class="client-avatar">${clientInitials}</div>
            <div>
              <div class="client-name">${client ? (client.company || client.name) : 'Client'}</div>
              <div class="client-rating">★ ${client?.rating ?? '—'} rating</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  `;

  /* ── Wire up CTA buttons ───────────────────────────────── */
  const applyBtn    = document.getElementById('apply-btn');
  const testBtn     = document.getElementById('take-test-btn');

  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      Store.addApplication(job.id);
      document.getElementById('cta-section').innerHTML =
        `<div class="btn-applied-full">✓ Application Sent</div>`;
      showToast('Application submitted successfully!');
    });
  }
  if (testBtn) {
    testBtn.addEventListener('click', () => {
      window.location.href = `./quiz.html?skill=${job.required_skill_id}&returnJob=${job.id}`;
    });
  }

  /* ── Helpers ───────────────────────────────────────────── */
  function buildCTA(job) {
    if (!isLoggedIn) {
      return `<a href="../index.html" class="btn-login-full">Login to Apply</a>`;
    }
    if (user.role !== 'freelancer') {
      return `<div style="font-size:11px;color:var(--text-muted);text-align:center;letter-spacing:0.1em;">Viewing as ${capitalise(user.role)}</div>`;
    }
    if (Store.hasApplied(job.id)) {
      return `<div class="btn-applied-full">✓ Already Applied</div>`;
    }
    if (Store.hasPassedSkill(job.required_skill_id)) {
      return `<button class="btn-apply-full" id="apply-btn">Apply Now</button>`;
    }
    return `
      <button class="btn-take-test-full" id="take-test-btn">Take Test to Apply</button>
      <div style="font-size:10px;color:var(--text-muted);text-align:center;letter-spacing:0.1em;">
        Score 80%+ to unlock applications
      </div>`;
  }

  function capitalise(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
  }

})();
