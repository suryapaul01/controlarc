/**
 * ControlArc — Popup Script
 * Cross-browser compatible (Chrome, Edge, Firefox, Safari)
 */

import {
  browserAPI,
  showToast,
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
  getActiveTab,
} from './utils/helpers.js';

// ─── Toggle Definitions ─────────────────────────────────────────────────────

const PRIVACY_TOGGLES = [
  {
    id: 'blockThirdPartyCookies',
    icon: '🚫',
    label: '3rd-Party Cookies',
    riskLabel: 'Reduces tracking protection',
    isPrivacyRisk: true,
    get: () => hasPrivacyAPI()
      ? getPrivacySetting(browserAPI.privacy.websites.thirdPartyCookiesAllowed).then(v => v === false)
      : null,
    set: async (on) => hasPrivacyAPI()
      ? setPrivacySetting(browserAPI.privacy.websites.thirdPartyCookiesAllowed, !on)
      : false,
  },
  {
    id: 'doNotTrack',
    icon: '🕵️',
    label: 'Do Not Track',
    riskLabel: null,
    isPrivacyRisk: false,
    get: () => hasPrivacyAPI()
      ? getPrivacySetting(browserAPI.privacy.websites.doNotTrackEnabled)
      : null,
    set: async (on) => hasPrivacyAPI()
      ? setPrivacySetting(browserAPI.privacy.websites.doNotTrackEnabled, on)
      : false,
  },
  {
    id: 'savePasswords',
    icon: '💾',
    label: 'Save Passwords',
    riskLabel: null,
    isPrivacyRisk: false,
    get: () => hasPrivacyAPI()
      ? getPrivacySetting(browserAPI.privacy.services.passwordSavingEnabled)
      : null,
    set: async (on) => hasPrivacyAPI()
      ? setPrivacySetting(browserAPI.privacy.services.passwordSavingEnabled, on)
      : false,
  },
  {
    id: 'autofill',
    icon: '🔄',
    label: 'Autofill Forms',
    riskLabel: null,
    isPrivacyRisk: false,
    get: () => hasPrivacyAPI()
      ? getPrivacySetting(browserAPI.privacy.services.autofillEnabled)
      : null,
    set: async (on) => hasPrivacyAPI()
      ? setPrivacySetting(browserAPI.privacy.services.autofillEnabled, on)
      : false,
  },
  {
    id: 'blockLocation',
    icon: '📍',
    label: 'Block Location',
    riskLabel: 'Sites can access your location',
    isPrivacyRisk: true,
    get: async () => hasContentSettingsAPI()
      ? (await getContentSetting('location')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI()
      ? setContentSetting('location', on ? 'block' : 'ask') : false,
  },
  {
    id: 'blockMicrophone',
    icon: '🎤',
    label: 'Block Microphone',
    riskLabel: 'Sites can access your mic',
    isPrivacyRisk: true,
    get: async () => hasContentSettingsAPI()
      ? (await getContentSetting('microphone')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI()
      ? setContentSetting('microphone', on ? 'block' : 'ask') : false,
  },
  {
    id: 'blockCamera',
    icon: '📷',
    label: 'Block Camera',
    riskLabel: 'Sites can access your camera',
    isPrivacyRisk: true,
    get: async () => hasContentSettingsAPI()
      ? (await getContentSetting('camera')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI()
      ? setContentSetting('camera', on ? 'block' : 'ask') : false,
  },
  {
    id: 'blockNotifications',
    icon: '🔔',
    label: 'Block Notifications',
    riskLabel: null,
    isPrivacyRisk: false,
    get: async () => hasContentSettingsAPI()
      ? (await getContentSetting('notifications')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI()
      ? setContentSetting('notifications', on ? 'block' : 'ask') : false,
  },
];

const NETWORK_TOGGLES = [
  {
    id: 'webRTCProtection',
    icon: '🌐',
    label: 'WebRTC Protection',
    riskLabel: 'IP may leak via WebRTC',
    isPrivacyRisk: true,
    get: async () => {
      if (!hasPrivacyAPI()) return null;
      const val = await getPrivacySetting(browserAPI.privacy.network.webRTCIPHandlingPolicy);
      return val === 'disable_non_proxied_udp' || val === 'default_public_interface_only';
    },
    set: async (on) => hasPrivacyAPI()
      ? setPrivacySetting(browserAPI.privacy.network.webRTCIPHandlingPolicy,
          on ? 'disable_non_proxied_udp' : 'default')
      : false,
  },
  {
    id: 'blockImages',
    icon: '🖼️',
    label: 'Block Images',
    riskLabel: null,
    isPrivacyRisk: false,
    get: async () => hasContentSettingsAPI()
      ? (await getContentSetting('images')) === 'block' : null,
    set: async (on) => hasContentSettingsAPI()
      ? setContentSetting('images', on ? 'block' : 'allow') : false,
  },
];

const ALL_TOGGLES = [...PRIVACY_TOGGLES, ...NETWORK_TOGGLES];

const ADVANCED_LINKS = [
  { icon: '🔐', label: 'Manage Certificates', url: 'chrome://settings/certificates', tooltip: 'View SSL/TLS certificates' },
  { icon: '🧩', label: 'Manage Extensions', url: 'chrome://extensions', tooltip: 'Enable, disable, or remove extensions' },
  { icon: '🌍', label: 'Language & Region', url: 'chrome://settings/languages', tooltip: 'Change browser language' },
  { icon: '🔁', label: 'Startup Pages', url: 'chrome://settings/onStartup', tooltip: 'Set startup pages' },
  { icon: '🛡️', label: 'Safety Check', url: 'chrome://settings/safetyCheck', tooltip: 'Run safety diagnostics' },
  { icon: '🔧', label: 'System Proxy', url: 'chrome://settings/system', tooltip: 'Configure proxy settings' },
  { icon: '🚩', label: 'Experimental Flags', url: 'chrome://flags', tooltip: 'Enable experimental features' },
  { icon: '🍪', label: 'Cookies & Data', url: 'chrome://settings/cookies', tooltip: 'Manage cookies and site data' },
  { icon: '🌐', label: 'Site Permissions', url: 'chrome://settings/content', tooltip: 'Full permissions panel' },
  { icon: '🔒', label: 'Security Settings', url: 'chrome://settings/security', tooltip: 'HTTPS and security' },
];

// ─── App State ───────────────────────────────────────────────────────────────

const state = {
  toggleStates: {},
  pinnedIds: [],
  currentTheme: 'dark',
  currentFontSize: 'medium',
  // Smart action toggle modes
  goPrivateActive: false,
  boostSpeedActive: false,
  // Snapshot of states before modes were activated
  beforeGoPrivate: null,
  beforeBoostSpeed: null,
};

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  const onboarded = await storageGet('onboarded');
  if (!onboarded) {
    showOnboarding();
    return;
  }
  showApp();
  await Promise.all([loadTheme(), loadPinned(), loadSmartModes()]);
  renderPrivacyToggles();
  renderNetworkToggles();
  renderAdvancedLinks();
  setupTabs();
  setupSearch();
  setupSmartActions();
  setupMaxPrivacy();
  setupAppearance();
  setupClearData();
  setupNotifications();
  setupZoomControl();
  setupModal();
  setupScopeSelector();
  setupNetworkLinks();
  await loadAllToggleStates();
  updatePrivacyScore();
  fetchCurrentIP();
  setupKeyboardShortcut();
  renderPinnedFavorites();
  updateSmartBtnVisuals();
}

// ─── Onboarding ──────────────────────────────────────────────────────────────

function showOnboarding() {
  document.getElementById('onboarding').classList.remove('hidden');
  let slide = 0;
  const slides = document.querySelectorAll('.onboarding__slide');
  const dots = document.querySelectorAll('.onboarding__dot');
  const nextBtn = document.getElementById('onboarding-next');

  nextBtn.addEventListener('click', async () => {
    slide++;
    if (slide >= slides.length) {
      await storageSet('onboarded', true);
      document.getElementById('onboarding').classList.add('hidden');
      showApp();
      init();
      return;
    }
    slides.forEach((s, i) => s.classList.toggle('active', i === slide));
    dots.forEach((d, i) => d.classList.toggle('active', i === slide));
    nextBtn.textContent = slide === slides.length - 1 ? 'Get Started →' : 'Next →';
  });
}

function showApp() {
  document.getElementById('app').classList.remove('hidden');
}

// ─── Theme ───────────────────────────────────────────────────────────────────

async function loadTheme() {
  const theme = await storageGet('theme') || 'dark';
  const size = await storageGet('fontSize') || 'medium';
  applyTheme(theme);
  applyFontSize(size);
  state.currentTheme = theme;
  state.currentFontSize = size;
}

function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
}

function applyFontSize(size) {
  const map = { small: '12px', medium: '14px', large: '16px' };
  document.documentElement.style.fontSize = map[size] || '14px';
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === size);
  });
}

