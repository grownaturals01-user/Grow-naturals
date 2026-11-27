import React, { useState, useMemo, useEffect } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import { DateRangePicker, DateRange } from '../common/DateRangePicker';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  EditActionButton,
  DeleteActionButton,
  EDIT_PILL_BUTTON_BASE,
} from '../common/ActionIconButtons';
import {
  Users,
  Warehouse,
  Trees,
  Calendar,
  Pencil,
  Trash2,
  Plus,
  X,
  ArrowUpRight,
  Package,
  Coins,
  ChevronDown,
  ChevronUp,
  Building2,
  Zap,
} from 'lucide-react';

export interface WorkplaceCardData {
  id: string;
  title: string;
  type: 'RETAIL SHOP' | 'WAREHOUSE' | 'LANDSCAPING SITE';
  location: string;
  supervisor: string;
  status: 'Active Workplace' | 'Standby' | 'Completed';
  assignedWorkers?: number;
  manDays?: number;
  incurredCost?: number;
  disbursedCost?: number;
}

export interface ProjectMaterialItem {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  quantityDesc: string;
  locationDesc: string;
  amount: number;
  date: string;
}

export interface ProjectPettyCashItem {
  id: string;
  projectId: string;
  projectName: string;
  category: string;
  description: string;
  location: string;
  amount: number;
  date: string;
}

const STORAGE_KEY_WORKPLACES = 'terraflow_workplace_cards_v4';
const STORAGE_KEY_MATERIALS = 'terraflow_project_daily_materials_v4';
const STORAGE_KEY_PETTYCASH = 'terraflow_project_daily_pettycash_v4';

