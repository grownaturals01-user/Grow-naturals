import React, { useState } from 'react';
import { ProjectStage, LandscapingProject } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import {
  Check,
  ClipboardList,
  MapPin,
  Calculator,
  CalendarCheck2,
  User,
  Layers,
  Award,
  ChevronRight,
  Maximize2,
  Minimize2,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  FolderCheck,
  Building2,
  History,
  Calendar,
  Camera,
  MessageSquare,
  CalendarClock,
  Scale,
  Paperclip,
  Users
} from 'lucide-react';

export type StepperViewMode = 'bigger' | 'minimal' | 'icon';

interface StepperNavProps {
  currentStep: ProjectStage;
  completedStages: ProjectStage[];
  onSelectStep: (step: ProjectStage) => void;
  project: LandscapingProject;
  stepperMode?: StepperViewMode;
  onStepperModeChange?: (mode: StepperViewMode) => void;
  hasManagerAlert?: boolean;
}

interface StepItem {
  key: ProjectStage;
  number: string;
  title: string;
  subtitle: string;
  badge?: string | null;
  alert?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const ENQUIRY_STEPS: StepItem[] = [
  { key: 'enquiry', number: '01', title: 'Customer Enquiry', subtitle: 'Lead & Scope', icon: ClipboardList },
  { key: 'site_visit', number: '02', title: 'Site Assessment', subtitle: 'Survey & Photos', icon: MapPin },
  { key: 'quotation', number: '03', title: 'Quotation & BoQ', subtitle: 'Pricing & Approval', icon: Calculator },
];

const PROJECT_PIPELINE_STEPS: StepItem[] = [
  {
    key: 'advance_planning',
    number: '01',
    title: 'Advance & Plan',
    subtitle: 'Procurement & Crew',
    icon: CalendarCheck2,
  },
  {
    key: 'daily_operations',
    number: '02',
    title: 'Daily Operations',
    subtitle: 'Site Logs & Wages',
    icon: User,
  },
  {
    key: 'calendar',
    number: '03',
    title: 'Site Visits Calendar',
    subtitle: 'Surveys & Walkthroughs',
    icon: Calendar,
  },
  {
    key: 'resources',
    number: '04',
    title: 'Member Allocation',
    subtitle: 'Laborers, Masons & Equip',
    badge: 'Staff',
    icon: Users,
  },
  {
    key: 'phase_photos',
    number: '05',
    title: 'Site Photos',
    subtitle: 'Visual Progress & Records',
    badge: 'Gallery',
    icon: Camera,
  },
  {
    key: 'site_notes',
    number: '06',
    title: 'Daily Notes',
    subtitle: 'Supervisor Logs & Alerts',
    icon: MessageSquare,
  },
  {
    key: 'gantt',
    number: '07',
    title: 'Gantt Timeline',
    subtitle: 'Milestones & Delivery',
    icon: CalendarClock,
  },
  {
    key: 'vendor_quotes',
    number: '08',
    title: 'Vendor Quotes',
    subtitle: 'Supplier Price Comparison',
    badge: 'Quotes',
    icon: Scale,
  },
  {
    key: 'docs',
    number: '09',
    title: 'Files & Plans',
    subtitle: 'Drawings, BoQs & PDFs',
    icon: Paperclip,
  },
  {
    key: 'extra_work',
    number: '10',
    title: 'Extra Work',
    subtitle: 'Variations & Payments',
    icon: Layers,
  },
  {
    key: 'settlement',
    number: '11',
    title: 'Handover & Settled',
    subtitle: 'Final Settlement',
    icon: Award,
  },
];

const STAGE_PASTELS: Record<ProjectStage, { bg: string; text: string; activeBg: string; activeText: string; activeBorder: string; activeBadge: string }> = {
  enquiry: { bg: 'bg-[#FCF3E1]/60', text: 'text-[#6B4E1B]', activeBg: 'bg-[#FCF3E1]', activeText: 'text-[#1E1A14]', activeBorder: 'border-[#F3E5C8]', activeBadge: 'bg-black text-white' },
  site_visit: { bg: 'bg-[#E9F2FC]/60', text: 'text-[#184B8C]', activeBg: 'bg-[#E9F2FC]', activeText: 'text-[#102438]', activeBorder: 'border-[#D6E6F9]', activeBadge: 'bg-black text-white' },
  quotation: { bg: 'bg-[#EFEBFB]/60', text: 'text-[#42307D]', activeBg: 'bg-[#EFEBFB]', activeText: 'text-[#1E143B]', activeBorder: 'border-[#DFD8F7]', activeBadge: 'bg-black text-white' },
  advance_planning: { bg: 'bg-[#FCECE2]/60', text: 'text-[#7A3B1E]', activeBg: 'bg-[#FCECE2]', activeText: 'text-[#2B150C]', activeBorder: 'border-[#F5D8C6]', activeBadge: 'bg-black text-white' },
  daily_operations: { bg: 'bg-[#E2F2E8]/60', text: 'text-[#185437]', activeBg: 'bg-[#E2F2E8]', activeText: 'text-[#123825]', activeBorder: 'border-[#CBE4D4]', activeBadge: 'bg-black text-white' },
  calendar: { bg: 'bg-[#E9F2FC]/60', text: 'text-[#184B8C]', activeBg: 'bg-[#E9F2FC]', activeText: 'text-[#102438]', activeBorder: 'border-[#D6E6F9]', activeBadge: 'bg-black text-white' },
  resources: { bg: 'bg-[#E2F2E8]/60', text: 'text-[#185437]', activeBg: 'bg-[#E2F2E8]', activeText: 'text-[#123825]', activeBorder: 'border-[#CBE4D4]', activeBadge: 'bg-black text-white' },
  phase_photos: { bg: 'bg-[#EFEBFB]/60', text: 'text-[#42307D]', activeBg: 'bg-[#EFEBFB]', activeText: 'text-[#1E143B]', activeBorder: 'border-[#DFD8F7]', activeBadge: 'bg-black text-white' },
  site_notes: { bg: 'bg-[#FCF3E1]/60', text: 'text-[#6B4E1B]', activeBg: 'bg-[#FCF3E1]', activeText: 'text-[#1E1A14]', activeBorder: 'border-[#F3E5C8]', activeBadge: 'bg-black text-white' },
  gantt: { bg: 'bg-[#EFEBFB]/60', text: 'text-[#42307D]', activeBg: 'bg-[#EFEBFB]', activeText: 'text-[#1E143B]', activeBorder: 'border-[#DFD8F7]', activeBadge: 'bg-black text-white' },
  vendor_quotes: { bg: 'bg-[#FCF3E1]/60', text: 'text-[#6B4E1B]', activeBg: 'bg-[#FCF3E1]', activeText: 'text-[#1E1A14]', activeBorder: 'border-[#F3E5C8]', activeBadge: 'bg-black text-white' },
  docs: { bg: 'bg-[#F7F3EC]', text: 'text-[#5C6661]', activeBg: 'bg-[#F7F3EC]', activeText: 'text-[#1E2522]', activeBorder: 'border-[#EAE5DC]', activeBadge: 'bg-black text-white' },
  extra_work: { bg: 'bg-[#EFEBFB]/60', text: 'text-[#42307D]', activeBg: 'bg-[#EFEBFB]', activeText: 'text-[#1E143B]', activeBorder: 'border-[#DFD8F7]', activeBadge: 'bg-black text-white' },
  settlement: { bg: 'bg-[#FAE8EC]/60', text: 'text-[#7D263A]', activeBg: 'bg-[#FAE8EC]', activeText: 'text-[#2B0D15]', activeBorder: 'border-[#F2D1D9]', activeBadge: 'bg-black text-white' },
};

export const StepperNav: React.FC<StepperNavProps> = ({
  currentStep,
  completedStages,
  onSelectStep,
  project,
  stepperMode = 'bigger',
  onStepperModeChange,
  hasManagerAlert = false,
}) => {
  const { approveAndConvertToProject } = useProjects();
  const [showEnquiryArchive, setShowEnquiryArchive] = useState(false);

  const isEnquiryMode = !project.isConvertedToProject;

  // Augment project pipeline steps with dynamic badges / alerts
  const projectStepsWithMeta = PROJECT_PIPELINE_STEPS.map(step => {
    if (step.key === 'calendar' && (project.siteVisitAppointments?.length || 0) > 0) {
      return { ...step, badge: `${project.siteVisitAppointments?.length} Visits` };
    }
    if (step.key === 'docs' && (project.documents?.length || 0) > 0) {
      return { ...step, badge: `${project.documents?.length} Files` };
    }
    if (step.key === 'site_notes' && hasManagerAlert) {
      return { ...step, alert: true, badge: 'Alert' };
    }
    return step;
  });

  // Decide which steps to display based on mode
  const activeStepsList: StepItem[] = isEnquiryMode
    ? ENQUIRY_STEPS
    : showEnquiryArchive || ['enquiry', 'site_visit', 'quotation'].includes(currentStep)
    ? [...ENQUIRY_STEPS, ...projectStepsWithMeta]
    : projectStepsWithMeta;

  // Count completions
  const completedEnquiryCount = completedStages.filter(s => ['enquiry', 'site_visit', 'quotation'].includes(s)).length;
  const executionKeys: ProjectStage[] = [
    'advance_planning',
    'daily_operations',
    'calendar',
    'resources',
    'phase_photos',
    'site_notes',
    'gantt',
    'vendor_quotes',
    'docs',
    'extra_work',
    'settlement',
  ];
  const completedProjectCount = completedStages.filter(s => executionKeys.includes(s)).length;

  const handleMoveToProject = () => {
    approveAndConvertToProject(project.id);
  };

  return (
    <div className="bg-white border border-[#EAE5DC] rounded-[24px] p-3 sm:p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
      {/* Stepper Header Bar with Mode Info & View Density Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-[#F1EDE5] px-1">
        <div className="flex items-center gap-2 flex-wrap">
          <div className={`w-2.5 h-2.5 rounded-full ${isEnquiryMode ? 'bg-[#B45309]' : 'bg-[#17593A]'}`} />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#5C6661]">
            {isEnquiryMode ? 'Customer Enquiry Process (3 Steps)' : 'Project Execution Pipeline'}
          </span>
          <span className="text-[11px] font-bold text-[#1E2522] bg-[#FAF8F4] px-2.5 py-0.5 rounded-full border border-[#EAE5DC]">
            {isEnquiryMode
              ? `${completedEnquiryCount} of 3 Steps Completed`
              : `${completedProjectCount} of 11 Execution Steps Completed`}
          </span>

          {!isEnquiryMode && (
            <button
              type="button"
              onClick={() => setShowEnquiryArchive(!showEnquiryArchive)}
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 ${
                showEnquiryArchive || ['enquiry', 'site_visit', 'quotation'].includes(currentStep)
                  ? 'bg-[#E2F2E8] text-[#185437] border-[#CBE4D4]'
                  : 'bg-[#FAF8F4] text-[#5C6661] border-[#EAE5DC] hover:bg-[#F7F3EC]'
              }`}
              title="Click to view or hide the 3 Enquiry Steps records"
            >
              <FolderCheck className="w-3 h-3 text-[#185437]" />
              <span>{showEnquiryArchive ? 'Hide Enquiry Archive' : 'View Enquiry Steps (1–3)'}</span>
            </button>
          )}
        </div>

        {/* View Density Switcher (Bigger View, Minimal View, Icon View) */}
        {onStepperModeChange && (
          <div className="flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onStepperModeChange('bigger')}
              className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                stepperMode === 'bigger'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#5C6661] hover:text-[#1E2522]'
              }`}
              title="Bigger View: Detailed cards with subtitles and large numbers"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bigger View</span>
            </button>
            <button
              type="button"
              onClick={() => onStepperModeChange('minimal')}
              className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                stepperMode === 'minimal'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#5C6661] hover:text-[#1E2522]'
              }`}
              title="Minimal View: Compact horizontal pill chips"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Minimal View</span>
            </button>
            <button
              type="button"
              onClick={() => onStepperModeChange('icon')}
              className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                stepperMode === 'icon'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#5C6661] hover:text-[#1E2522]'
              }`}
              title="Icon View: Large focused tactile icons with number pips"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Icon View</span>
            </button>
          </div>
        )}
      </div>

      {/* Stepper Track */}
      <div className="w-full">
        <div className="py-1 overflow-x-auto no-scrollbar">
          <nav className="flex items-center min-w-max gap-2 sm:gap-3" aria-label="Project Execution Pipeline">
            {activeStepsList.map((step, idx) => {
              const isActive = currentStep === step.key;
              const isCompleted = completedStages.includes(step.key);
              const isCurrentStageOfProject = project.currentStage === step.key;
              const Icon = step.icon;
              const pastel = STAGE_PASTELS[step.key];

              // 1. BIGGER VIEW (Large Detailed Cards)
              if (stepperMode === 'bigger') {
                return (
                  <React.Fragment key={step.key}>
                    <button
                      type="button"
                      onClick={() => onSelectStep(step.key)}
                      className={`group flex items-start gap-3 p-3.5 sm:p-4 rounded-[20px] text-left transition-all relative border min-w-[210px] sm:min-w-[230px] cursor-pointer ${
                        isActive
                          ? `${pastel.activeBg} ${pastel.activeText} ${pastel.activeBorder} shadow-xs font-bold`
                          : isCompleted
                          ? 'bg-white hover:bg-[#FAF8F4] text-[#1E2522] border-[#EAE5DC] shadow-2xs'
                          : isCurrentStageOfProject
                          ? `${pastel.bg} ${pastel.text} border-dashed ${pastel.activeBorder} font-bold`
                          : 'bg-[#FAF8F4] text-[#5C6661] hover:text-[#1E2522] hover:bg-white border-[#EAE5DC]'
                      }`}
                    >
                      {/* Step Number / Icon Badge */}
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-mono font-black shrink-0 transition-transform group-hover:scale-105 shadow-2xs mt-0.5 ${
                          isActive
                            ? pastel.activeBadge
                            : isCompleted
                            ? 'bg-black text-white'
                            : isCurrentStageOfProject
                            ? `${pastel.activeBg} ${pastel.text}`
                            : 'bg-[#EFE9DF] text-[#5C6661]'
                        }`}
                      >
                        {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : step.number}
                      </div>