// ─── Smart Mode Persistence ──────────────────────────────────────────────────

async function loadSmartModes() {
  state.goPrivateActive = (await storageGet('goPrivateActive')) || false;
  state.boostSpeedActive = (await storageGet('boostSpeedActive')) || false;
  state.beforeGoPrivate = (await storageGet('beforeGoPrivate')) || null;
  state.beforeBoostSpeed = (await storageGet('beforeBoostSpeed')) || null;
}

function updateSmartBtnVisuals() {
  const goPrivateBtn = document.querySelector('[data-action="go-private"]');
  const boostBtn = document.querySelector('[data-action="boost-perf"]');

  if (goPrivateBtn) goPrivateBtn.classList.toggle('active', state.goPrivateActive);
  if (boostBtn) boostBtn.classList.toggle('active', state.boostSpeedActive);
}

// ─── Render Toggles ──────────────────────────────────────────────────────────

function createToggleCard(toggle) {
  const card = document.createElement('div');
  card.className = 'toggle-card';
  card.dataset.id = toggle.id;
  card.dataset.label = toggle.label.toLowerCase();
  const isPinned = state.pinnedIds.includes(toggle.id);

  card.innerHTML = `
    <div class="toggle-card__top">
      <div class="toggle-card__icon-wrap">
        <span class="toggle-card__icon">${toggle.icon}</span>
        ${toggle.isPrivacyRisk ? `<span class="toggle-card__warn" title="${toggle.riskLabel || ''}">⚠️</span>` : ''}
      </div>
      <span class="toggle-card__pin ${isPinned ? 'pinned' : ''}" data-pin="${toggle.id}" title="Pin to favorites">📌</span>
    </div>
    <div class="toggle-card__label">${toggle.label}</div>
    <div class="toggle-card__bottom">
      <span class="toggle-card__status toggle-card__status--off">Off</span>
      <label class="toggle">
        <input type="checkbox" data-toggle-id="${toggle.id}" />
        <span class="toggle__slider"></span>
      </label>
    </div>
  `;

  const checkbox = card.querySelector('input[type=checkbox]');
  checkbox.addEventListener('change', async () => {
    const on = checkbox.checked;
    const ok = await toggle.set(on);
    if (ok === false) {
      checkbox.checked = !on;
      showToast('❌ API unavailable — open browser settings manually', 'error');
    } else {
      state.toggleStates[toggle.id] = on;
      updateCardStatus(card, on);
      updatePrivacyScore();
      showToast(`✅ ${toggle.label} ${on ? 'enabled' : 'disabled'}`, 'success');
      renderPinnedFavorites();
    }
  });

  card.querySelector('.toggle-card__pin').addEventListener('click', (e) => {
    e.stopPropagation();
    togglePin(toggle.id);
    card.querySelector('.toggle-card__pin').classList.toggle('pinned', state.pinnedIds.includes(toggle.id));
    renderPinnedFavorites();
  });

  return card;
}

