// ===== dashboard.js — Full Dashboard Logic =====

const API = '';
const token = localStorage.getItem('token');
let currentPage = 1;
let currentQRCode = '';
let searchTimeout = null;
let csvFileData = null;

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
  if (!token) { window.location.href = '/auth.html'; return; }

  // Load user info from local storage
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  updateUserUI(user);

  // Load links first, then refresh user from API
  await loadLinks();
  await refreshUser();
});

function updateUserUI(user) {
  const nameEl = document.getElementById('sidebarUserName');
  const planEl = document.getElementById('sidebarUserPlan');
  const avatarEl = document.getElementById('userAvatar');
  if (nameEl) nameEl.textContent = user.name || 'User';
  if (planEl) planEl.textContent = `${user.plan || 'free'} Plan`;
  if (avatarEl) avatarEl.textContent = (user.name || 'U')[0].toUpperCase();
}

async function refreshUser() {
  try {
    const res = await authFetch('/api/v1/auth/me');
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('user', JSON.stringify(data.data.user));
      updateUserUI(data.data.user);
    }
  } catch {}
}

// ===== AUTH HELPER =====
async function authFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return fetch(url, { ...options, headers });
}

// ===== LOGOUT =====
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/';
}

// ===== SIDEBAR =====
function toggleSidebar() {
  document.getElementById('sidebar')?.classList.toggle('open');
}

function showSection(name) {
  document.getElementById('linksSection').classList.toggle('hidden', name !== 'links');
  document.getElementById('bulkSection').classList.toggle('hidden', name !== 'bulk');
  document.getElementById('topbarTitle').textContent = name === 'links' ? 'My Links' : 'Bulk Shorten';

  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  event.target.closest('.sidebar-link')?.classList.add('active');
}

// ===== LOAD LINKS =====
async function loadLinks(page = currentPage) {
  const container = document.getElementById('linksContainer');
  const search = document.getElementById('searchLinks')?.value || '';

  container.innerHTML = `<div class="skeleton-loader">
    <div class="skeleton-row"></div>
    <div class="skeleton-row"></div>
    <div class="skeleton-row"></div>
  </div>`;

  try {
    const params = new URLSearchParams({ page, limit: 10 });
    if (search) params.set('search', search);

    const res = await authFetch(`/api/v1/urls?${params}`);
    const data = await res.json();

    if (!res.ok) { container.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:40px">Failed to load links</p>`; return; }

    const urls = data.data || [];
    const pagination = data.pagination;
    currentPage = page;

    // Update stats
    updateDashboardStats(urls, pagination);

    if (!urls.length) {
      container.innerHTML = `<div style="text-align:center;padding:60px;color:var(--text-muted)">
        <div style="font-size:3rem;margin-bottom:16px">🔗</div>
        <h3 style="margin-bottom:8px">No links yet</h3>
        <p style="font-size:0.9rem">Click the "Shorten URL" button to get started!</p>
      </div>`;
      return;
    }

    container.innerHTML = urls.map(renderLinkRow).join('');
    renderPagination(pagination);
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:40px">Network error loading links</p>`;
  }
}

function updateDashboardStats(urls, pagination) {
  const total = pagination?.total || urls.length;
  const totalClicks = urls.reduce((s, u) => s + (u.totalClicks || 0), 0);
  const uniqueClicks = urls.reduce((s, u) => s + (u.uniqueClicks || 0), 0);
  const active = urls.filter(u => !u.isExpired).length;

  document.getElementById('totalLinks').textContent = total;
  document.getElementById('totalClicks').textContent = totalClicks.toLocaleString();
  document.getElementById('uniqueClicks').textContent = uniqueClicks.toLocaleString();
  document.getElementById('activeLinks').textContent = active;
}

function renderLinkRow(url) {
  const shortUrl = `${window.location.origin}/${url.shortCode}`;
  const isExpired = url.isExpired;
  const dateStr = new Date(url.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const favicon = url.ogMeta?.favicon || `https://www.google.com/s2/favicons?domain=${getDomain(url.longUrl)}&sz=32`;

  const badges = [];
  if (isExpired) badges.push(`<span class="link-badge badge-expired">Expired</span>`);
  else badges.push(`<span class="link-badge badge-active">Active</span>`);
  if (url.hasPassword) badges.push(`<span class="link-badge badge-pw">🔒 Protected</span>`);

  return `<div class="link-row" id="link-${url.shortCode}">
    <img class="link-favicon" src="${favicon}" onerror="this.style.display='none'" alt="">
    <div class="link-info">
      <a href="${shortUrl}" target="_blank" class="link-short">${shortUrl}</a>
      <div class="link-long" title="${escapeHtml(url.longUrl)}">${escapeHtml(url.longUrl)}</div>
    </div>
    <div class="link-meta">
      <div style="text-align:right">
        <div class="link-clicks">👆 ${(url.totalClicks || 0).toLocaleString()}</div>
        <div class="link-date">${dateStr}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">${badges.join('')}</div>
    </div>
    <div class="link-actions">
      <button class="btn btn-icon" onclick="copyShortUrl('${shortUrl}')" title="Copy">📋</button>
      <button class="btn btn-icon" onclick="showQR('${url.shortCode}')" title="QR Code">📱</button>
      <button class="btn btn-icon" onclick="showAnalytics('${url.shortCode}')" title="Analytics">📊</button>
      <button class="btn btn-icon" onclick="deleteLink('${url.shortCode}')" title="Delete" style="color:#fca5a5">🗑️</button>
    </div>
  </div>`;
}

function renderPagination({ total, page, limit, pages }) {
  const el = document.getElementById('pagination');
  if (!el || pages <= 1) { if (el) el.innerHTML = ''; return; }
  let html = '';
  if (page > 1) html += `<button class="page-btn" onclick="loadLinks(${page-1})">← Prev</button>`;
  for (let i = Math.max(1, page-2); i <= Math.min(pages, page+2); i++) {
    html += `<button class="page-btn${i===page?' active':''}" onclick="loadLinks(${i})">${i}</button>`;
  }
  if (page < pages) html += `<button class="page-btn" onclick="loadLinks(${page+1})">Next →</button>`;
  el.innerHTML = html;
}

// ===== SEARCH =====
function searchLinks(val) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => loadLinks(1), 350);
}

