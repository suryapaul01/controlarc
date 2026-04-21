/**
 * ControlArc — Background Service Worker
 * Handles badge updates, install events, and message passing
 */

const browserAPI = (typeof browser !== 'undefined' && browser.runtime) ? browser : chrome;

// ─── Install Handler ─────────────────────────────────────────────────────────

browserAPI.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Clear onboarded flag so welcome screen shows
    await browserAPI.storage.local.remove('onboarded');
    // Open popup (by opening extension page)
    await browserAPI.tabs.create({
      url: browserAPI.runtime.getURL('popup.html'),
    });
  }

  // Set default badge
  try {
    browserAPI.action.setBadgeText({ text: '' });
    browserAPI.action.setBadgeBackgroundColor({ color: '#ff5c7a' });
  } catch { /* ignore */ }
});

// ─── Message Handler ─────────────────────────────────────────────────────────

browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'updateBadge') {
    updateBadge(message.score);
    sendResponse({ ok: true });
  }
  return true;
});

// ─── Badge Update ─────────────────────────────────────────────────────────────

function updateBadge(score) {
  try {
    if (score < 50) {
      browserAPI.action.setBadgeText({ text: '!' });
      browserAPI.action.setBadgeBackgroundColor({ color: '#ff5c7a' });
    } else {
      browserAPI.action.setBadgeText({ text: '' });
    }
  } catch { /* ignore in Firefox MV3 */ }
}

// ─── Keep Alive (optional for Chromium MV3) ──────────────────────────────────

self.addEventListener('activate', () => {
  // Service worker activated
});