function updateCardStatus(card, on) {
  const status = card.querySelector('.toggle-card__status');
  if (status) {
    status.textContent = on ? 'On' : 'Off';
    status.className = `toggle-card__status toggle-card__status--${on ? 'on' : 'off'}`;
  }
  const cb = card.querySelector('input[type=checkbox]');
  if (cb) cb.checked = on;
  card.classList.toggle('is-on', on);
}

function renderPrivacyToggles() {
  const grid = document.getElementById('privacy-toggles');
  grid.innerHTML = '';
  PRIVACY_TOGGLES.forEach(toggle => grid.appendChild(createToggleCard(toggle)));
}

function renderNetworkToggles() {
  const grid = document.getElementById('network-toggles');
  grid.innerHTML = '';
  NETWORK_TOGGLES.forEach(toggle => grid.appendChild(createToggleCard(toggle)));
}

function renderAdvancedLinks() {
  const grid = document.getElementById('advanced-links');
  grid.innerHTML = '';
  ADVANCED_LINKS.forEach(link => {
    const el = document.createElement('div');
    el.className = 'adv-link';
    el.title = link.tooltip;
    el.innerHTML = `
      <div class="adv-link__left">
        <span class="adv-link__icon">${link.icon}</span>
        <span class="adv-link__label">${link.label}</span>
      </div>
      <span class="adv-link__arrow">→</span>
    `;
    el.addEventListener('click', () => openSettingsPage(link.url));
    grid.appendChild(el);
  });
}

// ─── Load Toggle States ──────────────────────────────────────────────────────

async function loadAllToggleStates() {
  await Promise.all(ALL_TOGGLES.map(async (toggle) => {
    try {
      const val = await toggle.get();
      state.toggleStates[toggle.id] = val ?? false;
      const card = document.querySelector(`[data-id="${toggle.id}"]`);
      if (card) {
        updateCardStatus(card, val ?? false);
        if (val === null) card.classList.add('toggle-card--unavailable');
      }
    } catch {
      state.toggleStates[toggle.id] = false;
    }
  }));
}

// ─── Privacy Score ───────────────────────────────────────────────────────────

function updatePrivacyScore() {
  const score = calculatePrivacyScore(state.toggleStates);
  const arcEl = document.getElementById('score-arc');
  const valueEl = document.getElementById('score-value');
  const labelEl = document.getElementById('score-label');
  const subEl = document.getElementById('score-sub');
  const barEl = document.getElementById('score-bar');

  const circumference = 151;
  const offset = circumference - (score / 100) * circumference;
  if (arcEl) arcEl.style.strokeDashoffset = offset;
  if (valueEl) valueEl.textContent = score;
  if (barEl) barEl.style.width = `${score}%`;

  if (score >= 71) {
    if (arcEl) arcEl.style.stroke = '#00e59b';
    if (labelEl) labelEl.textContent = 'Privacy Score — Strong';
    if (subEl) { subEl.textContent = 'Great! Your privacy is well protected.'; subEl.style.color = '#00e59b'; }
  } else if (score >= 41) {
    if (arcEl) arcEl.style.stroke = '#ffb347';
    if (labelEl) labelEl.textContent = 'Privacy Score — Moderate';
    if (subEl) { subEl.textContent = 'Some risks detected. Enable more toggles.'; subEl.style.color = '#ffb347'; }
  } else {
    if (arcEl) arcEl.style.stroke = '#ff5272';
    if (labelEl) labelEl.textContent = 'Privacy Score — Weak';
    if (subEl) { subEl.textContent = 'Multiple privacy risks are active!'; subEl.style.color = '#ff5272'; }
  }

  try { browserAPI.runtime.sendMessage({ type: 'updateBadge', score }); } catch { /* ignore */ }
}

// ─── Tabs ────────────────────────────────────────────────────────────────────

function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.tab-panel');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`panel-${tab.dataset.tab}`)?.classList.add('active');
      if (tab.dataset.tab === 'notifications') loadNotificationSites();
      if (tab.dataset.tab === 'site') loadSitePanel();
    });
  });
}

// ─── Scope Selector (All Sites vs This Tab) ──────────────────────────────────

async function setupScopeSelector() {
  const scopeTabs = document.querySelectorAll('.scope-tab');
  const siteSection = document.getElementById('site-section');
  const globalSection = document.getElementById('global-privacy-section');

  scopeTabs.forEach(tab => {
    tab.addEventListener('click', async () => {
      scopeTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const scope = tab.dataset.scope;

      if (scope === 'site') {
        siteSection.classList.remove('hidden');
        globalSection.style.display = 'none';
        await loadSiteSection();
      } else {
        siteSection.classList.add('hidden');
        globalSection.style.display = '';
      }
    });
  });
}

