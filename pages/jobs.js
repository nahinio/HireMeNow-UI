/* ============================================================
   JOBS.JS — Public Job Board Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

(async function () {

  /* ── Load data ─────────────────────────────────────────── */
  let allJobs   = [];
  let allSkills = [];
  let allUsers  = [];

  try {
    const [jobsRes, skillsRes, usersRes] = await Promise.all([
      fetch('../DemoData/portal_data_jobs.json'),
      fetch('../DemoData/portal_data_skills_quizzes.json'),
      fetch('../DemoData/portal_data_users.json'),
    ]);
    allJobs   = (await jobsRes.json()).jobs;
    allSkills = (await skillsRes.json()).skills;
    allUsers  = (await usersRes.json()).users;
  } catch (e) {
    console.error('Data load error', e);
  }

  /* ── Session state ─────────────────────────────────────── */
  const user       = Store.getUser();
  const isLoggedIn = !!user;
  const removedJobs = Store.getRemovedJobs();

  // Filter out removed jobs
  allJobs = allJobs.filter(j => !removedJobs.includes(j.id));

  /* ── Build navbar ──────────────────────────────────────── */
  const navRight = document.getElementById('nav-right');
  const navDashLink = document.getElementById('nav-dashboard-link');

  if (isLoggedIn) {
    navDashLink.style.display = '';
    navDashLink.href = user.role === 'client'
      ? './client-dashboard.html'
      : user.role === 'admin'
        ? './admin.html'
        : './freelancer-dashboard.html';

    const initials = user.name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase();
    navRight.innerHTML = `
      <div class="nav-user-info">
        <div class="nav-user-name">${user.name}</div>
        <div class="nav-user-role">${user.role}</div>
      </div>
      <div class="nav-avatar" title="${user.name}">
        ${user.profile_image
          ? `<img src="${user.profile_image}" alt="${user.name}">`
          : initials}
      </div>
      <button class="filter-btn" id="nav-logout" style="margin:0;">Log Out</button>
    `;
    document.getElementById('nav-logout').addEventListener('click', () => {
      Store.clearUser();
      window.location.href = '../index.html';
    });
  } else {
    navRight.innerHTML = `
      <a href="../index.html" class="btn-login-to-apply" style="height:36px;">Sign In</a>
    `;
  }

  /* ── Build skill filter buttons ────────────────────────── */
  const filterBar = document.querySelector('.filter-bar');
  allSkills.forEach(skill => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.dataset.skill = skill.id;
    btn.textContent = skill.name;
    filterBar.insertBefore(btn, document.getElementById('filter-count'));
  });

  /* ── Filter state ──────────────────────────────────────── */
  let activeSkill = 'all';

  document.querySelectorAll('.filter-btn[data-skill]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn[data-skill]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeSkill = btn.dataset.skill;
      renderJobs();
    });
  });

  /* ── Render jobs ───────────────────────────────────────── */
  function renderJobs() {
    const grid  = document.getElementById('jobs-grid');
    const count = document.getElementById('filter-count');

    let filtered = activeSkill === 'all'
      ? allJobs
      : allJobs.filter(j => j.required_skill_id === activeSkill);

    count.textContent = `${filtered.length} result${filtered.length !== 1 ? 's' : ''}`;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div>
          <div class="empty-state-title">No jobs found</div>
          <p class="empty-state-desc">Try a different skill filter.</p>
        </div>`;
      return;
    }

    grid.innerHTML = filtered.map(job => buildJobCard(job)).join('');

    // Attach event listeners
    grid.querySelectorAll('.job-card').forEach(card => {
      const jobId = card.dataset.jobId;

      // Click card body → go to detail
      card.addEventListener('click', (e) => {
        if (e.target.closest('button, a')) return;
        window.location.href = `./job-detail.html?id=${jobId}`;
      });
    });

    grid.querySelectorAll('.btn-apply[data-apply-job]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const jid = btn.dataset.applyJob;
        Store.addApplication(jid);
        btn.outerHTML = `<span class="btn-applied">✓ Applied</span>`;
        showToast('Application sent successfully!');
      });
    });

    grid.querySelectorAll('.btn-take-test[data-skill-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.location.href = `./quiz.html?skill=${btn.dataset.skillId}`;
      });
    });
  }

  /* ── Build a single job card ───────────────────────────── */
  function buildJobCard(job) {
    const skill   = allSkills.find(s => s.id === job.required_skill_id);
    const client  = allUsers.find(u => u.id === job.client_id);
    const skillName = skill ? skill.name : job.required_skill_id;

    const postedDate = new Date(job.posted_on).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });

    const cta = buildCTA(job);

    return `
      <div class="job-card" data-job-id="${job.id}">
        <div class="job-card-left">
          <div class="job-card-meta">
            <span class="job-skill-badge">${skillName}</span>
            <span class="job-date">${postedDate}</span>
          </div>
          <h2 class="job-card-title">${job.title}</h2>
          <p class="job-card-desc">${job.description}</p>
          <div class="job-card-footer">
            <span class="job-meta-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 7H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/>
                <path d="M16 3H8L6 7h12l-2-4z"/>
              </svg>
              ${client ? client.company || client.name : 'Client'}
            </span>
            <span class="job-meta-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
              </svg>
              ${(job.applicants || []).length} applied
            </span>
          </div>
        </div>
        <div class="job-card-right">
          <div class="job-budget">${job.budget}</div>
          ${cta}
        </div>
      </div>
    `;
  }

  /* ── CTA button logic ──────────────────────────────────── */
  function buildCTA(job) {
    if (!isLoggedIn) {
      return `<a href="../index.html" class="btn-login-to-apply">Login to Apply</a>`;
    }

    if (user.role !== 'freelancer') {
      // Clients / admins just view
      return `<button class="btn-apply" onclick="event.stopPropagation();window.location.href='./job-detail.html?id=${job.id}'">View Details</button>`;
    }

    // Already applied?
    if (Store.hasApplied(job.id)) {
      return `<span class="btn-applied">✓ Applied</span>`;
    }

    // Has passed skill?
    if (Store.hasPassedSkill(job.required_skill_id)) {
      return `<button class="btn-apply" data-apply-job="${job.id}">Apply Now</button>`;
    }

    // Has not passed
    return `<button class="btn-take-test" data-skill-id="${job.required_skill_id}">Take Test to Apply</button>`;
  }

  /* ── Toast helper ──────────────────────────────────────── */
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ── Initial render ────────────────────────────────────── */
  renderJobs();

})();
