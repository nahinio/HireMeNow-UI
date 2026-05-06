/* ============================================================
   STORE.JS — Session Helpers for HireMeNow
   Pure Vanilla JS — data from DemoData JSON files
   ============================================================ */

const Store = {

  /* ── Raw get / set / remove ─────────────────────────── */
  get(key) {
    try {
      const val = sessionStorage.getItem(key);
      return val ? JSON.parse(val) : null;
    } catch { return null; }
  },

  set(key, value) {
    sessionStorage.setItem(key, JSON.stringify(value));
  },

  remove(key) {
    sessionStorage.removeItem(key);
  },

  /* ── Logged-in user ─────────────────────────────────── */
  getUser()     { return this.get('hmn_session'); },
  setUser(user) { this.set('hmn_session', user); },
  clearUser()   { sessionStorage.clear(); },
  isLoggedIn()  { return !!this.getUser(); },

  /* ── Quiz results: { skillId: score } ──────────────── */
  getQuizResults()       { return this.get('hmn_quiz_results') || {}; },
  setQuizResult(skillId, score) {
    const r = this.getQuizResults();
    r[skillId] = score;
    this.set('hmn_quiz_results', r);
  },
  hasPassedSkill(skillId) {
    const r = this.getQuizResults();
    return typeof r[skillId] === 'number' && r[skillId] >= 80;
  },
  getSkillScore(skillId) {
    return this.getQuizResults()[skillId] ?? null;
  },

  /* ── Applications: [ { jobId, appliedAt } ] ─────────── */
  getApplications()       { return this.get('hmn_applications') || []; },
  hasApplied(jobId)       { return this.getApplications().some(a => a.jobId === jobId); },
  addApplication(jobId)   {
    const apps = this.getApplications();
    if (!this.hasApplied(jobId)) {
      apps.push({ jobId, appliedAt: new Date().toISOString(), status: 'Under Review' });
      this.set('hmn_applications', apps);
    }
  },
  markJobDone(jobId) {
    const apps = this.getApplications();
    const a = apps.find(x => x.jobId === jobId);
    if (a) { a.status = 'Done'; this.set('hmn_applications', apps); }
  },

  /* ── Client posted jobs (new ones added in-session) ─── */
  getNewJobs()  { return this.get('hmn_new_jobs') || []; },
  addNewJob(job){ const j = this.getNewJobs(); j.unshift(job); this.set('hmn_new_jobs', j); },

  /* ── Reviews written by users ───────────────────────── */
  getReviews()              { return this.get('hmn_reviews') || []; },
  addReview(review)         {
    const r = this.getReviews();
    r.unshift(review);
    this.set('hmn_reviews', r);
  },

  /* ── Banned user IDs ────────────────────────────────── */
  getBanned()       { return this.get('hmn_banned') || []; },
  banUser(userId)   {
    const b = this.getBanned();
    if (!b.includes(userId)) { b.push(userId); this.set('hmn_banned', b); }
  },
  isBanned(userId)  { return this.getBanned().includes(userId); },

  /* ── Removed job IDs ────────────────────────────────── */
  getRemovedJobs()    { return this.get('hmn_removed_jobs') || []; },
  removeJob(jobId)    {
    const r = this.getRemovedJobs();
    if (!r.includes(jobId)) { r.push(jobId); this.set('hmn_removed_jobs', r); }
  },
  isRemoved(jobId)    { return this.getRemovedJobs().includes(jobId); },

  /* ── Skills added by admin ──────────────────────────── */
  getNewSkills()    { return this.get('hmn_new_skills') || []; },
  addSkill(skill)   {
    const s = this.getNewSkills();
    s.push(skill);
    this.set('hmn_new_skills', s);
  },

  /* ── Onboarding seen flag ───────────────────────────── */
  hasSeenOnboarding()    { return !!this.get('hmn_onboarded'); },
  markOnboardingSeen()   { this.set('hmn_onboarded', true); },
};
