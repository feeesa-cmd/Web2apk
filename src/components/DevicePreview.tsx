import React, { useState } from 'react';
import { RefreshCw, Share, Wifi } from 'lucide-react';
import { AppConfig } from '../types/appConfig';

interface DevicePreviewProps {
  config: AppConfig;
  iconPreviewUrl: string;
}

type PreviewMode = 'android' | 'ios';

export const DevicePreview: React.FC<DevicePreviewProps> = ({
  config,
  iconPreviewUrl,
}) => {
  const [mode, setMode] = useState<PreviewMode>('android');

  const displayHost = (() => {
    try {
      return new URL(config.targetUrl).host;
    } catch {
      return config.targetUrl || 'example.com';
    }
  })();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Live Target Preview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'android'
              ? 'Android WebView APK shell'
              : 'iOS Home Screen Web Clip'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Preview platform"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'android'}
            onClick={() => setMode('android')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'android'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Web2APK
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'ios'}
            onClick={() => setMode('ios')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'ios'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Web2iOS
          </button>
        </div>
      </div>

      {/* Hardware Frame */}
      <div className="py-6 flex justify-center">
        {mode === 'android' ? (
          <div className="w-[268px] rounded-[30px] bg-slate-900 p-2.5 shadow-sm">
            <div className="rounded-[22px] overflow-hidden bg-white flex flex-col h-[460px]">
              {/* Android Status Bar */}
              {!config.androidOptions.fullscreen && (
                <div
                  className="px-4 py-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums"
                  style={{
                    backgroundColor: config.splashBackground,
                    color: '#F8FAFC',
                  }}
                >
                  <span>10:48</span>
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-950/70 border border-white/20" />
                  <div className="flex items-center gap-1.5">
                    <Wifi className="w-3 h-3" aria-hidden="true" />
                    <span>98%</span>
                  </div>
                </div>
              )}

              {/* App Header Strip inside WebView */}
              <div
                className="px-4 py-3 flex items-center justify-between text-white"
                style={{ backgroundColor: config.accentColor }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {iconPreviewUrl && (
                    <img
                      src={iconPreviewUrl}
                      alt={`${config.appName} launcher icon`}
                      className="w-7 h-7 rounded-lg object-cover shrink-0 border border-white/25"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {config.appName || 'Web App'}
                    </div>
                    <div className="text-[10px] opacity-80 truncate font-mono">
                      {displayHost}
                    </div>
                  </div>
                </div>
                {config.androidOptions.pullToRefresh && (
                  <RefreshCw className="w-3.5 h-3.5 opacity-85 shrink-0" aria-hidden="true" />
                )}
              </div>

              {/* Simulated WebView Canvas */}
              <div className="flex-1 bg-slate-50 p-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <div className="text-[11px] font-medium text-slate-500">
                      MainActivity WebView
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1 truncate">
                      {config.targetUrl || 'https://example.com'}
                    </div>
                    <div className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      Hardware acceleration{' '}
                      {config.androidOptions.hardwareAcceleration
                        ? 'active'
                        : 'off'}
                      {' · '}
                      {config.androidOptions.enableZoom
                        ? 'Pinch zoom on'
                        : 'Fixed viewport'}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="h-2.5 w-3/4 rounded bg-slate-200" />
                    <div className="h-2.5 w-full rounded bg-slate-200/80" />
                    <div className="h-2.5 w-5/6 rounded bg-slate-200/70" />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                  <span>v{config.versionName}</span>
                  <span>minSdk 24</span>
                </div>
              </div>

              {/* Android Gesture Bar */}
              <div className="bg-white py-2 flex justify-center">
                <div className="w-20 h-1 rounded-full bg-slate-300" />
              </div>
            </div>
          </div>
        ) : (
          <div className="w-[268px] rounded-[34px] bg-slate-900 p-2.5 shadow-sm">
            <div
              className="rounded-[26px] overflow-hidden flex flex-col justify-between h-[460px] p-4"
              style={{
                background: `linear-gradient(160deg, ${config.splashBackground} 0%, #1E293B 100%)`,
              }}
            >
              {/* iOS Dynamic Island & Status */}
              <div className="flex items-center justify-between text-[11px] font-medium text-white tabular-nums px-1">
                <span>10:48</span>
                <div className="w-16 h-4 rounded-full bg-black" />
                <span>5G</span>
              </div>

              {/* iOS Home Screen Shortcut Placement */}
              <div className="flex-1 flex flex-col items-center justify-center">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="flex flex-col items-center gap-1.5 opacity-40">
                    <div className="w-12 h-12 rounded-[13px] bg-white/15" />
                    <span className="text-[10px] text-white/70">Notes</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    {iconPreviewUrl ? (
                      <img
                        src={iconPreviewUrl}
                        alt={`${config.shortName} iOS shortcut icon`}
                        className="w-12 h-12 rounded-[13px] object-cover shadow-md ring-1 ring-white/25"
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-[13px]"
                        style={{ backgroundColor: config.accentColor }}
                      />
                    )}
                    <span className="text-[10px] font-medium text-white truncate max-w-[56px]">
                      {config.shortName || 'App'}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 opacity-40">
                    <div className="w-12 h-12 rounded-[13px] bg-white/15" />
                    <span className="text-[10px] text-white/70">Files</span>
                  </div>
                </div>

                <div className="w-full rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 text-white">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>Web Clip Profile</span>
                    <Share className="w-3 h-3 opacity-80" aria-hidden="true" />
                  </div>
                  <div className="text-[11px] text-white/75 font-mono truncate mt-1">
                    {displayHost}
                  </div>
                  <div className="text-[10px] text-white/60 mt-1.5">
                    {config.iosOptions.fullScreenWebClip
                      ? 'Launches standalone full-screen'
                      : 'Opens inside Safari'}
                  </div>
                </div>
              </div>

              {/* iOS Dock + Home Indicator */}
              <div className="space-y-3">
                <div className="h-12 rounded-2xl bg-white/12 border border-white/10 flex items-center justify-around px-3">
                  <div className="w-8 h-8 rounded-lg bg-white/20" />
                  <div className="w-8 h-8 rounded-lg bg-white/20" />
                  <div className="w-8 h-8 rounded-lg bg-white/20" />
                  <div className="w-8 h-8 rounded-lg bg-white/20" />
                </div>
                <div className="flex justify-center">
                  <div className="w-24 h-1 rounded-full bg-white/70" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Unboxed Tabular Summary Strip */}
      <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
        <div>
          <span className="text-slate-500 block">Bundle Identifier</span>
          <span className="font-mono text-slate-900 truncate block mt-0.5">
            {config.packageId}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Release Version</span>
          <span className="font-mono tabular-nums text-slate-900 block mt-0.5">
            {config.versionName} (Code {config.versionCode})
          </span>
        </div>
      </div>
    </div>
  );
};
