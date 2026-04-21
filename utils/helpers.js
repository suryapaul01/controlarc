/**
 * Cross-browser API wrapper
 * Supports Chrome, Edge, Firefox, and Opera
 */
const browserAPI = (typeof browser !== 'undefined' && browser.runtime) ? browser : chrome;

/**
 * Show a toast notification in the popup
 * @param {string} message - Message to display
 * @param {'success'|'error'|'info'} type - Toast type
 */
function showToast(message, type = 'info') {
  const existing = document.getElementById('ca-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'ca-toast';
  toast.className = `ca-toast ca-toast--${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('ca-toast--visible');
  });

  setTimeout(() => {
    toast.classList.remove('ca-toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

/**
 * Safely get a value from Chrome storage
 * @param {string} key
 * @returns {Promise<any>}
 */
async function storageGet(key) {
  return new Promise((resolve) => {
    try {
      browserAPI.storage.local.get(key, (result) => {
        resolve(result[key]);
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * Safely set a value in Chrome storage
 * @param {string} key
 * @param {any} value
 */
async function storageSet(key, value) {
  return new Promise((resolve) => {
    try {
      browserAPI.storage.local.set({ [key]: value }, resolve);
    } catch {
      resolve();
    }
  });
}

/**
 * Safely get a value from Chrome sync storage
 * @param {string} key
 * @returns {Promise<any>}
 */
async function storageSyncGet(key) {
  return new Promise((resolve) => {
    try {
      browserAPI.storage.sync.get(key, (result) => {
        resolve(result[key]);
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * Safely set a value in Chrome sync storage
 * @param {string} key
 * @param {any} value
 */
async function storageSyncSet(key, value) {
  return new Promise((resolve) => {
    try {
      browserAPI.storage.sync.set({ [key]: value }, resolve);
    } catch {
      resolve();
    }
  });
}

/**
 * Check if we're running in Firefox
 * @returns {boolean}
 */
function isFirefox() {
  return typeof InstallTrigger !== 'undefined' || navigator.userAgent.includes('Firefox');
}

/**
 * Check if the privacy API is available
 * @returns {boolean}
 */
function hasPrivacyAPI() {
  return !!(browserAPI.privacy && browserAPI.privacy.websites);
}

/**
 * Check if contentSettings API is available
 * @returns {boolean}
 */
function hasContentSettingsAPI() {
  return !!(browserAPI.contentSettings);
}

/**
 * Get privacy setting value safely
 * @param {object} setting - chrome.privacy setting object
 * @returns {Promise<boolean|null>}
 */
async function getPrivacySetting(setting) {
  if (!setting) return null;
  return new Promise((resolve) => {
    try {
      setting.get({}, (details) => {
        if (browserAPI.runtime.lastError) {
          resolve(null);
        } else {
          resolve(details.value);
        }
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * Set privacy setting value safely
 * @param {object} setting - chrome.privacy setting object
 * @param {any} value
 * @returns {Promise<boolean>}
 */
async function setPrivacySetting(setting, value) {
  if (!setting) return false;
  return new Promise((resolve) => {
    try {
      setting.set({ value }, () => {
        if (browserAPI.runtime.lastError) {
          resolve(false);
        } else {
          resolve(true);
        }
      });
    } catch {
      resolve(false);
    }
  });
}

/**
 * Get content setting for a specific type
 * @param {string} settingType - e.g., 'location', 'camera', 'microphone'
 * @returns {Promise<string|null>} 'allow', 'block', or 'ask'
 */
async function getContentSetting(settingType) {
  if (!hasContentSettingsAPI()) return null;
  return new Promise((resolve) => {
    try {
      browserAPI.contentSettings[settingType].get({
        primaryUrl: 'https://*',
      }, (details) => {
        if (browserAPI.runtime.lastError) {
          resolve(null);
        } else {
          resolve(details?.setting || null);
        }
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * Set content setting for all sites
 * @param {string} settingType
 * @param {string} value - 'allow', 'block', or 'ask'
 * @returns {Promise<boolean>}
 */
async function setContentSetting(settingType, value) {
  if (!hasContentSettingsAPI()) return false;
  return new Promise((resolve) => {
    try {
      browserAPI.contentSettings[settingType].set({
        primaryPattern: '*://*/*',
        secondaryPattern: '*://*/*',
        setting: value,
        scope: 'regular',
      }, () => {
        if (browserAPI.runtime.lastError) {
          resolve(false);
        } else {
          resolve(true);
        }
      });
    } catch {
      resolve(false);
    }
  });
}

/**
 * Calculate privacy score (0-100)
 * @param {object} states - toggle states object
 * @returns {number}
 */
function calculatePrivacyScore(states) {
  const privacyKeys = [
    'blockThirdPartyCookies',
    'doNotTrack',
    'blockLocation',
    'blockMicrophone',
    'blockCamera',
    'blockNotifications',
    'webRTCProtection',
    'blockImages',
    'httpsOnly',
    'clearCookiesOnExit',
    'savePasswords',
    'autofill',
  ];

  const privacyPositive = [
    'blockThirdPartyCookies',
    'doNotTrack',
    'blockLocation',
    'blockMicrophone',
    'blockCamera',
    'blockNotifications',
    'webRTCProtection',
    'clearCookiesOnExit',
    'httpsOnly',
  ];

  const privacyNegative = [
    'savePasswords',
    'autofill',
    'blockImages',
  ];

  let score = 50;
  let positiveCount = 0;
  let totalPositive = privacyPositive.length;

  for (const key of privacyPositive) {
    if (states[key]) positiveCount++;
  }

  score = Math.round((positiveCount / totalPositive) * 100);
  return Math.min(100, Math.max(0, score));
}

/**
 * Open a browser settings page in a new tab
 * @param {string} url
 */
async function openSettingsPage(url) {
  try {
    await browserAPI.tabs.create({ url });
  } catch {
    await browserAPI.tabs.create({ url: url.replace('chrome://', 'about:') });
  }
}

/**
 * Get current active tab info
 * @returns {Promise<chrome.tabs.Tab|null>}
 */
async function getActiveTab() {
  return new Promise((resolve) => {
    try {
      browserAPI.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0] || null);
      });
    } catch {
      resolve(null);
    }
  });
}

export {
  browserAPI,
  showToast,
  storageGet,
  storageSet,
  storageSyncGet,
  storageSyncSet,
  isFirefox,
  hasPrivacyAPI,
  hasContentSettingsAPI,
  getPrivacySetting,
  setPrivacySetting,
  getContentSetting,
  setContentSetting,
  calculatePrivacyScore,
  openSettingsPage,
  getActiveTab,
};