                      {/* Step Title & Subtitle */}
                      <div className="min-w-0 pr-1 flex-1">
                        <div className="flex items-center justify-between gap-1.5 leading-tight mb-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-mono font-bold opacity-75 uppercase">
                              Step {step.number}
                            </span>
                            {step.badge && (
                              <span
                                className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                                  isActive
                                    ? 'bg-white/70 text-[#1E2522]'
                                    : `${pastel.activeBg} ${pastel.activeText} border border-black/5`
                                }`}
                              >
                                {step.badge}
                              </span>
                            )}
                            {step.alert && (
                              <span className="w-2 h-2 rounded-full bg-rose-600" />
                            )}
                          </div>
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? pastel.activeText : 'text-[#6B726E]'}`} />
                        </div>
                        <div className="text-xs sm:text-sm font-black truncate mt-1">
                          {step.title}
                        </div>
                        <div className={`text-[11px] leading-tight truncate mt-0.5 ${isActive ? pastel.activeText : 'text-[#6B726E]'}`}>
                          {step.subtitle}
                        </div>
                      </div>

                      {/* Active Indicator Bar */}
                      {isActive && (
                        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-1 bg-black rounded-t-full" />
                      )}
                    </button>

                    {idx < activeStepsList.length - 1 && (
                      <ChevronRight className="w-3.5 h-3.5 text-[#D8D0C5] shrink-0" aria-hidden="true" />
                    )}
                  </React.Fragment>
                );
              }

              // 2. MINIMAL VIEW (Compact Horizontal Pills)
              if (stepperMode === 'minimal') {
                return (
                  <React.Fragment key={step.key}>
                    <button
                      type="button"
                      onClick={() => onSelectStep(step.key)}
                      className={`group flex items-center gap-2 px-3 py-1.5 rounded-full text-left transition-all relative border whitespace-nowrap cursor-pointer ${
                        isActive
                          ? `${pastel.activeBg} ${pastel.activeText} ${pastel.activeBorder} shadow-xs font-bold`
                          : isCompleted
                          ? 'bg-white hover:bg-[#FAF8F4] text-[#1E2522] border-[#EAE5DC]'
                          : isCurrentStageOfProject
                          ? `${pastel.bg} ${pastel.text} border-dashed ${pastel.activeBorder} font-bold`
                          : 'bg-[#FAF8F4] text-[#5C6661] hover:text-[#1E2522] hover:bg-white border-[#EAE5DC]'
                      }`}
                    >
                      {/* Step Number Badge */}
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                          isActive
                            ? pastel.activeBadge
                            : isCompleted
                            ? 'bg-black text-white'
                            : isCurrentStageOfProject
                            ? `${pastel.activeBg} ${pastel.text}`
                            : 'bg-[#EFE9DF] text-[#5C6661]'
                        }`}
                      >
                        {isCompleted ? <Check className="w-3 h-3 stroke-[3]" /> : step.number}
                      </div>

                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? pastel.activeText : 'text-[#6B726E]'}`} />
                      <span className="text-xs font-bold">{step.title}</span>
                      {step.badge && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                            isActive ? 'bg-white/70 text-[#1E2522]' : `${pastel.activeBg} ${pastel.activeText}`
                          }`}
                        >
                          {step.badge}
                        </span>
                      )}
                      {step.alert && <span className="w-2 h-2 rounded-full bg-rose-600" />}
                    </button>

                    {idx < activeStepsList.length - 1 && (
                      <ChevronRight className="w-3 h-3 text-[#D8D0C5] shrink-0" aria-hidden="true" />
                    )}
                  </React.Fragment>
                );
              }

              // 3. ICON VIEW (Tactile Icon Squircles with Number Badge & Tooltip Title)
              return (
                <React.Fragment key={step.key}>
                  <button
                    type="button"
                    onClick={() => onSelectStep(step.key)}
                    className={`group flex flex-col items-center justify-center gap-1.5 p-2.5 sm:p-3 rounded-[20px] transition-all relative border min-w-[76px] sm:min-w-[88px] text-center cursor-pointer ${
                      isActive
                        ? `${pastel.activeBg} ${pastel.activeText} ${pastel.activeBorder} shadow-xs font-bold`
                        : isCompleted
                        ? 'bg-white hover:bg-[#FAF8F4] text-[#1E2522] border-[#EAE5DC] shadow-2xs'
                        : isCurrentStageOfProject
                        ? `${pastel.bg} ${pastel.text} border-dashed ${pastel.activeBorder} font-bold`
                        : 'bg-[#FAF8F4] text-[#5C6661] hover:text-[#1E2522] hover:bg-white border-[#EAE5DC]'
                    }`}
                    title={`${step.number}. ${step.title}: ${step.subtitle}`}
                  >
                    {/* Concentric Icon Squircle */}
                    <div className="relative">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs ${
                          isActive
                            ? 'bg-white/90 shadow-xs'
                            : isCompleted
                            ? 'bg-[#E2F2E8]'
                            : 'bg-[#EFE9DF]/70'
                        }`}
                      >
                        <Icon className={`w-6 h-6 ${isActive ? pastel.activeText : isCompleted ? 'text-[#143D2B]' : 'text-[#6B726E]'}`} />
                      </div>

                      {/* Number Pip Floating on Top Right */}
                      <div
                        className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-black shadow-xs ${
                          isActive
                            ? pastel.activeBadge
                            : isCompleted
                            ? 'bg-black text-white'
                            : 'bg-[#EFE9DF] text-[#5C6661]'
                        }`}
                      >
                        {isCompleted ? <Check className="w-3 h-3 stroke-[3]" /> : step.number}
                      </div>

                      {step.alert && (
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-600 absolute -top-1 -left-1" />
                      )}
                    </div>

                    {/* Step Title Label */}
                    <span className="text-[10px] sm:text-[11px] font-extrabold truncate max-w-[76px] leading-tight">
                      {step.title.split(' ')[0]}
                    </span>

                    {step.badge && (
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full ${
                          isActive
                            ? 'bg-white/70 text-[#1E2522]'
                            : `${pastel.activeBg} ${pastel.activeText} border border-black/5`
                        }`}
                      >
                        {step.badge}
                      </span>
                    )}

                    {/* Active Bar */}
                    {isActive && (
                      <span className="w-4 h-1 bg-black rounded-full mt-0.5" />
                    )}
                  </button>

                  {idx < activeStepsList.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-[#D8D0C5] shrink-0" aria-hidden="true" />
                  )}
                </React.Fragment>
              );
            })}

            {/* In Enquiry Process: Prominent "Move to Project" Button after completion of the 3 steps */}
            {isEnquiryMode && (
              <>
                <ChevronRight className="w-4 h-4 text-[#17593A] shrink-0" aria-hidden="true" />

                {stepperMode === 'bigger' ? (
                  <button
                    type="button"
                    onClick={handleMoveToProject}
                    className="group flex items-start gap-3 p-3.5 sm:p-4 rounded-[20px] text-left transition-all relative border min-w-[210px] sm:min-w-[230px] cursor-pointer bg-black hover:bg-[#1E1E1E] text-white border-black shadow-sm"
                    title="Move to Project: Graduate Enquiry into Active Project Pipeline"
                  >
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-mono font-black shrink-0 shadow-2xs mt-0.5 bg-[#1D543C] text-[#A7E3BF] group-hover:scale-105 transition-transform">
                      <Sparkles className="w-4 h-4 text-[#A7E3BF]" />
                    </div>
                    <div className="min-w-0 pr-1 flex-1">
                      <div className="flex items-center justify-between gap-1 leading-tight">
                        <span className="text-[10px] font-mono font-extrabold text-[#A7E3BF] uppercase tracking-wider">
                          After Step 3
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#A7E3BF] group-hover:translate-x-1 transition-transform" />
                      </div>
                      <div className="text-xs sm:text-sm font-black truncate mt-1 text-white">
                        Move to Project
                      </div>
                      <div className="text-[11px] leading-tight truncate mt-0.5 text-[#DDF0E4]">
                        Start Projects Pipeline →
                      </div>
                    </div>
                  </button>
                ) : stepperMode === 'minimal' ? (
                  <button
                    type="button"
                    onClick={handleMoveToProject}
                    className="group flex items-center gap-2 px-4 py-2 rounded-full text-left transition-all border whitespace-nowrap cursor-pointer bg-black hover:bg-[#1E1E1E] text-white border-black shadow-xs font-bold text-xs"
                    title="Move to Project: Graduate Enquiry into active project pipeline"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#A7E3BF]" />
                    <span>Move to Project →</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleMoveToProject}
                    title="Move to Project: Graduate Enquiry into active project pipeline"
                    className="group flex flex-col items-center justify-center gap-1.5 p-2.5 sm:p-3 rounded-[20px] transition-all border min-w-[76px] sm:min-w-[88px] text-center cursor-pointer bg-black hover:bg-[#1E1E1E] text-white border-black shadow-sm"
                  >
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-[#1D543C] shadow-xs">
                      <Sparkles className="w-6 h-6 text-[#A7E3BF]" />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-black truncate max-w-[76px] leading-tight text-[#DDF0E4]">
                      Move to Proj
                    </span>
                  </button>
                )}
              </>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
};
