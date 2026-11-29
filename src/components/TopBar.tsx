import React from 'react';
import { Download } from 'lucide-react';
import { ActivePage } from '../types/appConfig';

interface TopBarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  onNavigateSection: (page: ActivePage, sectionId: string) => void;
  onDownloadMaster: () => void;
  isDownloading: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  onSelectPage,
  onNavigateSection,
  onDownloadMaster,
  isDownloading,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectPage('studio')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          AppForge
        </button>

        {/* Zone 2: 4 concise single-line text links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onSelectPage('studio')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activePage === 'studio'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            01. Studio Maker
          </button>
          <button
            type="button"
            onClick={() => onSelectPage('html-code')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activePage === 'html-code'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            02. Two-Page HTML
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('studio', 'presets-bar')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Presets
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('html-code', 'deployment-matrix')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Package Guide
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadMaster}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isDownloading ? 'Packing...' : 'Download Bundle'}</span>
          </button>
        </div>
      </div>

      {/* Mobile 2-page switcher row (compact, respects 15% mobile sticky cap) */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 bg-slate-50">
        <button
          type="button"
          onClick={() => onSelectPage('studio')}
          className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
            activePage === 'studio'
              ? 'bg-white text-slate-900 border border-slate-200'
              : 'text-slate-600'
          }`}
        >
          01. Studio Maker
        </button>
        <button
          type="button"
          onClick={() => onSelectPage('html-code')}
          className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
            activePage === 'html-code'
              ? 'bg-white text-slate-900 border border-slate-200'
              : 'text-slate-600'
          }`}
        >
          02. Two-Page HTML
        </button>
      </div>
    </header>
  );
};
