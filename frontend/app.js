// ===== app.js — Landing Page Logic =====
const API = '';

// Navbar auth state
(function initNav() {
  const token = localStorage.getItem('token');
  const loginBtn = document.getElementById('navLoginBtn');
  const dashBtn = document.getElementById('navDashboardBtn');
  const dashLink = document.getElementById('navDashboardLink');
  const logoutBtn = document.getElementById('navLogoutBtn');
  if (token) {
    if (loginBtn) loginBtn.style.display = 'none';
    if (dashBtn) dashBtn.style.display = '';
    if (dashLink) dashLink.style.display = '';
    if (logoutBtn) logoutBtn.style.display = '';
  }
  if (logoutBtn) logoutBtn.onclick = () => { localStorage.clear(); window.location.reload(); };
})();

// Navbar scroll effect
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  if (nav) nav.style.background = window.scrollY > 10 ? 'rgba(10,10,26,0.95)' : 'rgba(10,10,26,0.8)';
});

// Toggle advanced options
function toggleAdvanced() {
  const opts = document.getElementById('advancedOptions');
  const chev = document.getElementById('advChevron');
  const open = opts.classList.toggle('open');
  if (chev) chev.classList.toggle('open', open);
}

// Main shorten function
async function shortenURL() {
  const urlInput = document.getElementById('urlInput');
  const btn = document.getElementById('shortenBtn');
  const resultBox = document.getElementById('resultBox');
  const errorBox = document.getElementById('errorBox');
  const errorMsg = document.getElementById('errorMsg');
  const longUrl = urlInput.value.trim();

  // Validation
  if (!longUrl) { showError('Please enter a URL'); return; }
  try { new URL(longUrl); } catch { showError('Please enter a valid URL (include https://)'); return; }

  const alias = document.getElementById('aliasInput')?.value.trim();
  const expiresAt = document.getElementById('expiryInput')?.value;
  const password = document.getElementById('passwordInput')?.value;

  hideFeedback();
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Shortening...';

  try {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const payload = { longUrl };
    if (alias) payload.alias = alias;
    if (expiresAt) payload.expiresAt = expiresAt;
    if (password) payload.password = password;

    const res = await fetch(`${API}/api/v1/urls`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) { showError(data.message || 'Failed to shorten URL'); return; }

    const shortUrl = data.data.shortUrl;
    document.getElementById('shortUrlLink').textContent = shortUrl;
    document.getElementById('shortUrlLink').href = shortUrl;
    document.getElementById('currentShortCode', data.data.shortCode);
    resultBox.setAttribute('data-code', data.data.shortCode);
    resultBox.classList.remove('hidden');
    urlInput.value = '';

    // Animate result
    resultBox.style.animation = 'none';
    requestAnimationFrame(() => { resultBox.style.animation = 'fadeInUp 0.3s ease'; });
  } catch {
    showError('Network error. Is the server running?');
  } finally {
    btn.disabled = false;
    btn.querySelector('.btn-text').textContent = 'Shorten';
  }
}

function showError(msg) {
  const eb = document.getElementById('errorBox');
  const em = document.getElementById('errorMsg');
  if (em) em.textContent = msg;
  if (eb) eb.classList.remove('hidden');
  document.getElementById('resultBox')?.classList.add('hidden');
}

function hideFeedback() {
  document.getElementById('resultBox')?.classList.add('hidden');
  document.getElementById('errorBox')?.classList.add('hidden');
}

async function copyURL() {
  const text = document.getElementById('shortUrlLink').textContent;
  try {
    await navigator.clipboard.writeText(text);
    const btn = event.target.closest('button');
    const orig = btn.textContent;
    btn.textContent = '✅ Copied!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  } catch {
    alert('Copied: ' + text);
  }
}

let currentQRCode = '';

async function showQR() {
  const resultBox = document.getElementById('resultBox');
  const code = resultBox?.getAttribute('data-code') || '';
  if (!code) return;

  const modal = document.getElementById('qrModal');
  const container = document.getElementById('qrContainer');
  const qrUrl = document.getElementById('qrUrl');
  modal.classList.remove('hidden');
  container.innerHTML = '<div class="spinner"></div>';

  try {
    const res = await fetch(`/api/v1/urls/${code}/qr`);
    const data = await res.json();
    if (res.ok) {
      currentQRCode = data.data.qr;
      container.innerHTML = `<img src="${data.data.qr}" alt="QR Code">`;
      if (qrUrl) qrUrl.textContent = data.data.shortUrl;
    } else {
      container.innerHTML = '<p style="color:#fca5a5">Failed to generate QR</p>';
    }
  } catch {
    container.innerHTML = '<p style="color:#fca5a5">Network error</p>';
  }
}

function closeQR() { document.getElementById('qrModal')?.classList.add('hidden'); }

function downloadQR() {
  if (!currentQRCode) return;
  const a = document.createElement('a');
  a.href = currentQRCode;
  a.download = 'qrcode.png';
  a.click();
}

// Allow Enter key to submit
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('urlInput')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') shortenURL();
  });

  // Set min date for expiry
  const expiryInput = document.getElementById('expiryInput');
  if (expiryInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expiryInput.min = tomorrow.toISOString().slice(0, 10);
  }
});
