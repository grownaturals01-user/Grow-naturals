import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { ProjectProvider } from './src/context/ProjectContext';
import { FinanceProvider } from './src/context/FinanceContext';
import { Header } from './src/components/layout/Header';
import { OfflineIndicator } from './src/components/mobile/OfflineIndicator';
import { ProjectList } from './src/components/projects/ProjectList';
import { DailyLedgerView } from './src/components/views/DailyLedgerView';
import { PnLAnalyticsView } from './src/components/views/PnLAnalyticsView';
import { ResourceAllocationView } from './src/components/views/ResourceAllocationView';
import { PersonalFinanceMasterView } from './src/components/finance/PersonalFinanceMasterView';
import { LoanManagementMasterView } from './src/components/finance/LoanManagementMasterView';
import { EnquiriesPipelineView } from './src/components/views/EnquiriesPipelineView';
import fs from 'fs';

const views = {
  dashboard: <ProjectList onOpenNewProject={() => {}} />,
  enquiries: <EnquiriesPipelineView onOpenNewEnquiry={() => {}} />,
  dailyLedger: <DailyLedgerView />,
  pnl: <PnLAnalyticsView />,
  resource: <ResourceAllocationView />,
  expenses: <PersonalFinanceMasterView />,
  loans: <LoanManagementMasterView />
};

for (const [name, component] of Object.entries(views)) {
  try {
    const html = ReactDOMServer.renderToString(
      <ProjectProvider>
        <FinanceProvider>
          <div id="root">
            <div className="min-h-screen">
              <OfflineIndicator />
              <Header onOpenNewProject={() => {}} onOpenIOSInstallGuide={() => {}} />
              <main className="flex-1">
                {component}
              </main>
            </div>
          </div>
        </FinanceProvider>
      </ProjectProvider>
    );
    fs.writeFileSync(`render_${name}.html`, html);
    console.log(`Rendered ${name}: length ${html.length}`);
  } catch (err: any) {
    console.log(`Error rendering ${name}:`, err.message);
  }
}