async function loadSiteSection() {
  const tab = await getActiveTab();
  const siteSection = document.getElementById('site-section');

  if (!tab || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('about:')) {
    siteSection.innerHTML = '<p class="empty-state" style="padding:12px">Not available on this page.</p>';
    return;
  }

  try {
    const url = new URL(tab.url);
    const domain = url.hostname;
    document.getElementById('site-domain').textContent = domain;
    const favicon = document.getElementById('site-favicon');
    favicon.src = `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;
    favicon.onerror = () => { favicon.style.display = 'none'; };

    const overridesEl = document.getElementById('site-overrides');
    overridesEl.innerHTML = '';

    const settingTypes = [
      { id: 'cookies', label: '🍪 Cookies' },
      { id: 'camera', label: '📷 Camera' },
      { id: 'microphone', label: '🎤 Mic' },
      { id: 'location', label: '📍 Location' },
      { id: 'notifications', label: '🔔 Notifs' },
      { id: 'javascript', label: '⚙️ JS' },
      { id: 'images', label: '🖼️ Images' },
    ];

    for (const s of settingTypes) {
      const btn = document.createElement('button');
      btn.className = 'site-override-btn';

      let blocked = false;
      try {
        if (hasContentSettingsAPI() && browserAPI.contentSettings[s.id]) {
          const result = await new Promise(res => {
            browserAPI.contentSettings[s.id].get({ primaryUrl: tab.url }, (d) => res(d?.setting));
          });
          blocked = result === 'block';
        }
      } catch { /* ignore */ }

      btn.textContent = `${blocked ? '🚫' : '✅'} ${s.label}`;
      btn.classList.toggle('active', blocked);

      btn.addEventListener('click', async () => {
        const nowBlocked = btn.classList.contains('active');
        try {
          if (!hasContentSettingsAPI() || !browserAPI.contentSettings[s.id]) {
            showToast('❌ Not available in this browser', 'error');
            return;
          }
          const pattern = `${url.protocol}//${url.hostname}/*`;
          await new Promise((res, rej) => {
            browserAPI.contentSettings[s.id].set({
              primaryPattern: pattern,
              setting: nowBlocked ? 'allow' : 'block',
            }, () => {
              if (browserAPI.runtime.lastError) rej(browserAPI.runtime.lastError);
              else res();
            });
          });
          btn.classList.toggle('active', !nowBlocked);
          btn.textContent = `${!nowBlocked ? '🚫' : '✅'} ${s.label}`;
          showToast(`✅ ${s.label} ${!nowBlocked ? 'blocked' : 'allowed'} for ${domain}`, 'success');
        } catch {
          showToast('❌ Could not change site permission', 'error');
        }
      });
      overridesEl.appendChild(btn);
    }
  } catch {
    siteSection.innerHTML = '<p class="empty-state" style="padding:12px">Could not read current tab.</p>';
  }
}

// ─── Site Panel (per-tab permissions) ───────────────────────────────────────

const SITE_PERMISSIONS = [
  {
    id: 'camera', icon: '📷', name: 'Camera',
    desc: 'Access device camera', states: ['allow', 'block', 'ask'],
  },
  {
    id: 'microphone', icon: '🎤', name: 'Microphone',
    desc: 'Access microphone input', states: ['allow', 'block', 'ask'],
  },
  {
    id: 'location', icon: '📍', name: 'Location',
    desc: 'Access your GPS location', states: ['allow', 'block', 'ask'],
  },
  {
    id: 'notifications', icon: '🔔', name: 'Notifications',
    desc: 'Send push notifications', states: ['allow', 'block', 'ask'],
  },
  {
    id: 'javascript', icon: '⚙️', name: 'JavaScript',
    desc: 'Execute scripts on page', states: ['allow', 'block'],
  },
  {
    id: 'images', icon: '🖼️', name: 'Images',
    desc: 'Load images on the page', states: ['allow', 'block'],
  },
  {
    id: 'cookies', icon: '🍪', name: 'Cookies',
    desc: 'Store cookies locally', states: ['allow', 'block', 'session_only'],
  },
  {
    id: 'popups', icon: '🪟', name: 'Popups',
    desc: 'Open new popup windows', states: ['allow', 'block'],
  },
];

const STATE_LABELS = {
  allow: { label: '✓ Allow', cls: 'active-allow' },
  block: { label: '✕ Block', cls: 'active-block' },
  ask: { label: '? Ask', cls: 'active-ask' },
  session_only: { label: '⏱ Session', cls: 'active-ask' },
};

const BADGE_CLASS = {
  allow: 'allowed',
  block: 'blocked',
  ask: 'ask',
  session_only: 'ask',
};

let siteLoaded = false;

