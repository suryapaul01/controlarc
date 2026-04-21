# ControlArc — Settings For Your Browser

> All your browser settings, one beautiful panel. Privacy controls, one-click cleanup, per-site overrides & more.

**Version:** 1.0.0  
**Author:** [suryapaul01](https://github.com/suryapaul01)  
**License:** MIT

---

## 🌐 Browser Support

| Browser | Support |
|---|---|
| Chrome 88+ | ✅ Full |
| Edge 88+ | ✅ Full |
| Firefox 109+ | ✅ Full (some APIs limited) |
| Opera 74+ | ✅ Full |
| Brave | ✅ Full |
| Safari | ⚠️ Partial (Safari extensions required) |

---

## 🔧 Installation

### Chrome / Edge / Brave / Opera

1. Download and unzip `controlarc-extension.zip`
2. Open `chrome://extensions` (or `edge://extensions`)
3. Enable **Developer Mode** (top right)
4. Click **Load unpacked**
5. Select the `controlarc-extension/` folder
6. Done! The ControlArc icon will appear in your toolbar.

### Firefox

1. Download and unzip `controlarc-extension.zip`
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on...**
4. Select the `manifest.json` file inside the folder
5. Done! (Note: temporary install is removed on restart — use Firefox Add-ons page for permanent install)

---

## ✨ Features

- 🔒 **Quick Privacy Toggles** — Block cookies, camera, mic, location with one click
- 📊 **Privacy Score** — Visual ring score (0–100) showing your privacy health
- 🧹 **Smart Actions** — Quick Clean, Go Private, Boost Speed, Reset All, Export Settings
- 👤 **Profiles** — Save up to 3 named profiles (Work / Personal / Incognito), synced across devices
- 📌 **Pinned Favorites** — Pin your most-used toggles for quick access
- 🌐 **Per-Site Overrides** — Override permissions for the current website
- 🔔 **Notifications Manager** — View and revoke notification permissions per site
- 🗑️ **Data Cleaner** — Clear cookies, cache, history, passwords, and autofill with time range selector
- ⚙️ **Advanced Links** — Quick access to deep browser settings pages
- 🎨 **Dark/Light Theme** — Fully customizable appearance

---

## 📁 File Structure

```
controlarc-extension/
├── manifest.json         MV3 manifest (Chrome/Edge/Firefox)
├── popup.html/css/js     Extension popup (420×580px)
├── background.js         Service worker
├── options.html/css/js   Full settings page
├── utils/helpers.js      Cross-browser API utilities
└── icons/                Extension icons (16/48/128px)
```

---

## 🔑 Permissions Explained

| Permission | Why Needed |
|---|---|
| `privacy` | Read/write privacy settings (DNT, cookies, autofill) |
| `storage` | Save your preferences and profiles |
| `tabs` | Get current tab info for per-site settings and zoom |
| `cookies` | Manage cookie settings |
| `browsingData` | Clear browsing data (cache, history, etc.) |
| `notifications` | Manage notification permissions |
| `contentSettings` | Block/allow camera, mic, location, notifications |
| `management` | Extension management links |
| `activeTab` | Access current tab URL for per-site settings |

---

## Chrome Web Store

**Name:** ControlArc — Settings For Your Browser  
**Short Description:** All your browser settings, one beautiful panel. Privacy controls, one-click cleanup, per-site overrides & more.  
**Category:** Productivity / Privacy  
**Tags:** settings, privacy, browser control, cookie manager, permissions
