import JSZip from 'jszip';
import { AppConfig } from '../types/appConfig';
import {
  dataUrlToBase64,
  dataUrlToUint8Array,
  renderAppIconDataUrl,
} from './iconRenderer';
import {
  generateLinkedTwoPageWebsite,
  generateWholePhoneSingleHtml,
} from './selfWebsiteExporter';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugifyAppName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'web-app'
  );
}

function deterministicUuid(seed: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const hex = (n: number, len: number) =>
    (n >>> 0).toString(16).padStart(len, '0').toUpperCase();
  const a = hex(h1, 8);
  const b = hex(h2, 4).slice(0, 4);
  const c = '4' + hex(h1 ^ h2, 3).slice(0, 3);
  const d = '8' + hex(h2 >>> 4, 3).slice(0, 3);
  const e = hex(h1 + h2, 8) + hex(h1 ^ 0x1234, 4).slice(0, 4);
  return `${a}-${b}-${c}-${d}-${e}`;
}

export function generateMobileConfigXml(
  config: AppConfig,
  iconBase64: string
): string {
  const rootUuid = deterministicUuid(`${config.packageId}-profile-root`);
  const clipUuid = deterministicUuid(`${config.packageId}-webclip-payload`);
  const safeName = escapeXml(config.appName.trim() || 'Web App');
  const safeShort = escapeXml(config.shortName.trim() || safeName);
  const safeOrg = escapeXml(config.organizationName.trim() || 'AppForge Studio');
  const safeUrl = escapeXml(config.targetUrl.trim() || 'https://example.com');
  const safePkg = escapeXml(config.packageId.trim() || 'com.appforge.webapp');

  const formattedIcon = iconBase64.replace(/(.{76})/g, '$1\n\t\t\t\t');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>PayloadContent</key>
\t<array>
\t\t<dict>
\t\t\t<key>FullScreen</key>
\t\t\t<${config.iosOptions.fullScreenWebClip}/>
\t\t\t<key>Icon</key>
\t\t\t<data>
\t\t\t\t${formattedIcon}
\t\t\t</data>
\t\t\t<key>IgnoreManifestScope</key>
\t\t\t<false/>
\t\t\t<key>IsRemovable</key>
\t\t\t<${config.iosOptions.isRemovable}/>
\t\t\t<key>Label</key>
\t\t\t<string>${safeShort}</string>
\t\t\t<key>PayloadDescription</key>
\t\t\t<string>Installs ${safeName} as an iOS Home Screen Web Clip shortcut.</string>
\t\t\t<key>PayloadDisplayName</key>
\t\t\t<string>${safeName} Web Clip</string>
\t\t\t<key>PayloadIdentifier</key>
\t\t\t<string>${safePkg}.webclip</string>
\t\t\t<key>PayloadType</key>
\t\t\t<string>com.apple.webClip.managed</string>
\t\t\t<key>PayloadUUID</key>
\t\t\t<string>${clipUuid}</string>
\t\t\t<key>PayloadVersion</key>
\t\t\t<integer>1</integer>
\t\t\t<key>Precomposed</key>
\t\t\t<${config.iosOptions.precomposedIcon}/>
\t\t\t<key>URL</key>
\t\t\t<string>${safeUrl}</string>
\t\t</dict>
\t</array>
\t<key>PayloadDescription</key>
\t<string>Home Screen Web Clip configuration profile for ${safeName} (${safeUrl}).</string>
\t<key>PayloadDisplayName</key>
\t<string>${safeName}</string>
\t<key>PayloadIdentifier</key>
\t<string>${safePkg}.profile</string>
\t<key>PayloadOrganization</key>
\t<string>${safeOrg}</string>
\t<key>PayloadRemovalDisallowed</key>
\t<false/>
\t<key>PayloadType</key>
\t<string>Configuration</string>
\t<key>PayloadUUID</key>
\t<string>${rootUuid}</string>
\t<key>PayloadVersion</key>
\t<integer>1</integer>
</dict>
</plist>
`;
}

export function generateAppleShortcutBlueprint(config: AppConfig): string {
  const blueprint = {
    name: config.appName,
    shortcutIdentifier: `${config.packageId}.shortcut`,
    version: config.versionName,
    targetUrl: config.targetUrl,
    workflowActions: [
      {
        actionIdentifier: 'is.workflow.actions.url',
        parameters: {
          WFURLActionURL: config.targetUrl,
        },
      },
      {
        actionIdentifier: 'is.workflow.actions.showwebpage',
        parameters: {
          WFEnterSafariReader: false,
          WFURL: config.targetUrl,
        },
      },
    ],
    homeScreenClip: {
      label: config.shortName,
      fullScreen: config.iosOptions.fullScreenWebClip,
      statusBarStyle: config.iosOptions.statusBarStyle,
    },
  };
  return JSON.stringify(blueprint, null, 2);
}

export function generateAndroidFiles(config: AppConfig): Record<string, string> {
  const pkg = config.packageId.trim() || 'com.appforge.webapp';
  const pkgPath = pkg.replace(/\./g, '/');
  const appName = config.appName.trim() || 'Web App';
  const orientationAttr =
    config.orientation === 'portrait'
      ? 'portrait'
      : config.orientation === 'landscape'
        ? 'landscape'
        : 'unspecified';

  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="${config.androidOptions.hardwareAcceleration}"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.AppForge"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true"
            android:screenOrientation="${orientationAttr}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`;

  const mainActivityKt = `package ${pkg}

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
${config.androidOptions.pullToRefresh ? 'import androidx.swiperefreshlayout.widget.SwipeRefreshLayout\n' : ''}
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    ${config.androidOptions.pullToRefresh ? 'private lateinit var swipeRefresh: SwipeRefreshLayout' : ''}
    private val targetUrl = "${config.targetUrl}"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ${
          config.androidOptions.fullscreen
            ? `window.setFlags(
            WindowManager.LayoutParams.FLAG_FULLSCREEN,
            WindowManager.LayoutParams.FLAG_FULLSCREEN
        )`
            : `window.statusBarColor = android.graphics.Color.parseColor("${config.splashBackground}")`
        }

        ${
          config.androidOptions.pullToRefresh
            ? `swipeRefresh = SwipeRefreshLayout(this)
        webView = WebView(this)
        swipeRefresh.addView(webView)
        swipeRefresh.setColorSchemeColors(android.graphics.Color.parseColor("${config.accentColor}"))
        swipeRefresh.setOnRefreshListener { webView.reload() }
        setContentView(swipeRefresh)`
            : `webView = WebView(this)
        setContentView(webView)`
        }

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            loadsImagesAutomatically = true
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(${config.androidOptions.enableZoom})
            builtInZoomControls = ${config.androidOptions.enableZoom}
            displayZoomControls = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                ${config.androidOptions.pullToRefresh ? 'swipeRefresh.isRefreshing = false' : ''}
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true) {
                    ${
                      config.androidOptions.offlineFallback
                        ? 'view?.loadUrl("file:///android_asset/offline.html")'
                        : 'super.onReceivedError(view, request, error)'
                    }
                }
            }
        }

        webView.loadUrl(targetUrl)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }
}
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${pkg}"
    compileSdk = 35

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = 24
        targetSdk = 35
        versionCode = ${config.versionCode}
        versionName = "${config.versionName}"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    ${config.androidOptions.pullToRefresh ? 'implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")' : ''}
}
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.6.1" apply false
    id("org.jetbrains.kotlin.android") version "2.0.20" apply false
}
`;

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${appName.replace(/"/g, '')}"
include(":app")
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(appName)}</string>
</resources>
`;

  const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.AppForge" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="colorPrimary">${config.accentColor}</item>
        <item name="colorPrimaryDark">${config.splashBackground}</item>
        <item name="android:windowBackground">${config.splashBackground}</item>
    </style>
</resources>
`;

  const offlineHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(appName)} — Offline</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, -apple-system, sans-serif; background: ${config.splashBackground}; color: #f8fafc; padding: 24px; text-align: center; }
    .card { max-width: 360px; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #cbd5e1; margin: 0 0 20px; line-height: 1.5; }
    button { background: ${config.accentColor}; color: #fff; border: 0; border-radius: 10px; padding: 12px 24px; font-size: 14px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Connection Unavailable</h1>
    <p>${escapeHtml(appName)} needs an active internet connection to load ${escapeHtml(config.targetUrl)}.</p>
    <button onclick="window.location.href='${escapeHtml(config.targetUrl)}'">Retry Connection</button>
  </div>
</body>
</html>
`;

  const webManifest = JSON.stringify(
    {
      name: appName,
      short_name: config.shortName || appName,
      start_url: config.targetUrl,
      display: config.androidOptions.fullscreen ? 'fullscreen' : 'standalone',
      orientation: orientationAttr === 'unspecified' ? 'any' : orientationAttr,
      background_color: config.splashBackground,
      theme_color: config.accentColor,
      icons: [
        {
          src: 'icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: 'icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ],
    },
    null,
    2
  );

  const serviceWorker = `const CACHE_NAME = '${slugifyAppName(appName)}-v${config.versionCode}';
self.addEventListener('install', (event) => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
`;

  const buildGuide = `# ${appName} — Web2APK Build Guide

Package ID: ${pkg}
Version: ${config.versionName} (${config.versionCode})
Target URL: ${config.targetUrl}

## Option 1: Compile Signed APK with Android Studio / Gradle
1. Open this folder in Android Studio (Ladybug or newer) or ensure JDK 17 + Android SDK 35 are installed.
2. Run debug APK build:
   ./gradlew assembleDebug
   Output: app/build/outputs/apk/debug/app-debug.apk
3. Run release APK build:
   ./gradlew assembleRelease

## Option 2: Direct Chrome WebAPK (Zero-Compile)
1. Upload the \`webapk-pwa/\` directory alongside your site root.
2. Link \`<link rel="manifest" href="/manifest.webmanifest">\` in your HTML \`<head>\`.
3. Visit on Android Chrome and tap "Install App" to mint a native Chrome WebAPK.
`;

  return {
    'settings.gradle.kts': settingsGradle,
    'build.gradle.kts': rootBuildGradle,
    'app/build.gradle.kts': appBuildGradle,
    'app/src/main/AndroidManifest.xml': androidManifest,
    [`app/src/main/java/${pkgPath}/MainActivity.kt`]: mainActivityKt,
    'app/src/main/res/values/strings.xml': stringsXml,
    'app/src/main/res/values/styles.xml': stylesXml,
    'app/src/main/assets/offline.html': offlineHtml,
    'webapk-pwa/manifest.webmanifest': webManifest,
    'webapk-pwa/sw.js': serviceWorker,
    'BUILD_GUIDE.md': buildGuide,
  };
}

export function generateTwoPageHtmlCode(
  config: AppConfig,
  iconDataUrl180: string
): { page1Html: string; page2Html: string } {
  const safeName = escapeHtml(config.appName.trim() || 'AppForge App');
  const safeShort = escapeHtml(config.shortName.trim() || safeName);
  const safeUrl = escapeHtml(config.targetUrl.trim() || 'https://example.com');
  const safePkg = escapeHtml(config.packageId.trim() || 'com.appforge.webapp');
  const safeOrg = escapeHtml(config.organizationName.trim() || 'AppForge Studio');
  const slug = slugifyAppName(config.appName);

  const page1Html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — App Download & Launcher</title>
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="${config.iosOptions.statusBarStyle}" />
  <meta name="apple-mobile-web-app-title" content="${safeShort}" />
  <meta name="theme-color" content="${config.accentColor}" />
  <link rel="apple-touch-icon" href="${iconDataUrl180}" />
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --ink: #0f172a;
      --muted: #475569;
      --accent: ${config.accentColor};
      --splash: ${config.splashBackground};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 16px 24px;
    }
    .nav-wrap {
      max-width: 1080px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
    }
    .brand { font-weight: 700; font-size: 18px; color: var(--ink); text-decoration: none; }
    nav { display: flex; gap: 20px; align-items: center; }
    nav a {
      font-size: 14px;
      font-weight: 500;
      color: var(--muted);
      text-decoration: none;
    }
    nav a.active { color: var(--ink); font-weight: 600; }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 10px 18px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid transparent;
      cursor: pointer;
    }
    .btn-primary { background: var(--accent); color: #ffffff; }
    .btn-outline { background: var(--surface); color: var(--ink); border-color: var(--border); }
    main { max-width: 1080px; margin: 0 auto; padding: 48px 24px; }
    .hero {
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      gap: 40px;
      align-items: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 40px;
    }
    .meta-line { font-size: 13px; color: var(--muted); margin-bottom: 12px; }
    h1 { font-size: clamp(28px, 4vw, 42px); line-height: 1.15; margin: 0 0 16px; letter-spacing: -0.02em; }
    p.lead { font-size: 16px; color: var(--muted); margin: 0 0 28px; max-width: 56ch; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; }
    .device-card {
      background: var(--splash);
      color: #ffffff;
      border-radius: 16px;
      padding: 32px;
      text-align: center;
    }
    .app-icon {
      width: 96px;
      height: 96px;
      border-radius: 22px;
      display: block;
      margin: 0 auto 16px;
      box-shadow: 0 12px 30px rgba(0,0,0,0.28);
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 24px;
      margin-top: 32px;
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 28px;
    }
    .panel h2 { margin: 0 0 8px; font-size: 20px; }
    .panel p { margin: 0 0 20px; font-size: 14px; color: var(--muted); }
    .kv {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-top: 1px solid var(--border);
      font-size: 13px;
    }
    .kv span:last-child { font-family: ui-monospace, monospace; color: var(--ink); }
    footer {
      max-width: 1080px;
      margin: 0 auto;
      padding: 24px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      color: var(--muted);
    }
    @media (max-width: 768px) {
      .hero, .grid-2 { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header>
    <div class="nav-wrap">
      <a class="brand" href="page1-launcher.html">${safeName}</a>
      <nav>
        <a class="active" href="page1-launcher.html">01. App Launcher</a>
        <a href="page2-installer.html">02. Install &amp; Shortcuts</a>
      </nav>
      <a class="btn btn-primary" href="${safeUrl}" target="_blank" rel="noopener">Open Web App</a>
    </div>
  </header>

  <main>
    <section class="hero">
      <div>
        <div class="meta-line">${safeOrg} · v${escapeHtml(config.versionName)} · Android &amp; iOS Ready</div>
        <h1>${safeName} Mobile Package Portal</h1>
        <p class="lead">
          Launch the full-screen web experience or download the Android Web2APK wrapper configuration and iOS Home Screen Shortcut profile directly from this two-page portal.
        </p>
        <div class="actions">
          <button class="btn btn-primary" onclick="downloadIosProfile()">Download iOS Shortcut (.mobileconfig)</button>
          <a class="btn btn-outline" href="page2-installer.html">View Android APK &amp; Setup</a>
        </div>
      </div>
      <div class="device-card">
        <img class="app-icon" src="${iconDataUrl180}" alt="${safeName} app icon" />
        <strong>${safeShort}</strong>
        <div style="font-size:13px;opacity:0.75;margin-top:4px;">${safePkg}</div>
      </div>
    </section>

    <section class="grid-2">
      <div class="panel">
        <h2>01. Web2APK Android Target</h2>
        <p>Configured Kotlin WebView &amp; Chrome WebAPK bundle metadata ready for Android 7.0+ devices.</p>
        <div class="kv"><span>Package ID</span><span>${safePkg}</span></div>
        <div class="kv"><span>Version</span><span>${escapeHtml(config.versionName)} (${config.versionCode})</span></div>
        <div class="kv"><span>Orientation</span><span>${config.orientation}</span></div>
      </div>
      <div class="panel">
        <h2>02. Web2iOS Shortcut Profile</h2>
        <p>Signed-ready Apple Web Clip profile that places ${safeShort} on the iPhone Home Screen without Safari bars.</p>
        <div class="kv"><span>Full Screen</span><span>${config.iosOptions.fullScreenWebClip ? 'Enabled' : 'Disabled'}</span></div>
        <div class="kv"><span>Status Bar</span><span>${config.iosOptions.statusBarStyle}</span></div>
        <div class="kv"><span>Target Endpoint</span><span>${safeUrl}</span></div>
      </div>
    </section>
  </main>

  <footer>
    <span>${safeName} · ${safePkg}</span>
    <span><a href="page2-installer.html" style="color:inherit;">Go to Page 2: Install &amp; Shortcuts →</a></span>
  </footer>

  <script>
    function downloadIosProfile() {
      const iconBase64 = "${dataUrlToBase64(iconDataUrl180)}";
      const plist = '<?xml version="1.0" encoding="UTF-8"?>\\n' +
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\\n' +
        '<plist version="1.0"><dict><key>PayloadContent</key><array><dict>' +
        '<key>FullScreen</key><${config.iosOptions.fullScreenWebClip}/>' +
        '<key>Icon</key><data>' + iconBase64 + '</data>' +
        '<key>IsRemovable</key><${config.iosOptions.isRemovable}/>' +
        '<key>Label</key><string>${escapeXml(config.shortName)}</string>' +
        '<key>PayloadDisplayName</key><string>${escapeXml(config.appName)} Web Clip</string>' +
        '<key>PayloadIdentifier</key><string>${escapeXml(config.packageId)}.webclip</string>' +
        '<key>PayloadType</key><string>com.apple.webClip.managed</string>' +
        '<key>PayloadUUID</key><string>${deterministicUuid(config.packageId + '-clip')}</string>' +
        '<key>PayloadVersion</key><integer>1</integer>' +
        '<key>Precomposed</key><${config.iosOptions.precomposedIcon}/>' +
        '<key>URL</key><string>${escapeXml(config.targetUrl)}</string>' +
        '</dict></array>' +
        '<key>PayloadDisplayName</key><string>${escapeXml(config.appName)}</string>' +
        '<key>PayloadIdentifier</key><string>${escapeXml(config.packageId)}.profile</string>' +
        '<key>PayloadOrganization</key><string>${escapeXml(config.organizationName)}</string>' +
        '<key>PayloadType</key><string>Configuration</string>' +
        '<key>PayloadUUID</key><string>${deterministicUuid(config.packageId + '-root')}</string>' +
        '<key>PayloadVersion</key><integer>1</integer></dict></plist>';
      const blob = new Blob([plist], { type: 'application/x-apple-aspen-config' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '${slug}-ios.mobileconfig';
      a.click();
    }
  </script>
</body>
</html>`;

  const page2Html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeName} — Install Guide &amp; Manifests</title>
  <meta name="theme-color" content="${config.accentColor}" />
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --ink: #0f172a;
      --muted: #475569;
      --accent: ${config.accentColor};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.55;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 16px 24px;
    }
    .nav-wrap {
      max-width: 1080px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
    }
    .brand { font-weight: 700; font-size: 18px; color: var(--ink); text-decoration: none; }
    nav { display: flex; gap: 20px; align-items: center; }
    nav a { font-size: 14px; font-weight: 500; color: var(--muted); text-decoration: none; }
    nav a.active { color: var(--ink); font-weight: 600; }
    .btn {
      display: inline-flex;
      align-items: center;
      padding: 10px 18px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid transparent;
      cursor: pointer;
    }
    .btn-primary { background: var(--accent); color: #ffffff; }
    main { max-width: 1080px; margin: 0 auto; padding: 48px 24px; }
    h1 { font-size: 32px; margin: 0 0 8px; }
    .sub { color: var(--muted); margin: 0 0 32px; }
    .steps { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; margin-bottom: 32px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 28px;
    }
    .card h2 { margin: 0 0 12px; font-size: 19px; }
    ol { padding-left: 18px; margin: 0 0 18px; color: var(--muted); font-size: 14px; }
    li { margin-bottom: 8px; }
    pre {
      background: #0f172a;
      color: #e2e8f0;
      padding: 20px;
      border-radius: 12px;
      overflow-x: auto;
      font-size: 12.5px;
      line-height: 1.6;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    footer {
      max-width: 1080px;
      margin: 0 auto;
      padding: 24px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      color: var(--muted);
    }
    @media (max-width: 768px) { .steps { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header>
    <div class="nav-wrap">
      <a class="brand" href="page1-launcher.html">${safeName}</a>
      <nav>
        <a href="page1-launcher.html">01. App Launcher</a>
        <a class="active" href="page2-installer.html">02. Install &amp; Shortcuts</a>
      </nav>
      <button class="btn btn-primary" onclick="downloadManifest()">Download manifest.json</button>
    </div>
  </header>

  <main>
    <h1>Android &amp; iOS Installation Guide</h1>
    <p class="sub">Step-by-step deployment instructions for ${safeName} (${safeUrl}).</p>

    <div class="steps">
      <section class="card">
        <h2>Android Web2APK Deployment</h2>
        <ol>
          <li>Open the generated Android Gradle folder in Android Studio or run <code>./gradlew assembleRelease</code>.</li>
          <li>Install the compiled APK onto any Android 7.0+ handset via ADB or direct file transfer.</li>
          <li>Alternatively, host <code>manifest.webmanifest</code> at your site root to mint a Chrome WebAPK.</li>
        </ol>
      </section>

      <section class="card">
        <h2>iOS Web2iOS Shortcut Installation</h2>
        <ol>
          <li>Download <code>${slug}-ios.mobileconfig</code> from Page 1 on your iPhone in Safari.</li>
          <li>Open <strong>Settings → General → VPN &amp; Device Management</strong> and tap Profile Downloaded.</li>
          <li>Confirm Install to add ${safeShort} directly onto your Home Screen in full-screen mode.</li>
        </ol>
      </section>
    </div>

    <section class="card">
      <h2>WebAPK Manifest Payload</h2>
      <pre id="manifest-preview">{
  "name": "${safeName}",
  "short_name": "${safeShort}",
  "start_url": "${safeUrl}",
  "display": "${config.androidOptions.fullscreen ? 'fullscreen' : 'standalone'}",
  "background_color": "${config.splashBackground}",
  "theme_color": "${config.accentColor}"
}</pre>
    </section>
  </main>

  <footer>
    <span><a href="page1-launcher.html" style="color:inherit;">← Back to Page 1: App Launcher</a></span>
    <span>${safePkg} · v${escapeHtml(config.versionName)}</span>
  </footer>

  <script>
    function downloadManifest() {
      const content = document.getElementById('manifest-preview').textContent;
      const blob = new Blob([content], { type: 'application/manifest+json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'manifest.webmanifest';
      a.click();
    }
  </script>
</body>
</html>`;

  return { page1Html, page2Html };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadWeb2ApkZip(config: AppConfig): Promise<void> {
  const zip = new JSZip();
  const slug = slugifyAppName(config.appName);
  const files = generateAndroidFiles(config);

  Object.entries(files).forEach(([filePath, content]) => {
    zip.file(filePath, content);
  });

  const icon512 = await renderAppIconDataUrl(config, 512, true);
  const icon192 = await renderAppIconDataUrl(config, 192, true);
  zip.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', dataUrlToUint8Array(icon512));
  zip.file('webapk-pwa/icon-512.png', dataUrlToUint8Array(icon512));
  zip.file('webapk-pwa/icon-192.png', dataUrlToUint8Array(icon192));

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${slug}-web2apk-android.zip`);
}

export async function downloadWeb2IosMobileConfig(config: AppConfig): Promise<void> {
  const slug = slugifyAppName(config.appName);
  const icon180 = await renderAppIconDataUrl(config, 180, false);
  const xml = generateMobileConfigXml(config, dataUrlToBase64(icon180));
  const blob = new Blob([xml], { type: 'application/x-apple-aspen-config' });
  triggerDownload(blob, `${slug}-web2ios.mobileconfig`);
}

export async function downloadWeb2IosBundleZip(config: AppConfig): Promise<void> {
  const zip = new JSZip();
  const slug = slugifyAppName(config.appName);
  const icon180 = await renderAppIconDataUrl(config, 180, false);
  const xml = generateMobileConfigXml(config, dataUrlToBase64(icon180));
  const shortcutJson = generateAppleShortcutBlueprint(config);

  zip.file(`${slug}-web2ios.mobileconfig`, xml);
  zip.file('apple-touch-icon-180.png', dataUrlToUint8Array(icon180));
  if (config.iosOptions.includeShortcutRecipe) {
    zip.file(`${slug}-apple-shortcut-recipe.json`, shortcutJson);
  }
  zip.file(
    'README-iOS.md',
    `# ${config.appName} — Web2iOS Shortcut Installation\n\n1. Transfer \`${slug}-web2ios.mobileconfig\` to your iPhone (AirDrop, Files, or Safari).\n2. Tap the file, then open Settings > General > VPN & Device Management.\n3. Tap the ${config.appName} profile and press Install.\n4. The full-screen shortcut icon appears on your Home Screen immediately.\n`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${slug}-web2ios-shortcut.zip`);
}

export async function downloadTwoPageHtmlZip(config: AppConfig): Promise<void> {
  const zip = new JSZip();
  const slug = slugifyAppName(config.appName);
  const icon180 = await renderAppIconDataUrl(config, 180, false);
  const { page1Html, page2Html } = generateTwoPageHtmlCode(config, icon180);

  zip.file('page1-launcher.html', page1Html);
  zip.file('page2-installer.html', page2Html);

  const blob = new Blob([await zip.generateAsync({ type: 'blob' })], {
    type: 'application/zip',
  });
  triggerDownload(blob, `${slug}-two-page-html.zip`);
}

export async function downloadSingleHtmlFile(
  filename: string,
  htmlContent: string
): Promise<void> {
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, filename);
}

export async function downloadCompleteMasterZip(config: AppConfig): Promise<void> {
  const zip = new JSZip();
  const slug = slugifyAppName(config.appName);

  // Android Web2APK folder
  const androidFolder = zip.folder('01-web2apk-android')!;
  const files = generateAndroidFiles(config);
  Object.entries(files).forEach(([filePath, content]) => {
    androidFolder.file(filePath, content);
  });
  const icon512 = await renderAppIconDataUrl(config, 512, true);
  const icon192 = await renderAppIconDataUrl(config, 192, true);
  androidFolder.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', dataUrlToUint8Array(icon512));
  androidFolder.file('webapk-pwa/icon-512.png', dataUrlToUint8Array(icon512));
  androidFolder.file('webapk-pwa/icon-192.png', dataUrlToUint8Array(icon192));

  // iOS Web2iOS Shortcut folder
  const iosFolder = zip.folder('02-web2ios-shortcut')!;
  const icon180 = await renderAppIconDataUrl(config, 180, false);
  iosFolder.file(
    `${slug}-web2ios.mobileconfig`,
    generateMobileConfigXml(config, dataUrlToBase64(icon180))
  );
  iosFolder.file('apple-touch-icon-180.png', dataUrlToUint8Array(icon180));
  iosFolder.file(`${slug}-apple-shortcut-recipe.json`, generateAppleShortcutBlueprint(config));

  // Two-page HTML portal folder
  const htmlFolder = zip.folder('03-two-page-html-portal')!;
  const { page1Html, page2Html } = generateTwoPageHtmlCode(config, icon180);
  htmlFolder.file('page1-launcher.html', page1Html);
  htmlFolder.file('page2-installer.html', page2Html);

  // Whole website code + Save-to-Phone standalone HTML
  const websiteFolder = zip.folder('04-whole-website-phone-files')!;
  const { studioPage1Html, inspectorPage2Html } = generateLinkedTwoPageWebsite(config);
  websiteFolder.file('appforge-studio-phone.html', generateWholePhoneSingleHtml(config));
  websiteFolder.file('page1-studio.html', studioPage1Html);
  websiteFolder.file('page2-code.html', inspectorPage2Html);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${slug}-complete-bundle.zip`);
}