async function loadSitePanel() {
  const content = document.getElementById('site-panel-content');
  content.innerHTML = `<div class="site-unavailable"><div class="site-unavailable__icon">⏳</div><div class="site-unavailable__title">Loading…</div></div>`;

  let tab;
  try { tab = await getActiveTab(); } catch { tab = null; }

  if (!tab || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('about:') || tab.url.startsWith('edge://') || tab.url.startsWith('moz-extension://')) {
    content.innerHTML = `
      <div class="site-unavailable">
        <div class="site-unavailable__icon">🚫</div>
        <div class="site-unavailable__title">Not Available Here</div>
        <div class="site-unavailable__text">Site settings are only available on regular web pages, not browser system pages.</div>
      </div>`;
    return;
  }

  let url;
  try { url = new URL(tab.url); } catch {
    content.innerHTML = `<div class="site-unavailable"><div class="site-unavailable__icon">❌</div><div class="site-unavailable__title">Invalid URL</div></div>`;
    return;
  }

  const domain = url.hostname;
  const isSecure = url.protocol === 'https:';
  const primaryUrl = tab.url;
  const pattern = `${url.protocol}//${url.hostname}/*`;

  // Read all current settings
  const currentSettings = {};
  if (hasContentSettingsAPI()) {
    await Promise.all(SITE_PERMISSIONS.map(async (perm) => {
      try {
        if (!browserAPI.contentSettings[perm.id]) { currentSettings[perm.id] = null; return; }
        const result = await new Promise((res) => {
          browserAPI.contentSettings[perm.id].get({ primaryUrl }, (data) => {
            res(browserAPI.runtime.lastError ? null : (data?.setting ?? 'ask'));
          });
        });
        currentSettings[perm.id] = result;
      } catch { currentSettings[perm.id] = null; }
    }));
  }

  // Count states for summary
  const countBlocked = Object.values(currentSettings).filter(v => v === 'block').length;
  const countAllowed = Object.values(currentSettings).filter(v => v === 'allow').length;
  const countAsk = Object.values(currentSettings).filter(v => v === 'ask' || v === 'session_only').length;

  // Build HTML
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;

  content.innerHTML = `
    <div class="site-panel-header">
      <div class="site-panel-favicon-wrap">
        <div class="site-panel-favicon-bg"></div>
        <img class="site-panel-favicon" src="${faviconUrl}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
        <div class="site-panel-favicon-placeholder" style="display:none">🌐</div>
      </div>
      <div class="site-panel-info">
        <div class="site-panel-domain">${domain}</div>
        <div class="site-panel-url">${url.protocol}//${domain}</div>
        <span class="site-panel-status ${isSecure ? 'site-panel-status--secure' : 'site-panel-status--insecure'}">
          ${isSecure ? '🔒 Secure' : '⚠️ Not Secure'}
        </span>
      </div>
      <button class="site-panel-reset" id="site-reset-btn" title="Reset all overrides for this site">↺ Reset</button>
    </div>
    ${hasContentSettingsAPI() ? `
    <div class="site-summary">
      <div class="site-summary__chip">
        <div class="site-summary__count site-summary__count--blocked">${countBlocked}</div>
        <div class="site-summary__label">Blocked</div>
      </div>
      <div class="site-summary__chip">
        <div class="site-summary__count site-summary__count--allowed">${countAllowed}</div>
        <div class="site-summary__label">Allowed</div>
      </div>
      <div class="site-summary__chip">
        <div class="site-summary__count site-summary__count--ask">${countAsk}</div>
        <div class="site-summary__label">Default</div>
      </div>
    </div>
    <div class="perm-grid" id="perm-grid"></div>
    ` : `<div class="site-unavailable"><div class="site-unavailable__icon">⚠️</div><div class="site-unavailable__title">API Unavailable</div><div class="site-unavailable__text">Content settings API is not available in this browser or context.</div></div>`}
  `;

  if (!hasContentSettingsAPI()) return;

  // Reset button
  document.getElementById('site-reset-btn')?.addEventListener('click', () => {
    confirmAction('Reset Site Overrides', `Remove all custom settings for ${domain}?`, async () => {
      await Promise.all(SITE_PERMISSIONS.map(async (perm) => {
        try {
          if (!browserAPI.contentSettings[perm.id]) return;
          await new Promise((res) => {
            browserAPI.contentSettings[perm.id].clear({ scope: 'regular' }, () => res());
          });
        } catch { /* ignore */ }
      }));
      siteLoaded = false;
      await loadSitePanel();
      showToast('✅ Site overrides cleared', 'success');
    });
  });

  // Render permission cards
  const grid = document.getElementById('perm-grid');
  if (!grid) return;

  SITE_PERMISSIONS.forEach((perm) => {
    const current = currentSettings[perm.id];
    const isUnavailable = current === null;
    const badgeCls = isUnavailable ? 'ask' : (BADGE_CLASS[current] || 'ask');
    const badgeText = isUnavailable ? 'N/A' : (current === 'session_only' ? 'Session' : (current || 'ask'));

    const card = document.createElement('div');
    card.className = `perm-card ${current === 'block' ? 'is-blocked' : current === 'allow' ? 'is-allowed' : ''} ${isUnavailable ? 'perm-card--loading' : ''}`;
    card.dataset.permId = perm.id;

    const actionBtns = perm.states.map(s => {
      const meta = STATE_LABELS[s] || { label: s, cls: '' };
      const isActive = current === s;
      return `<button class="perm-action-btn ${isActive ? meta.cls : ''}" data-perm="${perm.id}" data-state="${s}">${meta.label}</button>`;
    }).join('');

    card.innerHTML = `
      <div class="perm-card__top">
        <span class="perm-card__icon">${perm.icon}</span>
        <span class="perm-card__badge perm-card__badge--${badgeCls}">${badgeText}</span>
      </div>
      <div>
        <div class="perm-card__name">${perm.name}</div>
        <div class="perm-card__desc">${perm.desc}</div>
      </div>
      <div class="perm-card__actions">${actionBtns}</div>
    `;

    // Wire up buttons
    card.querySelectorAll('.perm-action-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!browserAPI.contentSettings[perm.id]) {
          showToast('❌ Not available in this browser', 'error');
          return;
        }
        const newState = btn.dataset.state;
        try {
          await new Promise((res, rej) => {
            browserAPI.contentSettings[perm.id].set(
              { primaryPattern: pattern, setting: newState },
              () => { if (browserAPI.runtime.lastError) rej(browserAPI.runtime.lastError); else res(); }
            );
          });

          // Update card UI
          const allBtns = card.querySelectorAll('.perm-action-btn');
          allBtns.forEach(b => {
            const s = b.dataset.state;
            const m = STATE_LABELS[s];
            b.className = `perm-action-btn ${b.dataset.state === newState ? m.cls : ''}`;
          });
          // Update card state class
          card.classList.remove('is-blocked', 'is-allowed');
          if (newState === 'block') card.classList.add('is-blocked');
          else if (newState === 'allow') card.classList.add('is-allowed');
          // Update badge
          const badge = card.querySelector('.perm-card__badge');
          const newBadgeCls = BADGE_CLASS[newState] || 'ask';
          badge.className = `perm-card__badge perm-card__badge--${newBadgeCls}`;
          badge.textContent = newState === 'session_only' ? 'Session' : newState;

          // Update summary counts
          updateSiteSummary();
          showToast(`✅ ${perm.name} set to ${newState} for ${domain}`, 'success');
        } catch (err) {
          showToast(`❌ Could not change ${perm.name} setting`, 'error');
        }
      });
    });

    grid.appendChild(card);
  });
}