export const DailyOperationsSummaryWidget: React.FC = () => {
  const { projects, currency, setCurrentView } = useProjects();
  const { confirmAction, showToast } = useFeedback();

  // Date Range state matching Daily Project Operations & Expense Register page
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: '',
    endDate: '',
  });
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [activeSubTab, setActiveSubTab] = useState<'materials' | 'petty-cash'>('materials');
  const [showMaterialsPreview, setShowMaterialsPreview] = useState(true);

  // Helper to format date range label
  const getDateRangeLabel = () => {
    if (!dateRange.startDate && !dateRange.endDate) {
      return 'All Dates Recorded';
    }
    if (dateRange.startDate && dateRange.endDate) {
      if (dateRange.startDate === dateRange.endDate) {
        return dateRange.startDate;
      }
      return `${dateRange.startDate} – ${dateRange.endDate}`;
    }
    if (dateRange.startDate) {
      return `From ${dateRange.startDate}`;
    }
    return `Up to ${dateRange.endDate}`;
  };

  // 6 initial workplace cards matching Screenshot 2026-11-10 at 2.00.04 PM exactly
  const initialWorkplaces: WorkplaceCardData[] = useMemo(() => [
    {
      id: 'wp-1',
      title: 'Retail Plant Shop - MG Road',
      type: 'RETAIL SHOP',
      location: 'Shop #14, Nursery Arcade, MG Road',
      supervisor: 'Deepak Sharma',
      status: 'Active Workplace',
      assignedWorkers: 3,
      manDays: 3,
      incurredCost: 1200,
      disbursedCost: 1200,
    },
    {
      id: 'wp-2',
      title: 'Central Warehouse & Dispatch Depot',
      type: 'WAREHOUSE',
      location: 'Depot Shed 4, Ring Road Bypass',
      supervisor: 'Rajesh Kumar',
      status: 'Active Workplace',
      assignedWorkers: 4,
      manDays: 4,
      incurredCost: 1800,
      disbursedCost: 1400,
    },
    {
      id: 'wp-3',
      title: 'Green Valley Villa Landscaping',
      type: 'LANDSCAPING SITE',
      location: 'Sector 8B, Green Valley Villas',
      supervisor: 'Ramesh Kumar',
      status: 'Active Workplace',
      assignedWorkers: 2,
      manDays: 2,
      incurredCost: 1150,
      disbursedCost: 650,
    },
    {
      id: 'wp-4',
      title: 'Palm Grove Farmhouse Turf & Irrigation',
      type: 'LANDSCAPING SITE',
      location: 'Plot 22, Palm Grove Enclave',
      supervisor: 'Murugan P.',
      status: 'Active Workplace',
      assignedWorkers: 2,
      manDays: 1,
      incurredCost: 500,
      disbursedCost: 150,
    },
    {
      id: 'wp-5',
      title: 'Urban Terrace Zen Garden - Hiranandani',
      type: 'LANDSCAPING SITE',
      location: 'Penthouse 1802, Hiranandani Towers',
      supervisor: 'Karthik S.',
      status: 'Active Workplace',
      assignedWorkers: 1,
      manDays: 1,
      incurredCost: 480,
      disbursedCost: 480,
    },
    {
      id: 'wp-6',
      title: 'Highway Bypass Tree Afforestation',
      type: 'LANDSCAPING SITE',
      location: 'Km 42-48, NH-44 Green Belt Corridor',
      supervisor: 'Anand V.',
      status: 'Active Workplace',
      assignedWorkers: 2,
      manDays: 1,
      incurredCost: 550,
      disbursedCost: 0,
    },
  ], []);

  // Default seed materials
  const initialMaterials: ProjectMaterialItem[] = useMemo(() => [
    {
      id: 'mat-1',
      projectId: 'wp-3',
      projectName: 'Green Valley Villa Landscaping',
      name: 'Organic Vermicompost',
      quantityDesc: '60 kg',
      locationDesc: 'Potting Shed B',
      amount: 1800,
      date: '2026-11-10',
    },
    {
      id: 'mat-2',
      projectId: 'wp-4',
      projectName: 'Palm Grove Farmhouse Turf & Irrigation',
      name: 'Coco Peat Compressed Bricks',
      quantityDesc: '20 blocks',
      locationDesc: 'Germination Trays',
      amount: 1200,
      date: '2026-11-10',
    },
    {
      id: 'mat-3',
      projectId: 'wp-1',
      projectName: 'Retail Plant Shop - MG Road',
      name: 'Drip Micro-Tubes & Emitters',
      quantityDesc: '15 pcs',
      locationDesc: 'Polyhouse 2 Repair',
      amount: 650,
      date: '2026-11-10',
    },
    {
      id: 'mat-4',
      projectId: 'wp-5',
      projectName: 'Urban Terrace Zen Garden - Hiranandani',
      name: 'Organic Neem Oil Bio-Spray',
      quantityDesc: '2 liters',
      locationDesc: 'Mother Plant Block',
      amount: 750,
      date: '2026-11-10',
    },
    {
      id: 'mat-5',
      projectId: 'wp-6',
      projectName: 'Highway Bypass Tree Afforestation',
      name: 'Poly Seedling Nursery Bags',
      quantityDesc: '250 bags',
      locationDesc: 'Potting Bed 2',
      amount: 450,
      date: '2026-11-10',
    },
    {
      id: 'mat-6',
      projectId: 'wp-3',
      projectName: 'Green Valley Villa Landscaping',
      name: 'Red Soil & Sand Blend Mix',
      quantityDesc: '4 tons',
      locationDesc: 'Zone 1 Lawn Bed',
      amount: 3200,
      date: '2026-11-09',
    },
    {
      id: 'mat-7',
      projectId: 'wp-4',
      projectName: 'Palm Grove Farmhouse Turf & Irrigation',
      name: 'Bermuda Grass Turf Rolls',
      quantityDesc: '150 sq.ft',
      locationDesc: 'Front Patio Lawn',
      amount: 2400,
      date: '2026-11-09',
    },
  ], []);

  // Default seed petty cash
  const initialPettyCash: ProjectPettyCashItem[] = useMemo(() => [
    {
      id: 'pc-1',
      projectId: 'wp-3',
      projectName: 'Green Valley Villa Landscaping',
      category: 'Chai & Snacks',
      description: 'Morning Site Muster Chai & Biscuits',
      location: 'Green Valley Site Office',
      amount: 420,
      date: '2026-11-10',
    },
    {
      id: 'pc-2',
      projectId: 'wp-4',
      projectName: 'Palm Grove Farmhouse Turf & Irrigation',
      category: 'Fuel',
      description: 'Mini Diesel for Soil Compactor & Vibrator',
      location: 'HPCL Sarjapur Road Bunk',
      amount: 850,
      date: '2026-11-10',
    },
    {
      id: 'pc-3',
      projectId: 'wp-2',
      projectName: 'Central Warehouse & Dispatch Depot',
      category: 'Hardware',
      description: 'GI Tie Wire & PVC Thread Seal Tape',
      location: 'Local Hardware Store',
      amount: 380,
      date: '2026-11-10',
    },
    {
      id: 'pc-4',
      projectId: 'wp-3',
      projectName: 'Green Valley Villa Landscaping',
      category: 'Logistics',
      description: 'Tempo Trip Carting for Top Soil Dump',
      location: 'Gate 2 Entrance',
      amount: 600,
      date: '2026-11-09',
    },
    {
      id: 'pc-5',
      projectId: 'wp-1',
      projectName: 'Retail Plant Shop - MG Road',
      category: 'Chai & Snacks',
      description: 'Evening Refreshment for Shop Sales Staff',
      location: 'Nursery Canteen',
      amount: 280,
      date: '2026-11-09',
    },
  ], []);

  // Persistent States
  const [workplaces, setWorkplaces] = useState<WorkplaceCardData[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_WORKPLACES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return initialWorkplaces;
  });

  const [materials, setMaterials] = useState<ProjectMaterialItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MATERIALS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return initialMaterials;
  });

  const [pettyCash, setPettyCash] = useState<ProjectPettyCashItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PETTYCASH);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return initialPettyCash;
  });

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORKPLACES, JSON.stringify(workplaces));
    } catch {}
  }, [workplaces]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MATERIALS, JSON.stringify(materials));
    } catch {}
  }, [materials]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PETTYCASH, JSON.stringify(pettyCash));
    } catch {}
  }, [pettyCash]);

  // Workplace Modals & Forms
  const [editingWorkplace, setEditingWorkplace] = useState<WorkplaceCardData | null>(null);
  const [isNewWorkplaceModalOpen, setIsNewWorkplaceModalOpen] = useState(false);
  const [viewingMusterWorkplace, setViewingMusterWorkplace] = useState<WorkplaceCardData | null>(null);

  const [formWpTitle, setFormWpTitle] = useState('');
  const [formWpType, setFormWpType] = useState<'RETAIL SHOP' | 'WAREHOUSE' | 'LANDSCAPING SITE'>('LANDSCAPING SITE');
  const [formWpLocation, setFormWpLocation] = useState('');
  const [formWpSupervisor, setFormWpSupervisor] = useState('');

  // Materials Modal & Form State
  const [editingMaterial, setEditingMaterial] = useState<ProjectMaterialItem | null>(null);
  const [isNewMaterialModalOpen, setIsNewMaterialModalOpen] = useState(false);
  const [formMatName, setFormMatName] = useState('');
  const [formMatQuantity, setFormMatQuantity] = useState('');
  const [formMatLocation, setFormMatLocation] = useState('');
  const [formMatProject, setFormMatProject] = useState('');
  const [formMatAmount, setFormMatAmount] = useState('');

  // Petty Cash Modal & Form State
  const [editingPettyCash, setEditingPettyCash] = useState<ProjectPettyCashItem | null>(null);
  const [isNewPettyCashModalOpen, setIsNewPettyCashModalOpen] = useState(false);
  const [formPcCategory, setFormPcCategory] = useState('Chai & Snacks');
  const [formPcDescription, setFormPcDescription] = useState('');
  const [formPcLocation, setFormPcLocation] = useState('');
  const [formPcProject, setFormPcProject] = useState('');
  const [formPcAmount, setFormPcAmount] = useState('');

  // Filter materials and petty cash based on DateRange and Site selection
  const filteredMaterials = useMemo(() => {
    return materials.filter(m => {
      // 1. Site Filter
      if (selectedProjectId !== 'all') {
        const matchedProj = projects.find(p => p.id === selectedProjectId);
        if (matchedProj) {
          const matchId = m.projectId === selectedProjectId;
          const matchTitle = m.projectName.toLowerCase().includes(matchedProj.title.toLowerCase()) ||
                             matchedProj.title.toLowerCase().includes(m.projectName.toLowerCase());
          if (!matchId && !matchTitle) return false;
        }
      }

      // 2. Date Range Filter
      const itemDate = m.date || '2026-11-10';
      if (dateRange.startDate && itemDate < dateRange.startDate) return false;
      if (dateRange.endDate && itemDate > dateRange.endDate) return false;

      return true;
    });
  }, [materials, selectedProjectId, dateRange, projects]);

  const filteredPettyCash = useMemo(() => {
    return pettyCash.filter(p => {
      // 1. Site Filter
      if (selectedProjectId !== 'all') {
        const matchedProj = projects.find(proj => proj.id === selectedProjectId);
        if (matchedProj) {
          const matchId = p.projectId === selectedProjectId;
          const matchTitle = p.projectName.toLowerCase().includes(matchedProj.title.toLowerCase()) ||
                             matchedProj.title.toLowerCase().includes(p.projectName.toLowerCase());
          if (!matchId && !matchTitle) return false;
        }
      }

      // 2. Date Range Filter
      const itemDate = p.date || '2026-11-10';
      if (dateRange.startDate && itemDate < dateRange.startDate) return false;
      if (dateRange.endDate && itemDate > dateRange.endDate) return false;

      return true;
    });
  }, [pettyCash, selectedProjectId, dateRange, projects]);

  const totalMaterialsAmount = useMemo(() => filteredMaterials.reduce((s, m) => s + m.amount, 0), [filteredMaterials]);
  const totalPettyCashAmount = useMemo(() => filteredPettyCash.reduce((s, p) => s + p.amount, 0), [filteredPettyCash]);

  // Workplace Handlers
  const handleOpenEditWorkplace = (wp: WorkplaceCardData) => {
    setEditingWorkplace(wp);
    setFormWpTitle(wp.title);
    setFormWpType(wp.type);
    setFormWpLocation(wp.location);
    setFormWpSupervisor(wp.supervisor);
  };

  const handleOpenAddWorkplace = () => {
    setEditingWorkplace(null);
    setFormWpTitle('');
    setFormWpType('LANDSCAPING SITE');
    setFormWpLocation('');
    setFormWpSupervisor('');
    setIsNewWorkplaceModalOpen(true);
  };

  const handleSaveWorkplace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formWpTitle.trim()) return;

    if (editingWorkplace) {
      setWorkplaces(prev =>
        prev.map(w =>
          w.id === editingWorkplace.id
            ? {
                ...w,
                title: formWpTitle.trim(),
                type: formWpType,
                location: formWpLocation.trim() || 'Site Area',
                supervisor: formWpSupervisor.trim() || 'Operations Lead',
              }
            : w
        )
      );
      setEditingWorkplace(null);
    } else {
      const newWp: WorkplaceCardData = {
        id: `wp-${Date.now()}`,
        title: formWpTitle.trim(),
        type: formWpType,
        location: formWpLocation.trim() || 'Site Area',
        supervisor: formWpSupervisor.trim() || 'Operations Lead',
        status: 'Active Workplace',
        assignedWorkers: 2,
        manDays: 1,
        incurredCost: 600,
        disbursedCost: 400,
      };
      setWorkplaces(prev => [newWp, ...prev]);
      setIsNewWorkplaceModalOpen(false);
    }
  };

  const handleDeleteWorkplace = async (id: string) => {
    const ok = await confirmAction({
      title: 'Remove Workplace?',
      message: 'Remove this workplace card from the Daily Operations summary?',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (ok) {
      setWorkplaces(prev => prev.filter(w => w.id !== id));
      showToast('Workplace removed.', 'info');
    }
  };

  // Material Actions
  const handleOpenEditMaterial = (mat: ProjectMaterialItem) => {
    setEditingMaterial(mat);
    setFormMatName(mat.name);
    setFormMatQuantity(mat.quantityDesc);
    setFormMatLocation(mat.locationDesc);
    setFormMatProject(mat.projectName);
    setFormMatAmount(String(mat.amount));
  };

  const handleOpenAddMaterial = () => {
    setEditingMaterial(null);
    setFormMatName('');
    setFormMatQuantity('20 kg');
    setFormMatLocation('Nursery Shed B');
    setFormMatProject(workplaces[0]?.title || 'Green Valley Villa Landscaping');
    setFormMatAmount('850');
    setIsNewMaterialModalOpen(true);
  };

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMatName.trim()) return;

    const amt = Math.max(0, parseFloat(formMatAmount) || 0);

    if (editingMaterial) {
      setMaterials(prev =>
        prev.map(m =>
          m.id === editingMaterial.id
            ? {
                ...m,
                name: formMatName.trim(),
                quantityDesc: formMatQuantity.trim() || '1 unit',
                locationDesc: formMatLocation.trim() || 'Site Area',
                projectName: formMatProject.trim() || 'General Site',
                amount: amt,
              }
            : m
        )
      );
      setEditingMaterial(null);
    } else {
      const newMat: ProjectMaterialItem = {
        id: `mat-${Date.now()}`,
        projectId: `proj-${Date.now()}`,
        name: formMatName.trim(),
        quantityDesc: formMatQuantity.trim() || '1 unit',
        locationDesc: formMatLocation.trim() || 'Site Area',
        projectName: formMatProject.trim() || 'General Site',
        amount: amt,
        date: dateRange.startDate || '2026-11-10',
      };
      setMaterials(prev => [newMat, ...prev]);
      setIsNewMaterialModalOpen(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    const ok = await confirmAction({
      title: 'Delete Material Log?',
      message: 'Are you sure you want to delete this material log?',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (ok) {
      setMaterials(prev => prev.filter(m => m.id !== id));
      showToast('Material log deleted.', 'info');
    }
  };

  // Petty Cash Actions
  const handleOpenEditPettyCash = (pc: ProjectPettyCashItem) => {
    setEditingPettyCash(pc);
    setFormPcCategory(pc.category);
    setFormPcDescription(pc.description);
    setFormPcLocation(pc.location);
    setFormPcProject(pc.projectName);
    setFormPcAmount(String(pc.amount));
  };

  const handleOpenAddPettyCash = () => {
    setEditingPettyCash(null);
    setFormPcCategory('Chai & Snacks');
    setFormPcDescription('');
    setFormPcLocation('Site Office');
    setFormPcProject(workplaces[0]?.title || 'Green Valley Villa Landscaping');
    setFormPcAmount('350');
    setIsNewPettyCashModalOpen(true);
  };

  const handleSavePettyCash = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPcDescription.trim()) return;

    const amt = Math.max(0, parseFloat(formPcAmount) || 0);

    if (editingPettyCash) {
      setPettyCash(prev =>
        prev.map(p =>
          p.id === editingPettyCash.id
            ? {
                ...p,
                category: formPcCategory.trim() || 'General',
                description: formPcDescription.trim(),
                location: formPcLocation.trim() || 'Site',
                projectName: formPcProject.trim() || 'General Site',
                amount: amt,
              }
            : p
        )
      );
      setEditingPettyCash(null);
    } else {
      const newPc: ProjectPettyCashItem = {
        id: `pc-${Date.now()}`,
        projectId: `proj-${Date.now()}`,
        category: formPcCategory.trim() || 'General',
        description: formPcDescription.trim(),
        location: formPcLocation.trim() || 'Site',
        projectName: formPcProject.trim() || 'General Site',
        amount: amt,
        date: dateRange.startDate || '2026-11-10',
      };
      setPettyCash(prev => [newPc, ...prev]);
      setIsNewPettyCashModalOpen(false);
    }
  };

  const handleDeletePettyCash = async (id: string) => {
    const ok = await confirmAction({
      title: 'Delete Petty Cash Log?',
      message: 'Are you sure you want to delete this petty cash voucher?',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (ok) {
      setPettyCash(prev => prev.filter(p => p.id !== id));
      showToast('Petty cash log deleted.', 'info');
    }
  };

  return (
    <div className="w-full bg-white rounded-[24px] p-3 sm:p-4 border border-neutral-200/80 shadow-2xs animate-fade-in font-sans space-y-2.5">
      {/* ========================================================================= */}
      {/* 1. COMPACT TOP HEADER & UNIFIED CONTROLS BAR (MINIMAL & HIGH VISIBILITY)  */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-2.5 border-b border-neutral-100">
        {/* Left: Title + Active Timeframe Tag */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Users className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E2522] tracking-tight leading-tight">
              Daily Operations Summary
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#185437] border border-[#CBE4D4]">
              {getDateRangeLabel()}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6661] bg-[#FAF8F4] px-2.5 py-0.5 rounded-full border border-[#EAE5DC]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#17593A]"></span>
              Live
            </span>
          </div>
        </div>

        {/* Right: Date Range Picker, Site Selector, Mode Pills, and Action Button */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* 1. Date Range Picker (Timeframe) */}
          <DateRangePicker
            dateRange={dateRange}
            totalMatchingCount={activeSubTab === 'materials' ? filteredMaterials.length : filteredPettyCash.length}
            onChange={(newRange) => {
              setDateRange(newRange);
            }}
          />

          {/* 2. Project Site Selector */}
          <div className="shrink-0">
            <HeaderStyleDropdown
              label="Site"
              icon={<Building2 className="w-3.5 h-3.5" />}
              title="Select Landscaping Site"
              value={selectedProjectId}
              onChange={val => setSelectedProjectId(val)}
              options={[
                {
                  value: 'all',
                  label: 'All Project Sites',
                  badge: projects.length,
                  description: 'Aggregated view of all job sites',
                },
                ...projects.map(p => ({
                  value: p.id,
                  label: p.title,
                  description: `${p.code} • ${p.step1Enquiry?.clientName || 'Private Client'}`,
                  badge: null,
                })),
              ]}
              className="w-auto"
              size="sm"
            />
          </div>

          {/* 3. Mode Switcher Pills */}
          <div className="flex items-center p-0.5 rounded-full bg-neutral-100 border border-neutral-200 text-xs shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveSubTab('materials')}
              className={`px-2.5 py-1 rounded-full font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'materials'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Materials ({filteredMaterials.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('petty-cash')}
              className={`px-2.5 py-1 rounded-full font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'petty-cash'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Petty Cash ({filteredPettyCash.length})</span>
            </button>
          </div>

          {/* 4. Action Button */}
          {activeSubTab === 'materials' ? (
            <button
              onClick={handleOpenAddMaterial}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Material</span>
            </button>
          ) : (
            <button
              onClick={handleOpenAddPettyCash}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Petty Cash</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SUB-BAR: MINIMAL SUMMARY METRIC (ZERO VERBOSE FLUFF)                   */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between text-xs px-0.5">
        {activeSubTab === 'materials' ? (
          <div className="flex items-center gap-2">
            <span className="font-bold text-neutral-800">Materials Consumed:</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/60">
              {filteredMaterials.length} items • {formatCurrency(totalMaterialsAmount, currency)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-bold text-neutral-800">Petty Cash Vouchers:</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/60">
              {filteredPettyCash.length} vouchers • {formatCurrency(totalPettyCashAmount, currency)}
            </span>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. CONTENT GRID: COMPACT ITEM CARDS                                       */}
      {/* ========================================================================= */}
      {activeSubTab === 'materials' ? (
        filteredMaterials.length === 0 ? (
          <div className="py-6 px-4 text-center bg-neutral-50/70 rounded-2xl border border-dashed border-neutral-200">
            <Package className="w-5 h-5 text-neutral-400 mx-auto mb-1" />
            <p className="text-xs font-bold text-neutral-700">No materials recorded for {getDateRangeLabel()}</p>
            <div className="flex items-center justify-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => setDateRange({ startDate: '', endDate: '' })}
                className="px-2.5 py-1 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-white cursor-pointer"
              >
                All Records
              </button>
              <button
                type="button"
                onClick={handleOpenAddMaterial}
                className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
              >
                + Log Material
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredMaterials.map(mat => (
              <div
                key={mat.id}
                className="p-3 rounded-[16px] border border-neutral-200/80 bg-neutral-50/60 hover:bg-neutral-50 hover:border-neutral-300 transition-all flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <h5 className="text-xs sm:text-sm font-bold text-neutral-900 truncate tracking-tight">
                    {mat.name}
                  </h5>
                  <p className="text-[11px] text-neutral-500 font-medium truncate mt-0.5">
                    {mat.quantityDesc} • {mat.locationDesc}
                  </p>
                  <span className="inline-block text-[10px] text-emerald-800 bg-emerald-100/70 border border-emerald-200/60 px-2 py-0.5 rounded-full mt-1 font-semibold truncate max-w-[210px]">
                    {mat.projectName}
                  </span>
                </div>

                <div className="flex flex-col items-end justify-between self-stretch shrink-0">
                  <span className="text-xs sm:text-sm font-extrabold text-neutral-900">
                    {formatCurrency(mat.amount, currency)}
                  </span>
                  <div className="flex items-center gap-1.5 mt-auto pt-1.5">
                    <EditActionButton
                      size="sm"
                      onClick={() => handleOpenEditMaterial(mat)}
                      title="Edit Material"
                    />
                    <DeleteActionButton
                      size="sm"
                      onClick={() => handleDeleteMaterial(mat.id)}
                      title="Delete Material"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        filteredPettyCash.length === 0 ? (
          <div className="py-6 px-4 text-center bg-neutral-50/70 rounded-2xl border border-dashed border-neutral-200">
            <Coins className="w-5 h-5 text-neutral-400 mx-auto mb-1" />
            <p className="text-xs font-bold text-neutral-700">No petty cash recorded for {getDateRangeLabel()}</p>
            <div className="flex items-center justify-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => setDateRange({ startDate: '', endDate: '' })}
                className="px-2.5 py-1 rounded-full border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-white cursor-pointer"
              >
                All Records
              </button>
              <button
                type="button"
                onClick={handleOpenAddPettyCash}
                className="px-3 py-1 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
              >
                + Log Petty Cash
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredPettyCash.map(pc => (
              <div
                key={pc.id}
                className="p-3 rounded-[16px] border border-neutral-200/80 bg-neutral-50/60 hover:bg-neutral-50 hover:border-neutral-300 transition-all flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5">
                    <span className="inline-block px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-100 text-amber-800">
                      {pc.category}
                    </span>
                  </div>
                  <h5 className="text-xs sm:text-sm font-bold text-neutral-900 truncate tracking-tight">
                    {pc.description}
                  </h5>
                  <p className="text-[11px] text-neutral-500 font-medium truncate mt-0.5">{pc.location}</p>
                  <span className="inline-block text-[10px] text-neutral-600 bg-neutral-200/70 px-2 py-0.5 rounded-full mt-1 font-semibold truncate max-w-[210px]">
                    {pc.projectName}
                  </span>
                </div>

                <div className="flex flex-col items-end justify-between self-stretch shrink-0">
                  <span className="text-xs sm:text-sm font-extrabold text-neutral-900">
                    {formatCurrency(pc.amount, currency)}
                  </span>
                  <div className="flex items-center gap-1.5 mt-auto pt-1.5">
                    <EditActionButton
                      size="sm"
                      onClick={() => handleOpenEditPettyCash(pc)}
                      title="Edit Petty Cash"
                    />
                    <DeleteActionButton
                      size="sm"
                      onClick={() => handleDeletePettyCash(pc.id)}
                      title="Delete Petty Cash"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: EDIT OR ADD WORKPLACE MODAL                                     */}
      {/* ========================================================================= */}
      {(editingWorkplace || isNewWorkplaceModalOpen) && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => {
            setEditingWorkplace(null);
            setIsNewWorkplaceModalOpen(false);
          }}
          title={editingWorkplace ? 'Edit Workplace Details' : 'Add New Workplace'}
          subtitle="Configure active site, retail nursery shop, or warehouse hub"
          icon={<Warehouse className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Updates today's operations board</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingWorkplace(null);
                    setIsNewWorkplaceModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-neutral-300 font-bold text-xs text-neutral-700 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="ops-workplace-form"
                  className="px-5 py-2 rounded-xl bg-[#161918] text-white font-bold text-xs hover:bg-[#2A2F2D] cursor-pointer shadow-2xs whitespace-nowrap"
                >
                  Save Workplace
                </button>
              </div>
            </>
          }
        >
          <form id="ops-workplace-form" onSubmit={handleSaveWorkplace} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-neutral-700 font-bold mb-1">Workplace Name / Site</label>
              <input
                type="text"
                required
                value={formWpTitle}
                onChange={e => setFormWpTitle(e.target.value)}
                placeholder="e.g. Retail Plant Shop - MG Road"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Workplace Type</label>
              <select
                value={formWpType}
                onChange={e => setFormWpType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="RETAIL SHOP">RETAIL SHOP</option>
                <option value="WAREHOUSE">WAREHOUSE</option>
                <option value="LANDSCAPING SITE">LANDSCAPING SITE</option>
              </select>
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Site Location / Address</label>
              <input
                type="text"
                required
                value={formWpLocation}
                onChange={e => setFormWpLocation(e.target.value)}
                placeholder="e.g. Sector 8B, Green Valley Villas"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Supervisor In-charge</label>
              <input
                type="text"
                required
                value={formWpSupervisor}
                onChange={e => setFormWpSupervisor(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: EDIT OR ADD MATERIAL MODAL                                       */}
      {/* ========================================================================= */}
      {(editingMaterial || isNewMaterialModalOpen) && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => {
            setEditingMaterial(null);
            setIsNewMaterialModalOpen(false);
          }}
          title={editingMaterial ? 'Edit Material Consumed' : 'Log Material Consumed'}
          subtitle="Track nursery stock, potting soil, and site material usage"
          icon={<Package className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Added to daily materials log</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMaterial(null);
                    setIsNewMaterialModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-neutral-300 font-bold text-xs text-neutral-700 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="ops-material-form"
                  className="px-5 py-2 rounded-xl bg-[#161918] text-white font-bold text-xs hover:bg-[#2A2F2D] cursor-pointer shadow-2xs whitespace-nowrap"
                >
                  Save Material
                </button>
              </div>
            </>
          }
        >
          <form id="ops-material-form" onSubmit={handleSaveMaterial} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-neutral-700 font-bold mb-1">Material Item Name</label>
              <input
                type="text"
                required
                value={formMatName}
                onChange={e => setFormMatName(e.target.value)}
                placeholder="e.g. Organic Vermicompost, Coco Peat Bricks, etc."
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Quantity & Units</label>
                <input
                  type="text"
                  required
                  value={formMatQuantity}
                  onChange={e => setFormMatQuantity(e.target.value)}
                  placeholder="e.g. 60 kg, 20 blocks, 15 pcs"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Site Location / Shed</label>
                <input
                  type="text"
                  required
                  value={formMatLocation}
                  onChange={e => setFormMatLocation(e.target.value)}
                  placeholder="e.g. Potting Shed B, Bed 2"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Assigned Workplace</label>
                <select
                  value={formMatProject}
                  onChange={e => setFormMatProject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer truncate"
                >
                  {workplaces.map(p => (
                    <option key={p.id} value={p.title}>
                      {p.title}
                    </option>
                  ))}
                  <option value="General Nursery Reserve">General Nursery Reserve</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Cost / Value (₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formMatAmount}
                  onChange={e => setFormMatAmount(e.target.value)}
                  placeholder="e.g. 1800"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* ========================================================================= */}
      {/* 7. MODAL: EDIT OR ADD PETTY CASH MODAL                                     */}
      {/* ========================================================================= */}
      {(editingPettyCash || isNewPettyCashModalOpen) && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => {
            setEditingPettyCash(null);
            setIsNewPettyCashModalOpen(false);
          }}
          title={editingPettyCash ? 'Edit Petty Cash Voucher' : 'Log Petty Cash Voucher'}
          subtitle="Record chai, fuel, tempo logistics, or hardware sundries"
          icon={<Coins className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Logged to daily petty cash register</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPettyCash(null);
                    setIsNewPettyCashModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-neutral-300 font-bold text-xs text-neutral-700 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="ops-petty-cash-form"
                  className="px-5 py-2 rounded-xl bg-[#161918] text-white font-bold text-xs hover:bg-[#2A2F2D] cursor-pointer shadow-2xs whitespace-nowrap"
                >
                  Save Voucher
                </button>
              </div>
            </>
          }
        >
          <form id="ops-petty-cash-form" onSubmit={handleSavePettyCash} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Category</label>
                <select
                  value={formPcCategory}
                  onChange={e => setFormPcCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
                >
                  <option value="Chai & Snacks">Chai & Snacks</option>
                  <option value="Fuel">Fuel (Diesel/Petrol)</option>
                  <option value="Logistics">Logistics & Tempo</option>
                  <option value="Hardware">Hardware & Sundries</option>
                  <option value="Repairs">Repairs & Maintenance</option>
                  <option value="Other">Other Expenses</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formPcAmount}
                  onChange={e => setFormPcAmount(e.target.value)}
                  placeholder="e.g. 420"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-700 font-bold mb-1">Description / Purpose</label>
              <input
                type="text"
                required
                value={formPcDescription}
                onChange={e => setFormPcDescription(e.target.value)}
                placeholder="e.g. Morning Site Muster Chai & Biscuits"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Location / Vendor</label>
                <input
                  type="text"
                  required
                  value={formPcLocation}
                  onChange={e => setFormPcLocation(e.target.value)}
                  placeholder="e.g. Local tea stall, petrol bunk"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Assigned Workplace</label>
                <select
                  value={formPcProject}
                  onChange={e => setFormPcProject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer truncate"
                >
                  {workplaces.map(p => (
                    <option key={p.id} value={p.title}>
                      {p.title}
                    </option>
                  ))}
                  <option value="Central Workshop">Central Workshop</option>
                </select>
              </div>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* ========================================================================= */}
      {/* 8. MODAL: VIEW DETAILED MUSTER POPUP                                      */}
      {/* ========================================================================= */}
      {viewingMusterWorkplace && (
        <AdaptiveModalShell
          isOpen={Boolean(viewingMusterWorkplace)}
          onClose={() => setViewingMusterWorkplace(null)}
          title={viewingMusterWorkplace.title}
          subtitle={`${viewingMusterWorkplace.type} • ${viewingMusterWorkplace.location}`}
          icon={<Trees className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <button
                type="button"
                onClick={() => {
                  const wpToEdit = viewingMusterWorkplace;
                  setViewingMusterWorkplace(null);
                  handleOpenEditWorkplace(wpToEdit);
                }}
                className={`px-3.5 py-1.5 text-xs ${EDIT_PILL_BUTTON_BASE}`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Workplace</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setViewingMusterWorkplace(null);
                  setCurrentView('daily-ledger');
                }}
                className="px-4 py-2 rounded-xl bg-[#161918] text-white text-xs font-bold hover:bg-[#2A2F2D] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>Go to Daily Ledger</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </>
          }
        >
          <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-2.5 text-xs">
            <div className="flex justify-between items-center text-neutral-700">
              <span className="font-semibold">Supervisor In-charge:</span>
              <span className="font-bold text-neutral-900">{viewingMusterWorkplace.supervisor}</span>
            </div>
            <div className="flex justify-between items-center text-neutral-700">
              <span className="font-semibold">Current Status:</span>
              <span className="font-bold text-emerald-700">{viewingMusterWorkplace.status}</span>
            </div>
            <div className="flex justify-between items-center text-neutral-700">
              <span className="font-semibold">Workforce Muster:</span>
              <span className="font-bold text-neutral-900">
                {viewingMusterWorkplace.assignedWorkers || 2} Active Workers ({viewingMusterWorkplace.manDays || 1} Man-Days)
              </span>
            </div>
            <div className="flex justify-between items-center text-neutral-700">
              <span className="font-semibold">Disbursed Wages:</span>
              <span className="font-bold text-neutral-900 tabular-nums">
                {formatCurrency(viewingMusterWorkplace.disbursedCost || 480, currency)}
              </span>
            </div>
          </div>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
