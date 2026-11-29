import { useEffect, useState } from 'react';
import { StudioPage } from './components/StudioPage';
import { TopBar } from './components/TopBar';
import { TwoPageHtmlCodePage } from './components/TwoPageHtmlCodePage';
import { ActivePage, AppConfig, DEFAULT_APP_CONFIG } from './types/appConfig';
import { downloadCompleteMasterZip } from './utils/generators';
import { renderAppIconDataUrl } from './utils/iconRenderer';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('studio');
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [iconPreviewUrl, setIconPreviewUrl] = useState<string>('');
  const [isDownloadingMaster, setIsDownloadingMaster] = useState(false);

  useEffect(() => {
    let cancelled = false;
    renderAppIconDataUrl(config, 180, false).then((dataUrl) => {
      if (!cancelled) {
        setIconPreviewUrl(dataUrl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    config.accentColor,
    config.splashBackground,
    config.iconStyle,
    config.iconText,
    config.appName,
    config.uploadedIconDataUrl,
  ]);

  const handleSelectPage = (page: ActivePage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (page: ActivePage, sectionId: string) => {
    setActivePage(page);
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleDownloadMaster = async () => {
    setIsDownloadingMaster(true);
    try {
      await downloadCompleteMasterZip(config);
    } finally {
      setIsDownloadingMaster(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activePage={activePage}
        onSelectPage={handleSelectPage}
        onNavigateSection={handleNavigateSection}
        onDownloadMaster={handleDownloadMaster}
        isDownloading={isDownloadingMaster}
      />

      <div className="flex-1">
        {activePage === 'studio' ? (
          <StudioPage
            config={config}
            iconPreviewUrl={iconPreviewUrl}
            onChangeConfig={setConfig}
            onOpenHtmlPage={() => handleSelectPage('html-code')}
          />
        ) : (
          <TwoPageHtmlCodePage
            config={config}
            iconPreviewUrl={iconPreviewUrl}
            onBackToStudio={handleSelectPage}
          />
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            AppForge Studio · Web2APK &amp; Web2iOS Shortcut Packaging
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleSelectPage('studio')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              01. Studio Maker
            </button>
            <button
              type="button"
              onClick={() => handleSelectPage('html-code')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              02. Two-Page HTML Code
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
