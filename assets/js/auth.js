/* ============================================================
   AUTH.JS — Login, Signup & Onboarding Logic
   HireMeNow — Pure Vanilla JS
   ============================================================ */

(async function () {

  /* ── Load users from JSON ─────────────────────────────── */
  let allUsers = [];
  try {
    const res = await fetch('./DemoData/portal_data_users.json');
    const data = await res.json();
    allUsers = data.users;
  } catch (e) {
    console.error('Failed to load users JSON', e);
  }

  /* ── DOM refs ─────────────────────────────────────────── */
  const roleBtns       = document.querySelectorAll('.role-toggle-btn');
  const tabBtns        = document.querySelectorAll('.auth-tab');
  const loginForm      = document.getElementById('login-form');
  const signupForm     = document.getElementById('signup-form');
  const loginBtn       = document.getElementById('login-btn');
  const signupBtn      = document.getElementById('signup-btn');
  const statusEl       = document.getElementById('auth-status');
  const modal          = document.getElementById('onboarding-modal');
  const onboardYes     = document.getElementById('onboard-yes');
  const onboardSkip    = document.getElementById('onboard-skip');

  let selectedRole = 'freelancer';

  /* ── Role toggle ──────────────────────────────────────── */
  roleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      roleBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedRole = btn.dataset.role;
    });
  });

  /* ── Tab toggle (Login / Sign Up) ─────────────────────── */
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected','false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-selected','true');
      clearStatus();

      if (btn.dataset.tab === 'login') {
        loginForm.classList.add('visible');
        signupForm.classList.remove('visible');
      } else {
        signupForm.classList.add('visible');
        loginForm.classList.remove('visible');
      }
    });
  });

  /* ── Password visibility toggle ───────────────────────── */
  document.querySelectorAll('[data-toggle-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.togglePw);
      const isText = inp.type === 'text';
      inp.type = isText ? 'password' : 'text';
      btn.querySelector('.eye-open').style.display  = isText ? 'block' : 'none';
      btn.querySelector('.eye-closed').style.display = isText ? 'none' : 'block';
    });
  });

  /* ── Helpers ──────────────────────────────────────────── */
  function showStatus(msg, type) {
    statusEl.textContent = msg;
    statusEl.className = `auth-status ${type}`;
    statusEl.style.display = 'block';
  }
  function clearStatus() {
    statusEl.style.display = 'none';
    statusEl.textContent = '';
  }

  function redirectForUser(user) {
    if (user.role === 'admin')      { window.location.href = './pages/admin.html'; return; }
    if (user.role === 'client')     { window.location.href = './pages/client-dashboard.html'; return; }
    // Freelancer: show onboarding if not seen
    if (!Store.hasSeenOnboarding()) {
      modal.style.display = 'flex';
    } else {
      window.location.href = './pages/freelancer-dashboard.html';
    }
  }

  /* ── Login ────────────────────────────────────────────── */
  loginBtn.addEventListener('click', () => {
    clearStatus();
    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email)    { showStatus('Email is required.', 'error'); return; }
    if (!password) { showStatus('Password is required.', 'error'); return; }

    // Find user in JSON (also allow admin with any role selection)
    const user = allUsers.find(u =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.password === password
    );

    if (!user) { showStatus('Invalid email or password.', 'error'); return; }
    if (Store.isBanned && Store.isBanned(user.id)) {
      showStatus('This account has been banned.', 'error'); return;
    }

    // Store session
    Store.setUser(user);
    showStatus('Login successful! Redirecting…', 'success');
    setTimeout(() => redirectForUser(user), 700);
  });

  /* ── Signup ───────────────────────────────────────────── */
  signupBtn.addEventListener('click', () => {
    clearStatus();
    const name     = document.getElementById('signup-name').value.trim();
    const email    = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;

    if (!name)               { showStatus('Full name is required.', 'error'); return; }
    if (!email)              { showStatus('Email is required.', 'error'); return; }
    if (password.length < 6) { showStatus('Password must be at least 6 characters.', 'error'); return; }

    // Check email duplicate
    const exists = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) { showStatus('An account with this email already exists.', 'error'); return; }

    const role = selectedRole === 'admin' ? 'freelancer' : selectedRole; // admin can't self-register
    const newUser = {
      id: 'u_new_' + Date.now(),
      name,
      email,
      password,
      role,
      bio: '',
      profile_image: `https://i.pravatar.cc/150?u=${Date.now()}`,
      links: {},
      skills_passed: [],
      reviews: [],
      company: role === 'client' ? name : undefined,
      rating: role === 'client' ? 5.0 : undefined,
    };

    Store.setUser(newUser);
    showStatus('Account created! Redirecting…', 'success');
    setTimeout(() => redirectForUser(newUser), 700);
  });

  /* ── Onboarding modal buttons ─────────────────────────── */
  if (onboardYes) {
    onboardYes.addEventListener('click', () => {
      Store.markOnboardingSeen();
      modal.style.display = 'none';
      window.location.href = './pages/quiz.html';
    });
  }
  if (onboardSkip) {
    onboardSkip.addEventListener('click', () => {
      Store.markOnboardingSeen();
      modal.style.display = 'none';
      window.location.href = './pages/freelancer-dashboard.html';
    });
  }

  /* ── If already logged in, redirect ──────────────────── */
  if (Store.isLoggedIn()) {
    redirectForUser(Store.getUser());
  }

})();
