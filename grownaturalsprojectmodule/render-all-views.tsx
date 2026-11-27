import React from 'react';
import ReactDOMServer from 'react-dom/server';
import fs from 'fs';
import { ProjectProvider } from './src/context/ProjectContext';
import { FinanceProvider } from './src/context/FinanceContext';
import { ProjectList } from './src/components/projects/ProjectList';
import { EnquiriesPipelineView } from './src/components/views/EnquiriesPipelineView';
import { ProjectDetailView } from './src/components/project-detail/ProjectDetailView';
import { DailyLedgerView } from './src/components/views/DailyLedgerView';
import { PnLAnalyticsView } from './src/components/views/PnLAnalyticsView';
import { ResourceAllocationView } from './src/components/views/ResourceAllocationView';
import { PersonalFinanceMasterView } from './src/components/finance/PersonalFinanceMasterView';
import { LoanManagementMasterView } from './src/components/finance/LoanManagementMasterView';

(global as any).window = {
  location: { href: 'http://localhost:3000' },
  addEventListener: () => {},
  removeEventListener: () => {},
  matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
};
(global as any).localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};
// navigator is already defined in Node 22

function parseHTML(html: string) {
  const root: any = { tag: 'root', attrs: {}, children: [] };
  const stack = [root];
  const tagRegex = /<\/?([a-zA-Z0-9\-]+)([^>]*)>/g;
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    const isClosing = match[0].startsWith('</');
    const isSelfClosing = match[0].endsWith('/>') || ['input', 'img', 'br', 'hr', 'meta', 'link'].includes(match[1].toLowerCase());
    const tagName = match[1].toLowerCase();
    if (isClosing) {
      if (stack.length > 1 && stack[stack.length - 1].tag === tagName) {
        stack.pop();
      }
    } else {
      const node = { tag: tagName, attrs: {}, children: [], raw: match[0] };
      const current = stack[stack.length - 1];
      current.children.push(node);
      if (!isSelfClosing) {
        stack.push(node);
      }
    }
  }
  return root;
}

function nthOfType(node: any, tag: string, n: number) {
  let count = 0;
  for (const c of node.children) {
    if (c.tag === tag) {
      count++;
      if (count === n) return c;
    }
  }
  return null;
}

function queryPath(root: any, path: [string, number][]) {
  let curr = root;
  for (const [tag, n] of path) {
    if (!curr) return null;
    curr = nthOfType(curr, tag, n);
  }
  return curr;
}

const views: Record<string, React.ReactElement> = {
  dashboard: <ProjectList onOpenNewProject={() => {}} />,
  enquiries: <EnquiriesPipelineView onOpenNewEnquiry={() => {}} />,
  project_detail: <ProjectDetailView />,
  ledger: <DailyLedgerView />,
  pnl: <PnLAnalyticsView />,
  resources: <ResourceAllocationView />,
  finance: <PersonalFinanceMasterView />,
  loans: <LoanManagementMasterView />,
};

const sel1: [string, number][] = [
  ['div', 1], // #root
  ['div', 1],
  ['main', 1],
  ['div', 1],
  ['div', 4],
  ['div', 1],
  ['div', 3],
  ['div', 1],
  ['div', 5],
  ['div', 1],
];

const sel2: [string, number][] = [
  ['div', 1],
  ['div', 1],
  ['main', 1],
  ['div', 1],
  ['div', 4],
  ['div', 1],
  ['div', 3],
  ['div', 1],
  ['div', 5],
  ['div', 2],
];

const sel3: [string, number][] = [
  ['div', 1],
  ['div', 1],
  ['main', 1],
  ['div', 1],
  ['div', 4],
  ['div', 1],
  ['div', 3],
  ['div', 1],
  ['div', 4],
  ['div', 3],
  ['div', 1],
];

const sel4: [string, number][] = [
  ['div', 1],
  ['div', 1],
  ['main', 1],
  ['div', 1],
  ['div', 4],
  ['div', 1],
  ['div', 3],
  ['div', 1],
  ['div', 4],
  ['div', 3],
  ['div', 2],
];

for (const [name, element] of Object.entries(views)) {
  const tree = (
    <ProjectProvider>
      <FinanceProvider>
        <div id="root">
          <div>
            <main>{element}</main>
          </div>
        </div>
      </FinanceProvider>
    </ProjectProvider>
  );

  try {
    const html = ReactDOMServer.renderToStaticMarkup(tree);
    const parsed = parseHTML(html);

    const r1 = queryPath(parsed, sel1);
    const r2 = queryPath(parsed, sel2);
    const r3 = queryPath(parsed, sel3);
    const r4 = queryPath(parsed, sel4);

    if (r1 || r2 || r3 || r4) {
      console.log(`\n=== MATCH IN VIEW: ${name} ===`);
      console.log('r1:', r1?.raw);
      console.log('r2:', r2?.raw);
      console.log('r3:', r3?.raw);
      console.log('r4:', r4?.raw);
    } else {
      // Let's see how deep it gets
      const p1 = queryPath(parsed, sel1.slice(0, 5)); // up to div 4
      const p2 = queryPath(parsed, sel1.slice(0, 6)); // up to div 4 > div 1
      const p3 = queryPath(parsed, sel1.slice(0, 7)); // up to div 4 > div 1 > div 3
      const p4 = queryPath(parsed, sel1.slice(0, 8)); // up to div 4 > div 1 > div 3 > div 1
      console.log(`View ${name}: div4=${!!p1}, div4>1=${!!p2}, div4>1>3=${!!p3}, div4>1>3>1=${!!p4}`);
    }
  } catch (err: any) {
    console.error(`Error in ${name}:`, err.message);
  }
}
