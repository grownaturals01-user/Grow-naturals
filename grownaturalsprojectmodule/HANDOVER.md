# TerraFlow Landscaping OS — Developer Handover & Architecture Guide

Welcome to the **TerraFlow Landscaping OS** codebase. This comprehensive handover document is prepared for incoming software engineers, tech leads, and QA specialists. It provides complete end-to-end guidance on architecture, business workflows, mathematical models, resource scheduling algorithms, database schemas, and integration points.

---

## Table of Contents
1. [Executive Summary & Product Mission](#1-executive-summary--product-mission)
2. [Architecture & Technology Stack](#2-architecture--technology-stack)
3. [Directory Layout & Code Organization](#3-directory-layout--code-organization)
4. [The 7-Step Landscaping Business Workflow](#4-the-7-step-landscaping-business-workflow)
5. [Financial Calculation Engine & Mathematical Formulae](#5-financial-calculation-engine--mathematical-formulae)
6. [Budget Consumption & Warning System (>80% Rule)](#6-budget-consumption--warning-system-80-rule)
7. [Member Allocation & Multi-Task Conflict Validation Engine](#7-member-allocation--multi-task-conflict-validation-engine)
8. [Data Models & Schema Specifications](#8-data-models--schema-specifications)
9. [Recommended Backend Architecture & API Contracts](#9-recommended-backend-architecture--api-contracts)
10. [Local Storage, State Hydration & Clean Slate Operations](#10-local-storage-state-hydration--clean-slate-operations)
11. [Developer Commands & Verification Guide](#11-developer-commands--verification-guide)

---

## 1. Executive Summary & Product Mission

**TerraFlow Landscaping OS** is an enterprise-grade project lifecycle and operations management platform designed specifically for landscape architecture firms, horticulture contractors, and outdoor hardscape/softscape builders.

Unlike conventional civil construction or generic task boards (Jira, Asana, Trello), landscaping operations have unique constraints:
- **Living Materials & Soil Health**: Flora acclimatization, turf establishment, irrigation hydraulic pressure, and seasonal soil amendments (pH, red loam, microbial blends).
- **Phased Mobilization & Cashflow**: Strict multi-tier payment milestones (typically 50% mobilization advance, 40% mid-progress sod/irrigation installation, 10% post-handover retention).
- **Daily Site Operations & Micro-Ledger**: Daily wage disbursement for skilled artisans (stone masons, irrigation plumbers) and helpers, daily site supervisors, plus site-level micro-expenses (team tea/snacks, meals, diesel fuel, local tempo transport).
- **Member-Only Resource Allocation**: Heavy machinery/equipment options have been removed in favor of direct crew management (Lead Supervisors, Agronomists, Irrigation Plumbers, Turf Masters, Stone Masons).
- **Budget Overrun Guardrails**: Real-time detection of site expenses exceeding 80% of contracted quotations to preserve operational gross margins.

---

## 2. Architecture & Technology Stack

- **Client Runtime**: React 18 (SPA) built with TypeScript with strict compiler checks (`tsc --noEmit`).
- **Build Tooling & Bundler**: Vite 5+ with HMR in dev and tree-shaken static production builds.
- **Styling**: Tailwind CSS configured via modern `@import "tailwindcss";` directive in `src/index.css`.
  - Palette: Grounded landscape tones (Emerald primary `#065f46`, Forest `#047857`, Sand/Stone `#f5f5f4`, Amber alert `#d97706`, Rose overrun `#e11d48`).
- **Icons**: `lucide-react` for consistent, accessible iconography.
- **State Management**: Centralized single-store context (`ProjectContext.tsx`) with optimistic UI updates and local persistence.
- **Export Engine**: Client-side RFC 4180 CSV export service (`src/utils/pnlExportService.ts`) with UTF-8 BOM encoding for seamless Microsoft Excel, Google Sheets, and Apple Numbers compatibility.

---

## 3. Directory Layout & Code Organization

```text
/
├── HANDOVER.md                                # This handover specification document
├── package.json                              # Node dependencies and scripts
├── vite.config.ts                            # Vite build configuration
├── tsconfig.json                             # TypeScript compiler options
├── src/
│   ├── App.tsx                               # Root orchestrator with view router and modals
│   ├── main.tsx                              # React DOM root entry
│   ├── index.css                             # Global Tailwind styles & font settings
│   │
│   ├── types/
│   │   └── landscaping.ts                    # Single source of truth for all domain interfaces
│   │
│   ├── context/
│   │   └── ProjectContext.tsx                # Master state provider (CRUD, alerts, scheduling)
│   │
│   ├── data/
│   │   └── mockLandscapingData.ts            # Fixture seeds (DEMO_...) and clean initial state (INITIAL_...)
│   │
│   ├── utils/
│   │   ├── calculations.ts                   # Financial calculation engine & aggregators
│   │   └── pnlExportService.ts               # Formatted CSV/Excel report generation
│   │
│   └── components/
│       ├── layout/
│       │   ├── Header.tsx                    # Top navigation, views toggle, Clear & Demo actions
│       │   └── KpiOverview.tsx               # Portfolio financial KPI banner (cards/compact)
│       │
│       ├── projects/
│       │   └── ProjectList.tsx               # Active projects grid/table, filter, search, empty states
│       │
│       ├── views/
│       │   ├── EnquiriesPipelineView.tsx     # Pre-construction sales pipeline & revision tracking
│       │   ├── DailyLedgerView.tsx           # Company-wide consolidated daily operations ledger
│       │   ├── PnLAnalyticsView.tsx          # Realized margin matrix with >80% budget warning banner
│       │   └── ResourceAllocationView.tsx    # Member timeline matrix, multi-task validation, filter
│       │
│       ├── project-detail/
│       │   ├── ProjectDetailView.tsx         # Tabbed workspace for active project
│       │   ├── StepperNav.tsx                # 7-step interactive progress navigation
│       │   ├── ProjectGanttTimeline.tsx      # Milestone visual timeline
│       │   ├── ProjectDocumentsSection.tsx   # PDF/CAD/Contracts/Photo upload repository
│       │   ├── ConstructionPhasePhotos.tsx   # Before / During / After photo gallery
│       │   ├── SiteNotesFeed.tsx             # Supervisor site notes & logs
│       │   ├── SiteVisitsCalendarView.tsx    # Scheduled site visit appointments calendar
│       │   └── VendorPriceComparison.tsx     # Multi-vendor procurement benchmarking
│       │
│       ├── steps/
│       │   ├── Step1Enquiry.tsx              # Client requirements & material change history
│       │   ├── Step2SiteVisit.tsx            # Soil parameters (pH, soil type, drainage, sunlight)
│       │   ├── Step3Quotation.tsx            # Bill of Quantities (BOQ), AI auto-quote, taxes
│       │   ├── Step4Planning.tsx             # 50% mobilization advance payment & supervisor assignment
│       │   ├── Step5DailyOperations.tsx      # Daily worker wages, meals, tea, fuel, tempo ledger
│       │   ├── Step6ExtraWorkPayments.tsx    # Variation orders, extra work client approvals, part-payments
│       │   └── Step7CompletionSettlement.tsx # Final client handover, warranty terms, clearance
│       │
│       ├── dashboard/
│       │   └── PendingCollectionsModule.tsx  # Accounts receivable tracking with WhatsApp/Email reminders
│       │
│       ├── modals/
│       │   ├── NewProjectModal.tsx           # Create enquiry or active project
│       │   ├── AssignResourceModal.tsx       # Member task scheduler with collision detection
│       │   ├── AddResourceModal.tsx          # Add team member to company roster
│       │   ├── ConflictResolutionDrawer.tsx  # 1-click reassignment & reschedule drawer
│       │   ├── PnLExportModal.tsx            # CSV/Excel export modal for single/portfolio P&L
│       │   ├── PrintableQuotationModal.tsx   # Printable PDF/client invoice preview
│       │   ├── PrintableSettlementModal.tsx  # Final completion certificate & settlement sheet
│       │   ├── AiQuickQuoteModal.tsx         # AI landscape item estimator assistant
│       │   └── PaymentReminderModal.tsx      # Multi-client statement generator
```

---

## 4. The 7-Step Landscaping Business Workflow

The application guides landscape contractors through seven distinct operational phases. A project can exist in an pre-conversion state (Enquiry) or an active contracted state (Converted Project).

```
[ Step 1: Customer Enquiry ]
            │
            ▼
[ Step 2: Site Survey & Soil Assessment ]
            │
            ▼
[ Step 3: Itemized Commercial Quotation (BOQ) ]
            │ (Approval & Conversion)
            ▼
[ Step 4: Advance Mobilization & Supervisor Planning ]
            │ (50% Advance Received)
            ▼
[ Step 5: Daily Site Operations & Labour Ledger ]
            │
            ▼
[ Step 6: Extra Work / Variations & Part Payments ]
            │
            ▼
[ Step 7: Completion Handover & Final Settlement ]
```

### Detailed Step Specifications:

1. **Step 1 — Enquiry & Requirements (`Step1Enquiry.tsx`)**:
   - Captures client contact, site location, plot square footage, and desired landscape elements (e.g., Bermuda lawn, Kadappa stone paving, vertical green wall, drip irrigation).
   - Includes **Material Change History**: Tracks when client changes specifications, automatically calculating the delta between revision budgets and logging who requested it.

2. **Step 2 — Site Survey & Soil Assessment (`Step2SiteVisit.tsx`)**:
   - Captures agronomic ground realities: Soil pH rating (acidic/neutral/alkaline), soil texture (Red Sandy Loam, Clay, Black Cotton, Silt), daily sunlight exposure (hours/day), water source pressure, and slope/drainage.
   - Includes appointment booking calendar for landscape architects.

3. **Step 3 — Commercial Quotation & Bill of Quantities (`Step3Quotation.tsx`)**:
   - Categorized line items: Softscape (Plants & Grass), Hardscape (Stone, Pavers), Irrigation, Lighting, Masonry/Civil, and Labor/Services.
   - Computes: Subtotal, Discount, Tax (GST/VAT percentage), and Final Contract Total.
   - Includes **Vendor Price Comparison** submodule to compare supplier prices for gravel, turf sod, and HDPE pipes.
   - Action: "Approve & Convert to Active Project" locks in the baseline budget.

4. **Step 4 — Advance Mobilization & Supervisor Planning (`Step4Planning.tsx`)**:
   - Enforces mobilization discipline: Tracks required advance (default 50%), payment date, transaction reference number, and receipt code.
   - Assigns Lead Site Supervisor with daily rate and contact details.

5. **Step 5 — Daily Site Operations & Labour Ledger (`Step5DailyOperations.tsx`)**:
   - Logs daily site activities: Date, work performed, skilled artisan count (masons, plumbers) and daily helper count with daily wage calculation.
   - Tracks daily incidental site expenses: Tea & snacks, food/meals, generator diesel fuel, local transport tempo.
   - Supervisor cost is auto-calculated based on supervisor salary rate.

6. **Step 6 — Extra Work & Part Payments (`Step6ExtraWorkPayments.tsx`)**:
   - Manages variation orders: Extra planter boxes, additional sprinkler heads, boulder placement.
   - Tracks status: `Pending Approval`, `Approved`, `In Progress`, `Completed`, `Rejected`.
   - Records mid-project part-payments received from the client with payment mode and bank reference.

7. **Step 7 — Completion Handover & Final Settlement (`Step7CompletionSettlement.tsx`)**:
   - Final accounts reconciliation: Contract value + approved extra works - total payments received = outstanding balance.
   - Generates completion certificate number, records client sign-off, defines warranty terms (e.g., 30-day grass replacement, 90-day pump warranty), and verifies worker/vendor payments are fully cleared.

---

## 5. Financial Calculation Engine & Mathematical Formulae

All business financial calculations are consolidated in `src/utils/calculations.ts` in the pure function `calculateProjectFinancials(project: LandscapingProject): FinancialOverview`.

### Core Mathematical Formulae:

1. **Quotation Base Value**:
   $$\text{Subtotal} = \sum (\text{item.quantity} \times \text{item.unitPrice})$$
   $$\text{Net After Discount} = \max(0, \text{Subtotal} - \text{discountAmount})$$
   $$\text{Tax Amount} = \text{Net After Discount} \times \left(\frac{\text{taxPercent}}{100}\right)$$
   $$\text{Base Contract Value} = \text{Net After Discount} + \text{Tax Amount}$$

2. **Approved Extra Work Addition**:
   $$\text{Approved Extra Works} = \sum_{\text{status} = \text{'Approved' or 'Completed'}} \text{item.amount}$$
   $$\text{Total Contract Value} = \text{Base Contract Value} + \text{Approved Extra Works}$$

3. **Cumulative Cash Inflow (Total Collected)**:
   $$\text{Advance Received} = \text{step4Planning.advanceReceivedAmount}$$
   $$\text{Part Payments} = \sum \text{step6ExtraWork.partPayments.amount}$$
   $$\text{Final Settlement} = \text{step7Settlement.finalSettlementPaymentReceived}$$
   $$\text{Total Collected} = \text{Advance Received} + \text{Part Payments} + \text{Final Settlement}$$

4. **Accrued Site Expenses**:
   $$\text{Daily Wages} = \sum_{\text{logs}} (\text{skilledCount} \times \text{skilledRate} + \text{helperCount} \times \text{helperRate} + \text{contractAmount})$$
   $$\text{Supervisor Cost} = \text{totalDaysWorked} \times \text{supervisorSalaryDailyRate}$$
   $$\text{Site Micro-Expenses} = \sum_{\text{logs}} (\text{tea} + \text{meals} + \text{fuel} + \text{tempo} + \text{misc})$$
   $$\text{Site Materials Delivered} = \sum_{\text{logs}} \text{materialCost}$$
   $$\text{Total Expenses} = \text{Daily Wages} + \text{Supervisor Cost} + \text{Site Micro-Expenses} + \text{Site Materials Delivered}$$

5. **Profitability & Receivables**:
   $$\text{Realized Profit} = \text{Total Collected} - \text{Total Expenses}$$
   $$\text{Projected Profit} = \text{Total Contract Value} - \text{Total Expenses}$$
   $$\text{Realized Margin \%} = \begin{cases} \left(\frac{\text{Realized Profit}}{\text{Total Collected}}\right) \times 100 & \text{if Total Collected} > 0 \\ 0 & \text{otherwise} \end{cases}$$
   $$\text{Outstanding Receivable} = \max(0, \text{Total Contract Value} - \text{Total Collected})$$
   $$\text{Collection Progress \%} = \min\left(100, \text{round}\left(\frac{\text{Total Collected}}{\text{Total Contract Value}} \times 100\right)\right)$$

---

## 6. Budget Consumption & Warning System (>80% Rule)

To prevent site managers from overruning client budgets on site wages and deliveries, the system incorporates an automated budget consumption audit layer in `PnLAnalyticsView.tsx`:

### Burn Rate Formula:
$$\text{Burn Percent} = \begin{cases} \text{round}\left(\left(\frac{\text{Total Expenses}}{\text{Total Contract Value}}\right) \times 100\right) & \text{if Total Contract Value} > 0 \\ 0 & \text{otherwise} \end{cases}$$

### Warning Threshold Rules:
- **Over Budget ($\ge 100\%$)**: Marked with critical **rose red** styling (`bg-rose-50`, `border-l-rose-500`, red badge `Over Budget`). Indicates actual expenses exceed total contract value.
- **High Burn Warning ($80\% \le \text{Burn} < 100\%$)**: Marked with warning **amber** styling (`bg-amber-50`, `border-l-amber-500`, amber badge `High Burn`).
- **Healthy Burn ($< 80\%$)**: Standard clean presentation with emerald progress meters.

### UI Alert Manifestations:
1. **Interactive Banner**: Summarizes all projects exceeding 80% consumption with direct drilldown.
2. **Visual Meter**: Gradient progress bar showing exact remaining budget or overrun margin.
3. **Filter Toggle**: 1-click filter for `>80% Warning`, `Healthy`, and `All`.
4. **Header Alert Counter**: Live badge on the application header notifying leadership of budget alerts.

---

## 7. Member Allocation & Multi-Task Conflict Validation Engine

All heavy machinery and vehicle options have been eliminated from the allocation architecture. The system models **human team members exclusively** (`CompanyResource.type === 'team_member'`).

### Core Resource Components:
- **`ResourceAllocationView.tsx`**: Matrix grid, Team Roster cards, Shift Agenda.
- **`AssignResourceModal.tsx`**: Schedule a crew member for a date range, task role, daily cost, and shift.
- **`ConflictResolutionDrawer.tsx`**: Slide-over drawer providing 1-click reassignment or rescheduling.

### Multi-Task Collision Detection Algorithm:
The validation engine ensures that a crew member is not assigned to two different project sites or tasks on the same calendar day:

```typescript
// Map key: `${resourceId}_${YYYY-MM-DD}` -> ResourceAssignment[]
const multiTaskValidationMap = useMemo(() => {
  const map = new Map<string, ResourceAssignment[]>();
  resourceAssignments.forEach(asg => {
    const dates = getDatesInRange(asg.startDate, asg.endDate);
    dates.forEach(dateStr => {
      const key = `${asg.resourceId}_${dateStr}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(asg);
    });
  });
  return map;
}, [resourceAssignments]);
```

### Visual Collision Warnings:
- If `multiTaskValidationMap.get(key).length > 1`:
  - Matrix cell background tints to **amber-50** with an amber border.
  - A prominent `⚠️ Multi-Task (N)` warning pill with `AlertTriangle` icon is rendered.
  - **Rich Interactive Tooltip**: Hovering or clicking reveals each conflicting project code, task title, and shift, plus a 1-click **Resolve Conflict** button that opens `ConflictResolutionDrawer`.

### Date-Specific Availability Filter:
Project managers can toggle between:
- **All Team Members**: Full company roster.
- **Available Members Only**: Filtered to members who have **zero** assigned tasks on the selected date.
- Column headers in the matrix can be clicked to quickly set the target date for availability inspection.

---

## 8. Data Models & Schema Specifications

The authoritative TypeScript types are defined in `/src/types/landscaping.ts`.

### Key Entity Structures:

#### 1. `LandscapingProject`
```typescript
interface LandscapingProject {
  id: string;
  code: string;                          // e.g. "LP-2026-081"
  title: string;
  currentStage: ProjectStage;            // 'enquiry' | 'site_visit' | 'quotation' | 'advance_planning' | 'daily_operations' | 'extra_work' | 'settlement'
  completedStages: ProjectStage[];
  isConvertedToProject: boolean;
  convertedDate?: string;
  createdAt: string;
  updatedAt: string;
  currency: Currency;                    // '₹' | '$' | '€' | '£' | 'AED'
  step1Enquiry: EnquiryData;
  step2SiteVisit: SiteVisitData;
  step3Quotation: QuotationData;
  step4Planning: PlanningData;
  step5DailyOperations: DailyOperationLog[];
  step6ExtraWork: ExtraWorkData;
  step7Settlement: SettlementData;
  documents?: ProjectDocument[];
  siteVisitAppointments?: SiteVisitAppointment[];
  materialComparisons?: MaterialComparison[];
  siteNotes?: SiteNote[];
}
```

#### 2. `CompanyResource` (Team Member Only)
```typescript
interface CompanyResource {
  id: string;
  type: 'team_member';                   // Exclusively team_member
  name: string;
  roleOrModel: string;                   // e.g. "Lead Horticulturist", "Stone Mason Lead"
  category: string;                      // e.g. "Agronomy & Flora", "Irrigation & Hydraulics"
  phoneOrPlate?: string;
  dailyRate: number;
  status: 'active' | 'maintenance' | 'inactive';
  avatarOrColor?: string;
  specsOrSkills?: string[];
}
```

#### 3. `ResourceAssignment`
```typescript
interface ResourceAssignment {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceType: 'team_member';
  projectId: string;
  projectCode: string;
  projectTitle: string;
  clientName: string;
  startDate: string;                     // 'YYYY-MM-DD'
  endDate: string;                       // 'YYYY-MM-DD'
  shift: 'Full Day' | 'Morning (8am - 1pm)' | 'Afternoon (1pm - 6pm)' | 'Night Shift';
  taskRole: string;
  dailyCost: number;
  notes?: string;
  status: 'Confirmed' | 'Tentative' | 'Completed';
  assignedBy?: string;
}
```

#### 4. `ProjectMilestone` (Gantt Schedule & Estimated Completion)
```typescript
interface ProjectMilestone {
  id: string;
  title: string;
  startDate: string;                     // 'YYYY-MM-DD'
  targetEndDate: string;                 // Target deadline
  estimatedCompletionDate?: string;      // Explicit estimated completion date
  progressPercent: number;               // 0 to 100
  status: 'Pending' | 'In Progress' | 'Completed' | 'Delayed';
  phase?: string;                        // e.g. "Site Clearing", "Hardscaping", "Lawn Turf"
  assignee?: string;
  priority?: 'Normal' | 'High' | 'Critical Path';
  notes?: string;
}
```

---

## 9. Recommended Backend Architecture & API Contracts

When connecting TerraFlow to a persistent database (PostgreSQL with Drizzle ORM or Firebase Firestore), use the following relational schema mapping:

### Relational PostgreSQL Schema (Drizzle ORM):

```sql
-- Projects Table
CREATE TABLE landscaping_projects (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  current_stage VARCHAR(32) NOT NULL DEFAULT 'enquiry',
  is_converted_to_project BOOLEAN NOT NULL DEFAULT FALSE,
  converted_date DATE,
  currency VARCHAR(8) NOT NULL DEFAULT '₹',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  step1_enquiry JSONB NOT NULL DEFAULT '{}'::jsonb,
  step2_site_visit JSONB NOT NULL DEFAULT '{}'::jsonb,
  step3_quotation JSONB NOT NULL DEFAULT '{}'::jsonb,
  step4_planning JSONB NOT NULL DEFAULT '{}'::jsonb,
  step6_extra_work JSONB NOT NULL DEFAULT '{}'::jsonb,
  step7_settlement JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Daily Operations Ledger Table (1-to-many from project)
CREATE TABLE daily_operation_logs (
  id VARCHAR(64) PRIMARY KEY,
  project_id VARCHAR(64) REFERENCES landscaping_projects(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  work_summary TEXT NOT NULL,
  skilled_count INT DEFAULT 0,
  skilled_rate NUMERIC(10,2) DEFAULT 0,
  helper_count INT DEFAULT 0,
  helper_rate NUMERIC(10,2) DEFAULT 0,
  contract_labour_amount NUMERIC(10,2) DEFAULT 0,
  supervisor_salary_share NUMERIC(10,2) DEFAULT 0,
  expenses JSONB DEFAULT '[]'::jsonb,
  materials JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Company Team Members
CREATE TABLE company_members (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  role_title VARCHAR(128) NOT NULL,
  category VARCHAR(64) NOT NULL,
  phone VARCHAR(32),
  daily_rate NUMERIC(10,2) NOT NULL,
  status VARCHAR(16) DEFAULT 'active',
  skills TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Resource Assignments Table
CREATE TABLE member_assignments (
  id VARCHAR(64) PRIMARY KEY,
  resource_id VARCHAR(64) REFERENCES company_members(id) ON DELETE CASCADE,
  project_id VARCHAR(64) REFERENCES landscaping_projects(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  shift VARCHAR(32) NOT NULL,
  task_role VARCHAR(255) NOT NULL,
  daily_cost NUMERIC(10,2) NOT NULL,
  status VARCHAR(24) DEFAULT 'Confirmed',
  assigned_by VARCHAR(128),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_assignment_dates ON member_assignments(resource_id, start_date, end_date);
```

### Recommended RESTful API Endpoints:

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/projects` | `GET` | List all projects and enquiries with financial summaries |
| `/api/projects` | `POST` | Create a new project or client enquiry |
| `/api/projects/:id` | `GET` | Retrieve single project document and its full step tree |
| `/api/projects/:id` | `PUT` | Update project stage or step data |
| `/api/projects/:id/daily-logs` | `POST` | Add a daily site log with workers, supervisor, and meals |
| `/api/projects/:id/convert` | `POST` | Approve enquiry and convert to active contracted project |
| `/api/members` | `GET` | Retrieve active roster of company team members |
| `/api/members` | `POST` | Register a new team member |
| `/api/assignments` | `GET` | Query shift assignments within a `?startDate=&endDate=` window |
| `/api/assignments` | `POST` | Schedule shift assignment with conflict check |
| `/api/assignments/:id` | `PUT` | Reassign or reschedule member shift assignment |
| `/api/assignments/:id` | `DELETE` | Cancel shift assignment |

---

## 10. Local Storage, State Hydration & Clean Slate Operations

TerraFlow uses browser `localStorage` to ensure zero data loss during prototyping, field site use, and reloads.

### Storage Keys in Use:
- `terraflow_landscaping_projects_v2`: Serialized array of `LandscapingProject[]`.
- `terraflow_company_resources_v2`: Serialized array of `CompanyResource[]`.
- `terraflow_resource_assignments_v2`: Serialized array of `ResourceAssignment[]`.
- `terraflow_currency_v2`: Preferred active currency (`₹` default).

### Clean Slate Mode & Demo Seeding:
- By default, initial arrays are empty:
  - `INITIAL_LANDSCAPING_PROJECTS = []`
  - `INITIAL_COMPANY_RESOURCES = []`
  - `INITIAL_RESOURCE_ASSIGNMENTS = []`
- In `Header.tsx`:
  - **Clear Data Button** (`Trash2`): Prompts the user and triggers `clearAllData()` in `ProjectContext.tsx`. Clears memory state and resets localStorage to empty arrays `[]`.
  - **Load Sample Data Button** (`Sparkles` / `RotateCcw`): Triggers `seedDemoData()`, which populates the rich pre-configured demo set (`DEMO_LANDSCAPING_PROJECTS`, `DEMO_COMPANY_RESOURCES`, `DEMO_RESOURCE_ASSIGNMENTS`) for presentation, QA, or testing.

---

## 11. Developer Commands & Verification Guide

### Quick Start:
```bash
# Install node dependencies
npm install

# Start local Vite development server
npm run dev

# Run TypeScript compilation and strict static type checking
npm run lint

# Compile optimized static bundle for production
npm run build
```

### Pre-Deployment Verification Checklist:
- [x] `npm run lint` (`tsc --noEmit`) passes with 0 errors.
- [x] `npm run build` (`vite build`) completes cleanly.
- [x] Projects list displays friendly empty state when `projects.length === 0`.
- [x] Daily Ledger view displays empty placeholder row when no logs exist.
- [x] P&L matrix disables CSV export gracefully if no projects exist.
- [x] Multi-task collision detection correctly identifies and highlights team members scheduled on multiple tasks on identical dates.
- [x] Budget warning banner appears when actual site expenses reach $\ge 80\%$ of contracted quotation value.
- [x] Pure team member allocation operates with zero references to heavy equipment/machinery.

---
*Document Version: 2.4.0 — Maintained by TerraFlow Engineering Team.*
