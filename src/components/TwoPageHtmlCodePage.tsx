import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Smartphone,
} from 'lucide-react';
import { ActivePage, AppConfig } from '../types/appConfig';
import {
  downloadSingleHtmlFile,
  generateAndroidFiles,
  generateMobileConfigXml,
  generateTwoPageHtmlCode,
  slugifyAppName,
} from '../utils/generators';
import { dataUrlToBase64 } from '../utils/iconRenderer';
import {
  downloadPhoneSingleHtmlWebsite,
  downloadWholeTwoPageWebsiteZip,
  generateLinkedTwoPageWebsite,
  generateWholePhoneSingleHtml,
} from '../utils/selfWebsiteExporter';

interface TwoPageHtmlCodePageProps {
  config: AppConfig;
  iconPreviewUrl: string;
  onBackToStudio: (page: ActivePage) => void;
}

type CodeFileTab =
  | 'phone-full'
  | 'site-p1'
  | 'site-p2'
  | 'page1'
  | 'page2'
  | 'mobileconfig'
  | 'manifest'
  | 'activity';

type ViewMode = 'code' | 'preview';

export const TwoPageHtmlCodePage: React.FC<TwoPageHtmlCodePageProps> = ({
  config,
  iconPreviewUrl,
  onBackToStudio,
}) => {
  const [activeFile, setActiveFile] = useState<CodeFileTab>('phone-full');
  const [viewMode, setViewMode] = useState<ViewMode>('code');
  const [copied, setCopied] = useState(false);

  const slug = slugifyAppName(config.appName);

  const phoneSingleHtml = useMemo(
    () => generateWholePhoneSingleHtml(config),
    [config]
  );

  const { studioPage1Html, inspectorPage2Html } = useMemo(
    () => generateLinkedTwoPageWebsite(config),
    [config]
  );

  const { page1Html, page2Html } = useMemo(
    () => generateTwoPageHtmlCode(config, iconPreviewUrl),
    [config, iconPreviewUrl]
  );

  const androidFiles = useMemo(() => generateAndroidFiles(config), [config]);

  const mobileConfigXml = useMemo(
    () =>
      generateMobileConfigXml(
        config,
        iconPreviewUrl ? dataUrlToBase64(iconPreviewUrl) : ''
      ),
    [config, iconPreviewUrl]
  );

  const mainActivityEntry = useMemo(() => {
    const found = Object.entries(androidFiles).find(([path]) =>
      path.endsWith('MainActivity.kt')
    );
    return found ? found[1] : '';
  }, [androidFiles]);

  const fileMap: Record<
    CodeFileTab,
    { filename: string; label: string; content: string; isHtml: boolean }
  > = {
    'phone-full': {
      filename: 'appforge-studio-phone.html',
      label: 'Whole Phone HTML',
      content: phoneSingleHtml,
      isHtml: true,
    },
    'site-p1': {
      filename: 'page1-studio.html',
      label: 'Site Page 1',
      content: studioPage1Html,
      isHtml: true,
    },
    'site-p2': {
      filename: 'page2-code.html',
      label: 'Site Page 2',
      content: inspectorPage2Html,
      isHtml: true,
    },
    page1: {
      filename: 'page1-launcher.html',
      label: 'App Launcher HTML',
      content: page1Html,
      isHtml: true,
    },
    page2: {
      filename: 'page2-installer.html',
      label: 'App Installer HTML',
      content: page2Html,
      isHtml: true,
    },
    mobileconfig: {
      filename: `${slug}-web2ios.mobileconfig`,
      label: 'iOS .mobileconfig',
      content: mobileConfigXml,
      isHtml: false,
    },
    manifest: {
      filename: 'AndroidManifest.xml',
      label: 'AndroidManifest.xml',
      content: androidFiles['app/src/main/AndroidManifest.xml'] || '',
      isHtml: false,
    },
    activity: {
      filename: 'MainActivity.kt',
      label: 'MainActivity.kt',
      content: mainActivityEntry,
      isHtml: false,
    },
  };

  const currentFile = fileMap[activeFile];
  const lineCount = currentFile.content.split('\n').length;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadCurrent = () => {
    if (currentFile.isHtml) {
      downloadSingleHtmlFile(currentFile.filename, currentFile.content);
    } else {
      const blob = new Blob([currentFile.content], {
        type: 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = currentFile.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Page 2 Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl space-y-2.5">
          <div className="text-xs font-medium text-slate-500">
            Page 02 · Whole Website Code &amp; Phone File Downloader
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Save the whole two-page website or run it offline on your phone
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Download <span className="font-mono text-slate-800">appforge-studio-phone.html</span> to run the complete Web2APK + Web2iOS maker directly from phone storage, or export the linked two-page HTML website archive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onBackToStudio('studio')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Page 1</span>
          </button>
          <button
            type="button"
            onClick={() => downloadPhoneSingleHtmlWebsite(config)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save Phone File (.html)</span>
          </button>
          <button
            type="button"
            onClick={() => downloadWholeTwoPageWebsiteZip(config)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Whole Website (.zip)</span>
          </button>
        </div>
      </section>

      {/* Code & Live Preview Workbench */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(Object.keys(fileMap) as CodeFileTab[]).map((tabKey) => {
              const active = activeFile === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => {
                    setActiveFile(tabKey);
                    if (!fileMap[tabKey].isHtml && viewMode === 'preview') {
                      setViewMode('code');
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fileMap[tabKey].label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {currentFile.isHtml && (
              <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg mr-1">
                <button
                  type="button"
                  onClick={() => setViewMode('code')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'code'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>HTML Code</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'preview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Live Render</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCurrent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save {currentFile.filename}</span>
            </button>
          </div>
        </div>

        {/* File Info Bar */}
        <div className="px-5 py-2.5 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono text-slate-700">{currentFile.filename}</span>
          <span className="font-mono tabular-nums">
            {lineCount} lines · {(currentFile.content.length / 1024).toFixed(1)} KB
          </span>
        </div>

        {/* Viewport: Code or Sandboxed HTML Render */}
        {viewMode === 'preview' && currentFile.isHtml ? (
          <div className="bg-slate-100 p-4">
            <iframe
              title={`Preview of ${currentFile.filename}`}
              srcDoc={currentFile.content}
              sandbox="allow-scripts allow-popups"
              className="w-full h-[580px] bg-white rounded-lg border border-slate-200"
            />
          </div>
        ) : (
          <div className="bg-slate-950 text-slate-100 overflow-x-auto max-h-[580px]">
            <pre className="p-5 text-xs font-mono leading-relaxed tabular-nums">
              <code>{currentFile.content}</code>
            </pre>
          </div>
        )}
      </section>

      {/* Deployment & Phone File Guide */}
      <section id="deployment-matrix" className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Phone Storage &amp; Deployment Reference
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            How to open the saved HTML file on Android/iPhone or deploy the two-page website
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                <th className="py-3 px-5 font-medium">Download Package</th>
                <th className="py-3 px-5 font-medium">File Name</th>
                <th className="py-3 px-5 font-medium">Works Offline on Phone</th>
                <th className="py-3 px-5 font-medium">How to Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              <tr className="hover:bg-slate-50/60">
                <td className="py-3.5 px-5 font-medium text-slate-900">
                  Single-File Phone Website
                </td>
                <td className="py-3.5 px-5 font-mono text-slate-600">
                  appforge-studio-phone.html
                </td>
                <td className="py-3.5 px-5 text-slate-600">
                  Yes · Zero external scripts
                </td>
                <td className="py-3.5 px-5 text-slate-600">
                  Save to Downloads / Files app and open in Chrome, Safari, or HTML Viewer
                </td>
              </tr>
              <tr className="hover:bg-slate-50/60">
                <td className="py-3.5 px-5 font-medium text-slate-900">
                  Two-Page Website Code
                </td>
                <td className="py-3.5 px-5 font-mono text-slate-600">
                  page1-studio.html + page2-code.html
                </td>
                <td className="py-3.5 px-5 text-slate-600">
                  Yes · Synced via localStorage
                </td>
                <td className="py-3.5 px-5 text-slate-600">
                  Extract ZIP and upload to GitHub Pages, Netlify, or Cloudflare Pages
                </td>
              </tr>
              <tr className="hover:bg-slate-50/60">
                <td className="py-3.5 px-5 font-medium text-slate-900">
                  Web2APK + Web2iOS Outputs
                </td>
                <td className="py-3.5 px-5 font-mono text-slate-600">
                  .zip &amp; .mobileconfig
                </td>
                <td className="py-3.5 px-5 text-slate-600">
                  Generated inside phone browser
                </td>
                <td className="py-3.5 px-5 text-slate-600">
                  Build APK with Gradle or install .mobileconfig in iOS Settings
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