function updateSiteSummary() {
  const cards = document.querySelectorAll('#perm-grid .perm-card');
  let blocked = 0, allowed = 0, ask = 0;
  cards.forEach(card => {
    if (card.classList.contains('is-blocked')) blocked++;
    else if (card.classList.contains('is-allowed')) allowed++;
    else ask++;
  });
  const chips = document.querySelectorAll('.site-summary__count');
  if (chips[0]) chips[0].textContent = blocked;
  if (chips[1]) chips[1].textContent = allowed;
  if (chips[2]) chips[2].textContent = ask;
}

// ─── Search ──────────────────────────────────────────────────────────────────

function setupSearch() {
  const input = document.getElementById('search-input');
  const resultsEl = document.getElementById('search-results');
  const listEl = document.getElementById('search-results-list');
  const noResultsEl = document.getElementById('search-no-results');
  const tabPanels = document.querySelector('.tab-panels');

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    if (!query) {
      resultsEl.classList.add('hidden');
      tabPanels.style.display = '';
      return;
    }
    resultsEl.classList.remove('hidden');
    tabPanels.style.display = 'none';
    listEl.innerHTML = '';
    const matches = [];

    ALL_TOGGLES.forEach(toggle => {
      if (toggle.label.toLowerCase().includes(query) || toggle.id.toLowerCase().includes(query)) {
        matches.push({ type: 'toggle', toggle, highlighted: highlight(toggle.label, query) });
      }
    });
    ADVANCED_LINKS.forEach(link => {
      if (link.label.toLowerCase().includes(query) || link.tooltip.toLowerCase().includes(query)) {
        matches.push({ type: 'link', link, highlighted: highlight(link.label, query) });
      }
    });

    if (matches.length === 0) {
      noResultsEl.classList.remove('hidden');
      return;
    }
    noResultsEl.classList.add('hidden');

    matches.forEach(match => {
      const item = document.createElement('div');
      item.className = 'search-result-item';
      if (match.type === 'toggle') {
        const checked = state.toggleStates[match.toggle.id];
        item.innerHTML = `
          <div class="search-result-item__label">${match.toggle.icon} <span>${match.highlighted}</span></div>
          <label class="toggle">
            <input type="checkbox" ${checked ? 'checked' : ''} />
            <span class="toggle__slider"></span>
          </label>
        `;
        item.querySelector('input').addEventListener('change', async (e) => {
          const on = e.target.checked;
          const ok = await match.toggle.set(on);
          if (ok === false) { e.target.checked = !on; showToast('❌ API unavailable', 'error'); }
          else {
            state.toggleStates[match.toggle.id] = on;
            const card = document.querySelector(`[data-id="${match.toggle.id}"]`);
            if (card) updateCardStatus(card, on);
            updatePrivacyScore();
            showToast('✅ Setting updated', 'success');
          }
        });
      } else {
        item.innerHTML = `
          <div class="search-result-item__label">${match.link.icon} <span>${match.highlighted}</span></div>
          <span>→</span>
        `;
        item.addEventListener('click', () => openSettingsPage(match.link.url));
      }
      listEl.appendChild(item);
    });
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      input.dispatchEvent(new Event('input'));
      input.blur();
    }
  });
}

function highlight(text, query) {
  const idx = text.toLowerCase().indexOf(query);
  if (idx === -1) return text;
  return text.slice(0, idx) + `<mark>${text.slice(idx, idx + query.length)}</mark>` + text.slice(idx + query.length);
}

function setupKeyboardShortcut() {
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== document.getElementById('search-input')) {
      e.preventDefault();
      document.getElementById('search-input').focus();
    }
  });
}

// ─── Smart Actions ───────────────────────────────────────────────────────────

function setupSmartActions() {
  document.querySelectorAll('.smart-btn').forEach(btn => {
    btn.addEventListener('click', () => handleSmartAction(btn.dataset.action, btn));
  });
}

