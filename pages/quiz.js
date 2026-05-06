/* ============================================================
   QUIZ.JS — Skill Quiz Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

/* ── SVG icon strings ─────────────────────────────────────── */
const IC = {
  trophy:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  book:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  play:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>`,
  code:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  pen:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  layout:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  zap:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
};

(async function () {

  if (!Store.isLoggedIn()) { window.location.href = '../index.html'; return; }
  const user = Store.getUser();

  let allSkills = [];
  try {
    const res = await fetch('../DemoData/portal_data_skills_quizzes.json');
    allSkills = (await res.json()).skills;
  } catch (e) { console.error(e); }

  const params     = new URLSearchParams(window.location.search);
  const paramSkill = params.get('skill');

  /* ── Navbar ────────────────────────────────────────────── */
  const initials = user.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
  document.getElementById('nav-right').innerHTML = `
    <div style="font-size:12px;font-weight:600;color:var(--text);">${user.name}</div>
    <div style="width:34px;height:34px;border-radius:50%;background:var(--surface-3);border:1px solid var(--border-2);overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;flex-shrink:0;">
      ${user.profile_image ? `<img src="${user.profile_image}" style="width:100%;height:100%;object-fit:cover;">` : initials}
    </div>
    <a href="./freelancer-dashboard.html" style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:500;color:var(--text-muted);">← Dashboard</a>
    <button class="theme-toggle-btn" id="theme-toggle" aria-label="Toggle theme"></button>
  `;

  const container  = document.getElementById('quiz-container');
  let selectedSkill = paramSkill ? allSkills.find(s => s.id === paramSkill) : null;
  let currentQ = 0;
  let answers  = [];

  /* ── PHASE 1: Skill Picker ─────────────────────────────── */
  function renderPicker() {
    container.innerHTML = `
      <span class="picker-label">Skill Assessment</span>
      <h1 class="picker-title">Choose a Skill<br>to Get Tested</h1>
      <p class="picker-desc">Pass with 80%+ to unlock job applications for that skill. Retake any time.</p>
      <div class="skill-grid">
        ${allSkills.map(s => {
          const score  = Store.getSkillScore(s.id);
          const passed = typeof score === 'number' && score >= 80;
          const hasScore = typeof score === 'number';
          const isSelected = selectedSkill && selectedSkill.id === s.id;
          return `
            <div class="skill-option ${passed ? 'passed' : ''} ${isSelected ? 'selected' : ''}" data-skill-id="${s.id}" tabindex="0" role="button">
              <div class="skill-option-name">${s.name}</div>
              <div class="skill-option-desc">${s.description}</div>
              <div class="skill-option-status ${passed ? 'passed-status' : hasScore ? 'score-status' : 'none-status'}">
                ${passed ? '✓ Passed' : hasScore ? `Score: ${score}%` : 'Not taken'}
              </div>
            </div>`;
        }).join('')}
      </div>
      <button class="start-quiz-btn" id="start-btn" ${selectedSkill ? '' : 'disabled'}>
        ${selectedSkill ? `Start Quiz — ${selectedSkill.name}` : 'Select a Skill to Continue'}
      </button>`;

    container.querySelectorAll('.skill-option').forEach(el => {
      el.addEventListener('click', () => {
        container.querySelectorAll('.skill-option').forEach(o => o.classList.remove('selected'));
        el.classList.add('selected');
        selectedSkill = allSkills.find(s => s.id === el.dataset.skillId);
        const btn = document.getElementById('start-btn');
        btn.disabled = false;
        btn.textContent = `Start Quiz — ${selectedSkill.name}`;
      });
    });
    document.getElementById('start-btn').addEventListener('click', () => {
      if (selectedSkill) startQuiz(selectedSkill);
    });
  }

  /* ── PHASE 2: Active Quiz ──────────────────────────────── */
  function startQuiz(skill) {
    currentQ = 0;
    answers  = new Array(skill.questions.length).fill(null);
    renderQuestion(skill);
  }

  function renderQuestion(skill) {
    const q     = skill.questions[currentQ];
    const total = skill.questions.length;
    const pct   = Math.round((currentQ / total) * 100);
    const keys  = ['A','B','C','D'];

    container.innerHTML = `
      <div class="quiz-header">
        <div class="quiz-title-label">Skill Assessment</div>
        <div class="quiz-skill-name">${skill.name}</div>
        <div class="progress-bar-wrapper"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        <div class="progress-label">Question ${currentQ + 1} of ${total}</div>
      </div>
      <div class="question-card">
        <div class="question-text">${q.text}</div>
        <div class="options-list">
          ${q.options.map((opt, i) => `
            <button class="option-btn ${answers[currentQ] === i ? 'selected' : ''}" data-index="${i}" type="button">
              <span class="option-key">${keys[i]}</span>${opt}
            </button>`).join('')}
        </div>
        <div class="question-nav">
          <button class="btn-next" id="btn-next" ${answers[currentQ] !== null ? '' : 'disabled'}>
            ${currentQ < total - 1 ? 'Next Question' : 'Submit Quiz'}
          </button>
        </div>
      </div>`;

    container.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        answers[currentQ] = parseInt(btn.dataset.index);
        document.getElementById('btn-next').disabled = false;
      });
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      const pick = answers[currentQ];
      const correct = skill.questions[currentQ].answer;
      container.querySelectorAll('.option-btn').forEach(btn => {
        const idx = parseInt(btn.dataset.index);
        if (idx === correct) btn.classList.add('correct');
        else if (idx === pick) btn.classList.add('wrong');
        btn.disabled = true;
      });
      document.getElementById('btn-next').disabled = true;
      setTimeout(() => {
        currentQ++;
        if (currentQ < skill.questions.length) renderQuestion(skill);
        else showResults(skill);
      }, 600);
    });
  }

  /* ── PHASE 3: Results ──────────────────────────────────── */
  function showResults(skill) {
    const correct = skill.questions.reduce((a, q, i) => a + (answers[i] === q.answer ? 1 : 0), 0);
    const score   = Math.round((correct / skill.questions.length) * 100);
    const passed  = score >= 80;
    Store.setQuizResult(skill.id, score);
    const courses = getCourses(skill.id);

    container.innerHTML = `
      <div class="result-card">
        <div class="result-icon ${passed ? 'pass-icon' : 'fail-icon'}">${passed ? IC.trophy : IC.book}</div>
        <h1 class="result-title">${passed ? 'Congratulations!' : 'Keep Learning'}</h1>
        <div class="result-score">${skill.name} — ${correct}/${skill.questions.length} correct</div>
        <div class="result-score-big ${passed ? 'pass' : 'fail'}">${score}%</div>
        <p class="result-msg">
          ${passed
            ? `You've passed the ${skill.name} quiz. You can now apply for jobs requiring this skill.`
            : `You need 80% to pass. Review the resources below and try again.`}
        </p>
        <div class="result-actions">
          ${passed
            ? `<a href="./jobs.html" class="btn-result-primary">Browse Jobs</a>
               <a href="./freelancer-dashboard.html" class="btn-result-ghost">Go to Dashboard</a>`
            : `<button class="btn-result-primary" id="retake-btn">Retake Quiz</button>
               <a href="./jobs.html" class="btn-result-ghost">Back to Jobs</a>`}
        </div>
        ${!passed ? `
        <div class="courses-section">
          <div class="courses-label">Recommended Resources</div>
          <div class="courses-grid">
            ${courses.map(c => `
              <div class="course-item">
                <div class="course-icon">${c.icon}</div>
                <div>
                  <div class="course-name">${c.name}</div>
                  <div class="course-src">${c.source}</div>
                </div>
              </div>`).join('')}
          </div>
        </div>` : ''}
      </div>`;

    if (!passed) document.getElementById('retake-btn').addEventListener('click', () => startQuiz(skill));
  }

  function getCourses(skillId) {
    const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;">${{
      code:   '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
      book:   '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
      layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
      zap:    '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    }[k]}</svg>`;

    const map = {
      s1: [
        { icon: icon('code'),   name: 'React – The Complete Guide',       source: 'Udemy' },
        { icon: icon('book'),   name: 'Official React Documentation',      source: 'react.dev' },
        { icon: icon('zap'),    name: 'Full Stack Open – React Part',      source: 'University of Helsinki' },
      ],
      s2: [
        { icon: icon('layout'), name: 'UI/UX Design Specialization',       source: 'Coursera · Michigan' },
        { icon: icon('book'),   name: 'Refactoring UI',                    source: 'Adam Wathan & Steve Schoger' },
        { icon: icon('zap'),    name: 'Learn Figma from Scratch',          source: 'YouTube · DesignCourse' },
      ],
      s3: [
        { icon: icon('code'),   name: 'Python for Everybody',              source: 'Coursera · Michigan' },
        { icon: icon('book'),   name: 'Algorithms & DS in Python',         source: 'Udemy' },
        { icon: icon('zap'),    name: 'LeetCode Problem Solving',          source: 'leetcode.com' },
      ],
    };
    return map[skillId] || [{ icon: icon('book'), name: 'Search online courses', source: 'Udemy / Coursera' }];
  }

  renderPicker();
})();
