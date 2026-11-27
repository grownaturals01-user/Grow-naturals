import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { ProjectProvider } from './src/context/ProjectContext';
import { FinanceProvider } from './src/context/FinanceContext';
import { EnquiriesPipelineView } from './src/components/views/EnquiriesPipelineView';
import { Header } from './src/components/layout/Header';
import { OfflineIndicator } from './src/components/mobile/OfflineIndicator';
import fs from 'fs';

const html = ReactDOMServer.renderToString(
  <ProjectProvider>
    <FinanceProvider>
      <div id="root">
        <div className="min-h-screen">
          <OfflineIndicator />
          <Header onOpenNewProject={() => {}} onOpenIOSInstallGuide={() => {}} />
          <main className="flex-1">
            <EnquiriesPipelineView onOpenNewEnquiry={() => {}} />
          </main>
        </div>
      </div>
    </FinanceProvider>
  </ProjectProvider>
);

fs.writeFileSync('enquiries_render.html', html);
console.log('Enquiries render written, length:', html.length);
