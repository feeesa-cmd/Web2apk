import JSZip from 'jszip';
import { AppConfig } from '../types/appConfig';

const SHARED_INLINE_ZIP_JS = `
    // Minimal RFC-1951 Store ZIP builder (zero external dependencies, works offline on phones)
    const CRC_TABLE = (() => {
      const t = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        t[i] = c >>> 0;
      }
      return t;
    })();
    function crc32(bytes) {
      let c = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    }
    function buildZipBlob(entries) {
      const enc = new TextEncoder();
      const locals = [];
      const centrals = [];
      let offset = 0;
      for (const entry of entries) {
        const nameBytes = enc.encode(entry.name);
        const data = typeof entry.data === 'string' ? enc.encode(entry.data) : entry.data;
        const crc = crc32(data);
        const lfh = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(lfh.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true);
        lv.setUint16(8, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lfh.set(nameBytes, 30);
        locals.push(lfh, data);

        const cdh = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(cdh.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint32(42, offset, true);
        cdh.set(nameBytes, 46);
        centrals.push(cdh);

        offset += lfh.length + data.length;
      }
      let centralSize = 0;
      for (const c of centrals) centralSize += c.length;
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(8, entries.length, true);
      ev.setUint16(10, entries.length, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      return new Blob([...locals, ...centrals, eocd], { type: 'application/zip' });
    }
`;

const SHARED_STYLES = `
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --ink: #0f172a;
      --muted: #475569;
      --accent: #2563eb;
      --accent-dark: #1d4ed8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(255,255,255,0.96);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .header-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 12px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .brand {
      font-weight: 700;
      font-size: 18px;
      color: var(--ink);
      text-decoration: none;
      letter-spacing: -0.02em;
    }
    nav { display: flex; gap: 10px; align-items: center; }
    .nav-btn {
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      text-decoration: none;
      cursor: pointer;
    }
    .nav-btn.active {
      background: #eff6ff;
      color: var(--accent);
      border-color: #bfdbfe;
    }
    main {
      max-width: 1120px;
      margin: 0 auto;
      padding: 24px 18px 48px;
    }
    h1 {
      font-size: clamp(24px, 4vw, 34px);
      line-height: 1.15;
      margin: 0 0 8px;
      letter-spacing: -0.02em;
    }
    .subtitle { color: var(--muted); font-size: 14px; margin: 0 0 24px; }
    .grid {
      display: grid;
      grid-template-columns: 1.25fr 0.75fr;
      gap: 20px;
      align-items: start;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 20px;
      margin-bottom: 16px;
    }
    .card h2 { font-size: 16px; margin: 0 0 14px; }
    .fields {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .full { grid-column: 1 / -1; }
    label.field-label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 5px;
    }
    input[type="text"], input[type="url"], input[type="number"], select {
      width: 100%;
      padding: 10px 12px;
      font-size: 14px;
      border: 1px solid var(--border);
      border-radius: 9px;
      background: #ffffff;
      color: var(--ink);
    }
    input[type="color"] {
      width: 44px;
      height: 38px;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2px;
      background: #fff;
      cursor: pointer;
    }
    .color-row { display: flex; align-items: center; gap: 10px; }
    .checks { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .check-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 9px;
      font-size: 13px;
      cursor: pointer;
    }
    .btn-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 44px;
      padding: 11px 16px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink);
      cursor: pointer;
      text-decoration: none;
    }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .btn-dark {
      background: #0f172a;
      border-color: #0f172a;
      color: #ffffff;
    }
    .preview-shell {
      border-radius: 24px;
      background: #0f172a;
      padding: 14px;
      color: #ffffff;
      text-align: center;
    }
    .preview-screen {
      border-radius: 16px;
      background: #f8fafc;
      color: var(--ink);
      overflow: hidden;
      min-height: 290px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .preview-bar {
      padding: 12px 14px;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
      text-align: left;
    }
    .preview-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.25);
    }
    pre {
      background: #0f172a;
      color: #e2e8f0;
      padding: 16px;
      border-radius: 12px;
      overflow-x: auto;
      font-size: 12px;
      line-height: 1.55;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      max-height: 460px;
    }
    .hidden { display: none; }
    .toast {
      position: fixed;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      background: #0f172a;
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 500;
      z-index: 50;
      box-shadow: 0 10px 24px rgba(15,23,42,0.25);
    }
    @media (max-width: 820px) {
      .grid, .fields, .checks, .btn-grid { grid-template-columns: 1fr; }
    }
`;

