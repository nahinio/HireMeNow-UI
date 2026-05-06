/* ============================================================
   ADMIN.JS — Admin Panel Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

(async function () {

  /* ── Auth guard ────────────────────────────────────────── */
  const user = Store.getUser();
  if (!user || user.role !== 'admin') {
    window.location.href = '../index.html';
    return;
  }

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

  /* ── Tab switching ─────────────────────────────────────── */
  const navBtns = document.querySelectorAll('.sidebar-nav-btn[data-tab]');
  const panels  = document.querySelectorAll('.tab-panel');
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  /* ── Logout ────────────────────────────────────────────── */
  const logoutFn = () => { Store.clearUser(); window.location.href = '../index.html'; };
  document.getElementById('logout-btn').addEventListener('click', logoutFn);
  document.getElementById('logout-nav-btn').addEventListener('click', logoutFn);

  /* ── Helper data ───────────────────────────────────────── */
  function getAllSkills() {
    return [...allSkills, ...Store.getNewSkills()];
  }
  function getAllJobs() {
    return [...allJobs, ...Store.getNewJobs()];
  }
  function getNonAdminUsers() {
    return allUsers.filter(u => u.role !== 'admin');
  }

  /* ── OVERVIEW TAB ──────────────────────────────────────── */
  function renderOverview() {
    const totalUsers     = getNonAdminUsers().length;
    const freelancerCount = getNonAdminUsers().filter(u => u.role === 'freelancer').length;
    const clientCount    = getNonAdminUsers().filter(u => u.role === 'client').length;
    const jobCount       = getAllJobs().filter(j => !Store.isRemoved(j.id)).length;
    const skillCount     = getAllSkills().length;
    const bannedCount    = Store.getBanned().length;

    document.getElementById('tab-overview').innerHTML = `
      <div class="section-title">Platform Overview</div>
      <p class="section-desc">Live snapshot of all platform activity and health metrics.</p>

      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-label">Total Users</div>
          <div class="stat-value">${totalUsers}</div>
          <div class="stat-sub">${freelancerCount} freelancers · ${clientCount} clients</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Active Jobs</div>
          <div class="stat-value">${jobCount}</div>
          <div class="stat-sub">across all clients</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Skill Categories</div>
          <div class="stat-value">${skillCount}</div>
          <div class="stat-sub">${getAllSkills().reduce((a,s) => a + s.questions.length, 0)} total questions</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Banned Users</div>
          <div class="stat-value">${bannedCount}</div>
          <div class="stat-sub">enforcement actions</div>
        </div>
      </div>

      <div class="section-divider"></div>
      <div class="section-title" style="font-size:17px;">Quick Actions</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:16px;">
        <button class="btn-add-skill" style="width:auto;height:40px;padding:0 24px;" onclick="document.querySelector('[data-tab=skills]').click()">
          + Add New Skill
        </button>
        <button class="btn-add-skill" style="width:auto;height:40px;padding:0 24px;" onclick="document.querySelector('[data-tab=users]').click()">
          Moderate Users
        </button>
        <button class="btn-add-skill" style="width:auto;height:40px;padding:0 24px;" onclick="document.querySelector('[data-tab=jobs]').click()">
          Review Jobs
        </button>
      </div>
    `;
  }

  /* ── SKILLS TAB ────────────────────────────────────────── */
  function renderSkillsTab() {
    const currentSkills = getAllSkills();

    const existingSkillsHtml = currentSkills.map(s => `
      <div class="existing-skill-card">
        <div>
          <div class="existing-skill-name">${s.name}</div>
          <div class="existing-skill-meta">${s.description} · ${s.questions.length} questions</div>
        </div>
        <span style="font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:var(--text-muted);">
          ID: ${s.id}
        </span>
      </div>
    `).join('');

    document.getElementById('tab-skills').innerHTML = `
      <div class="section-title">Skill Management</div>
      <p class="section-desc">Add new skill categories. Existing skills and quizzes are loaded from DemoData.</p>

      <div class="skill-form">
        <div class="form-group">
          <label class="form-label" for="skill-name">Skill Name</label>
          <input class="form-input" type="text" id="skill-name" placeholder="e.g. Node.js Backend Development">
        </div>
        <div class="form-group">
          <label class="form-label" for="skill-desc">Description</label>
          <textarea class="form-textarea-sm" id="skill-desc" placeholder="Brief description of what this skill covers..."></textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Sample Questions (optional — add up to 3)</label>
          ${[1,2,3].map(i => `
            <input class="form-input" type="text" id="skill-q${i}"
                   placeholder="Question ${i}: e.g. What is the event loop in Node.js?"
                   style="margin-top:${i > 1 ? '8px' : '0'};">
          `).join('')}
        </div>
        <button class="btn-add-skill" id="add-skill-btn">Add Skill Category →</button>
        <div class="skill-added-msg" id="skill-added-msg">✓ Skill added successfully!</div>
      </div>

      <div class="section-title" style="font-size:17px;">Existing Skills (${currentSkills.length})</div>
      <div class="existing-skills">${existingSkillsHtml}</div>
    `;

    document.getElementById('add-skill-btn').addEventListener('click', () => {
      const name = document.getElementById('skill-name').value.trim();
      const desc = document.getElementById('skill-desc').value.trim();

      if (!name) { showToast('Skill name is required.'); return; }

      const questions = [1,2,3].map(i => {
        const q = document.getElementById(`skill-q${i}`).value.trim();
        return q ? { id: i, text: q, options: ['Option A','Option B','Option C','Option D'], answer: 0 } : null;
      }).filter(Boolean);

      const newSkill = {
        id:          's_new_' + Date.now(),
        name,
        description: desc || 'Custom skill category.',
        questions,
      };

      Store.addSkill(newSkill);
      document.getElementById('skill-added-msg').classList.add('visible');
      document.getElementById('skill-name').value = '';
      document.getElementById('skill-desc').value = '';
      [1,2,3].forEach(i => document.getElementById(`skill-q${i}`).value = '');

      setTimeout(() => {
        document.getElementById('skill-added-msg').classList.remove('visible');
        renderSkillsTab(); // refresh
      }, 1500);

      showToast(`Skill "${name}" added!`);
    });
  }

  /* ── USERS TAB ─────────────────────────────────────────── */
  function renderUsersTab() {
    const users = getNonAdminUsers();

    const rowsHtml = users.map(u => {
      const isBanned = Store.isBanned(u.id);
      const reviews  = u.reviews || [];
      const avgRating = reviews.length
        ? (reviews.reduce((a,r) => a + r.rating, 0) / reviews.length)
        : null;

      const hasLowRating  = avgRating !== null && avgRating < 2;
      const hasScamReport = false; // placeholder

      return `
        <tr>
          <td>
            <div class="table-name">${u.name}</div>
            <div class="table-email">${u.email}</div>
          </td>
          <td><span class="role-badge ${u.role}">${capitalise(u.role)}</span></td>
          <td>${avgRating !== null ? `${'★'.repeat(Math.round(avgRating))} ${avgRating.toFixed(1)}` : '—'}</td>
          <td>
            ${isBanned
              ? '<span class="flag-badge">Banned</span>'
              : hasLowRating
                ? '<span class="flag-badge low-rating">Low Rating</span>'
                : '<span style="color:var(--text-muted);font-size:11px;">Clear</span>'
            }
          </td>
          <td>
            <button class="btn-ban ${isBanned ? 'banned' : ''}"
                    data-user-id="${u.id}" ${isBanned ? 'disabled' : ''}>
              ${isBanned ? 'Banned' : 'Ban User'}
            </button>
          </td>
        </tr>
      `;
    }).join('');

    document.getElementById('tab-users').innerHTML = `
      <div class="section-title">User Moderation</div>
      <p class="section-desc">Review all registered users. Flag users with low ratings or ban scam accounts.</p>

      <div class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Rating</th>
              <th>Flags</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="users-tbody">${rowsHtml}</tbody>
        </table>
      </div>
    `;

    // Ban buttons
    document.querySelectorAll('.btn-ban:not(.banned)').forEach(btn => {
      btn.addEventListener('click', () => {
        Store.banUser(btn.dataset.userId);
        btn.classList.add('banned');
        btn.textContent = 'Banned';
        btn.disabled = true;
        // Update flags column
        const row = btn.closest('tr');
        const flagCell = row.cells[3];
        flagCell.innerHTML = '<span class="flag-badge">Banned</span>';
        showToast('User banned successfully.');
        renderOverview(); // refresh counts
      });
    });
  }

  /* ── JOBS TAB ──────────────────────────────────────────── */
  function renderJobsTab() {
    const jobs = getAllJobs();

    const rowsHtml = jobs.map(job => {
      const isRemoved = Store.isRemoved(job.id);
      const skill = getAllSkills().find(s => s.id === job.required_skill_id);
      const client = allUsers.find(u => u.id === job.client_id);

      return `
        <tr ${isRemoved ? 'style="opacity:0.4;"' : ''}>
          <td>
            <div class="table-name">${job.title}</div>
            <div class="table-email">${job.description.slice(0, 60)}…</div>
          </td>
          <td>${client ? (client.company || client.name) : '—'}</td>
          <td>${skill ? skill.name : job.required_skill_id}</td>
          <td>${job.budget}</td>
          <td>
            <button class="btn-remove ${isRemoved ? 'removed' : ''}"
                    data-job-id="${job.id}" ${isRemoved ? 'disabled' : ''}>
              ${isRemoved ? 'Removed' : 'Remove Job'}
            </button>
          </td>
        </tr>
      `;
    }).join('');

    document.getElementById('tab-jobs').innerHTML = `
      <div class="section-title">Job Moderation</div>
      <p class="section-desc">Review all active jobs. Remove inappropriate or scam listings.</p>

      <div class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Client</th>
              <th>Required Skill</th>
              <th>Budget</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    document.querySelectorAll('.btn-remove:not(.removed)').forEach(btn => {
      btn.addEventListener('click', () => {
        Store.removeJob(btn.dataset.jobId);
        btn.classList.add('removed');
        btn.textContent = 'Removed';
        btn.disabled = true;
        const row = btn.closest('tr');
        row.style.opacity = '0.4';
        showToast('Job removed from platform.');
        renderOverview();
      });
    });
  }

  /* ── Helpers ───────────────────────────────────────────── */
  function capitalise(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
  }
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ── Initial render ────────────────────────────────────── */
  renderOverview();
  renderSkillsTab();
  renderUsersTab();
  renderJobsTab();

})();
