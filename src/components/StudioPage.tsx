import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Code2,
  Download,
  FileArchive,
  RotateCcw,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  ActivePage,
  AppConfig,
  DEFAULT_APP_CONFIG,
  OrientationMode,
  PRESET_TEMPLATES,
} from '../types/appConfig';
import {
  downloadTwoPageHtmlZip,
  downloadWeb2ApkZip,
  downloadWeb2IosBundleZip,
  downloadWeb2IosMobileConfig,
} from '../utils/generators';
import {
  downloadPhoneSingleHtmlWebsite,
  downloadWholeTwoPageWebsiteZip,
} from '../utils/selfWebsiteExporter';
import { DevicePreview } from './DevicePreview';

interface StudioPageProps {
  config: AppConfig;
  iconPreviewUrl: string;
  onChangeConfig: (updater: (prev: AppConfig) => AppConfig) => void;
  onOpenHtmlPage: (page?: ActivePage) => void;
}

type PlatformTab = 'android' | 'ios';

export const StudioPage: React.FC<StudioPageProps> = ({
  config,
  iconPreviewUrl,
  onChangeConfig,
  onOpenHtmlPage,
}) => {
  const [platformTab, setPlatformTab] = useState<PlatformTab>('android');
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUrlValid = (() => {
    try {
      const u = new URL(config.targetUrl);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  })();

  const handleDownload = async (key: string, fn: () => Promise<void>) => {
    setBusyKey(key);
    try {
      await fn();
      setDownloadedKey(key);
      setTimeout(() => {
        setDownloadedKey((curr) => (curr === key ? null : curr));
      }, 2400);
    } finally {
      setBusyKey(null);
    }
  };

  const handleIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const result = reader.result;
        onChangeConfig((prev) => ({
          ...prev,
          iconStyle: 'uploaded',
          uploadedIconDataUrl: result,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const applyPreset = (presetId: string) => {
    const found = PRESET_TEMPLATES.find((p) => p.id === presetId);
    if (!found) return;
    onChangeConfig((prev) => ({
      ...prev,
      ...found.config,
      uploadedIconDataUrl: null,
    }));
  };

  const updateField = <K extends keyof AppConfig>(key: K, value: AppConfig[K]) => {
    onChangeConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Studio Intro & Presets */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl space-y-2.5">
          <div className="text-xs font-medium text-slate-500">
            Page 01 · Web2APK &amp; Web2iOS Shortcut Studio
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Convert any web app into Android APK and iOS Home Screen packages
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Configure your endpoint, generate custom Canvas PNG icons, and download ready-to-build Android WebView bundles, Apple Web Clip profiles, and a two-page standalone HTML portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeConfig(() => DEFAULT_APP_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenHtmlPage('html-code')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span>Open Page 2: Two-Page HTML</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Preset Bar */}
      <section id="presets-bar" aria-label="Quick Presets" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Quick Start Templates
          </h2>
          <span className="text-xs text-slate-500">
            Click a template to populate Android and iOS targets
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESET_TEMPLATES.map((preset) => {
            const isSelected = config.appName === preset.config.appName;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-xs text-slate-500">{preset.category}</div>
                <div className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                  {preset.label}
                </div>
                <div className="text-xs font-mono text-slate-500 truncate mt-1">
                  {preset.config.packageId}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Builder Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form & Download Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* 01. Core Identity */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  01. Application Identity &amp; URL
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Shared across AndroidManifest.xml, iOS Web Clip, and HTML portal
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {isUrlValid ? 'URL valid' : 'Check URL scheme'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="app-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  App Name
                </label>
                <input
                  id="app-name"
                  type="text"
                  value={config.appName}
                  onChange={(e) => updateField('appName', e.target.value)}
                  placeholder="Pulse Reader"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="short-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Home Screen Label
                </label>
                <input
                  id="short-name"
                  type="text"
                  maxLength={14}
                  value={config.shortName}
                  onChange={(e) => updateField('shortName', e.target.value)}
                  placeholder="Pulse"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="target-url"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Target Website URL
                </label>
                <input
                  id="target-url"
                  type="url"
                  value={config.targetUrl}
                  onChange={(e) => updateField('targetUrl', e.target.value)}
                  placeholder="https://your-webapp.com"
                  className={`w-full px-3.5 py-2 text-sm font-mono bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 ${
                    isUrlValid
                      ? 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                      : 'border-amber-400 focus:border-amber-600 focus:ring-amber-600/15'
                  }`}
                />
                {!isUrlValid && (
                  <p className="text-xs text-amber-700 mt-1">
                    Enter a full URL beginning with https:// or http://
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="package-id"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Package ID (Reverse Domain)
                </label>
                <input
                  id="package-id"
                  type="text"
                  value={config.packageId}
                  onChange={(e) => updateField('packageId', e.target.value)}
                  placeholder="com.example.app"
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="org-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Publisher / Organization
                </label>
                <input
                  id="org-name"
                  type="text"
                  value={config.organizationName}
                  onChange={(e) => updateField('organizationName', e.target.value)}
                  placeholder="AppForge Studio"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="version-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Version Name
                </label>
                <input
                  id="version-name"
                  type="text"
                  value={config.versionName}
                  onChange={(e) => updateField('versionName', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="version-code"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Build Code
                </label>
                <input
                  id="version-code"
                  type="number"
                  min={1}
                  value={config.versionCode}
                  onChange={(e) =>
                    updateField(
                      'versionCode',
                      Math.max(1, parseInt(e.target.value || '1', 10))
                    )
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>
          </div>

          {/* 02. Icon & Theme Studio */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                02. Icon Generator &amp; Palette
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Renders 512px Android mipmap PNG and 180px iOS Web Clip icon
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="flex items-center gap-4">
                {iconPreviewUrl ? (
                  <img
                    src={iconPreviewUrl}
                    alt="Generated app icon"
                    className="w-20 h-20 rounded-2xl border border-slate-200 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 shrink-0" />
                )}

                <div className="space-y-2">
                  <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateField('iconStyle', 'monogram')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        config.iconStyle === 'monogram'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Monogram
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField('iconStyle', 'geometric')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        config.iconStyle === 'geometric'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Geometric
                    </button>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleIconUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Upload Custom Icon</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="icon-letters"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Emblem
                  </label>
                  <input
                    id="icon-letters"
                    type="text"
                    maxLength={2}
                    value={config.iconText}
                    onChange={(e) =>
                      updateField('iconText', e.target.value.toUpperCase())
                    }
                    className="w-full px-3 py-2 text-sm font-mono text-center uppercase bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="accent-color"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Accent
                  </label>
                  <label className="flex items-center gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg cursor-pointer">
                    <input
                      id="accent-color"
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => updateField('accentColor', e.target.value)}
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-700 uppercase">
                      {config.accentColor}
                    </span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="splash-color"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Splash
                  </label>
                  <label className="flex items-center gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg cursor-pointer">
                    <input
                      id="splash-color"
                      type="color"
                      value={config.splashBackground}
                      onChange={(e) =>
                        updateField('splashBackground', e.target.value)
                      }
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-700 uppercase">
                      {config.splashBackground}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 03. Platform Behavior */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  03. Platform Capabilities
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure native WebView flags and iOS Web Clip behavior
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Platform configuration"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={platformTab === 'android'}
                  onClick={() => setPlatformTab('android')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    platformTab === 'android'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Web2APK (Android)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={platformTab === 'ios'}
                  onClick={() => setPlatformTab('ios')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    platformTab === 'ios'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Web2iOS Shortcut
                </button>
              </div>
            </div>

            {platformTab === 'android' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'pullToRefresh' as const,
                      label: 'Swipe Pull-to-Refresh',
                      hint: 'Adds SwipeRefreshLayout wrapper in MainActivity.kt',
                    },
                    {
                      key: 'offlineFallback' as const,
                      label: 'Bundled Offline Page',
                      hint: 'Loads local assets/offline.html on network loss',
                    },
                    {
                      key: 'hardwareAcceleration' as const,
                      label: 'Hardware Acceleration',
                      hint: 'Enables GPU layer rendering in AndroidManifest.xml',
                    },
                    {
                      key: 'enableZoom' as const,
                      label: 'Pinch-to-Zoom Controls',
                      hint: 'Allows multi-touch zoom inside WebView',
                    },
                    {
                      key: 'fullscreen' as const,
                      label: 'Immersive Fullscreen',
                      hint: 'Hides Android status bar during app session',
                    },
                  ].map((item) => {
                    const checked = config.androidOptions[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onChangeConfig((prev) => ({
                              ...prev,
                              androidOptions: {
                                ...prev.androidOptions,
                                [item.key]: e.target.checked,
                              },
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                        />
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            {item.label}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {item.hint}
                          </div>
                        </div>
                      </label>
                    );
                  })}

                  <div className="p-3.5 rounded-lg border border-slate-200">
                    <label
                      htmlFor="orientation-select"
                      className="block text-sm font-medium text-slate-900"
                    >
                      Screen Orientation
                    </label>
                    <select
                      id="orientation-select"
                      value={config.orientation}
                      onChange={(e) =>
                        updateField(
                          'orientation',
                          e.target.value as OrientationMode
                        )
                      }
                      className="mt-1.5 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                    >
                      <option value="portrait">Portrait Locked</option>
                      <option value="landscape">Landscape Locked</option>
                      <option value="sensor">Auto-Rotate (Sensor)</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    key: 'fullScreenWebClip' as const,
                    label: 'Standalone Full-Screen',
                    hint: 'Launches without Safari URL bar (FullScreen: true)',
                  },
                  {
                    key: 'precomposedIcon' as const,
                    label: 'Precomposed Icon Artwork',
                    hint: 'Prevents iOS gloss overlay on Home Screen icon',
                  },
                  {
                    key: 'isRemovable' as const,
                    label: 'User Removable Clip',
                    hint: 'Allows standard long-press removal from Home Screen',
                  },
                  {
                    key: 'includeShortcutRecipe' as const,
                    label: 'Include Apple Shortcut JSON',
                    hint: 'Bundles Shortcuts workflow blueprint in iOS ZIP',
                  },
                ].map((item) => {
                  const checked = config.iosOptions[item.key];
                  return (
                    <label
                      key={item.key}
                      className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            iosOptions: {
                              ...prev.iosOptions,
                              [item.key]: e.target.checked,
                            },
                          }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {item.label}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.hint}
                        </div>
                      </div>
                    </label>
                  );
                })}

                <div className="sm:col-span-2 p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      iOS Status Bar Appearance
                    </div>
                    <div className="text-xs text-slate-500">
                      Applied to apple-mobile-web-app-status-bar-style meta tag
                    </div>
                  </div>
                  <select
                    aria-label="iOS status bar style"
                    value={config.iosOptions.statusBarStyle}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        iosOptions: {
                          ...prev.iosOptions,
                          statusBarStyle: e.target.value as
                            | 'black-translucent'
                            | 'black'
                            | 'default',
                        },
                      }))
                    }
                    className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    <option value="black-translucent">Black Translucent</option>
                    <option value="black">Solid Black</option>
                    <option value="default">Default Light</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* 04. Package Downloads */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                04. Make &amp; Download Packages
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All archives are compiled directly in your browser with embedded PNG icons
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  handleDownload('apk-zip', () => downloadWeb2ApkZip(config))
                }
                disabled={busyKey === 'apk-zip'}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="text-sm font-semibold">
                    Download Web2APK (.zip)
                  </div>
                  <div className="text-xs text-blue-100 mt-0.5">
                    Gradle Kotlin project · WebAPK manifest
                  </div>
                </div>
                {downloadedKey === 'apk-zip' ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload('ios-mc', () =>
                    downloadWeb2IosMobileConfig(config)
                  )
                }
                disabled={busyKey === 'ios-mc'}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="text-sm font-semibold">
                    Download iOS .mobileconfig
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Direct Web Clip profile · 180px icon
                  </div>
                </div>
                {downloadedKey === 'ios-mc' ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload('ios-zip', () =>
                    downloadWeb2IosBundleZip(config)
                  )
                }
                disabled={busyKey === 'ios-zip'}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="text-sm font-semibold">
                    Download Web2iOS Bundle (.zip)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Profile · Shortcut JSON · Install README
                  </div>
                </div>
                {downloadedKey === 'ios-zip' ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <FileArchive className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload('html-zip', () => downloadTwoPageHtmlZip(config))
                }
                disabled={busyKey === 'html-zip'}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="text-sm font-semibold">
                    Download 2-Page Portal (.zip)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    page1-launcher.html · page2-installer.html
                  </div>
                </div>
                {downloadedKey === 'html-zip' ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <Code2 className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload('phone-html', async () =>
                    downloadPhoneSingleHtmlWebsite(config)
                  )
                }
                disabled={busyKey === 'phone-html'}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="text-sm font-semibold">
                    Save Phone File (.html)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Offline two-page builder for phone storage
                  </div>
                </div>
                {downloadedKey === 'phone-html' ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDownload('whole-site', () =>
                    downloadWholeTwoPageWebsiteZip(config)
                  )
                }
                disabled={busyKey === 'whole-site'}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="text-sm font-semibold">
                    Whole Website Code (.zip)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Full 2-page HTML site + offline phone file
                  </div>
                </div>
                {downloadedKey === 'whole-site' ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <FileArchive className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Hardware Preview & Package Specs */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <DevicePreview config={config} iconPreviewUrl={iconPreviewUrl} />

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Generated Artifacts Summary
              </h3>
              <button
                type="button"
                onClick={() => onOpenHtmlPage('html-code')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
              >
                Inspect Source Code →
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-slate-600">Android Studio Project</span>
                <span className="font-mono text-slate-900">
                  MainActivity.kt · Gradle
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-slate-600">Chrome WebAPK Manifest</span>
                <span className="font-mono text-slate-900">
                  manifest.webmanifest
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-slate-600">iOS Home Screen Profile</span>
                <span className="font-mono text-slate-900">
                  com.apple.webClip.managed
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-slate-600">Two-Page HTML Export</span>
                <span className="font-mono text-slate-900">
                  2 standalone HTML files
                </span>
              </div>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
};