async function handleSmartAction(action, btnEl) {
  switch (action) {
    case 'quick-clean':
      await confirmAction('Quick Clean', 'This will clear your cache and cookies. Continue?', async () => {
        try {
          await browserAPI.browsingData.remove({ since: 0 }, { cache: true, cookies: true });
          showToast('🧹 Browser cleaned!', 'success');
        } catch {
          showToast('❌ Clean failed — try manually', 'error');
        }
      });
      break;

    case 'go-private': {
      if (state.goPrivateActive) {
        // Deactivate: restore previous state
        if (state.beforeGoPrivate) {
          await Promise.all(PRIVACY_TOGGLES.map(async (t) => {
            const savedVal = state.beforeGoPrivate[t.id];
            if (savedVal !== undefined) {
              try { await t.set(savedVal); state.toggleStates[t.id] = savedVal; } catch { /* ignore */ }
              const card = document.querySelector(`[data-id="${t.id}"]`);
              if (card) updateCardStatus(card, savedVal);
            }
          }));
        }
        state.goPrivateActive = false;
        await storageSet('goPrivateActive', false);
        updatePrivacyScore();
        btnEl.classList.remove('active');
        showToast('🔓 Private mode off', 'info');
      } else {
        // Save current states and enable all
        state.beforeGoPrivate = { ...state.toggleStates };
        await storageSet('beforeGoPrivate', state.beforeGoPrivate);
        await enableAllPrivacy();
        state.goPrivateActive = true;
        await storageSet('goPrivateActive', true);
        btnEl.classList.add('active');
        showToast('🔒 Private mode activated!', 'success');
      }
      break;
    }

    case 'boost-perf': {
      if (state.boostSpeedActive) {
        // Deactivate
        if (state.beforeBoostSpeed !== null) {
          const wasBlocked = state.beforeBoostSpeed['blockImages'] ?? false;
          await NETWORK_TOGGLES.find(t => t.id === 'blockImages')?.set(wasBlocked).catch(() => {});
          state.toggleStates.blockImages = wasBlocked;
          const imgCard = document.querySelector('[data-id="blockImages"]');
          if (imgCard) updateCardStatus(imgCard, wasBlocked);
        } else {
          await NETWORK_TOGGLES.find(t => t.id === 'blockImages')?.set(false).catch(() => {});
          state.toggleStates.blockImages = false;
          const imgCard = document.querySelector('[data-id="blockImages"]');
          if (imgCard) updateCardStatus(imgCard, false);
        }
        state.boostSpeedActive = false;
        await storageSet('boostSpeedActive', false);
        updatePrivacyScore();
        btnEl.classList.remove('active');
        showToast('⚡ Speed mode off', 'info');
      } else {
        await confirmAction('Boost Speed', 'This will disable images and clear cache. Continue?', async () => {
          state.beforeBoostSpeed = { ...state.toggleStates };
          await storageSet('beforeBoostSpeed', state.beforeBoostSpeed);
          await setContentSetting('images', 'block').catch(() => {});
          await browserAPI.browsingData.remove({ since: 0 }, { cache: true }).catch(() => {});
          state.toggleStates.blockImages = true;
          const imgCard = document.querySelector('[data-id="blockImages"]');
          if (imgCard) updateCardStatus(imgCard, true);
          state.boostSpeedActive = true;
          await storageSet('boostSpeedActive', true);
          updatePrivacyScore();
          btnEl.classList.add('active');
          showToast('⚡ Speed mode activated!', 'success');
        });
      }
      break;
    }

    case 'reset-all':
      await confirmAction('Reset All Settings', 'This resets all ControlArc-managed settings to browser defaults.', async () => {
        await Promise.all(ALL_TOGGLES.map(t => t.set(false).catch(() => {})));
        state.goPrivateActive = false;
        state.boostSpeedActive = false;
        await Promise.all([
          storageSet('goPrivateActive', false),
          storageSet('boostSpeedActive', false),
        ]);
        await loadAllToggleStates();
        updatePrivacyScore();
        updateSmartBtnVisuals();
        showToast('🔄 All settings reset to defaults', 'info');
      });
      break;

    case 'export-settings': {
      const data = JSON.stringify({
        version: '1.0.0',
        exported: new Date().toISOString(),
        toggleStates: state.toggleStates,
        goPrivateActive: state.goPrivateActive,
        boostSpeedActive: state.boostSpeedActive,
      }, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'controlarc-settings.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('📤 Settings exported!', 'success');
      break;
    }
  }
}

async function enableAllPrivacy() {
  const privacyToggles = PRIVACY_TOGGLES.filter(t => t.isPrivacyRisk);
  await Promise.all(privacyToggles.map(async (t) => {
    try {
      await t.set(true);
      state.toggleStates[t.id] = true;
      const card = document.querySelector(`[data-id="${t.id}"]`);
      if (card) updateCardStatus(card, true);
    } catch { /* ignore */ }
  }));
  // Enable WebRTC protection
  try {
    await NETWORK_TOGGLES[0].set(true);
    state.toggleStates.webRTCProtection = true;
    const card = document.querySelector('[data-id="webRTCProtection"]');
    if (card) updateCardStatus(card, true);
  } catch { /* ignore */ }
  updatePrivacyScore();
}

// ─── Max Privacy Button ──────────────────────────────────────────────────────

function setupMaxPrivacy() {
  const btn = document.getElementById('max-privacy-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await enableAllPrivacy();
      await loadAllToggleStates();
      updatePrivacyScore();
      state.goPrivateActive = true;
      await storageSet('goPrivateActive', true);
      updateSmartBtnVisuals();
      showToast('🛡️ Max privacy mode activated!', 'success');
    } catch (err) {
      showToast('⚠️ Some settings could not be applied', 'error');
    } finally {
      btn.disabled = false;
    }
  });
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
  document.querySelector('[data-url="chrome://flags"]')?.addEventListener('click', () => {
    openSettingsPage('chrome://flags');
  });
}

// ─── Zoom ────────────────────────────────────────────────────────────────────

function setupZoomControl() {
  const zoomValue = document.getElementById('zoom-value');
  let currentZoom = 1;

  async function readZoom() {
    try {
      const tab = await getActiveTab();
      if (!tab) return;
      browserAPI.tabs.getZoom(tab.id, (zoom) => {
        currentZoom = zoom;
        zoomValue.textContent = `${Math.round(zoom * 100)}%`;
      });
    } catch { /* ignore */ }
  }
  readZoom();

  document.getElementById('zoom-in')?.addEventListener('click', async () => {
    const tab = await getActiveTab();
    if (!tab) return;
    const z = Math.min(3, currentZoom + 0.1);
    browserAPI.tabs.setZoom(tab.id, z, () => { currentZoom = z; zoomValue.textContent = `${Math.round(z * 100)}%`; });
  });
  document.getElementById('zoom-out')?.addEventListener('click', async () => {
    const tab = await getActiveTab();
    if (!tab) return;
    const z = Math.max(0.25, currentZoom - 0.1);
    browserAPI.tabs.setZoom(tab.id, z, () => { currentZoom = z; zoomValue.textContent = `${Math.round(z * 100)}%`; });
  });
  document.getElementById('zoom-reset')?.addEventListener('click', async () => {
    const tab = await getActiveTab();
    if (!tab) return;
    browserAPI.tabs.setZoom(tab.id, 1, () => { currentZoom = 1; zoomValue.textContent = '100%'; });
  });
}

// ─── Notifications ───────────────────────────────────────────────────────────

