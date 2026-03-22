// ===== auth.js — Login / Register Logic =====

// Redirect if already logged in
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('token')) {
    window.location.href = '/dashboard.html';
    return;
  }

  // Set up password strength meter
  document.getElementById('regPassword')?.addEventListener('input', (e) => {
    updateStrength(e.target.value);
  });
});

function switchTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
  }
}

function togglePW(id) {
  const el = document.getElementById(id);
  el.type = el.type === 'password' ? 'text' : 'password';
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  const submitBtn = document.getElementById('loginSubmit');

  errEl.classList.add('hidden');
  setLoading(submitBtn, true, 'Signing In...');

  try {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      errEl.textContent = data.message || 'Login failed';
      errEl.classList.remove('hidden');
      return;
    }

    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    window.location.href = '/dashboard.html';
  } catch {
    errEl.textContent = 'Network error. Is the server running?';
    errEl.classList.remove('hidden');
  } finally {
    setLoading(submitBtn, false, 'Sign In');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  const errEl = document.getElementById('registerError');
  const submitBtn = document.getElementById('registerSubmit');

  errEl.classList.add('hidden');
  setLoading(submitBtn, true, 'Creating Account...');

  try {
    const res = await fetch('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      errEl.textContent = data.message || 'Registration failed';
      errEl.classList.remove('hidden');
      return;
    }

    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    window.location.href = '/dashboard.html';
  } catch {
    errEl.textContent = 'Network error. Is the server running?';
    errEl.classList.remove('hidden');
  } finally {
    setLoading(submitBtn, false, 'Create Account');
  }
}

function setLoading(btn, loading, text) {
  btn.disabled = loading;
  btn.querySelector('.btn-text').textContent = text;
}

function updateStrength(pw) {
  const meter = document.getElementById('pwStrength');
  if (!meter) return;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const pct = (score / 4) * 100;
  const colors = ['#ef4444', '#f59e0b', '#06b6d4', '#10b981'];
  meter.style.setProperty('--strength-width', `${pct}%`);
  meter.style.cssText = `height:4px;border-radius:2px;background:${score > 0 ? colors[score-1] : 'var(--border)'};width:${pct}%;transition:width 0.3s,background 0.3s;margin-top:4px;`;
}
