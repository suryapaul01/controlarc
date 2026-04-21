/**
 * ControlArc — Options Page Script
 */

import {
  browserAPI,
  storageGet,
  storageSet,
  storageSyncGet,
  storageSyncSet,
  hasPrivacyAPI,
  hasContentSettingsAPI,
  getPrivacySetting,
  setPrivacySetting,
  getContentSetting,
  setContentSetting,
  calculatePrivacyScore,
  openSettingsPage,
} from './utils/helpers.js';

// ─── Toggle Definitions (same as popup) ─────────────────────────────────────

const PRIVACY_TOGGLES = [
  {
    id: 'blockThirdPartyCookies',
    icon: '🚫',
    label: 'Block Third-Party Cookies',
    desc: 'Prevents cross-site tracking via cookies',
    riskLabel: 'Third-party cookies enable tracking across websites',
    isPrivacyRisk: true,
    get: () => hasPrivacyAPI() ? getPrivacySetting(browserAPI.privacy.websites.thirdPartyCookiesAllowed).then(v => v === false) : null,
    set: async (on) => hasPrivacyAPI() ? setPrivacySetting(browserAPI.privacy.websites.thirdPartyCookiesAllowed, !on) : false,
  },
  {
    id: 'doNotTrack',
    icon: '🕵️',
    label: 'Do Not Track',
    desc: 'Sends a DNT header to websites',
    riskLabel: null,
    isPrivacyRisk: false,
    get: () => hasPrivacyAPI() ? getPrivacySetting(browserAPI.privacy.websites.doNotTrackEnabled) : null,
    set: async (on) => hasPrivacyAPI() ? setPrivacySetting(browserAPI.privacy.websites.doNotTrackEnabled, on) : false,
  },
  {
    id: 'savePasswords',
    icon: '💾',
    label: 'Save Passwords',
    desc: 'Allow browser to offer saving passwords',
    isPrivacyRisk: false,
    get: () => hasPrivacyAPI() ? getPrivacySetting(browserAPI.privacy.services.passwordSavingEnabled) : null,
    set: async (on) => hasPrivacyAPI() ? setPrivacySetting(browserAPI.privacy.services.passwordSavingEnabled, on) : false,
  },
  {
    id: 'autofill',
    icon: '🔄',
    label: 'Autofill Forms',
    desc: 'Auto-complete forms with saved data',
    isPrivacyRisk: false,
    get: () => hasPrivacyAPI() ? getPrivacySetting(browserAPI.privacy.services.autofillEnabled) : null,
    set: async (on) => hasPrivacyAPI() ? setPrivacySetting(browserAPI.privacy.services.autofillEnabled, on) : false,
  },
  {
    id: 'blockLocation',
    icon: '📍',
    label: 'Block Location Access',
    desc: 'Prevent websites from accessing your location',
    riskLabel: 'Sites can pinpoint your physical location',
    isPrivacyRisk: true,
    get: async () => hasContentSettingsAPI() ? (await getContentSetting('location')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI() ? setContentSetting('location', on ? 'block' : 'ask') : false,
  },
  {
    id: 'blockMicrophone',
    icon: '🎤',
    label: 'Block Microphone Access',
    desc: 'Prevent websites from using your microphone',
    riskLabel: 'Sites may access your microphone without notice',
    isPrivacyRisk: true,
    get: async () => hasContentSettingsAPI() ? (await getContentSetting('microphone')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI() ? setContentSetting('microphone', on ? 'block' : 'ask') : false,
  },
  {
    id: 'blockCamera',
    icon: '📷',
    label: 'Block Camera Access',
    desc: 'Prevent websites from using your camera',
    riskLabel: 'Sites may access your camera without notice',
    isPrivacyRisk: true,
    get: async () => hasContentSettingsAPI() ? (await getContentSetting('camera')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI() ? setContentSetting('camera', on ? 'block' : 'ask') : false,
  },
  {
    id: 'blockNotifications',
    icon: '🔔',
    label: 'Block Notifications',
    desc: 'Prevent websites from showing notifications',
    isPrivacyRisk: false,
    get: async () => hasContentSettingsAPI() ? (await getContentSetting('notifications')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI() ? setContentSetting('notifications', on ? 'block' : 'ask') : false,
  },
];

const NETWORK_TOGGLES = [
  {
    id: 'webRTCProtection',
    icon: '🌐',
    label: 'WebRTC IP Leak Protection',
    desc: 'Prevents your real IP from leaking via WebRTC',
    riskLabel: 'Your IP address may be exposed via WebRTC',
    isPrivacyRisk: true,
    get: async () => {
      if (!hasPrivacyAPI()) return null;
      const val = await getPrivacySetting(browserAPI.privacy.network.webRTCIPHandlingPolicy);
      return val === 'disable_non_proxied_udp' || val === 'default_public_interface_only';
    },
    set: async (on) => hasPrivacyAPI() ? setPrivacySetting(browserAPI.privacy.network.webRTCIPHandlingPolicy, on ? 'disable_non_proxied_udp' : 'default') : false,
  },
  {
    id: 'blockImages',
    icon: '🖼️',
    label: 'Block Images (Data Saver)',
    desc: 'Block image loading to save bandwidth and speed up browsing',
    isPrivacyRisk: false,
    get: async () => hasContentSettingsAPI() ? (await getContentSetting('images')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI() ? setContentSetting('images', on ? 'block' : 'allow') : false,
  },
];

const ALL_TOGGLES = [...PRIVACY_TOGGLES, ...NETWORK_TOGGLES];

const ADVANCED_LINKS = [
  { icon: '🔐', label: 'Manage Certificates', tooltip: 'View and manage SSL/TLS certificates', url: 'chrome://settings/certificates' },
  { icon: '🧩', label: 'Manage Extensions', tooltip: 'Enable, disable, or remove extensions', url: 'chrome://extensions' },
  { icon: '🌍', label: 'Language & Region', tooltip: 'Change browser language settings', url: 'chrome://settings/languages' },
  { icon: '🔁', label: 'Startup Pages', tooltip: 'Set pages to open on browser start', url: 'chrome://settings/onStartup' },
  { icon: '🛡️', label: 'Safety Check', tooltip: 'Run browser safety diagnostics', url: 'chrome://settings/safetyCheck' },
  { icon: '🔧', label: 'System Proxy', tooltip: 'Configure system-level proxy settings', url: 'chrome://settings/system' },
  { icon: '🚩', label: 'Experimental Flags', tooltip: 'Enable experimental browser features', url: 'chrome://flags' },
  { icon: '🍪', label: 'Cookies & Data', tooltip: 'Manage cookies and stored site data', url: 'chrome://settings/cookies' },
  { icon: '🌐', label: 'Site Permissions', tooltip: 'Full site permissions control panel', url: 'chrome://settings/content' },
  { icon: '🔒', label: 'Security Settings', tooltip: 'HTTPS and security preferences', url: 'chrome://settings/security' },
];

// ─── State ───────────────────────────────────────────────────────────────────

const state = {
  toggleStates: {},
};

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  await loadTheme();
  setupSidebarNav();
  renderPrivacySettings();
  renderNetworkSettings();
  renderAdvancedLinks();
  setupAppearance();
  setupClearData();
  setupModal();
  await loadAllToggleStates();
  updatePrivacyScore();
  fetchCurrentIP();
}

// ─── Theme ───────────────────────────────────────────────────────────────────

async function loadTheme() {
  const theme = await storageGet('theme') || 'dark';
  const size = await storageGet('fontSize') || 'medium';
  applyTheme(theme);
  applyFontSize(size);
}

function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
}

function applyFontSize(size) {
  const map = { small: '13px', medium: '15px', large: '17px' };
  document.documentElement.style.fontSize = map[size] || '15px';
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === size);
  });
}

