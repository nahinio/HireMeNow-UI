/* ============================================================
   CLIENT-DASHBOARD.JS — Client Dashboard Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

(async function () {

  /* ── Auth guard ────────────────────────────────────────── */
  const user = Store.getUser();
  if (!user || user.role !== 'client') {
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

  /* ── Combine JSON jobs with new session jobs ─────────── */
  function getAllClientJobs() {
    const jsonJobs = allJobs.filter(j => j.client_id === user.id);
    const newJobs  = Store.getNewJobs().filter(j => j.client_id === user.id);
    return [...newJobs, ...jsonJobs];
  }

  /* ── Navbar ────────────────────────────────────────────── */
  const initials = user.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
  document.getElementById('nav-right').innerHTML = `
    <div style="font-size:12px;font-weight:600;color:var(--text);">${user.name}</div>
    <div class="nav-avatar">${initials}</div>
  `;

  /* ── Sidebar ───────────────────────────────────────────── */
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  sidebarAvatar.textContent = (user.company || user.name)[0].toUpperCase();
  document.getElementById('sidebar-name').textContent = user.company || user.name;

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

  document.getElementById('logout-btn').addEventListener('click', () => {
    Store.clearUser();
    window.location.href = '../index.html';
  });

  /* ── MY JOBS TAB ───────────────────────────────────────── */
  function renderMyJobs() {
    const myJobs = getAllClientJobs();
    const removedJobs = Store.getRemovedJobs();
    const filteredJobs = myJobs.filter(j => !removedJobs.includes(j.id));

    if (filteredJobs.length === 0) {
      document.getElementById('tab-my-jobs').innerHTML = `
        <div class="section-title">My Job Posts</div>
        <div class="empty-state">
          <div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg></div>
          <div class="empty-state-title">No jobs posted yet</div>
          <p class="empty-state-desc">Post your first job to start receiving applications.</p>
          <button onclick="document.querySelector('[data-tab=post-job]').click()"
            style="display:inline-flex;align-items:center;justify-content:center;margin-top:16px;height:40px;padding:0 24px;border-radius:9999px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;border:1px solid var(--border-2);background:var(--surface-3);color:var(--text);cursor:pointer;">
            Post a Job
          </button>
        </div>`;
      return;
    }

    const cardsHtml = filteredJobs.map(job => {
      const skill = allSkills.find(s => s.id === job.required_skill_id);
      const applicants = getJobApplicants(job);

      return `
        <div class="job-post-card">
          <div class="job-post-header">
            <div>
              <div class="job-post-title">${job.title}</div>
              <div class="job-post-meta">
                ${skill ? `<span class="job-skill-badge">${skill.name}</span>` : ''}
                <span class="job-post-meta-item">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  ${new Date(job.posted_on || Date.now()).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                </span>
              </div>
            </div>
            <div class="job-budget-text">${job.budget}</div>
          </div>
          <div class="job-post-desc">${job.description}</div>
          <div class="job-post-footer">
            <span class="applicant-count">${applicants.length} applicant${applicants.length !== 1 ? 's' : ''}</span>
            <button class="btn-view-applicants" data-job-id="${job.id}" data-job-title="${job.title}">
              View Applicants
            </button>
          </div>
        </div>
      `;
    }).join('');

    document.getElementById('tab-my-jobs').innerHTML = `
      <div class="section-title">My Job Posts</div>
      <div class="job-posts-list">${cardsHtml}</div>
    `;

    document.querySelectorAll('.btn-view-applicants').forEach(btn => {
      btn.addEventListener('click', () => openApplicantsModal(btn.dataset.jobId, btn.dataset.jobTitle));
    });
  }

  /* ── Get applicants for a job ──────────────────────────── */
  function getJobApplicants(job) {
    // From all freelancers who applied (via session store)
    const applications = Store.getApplications(); // these are for the LOGGED IN user only
    // For demo: show all freelancers as potential applicants
    const freelancers = allUsers.filter(u => u.role === 'freelancer' && !Store.isBanned(u.id));
    const appliedFreelancers = freelancers.filter(f =>
      (f.skills_passed || []).some(sp => sp.skill_id === job.required_skill_id)
    );
    return appliedFreelancers;
  }

  /* ── Applicants Modal ──────────────────────────────────── */
  let currentModalJobId = null;
  let sortMode = 'score';

  function openApplicantsModal(jobId, jobTitle) {
    currentModalJobId = jobId;
    document.getElementById('applicants-modal-title').textContent = jobTitle;
    renderApplicantsList();
    document.getElementById('applicants-modal').style.display = 'flex';
  }

  function renderApplicantsList() {
    const job = [...allJobs, ...Store.getNewJobs()].find(j => j.id === currentModalJobId);
    if (!job) return;

    let applicants = getJobApplicants(job);
    const skillId = job.required_skill_id;

    // Sort
    if (sortMode === 'score') {
      applicants = applicants.sort((a, b) => {
        const sa = (a.skills_passed.find(sp => sp.skill_id === skillId)?.score || 0);
        const sb = (b.skills_passed.find(sp => sp.skill_id === skillId)?.score || 0);
        return sb - sa;
      });
    } else {
      applicants = applicants.sort((a, b) => {
        const ra = avgRatingFor(a.id);
        const rb = avgRatingFor(b.id);
        return rb - ra;
      });
    }

    document.getElementById('applicants-modal-subtitle').textContent =
      `${applicants.length} verified freelancer${applicants.length !== 1 ? 's' : ''} · sorted by ${sortMode === 'score' ? 'quiz score' : 'rating'}`;

    if (applicants.length === 0) {
      document.getElementById('applicants-list').innerHTML = `
        <div class="empty-state" style="padding:32px 0;">
          <div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg></div>
          <div class="empty-state-title">No applicants yet</div>
          <p class="empty-state-desc">Qualified freelancers will appear here once they apply.</p>
        </div>`;
      return;
    }

    const doneJobs = Store.get('hmn_client_done') || {};

    document.getElementById('applicants-list').innerHTML = applicants.map(f => {
      const sp    = f.skills_passed.find(s => s.skill_id === skillId);
      const score = sp ? sp.score : 0;
      const rating = avgRatingFor(f.id);
      const initF  = f.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
      const doneKey = `${currentModalJobId}_${f.id}`;
      const isDone  = doneJobs[doneKey];
      const alreadyReviewed = Store.getReviews().some(r => r.toId === f.id && r.jobId === currentModalJobId);

      return `
        <div class="applicant-card">
          <div class="applicant-info">
            <div class="applicant-avatar">
              ${f.profile_image ? `<img src="${f.profile_image}" alt="${f.name}">` : initF}
            </div>
            <div>
              <div class="applicant-name">${f.name}</div>
              <div class="applicant-meta">${f.bio ? f.bio.slice(0,60)+'…' : 'Freelancer'}</div>
              <div class="applicant-rating">${'★'.repeat(Math.round(rating || 0))}${rating ? ` ${rating.toFixed(1)}` : ' —'}</div>
            </div>
          </div>
          <div class="applicant-score">
            <div class="applicant-score-val">${score}%</div>
            <div class="applicant-score-label">Quiz Score</div>
          </div>
          ${isDone
            ? alreadyReviewed
              ? `<span style="font-size:9px;color:rgba(80,200,120,0.8);letter-spacing:.12em;text-transform:uppercase;">Reviewed ✓</span>`
              : `<button class="btn-mark-done done" disabled>Done ✓</button>`
            : `<button class="btn-mark-done" data-done-key="${doneKey}" data-freelancer-id="${f.id}" data-freelancer-name="${f.name}">Mark Done</button>`
          }
        </div>
      `;
    }).join('');

    // Mark Done buttons
    document.querySelectorAll('.btn-mark-done:not(.done)').forEach(btn => {
      btn.addEventListener('click', () => {
        const doneKey = btn.dataset.doneKey;
        const doneJobs = Store.get('hmn_client_done') || {};
        doneJobs[doneKey] = true;
        Store.set('hmn_client_done', doneJobs);
        // Open review modal
        openReviewModal(btn.dataset.freelancerId, btn.dataset.freelancerName);
        renderApplicantsList();
      });
    });
  }

  // Sort buttons
  document.querySelectorAll('.btn-sort').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-sort').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sortMode = btn.dataset.sort;
      renderApplicantsList();
    });
  });

  document.getElementById('applicants-close-btn').addEventListener('click', () => {
    document.getElementById('applicants-modal').style.display = 'none';
    renderMyJobs(); // refresh count
  });

  function avgRatingFor(userId) {
    const u = allUsers.find(x => x.id === userId);
    const jsonRev = (u?.reviews || []);
    const sessionRev = Store.getReviews().filter(r => r.toId === userId);
    const all = [...jsonRev, ...sessionRev];
    if (!all.length) return null;
    return all.reduce((a,r) => a + r.rating, 0) / all.length;
  }

  /* ── Review Freelancer Modal ───────────────────────────── */
  let reviewFreelancerId = null;
  let reviewRating       = 0;

  function openReviewModal(freelancerId, freelancerName) {
    reviewFreelancerId = freelancerId;
    reviewRating       = 0;
    document.getElementById('review-modal-subtitle').textContent = `Your experience with ${freelancerName}`;
    document.querySelectorAll('#review-modal .star-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('review-text').value = '';
    document.getElementById('review-modal').style.display = 'flex';
  }

  document.querySelectorAll('#star-rating .star-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      reviewRating = parseInt(btn.dataset.star);
      document.querySelectorAll('#star-rating .star-btn').forEach(b => {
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

    const freelancer = allUsers.find(u => u.id === reviewFreelancerId);
    Store.addReview({
      fromId:        user.id,
      fromName:      user.company || user.name,
      from_name:     user.company || user.name,
      toId:          reviewFreelancerId,
      freelancerName: freelancer?.name || 'Freelancer',
      jobId:         currentModalJobId,
      rating:        reviewRating,
      text,
      date:          new Date().toISOString(),
    });

    document.getElementById('review-modal').style.display = 'none';
    showToast('Review submitted!');
    renderApplicantsList();
    renderReviews();
  });

  /* ── POST A JOB TAB ────────────────────────────────────── */
  function renderPostJob() {
    const skillOptions = allSkills.map(s =>
      `<option value="${s.id}">${s.name}</option>`
    ).join('');

    document.getElementById('tab-post-job').innerHTML = `
      <div class="section-title">Post a New Job</div>
      <div class="post-job-form">
        <div class="form-group">
          <label class="form-label" for="pj-title">Job Title</label>
          <input class="form-input" type="text" id="pj-title" placeholder="e.g. React Developer for E-commerce App">
          <span class="form-error-msg" id="pj-title-err">Title is required.</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="pj-desc">Description</label>
          <textarea class="form-textarea" id="pj-desc" placeholder="Describe the project, deliverables, and requirements..."></textarea>
          <span class="form-error-msg" id="pj-desc-err">Description is required.</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="pj-skill">Required Skill</label>
          <select class="form-select" id="pj-skill">
            <option value="">— Select a skill —</option>
            ${skillOptions}
          </select>
          <span class="form-error-msg" id="pj-skill-err">Please select a required skill.</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="pj-budget">Budget</label>
          <input class="form-input" type="text" id="pj-budget" placeholder="e.g. $500 or $50/hr">
          <span class="form-error-msg" id="pj-budget-err">Budget is required.</span>
        </div>
        <button class="btn-post-job" id="pj-submit">Post Job →</button>
      </div>
    `;

    document.getElementById('pj-submit').addEventListener('click', () => {
      const title  = document.getElementById('pj-title').value.trim();
      const desc   = document.getElementById('pj-desc').value.trim();
      const skillId = document.getElementById('pj-skill').value;
      const budget = document.getElementById('pj-budget').value.trim();

      let valid = true;
      const show = (id, cond) => {
        const el = document.getElementById(id);
        if (cond) { el.classList.add('visible'); valid = false; }
        else el.classList.remove('visible');
      };
      show('pj-title-err',  !title);
      show('pj-desc-err',   !desc);
      show('pj-skill-err',  !skillId);
      show('pj-budget-err', !budget);

      if (!valid) return;

      const newJob = {
        id:                'j_new_' + Date.now(),
        client_id:         user.id,
        title,
        description:       desc,
        required_skill_id: skillId,
        budget,
        status:            'active',
        posted_on:         new Date().toISOString().split('T')[0],
        applicants:        [],
      };

      Store.addNewJob(newJob);
      showToast('Job posted successfully!');

      // Switch to My Jobs tab
      document.querySelector('[data-tab="my-jobs"]').click();
    });
  }

  /* ── REVIEWS TAB ───────────────────────────────────────── */
  function renderReviews() {
    const myReviews = Store.getReviews().filter(r => r.fromId === user.id);

    const html = myReviews.length
      ? myReviews.map(r => `
          <div class="review-card">
            <div class="review-header">
              <div class="review-avatar">${(r.freelancerName || r.toId || 'F')[0].toUpperCase()}</div>
              <div>
                <div class="review-name">${r.freelancerName || 'Freelancer'}</div>
                <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
              </div>
            </div>
            <div class="review-text">${r.text}</div>
          </div>`).join('')
      : `<div class="empty-state">
           <div class="empty-state-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></div>
           <div class="empty-state-title">No reviews written yet</div>
           <p class="empty-state-desc">Mark a job as done to review the freelancer.</p>
         </div>`;

    document.getElementById('tab-reviews').innerHTML = `
      <div class="section-title">Reviews Written</div>
      <div class="reviews-list">${html}</div>
    `;
  }

  /* ── Toast ─────────────────────────────────────────────── */
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ── Initial render ────────────────────────────────────── */
  renderMyJobs();
  renderPostJob();
  renderReviews();

})();
