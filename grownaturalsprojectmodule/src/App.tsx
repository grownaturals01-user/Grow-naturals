import React, { useState, useEffect } from 'react';
import { ProjectProvider, useProjects } from './context/ProjectContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { ProjectList } from './components/projects/ProjectList';
import { ProjectDetailView } from './components/project-detail/ProjectDetailView';
import { DailyLedgerView } from './components/views/DailyLedgerView';
import { PnLAnalyticsView } from './components/views/PnLAnalyticsView';
import { EnquiriesPipelineView } from './components/views/EnquiriesPipelineView';
import { EnquiryDetailView } from './components/views/EnquiryDetailView';
import { ResourceAllocationView } from './components/views/ResourceAllocationView';
import { ExpensesFlowView } from './components/views/ExpensesFlowView';
import { CallLogsView } from './components/views/CallLogsView';
import { FinanceProvider } from './context/FinanceContext';
import { NewProjectModal } from './components/modals/NewProjectModal';
import { IPhoneBottomTabBar } from './components/mobile/IPhoneBottomTabBar';
import { IPhoneInstallGuideModal } from './components/mobile/IPhoneInstallGuideModal';
import { AndroidTopAppBar } from './components/mobile/AndroidTopAppBar';
import { AndroidBottomBar } from './components/mobile/AndroidBottomBar';
import { AndroidFloatingActionButton } from './components/mobile/AndroidFloatingActionButton';
import { AndroidNavigationDrawer } from './components/mobile/AndroidNavigationDrawer';
import { AndroidInstallGuideModal } from './components/mobile/AndroidInstallGuideModal';
import { OfflineIndicator } from './components/mobile/OfflineIndicator';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { CalculatorProvider } from './context/CalculatorContext';
import { FeedbackProvider } from './context/FeedbackContext';
import { CalculatorSidebarWidget } from './components/common/CalculatorSidebarWidget';
import { usePWAInstall } from './hooks/usePWAInstall';