// ─── Sidebar Nav ─────────────────────────────────────────────────────────────

function setupSidebarNav() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
      link.classList.add('active');
      document.getElementById(section)?.classList.add('active');

      if (section === 'network') fetchCurrentIP();
    });
  });
}

// ─── Render Settings ─────────────────────────────────────────────────────────

function createSettingItem(toggle) {
  const item = document.createElement('div');
  item.className = 'setting-item';
  item.dataset.id = toggle.id;
  item.innerHTML = `
    <div class="setting-item__left">
      <span class="setting-item__icon">${toggle.icon}</span>
      <div class="setting-item__info">
        <span class="setting-item__label">${toggle.label}</span>
        <span class="setting-item__desc">${toggle.desc || ''}</span>
        ${toggle.isPrivacyRisk && toggle.riskLabel ? `<span class="setting-item__warn">⚠️ ${toggle.riskLabel}</span>` : ''}
      </div>
    </div>
    <label class="toggle">
      <input type="checkbox" data-toggle-id="${toggle.id}" />
      <span class="toggle__slider"></span>
    </label>
  `;

  const checkbox = item.querySelector('input');
  checkbox.addEventListener('change', async () => {
    const on = checkbox.checked;
    const ok = await toggle.set(on);
    if (ok === false) {
      checkbox.checked = !on;
      showToast('❌ API not available in this browser', 'error');
    } else {
      state.toggleStates[toggle.id] = on;
      updatePrivacyScore();
      showToast('✅ Setting updated', 'success');
    }
  });

  return item;
}