// ===== COPY =====
async function copyShortUrl(url) {
  try {
    await navigator.clipboard.writeText(url);
    showToast('✅ Copied to clipboard!');
  } catch { showToast('Copy: ' + url); }
}

// ===== DELETE =====
async function deleteLink(code) {
  if (!confirm(`Delete this link (/${code})?`)) return;
  try {
    const res = await authFetch(`/api/v1/urls/${code}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      document.getElementById(`link-${code}`)?.remove();
      showToast('🗑️ Link deleted');
    } else {
      showToast('❌ ' + (data.message || 'Delete failed'));
    }
  } catch { showToast('❌ Network error'); }
}

// ===== QR CODE =====
async function showQR(code) {
  const modal = document.getElementById('qrModal');
  const container = document.getElementById('qrContainer');
  const qrUrlEl = document.getElementById('qrUrl');
  modal.classList.remove('hidden');
  container.innerHTML = '<div class="spinner"></div>';

  try {
    const res = await fetch(`/api/v1/urls/${code}/qr`);
    const data = await res.json();
    if (res.ok) {
      currentQRCode = data.data.qr;
      container.innerHTML = `<img src="${data.data.qr}" alt="QR Code" style="max-width:250px">`;
      if (qrUrlEl) qrUrlEl.textContent = data.data.shortUrl;
    } else {
      container.innerHTML = '<p style="color:#fca5a5">Failed to generate QR</p>';
    }
  } catch { container.innerHTML = '<p style="color:#fca5a5">Network error</p>'; }
}

function closeQR() { document.getElementById('qrModal')?.classList.add('hidden'); }
function downloadQR() {
  if (!currentQRCode) return;
  const a = document.createElement('a');
  a.href = currentQRCode;
  a.download = 'qrcode.png';
  a.click();
}

// ===== ANALYTICS =====
async function showAnalytics(code) {
  const modal = document.getElementById('analyticsModal');
  const body = document.getElementById('analyticsBody');
  const codeEl = document.getElementById('analyticsCode');
  if (codeEl) codeEl.textContent = `/${code}`;
  modal.classList.remove('hidden');
  body.innerHTML = `<div class="analytics-loading"><div class="spinner"></div><p>Loading analytics...</p></div>`;

  try {
    const res = await authFetch(`/api/v1/analytics/${code}`);
    const data = await res.json();
    if (!res.ok) { body.innerHTML = `<p style="color:#fca5a5;text-align:center;padding:20px">${data.message}</p>`; return; }

    const a = data.data;
    body.innerHTML = buildAnalyticsHTML(a);

    // Render time series chart
    renderTimeSeriesChart(a.byDay);
    renderBarChart('deviceChart', a.byDevice);
  } catch { body.innerHTML = '<p style="color:#fca5a5;text-align:center;padding:20px">Failed to load analytics</p>'; }
}

function buildAnalyticsHTML(a) {
  const topList = (items, max) => {
    const maxCount = items[0]?.count || 1;
    return items.slice(0, 6).map(i =>
      `<div class="top-item">
        <span class="top-name">${escapeHtml(i.name)}</span>
        <div class="top-bar-wrap"><div class="top-bar" style="width:${(i.count/maxCount*100).toFixed(1)}%"></div></div>
        <span class="top-count">${i.count}</span>
      </div>`
    ).join('');
  };

  return `
    <div class="analytics-summary">
      <div class="analytics-stat"><div class="analytics-stat-num">${a.summary.total.toLocaleString()}</div><div class="analytics-stat-label">Total Clicks</div></div>
      <div class="analytics-stat"><div class="analytics-stat-num">${a.summary.unique.toLocaleString()}</div><div class="analytics-stat-label">Unique Visitors</div></div>
    </div>
    <div class="chart-box">
      <div class="chart-title">CLICKS OVER TIME (30 DAYS)</div>
      <canvas id="timeSeriesChart" height="80"></canvas>
    </div>
    <div class="analytics-charts">
      <div class="chart-box">
        <div class="chart-title">DEVICES</div>
        <canvas id="deviceChart" height="120"></canvas>
      </div>
      <div class="chart-box">
        <div class="chart-title">TOP COUNTRIES</div>
        <div class="top-list">${topList(a.byCountry)}</div>
      </div>
      <div class="chart-box">
        <div class="chart-title">TOP BROWSERS</div>
        <div class="top-list">${topList(a.byBrowser)}</div>
      </div>
      <div class="chart-box">
        <div class="chart-title">TOP REFERRERS</div>
        <div class="top-list">${topList(a.byReferrer)}</div>
      </div>
    </div>`;
}

function renderTimeSeriesChart(byDay) {
  const canvas = document.getElementById('timeSeriesChart');
  if (!canvas || !window.Chart) return;
  new Chart(canvas, {
    type: 'line',
    data: {
      labels: byDay.map(d => d.date.slice(5)),
      datasets: [{ data: byDay.map(d => d.count), fill: true,
        backgroundColor: 'rgba(99,102,241,0.1)',
        borderColor: '#6366f1', tension: 0.4, pointRadius: 0 }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#8b8ba8', maxTicksLimit: 8 }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: { ticks: { color: '#8b8ba8' }, grid: { color: 'rgba(255,255,255,0.04)' }, beginAtZero: true },
      },
    },
  });
}

function renderBarChart(canvasId, items) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !window.Chart || !items.length) return;
  const colors = ['#6366f1','#06b6d4','#10b981','#f59e0b','#ef4444'];
  new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: items.slice(0,5).map(i => i.name),
      datasets: [{ data: items.slice(0,5).map(i => i.count), backgroundColor: colors, borderWidth: 0 }],
    },
    options: {
      plugins: { legend: { labels: { color: '#8b8ba8', font: { size: 11 } } } },
      cutout: '65%',
    },
  });
}

function closeAnalytics() {
  document.getElementById('analyticsModal')?.classList.add('hidden');
  // Destroy charts to prevent memory leak
  Chart.helpers.each(Chart.instances, c => c.destroy());
}

// ===== SHORTEN MODAL =====
function openShortenModal() { document.getElementById('shortenModal')?.classList.remove('hidden'); }
function closeShortenModal() { document.getElementById('shortenModal')?.classList.add('hidden'); }

async function submitShorten(e) {
  e.preventDefault();
  const longUrl = document.getElementById('modalUrl').value.trim();
  const alias = document.getElementById('modalAlias').value.trim();
  const expiresAt = document.getElementById('modalExpiry').value;
  const password = document.getElementById('modalPassword').value;
  const errEl = document.getElementById('modalError');
  const btn = document.getElementById('modalSubmit');

  errEl.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = 'Shortening...';

  try {
    const payload = { longUrl };
    if (alias) payload.alias = alias;
    if (expiresAt) payload.expiresAt = expiresAt;
    if (password) payload.password = password;

    const res = await authFetch('/api/v1/urls', { method: 'POST', body: JSON.stringify(payload) });
    const data = await res.json();

    if (!res.ok) {
      errEl.textContent = data.message || 'Failed to shorten';
      errEl.classList.remove('hidden');
      return;
    }
    closeShortenModal();
    e.target.reset();
    showToast('✅ Link shortened!');
    await loadLinks(1);
  } catch {
    errEl.textContent = 'Network error';
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Shorten';
  }
}

// ===== BULK SHORTENER =====
function switchBulkTab(tab) {
  document.getElementById('bulkFileTab').classList.toggle('hidden', tab !== 'file');
  document.getElementById('bulkTextTab').classList.toggle('hidden', tab !== 'text');
  document.querySelectorAll('.bulk-tab').forEach((t, i) => {
    t.classList.toggle('active', (i === 0 && tab === 'file') || (i === 1 && tab === 'text'));
  });
}

function handleCsvFile(input) {
  csvFileData = input.files[0];
  const nameEl = document.getElementById('csvFileName');
  if (nameEl) nameEl.textContent = `📄 ${csvFileData.name} (${(csvFileData.size/1024).toFixed(1)} KB)`;
}

async function processBulk() {
  const resultsEl = document.getElementById('bulkResults');
  resultsEl.classList.remove('hidden');
  resultsEl.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';

  try {
    let res;
    const headers = { 'Authorization': `Bearer ${token}` };

    if (csvFileData) {
      const form = new FormData();
      form.append('file', csvFileData);
      res = await fetch('/api/v1/urls/bulk', { method: 'POST', headers, body: form });
    } else {
      const text = document.getElementById('bulkUrls').value;
      const urls = text.split('\n').map(u => u.trim()).filter(Boolean);
      res = await authFetch('/api/v1/urls/bulk', { method: 'POST', body: JSON.stringify({ urls }) });
    }

    const data = await res.json();
    if (!res.ok) { resultsEl.innerHTML = `<p style="color:#fca5a5">${data.message}</p>`; return; }

    const items = data.data;
    resultsEl.innerHTML = items.map(item =>
      item.success
        ? `<div class="bulk-result-item ok">✅ <a href="${item.shortUrl}" target="_blank" style="color:#6ee7b7">${item.shortUrl}</a></div>`
        : `<div class="bulk-result-item fail">❌ ${escapeHtml(item.error)} — ${escapeHtml(String(item.original))}</div>`
    ).join('');
  } catch {
    resultsEl.innerHTML = '<p style="color:#fca5a5">Network error</p>';
  }
}

// ===== DRAG AND DROP =====
document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('dropZone');
  if (!dropZone) return;
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.style.borderColor = 'var(--primary)'; });
  dropZone.addEventListener('dragleave', () => { dropZone.style.borderColor = ''; });
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.style.borderColor = '';
    const file = e.dataTransfer.files[0];
    if (file) {
      csvFileData = file;
      document.getElementById('csvFileName').textContent = `📄 ${file.name}`;
    }
  });

  // Set min expiry date
  const expiryInput = document.getElementById('modalExpiry');
  if (expiryInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expiryInput.min = tomorrow.toISOString().slice(0, 10);
  }
});

// ===== TOAST NOTIFICATION =====
function showToast(msg, type = 'success') {
  const existing = document.getElementById('toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.textContent = msg;
  Object.assign(toast.style, {
    position: 'fixed', bottom: '24px', right: '24px',
    background: type === 'error' ? 'rgba(239,68,68,0.9)' : 'rgba(16,185,129,0.9)',
    color: 'white', padding: '12px 20px', borderRadius: '10px',
    fontSize: '0.9rem', fontWeight: '600', zIndex: '9999',
    animation: 'fadeInUp 0.3s ease', boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
    fontFamily: 'Inter, sans-serif',
  });
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ===== HELPERS =====
function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function getDomain(url) {
  try { return new URL(url).hostname; } catch { return ''; }
}