const AppContent: React.FC = () => {
  const { currentView, mobilePlatform, exportWorkspaceBackup } = useProjects();
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newModalMode, setNewModalMode] = useState<'project' | 'enquiry'>('project');
  const [showIOSInstallGuide, setShowIOSInstallGuide] = useState(false);
  const [showAndroidInstallGuide, setShowAndroidInstallGuide] = useState(false);
  const [showAndroidDrawer, setShowAndroidDrawer] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const { isInstalled, isInstallable, install } = usePWAInstall();
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [storageFullWarning, setStorageFullWarning] = useState(false);

  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    const handleStorageFull = () => setStorageFullWarning(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    window.addEventListener('terraflow-storage-full', handleStorageFull);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuota);
      window.removeEventListener('terraflow-storage-full', handleStorageFull);
    };
  }, []);

  const handleDownloadBackup = () => {
    const json = exportWorkspaceBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `terraflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openNewProject = () => {
    setNewModalMode('project');
    setShowNewProjectModal(true);
  };

  const openNewEnquiry = () => {
    setNewModalMode('enquiry');
    setShowNewProjectModal(true);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#FAF8F4] text-[#1E2522] flex flex-col font-sans antialiased selection:bg-[#DDF0E4] selection:text-[#143D2B]">
      {gmpQuotaExceeded && (
        <div className="sticky top-0 z-50 w-full bg-amber-50 border-b border-amber-300 text-amber-950 px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 no-print">
          <span>
            Google Maps daily quota reached. Set up a paid API key in the{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-bold text-amber-950"
            >
              Google Maps API Setup Guide
            </a>{' '}
            to continue using map and place search features.
          </span>
          <button
            type="button"
            onClick={() => setGmpQuotaExceeded(false)}
            className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {storageFullWarning && (
        <div className="sticky top-0 z-50 w-full bg-rose-50 border-b border-rose-300 text-rose-950 px-4 py-2.5 text-xs sm:text-sm font-medium flex flex-wrap items-center justify-between gap-3 no-print">
          <span>
            Browser local storage is nearly full (often from large site photos or documents). Server sync is still active—download a backup or remove unused photos to keep offline saving fast.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="px-3 py-1 rounded-lg bg-rose-900 hover:bg-rose-950 text-white text-xs font-bold cursor-pointer"
            >
              Download Backup
            </button>
            <button
              type="button"
              onClick={() => setStorageFullWarning(false)}
              className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-bold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Offline Status Toast */}
      <div className="no-print">
        <OfflineIndicator />
      </div>

      {/* Top Header: Responsive Android Top App Bar for mobile when in Android mode, Standard Header on desktop */}
      {mobilePlatform === 'android' ? (
        <>
          {/* Mobile Screen: Material 3 Android Top App Bar */}
          <div className="sm:hidden no-print">
            <AndroidTopAppBar
              onOpenDrawer={() => setShowAndroidDrawer(true)}
              onOpenSearch={() => setShowGlobalSearch(true)}
              onOpenInstallGuide={() => setShowAndroidInstallGuide(true)}
              onOpenNewProject={() => setShowNewProjectModal(true)}
            />
          </div>
          {/* Tablet & Desktop Screen: Comprehensive TerraFlow Header */}
          <div className="hidden sm:block no-print">
            <Header
              onOpenNewProject={openNewProject}
              onOpenNewEnquiry={openNewEnquiry}
              onOpenIOSInstallGuide={() => setShowIOSInstallGuide(true)}
              onOpenAndroidInstallGuide={() => setShowAndroidInstallGuide(true)}
            />
          </div>
        </>
      ) : (
        <Header
          onOpenNewProject={openNewProject}
          onOpenNewEnquiry={openNewEnquiry}
          onOpenIOSInstallGuide={() => setShowIOSInstallGuide(true)}
          onOpenAndroidInstallGuide={() => setShowAndroidInstallGuide(true)}
        />
      )}

      {/* Main Content Area: 100% full width and responsive design */}
      <main
        className={`flex-1 w-full min-w-0 pb-24 sm:pb-16 print:p-0 print:pb-0 touch-scroll ${
          currentView === 'project-detail'
            ? 'px-1 sm:px-2 lg:px-3 py-1 sm:py-2'
            : 'px-3 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-6'
        }`}
      >
        <div key={currentView} className="animate-page-enter print:animate-none">
          {currentView === 'dashboard' && (
            <ProjectList onOpenNewProject={openNewProject} />
          )}
          {currentView === 'enquiries' && (
            <EnquiriesPipelineView onOpenNewEnquiry={openNewEnquiry} />
          )}
          {currentView === 'enquiry-detail' && <EnquiryDetailView />}
          {currentView === 'project-detail' && <ProjectDetailView />}
          {currentView === 'daily-ledger' && <DailyLedgerView />}
          {currentView === 'pnl-matrix' && <PnLAnalyticsView />}
          {currentView === 'resource-allocation' && <ResourceAllocationView />}
          {currentView === 'expenses' && <ExpensesFlowView />}
          {currentView === 'call-logs' && <CallLogsView />}
        </div>
      </main>

      {/* Footer with easy page navigation links */}
      <Footer
        onOpenNewProject={openNewProject}
        onOpenNewEnquiry={openNewEnquiry}
        onOpenSearch={() => setShowGlobalSearch(true)}
      />

      {/* Bottom Navigation & Mobile App Controls */}
      <div className="no-print">
        {mobilePlatform === 'android' ? (
          <>
            {/* Android Material 3 Bottom Navigation Bar */}
            <AndroidBottomBar onOpenDrawer={() => setShowAndroidDrawer(true)} />

            {/* Android Material 3 Floating Action Button (FAB) */}
            <AndroidFloatingActionButton
              onOpenNewProject={() => setShowNewProjectModal(true)}
              onOpenSearch={() => setShowGlobalSearch(true)}
            />

            {/* Android Material 3 Navigation Drawer */}
            <AndroidNavigationDrawer
              isOpen={showAndroidDrawer}
              onClose={() => setShowAndroidDrawer(false)}
              onOpenNewProject={() => setShowNewProjectModal(true)}
              onOpenSearch={() => setShowGlobalSearch(true)}
              onOpenInstallGuide={() => setShowAndroidInstallGuide(true)}
            />

            {/* Android Install Guide Modal */}
            <AndroidInstallGuideModal
              isOpen={showAndroidInstallGuide}
              onClose={() => setShowAndroidInstallGuide(false)}
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              onInstall={install}
            />
          </>
        ) : (
          <>
            {/* Native iPhone Bottom Tab Bar Navigation */}
            <IPhoneBottomTabBar
              onOpenNewProject={() => setShowNewProjectModal(true)}
              onOpenSearch={() => setShowGlobalSearch(true)}
              onOpenIOSInstallGuide={() => setShowIOSInstallGuide(true)}
            />

            {/* iPhone Home Screen Install Guide Modal */}
            <IPhoneInstallGuideModal
              isOpen={showIOSInstallGuide}
              onClose={() => setShowIOSInstallGuide(false)}
              isInstalled={isInstalled}
            />
          </>
        )}

        {/* Spotlight Search Modal */}
        <GlobalSearchModal
          isOpen={showGlobalSearch}
          onClose={() => setShowGlobalSearch(false)}
        />

        {/* New Project / Enquiry Modal */}
        {showNewProjectModal && (
          <NewProjectModal
            initialRecordType={newModalMode}
            onClose={() => setShowNewProjectModal(false)}
          />
        )}

        {/* Right-Side Fixed Calculator Bar & Docked Widget */}
        <CalculatorSidebarWidget />
      </div>
    </div>
  );
};

interface ErrorBoundaryProps {
  children: React.ReactNode;
}
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}
class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: any) {
    console.error("🚨 [ErrorBoundary] Caught error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '30px', margin: '20px', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', borderRadius: '12px', fontFamily: 'sans-serif' }}>
          <h3 style={{ marginTop: 0 }}>⚠️ Landscaping Suite Encountered an Error</h3>
          <p style={{ fontSize: '0.875rem' }}>{this.state.error?.message}</p>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#FFFFFF', padding: '12px', borderRadius: '8px', fontSize: '0.75rem', overflowX: 'auto' }}>
            {this.state.error?.stack}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ marginTop: '12px', padding: '6px 14px', background: '#DC2626', color: '#FFF', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
          >
            Reload Suite
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <FeedbackProvider>
        <ProjectProvider>
          <FinanceProvider>
            <CalculatorProvider>
              <AppContent />
            </CalculatorProvider>
          </FinanceProvider>
        </ProjectProvider>
      </FeedbackProvider>
    </ErrorBoundary>
  );
}