function buildSharedEngineScript(initialConfig: AppConfig): string {
  const safeJson = JSON.stringify({
    appName: initialConfig.appName,
    shortName: initialConfig.shortName,
    targetUrl: initialConfig.targetUrl,
    packageId: initialConfig.packageId,
    versionName: initialConfig.versionName,
    versionCode: initialConfig.versionCode,
    organizationName: initialConfig.organizationName,
    accentColor: initialConfig.accentColor,
    splashBackground: initialConfig.splashBackground,
    orientation: initialConfig.orientation,
    iconText: initialConfig.iconText,
    pullToRefresh: initialConfig.androidOptions.pullToRefresh,
    offlineFallback: initialConfig.androidOptions.offlineFallback,
    fullscreen: initialConfig.androidOptions.fullscreen,
    iosFullScreen: initialConfig.iosOptions.fullScreenWebClip,
  });

  return `
    ${SHARED_INLINE_ZIP_JS}

    const STORAGE_KEY = 'appforge_standalone_cfg_v1';
    const DEFAULT_CFG = ${safeJson};

    function loadCfg() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? Object.assign({}, DEFAULT_CFG, JSON.parse(raw)) : Object.assign({}, DEFAULT_CFG);
      } catch {
        return Object.assign({}, DEFAULT_CFG);
      }
    }
    function saveCfg(cfg) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch {}
    }
    function showToast(msg) {
      let el = document.getElementById('toast-box');
      if (!el) {
        el = document.createElement('div');
        el.id = 'toast-box';
        el.className = 'toast';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
    }
    function slugify(s) {
      return (s || 'web-app').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'web-app';
    }
    function escXml(s) {
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
    }
    function renderIconDataUrl(cfg, size, rounded) {
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const ctx = c.getContext('2d');
      if (rounded) {
        const r = size * 0.22;
        ctx.beginPath();
        ctx.moveTo(r, 0); ctx.lineTo(size - r, 0);
        ctx.quadraticCurveTo(size, 0, size, r);
        ctx.lineTo(size, size - r);
        ctx.quadraticCurveTo(size, size, size - r, size);
        ctx.lineTo(r, size);
        ctx.quadraticCurveTo(0, size, 0, size - r);
        ctx.lineTo(0, r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.closePath();
        ctx.clip();
      }
      const g = ctx.createLinearGradient(0, 0, size, size);
      g.addColorStop(0, cfg.accentColor);
      g.addColorStop(1, cfg.splashBackground);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(2, size * 0.022);
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.37, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 ' + Math.round(size * 0.36) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((cfg.iconText || cfg.appName.slice(0,2) || 'AF').toUpperCase().slice(0,2), size / 2, size / 2 + size * 0.02);
      return c.toDataURL('image/png');
    }
    function dataUrlToBytes(dataUrl) {
      const b64 = dataUrl.split(',')[1];
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    function saveBlob(blob, name) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      showToast('Saved ' + name);
    }
    function makeMobileConfig(cfg) {
      const icon180 = renderIconDataUrl(cfg, 180, false).split(',')[1];
      return '<?xml version="1.0" encoding="UTF-8"?>\\n' +
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\\n' +
        '<plist version="1.0"><dict><key>PayloadContent</key><array><dict>' +
        '<key>FullScreen</key><' + (!!cfg.iosFullScreen) + '/>' +
        '<key>Icon</key><data>' + icon180 + '</data>' +
        '<key>IsRemovable</key><true/>' +
        '<key>Label</key><string>' + escXml(cfg.shortName) + '</string>' +
        '<key>PayloadDisplayName</key><string>' + escXml(cfg.appName) + ' Web Clip</string>' +
        '<key>PayloadIdentifier</key><string>' + escXml(cfg.packageId) + '.webclip</string>' +
        '<key>PayloadType</key><string>com.apple.webClip.managed</string>' +
        '<key>PayloadUUID</key><string>11111111-2222-4333-8444-555555555555</string>' +
        '<key>PayloadVersion</key><integer>1</integer>' +
        '<key>Precomposed</key><true/>' +
        '<key>URL</key><string>' + escXml(cfg.targetUrl) + '</string>' +
        '</dict></array>' +
        '<key>PayloadDisplayName</key><string>' + escXml(cfg.appName) + '</string>' +
        '<key>PayloadIdentifier</key><string>' + escXml(cfg.packageId) + '.profile</string>' +
        '<key>PayloadOrganization</key><string>' + escXml(cfg.organizationName) + '</string>' +
        '<key>PayloadType</key><string>Configuration</string>' +
        '<key>PayloadUUID</key><string>99999999-8888-4777-8666-555555555555</string>' +
        '<key>PayloadVersion</key><integer>1</integer></dict></plist>';
    }
    function makeAndroidManifest(cfg) {
      return '<?xml version="1.0" encoding="utf-8"?>\\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\\n' +
        '  <uses-permission android:name="android.permission.INTERNET" />\\n' +
        '  <application android:label="' + escXml(cfg.appName) + '" android:icon="@mipmap/ic_launcher" android:usesCleartextTraffic="true">\\n' +
        '    <activity android:name=".MainActivity" android:exported="true" android:screenOrientation="' + cfg.orientation + '">\\n' +
        '      <intent-filter><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent-filter>\\n' +
        '    </activity>\\n  </application>\\n</manifest>';
    }
    function makeMainActivityKt(cfg) {
      return 'package ' + cfg.packageId + '\\n\\nimport android.os.Bundle\\nimport android.webkit.*\\nimport androidx.appcompat.app.AppCompatActivity\\n\\n' +
        'class MainActivity : AppCompatActivity() {\\n  override fun onCreate(savedInstanceState: Bundle?) {\\n    super.onCreate(savedInstanceState)\\n' +
        '    val web = WebView(this)\\n    web.settings.javaScriptEnabled = true\\n    web.settings.domStorageEnabled = true\\n' +
        '    web.webViewClient = WebViewClient()\\n    web.loadUrl("' + cfg.targetUrl + '")\\n    setContentView(web)\\n  }\\n}';
    }
    function makeWebManifest(cfg) {
      return JSON.stringify({
        name: cfg.appName,
        short_name: cfg.shortName,
        start_url: cfg.targetUrl,
        display: cfg.fullscreen ? 'fullscreen' : 'standalone',
        background_color: cfg.splashBackground,
        theme_color: cfg.accentColor,
        icons: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
      }, null, 2);
    }
    function downloadApkBundle(cfg) {
      const slug = slugify(cfg.appName);
      const pkgPath = (cfg.packageId || 'com.appforge.web').replace(/\\./g, '/');
      const png512 = dataUrlToBytes(renderIconDataUrl(cfg, 512, true));
      const zip = buildZipBlob([
        { name: 'app/src/main/AndroidManifest.xml', data: makeAndroidManifest(cfg) },
        { name: 'app/src/main/java/' + pkgPath + '/MainActivity.kt', data: makeMainActivityKt(cfg) },
        { name: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', data: png512 },
        { name: 'webapk-pwa/manifest.webmanifest', data: makeWebManifest(cfg) },
        { name: 'webapk-pwa/icon-512.png', data: png512 }
      ]);
      saveBlob(zip, slug + '-web2apk.zip');
    }
    function downloadIosProfile(cfg) {
      const slug = slugify(cfg.appName);
      saveBlob(new Blob([makeMobileConfig(cfg)], { type: 'application/x-apple-aspen-config' }), slug + '-web2ios.mobileconfig');
    }
  `;
}