function renderPrivacySettings() {
  const list = document.getElementById('opt-privacy-list');
  PRIVACY_TOGGLES.forEach(t => list.appendChild(createSettingItem(t)));

  document.getElementById('opt-max-privacy').addEventListener('click', async () => {
    const privacyOnes = PRIVACY_TOGGLES.filter(t => t.isPrivacyRisk);
    await Promise.all(privacyOnes.map(async t => {
      try {
        await t.set(true);
        state.toggleStates[t.id] = true;
        const cb = document.querySelector(`[data-toggle-id="${t.id}"]`);
        if (cb) cb.checked = true;
      } catch { /* ignore */ }
    }));
    updatePrivacyScore();
    showToast('🛡️ Max privacy mode activated!', 'success');
  });
}

function renderNetworkSettings() {
  const list = document.getElementById('opt-network-list');
  NETWORK_TOGGLES.forEach(t => list.appendChild(createSettingItem(t)));
}

function renderAdvancedLinks() {
  const grid = document.getElementById('opt-adv-links');
  ADVANCED_LINKS.forEach(link => {
    const card = document.createElement('div');
    card.className = 'adv-card';
    card.innerHTML = `
      <div class="adv-card__left">
        <span class="adv-card__icon">${link.icon}</span>
        <div>
          <div class="adv-card__label">${link.label}</div>
          <div class="adv-card__tooltip">${link.tooltip}</div>
        </div>
      </div>
      <span class="adv-card__arrow">→</span>
    `;
    card.addEventListener('click', () => openSettingsPage(link.url));
    grid.appendChild(card);
  });
}

// ─── Load States ─────────────────────────────────────────────────────────────

async function loadAllToggleStates() {
  await Promise.all(ALL_TOGGLES.map(async (toggle) => {
    try {
      const val = await toggle.get();
      state.toggleStates[toggle.id] = val ?? false;
      const cb = document.querySelector(`[data-toggle-id="${toggle.id}"]`);
      if (cb) {
        cb.checked = val ?? false;
        if (val === null) {
          cb.closest('.setting-item')?.classList.add('setting-item--unavailable');
          cb.disabled = true;
        }
      }
    } catch {
      state.toggleStates[toggle.id] = false;
    }
  }));
}

// ─── Privacy Score ───────────────────────────────────────────────────────────

function updatePrivacyScore() {
  const score = calculatePrivacyScore(state.toggleStates);
  const arcEl = document.getElementById('opt-score-arc');
  const valueEl = document.getElementById('opt-score-value');
  const labelEl = document.getElementById('opt-score-label');

  const circumference = 314;
  arcEl.style.strokeDashoffset = circumference - (score / 100) * circumference;
  valueEl.textContent = score;

  if (score >= 71) {
    arcEl.style.stroke = '#00e59b';
    labelEl.textContent = 'Strong Privacy';
    labelEl.style.color = '#00e59b';
  } else if (score >= 41) {
    arcEl.style.stroke = '#ffb347';
    labelEl.textContent = 'Moderate Privacy';
    labelEl.style.color = '#ffb347';
  } else {
    arcEl.style.stroke = '#ff5c7a';
    labelEl.textContent = 'Weak Privacy';
    labelEl.style.color = '#ff5c7a';
  }
}

