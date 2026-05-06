/* ============================================================
   FREELANCER-DASHBOARD.JS — Freelancer Dashboard Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

(async function () {

  /* ── Auth guard ────────────────────────────────────────── */
  const user = Store.getUser();
  if (!user || user.role !== 'freelancer') {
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

  /* ── Merge JSON user with session user ─────────────────── */
  const jsonUser = allUsers.find(u => u.id === user.id) || user;

  /* ── Navbar ────────────────────────────────────────────── */
  const initials = user.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
  document.getElementById('nav-right').innerHTML = `
    <a href="./jobs.html" class="nav-link">Find Jobs</a>
    <div class="nav-avatar">
      ${user.profile_image ? `<img src="${user.profile_image}" alt="">` : initials}
    </div>
  `;

  /* ── Sidebar user info ─────────────────────────────────── */
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  const sidebarName   = document.getElementById('sidebar-name');
  sidebarAvatar.innerHTML = user.profile_image
    ? `<img src="${user.profile_image}" alt="${user.name}">`
    : initials;
  sidebarName.textContent = user.name;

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
  document.getElementById('logout-btn').addEventListener('click', () => {
    Store.clearUser();
    window.location.href = '../index.html';
  });

  /* ── PROFILE TAB ───────────────────────────────────────── */
  function renderProfile() {
    const profileData = jsonUser;
    const reviews = (profileData.reviews || []).concat(
      Store.getReviews().filter(r => r.toId === user.id)
    );

    const avgRating = reviews.length
      ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)
      : '—';

    const passedCount = allSkills.filter(s => Store.hasPassedSkill(s.id)).length;

    const linksHtml = Object.entries(profileData.links || {}).map(([key, url]) => `
      <a href="https://${url}" target="_blank" rel="noopener" class="link-pill">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
        ${capitalise(key)}
      </a>
    `).join('');

    const reviewsHtml = reviews.length
      ? reviews.map(r => `
          <div class="review-card">
            <div class="review-header">
              <div class="review-avatar">${(r.from_name||r.fromName||'?')[0].toUpperCase()}</div>
              <div>
                <div class="review-name">${r.from_name || r.fromName}</div>
                <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
              </div>
            </div>
            <div class="review-text">${r.text}</div>
          </div>`).join('')
      : '<div class="empty-state"><div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div><div class="empty-state-title">No reviews yet</div><p class="empty-state-desc">Reviews from clients will appear here.</p></div>';

    document.getElementById('tab-profile').innerHTML = `
      <div class="profile-header">
        <div class="profile-avatar-large">
          ${profileData.profile_image ? `<img src="${profileData.profile_image}" alt="${profileData.name}">` : initials}
        </div>
        <div class="profile-header-info">
          <div class="profile-header-label">Freelancer Profile</div>
          <div class="profile-header-name">${profileData.name}</div>
          <div class="profile-header-bio">${profileData.bio || 'No bio set.'}</div>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-label">Avg Rating</div>
          <div class="stat-value">${avgRating}</div>
          <div class="stat-sub">${reviews.length} review${reviews.length !== 1 ? 's' : ''}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Skills Passed</div>
          <div class="stat-value">${passedCount}</div>
          <div class="stat-sub">of ${allSkills.length} available</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Applications</div>
          <div class="stat-value">${Store.getApplications().length}</div>
          <div class="stat-sub">total submitted</div>
        </div>
      </div>

      ${linksHtml ? `
        <div class="section-divider"></div>
        <div class="section-title">Links</div>
        <div class="links-list">${linksHtml}</div>` : ''}

      <div class="section-divider"></div>
      <div class="section-title">Reviews Received</div>
      <div class="reviews-list">${reviewsHtml}</div>
    `;
  }

  /* ── SKILLS TAB ────────────────────────────────────────── */
  function renderSkills() {
    const cardsHtml = allSkills.map(skill => {
      const score  = Store.getSkillScore(skill.id);
      const passed = typeof score === 'number' && score >= 80;
      const hasScore = typeof score === 'number';
      const barPct = hasScore ? score : 0;
      const barClass = passed ? 'pass' : hasScore ? 'fail' : '';

      return `
        <div class="skill-card ${passed ? 'passed-card' : ''}">
          <div class="skill-card-name">${skill.name}</div>
          <div class="skill-card-desc">${skill.description}</div>
          ${hasScore ? `
            <div class="skill-score-bar-wrapper">
              <div class="skill-score-bar ${barClass}" style="width:${barPct}%"></div>
            </div>
          ` : ''}
          <div class="skill-card-score ${passed ? 'pass' : hasScore ? 'fail' : 'none'}">
            ${passed ? `✓ Passed — ${score}%` : hasScore ? `Score: ${score}% (need 80%)` : 'Not attempted yet'}
          </div>
          <button class="btn-take-quiz" data-skill-id="${skill.id}" onclick="window.location.href='./quiz.html?skill=${skill.id}'">
            ${passed ? 'Retake Quiz' : hasScore ? 'Retake Quiz' : 'Take Quiz'}
          </button>
        </div>
      `;
    }).join('');

    document.getElementById('tab-skills').innerHTML = `
      <div class="section-title">Skill Assessments</div>
      <p style="font-size:13px;color:var(--text-muted);margin-bottom:28px;line-height:1.7;">
        Pass each quiz with 80%+ to unlock job applications for that skill.
      </p>
      <div class="skills-grid">${cardsHtml}</div>
    `;
  }

  /* ── APPLICATIONS TAB ──────────────────────────────────── */
  function renderApplications() {
    const applications = Store.getApplications();

    if (applications.length === 0) {
      document.getElementById('tab-applications').innerHTML = `
        <div class="section-title">My Applications</div>
        <div class="empty-state">
          <div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
          <div class="empty-state-title">No applications yet</div>
          <p class="empty-state-desc">Browse the job board and apply to projects matching your skills.</p>
          <a href="./jobs.html" style="display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 24px;border-radius:9999px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;border:1px solid var(--border-2);background:var(--surface-3);color:var(--text);text-decoration:none;transition:var(--transition);">
            Browse Jobs
          </a>
        </div>`;
      return;
    }

    const cardsHtml = applications.map(app => {
      const job = allJobs.find(j => j.id === app.jobId);
      if (!job) return '';
      const isDone = app.status === 'Done';
      const alreadyReviewed = Store.getReviews().some(r => r.jobId === app.jobId && r.fromId === user.id);
      const client = allUsers.find(u => u.id === job.client_id);

      return `
        <div class="application-card">
          <div class="application-left">
            <div class="application-status-row">
              <span class="status-badge ${isDone ? 'done' : ''}">${app.status}</span>
              <span style="font-size:9px;letter-spacing:.15em;text-transform:uppercase;color:var(--text-muted);">
                ${new Date(app.appliedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
              </span>
            </div>
            <div class="application-title">${job.title}</div>
            <div class="application-budget">${job.budget} · ${client ? (client.company || client.name) : 'Client'}</div>
          </div>
          <div class="application-right">
            ${isDone && !alreadyReviewed
              ? `<button class="btn-review-client" data-job-id="${job.id}" data-client-name="${client ? client.name : 'Client'}">Review Client</button>`
              : isDone
                ? `<span style="font-size:10px;color:rgba(80,200,120,0.8);letter-spacing:.15em;text-transform:uppercase;">Reviewed ✓</span>`
                : `<a href="./job-detail.html?id=${job.id}" style="font-size:10px;letter-spacing:.15em;text-transform:uppercase;color:var(--text-muted);text-decoration:none;">View Details</a>`
            }
          </div>
        </div>
      `;
    }).filter(Boolean).join('');

    document.getElementById('tab-applications').innerHTML = `
      <div class="section-title">My Applications</div>
      <div class="applications-list">${cardsHtml}</div>
    `;

    // Wire up review buttons
    document.querySelectorAll('.btn-review-client[data-job-id]').forEach(btn => {
      btn.addEventListener('click', () => openReviewModal(btn.dataset.jobId, btn.dataset.clientName));
    });
  }

  /* ── REVIEWS TAB ───────────────────────────────────────── */
  function renderReviews() {
    const myReviews = Store.getReviews().filter(r => r.fromId === user.id);
    const jsonReviews = (jsonUser.reviews || []);
    const allMyReviews = [...myReviews];

    const html = allMyReviews.length
      ? allMyReviews.map(r => `
          <div class="review-card">
            <div class="review-header">
              <div class="review-avatar">${(r.clientName||'C')[0].toUpperCase()}</div>
              <div>
                <div class="review-name">${r.clientName || 'Client'}</div>
                <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
              </div>
            </div>
            <div class="review-text">${r.text}</div>
          </div>`).join('')
      : `<div class="empty-state">
           <div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></div>
           <div class="empty-state-title">No reviews written yet</div>
           <p class="empty-state-desc">After a job is marked done, you can review the client.</p>
         </div>`;

    document.getElementById('tab-reviews').innerHTML = `
      <div class="section-title">Reviews Written</div>
      <div class="reviews-list">${html}</div>
    `;
  }

  /* ── Review Modal ──────────────────────────────────────── */
  let reviewJobId  = null;
  let reviewRating = 0;

  function openReviewModal(jobId, clientName) {
    reviewJobId = jobId;
    reviewRating = 0;
    document.getElementById('review-modal-subtitle').textContent = `Your experience with ${clientName}`;
    document.querySelectorAll('.star-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('review-text').value = '';
    document.getElementById('review-modal').style.display = 'flex';
  }

  document.querySelectorAll('.star-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      reviewRating = parseInt(btn.dataset.star);
      document.querySelectorAll('.star-btn').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.star) <= reviewRating);
      });
    });
  });

  document.getElementById('review-cancel-btn').addEventListener('click', () => {
    document.getElementById('review-modal').style.display = 'none';
  });

  document.getElementById('review-submit-btn').addEventListener('click', () => {
    const text = document.getElementById('review-text').value.trim();
    if (!reviewRating) { showToast('Please select a star rating.'); return; }
    if (!text)         { showToast('Please write a review.'); return; }

    const job = allJobs.find(j => j.id === reviewJobId);
    const client = job ? allUsers.find(u => u.id === job.client_id) : null;

    Store.addReview({
      fromId:     user.id,
      fromName:   user.name,
      toId:       job?.client_id,
      clientName: client ? (client.company || client.name) : 'Client',
      jobId:      reviewJobId,
      rating:     reviewRating,
      text,
      date:       new Date().toISOString(),
    });

    document.getElementById('review-modal').style.display = 'none';
    showToast('Review submitted successfully!');

    // Re-render applications to update button state
    renderApplications();
    renderReviews();
  });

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
  renderProfile();
  renderSkills();
  renderApplications();
  renderReviews();

})();