export function generateWholePhoneSingleHtml(config: AppConfig): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AppForge Mobile — Web2APK &amp; Web2iOS Shortcut Maker</title>
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="theme-color" content="#2563eb" />
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <header>
    <div class="header-inner">
      <a class="brand" href="#studio" onclick="switchPage(1);return false;">AppForge Mobile</a>
      <nav>
        <button id="nav-p1" class="nav-btn active" onclick="switchPage(1)">01. Maker Studio</button>
        <button id="nav-p2" class="nav-btn" onclick="switchPage(2)">02. HTML &amp; Code</button>
      </nav>
      <button class="btn btn-primary" onclick="downloadSelfFile()">Save This Phone File</button>
    </div>
  </header>

  <main>
    <!-- PAGE 1: MAKER STUDIO -->
    <section id="page-1">
      <h1>Web2APK + Web2iOS Shortcut Maker</h1>
      <p class="subtitle">Offline-ready two-page HTML studio saved on your device. Configure any URL and download Android Web2APK or iOS Web Clip files directly.</p>

      <div class="grid">
        <div>
          <div class="card">
            <h2>01. App Details</h2>
            <div class="fields">
              <div>
                <label class="field-label" for="f-name">App Name</label>
                <input id="f-name" type="text" oninput="onField('appName', this.value)" />
              </div>
              <div>
                <label class="field-label" for="f-short">Short Label</label>
                <input id="f-short" type="text" oninput="onField('shortName', this.value)" />
              </div>
              <div class="full">
                <label class="field-label" for="f-url">Website URL</label>
                <input id="f-url" type="url" oninput="onField('targetUrl', this.value)" />
              </div>
              <div>
                <label class="field-label" for="f-pkg">Package ID</label>
                <input id="f-pkg" type="text" oninput="onField('packageId', this.value)" />
              </div>
              <div>
                <label class="field-label" for="f-icon">Icon Letters (2)</label>
                <input id="f-icon" type="text" maxlength="2" oninput="onField('iconText', this.value)" />
              </div>
              <div>
                <label class="field-label" for="f-accent">Accent Color</label>
                <div class="color-row">
                  <input id="f-accent" type="color" oninput="onField('accentColor', this.value)" />
                  <span id="txt-accent" style="font-family:monospace;font-size:12px;"></span>
                </div>
              </div>
              <div>
                <label class="field-label" for="f-splash">Splash Color</label>
                <div class="color-row">
                  <input id="f-splash" type="color" oninput="onField('splashBackground', this.value)" />
                  <span id="txt-splash" style="font-family:monospace;font-size:12px;"></span>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <h2>02. Options</h2>
            <div class="checks">
              <label class="check-item"><input id="c-ptr" type="checkbox" onchange="onField('pullToRefresh', this.checked)" /> Android Pull-to-Refresh</label>
              <label class="check-item"><input id="c-full" type="checkbox" onchange="onField('fullscreen', this.checked)" /> Android Fullscreen</label>
              <label class="check-item"><input id="c-ios" type="checkbox" onchange="onField('iosFullScreen', this.checked)" /> iOS Fullscreen Web Clip</label>
              <label class="check-item">
                <select id="f-orient" onchange="onField('orientation', this.value)">
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                  <option value="sensor">Auto Rotate</option>
                </select>
              </label>
            </div>
          </div>

          <div class="card">
            <h2>03. Download Packages</h2>
            <div class="btn-grid">
              <button class="btn btn-primary" onclick="downloadApkBundle(state)">Download Web2APK (.zip)</button>
              <button class="btn btn-dark" onclick="downloadIosProfile(state)">Download iOS .mobileconfig</button>
              <button class="btn" onclick="switchPage(2)">Open Page 2: View Code</button>
              <button class="btn" onclick="downloadSelfFile()">Save Whole Website (.html)</button>
            </div>
          </div>
        </div>

        <aside>
          <div class="card">
            <h2>Live Phone Preview</h2>
            <div class="preview-shell">
              <div class="preview-screen">
                <div id="pv-bar" class="preview-bar">
                  <img id="pv-icon" class="preview-icon" alt="Icon" />
                  <div>
                    <div id="pv-name" style="font-weight:700;font-size:14px;"></div>
                    <div id="pv-url" style="font-size:11px;opacity:0.85;font-family:monospace;"></div>
                  </div>
                </div>
                <div style="padding:18px;font-size:12px;color:#475569;">
                  Android WebView + iOS Home Screen Shortcut ready to export directly from your phone.
                </div>
                <div id="pv-pkg" style="padding:10px 14px;border-top:1px solid #e2e8f0;font-size:11px;font-family:monospace;color:#64748b;"></div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- PAGE 2: CODE INSPECTOR -->
    <section id="page-2" class="hidden">
      <h1>Generated Code &amp; Phone Export</h1>
      <p class="subtitle">Inspect generated AndroidManifest, Kotlin Activity, iOS .mobileconfig, or save this entire two-page website file.</p>

      <div class="card">
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <button class="btn" onclick="showCodeTab('manifest')">AndroidManifest.xml</button>
          <button class="btn" onclick="showCodeTab('kotlin')">MainActivity.kt</button>
          <button class="btn" onclick="showCodeTab('mobileconfig')">iOS .mobileconfig</button>
          <button class="btn btn-primary" onclick="copyCurrentCode()">Copy Active Code</button>
          <button class="btn btn-dark" onclick="downloadSelfFile()">Save Phone File (.html)</button>
        </div>
        <pre id="code-output"></pre>
      </div>
    </section>
  </main>

  <script>
    ${buildSharedEngineScript(config)}

    let state = loadCfg();
    let currentTab = 'manifest';

    function syncInputs() {
      document.getElementById('f-name').value = state.appName;
      document.getElementById('f-short').value = state.shortName;
      document.getElementById('f-url').value = state.targetUrl;
      document.getElementById('f-pkg').value = state.packageId;
      document.getElementById('f-icon').value = state.iconText;
      document.getElementById('f-accent').value = state.accentColor;
      document.getElementById('f-splash').value = state.splashBackground;
      document.getElementById('txt-accent').textContent = state.accentColor;
      document.getElementById('txt-splash').textContent = state.splashBackground;
      document.getElementById('c-ptr').checked = !!state.pullToRefresh;
      document.getElementById('c-full').checked = !!state.fullscreen;
      document.getElementById('c-ios').checked = !!state.iosFullScreen;
      document.getElementById('f-orient').value = state.orientation;

      document.getElementById('pv-bar').style.backgroundColor = state.accentColor;
      document.getElementById('pv-icon').src = renderIconDataUrl(state, 128, true);
      document.getElementById('pv-name').textContent = state.appName;
      document.getElementById('pv-url').textContent = state.targetUrl;
      document.getElementById('pv-pkg').textContent = state.packageId + ' · v' + state.versionName;
      showCodeTab(currentTab);
    }

    function onField(key, val) {
      state[key] = val;
      saveCfg(state);
      syncInputs();
    }

    function switchPage(num) {
      document.getElementById('page-1').classList.toggle('hidden', num !== 1);
      document.getElementById('page-2').classList.toggle('hidden', num !== 2);
      document.getElementById('nav-p1').classList.toggle('active', num === 1);
      document.getElementById('nav-p2').classList.toggle('active', num === 2);
      window.scrollTo(0, 0);
    }

    function showCodeTab(tab) {
      currentTab = tab;
      let text = '';
      if (tab === 'manifest') text = makeAndroidManifest(state);
      else if (tab === 'kotlin') text = makeMainActivityKt(state);
      else text = makeMobileConfig(state);
      document.getElementById('code-output').textContent = text;
    }

    function copyCurrentCode() {
      const txt = document.getElementById('code-output').textContent;
      navigator.clipboard.writeText(txt).then(() => showToast('Code copied'));
    }

    function downloadSelfFile() {
      const html = '<!doctype html>\\n' + document.documentElement.outerHTML;
      saveBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), 'appforge-phone-website.html');
    }

    syncInputs();
  </script>