// ─── Appearance ──────────────────────────────────────────────────────────────

function setupAppearance() {
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const theme = btn.dataset.theme;
      applyTheme(theme);
      await storageSet('theme', theme);
    });
  });

  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const size = btn.dataset.size;
      applyFontSize(size);
      await storageSet('fontSize', size);
    });
  });
}

// ─── IP ──────────────────────────────────────────────────────────────────────

async function fetchCurrentIP() {
  const el = document.getElementById('opt-ip');
  if (!el) return;
  try {
    const res = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    el.textContent = data.ip || 'Unknown';
  } catch {
    el.textContent = 'Unavailable';
  }
}

// ─── Clear Data ──────────────────────────────────────────────────────────────

function setupClearData() {
  document.querySelectorAll('.clear-action-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type;
      const labels = {
        cookies: 'cookies', cache: 'cache', history: 'browsing history',
        passwords: 'saved passwords', autofill: 'autofill data', all: 'ALL browsing data',
      };
      confirmAction(
        `Clear ${labels[type] || type}`,
        `Are you sure you want to clear your ${labels[type]}? This cannot be undone.`,
        () => executeClear(type)
      );
    });
  });
}

async function executeClear(type) {
  const since = parseInt(document.getElementById('opt-time-range').value) || 0;
  const timeRange = since ? Date.now() - since : 0;
  const dataMap = {
    cookies: { cookies: true },
    cache: { cache: true },
    history: { history: true },
    passwords: { passwords: true },
    autofill: { formData: true },
    all: { cookies: true, cache: true, history: true, passwords: true, formData: true, downloads: true },
  };
  try {
    await browserAPI.browsingData.remove({ since: timeRange }, dataMap[type] || {});
    showToast(`✅ ${type === 'all' ? 'All data' : type} cleared!`, 'success');
  } catch {
    showToast(`❌ Could not clear ${type}`, 'error');
  }
}

// ─── Modal ───────────────────────────────────────────────────────────────────

let modalCallback = null;
let modalResolve = null;

function setupModal() {
  document.getElementById('opt-modal-cancel').addEventListener('click', () => {
    closeModal();
    if (modalResolve) { modalResolve(); modalResolve = null; }
  });
  document.getElementById('opt-modal-confirm').addEventListener('click', async () => {
    const cb = modalCallback;
    const res = modalResolve;
    closeModal();
    if (cb) await cb();
    if (res) res();
  });
  document.querySelector('#opt-confirm-modal .modal__backdrop').addEventListener('click', () => {
    closeModal();
    if (modalResolve) { modalResolve(); modalResolve = null; }
  });
}

function confirmAction(title, body, callback) {
  return new Promise((resolve) => {
    document.getElementById('opt-modal-title').textContent = title;
    document.getElementById('opt-modal-body').textContent = body;
    modalCallback = callback;
    modalResolve = resolve;
    document.getElementById('opt-confirm-modal').classList.remove('hidden');
  });
}

function closeModal() {
  document.getElementById('opt-confirm-modal').classList.add('hidden');
  modalCallback = null;
}

// ─── Toast (options page) ─────────────────────────────────────────────────────

function showToast(message, type = 'info') {
  const existing = document.getElementById('opt-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'opt-toast';
  toast.style.cssText = `
    position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(16px);
    background:var(--bg-secondary);border:1px solid var(--border);border-radius:20px;
    padding:9px 20px;font-size:13px;font-weight:500;white-space:nowrap;z-index:9999;
    opacity:0;transition:opacity .25s,transform .25s;box-shadow:var(--shadow);
    color:${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--accent)'};
    border-color:${type === 'success' ? 'rgba(0,229,155,0.3)' : type === 'error' ? 'rgba(255,92,122,0.3)' : 'var(--border-accent)'};
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ─── Boot ────────────────────────────────────────────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
