import React, { useState, useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  EditActionButton,
  DeleteActionButton,
  EDIT_PILL_BUTTON_BASE,
} from '../common/ActionIconButtons';
import {
  X,
  Plus,
  User,
  Search,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Building,
  Building2,
  Sparkles,
  ArrowRight,
  Sprout,
  Droplets,
  Layers,
  Lightbulb,
  Check,
  CheckCircle,
  Pencil,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Edit3,
  Truck
} from 'lucide-react';
import { fetchGSTDetails, SAMPLE_GST_PRESETS } from '../../utils/gstService';
import { TurfGrassVariety, TurfRequirementConfig } from '../../types/landscaping';
import { getStoredTurfVarieties, calculateLawnBreakdown } from '../../data/turfGrassVarieties';
import { formatCurrency } from '../../utils/calculations';

type ClientType =
  | 'Residential Villa'
  | 'Commercial Plaza'
  | 'Corporate Campus'
  | 'Rooftop Terrace'
  | 'Farmhouse'
  | 'Resort';

export interface CustomerItem {
  id: string;
  name: string;
  companyName?: string;
  gstin?: string;
  panNumber?: string;
  taxpayerType?: string;
  phone: string;
  email: string;
  city: string;
  siteAddress?: string;
  pincode?: string;
  clientType: ClientType;
  status: string;
  pastelTheme: 'blue' | 'green' | 'peach' | 'sand';
  notes?: string;
}

export interface ScopeComponentItem {
  id: string;
  name: string;
  selected: boolean;
  colorTheme: 'green' | 'blue' | 'sand' | 'peach' | 'purple';
  isCustom?: boolean;
}

const DEFAULT_PRESET_SCOPES: ScopeComponentItem[] = [
  { id: 'lawn', name: 'Lawn Turf Sod Laying', selected: true, colorTheme: 'green' },
  { id: 'irrigation', name: 'Pop-up & Drip Irrigation', selected: true, colorTheme: 'blue' },
  { id: 'hardscape', name: 'Flagstone Hardscape & Patio', selected: true, colorTheme: 'sand' },
  { id: 'lighting', name: 'Warm Garden LED Lights', selected: true, colorTheme: 'peach' },
  { id: 'trees', name: 'Ornamental Palms & Specimen Trees', selected: true, colorTheme: 'green' },
  { id: 'shrubs', name: 'Flowering Shrub Borders', selected: true, colorTheme: 'purple' },
];

const INITIAL_SCOPE_COMPONENTS: ScopeComponentItem[] = [];

const QUICK_SUGGESTED_SCOPES = [
  { name: 'Vertical Green Wall', theme: 'green' as const },
  { name: 'Koi Pond & Waterfall', theme: 'blue' as const },
  { name: 'Wooden Pergola / Deck', theme: 'sand' as const },
  { name: 'Specimen Palms & Trees', theme: 'green' as const },
  { name: 'Zen Gravel & Boulder Art', theme: 'sand' as const },
  { name: 'Automatic Fertigation', theme: 'blue' as const },
];