</body>
</html>`;
}

export function generateLinkedTwoPageWebsite(config: AppConfig): {
  studioPage1Html: string;
  inspectorPage2Html: string;
} {
  const studioPage1Html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page 1 · AppForge Web2APK &amp; Web2iOS Maker</title>
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <header>
    <div class="header-inner">
      <a class="brand" href="page1-studio.html">AppForge</a>
      <nav>
        <a class="nav-btn active" href="page1-studio.html">01. Studio Maker</a>
        <a class="nav-btn" href="page2-code.html">02. Code &amp; Export</a>
      </nav>
      <a class="btn btn-primary" href="page2-code.html">Open Page 2 →</a>
    </div>
  </header>
  <main>
    <h1>Page 1: Web2APK + Web2iOS Shortcut Maker</h1>
    <p class="subtitle">Configure your web app below. Your configuration syncs automatically with Page 2 (page2-code.html).</p>
    <div class="grid">
      <div>
        <div class="card">
          <h2>App Configuration</h2>
          <div class="fields">
            <div><label class="field-label" for="p1-name">App Name</label><input id="p1-name" type="text" oninput="up('appName', this.value)" /></div>
            <div><label class="field-label" for="p1-short">Short Name</label><input id="p1-short" type="text" oninput="up('shortName', this.value)" /></div>
            <div class="full"><label class="field-label" for="p1-url">Target Website URL</label><input id="p1-url" type="url" oninput="up('targetUrl', this.value)" /></div>
            <div><label class="field-label" for="p1-pkg">Package ID</label><input id="p1-pkg" type="text" oninput="up('packageId', this.value)" /></div>
            <div><label class="field-label" for="p1-icon">Icon Letters</label><input id="p1-icon" type="text" maxlength="2" oninput="up('iconText', this.value)" /></div>
            <div><label class="field-label" for="p1-accent">Accent Color</label><input id="p1-accent" type="color" oninput="up('accentColor', this.value)" /></div>
            <div><label class="field-label" for="p1-splash">Splash Color</label><input id="p1-splash" type="color" oninput="up('splashBackground', this.value)" /></div>
          </div>
        </div>
        <div class="card">
          <h2>Download Targets</h2>
          <div class="btn-grid">
            <button class="btn btn-primary" onclick="downloadApkBundle(cfg)">Download Web2APK (.zip)</button>
            <button class="btn btn-dark" onclick="downloadIosProfile(cfg)">Download iOS .mobileconfig</button>
          </div>
        </div>
      </div>
      <aside>
        <div class="card">
          <h2>Live App Preview</h2>
          <div class="preview-shell">
            <div class="preview-screen">
              <div id="pv-bar" class="preview-bar">
                <img id="pv-icon" class="preview-icon" alt="App Icon" />
                <div>
                  <div id="pv-name" style="font-weight:700;font-size:14px;"></div>
                  <div id="pv-url" style="font-size:11px;font-family:monospace;opacity:0.85;"></div>
                </div>
              </div>
              <div style="padding:16px;font-size:12px;color:#475569;">Ready for Android APK &amp; iOS Home Screen Shortcut export.</div>
              <div id="pv-pkg" style="padding:10px;border-top:1px solid #e2e8f0;font-size:11px;font-family:monospace;"></div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </main>
  <script>
    ${buildSharedEngineScript(config)}
    let cfg = loadCfg();
    function render() {
      document.getElementById('p1-name').value = cfg.appName;
      document.getElementById('p1-short').value = cfg.shortName;
      document.getElementById('p1-url').value = cfg.targetUrl;
      document.getElementById('p1-pkg').value = cfg.packageId;
      document.getElementById('p1-icon').value = cfg.iconText;
      document.getElementById('p1-accent').value = cfg.accentColor;
      document.getElementById('p1-splash').value = cfg.splashBackground;
      document.getElementById('pv-bar').style.backgroundColor = cfg.accentColor;
      document.getElementById('pv-icon').src = renderIconDataUrl(cfg, 128, true);
      document.getElementById('pv-name').textContent = cfg.appName;
      document.getElementById('pv-url').textContent = cfg.targetUrl;
      document.getElementById('pv-pkg').textContent = cfg.packageId;
    }
    function up(k, v) { cfg[k] = v; saveCfg(cfg); render(); }
    render();
  </script>
</body>
</html>`;

  const inspectorPage2Html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page 2 · AppForge Code &amp; Export</title>
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <header>
    <div class="header-inner">
      <a class="brand" href="page1-studio.html">AppForge</a>
      <nav>
        <a class="nav-btn" href="page1-studio.html">01. Studio Maker</a>
        <a class="nav-btn active" href="page2-code.html">02. Code &amp; Export</a>
      </nav>
      <button class="btn btn-primary" onclick="downloadApkBundle(cfg)">Download Web2APK (.zip)</button>
    </div>
  </header>
  <main>
    <h1>Page 2: Source Code &amp; Direct Downloads</h1>
    <p class="subtitle">Synced with Page 1 settings. Copy native manifests or download packages directly.</p>
    <div class="card">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <button class="btn" onclick="viewTab('manifest')">AndroidManifest.xml</button>
        <button class="btn" onclick="viewTab('kotlin')">MainActivity.kt</button>
        <button class="btn" onclick="viewTab('mobileconfig')">iOS .mobileconfig</button>
        <button class="btn" onclick="viewTab('webmanifest')">manifest.webmanifest</button>
        <button class="btn btn-dark" onclick="downloadIosProfile(cfg)">Save .mobileconfig</button>
      </div>
      <pre id="code-box"></pre>
    </div>
  </main>
  <script>
    ${buildSharedEngineScript(config)}
    const cfg = loadCfg();
    function viewTab(t) {
      let out = '';
      if (t === 'manifest') out = makeAndroidManifest(cfg);
      else if (t === 'kotlin') out = makeMainActivityKt(cfg);
      else if (t === 'mobileconfig') out = makeMobileConfig(cfg);
      else out = makeWebManifest(cfg);
      document.getElementById('code-box').textContent = out;
    }
    viewTab('manifest');
  </script>