async function loadNotificationSites() {
  const list = document.getElementById('notif-sites-list');
  if (!hasContentSettingsAPI()) {
    list.innerHTML = '<p class="empty-state">Not available in this browser.</p>';
    return;
  }
  list.innerHTML = '<p class="empty-state">Loading...</p>';
  try {
    browserAPI.contentSettings.notifications.getResourceIdentifiers((ids) => {
      if (!ids || ids.length === 0) {
        list.innerHTML = '<p class="empty-state">No sites with custom notification settings.</p>';
        return;
      }
      list.innerHTML = '';
      ids.forEach(id => {
        const item = document.createElement('div');
        item.className = 'notif-site-item';
        item.innerHTML = `
          <span class="notif-site-item__origin">${id.id}</span>
          <button class="notif-revoke-btn">Revoke</button>
        `;
        item.querySelector('.notif-revoke-btn').addEventListener('click', () => {
          try {
            browserAPI.contentSettings.notifications.clear({ primaryPattern: `*://${id.id}/*` }, () => {
              item.remove();
              showToast('✅ Permission revoked', 'success');
            });
          } catch {
            showToast('❌ Could not revoke', 'error');
          }
        });
        list.appendChild(item);
      });
    });
  } catch {
    list.innerHTML = '<p class="empty-state">Could not load notification permissions.</p>';
  }
}

function setupNotifications() {
  document.getElementById('block-all-notifs')?.addEventListener('click', async () => {
    await confirmAction('Block All Notifications', 'Block notification permissions for all websites.', async () => {
      await setContentSetting('notifications', 'block');
      state.toggleStates.blockNotifications = true;
      const card = document.querySelector('[data-id="blockNotifications"]');
      if (card) updateCardStatus(card, true);
      showToast('🔔 All notifications blocked', 'success');
      await loadNotificationSites();
    });
  });
}

// ─── Clear Data ──────────────────────────────────────────────────────────────

function setupClearData() {
  document.querySelectorAll('.clear-btn').forEach(btn => {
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
  const since = parseInt(document.getElementById('time-range').value) || 0;
  const opts = { since: since ? Date.now() - since : 0 };
  const dataMap = {
    cookies: { cookies: true },
    cache: { cache: true },
    history: { history: true },
    passwords: { passwords: true },
    autofill: { formData: true },
    all: { cookies: true, cache: true, history: true, passwords: true, formData: true, downloads: true },
  };
  try {
    await browserAPI.browsingData.remove(opts, dataMap[type] || {});
    showToast(`✅ ${type === 'all' ? 'All data' : type} cleared!`, 'success');
  } catch {
    showToast(`❌ Could not clear ${type}`, 'error');
  }
}

// ─── Pinned Favorites ────────────────────────────────────────────────────────

async function loadPinned() {
  state.pinnedIds = await storageGet('pinnedIds') || [];
}

function togglePin(id) {
  const idx = state.pinnedIds.indexOf(id);
  if (idx >= 0) {
    state.pinnedIds.splice(idx, 1);
  } else {
    if (state.pinnedIds.length >= 6) { showToast('ℹ️ Max 6 pinned favorites', 'info'); return; }
    state.pinnedIds.push(id);
  }
  storageSet('pinnedIds', state.pinnedIds);
}

function renderPinnedFavorites() {
  const wrap = document.getElementById('pinned-panel-wrap');
  const list = document.getElementById('pinned-list');

  if (state.pinnedIds.length === 0) {
    if (wrap) wrap.style.display = 'none';
    return;
  }
  if (wrap) wrap.style.display = '';
  list.innerHTML = '';
  state.pinnedIds.forEach(id => {
    const toggle = ALL_TOGGLES.find(t => t.id === id);
    if (!toggle) return;
    const on = state.toggleStates[id];
    const item = document.createElement('div');
    item.className = 'pinned-item';
    item.innerHTML = `
      <span>${toggle.icon} ${toggle.label}</span>
      <label class="toggle" style="transform:scale(0.82);transform-origin:right center">
        <input type="checkbox" ${on ? 'checked' : ''} />
        <span class="toggle__slider"></span>
      </label>
    `;
    item.querySelector('input').addEventListener('change', async (e) => {
      const val = e.target.checked;
      const ok = await toggle.set(val);
      if (ok === false) { e.target.checked = !val; showToast('❌ API unavailable', 'error'); }
      else {
        state.toggleStates[id] = val;
        const card = document.querySelector(`[data-id="${id}"]`);
        if (card) updateCardStatus(card, val);
        updatePrivacyScore();
        showToast('✅ Setting updated', 'success');
      }
    });
    list.appendChild(item);
  });
}

// ─── Network Links ───────────────────────────────────────────────────────────

function setupNetworkLinks() {
  document.querySelectorAll('.link-card[data-url]').forEach(card => {
    card.addEventListener('click', () => openSettingsPage(card.dataset.url));
  });
}

// ─── IP ──────────────────────────────────────────────────────────────────────

async function fetchCurrentIP() {
  try {
    const res = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    document.getElementById('current-ip').textContent = data.ip || 'Unknown';
  } catch {
    document.getElementById('current-ip').textContent = 'Unavailable';
  }
}

// ─── Confirm Modal ───────────────────────────────────────────────────────────

let modalCallback = null;
let modalResolve = null;

function setupModal() {
  document.getElementById('modal-cancel').addEventListener('click', () => {
    closeModal();
    if (modalResolve) { modalResolve(); modalResolve = null; }
  });
  document.getElementById('modal-confirm').addEventListener('click', async () => {
    const cb = modalCallback;
    const res = modalResolve;
    closeModal();
    if (cb) await cb();
    if (res) res();
  });
  document.querySelector('#confirm-modal .modal__backdrop').addEventListener('click', () => {
    closeModal();
    if (modalResolve) { modalResolve(); modalResolve = null; }
  });
}

function confirmAction(title, body, callback) {
  return new Promise((resolve) => {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').textContent = body;
    modalCallback = callback;
    modalResolve = resolve;
    document.getElementById('confirm-modal').classList.remove('hidden');
  });
}

function closeModal() {
  document.getElementById('confirm-modal').classList.add('hidden');
  modalCallback = null;
}

// ─── Boot ────────────────────────────────────────────────────────────────────

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