interface NewProjectModalProps {
  onClose: () => void;
  initialRecordType?: 'project' | 'enquiry';
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  onClose,
  initialRecordType = 'project',
}) => {
  const { createNewProject, projects, currency } = useProjects();

  const [recordMode, setRecordMode] = useState<'project' | 'enquiry'>(initialRecordType);
  const [activeTab, setActiveTab] = useState<'existing' | 'new'>('existing');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('walkin');

  // New customer form state
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newGstin, setNewGstin] = useState('');
  const [newPanNumber, setNewPanNumber] = useState('');
  const [newTaxpayerType, setNewTaxpayerType] = useState('');
  const [newGstStatus, setNewGstStatus] = useState<string | null>(null);
  const [newGstError, setNewGstError] = useState<string | null>(null);
  const [isFetchingNewGst, setIsFetchingNewGst] = useState(false);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [clientType, setClientType] = useState<ClientType>('Residential Villa');
  const [siteAddress, setSiteAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [estimatedBudget, setEstimatedBudget] = useState(450000);
  const [isOutsideMadurai, setIsOutsideMadurai] = useState(false);
  const [outstationLogisticsCharge, setOutstationLogisticsCharge] = useState<number>(15000);
  const [scopeComponents, setScopeComponents] = useState<ScopeComponentItem[]>(INITIAL_SCOPE_COMPONENTS);
  const [editingScopeId, setEditingScopeId] = useState<string | null>(null);
  const [editingScopeText, setEditingScopeText] = useState('');
  const [newScopeInput, setNewScopeInput] = useState('');
  const [showAddScopeForm, setShowAddScopeForm] = useState(false);
  const [notes, setNotes] = useState('');

  const activeOutstationCharge = isOutsideMadurai
    ? Math.max(0, Number(outstationLogisticsCharge) || 0)
    : 0;
  const totalEstimatedBudget = (Number(estimatedBudget) || 0) + activeOutstationCharge;

  const renderLocationLogisticsToggle = () => (
    <div className="bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isOutsideMadurai
                ? 'bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]'
                : 'bg-[#E2F2E8] text-[#143D2B] border border-[#CBE4D4]'
            }`}
          >
            <Truck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[#1E2522] block">
              Location · Outside Madurai
            </span>
            <span className="text-[11px] text-[#6B726E] block truncate">
              {isOutsideMadurai
                ? 'Marked as Outside Madurai · Outstation logistics added to estimated budget'
                : 'Standard location · Toggle ON to add outstation logistics charge'}
            </span>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isOutsideMadurai}
          onClick={() => setIsOutsideMadurai((prev) => !prev)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
            isOutsideMadurai ? 'bg-black' : 'bg-[#D5CEC2]'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
              isOutsideMadurai ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {isOutsideMadurai && (
        <div className="pt-2.5 border-t border-[#EAE5DC] space-y-2.5 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#1E2522]">
              Outstation Logistics Charge ({currency})
            </label>
            <span className="text-[11px] font-bold text-[#6B4E1B] bg-[#FCF3E1] border border-[#F3E5C8] px-2 py-0.5 rounded-full tabular-nums">
              + {formatCurrency(activeOutstationCharge, currency)} added
            </span>
          </div>

          <input
            type="number"
            min="0"
            value={outstationLogisticsCharge}
            onChange={(e) => setOutstationLogisticsCharge(Math.max(0, Number(e.target.value) || 0))}
            placeholder="Enter outstation logistics charge"
            className="w-full px-3.5 py-2 bg-white border border-[#EAE5DC] rounded-xl text-xs sm:text-sm font-mono font-bold text-[#1E2522] focus:ring-2 focus:ring-[#CBE4D4] focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-[#6B726E]">Quick set:</span>
              {[5000, 15000, 25000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setOutstationLogisticsCharge(amt)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                    outstationLogisticsCharge === amt
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-[#4B524E] border-[#EAE5DC] hover:bg-[#EFE9DF]'
                  }`}
                >
                  +{currency}{(amt / 1000).toFixed(0)}k
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-[#143D2B] tabular-nums">
              Total Est. Budget: {formatCurrency(totalEstimatedBudget, currency)}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  // Dynamic Turf Grass Requirement at beginning of project
  const [includeTurfRequirement, setIncludeTurfRequirement] = useState(false);
  const turfVarietiesList = useMemo(() => getStoredTurfVarieties(), []);
  const [selectedTurfVarietyId, setSelectedTurfVarietyId] = useState<string>('turf-bermuda-tifdwarf');
  const [turfLawnArea, setTurfLawnArea] = useState<number>(1000);
  const [turfIncludeSoilPrep, setTurfIncludeSoilPrep] = useState<boolean>(true);
  const [turfSoilPrepRate, setTurfSoilPrepRate] = useState<number>(8);
  const [turfIncludeLayingLabor, setTurfIncludeLayingLabor] = useState<boolean>(true);
  const [turfLayingLaborRate, setTurfLayingLaborRate] = useState<number>(6);

  const selectedTurfVariety = useMemo(() => {
    return turfVarietiesList.find(v => v.id === selectedTurfVarietyId) || turfVarietiesList[0];
  }, [turfVarietiesList, selectedTurfVarietyId]);

  const modalLawnBreakdown = useMemo(() => {
    return calculateLawnBreakdown(
      turfLawnArea,
      selectedTurfVariety ? selectedTurfVariety.pricePerSqFt : 28,
      turfIncludeSoilPrep,
      turfSoilPrepRate,
      turfIncludeLayingLabor,
      turfLayingLaborRate
    );
  }, [turfLawnArea, selectedTurfVariety, turfIncludeSoilPrep, turfSoilPrepRate, turfIncludeLayingLabor, turfLayingLaborRate]);

  const renderTurfRequirementCard = () => (
    <div className="bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={includeTurfRequirement}
            onChange={e => setIncludeTurfRequirement(e.target.checked)}
            className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
          />
          <span className="text-xs font-bold text-[#1C2530] flex items-center gap-1.5">
            <Sprout className="w-4 h-4 text-emerald-700" />
            <span>Add Lawn Turf Grass Requirement at Beginning</span>
          </span>
        </label>
        <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
          Auto-recalculates Quotation
        </span>
      </div>

      {includeTurfRequirement && (
        <div className="space-y-2.5 pt-2 border-t border-[#E8DFD5]/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                Lawn Turf Variety
              </label>
              <select
                value={selectedTurfVarietyId}
                onChange={e => setSelectedTurfVarietyId(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D5C7B5] rounded-lg text-xs font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {turfVarietiesList.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({currency}{v.pricePerSqFt}/sq.ft · {v.sunlightRequirement})
                  </option>
                ))}
              </select>
              {selectedTurfVariety && (
                <p className="text-[11px] text-neutral-600 mt-1 font-medium line-clamp-1">
                  {selectedTurfVariety.shortDesc || selectedTurfVariety.spec}
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                Lawn Area (Sq.Ft)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="10"
                  step="50"
                  value={turfLawnArea}
                  onChange={e => setTurfLawnArea(Math.max(1, Number(e.target.value) || 0))}
                  className="flex-1 px-2.5 py-1.5 bg-white border border-[#D5C7B5] rounded-lg text-xs font-semibold text-neutral-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <div className="flex items-center gap-1">
                  {[500, 1000, 2000].map(sq => (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => setTurfLawnArea(sq)}
                      className={`text-[10px] px-2 py-1 rounded border transition-colors ${
                        turfLawnArea === sq
                          ? 'bg-emerald-700 text-white border-emerald-700 font-bold'
                          : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-neutral-700">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={turfIncludeSoilPrep}
                  onChange={e => setTurfIncludeSoilPrep(e.target.checked)}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                />
                <span>Red Topsoil Prep (+{currency}{turfSoilPrepRate}/sq.ft)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={turfIncludeLayingLabor}
                  onChange={e => setTurfIncludeLayingLabor(e.target.checked)}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                />
                <span>Laying Labor (+{currency}{turfLayingLaborRate}/sq.ft)</span>
              </label>
            </div>

            <div className="font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
              Est. Lawn Package: {formatCurrency(modalLawnBreakdown.totalLawnPackage, currency)}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Existing customer editing state & overrides
  const [customerOverrides, setCustomerOverrides] = useState<Record<string, Partial<CustomerItem>>>({});
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [customerEditForm, setCustomerEditForm] = useState<CustomerItem | null>(null);
  const [editGstStatus, setEditGstStatus] = useState<string | null>(null);
  const [editGstError, setEditGstError] = useState<string | null>(null);
  const [isFetchingEditGst, setIsFetchingEditGst] = useState(false);
  const [customerSaveNotice, setCustomerSaveNotice] = useState(false);

  // Default customer list (including past project clients + quick walk-in)
  const customerList = useMemo(() => {
    const list: CustomerItem[] = [
      {
        id: 'walkin',
        name: 'Walk in Customer',
        companyName: '',
        gstin: '',
        phone: 'Direct Site Inquiry',
        email: 'walkin@terraworkspace.in',
        city: 'Bengaluru Central',
        siteAddress: 'Brigade Road, Central Commercial District',
        pincode: '560001',
        clientType: 'Residential Villa',
        status: 'Available',
        pastelTheme: 'sand',
        notes: 'Direct site inquiry for residential courtyard'
      },
      {
        id: 'anita',
        name: 'Anita Sharma',
        companyName: 'Anita Sharma Living Spaces',
        gstin: '29AAMCS4421P1Z9',
        panNumber: 'AAMCS4421P',
        taxpayerType: 'Individual / Proprietorship',
        phone: '+91 97654 32100',
        email: 'anita.sharma@gmail.com',
        city: 'Bengaluru (Indiranagar)',
        siteAddress: '100 Feet Road, HAL 2nd Stage, Defence Colony, Indiranagar',
        pincode: '560038',
        clientType: 'Residential Villa',
        status: 'Verified Client',
        pastelTheme: 'blue',
        notes: 'Residential villa garden and terrace'
      },
      {
        id: 'greenvalley',
        name: 'Green Valley Residences HOA',
        companyName: 'Green Valley Residences Property Association',
        gstin: '29AABCG8842R1Z2',
        panNumber: 'AABCG8842R',
        taxpayerType: 'AOP / Society',
        phone: '+91 98221 44556',
        email: 'hoa@greenvalley.in',
        city: 'Bengaluru (Whitefield)',
        siteAddress: 'Clubhouse Boulevard, Phase 3, Sarjapur-Whitefield Link Road',
        pincode: '560087',
        clientType: 'Commercial Plaza',
        status: 'Verified Client',
        pastelTheme: 'green',
        notes: 'Gated community perimeter and central park'
      },
      {
        id: 'oberoi',
        name: 'Oberoi Luxury Resorts',
        companyName: 'East India Hotels Oberoi Hospitality Limited',
        gstin: '29AAABO1984K1ZP',
        panNumber: 'AAABO1984K',
        taxpayerType: 'Regular Taxpayer',
        phone: '+91 99112 23344',
        email: 'projects@oberoihotels.com',
        city: 'Bengaluru (Yelahanka)',
        siteAddress: 'Survey No. 48/2, Bellary Road, Near International Airport Toll, Yelahanka',
        pincode: '560064',
        clientType: 'Resort',
        status: 'VIP Partner',
        pastelTheme: 'peach',
        notes: '5-star resort lawns, water cascade & specimen palm avenue'
      }
    ];

    // Add unique existing clients from projects
    const themes: Array<'blue' | 'green' | 'peach' | 'sand'> = ['blue', 'green', 'peach', 'sand'];
    projects.forEach((p, idx) => {
      const name = p.step1Enquiry.clientName;
      if (name && !list.some(c => c.name.toLowerCase() === name.toLowerCase())) {
        list.push({
          id: p.id,
          name,
          companyName: p.step1Enquiry.companyName || '',
          gstin: p.step1Enquiry.gstin || '',
          panNumber: p.step1Enquiry.panNumber || '',
          taxpayerType: p.step1Enquiry.taxpayerType || '',
          phone: p.step1Enquiry.phone || 'Phone unlisted',
          email: p.step1Enquiry.email || `${name.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
          city: p.step1Enquiry.city || 'Bengaluru',
          siteAddress: p.step1Enquiry.siteAddress || `${p.step1Enquiry.city || 'Bengaluru'} Site Location`,
          pincode: p.step1Enquiry.pincode || '',
          clientType: (p.step1Enquiry.clientType as any) || 'Residential Villa',
          status: 'Active Account',
          pastelTheme: themes[idx % themes.length],
          notes: p.step1Enquiry.notes || ''
        });
      }
    });

    // Apply customer edits / overrides
    const listWithOverrides = list.map(c => {
      const override = customerOverrides[c.id];
      return override ? { ...c, ...override } : c;
    });

    let filtered = listWithOverrides;
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(c => c.clientType.toLowerCase().includes(categoryFilter.toLowerCase()));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        c =>
          c.name.toLowerCase().includes(q) ||
          (c.companyName && c.companyName.toLowerCase().includes(q)) ||
          (c.gstin && c.gstin.toLowerCase().includes(q)) ||
          c.phone.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.clientType.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [projects, searchQuery, categoryFilter, customerOverrides]);

  // Selected customer object
  const selectedCustomer = useMemo(() => {
    return customerList.find(c => c.id === selectedCustomerId) || customerList[0];
  }, [customerList, selectedCustomerId]);

  const handleSelectCustomer = (cust: CustomerItem) => {
    setSelectedCustomerId(cust.id);
    if (!title.trim() || title === `${selectedCustomer?.name} Landscape Project`) {
      setTitle(`${cust.name} Landscape Site`);
    }
  };

  const handleFetchGSTForNewCustomer = (inputGst?: string) => {
    const raw = (inputGst !== undefined ? inputGst : newGstin).trim();
    if (!raw) {
      setNewGstError('Please enter a 15-character GSTIN number');
      setNewGstStatus(null);
      return;
    }
    setIsFetchingNewGst(true);
    setNewGstError(null);

    const res = fetchGSTDetails(raw);
    setIsFetchingNewGst(false);
    if (res.success && res.data) {
      const d = res.data;
      setNewGstin(d.gstin);
      setNewCompanyName(d.companyName);
      if (!clientName.trim() || clientName === 'New Client') {
        setClientName(d.tradeName || d.legalName);
      }
      if (!title.trim()) {
        setTitle(`${d.tradeName || d.companyName} Landscape Site`);
      }
      setSiteAddress(d.siteAddress);
      setCity(d.city);
      setNewPanNumber(d.panNumber);
      setNewTaxpayerType(d.taxpayerType);
      if (d.contactPhone && (!phone || phone === '+91 98450 12345')) {
        setPhone(d.contactPhone);
      }
      if (d.contactEmail && !email) {
        setEmail(d.contactEmail);
      }
      if (d.taxpayerType.includes('Company') || d.legalName.toLowerCase().includes('ltd')) {
        if (d.companyName.toLowerCase().includes('resort') || d.tradeName.toLowerCase().includes('resort')) {
          setClientType('Resort');
        } else if (d.companyName.toLowerCase().includes('plaza') || d.companyName.toLowerCase().includes('tech')) {
          setClientType('Commercial Plaza');
        } else {
          setClientType('Corporate Campus');
        }
      }
      setNewGstStatus(`${d.state} (${d.stateCode}) · ${d.taxpayerType} · Active Registry ✓`);
      setNewGstError(null);
    } else {
      setNewGstError(res.error || 'Failed to fetch GST details');
      setNewGstStatus(null);
    }
  };

  const handleStartEditCustomer = (cust: CustomerItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedCustomerId(cust.id);
    setCustomerEditForm({
      ...cust,
      companyName: cust.companyName || cust.name,
      siteAddress: cust.siteAddress || `${cust.city} Site Location`,
      gstin: cust.gstin || '',
      panNumber: cust.panNumber || '',
      taxpayerType: cust.taxpayerType || '',
      pincode: cust.pincode || '',
      notes: cust.notes || '',
    });
    setEditGstError(null);
    setEditGstStatus(cust.gstin ? `Verified GST (${cust.city}) · Active ✓` : null);
    setIsEditingCustomer(true);
  };

  const handleCancelCustomerEdit = () => {
    setIsEditingCustomer(false);
    setCustomerEditForm(null);
    setEditGstError(null);
    setEditGstStatus(null);
  };

  const handleFetchGSTForEditCustomer = (inputGst?: string) => {
    if (!customerEditForm) return;
    const raw = (inputGst !== undefined ? inputGst : customerEditForm.gstin || '').trim();
    if (!raw) {
      setEditGstError('Please enter a 15-character GSTIN number');
      setEditGstStatus(null);
      return;
    }
    setIsFetchingEditGst(true);
    setEditGstError(null);

    const res = fetchGSTDetails(raw);
    setIsFetchingEditGst(false);
    if (res.success && res.data) {
      const d = res.data;
      setCustomerEditForm(prev => {
        if (!prev) return null;
        return {
          ...prev,
          gstin: d.gstin,
          companyName: d.companyName,
          name: prev.name === 'Walk in Customer' || !prev.name ? (d.tradeName || d.legalName) : prev.name,
          siteAddress: d.siteAddress,
          city: d.city,
          pincode: d.pincode,
          panNumber: d.panNumber,
          taxpayerType: d.taxpayerType,
          phone: prev.phone === 'Direct Site Inquiry' || !prev.phone ? (d.contactPhone || prev.phone) : prev.phone,
          email: prev.email.includes('walkin@') || !prev.email ? (d.contactEmail || prev.email) : prev.email,
        };
      });
      setEditGstStatus(`${d.state} (${d.stateCode}) · ${d.taxpayerType} · Active Registry ✓`);
      setEditGstError(null);
    } else {
      setEditGstError(res.error || 'Failed to fetch GST details');
      setEditGstStatus(null);
    }
  };

  const handleSaveCustomerEdit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customerEditForm) return;

    setCustomerOverrides(prev => ({
      ...prev,
      [customerEditForm.id]: {
        ...customerEditForm,
      },
    }));

    setIsEditingCustomer(false);
    setCustomerSaveNotice(true);
    setTimeout(() => setCustomerSaveNotice(false), 2500);
  };

  const setPresetBudget = (amount: number) => {
    setEstimatedBudget(amount);
  };

  const handleToggleScope = (id: string) => {
    if (editingScopeId === id) return;
    setScopeComponents(prev =>
      prev.map(c => (c.id === id ? { ...c, selected: !c.selected } : c))
    );
  };

  const handleStartEditScope = (comp: ScopeComponentItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingScopeId(comp.id);
    setEditingScopeText(comp.name);
  };

  const handleSaveEditScope = (id: string, e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();
    const trimmed = editingScopeText.trim();
    if (!trimmed) return;
    setScopeComponents(prev =>
      prev.map(c => (c.id === id ? { ...c, name: trimmed } : c))
    );
    setEditingScopeId(null);
    setEditingScopeText('');
  };

  const handleCancelEditScope = (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();
    setEditingScopeId(null);
    setEditingScopeText('');
  };

  const handleSelectDefaults = () => {
    if (scopeComponents.length === 0) {
      setScopeComponents(DEFAULT_PRESET_SCOPES.map(c => ({ ...c })));
    } else {
      const defaultIds = new Set(DEFAULT_PRESET_SCOPES.map(c => c.id));
      const existingIds = new Set(scopeComponents.map(c => c.id));
      const missingDefaults = DEFAULT_PRESET_SCOPES.filter(d => !existingIds.has(d.id));
      setScopeComponents(prev => [
        ...prev.map(c => (defaultIds.has(c.id) ? { ...c, selected: true } : c)),
        ...missingDefaults,
      ]);
    }
  };

  const handleSelectAll = () => {
    setScopeComponents(prev => prev.map(c => ({ ...c, selected: true })));
  };

  const handleDeselectAll = () => {
    setScopeComponents(prev => prev.map(c => ({ ...c, selected: false })));
  };

  const handleAddCustomScope = (nameToAdd?: string) => {
    const raw = (nameToAdd !== undefined ? nameToAdd : newScopeInput).trim();
    if (!raw) return;

    // Check if it already exists
    const existing = scopeComponents.find(c => c.name.toLowerCase() === raw.toLowerCase());
    if (existing) {
      setScopeComponents(prev =>
        prev.map(c => (c.id === existing.id ? { ...c, selected: true } : c))
      );
      if (nameToAdd === undefined) setNewScopeInput('');
      return;
    }

    const themes: ('green' | 'blue' | 'sand' | 'peach' | 'purple')[] = ['green', 'blue', 'sand', 'peach', 'purple'];
    const assignedTheme = themes[scopeComponents.length % themes.length];
    const newId = `scope-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    setScopeComponents(prev => [
      ...prev,
      {
        id: newId,
        name: raw,
        selected: true,
        colorTheme: assignedTheme,
        isCustom: true,
      },
    ]);
    if (nameToAdd === undefined) {
      setNewScopeInput('');
      setShowAddScopeForm(false);
    }
  };

  const handleRemoveScope = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setScopeComponents(prev => prev.filter(c => c.id !== id));
    if (editingScopeId === id) {
      setEditingScopeId(null);
      setEditingScopeText('');
    }
  };

  const getScopeThemeStyles = (theme: 'green' | 'blue' | 'sand' | 'peach' | 'purple', selected: boolean) => {
    switch (theme) {
      case 'green':
        return {
          card: selected ? 'bg-[#BEDAC5]/35 border-[#A6CCA7] shadow-xs' : 'bg-white border-[#E8DFD5] hover:border-[#cbbaa8]',
          badge: selected ? 'bg-[#BEDAC5] text-[#1E3F27]' : 'bg-neutral-100 text-neutral-400',
          text: selected ? 'text-[#1C2530]' : 'text-neutral-500',
          check: 'text-[#1E3F27]'
        };
      case 'blue':
        return {
          card: selected ? 'bg-[#BFDBE4]/35 border-[#A8CBD8] shadow-xs' : 'bg-white border-[#E8DFD5] hover:border-[#cbbaa8]',
          badge: selected ? 'bg-[#BFDBE4] text-[#1B3E4C]' : 'bg-neutral-100 text-neutral-400',
          text: selected ? 'text-[#1C2530]' : 'text-neutral-500',
          check: 'text-[#1B3E4C]'
        };
      case 'peach':
        return {
          card: selected ? 'bg-[#F6D3C5]/35 border-[#EFC0AF] shadow-xs' : 'bg-white border-[#E8DFD5] hover:border-[#cbbaa8]',
          badge: selected ? 'bg-[#F6D3C5] text-[#5C2B19]' : 'bg-neutral-100 text-neutral-400',
          text: selected ? 'text-[#1C2530]' : 'text-neutral-500',
          check: 'text-[#5C2B19]'
        };
      case 'purple':
        return {
          card: selected ? 'bg-[#d7bbf8]/35 border-[#c7a3f5] shadow-xs' : 'bg-white border-[#E8DFD5] hover:border-[#cbbaa8]',
          badge: selected ? 'bg-[#d7bbf8] text-[#3e1470]' : 'bg-neutral-100 text-neutral-400',
          text: selected ? 'text-[#1C2530]' : 'text-neutral-500',
          check: 'text-[#3e1470]'
        };
      case 'sand':
      default:
        return {
          card: selected ? 'bg-[#F5E8D3]/40 border-[#E7D6BD] shadow-xs' : 'bg-white border-[#E8DFD5] hover:border-[#cbbaa8]',
          badge: selected ? 'bg-[#F5E8D3] text-[#593E1B]' : 'bg-neutral-100 text-neutral-400',
          text: selected ? 'text-[#1C2530]' : 'text-neutral-500',
          check: 'text-[#593E1B]'
        };
    }
  };

  const getScopeIcon = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('lawn') || lower.includes('grass') || lower.includes('turf') || lower.includes('plant') || lower.includes('tree') || lower.includes('palm') || lower.includes('hedge')) {
      return Sprout;
    }
    if (lower.includes('water') || lower.includes('irrigation') || lower.includes('drip') || lower.includes('pond') || lower.includes('fountain') || lower.includes('sprinkler')) {
      return Droplets;
    }
    if (lower.includes('stone') || lower.includes('hardscape') || lower.includes('pergola') || lower.includes('patio') || lower.includes('deck') || lower.includes('rock') || lower.includes('wall')) {
      return Layers;
    }
    if (lower.includes('light') || lower.includes('led') || lower.includes('lamp') || lower.includes('electric') || lower.includes('glow')) {
      return Lightbulb;
    }
    return Sparkles;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedReqs = scopeComponents.filter(c => c.selected).map(c => c.name);
    let finalReqs: string[] = selectedReqs;

    let turfConfig: TurfRequirementConfig | undefined = undefined;
    if (includeTurfRequirement && selectedTurfVariety) {
      const area = Number(turfLawnArea) || 1000;
      turfConfig = {
        varietyId: selectedTurfVariety.id,
        varietyName: selectedTurfVariety.name,
        lawnAreaSqFt: area,
        pricePerSqFt: selectedTurfVariety.pricePerSqFt,
        includeSoilPrep: turfIncludeSoilPrep,
        soilPrepRatePerSqFt: turfSoilPrepRate,
        includeLayingLabor: turfIncludeLayingLabor,
        layingLaborRatePerSqFt: turfLayingLaborRate,
        updatedAt: new Date().toISOString(),
      };
      const lawnReqString = `Lawn Turf: ${area.toLocaleString()} sq.ft ${selectedTurfVariety.name} (${currency}${selectedTurfVariety.pricePerSqFt}/sq.ft)`;
      finalReqs = [lawnReqString, ...finalReqs.filter(r => !r.toLowerCase().includes('lawn') && !r.toLowerCase().includes('turf'))];
    }

    if (activeTab === 'existing') {
      const chosen = selectedCustomer || customerList[0];
      const finalTitle =
        title.trim() ||
        `${chosen.companyName || chosen.name} - ${chosen.clientType} Project`;

      createNewProject({
        recordType: recordMode,
        isConvertedToProject: recordMode === 'project',
        executionStatus: recordMode === 'project' ? 'Upcoming' : undefined,
        originalContractValue: recordMode === 'project' ? (totalEstimatedBudget || 450000) : undefined,
        title: finalTitle,
        step1Enquiry: {
          clientName: chosen.name,
          companyName: chosen.companyName || '',
          gstin: chosen.gstin || '',
          panNumber: chosen.panNumber || '',
          taxpayerType: chosen.taxpayerType || '',
          phone: chosen.phone,
          email: chosen.email || `${chosen.name.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
          clientType: chosen.clientType,
          siteAddress: chosen.siteAddress || `${chosen.city} Site Location`,
          city: chosen.city,
          locationType: isOutsideMadurai ? 'Outside Madurai' : 'Inside Madurai',
          outstationLogisticsCharge: activeOutstationCharge,
          landmark: '',
          pincode: chosen.pincode || '',
          enquiryDate: new Date().toISOString().split('T')[0],
          targetStartDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
          estimatedBudget: totalEstimatedBudget || 450000,
          enquiryStatus: recordMode === 'project' ? 'Client Confirmed' : 'New Enquiry',
          revisionCount: 0,
          materialChangeHistory: [],
          projectRequirements: finalReqs,
          turfRequirement: turfConfig,
          notes: chosen.notes || notes.trim() || `Initiated via Customer Directory: ${chosen.name}`,
        },
      });
    } else {
      const finalName = clientName.trim() || newCompanyName.trim();
      if (!title.trim() || !finalName) return;

      createNewProject({
        recordType: recordMode,
        isConvertedToProject: recordMode === 'project',
        executionStatus: recordMode === 'project' ? 'Upcoming' : undefined,
        originalContractValue: recordMode === 'project' ? (totalEstimatedBudget || 450000) : undefined,
        title: title.trim(),
        step1Enquiry: {
          clientName: finalName,
          companyName: newCompanyName.trim() || undefined,
          gstin: newGstin.trim() || undefined,
          panNumber: newPanNumber.trim() || undefined,
          taxpayerType: newTaxpayerType.trim() || undefined,
          phone: phone.trim() || '+91 98450 12345',
          email: email.trim() || `${finalName.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
          clientType,
          siteAddress: siteAddress.trim(),
          city: city.trim() || 'Bengaluru',
          locationType: isOutsideMadurai ? 'Outside Madurai' : 'Inside Madurai',
          outstationLogisticsCharge: activeOutstationCharge,
          landmark: '',
          pincode: '',
          enquiryDate: new Date().toISOString().split('T')[0],
          targetStartDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
          estimatedBudget: totalEstimatedBudget || 450000,
          enquiryStatus: recordMode === 'project' ? 'Client Confirmed' : 'New Enquiry',
          revisionCount: 0,
          materialChangeHistory: [],
          projectRequirements: finalReqs,
          turfRequirement: turfConfig,
          notes: notes.trim(),
        },
      });
    }

    onClose();
  };

  // Pastel theme mapping based on reference image
  const getThemeStyles = (theme: 'blue' | 'green' | 'peach' | 'sand') => {
    switch (theme) {
      case 'blue':
        return {
          bg: 'bg-[#BFDBE4]/30',
          border: 'border-[#A8CBD8]',
          badge: 'bg-[#BFDBE4] text-[#1B3E4C]',
          dial: 'bg-[#A7CAD7]'
        };
      case 'green':
        return {
          bg: 'bg-[#BEDAC5]/30',
          border: 'border-[#A6CCA7]',
          badge: 'bg-[#BEDAC5] text-[#1E3F27]',
          dial: 'bg-[#A8CCA7]'
        };
      case 'peach':
        return {
          bg: 'bg-[#F6D3C5]/30',
          border: 'border-[#EFC0AF]',
          badge: 'bg-[#F6D3C5] text-[#5C2B19]',
          dial: 'bg-[#EEBCA9]'
        };
      case 'sand':
      default:
        return {
          bg: 'bg-[#F5E8D3]/35',
          border: 'border-[#E7D6BD]',
          badge: 'bg-[#F5E8D3] text-[#593E1B]',
          dial: 'bg-[#EAD9BE]'
        };
    }
  };

  return (
    <AdaptiveModalShell
      isOpen={true}
      onClose={onClose}
      title="Client & Project Initiation"
      subtitle="Lookup customer records, allocate budget targets, and initialize site scopes"
      badge={
        <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#BEDAC5]/50 text-[#1E3F27] border border-[#A6CCA7]/60">
          Full Workspace
        </span>
      }
      icon={
        <div className="w-5 h-5 rounded-full bg-[#1C2530] flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-[#F6D3C5]" />
        </div>
      }
      headerExtras={
        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-[#EFE8DD] p-1 rounded-full flex items-center gap-1 shadow-inner-soft">
            <button
              type="button"
              onClick={() => setRecordMode('project')}
              className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                recordMode === 'project'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-[#475569] hover:text-black'
              }`}
            >
              Active Project
            </button>
            <button
              type="button"
              onClick={() => setRecordMode('enquiry')}
              className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                recordMode === 'enquiry'
                  ? 'bg-[#6B4E1B] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#6B4E1B]'
              }`}
            >
              Enquiry
            </button>
          </div>

          <div className="bg-[#EFE8DD] p-1 rounded-full flex items-center gap-1 shadow-inner-soft">
            <button
              type="button"
              onClick={() => setActiveTab('existing')}
              className={`flex items-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'existing'
                  ? 'bg-[#1C2530] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#1C2530]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Existing Customer</span>
              <span className="sm:hidden">Existing</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`flex items-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'new'
                  ? 'bg-[#1C2530] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#1C2530]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Customer</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>
      }
      defaultMode="popup"
      extendPopupWidth="max-w-6xl xl:max-w-7xl 2xl:max-w-[1440px]"
      extendSidebarWidth="w-full sm:w-[860px] lg:w-[1000px] xl:w-[1140px] max-w-[96vw]"
      bodyClassName="flex flex-col flex-1"
    >
      {/* Scrollable Form Body: 2-Column Responsive Layout for High Visibility */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col justify-between">
          
          {activeTab === 'existing' ? (
            /* ========================================================
               EXISTING CUSTOMER: 2-COLUMN LOOKUP & PROJECT WORKSPACE
               ======================================================== */
            <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 flex-1">
              
              {/* LEFT PANE: Customer Lookup, Search & Filter Directory (5 Cols on large) */}
              <div className="lg:col-span-5 space-y-4 flex flex-col">
                
                {/* Search Bar with tactile clay inset */}
                <div>
                  <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-3.5" />
                    <input
                      type="text"
                      placeholder="Search name, phone, or location..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-white border border-[#E0D5C7] rounded-2xl shadow-[inset_0_2px_4px_rgba(40,30,20,0.03)] text-xs sm:text-sm text-[#1C2530] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#BEDAC5] focus:border-[#4B6B56] transition-all"
                    />
                  </div>
                </div>

                {/* Quick Client Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
                  {[
                    { id: 'all', label: 'All Clients' },
                    { id: 'Residential', label: 'Villa' },
                    { id: 'Commercial', label: 'Plaza / Campus' },
                    { id: 'Resort', label: 'Resorts' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all ${
                        categoryFilter === cat.id
                          ? 'bg-[#1C2530] text-white shadow-xs'
                          : 'bg-[#EFE8DD] text-neutral-600 hover:bg-[#E5DCD0]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Customer Cards List with Claymorphic Radio Dial Controls */}
                <div className="space-y-2.5 overflow-y-auto max-h-[380px] lg:max-h-[460px] pr-1 flex-1">
                  {customerList.length === 0 ? (
                    <div className="p-8 text-center bg-white/70 border border-[#E5DACD] rounded-3xl space-y-2">
                      <User className="w-8 h-8 text-neutral-400 mx-auto" />
                      <p className="text-xs font-semibold text-neutral-600">No customers found</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('new')}
                        className="text-xs text-[#2A4836] font-bold underline"
                      >
                        + Register as a new customer
                      </button>
                    </div>
                  ) : (
                    customerList.map(cust => {
                      const isSelected = selectedCustomerId === cust.id;
                      const styles = getThemeStyles(cust.pastelTheme);

                      return (
                        <div
                          key={cust.id}
                          onClick={() => handleSelectCustomer(cust)}
                          className={`p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 group ${
                            isSelected
                              ? 'bg-white border-[#1C2530] shadow-[0_8px_20px_-4px_rgba(28,37,48,0.12),inset_0_1px_1px_#fff]'
                              : 'bg-white/80 border-[#E8DFD5] hover:border-[#D5C9BB] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {/* Concentric Dial Radio Indicator (from reference image) */}
                            <div className="shrink-0 flex items-center justify-center">
                              {isSelected ? (
                                <div className="w-6 h-6 rounded-full bg-[#EAE2D7] p-0.5 flex items-center justify-center shadow-xs">
                                  <div className="w-4 h-4 rounded-full bg-[#1C2530] flex items-center justify-center">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#BEDAC5]" />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-6 h-6 rounded-full border-2 border-[#D5C9BB] bg-[#F7F2E9]" />
                              )}
                            </div>

                            {/* Avatar with pastel clay background */}
                            <div
                              className={`w-10 h-10 rounded-2xl ${styles.bg} ${styles.border} border flex items-center justify-center font-bold text-xs shrink-0 shadow-xs`}
                            >
                              <User className="w-4 h-4 text-[#1C2530]" />
                            </div>

                            {/* Details */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-bold text-[#1C2530] text-sm truncate">
                                  {cust.name}
                                </h4>
                                {cust.companyName && cust.companyName !== cust.name && (
                                  <span className="text-[10px] text-neutral-500 font-medium truncate max-w-[130px]">
                                    ({cust.companyName})
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-neutral-500 truncate flex items-center gap-1.5 mt-0.5">
                                <span>{cust.phone}</span>
                                <span>·</span>
                                <span className="text-neutral-400">{cust.city}</span>
                                {cust.gstin && (
                                  <>
                                    <span>·</span>
                                    <span className="text-[9px] font-mono font-bold text-emerald-800 bg-emerald-100/60 px-1 py-0.2 rounded border border-emerald-300">
                                      GST
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Client Status Pill and Edit Trigger */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${styles.badge}`}
                            >
                              {cust.clientType}
                            </span>
                            <EditActionButton
                              onClick={(e) => handleStartEditCustomer(cust, e)}
                              title="Edit customer details & GST"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* RIGHT PANE: Selected Client Briefing & New Project Setup (7 Cols on large) */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* Update Success Notice */}
                {customerSaveNotice && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-800 font-semibold animate-fade-in shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Customer profile and business details updated successfully!</span>
                  </div>
                )}

                {/* EDIT CUSTOMER DETAILS PANEL (When user clicks edit on any customer) */}
                {isEditingCustomer && customerEditForm ? (
                  <div className="p-5 rounded-3xl bg-[#FAF8F4] border border-[#CBE4D4] shadow-[0_4px_20px_rgba(20,61,43,0.06)] space-y-4 animate-scale-in">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-[#E8DFD5]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#BEDAC5] text-[#1E3F27] flex items-center justify-center font-bold shadow-xs">
                          <Edit3 className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-[#1C2530]">
                            Edit Customer Details & GST Lookup
                          </h3>
                          <p className="text-[11px] text-neutral-500">
                            Update contact info, site address, and auto-fetch company data via GSTIN
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelCustomerEdit}
                        className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-xl hover:bg-[#EAE2D7] transition-colors cursor-pointer"
                        title="Close editor"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* GSTIN Lookup & Auto-Fetch Engine Box */}
                    <div className="p-3.5 rounded-2xl bg-white border border-[#E0D5C7] space-y-2.5 shadow-2xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <label className="text-xs font-bold text-[#1C2530] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-700" />
                          <span>GSTIN (Goods & Services Tax ID)</span>
                        </label>
                        <span className="text-[10px] text-neutral-400 font-medium">15-char Indian Tax ID</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={15}
                          value={customerEditForm.gstin || ''}
                          onChange={e => {
                            const val = e.target.value.toUpperCase();
                            setCustomerEditForm(prev => prev ? ({ ...prev, gstin: val }) : null);
                          }}
                          placeholder="e.g. 29AAABO1984K1ZP"
                          className="flex-1 px-3 py-2 text-xs font-mono font-semibold uppercase bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl text-[#1E2522] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#CBE4D4]"
                        />

                        <button
                          type="button"
                          onClick={() => handleFetchGSTForEditCustomer()}
                          disabled={isFetchingEditGst}
                          className="px-3.5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#A7E3BF]" />
                          <span>{isFetchingEditGst ? 'Fetching...' : 'Auto Fetch'}</span>
                        </button>
                      </div>

                      {/* Quick Test GST Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[10px] font-bold text-neutral-400">Quick Test GST:</span>
                        {SAMPLE_GST_PRESETS.map(preset => (
                          <button
                            key={preset.gstin}
                            type="button"
                            onClick={() => handleFetchGSTForEditCustomer(preset.gstin)}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE8DD] hover:bg-[#E5DCD0] text-neutral-700 transition-colors cursor-pointer"
                          >
                            + {preset.label}
                          </button>
                        ))}
                      </div>

                      {/* Status / Error feedback */}
                      {editGstStatus && (
                        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{editGstStatus}</span>
                        </div>
                      )}
                      {editGstError && (
                        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{editGstError}</span>
                        </div>
                      )}
                    </div>

                    {/* Editable Details Fields Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Company / Business Legal Name
                        </label>
                        <input
                          type="text"
                          value={customerEditForm.companyName || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, companyName: e.target.value }) : null)}
                          placeholder="e.g. Oberoi Luxury Resorts & Hotels Ltd"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Customer / Contact Person Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={customerEditForm.name || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                          placeholder="Customer Full Name"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Phone Number
                        </label>
                        <input
                          type="text"
                          value={customerEditForm.phone || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, phone: e.target.value }) : null)}
                          placeholder="+91 98450 12345"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={customerEditForm.email || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, email: e.target.value }) : null)}
                          placeholder="client@company.com"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Registered Principal Place / Site Address
                        </label>
                        <input
                          type="text"
                          value={customerEditForm.siteAddress || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, siteAddress: e.target.value }) : null)}
                          placeholder="Plot, Building, Street, Locality"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          City / Region
                        </label>
                        <input
                          type="text"
                          value={customerEditForm.city || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, city: e.target.value }) : null)}
                          placeholder="Bengaluru"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Pin Code
                        </label>
                        <input
                          type="text"
                          value={customerEditForm.pincode || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, pincode: e.target.value }) : null)}
                          placeholder="560001"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Client Classification
                        </label>
                        <select
                          value={customerEditForm.clientType}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, clientType: e.target.value as ClientType }) : null)}
                          className="w-full px-3.5 py-2.5 text-xs text-[#1C2530] font-semibold"
                        >
                          <option value="Residential Villa">Residential Villa</option>
                          <option value="Commercial Plaza">Commercial Plaza</option>
                          <option value="Corporate Campus">Corporate Campus</option>
                          <option value="Rooftop Terrace">Rooftop Terrace</option>
                          <option value="Farmhouse">Farmhouse</option>
                          <option value="Resort">Resort</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1C2530] mb-1">
                          Customer Status Tag
                        </label>
                        <input
                          type="text"
                          value={customerEditForm.status || ''}
                          onChange={e => setCustomerEditForm(prev => prev ? ({ ...prev, status: e.target.value }) : null)}
                          placeholder="Verified Client / VIP Partner"
                          className="w-full px-3 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8DFD5]">
                      <button
                        type="button"
                        onClick={handleCancelCustomerEdit}
                        className="px-4 py-2 rounded-xl bg-white hover:bg-[#EFE8DD] border border-[#E0D5C7] text-xs font-bold text-neutral-700 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveCustomerEdit}
                        className="px-5 py-2 rounded-xl bg-[#2A4836] hover:bg-[#1E3F27] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Customer Details</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Selected Customer Preview Card (Pastel clay style from reference image) */
                  <div className="p-5 rounded-3xl bg-gradient-to-br from-[#FAF5EE] via-[#F3ECE1] to-[#E9F3EC] border border-[#E0D5C7] shadow-[0_4px_16px_rgba(0,0,0,0.03)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-[#593E1B] uppercase tracking-wider">
                          Selected Client Profile
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#BEDAC5] text-[#1E3F27]">
                          {selectedCustomer.status}
                        </span>
                      </div>

                      {/* Prominent Edit Customer Details CTA */}
                      <button
                        type="button"
                        onClick={() => handleStartEditCustomer(selectedCustomer)}
                        className={`px-3.5 py-1.5 text-xs ${EDIT_PILL_BUTTON_BASE}`}
                        title="Edit customer details, add company name, address or GSTIN"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Details</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pt-1">
                      <div className="space-y-1">
                        <h3 className="text-lg font-bold text-[#1C2530] flex items-center gap-2 flex-wrap">
                          <span>{selectedCustomer.name}</span>
                          {selectedCustomer.companyName && selectedCustomer.companyName !== selectedCustomer.name && (
                            <span className="text-xs font-semibold text-neutral-500 flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5 text-neutral-400" />
                              <span>{selectedCustomer.companyName}</span>
                            </span>
                          )}
                        </h3>

                        {/* GST Badge if present */}
                        {selectedCustomer.gstin ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-100/70 border border-emerald-300 text-emerald-900 text-[11px] font-mono font-bold">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                            <span>GSTIN: {selectedCustomer.gstin}</span>
                            <span className="text-[10px] text-emerald-700 font-sans font-medium">(Active Registry ✓)</span>
                          </div>
                        ) : (
                          <p className="text-[11px] text-neutral-400">
                            No GST record attached · Click 'Edit Details' to auto-fetch company & address
                          </p>
                        )}

                        <div className="flex items-center gap-3 text-xs text-neutral-600 mt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{selectedCustomer.phone}</span>
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{selectedCustomer.email}</span>
                          </span>
                        </div>

                        {selectedCustomer.siteAddress && (
                          <p className="text-[11px] text-neutral-500 flex items-center gap-1 pt-0.5">
                            <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                            <span className="truncate">{selectedCustomer.siteAddress}</span>
                          </p>
                        )}
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <span className="text-[10px] text-neutral-400 block font-medium">Site Locality</span>
                        <span className="text-xs font-bold text-[#1C2530]">{selectedCustomer.city}</span>
                        <span className="block text-[10px] font-semibold text-neutral-500 mt-0.5">
                          {selectedCustomer.clientType}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Project Setup Form */}
                <div className="bg-white/80 border border-[#E8DFD5] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
                  
                  {/* Project Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#1C2530] mb-1.5">
                      Landscape Project / Site Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder={`e.g. ${selectedCustomer.name} Villa Courtyard & Lawn`}
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:border-[#4B6B56] focus:outline-none"
                    />
                  </div>

                  {/* Indicative Budget with Quick Preset Chips */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-[#1C2530]">
                        {isOutsideMadurai
                          ? `Base Estimated Budget (${currency})`
                          : `Estimated Budget Target (${currency})`}
                      </label>
                      <span className="text-xs font-mono font-bold text-[#2A4836] bg-[#BEDAC5]/40 px-2 py-0.5 rounded-lg tabular-nums">
                        Total: ₹ {Number(totalEstimatedBudget).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <input
                      type="number"
                      value={estimatedBudget}
                      onChange={e => setEstimatedBudget(Number(e.target.value))}
                      className="w-full px-4 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm font-mono font-semibold text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none mb-2"
                    />

                    {/* Quick Budget Presets */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] text-neutral-400">Quick set:</span>
                      {[
                        { label: '₹2.5L', value: 250000 },
                        { label: '₹5L', value: 500000 },
                        { label: '₹10L', value: 1000000 },
                        { label: '₹20L', value: 2000000 }
                      ].map(preset => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setPresetBudget(preset.value)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                            estimatedBudget === preset.value
                              ? 'bg-[#1C2530] text-white shadow-xs'
                              : 'bg-[#EFE8DD] text-neutral-700 hover:bg-[#E5DCD0]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Location Toggle: Outside Madurai + Dynamic Outstation Logistics Charge */}
                  {renderLocationLogisticsToggle()}

                  {/* Special Notes */}
                  <div>
                    <label className="block text-xs font-bold text-[#1C2530] mb-1">
                      Client Brief & Special Requirements
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Bermuda lawn turf, organic perimeter shrub borders, drip lines for ficus hedge..."
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ========================================================
               ADD NEW CUSTOMER: 2-COLUMN BALANCED WIDE REGISTRATION FORM
               ======================================================== */
            <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 flex-1">
              
              {/* Left Column: Client Details */}
              <div className="bg-white/80 border border-[#E8DFD5] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#E8DFD5]">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#2A4836]" />
                    <h3 className="font-bold text-sm text-[#1C2530]">Client & Business Information</h3>
                  </div>
                  <span className="text-[10px] font-bold text-neutral-400">Step 1 of 2</span>
                </div>

                {/* GSTIN Lookup & Auto-Fetch Engine Box */}
                <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#1E2522] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#185437]" />
                      <span>GSTIN Auto-Fetch (Address & Company)</span>
                    </label>
                    <span className="text-[10px] text-neutral-400 font-medium">Optional</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={15}
                      value={newGstin}
                      onChange={e => setNewGstin(e.target.value.toUpperCase())}
                      placeholder="e.g. 29AAABO1984K1ZP (15 chars)"
                      className="flex-1 px-3 py-2 text-xs font-mono font-semibold uppercase bg-white border border-[#EAE5DC] rounded-xl text-[#1E2522] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#CBE4D4]"
                    />
                    <button
                      type="button"
                      onClick={() => handleFetchGSTForNewCustomer()}
                      disabled={isFetchingNewGst}
                      className="px-3.5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#A7E3BF]" />
                      <span>{isFetchingNewGst ? 'Fetching...' : 'Auto Fetch'}</span>
                    </button>
                  </div>

                  {/* Quick Preset GST Chips */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[10px] font-bold text-neutral-400">Quick Test:</span>
                    {SAMPLE_GST_PRESETS.map(preset => (
                      <button
                        key={preset.gstin}
                        type="button"
                        onClick={() => handleFetchGSTForNewCustomer(preset.gstin)}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white hover:bg-[#EFE8DD] text-neutral-700 border border-[#E8DFD5] transition-colors cursor-pointer"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Status / Error feedback */}
                  {newGstStatus && (
                    <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{newGstStatus}</span>
                    </div>
                  )}
                  {newGstError && (
                    <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>{newGstError}</span>
                    </div>
                  )}
                </div>

                {/* Company / Legal Name */}
                <div>
                  <label className="block text-xs font-bold text-[#1C2530] mb-1">
                    Company / Organization Name (Trade Name)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Oberoi Luxury Resorts & Hotels Ltd"
                    value={newCompanyName}
                    onChange={e => setNewCompanyName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C2530] mb-1">
                    Client Contact Person Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikramaditya Singhania"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#1C2530] mb-1">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98450 12345"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1C2530] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="client@singhania.in"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#1C2530] mb-1">
                      Property / Client Classification
                    </label>
                    <select
                      value={clientType}
                      onChange={e => setClientType(e.target.value as any)}
                      className="w-full px-4 py-2.5 text-xs sm:text-sm text-[#1C2530] font-semibold"
                    >
                      <option value="Residential Villa">Residential Villa</option>
                      <option value="Commercial Plaza">Commercial Plaza</option>
                      <option value="Corporate Campus">Corporate Campus</option>
                      <option value="Rooftop Terrace">Rooftop Terrace</option>
                      <option value="Farmhouse">Farmhouse Estate</option>
                      <option value="Resort">Resort / Hospitality</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1C2530] mb-1">
                      City / Region
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C2530] mb-1">
                    Site Address / Land Survey Location
                  </label>
                  <input
                    type="text"
                    placeholder="Plot 42, Palm Meadows, Whitefield Extn..."
                    value={siteAddress}
                    onChange={e => setSiteAddress(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                  />
                </div>
              </div>

              {/* Right Column: Project & Scope Setup */}
              <div className="bg-white/80 border border-[#E8DFD5] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center gap-2 pb-2 border-b border-[#E8DFD5]">
                  <Sprout className="w-4 h-4 text-[#2A4836]" />
                  <h3 className="font-bold text-sm text-[#1C2530]">Landscape Project Brief</h3>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C2530] mb-1">
                    Project / Site Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Singhania Estate Zen Garden & Swimming Pool Lawn"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[#1C2530]">
                      {isOutsideMadurai
                        ? `Base Indicative Budget (${currency})`
                        : `Indicative Budget (${currency})`}
                    </label>
                    <span className="text-xs font-mono font-bold text-[#2A4836] tabular-nums">
                      Total: ₹ {Number(totalEstimatedBudget).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    type="number"
                    value={estimatedBudget}
                    onChange={e => setEstimatedBudget(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-white border border-[#E0D5C7] rounded-xl text-xs sm:text-sm font-mono font-semibold text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none"
                  />
                </div>

                {/* Location Toggle: Outside Madurai + Dynamic Outstation Logistics Charge */}
                {renderLocationLogisticsToggle()}

                {/* Dynamic Scope Requirements */}
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-[#1C2530]">
                        Scope Requirements
                      </label>
                      {scopeComponents.length > 0 ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#BEDAC5]/50 text-[#1E3F27] border border-[#A6CCA7]">
                          {scopeComponents.filter(c => c.selected).length}/{scopeComponents.length} Active
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500 border border-neutral-200">
                          Empty (0)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={handleSelectDefaults}
                        className="text-[10px] font-bold text-[#1E3F27] bg-[#BEDAC5]/40 hover:bg-[#BEDAC5]/70 border border-[#A6CCA7] px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                      >
                        {scopeComponents.length === 0 ? 'Load Defaults' : 'Select Defaults'}
                      </button>
                      {scopeComponents.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={handleSelectAll}
                            className="text-[10px] font-bold text-[#1C2530] hover:text-black bg-white hover:bg-[#EFE8DD] border border-[#E8DFD5] px-1.5 py-0.5 rounded-md transition-colors cursor-pointer"
                          >
                            All
                          </button>
                          <button
                            type="button"
                            onClick={handleDeselectAll}
                            className="text-[10px] font-bold text-neutral-500 hover:text-rose-600 bg-white hover:bg-rose-50 border border-[#E8DFD5] px-1.5 py-0.5 rounded-md transition-colors cursor-pointer"
                          >
                            None
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAddScopeForm(prev => !prev)}
                        className="flex items-center gap-1 text-[10px] font-bold text-[#1C2530] hover:text-emerald-800 bg-[#EFE8DD] hover:bg-[#E5DCD0] px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  {/* Add form if toggled */}
                  {showAddScopeForm && (
                    <div className="bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl p-2.5 space-y-2 animate-fade-in shadow-2xs">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Enter scope component name..."
                          value={newScopeInput}
                          onChange={e => setNewScopeInput(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomScope();
                            }
                          }}
                          autoFocus
                          className="flex-1 px-3 py-1.5 bg-white border border-[#EAE5DC] rounded-xl text-xs text-[#1E2522] focus:ring-2 focus:ring-[#CBE4D4] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddCustomScope()}
                          disabled={!newScopeInput.trim()}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] disabled:opacity-40 rounded-full transition-all shrink-0 cursor-pointer"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddScopeForm(false);
                            setNewScopeInput('');
                          }}
                          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded-full transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {scopeComponents.length === 0 ? (
                    <div className="p-3.5 rounded-2xl border border-dashed border-[#EAE5DC] bg-[#FAF8F4]/70 text-center space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-[#BEDAC5]/30 text-[#1E3F27] flex items-center justify-center mx-auto border border-[#A6CCA7]/40">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-bold text-[#1C2530]">No Scope Components Added</p>
                      <p className="text-[10px] text-neutral-500 max-w-xs mx-auto">
                        Empty by default. Add as needed or load suggested defaults.
                      </p>
                      <div className="flex items-center justify-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddScopeForm(true)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1C2530] text-white text-[11px] font-bold hover:bg-black transition-all cursor-pointer shadow-xs"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSelectDefaults}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#BEDAC5]/50 hover:bg-[#BEDAC5]/80 text-[#1E3F27] border border-[#A6CCA7] text-[11px] font-bold transition-all cursor-pointer"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>Load Defaults</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs max-h-48 overflow-y-auto no-scrollbar">
                      {scopeComponents.map(comp => {
                        const style = getScopeThemeStyles(comp.colorTheme, comp.selected);
                        const ScopeIcon = getScopeIcon(comp.name);
                        const isEditing = editingScopeId === comp.id;

                        if (isEditing) {
                          return (
                            <div
                              key={comp.id}
                              onClick={e => e.stopPropagation()}
                              className="p-2 rounded-xl border-2 border-[#BEDAC5] bg-white text-left flex items-center justify-between gap-1 shadow-xs transition-all"
                            >
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${style.badge}`}>
                                  <Pencil className="w-3 h-3" />
                                </div>
                                <input
                                  type="text"
                                  value={editingScopeText}
                                  onChange={e => setEditingScopeText(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveEditScope(comp.id);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      handleCancelEditScope();
                                    }
                                  }}
                                  autoFocus
                                  className="flex-1 px-2 py-0.5 text-xs font-semibold text-[#1E2522] bg-[#FAF8F4] border border-[#CBE4D4] rounded-md focus:outline-none"
                                  placeholder="Component name..."
                                />
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={e => handleSaveEditScope(comp.id, e)}
                                  disabled={!editingScopeText.trim()}
                                  title="Save"
                                  className="p-1 rounded-md bg-[#BEDAC5] text-[#1E3F27] disabled:opacity-40 cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEditScope}
                                  title="Cancel"
                                  className="p-1 rounded-md bg-neutral-100 text-neutral-600 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={comp.id}
                            onClick={() => handleToggleScope(comp.id)}
                            className={`p-2 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer group ${style.card}`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1 mr-1">
                              <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${style.badge}`}>
                                <ScopeIcon className="w-3.5 h-3.5" />
                              </div>
                              <span className={`font-semibold truncate text-[11px] ${style.text}`}>
                                {comp.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              {comp.selected && (
                                <Check className={`w-3.5 h-3.5 mr-0.5 ${style.check}`} />
                              )}
                              <EditActionButton
                                size="xs"
                                onClick={e => handleStartEditScope(comp, e)}
                                title="Edit component name"
                              />
                              <DeleteActionButton
                                size="xs"
                                onClick={e => handleRemoveScope(comp.id, e)}
                                title="Remove component"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Dynamic Lawn Turf Grass Requirement at Beginning */}
                {renderTurfRequirementCard()}

                <div>
                  <label className="block text-xs font-bold text-[#1C2530] mb-1">
                    Client Wishes & Special Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Organic soil fertilization, pet-friendly grass variety, privacy bamboo hedge..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-[#E0D5C7] rounded-xl text-xs text-[#1C2530] focus:ring-2 focus:ring-[#BEDAC5] focus:outline-none resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Bottom Fixed Action Footer: High-Visibility Tactile Clay Bar */}
          <div className="p-4 sm:p-6 border-t border-[#EAE5DC] bg-[#FAF8F4] flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
            
            {/* Selected Summary Badge */}
            <div className="flex items-center gap-2.5 text-xs text-[#5C6661]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#185437]" />
              <span>
                {activeTab === 'existing' ? (
                  <span>
                    Selected Client: <strong className="text-[#1E2522] font-bold">{selectedCustomer.name}</strong> ({selectedCustomer.clientType})
                  </span>
                ) : (
                  <span>
                    Registering: <strong className="text-[#1E2522] font-bold">{clientName || 'New Client'}</strong>
                  </span>
                )}
              </span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline font-mono font-semibold text-[#143D2B] tabular-nums">
                Target: ₹{Number(totalEstimatedBudget).toLocaleString('en-IN')}
                {isOutsideMadurai && activeOutstationCharge > 0
                  ? ` (incl. ₹${activeOutstationCharge.toLocaleString('en-IN')} logistics)`
                  : ''}
              </span>
            </div>

            {/* Buttons */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none py-3 px-6 text-xs sm:text-sm font-bold text-[#5C6661] hover:text-[#1E2522] bg-white hover:bg-[#F7F3EC] border border-[#EAE5DC] rounded-full transition-all text-center cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="flex-1 sm:flex-none py-3 px-7 text-xs sm:text-sm font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-all text-center flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span>
                  {recordMode === 'enquiry'
                    ? activeTab === 'existing'
                      ? 'Create Customer Enquiry'
                      : 'Register Client Enquiry'
                    : activeTab === 'existing'
                    ? 'Initialize Project Workspace'
                    : 'Register & Create Project'}
                </span>
                <ArrowRight className="w-4 h-4 text-[#A7E3BF]" />
              </button>
            </div>
          </div>
        </form>
    </AdaptiveModalShell>
  );
};