</body>
</html>`;

  return { studioPage1Html, inspectorPage2Html };
}

function triggerFileSave(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadPhoneSingleHtmlWebsite(config: AppConfig): void {
  const html = generateWholePhoneSingleHtml(config);
  triggerFileSave(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    'appforge-studio-phone.html'
  );
}

export async function downloadWholeTwoPageWebsiteZip(config: AppConfig): Promise<void> {
  const zip = new JSZip();
  const { studioPage1Html, inspectorPage2Html } = generateLinkedTwoPageWebsite(config);
  const phoneSingleHtml = generateWholePhoneSingleHtml(config);

  zip.file('page1-studio.html', studioPage1Html);
  zip.file('page2-code.html', inspectorPage2Html);
  zip.file('appforge-studio-phone.html', phoneSingleHtml);
  zip.file(
    'README-PHONE-USAGE.txt',
    `AppForge Whole Website Code Package
===================================
1. Single Phone File (Recommended for Android/iPhone Files app):
   Open "appforge-studio-phone.html" directly in Chrome, Safari, or HTML Viewer.
   Both Page 1 (Maker Studio) and Page 2 (Code Inspector) run 100% offline.

2. Two-Page Website Hosting:
   Upload "page1-studio.html" and "page2-code.html" to any web server,
   GitHub Pages, Netlify, or Cloudflare Pages.
`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerFileSave(blob, 'appforge-whole-website-code.zip');
}
