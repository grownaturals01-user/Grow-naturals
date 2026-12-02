import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Upload,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Crop,
  MousePointerClick,
  Copy,
  Check,
  FileText,
  FolderKanban,
  ShoppingBag,
  History,
  Layers,
  ArrowUpRight,
  ExternalLink,
  Trash2,
  UserPlus,
  Building2,
  Image as ImageIcon,
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  Save,
  X,
  Sparkles,
} from 'lucide-react';
import {
  Brochure,
  BrochureAssignmentType,
  BrochureCategory,
  BrochureHotspot,
  BrochurePage,
  BrochurePurchaseStatus,
  BrochureSelection,
  BrochureSelectionHistoryEntry,
  LandscapingProject,
  SelectionBoxRect,
} from '../../types/brochures';
import { CustomerRequirement } from '../../types/requirements';
import {
  DEFAULT_BROCHURE_CATEGORIES,
  linkEnquiryToConfirmedProject,
  loadBrochureCategories,
  loadBrochureHistory,
  loadBrochures,
  loadBrochureSelections,
  loadLandscapingProjects,
  saveBrochureCategories,
  saveBrochureHistory,
  saveBrochures,
  saveBrochureSelections,
  saveLandscapingProjects,
  syncBrochureSelectionToRequirements,
  syncPurchaseStatusToRequirement,
} from '../../data/initialBrochures';
import {
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
  HEADER_ICON_BOX,
  KPI_STRIP_WRAPPER,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  PASTEL_KPI_THEMES,
  SECTION_CARD,
} from '../../utils/cardTheme';
import { loadRequirements } from '../../data/initialRequirements';
import { useFinance } from '../../context/FinanceContext';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import { extractPagesFromImages, extractPagesFromPdfFile } from '../../utils/pdfBrochureLoader';
import { BrochurePageCanvas } from './BrochurePageCanvas';
import {
  BrochureAiExtractedDraft,
  BrochureAiExtractPanel,
  BrochureAiSeedSource,
} from './BrochureAiExtractPanel';
import {
  BrochureUploadProgressBar,
  BrochureUploadToast,
  BrochureUploadedNotice,
} from '../Common/BrochureUploadPopup';

type BrochureSection =
  | 'library'
  | 'upload'
  | 'ai-extract'
  | 'selector'
  | 'customer-items'
  | 'purchase-requirements'
  | 'history';

const PURCHASE_STATUSES: BrochurePurchaseStatus[] = [
  'Requested',
  'Ordered',
  'Received',
  'Delivered',
];

const NEXT_PURCHASE_STATUS: Record<BrochurePurchaseStatus, BrochurePurchaseStatus | null> = {
  Requested: 'Ordered',
  Ordered: 'Received',
  Received: 'Delivered',
  Delivered: null,
};

const PURCHASE_STATUS_STYLE: Record<BrochurePurchaseStatus, string> = {
  Requested: 'bg-amber-50 text-amber-900 border-amber-200',
  Ordered: 'bg-sky-50 text-sky-900 border-sky-200',
  Received: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  Delivered: 'bg-stone-100 text-stone-700 border-stone-200',
};

export const BrochureManagementView: React.FC = () => {
  const { setActiveTab } = useFinance();

  const [brochures, setBrochures] = useState<Brochure[]>(() => loadBrochures());
  const [selections, setSelections] = useState<BrochureSelection[]>(() =>
    loadBrochureSelections()
  );
  const [projects, setProjects] = useState<LandscapingProject[]>(() =>
    loadLandscapingProjects()
  );
  const [history, setHistory] = useState<BrochureSelectionHistoryEntry[]>(() =>
    loadBrochureHistory()
  );
  const [requirements, setRequirements] = useState<CustomerRequirement[]>(() =>
    loadRequirements()
  );

  const [activeSection, setActiveSection] = useState<BrochureSection>('library');

  // Library filters
  const [libraryCategory, setLibraryCategory] = useState<'All' | BrochureCategory>('All');
  const [librarySearch, setLibrarySearch] = useState('');

  // Viewer / Selector state
  const [selectedBrochureId, setSelectedBrochureId] = useState<string>(
    () => loadBrochures()[0]?.id || ''
  );
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(100);
  const [viewerSearch, setViewerSearch] = useState<string>('');
  const [showThumbnails, setShowThumbnails] = useState<boolean>(true);
  const [interactionMode, setInteractionMode] = useState<'hotspot' | 'draw'>('hotspot');

  // Active crop & product form state
  const [activeSelectionBox, setActiveSelectionBox] = useState<SelectionBoxRect | null>(null);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [croppedImageDataUrl, setCroppedImageDataUrl] = useState<string>('');
  const [productName, setProductName] = useState('');
  const [size, setSize] = useState('');
  const [colorVariety, setColorVariety] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [expectedPrice, setExpectedPrice] = useState<number>(0);
  const [budget, setBudget] = useState<number>(0);
  const [additionalRequirements, setAdditionalRequirements] = useState('');

  // Customer / Project Assignment state
  const [assignmentType, setAssignmentType] = useState<BrochureAssignmentType>('enquiry');
  const [selectedReqId, setSelectedReqId] = useState<string>(
    () => loadRequirements()[0]?.id || ''
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    () => loadLandscapingProjects()[0]?.id || ''
  );
  const [walkInName, setWalkInName] = useState('');
  const [walkInMobile, setWalkInMobile] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [categories, setCategories] = useState<string[]>(() => loadBrochureCategories());
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Upload Brochure state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSupplier, setUploadSupplier] = useState('');
  const [uploadCategory, setUploadCategory] = useState<BrochureCategory>(
    () => loadBrochureCategories()[1] || 'Ceramic Pots'
  );
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadStatus, setUploadStatus] = useState<'Active' | 'Draft'>('Active');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadFileType, setUploadFileType] = useState<'pdf' | 'images'>('pdf');
  const [uploadPages, setUploadPages] = useState<BrochurePage[]>([]);
  const [uploadPageCount, setUploadPageCount] = useState<number>(0);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);
  const [uploadProgressPct, setUploadProgressPct] = useState<number | null>(null);
  const [brochureToast, setBrochureToast] = useState<BrochureUploadedNotice | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [aiSeedSource, setAiSeedSource] = useState<BrochureAiSeedSource | null>(null);

  useEffect(() => {
    if (!brochureToast) return;
    const timer = window.setTimeout(() => setBrochureToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [brochureToast]);

  // Customer Selected Items / Convert to Project state
  const [convertingCustomerKey, setConvertingCustomerKey] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectLocation, setNewProjectLocation] = useState('');
  const [customerFilterSearch, setCustomerFilterSearch] = useState('');

  // Purchase Requirements filters
  const [purchaseStatusFilter, setPurchaseStatusFilter] = useState<
    'All' | BrochurePurchaseStatus
  >('All');
  const [purchaseSupplierFilter, setPurchaseSupplierFilter] = useState<string>('All');

  // History filters
  const [historyFilter, setHistoryFilter] = useState<string>('All');
  const [historySearch, setHistorySearch] = useState<string>('');

  // Persist changes
  useEffect(() => {
    saveBrochures(brochures);
  }, [brochures]);

  useEffect(() => {
    saveBrochureSelections(selections);
  }, [selections]);

  useEffect(() => {
    saveLandscapingProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveBrochureHistory(history);
  }, [history]);

  useEffect(() => {
    saveBrochureCategories(categories);
  }, [categories]);

  const allCategories = useMemo(() => {
    const set = new Set<string>(categories);
    brochures.forEach((b) => {
      if (b.category?.trim()) set.add(b.category.trim());
    });
    return Array.from(set);
  }, [categories, brochures]);

  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setCategoryError('Enter a category name.');
      return;
    }
    const existing = allCategories.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setUploadCategory(existing);
      setNewCategoryName('');
      setCategoryError(null);
      setIsAddingCategory(false);
      return;
    }
    setCategories((prev) => [...prev, trimmed]);
    setUploadCategory(trimmed);
    setNewCategoryName('');
    setCategoryError(null);
    setIsAddingCategory(false);
  };

  const handleRemoveCustomCategory = (catToRemove: string) => {
    if (DEFAULT_BROCHURE_CATEGORIES.includes(catToRemove)) return;
    const next = categories.filter((c) => c !== catToRemove);
    setCategories(next);
    if (uploadCategory === catToRemove) {
      setUploadCategory(next[0] || DEFAULT_BROCHURE_CATEGORIES[0]);
    }
    if (libraryCategory === catToRemove) {
      setLibraryCategory('All');
    }
  };

  // Listen for cross-module jumps (e.g., from CustomerRequirementsView "View PDF Page")
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('gn_brochure_jump');
      if (raw) {
        sessionStorage.removeItem('gn_brochure_jump');
        const jump = JSON.parse(raw) as { brochureId?: string; pageNumber?: number };
        if (jump.brochureId) {
          const targetBrochure = brochures.find((b) => b.id === jump.brochureId);
          if (targetBrochure) {
            setSelectedBrochureId(targetBrochure.id);
            const targetPage =
              targetBrochure.pages.find((p) => p.pageNumber === jump.pageNumber)?.pageNumber ||
              targetBrochure.pages[0]?.pageNumber ||
              1;
            setCurrentPageNum(targetPage);
            setActiveSection('selector');
          }
        }
      }
    } catch {
      // ignore
    }
  }, [brochures]);

  const activeBrochure = useMemo(
    () => brochures.find((b) => b.id === selectedBrochureId) || brochures[0] || null,
    [brochures, selectedBrochureId]
  );

  const activePage = useMemo(() => {
    if (!activeBrochure || activeBrochure.pages.length === 0) return null;
    return (
      activeBrochure.pages.find((p) => p.pageNumber === currentPageNum) ||
      activeBrochure.pages[0]
    );
  }, [activeBrochure, currentPageNum]);

  const filteredBrochures = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return brochures.filter((b) => {
      if (libraryCategory !== 'All' && b.category !== libraryCategory) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.supplierName.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [brochures, libraryCategory, librarySearch]);

  const kpis = useMemo(() => {
    const totalCatalogueItems = brochures.reduce(
      (sum, b) => sum + (b.totalCatalogueItems || 0),
      0
    );
    const pendingRequests = selections.filter(
      (s) => s.purchaseStatus === 'Requested' || s.purchaseStatus === 'Ordered'
    ).length;
    return {
      totalBrochures: brochures.length,
      totalCatalogueItems,
      selectedItems: selections.length,
      pendingRequests,
    };
  }, [brochures, selections]);

  const viewerMatchingPages = useMemo(() => {
    if (!activeBrochure) return new Set<number>();
    const q = viewerSearch.trim().toLowerCase();
    if (!q) return new Set<number>();
    const matches = new Set<number>();
    activeBrochure.pages.forEach((p) => {
      const inTitle = p.title.toLowerCase().includes(q);
      const inSub = p.subtitle?.toLowerCase().includes(q);
      const inKw = p.searchKeywords.some((k) => k.toLowerCase().includes(q));
      const inHs = p.hotspots.some(
        (h) =>
          h.productName.toLowerCase().includes(q) ||
          h.sku.toLowerCase().includes(q) ||
          h.colorVariety.toLowerCase().includes(q) ||
          h.size.toLowerCase().includes(q)
      );
      if (inTitle || inSub || inKw || inHs || String(p.pageNumber) === q) {
        matches.add(p.pageNumber);
      }
    });
    return matches;
  }, [activeBrochure, viewerSearch]);

  const openBrochureInViewer = (brochure: Brochure, pageNum?: number) => {
    setSelectedBrochureId(brochure.id);
    const firstPage = pageNum || brochure.pages[0]?.pageNumber || 1;
    setCurrentPageNum(firstPage);
    setActiveSelectionBox(null);
    setActiveHotspotId(null);
    setCroppedImageDataUrl('');
    setViewerSearch('');
    setActiveSection('selector');
  };

  const handleRegionSelected = (
    box: SelectionBoxRect,
    croppedDataUrl: string,
    hotspot?: BrochureHotspot
  ) => {
    setActiveSelectionBox(box);
    setCroppedImageDataUrl(croppedDataUrl);
    if (hotspot) {
      setActiveHotspotId(hotspot.id);
      setProductName(hotspot.productName);
      setSize(hotspot.size);
      setColorVariety(hotspot.colorVariety);
      setExpectedPrice(hotspot.expectedPrice);
      setBudget(hotspot.budget);
      setAdditionalRequirements(hotspot.notes || '');
    } else {
      setActiveHotspotId(null);
    }
  };

  const resolveCustomerAssignment = () => {
    if (assignmentType === 'enquiry') {
      const req = requirements.find((r) => r.id === selectedReqId);
      if (!req) return null;
      return {
        customerName: req.customerName,
        customerMobile: req.mobileNumber,
        linkedRequirementId: req.id,
        linkedProjectId: req.linkedProjectId,
        linkedProjectName: req.linkedProjectName,
        targetLabel: req.linkedProjectName
          ? `${req.linkedProjectName} (${req.id})`
          : `Enquiry ${req.id} · ${req.customerName}`,
      };
    }
    if (assignmentType === 'project') {
      const proj = projects.find((p) => p.id === selectedProjectId);
      if (!proj) return null;
      return {
        customerName: proj.clientName,
        customerMobile: proj.clientMobile,
        linkedRequirementId: proj.sourceRequirementId,
        linkedProjectId: proj.id,
        linkedProjectName: proj.projectName,
        targetLabel: `${proj.projectName} (${proj.id})`,
      };
    }
    if (!walkInName.trim()) return null;
    return {
      customerName: walkInName.trim(),
      customerMobile: walkInMobile.trim(),
      linkedRequirementId: undefined,
      linkedProjectId: undefined,
      linkedProjectName: undefined,
      targetLabel: `Walk-in · ${walkInName.trim()}`,
    };
  };

  const handleCopyItemDetails = async () => {
    if (!activeBrochure || !activePage) return;
    const summary = [
      `Grow Naturals — Brochure Selection`,
      `Brochure: ${activeBrochure.title} (${activeBrochure.supplierName})`,
      `Page: ${activePage.pageNumber}`,
      `Product: ${productName || 'Unspecified item'}`,
      size ? `Size: ${size}` : null,
      colorVariety ? `Colour / Variety: ${colorVariety}` : null,
      `Quantity: ${quantity}`,
      expectedPrice ? `Expected Price: ${formatRupee(expectedPrice)}` : null,
      budget ? `Budget: ${formatRupee(budget)}` : null,
      additionalRequirements ? `Notes: ${additionalRequirements}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // Fallback ignored in restricted frames
    }
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2200);
  };

  const handleSaveSelection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBrochure || !activePage || !productName.trim()) return;
    const target = resolveCustomerAssignment();
    if (!target) return;

    const now = new Date().toISOString();
    const nextSelNum =
      selections.reduce((max, s) => {
        const m = s.id.match(/SEL-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;
    const newId = `SEL-${String(nextSelNum).padStart(3, '0')}`;

    const finalCropped = croppedImageDataUrl || activePage.imageUrl || activeBrochure.coverImage || '';
    const finalBox = activeSelectionBox || { x: 10, y: 10, width: 80, height: 80 };

    const draftSelection: BrochureSelection = {
      id: newId,
      brochureId: activeBrochure.id,
      brochureTitle: activeBrochure.title,
      supplierName: activeBrochure.supplierName,
      category: activeBrochure.category,
      pageNumber: activePage.pageNumber,
      selectionBox: finalBox,
      croppedImageDataUrl: finalCropped,
      productName: productName.trim(),
      size: size.trim() || 'Standard',
      colorVariety: colorVariety.trim() || 'Standard',
      quantity: Math.max(1, Number(quantity) || 1),
      expectedPrice: Number(expectedPrice) || 0,
      budget: Number(budget) || Number(expectedPrice) || 0,
      additionalRequirements: additionalRequirements.trim(),
      assignmentType,
      linkedRequirementId: target.linkedRequirementId,
      linkedProjectId: target.linkedProjectId,
      linkedProjectName: target.linkedProjectName,
      customerName: target.customerName,
      customerMobile: target.customerMobile,
      purchaseStatus: 'Requested',
      createdAt: now,
      updatedAt: now,
    };

    const synced = syncBrochureSelectionToRequirements(draftSelection);
    const savedSelection: BrochureSelection = {
      ...draftSelection,
      linkedRequirementId: synced.requirementId,
      linkedRequirementItemId: synced.requirementItemId,
    };

    setSelections((prev) => [savedSelection, ...prev]);
    setRequirements(loadRequirements());

    const histEntry: BrochureSelectionHistoryEntry = {
      id: `HIST-${Date.now()}`,
      selectionId: savedSelection.id,
      brochureId: activeBrochure.id,
      brochureTitle: activeBrochure.title,
      pageNumber: activePage.pageNumber,
      productName: savedSelection.productName,
      customerName: savedSelection.customerName,
      targetLabel: target.targetLabel,
      action: 'Created',
      newValue: `Requested · ${savedSelection.quantity} qty`,
      timestamp: now,
      note: `Selected from ${activeBrochure.title} (Page ${activePage.pageNumber}) and synced to ${synced.requirementId}.`,
    };
    setHistory((prev) => [histEntry, ...prev]);

    // Reset item-specific fields while keeping customer/page context ready for fast multi-item selection
    setActiveSelectionBox(null);
    setActiveHotspotId(null);
    setCroppedImageDataUrl('');
    setProductName('');
    setSize('');
    setColorVariety('');
    setQuantity(1);
    setExpectedPrice(0);
    setBudget(0);
    setAdditionalRequirements('');
    if (assignmentType === 'walk_in') {
      setSelectedReqId(synced.requirementId);
      setAssignmentType('enquiry');
      setWalkInName('');
      setWalkInMobile('');
    }
    setSavedNotice(
      `Saved to ${target.customerName} (${synced.requirementId}) & Purchase Requirements`
    );
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleUpdatePurchaseStatus = (
    selectionId: string,
    newStatus: BrochurePurchaseStatus
  ) => {
    const target = selections.find((s) => s.id === selectionId);
    if (!target || target.purchaseStatus === newStatus) return;

    const prevStatus = target.purchaseStatus;
    const now = new Date().toISOString();

    setSelections((prev) =>
      prev.map((s) =>
        s.id === selectionId ? { ...s, purchaseStatus: newStatus, updatedAt: now } : s
      )
    );
    syncPurchaseStatusToRequirement(target, newStatus);
    setRequirements(loadRequirements());

    const histEntry: BrochureSelectionHistoryEntry = {
      id: `HIST-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      selectionId: target.id,
      brochureId: target.brochureId,
      brochureTitle: target.brochureTitle,
      pageNumber: target.pageNumber,
      productName: target.productName,
      customerName: target.customerName,
      targetLabel: target.linkedProjectName || target.linkedRequirementId || target.customerName,
      action: 'Status Changed',
      previousValue: prevStatus,
      newValue: newStatus,
      timestamp: now,
      note: `Purchase status updated from ${prevStatus} to ${newStatus}.`,
    };
    setHistory((prev) => [histEntry, ...prev]);
  };

  const handleRemoveSelection = (selectionId: string) => {
    const target = selections.find((s) => s.id === selectionId);
    if (!target) return;
    setSelections((prev) => prev.filter((s) => s.id !== selectionId));
    setHistory((prev) => [
      {
        id: `HIST-${Date.now()}`,
        selectionId: target.id,
        brochureId: target.brochureId,
        brochureTitle: target.brochureTitle,
        pageNumber: target.pageNumber,
        productName: target.productName,
        customerName: target.customerName,
        targetLabel: target.linkedProjectName || target.linkedRequirementId || target.customerName,
        action: 'Removed',
        previousValue: target.purchaseStatus,
        timestamp: new Date().toISOString(),
        note: 'Removed from brochure selection list.',
      },
      ...prev,
    ]);
  };

  const handleFileUploadChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setUploadProgressText('Starting upload...');
    setUploadProgressPct(5);

    const first = files[0];
    const isPdf = first.type === 'application/pdf' || first.name.toLowerCase().endsWith('.pdf');

    try {
      if (isPdf) {
        setUploadFileType('pdf');
        setUploadFileName(first.name);
        if (!uploadTitle.trim()) {
          setUploadTitle(first.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '));
        }
        const res = await extractPagesFromPdfFile(first, 20, (cur, total, pct, stage) => {
          const computedPct =
            typeof pct === 'number'
              ? pct
              : Math.min(99, Math.max(10, Math.round((cur / Math.max(1, total)) * 100)));
          setUploadProgressPct(computedPct);
          setUploadProgressText(stage || `Rendering PDF page ${cur} of ${total}...`);
        });
        setUploadPages(res.pages);
        setUploadPageCount(res.totalPdfPages);
        setUploadProgressPct(100);
        setUploadProgressText(
          `Uploaded ${res.pages.length} page${res.pages.length === 1 ? '' : 's'} of ${first.name}`
        );
        setBrochureToast({
          title: 'Brochure is uploaded',
          detail: `${first.name} · ${res.pages.length} page${res.pages.length === 1 ? '' : 's'} ready`,
        });
      } else {
        setUploadFileType('images');
        const label =
          files.length === 1 ? first.name : `${files.length} catalogue images`;
        setUploadFileName(label);
        if (!uploadTitle.trim()) {
          setUploadTitle(first.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
        }
        setUploadProgressPct(10);
        setUploadProgressText(`Uploading ${files.length} catalogue image(s)...`);
        const pages = await extractPagesFromImages(files, (cur, total, pct) => {
          setUploadProgressPct(pct);
          setUploadProgressText(
            cur > 0
              ? `Uploaded image sheet ${cur} of ${total}...`
              : `Preparing ${total} image sheet(s)...`
          );
        });
        if (pages.length === 0) {
          throw new Error('Please choose a valid PDF or image file (.png, .jpg, .webp).');
        }
        setUploadPages(pages);
        setUploadPageCount(pages.length);
        setUploadProgressPct(100);
        setUploadProgressText(
          `Uploaded ${pages.length} image sheet${pages.length === 1 ? '' : 's'}`
        );
        setBrochureToast({
          title: 'Brochure is uploaded',
          detail: `${label} · ${pages.length} sheet${pages.length === 1 ? '' : 's'} ready`,
        });
      }
    } catch (err) {
      setUploadProgressText(null);
      setUploadProgressPct(null);
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not read the uploaded file. Try another PDF or image sheet.'
      );
    }
  };

  const submitNewBrochure = (openSelectorAfter: boolean) => {
    if (!uploadTitle.trim() || !uploadSupplier.trim()) {
      setUploadError('Please enter both Brochure Title and Supplier Name.');
      return;
    }
    if (uploadPages.length === 0) {
      setUploadError('Please upload a PDF file or at least one catalogue image.');
      return;
    }

    const nextNum =
      brochures.reduce((max, b) => {
        const m = b.id.match(/BR-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;
    const newId = `BR-${String(nextNum).padStart(3, '0')}`;

    const newBrochure: Brochure = {
      id: newId,
      title: uploadTitle.trim(),
      supplierName: uploadSupplier.trim(),
      category: uploadCategory,
      description:
        uploadDescription.trim() ||
        `${uploadCategory} supplier catalogue uploaded from ${uploadFileName}.`,
      status: uploadStatus,
      pageCount: uploadPageCount || uploadPages.length,
      totalCatalogueItems: Math.max((uploadPageCount || uploadPages.length) * 6, 12),
      coverImage: uploadPages[0]?.imageUrl,
      uploadedAt: new Date().toISOString(),
      fileType: uploadFileType,
      fileName: uploadFileName,
      pages: uploadPages,
    };

    setBrochures((prev) => [newBrochure, ...prev]);

    setUploadTitle('');
    setUploadSupplier('');
    setUploadDescription('');
    setUploadFileName('');
    setUploadPages([]);
    setUploadPageCount(0);
    setUploadProgressText(null);
    setUploadProgressPct(null);
    setUploadError(null);
    setBrochureToast({
      title: 'Brochure is uploaded',
      detail: `${newBrochure.title} (${newBrochure.pageCount} pages)`,
    });

    if (openSelectorAfter) {
      openBrochureInViewer(newBrochure, 1);
    } else {
      setSelectedBrochureId(newBrochure.id);
      setActiveSection('library');
    }
  };

  const handleSaveNewBrochure = (e: React.FormEvent) => {
    e.preventDefault();
    submitNewBrochure(false);
  };

  const launchAiExtractFromUpload = () => {
    if (uploadPages.length === 0) {
      setUploadError('Please upload a PDF or catalogue images first before running AI Extract.');
      return;
    }
    setUploadError(null);
    setAiSeedSource({
      mode: 'upload',
      title: uploadTitle.trim() || uploadFileName.replace(/\.[^/.]+$/, ''),
      supplierName: uploadSupplier.trim() || 'Supplier',
      category: uploadCategory,
      fileName: uploadFileName,
      fileType: uploadFileType,
      pages: uploadPages,
      pageCount: uploadPageCount || uploadPages.length,
    });
    setActiveSection('ai-extract');
  };

  const launchAiExtractForBrochure = (brochure: Brochure, pageNumber?: number) => {
    setAiSeedSource({
      mode: 'existing',
      brochureId: brochure.id,
      title: brochure.title,
      supplierName: brochure.supplierName,
      category: brochure.category,
      fileName: brochure.fileName,
      fileType: brochure.fileType === 'images' ? 'images' : 'pdf',
      pages: brochure.pages,
      pageCount: brochure.pageCount,
      targetPageNumber: pageNumber,
    });
    setActiveSection('ai-extract');
  };

  const handleApplyAiExtractedItems = (params: {
    sourceMode: 'existing' | 'upload';
    existingBrochureId?: string;
    brochureTitle: string;
    supplierName: string;
    defaultCategory: string;
    fileName: string;
    fileType: 'pdf' | 'images';
    pages: BrochurePage[];
    totalPageCount: number;
    verifiedDrafts: BrochureAiExtractedDraft[];
    openSelectorAfter: boolean;
  }) => {
    // 1. Register any new categories proposed/edited during verification
    const knownCategories = [...allCategories];
    const newCategoriesAdded: string[] = [];

    const resolveDraftCategory = (d: BrochureAiExtractedDraft): string => {
      const candidate =
        d.categoryMode === 'new' && d.newCategoryName.trim()
          ? d.newCategoryName.trim()
          : d.mappedCategory.trim() || params.defaultCategory;
      const existing = knownCategories.find(
        (c) => c.toLowerCase() === candidate.toLowerCase()
      );
      if (existing) return existing;
      knownCategories.push(candidate);
      newCategoriesAdded.push(candidate);
      return candidate;
    };

    const resolvedPerDraft = params.verifiedDrafts.map((d) => ({
      draft: d,
      category: resolveDraftCategory(d),
    }));

    if (newCategoriesAdded.length > 0) {
      setCategories((prev) => {
        const next = [...prev];
        newCategoriesAdded.forEach((nc) => {
          if (!next.some((c) => c.toLowerCase() === nc.toLowerCase())) {
            next.push(nc);
          }
        });
        return next;
      });
    }

    // Majority category for the brochure record
    const categoryCounts: Record<string, number> = {};
    resolvedPerDraft.forEach(({ category }) => {
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });
    const primaryCategory =
      Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      params.defaultCategory ||
      knownCategories[0] ||
      'Ceramic Pots';

    // Group verified drafts into interactive BrochureHotspot entries per pageNumber
    const hotspotsByPage: Record<number, BrochureHotspot[]> = {};
    const keywordsByPage: Record<number, string[]> = {};

    resolvedPerDraft.forEach(({ draft, category }, idx) => {
      const pgNum = draft.pageNumber || params.pages[0]?.pageNumber || 1;
      if (!hotspotsByPage[pgNum]) hotspotsByPage[pgNum] = [];
      if (!keywordsByPage[pgNum]) keywordsByPage[pgNum] = [];

      const hs: BrochureHotspot = {
        id: `hs-ai-${Date.now()}-${idx}`,
        productName: draft.productName.trim() || `Extracted Item ${idx + 1}`,
        sku: draft.sku.trim() || `AI-${String(idx + 1).padStart(3, '0')}`,
        size: draft.dimensions.trim() || 'Standard',
        colorVariety: draft.colorVariety.trim() || 'Standard',
        expectedPrice: draft.expectedPrice && draft.expectedPrice > 0 ? draft.expectedPrice : 0,
        budget: draft.expectedPrice && draft.expectedPrice > 0 ? draft.expectedPrice : 0,
        notes: [draft.notes, category ? `Category: ${category}` : '']
          .filter(Boolean)
          .join(' · '),
        x: draft.cropBox.x,
        y: draft.cropBox.y,
        width: draft.cropBox.width,
        height: draft.cropBox.height,
      };
      hotspotsByPage[pgNum].push(hs);

      [draft.productName, draft.sku, draft.dimensions, draft.colorVariety, category]
        .filter(Boolean)
        .forEach((val) => {
          val
            .toLowerCase()
            .split(/[^a-z0-9-]+/)
            .forEach((tok) => {
              if (tok.length >= 2) keywordsByPage[pgNum].push(tok);
            });
        });
    });

    const mergePages = (basePages: BrochurePage[]): BrochurePage[] =>
      basePages.map((pg) => {
        const addedHotspots = hotspotsByPage[pg.pageNumber] || [];
        const addedKeywords = keywordsByPage[pg.pageNumber] || [];
        if (addedHotspots.length === 0 && addedKeywords.length === 0) return pg;

        const existingKeys = new Set(
          pg.hotspots.map(
            (h) => `${h.productName.toLowerCase()}::${h.sku.toLowerCase()}`
          )
        );
        const dedupedNew = addedHotspots.filter(
          (h) =>
            !existingKeys.has(
              `${h.productName.toLowerCase()}::${h.sku.toLowerCase()}`
            )
        );
        const mergedKw = Array.from(
          new Set([...(pg.searchKeywords || []), ...addedKeywords])
        ).slice(0, 60);

        return {
          ...pg,
          hotspots: [...pg.hotspots, ...dedupedNew],
          searchKeywords: mergedKw,
        };
      });

    let resultingBrochure: Brochure;

    if (params.sourceMode === 'existing' && params.existingBrochureId) {
      const target = brochures.find((b) => b.id === params.existingBrochureId);
      if (target) {
        const updatedPages = mergePages(target.pages);
        const totalHotspots = updatedPages.reduce(
          (sum, p) => sum + p.hotspots.length,
          0
        );
        resultingBrochure = {
          ...target,
          pages: updatedPages,
          totalCatalogueItems: Math.max(target.totalCatalogueItems, totalHotspots),
        };
        setBrochures((prev) =>
          prev.map((b) => (b.id === target.id ? resultingBrochure : b))
        );
      } else {
        const nextNum =
          brochures.reduce((max, b) => {
            const m = b.id.match(/BR-(\d+)/);
            return m ? Math.max(max, parseInt(m[1], 10)) : max;
          }, 0) + 1;
        const mergedPages = mergePages(params.pages);
        resultingBrochure = {
          id: `BR-${String(nextNum).padStart(3, '0')}`,
          title: params.brochureTitle,
          supplierName: params.supplierName,
          category: primaryCategory,
          description: `AI-extracted catalogue (${resolvedPerDraft.length} verified products across ${mergedPages.length} pages).`,
          status: 'Active',
          pageCount: params.totalPageCount || mergedPages.length,
          totalCatalogueItems: Math.max(resolvedPerDraft.length, mergedPages.length * 4),
          coverImage: mergedPages[0]?.imageUrl,
          uploadedAt: new Date().toISOString(),
          fileType: params.fileType,
          fileName: params.fileName,
          pages: mergedPages,
        };
        setBrochures((prev) => [resultingBrochure, ...prev]);
      }
    } else {
      const nextNum =
        brochures.reduce((max, b) => {
          const m = b.id.match(/BR-(\d+)/);
          return m ? Math.max(max, parseInt(m[1], 10)) : max;
        }, 0) + 1;
      const mergedPages = mergePages(params.pages);
      resultingBrochure = {
        id: `BR-${String(nextNum).padStart(3, '0')}`,
        title: params.brochureTitle,
        supplierName: params.supplierName,
        category: primaryCategory,
        description: `AI-extracted catalogue (${resolvedPerDraft.length} verified products mapped across ${mergedPages.length} pages).`,
        status: 'Active',
        pageCount: params.totalPageCount || mergedPages.length,
        totalCatalogueItems: Math.max(resolvedPerDraft.length, mergedPages.length * 4),
        coverImage: mergedPages[0]?.imageUrl,
        uploadedAt: new Date().toISOString(),
        fileType: params.fileType,
        fileName: params.fileName,
        pages: mergedPages,
      };
      setBrochures((prev) => [resultingBrochure, ...prev]);

      // Clear Upload form if it came from there
      setUploadTitle('');
      setUploadSupplier('');
      setUploadDescription('');
      setUploadFileName('');
      setUploadPages([]);
      setUploadPageCount(0);
    }

    setSelectedBrochureId(resultingBrochure.id);
    return {
      brochure: resultingBrochure,
      addedHotspotsCount: resolvedPerDraft.length,
      newCategoriesAdded,
    };
  };

  // Grouped Customer Selected Items (combines selections from different brochures for the same customer/project)
  const groupedCustomerSelections = useMemo(() => {
    const groups: Record<
      string,
      {
        key: string;
        customerName: string;
        customerMobile: string;
        linkedRequirementId?: string;
        linkedProjectId?: string;
        linkedProjectName?: string;
        items: BrochureSelection[];
        totalBudget: number;
        brochuresUsed: string[];
      }
    > = {};

    const q = customerFilterSearch.trim().toLowerCase();

    selections.forEach((sel) => {
      if (q) {
        const match =
          sel.customerName.toLowerCase().includes(q) ||
          sel.productName.toLowerCase().includes(q) ||
          sel.brochureTitle.toLowerCase().includes(q) ||
          (sel.linkedProjectName || '').toLowerCase().includes(q);
        if (!match) return;
      }

      const key =
        sel.linkedProjectId ||
        sel.linkedRequirementId ||
        `${sel.customerName.toLowerCase()}__${sel.customerMobile}`;

      if (!groups[key]) {
        groups[key] = {
          key,
          customerName: sel.customerName,
          customerMobile: sel.customerMobile,
          linkedRequirementId: sel.linkedRequirementId,
          linkedProjectId: sel.linkedProjectId,
          linkedProjectName: sel.linkedProjectName,
          items: [],
          totalBudget: 0,
          brochuresUsed: [],
        };
      }
      groups[key].items.push(sel);
      groups[key].totalBudget += (sel.budget || sel.expectedPrice || 0) * (sel.quantity || 1);
      if (!groups[key].brochuresUsed.includes(sel.brochureTitle)) {
        groups[key].brochuresUsed.push(sel.brochureTitle);
      }
    });

    return Object.values(groups);
  }, [selections, customerFilterSearch]);

  const handleConvertEnquiryToProject = (groupKey: string) => {
    const grp = groupedCustomerSelections.find((g) => g.key === groupKey);
    if (!grp || !newProjectName.trim()) return;

    const now = new Date().toISOString();
    const nextProjNum =
      projects.reduce((max, p) => {
        const m = p.id.match(/PRJ-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 100) + 1;
    const projectId = `PRJ-${nextProjNum}`;

    const newProject: LandscapingProject = {
      id: projectId,
      projectName: newProjectName.trim(),
      clientName: grp.customerName,
      clientMobile: grp.customerMobile,
      siteLocation: newProjectLocation.trim() || 'Client Site',
      status: 'Confirmed Project',
      sourceRequirementId: grp.linkedRequirementId,
      convertedFromEnquiryAt: now,
      budgetEstimate: grp.totalBudget,
      createdAt: now,
      notes: `Converted from ${grp.linkedRequirementId || 'customer selections'} with ${grp.items.length} brochure item(s).`,
    };

    setProjects((prev) => [newProject, ...prev]);

    const itemIdsToLink = new Set(grp.items.map((i) => i.id));
    setSelections((prev) =>
      prev.map((s) =>
        itemIdsToLink.has(s.id)
          ? {
              ...s,
              assignmentType: 'project',
              linkedProjectId: newProject.id,
              linkedProjectName: newProject.projectName,
              updatedAt: now,
            }
          : s
      )
    );

    if (grp.linkedRequirementId) {
      linkEnquiryToConfirmedProject(grp.linkedRequirementId, newProject);
      setRequirements(loadRequirements());
    }

    const histEntries: BrochureSelectionHistoryEntry[] = grp.items.map((s, idx) => ({
      id: `HIST-${Date.now()}-${idx}`,
      selectionId: s.id,
      brochureId: s.brochureId,
      brochureTitle: s.brochureTitle,
      pageNumber: s.pageNumber,
      productName: s.productName,
      customerName: grp.customerName,
      targetLabel: `${newProject.projectName} (${newProject.id})`,
      action: 'Converted to Project',
      previousValue: grp.linkedRequirementId
        ? `Enquiry ${grp.linkedRequirementId}`
        : 'Customer Selection',
      newValue: `Confirmed Project ${newProject.id}`,
      timestamp: now,
      note: 'Enquiry converted into confirmed project; original brochure PDF, page number, crop & purchase status preserved.',
    }));
    setHistory((prev) => [...histEntries, ...prev]);

    setConvertingCustomerKey(null);
    setNewProjectName('');
    setNewProjectLocation('');
  };

  const uniqueSuppliers = useMemo(() => {
    const s = new Set<string>();
    selections.forEach((sel) => s.add(sel.supplierName));
    return ['All', ...Array.from(s)];
  }, [selections]);

  const filteredPurchaseSelections = useMemo(() => {
    return selections.filter((s) => {
      if (purchaseStatusFilter !== 'All' && s.purchaseStatus !== purchaseStatusFilter) {
        return false;
      }
      if (purchaseSupplierFilter !== 'All' && s.supplierName !== purchaseSupplierFilter) {
        return false;
      }
      return true;
    });
  }, [selections, purchaseStatusFilter, purchaseSupplierFilter]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return history.filter((h) => {
      if (historyFilter !== 'All' && h.action !== historyFilter) return false;
      if (!q) return true;
      return (
        h.productName.toLowerCase().includes(q) ||
        h.customerName.toLowerCase().includes(q) ||
        h.brochureTitle.toLowerCase().includes(q) ||
        h.targetLabel.toLowerCase().includes(q)
      );
    });
  }, [history, historyFilter, historySearch]);

  const navItems: {
    id: BrochureSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'library', label: 'Brochure Library', icon: BookOpen, badge: brochures.length },
    { id: 'upload', label: 'Upload Brochure', icon: Upload },
    { id: 'ai-extract', label: 'AI Extract', icon: Sparkles },
    { id: 'selector', label: 'PDF Product Selector', icon: Crop },
    {
      id: 'customer-items',
      label: 'Customer Selected Items',
      icon: FolderKanban,
      badge: groupedCustomerSelections.length,
    },
    {
      id: 'purchase-requirements',
      label: 'Purchase Requirements',
      icon: ShoppingBag,
      badge: kpis.pendingRequests,
    },
    { id: 'history', label: 'Selection History', icon: History, badge: history.length },
  ];

  return (
    <div className="space-y-6">
      <BrochureUploadToast
        notice={brochureToast}
        onClose={() => setBrochureToast(null)}
      />
      {/* Header matching 3-layer soft pastel card spec */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className={HEADER_ICON_BOX}>
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1e1e24] tracking-tight">
              Brochure Library
            </h1>
            <p className="text-xs text-[#6b655e]">
              Manage supplier catalogues and customer selections
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('customer-requirements')}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5 shrink-0`}
          >
            <span>Customer Requirements</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#78716c]" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAiSeedSource(null);
              setActiveSection('ai-extract');
            }}
            className={`${MINT_PILL_BTN} py-2 px-3.5 text-xs flex items-center gap-1.5 shrink-0`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Extract</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('upload')}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5 shrink-0`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Brochure</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation: Clean Horizontal Tabs (scrollable on narrow viewports) */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {navItems.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-[#111115] text-white border-[#111115] shadow-2xs'
                  : 'bg-white text-[#57534e] border-[#ebe4d8] hover:bg-[#faf7f2] hover:text-[#1e1e24]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : ''}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`text-[10px] font-extrabold tabular-nums ${
                    isActive ? 'text-white/80' : 'text-[#78716c]'
                  }`}
                >
                  ({tab.badge})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 1. BROCHURE LIBRARY (DASHBOARD) */}
      {activeSection === 'library' && (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className={`${KPI_STRIP_WRAPPER} grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5`}>
            <div className={`${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                  <BookOpen className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Total Brochures</div>
                <div className={`text-2xl sm:text-[28px] font-black tracking-tight mt-0.5 tabular-nums leading-tight ${PASTEL_KPI_THEMES.cream.value}`}>
                  {kpis.totalBrochures}
                </div>
                <div className={`text-[11px] font-medium mt-1.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                  {brochures.filter((b) => b.status === 'Active').length} active catalogues
                </div>
              </div>
            </div>

            <div className={`${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                  <Layers className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>Catalogue Items</div>
                <div className={`text-2xl sm:text-[28px] font-black tracking-tight mt-0.5 tabular-nums leading-tight ${PASTEL_KPI_THEMES.sky.value}`}>
                  {kpis.totalCatalogueItems.toLocaleString('en-IN')}
                </div>
                <div className={`text-[11px] font-medium mt-1.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                  Across {allCategories.length} product categories
                </div>
              </div>
            </div>

            <div
              onClick={() => setActiveSection('customer-items')}
              className={`cursor-pointer ${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                  <FolderKanban className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.lavender.title}`}>Selected Items</div>
                <div className={`text-2xl sm:text-[28px] font-black tracking-tight mt-0.5 tabular-nums leading-tight ${PASTEL_KPI_THEMES.lavender.value}`}>
                  {kpis.selectedItems}
                </div>
                <div className={`text-[11px] font-medium mt-1.5 ${PASTEL_KPI_THEMES.lavender.sub}`}>
                  Linked to {groupedCustomerSelections.length} customers / projects
                </div>
              </div>
            </div>

            <div
              onClick={() => setActiveSection('purchase-requirements')}
              className={`cursor-pointer ${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>Pending Requests</div>
                <div className={`text-2xl sm:text-[28px] font-black tracking-tight mt-0.5 tabular-nums leading-tight ${PASTEL_KPI_THEMES.mint.value}`}>
                  {kpis.pendingRequests}
                </div>
                <div className={`text-[11px] font-medium mt-1.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                  Awaiting procurement or delivery
                </div>
              </div>
            </div>
          </div>

          {/* Category Filter + Search */}
          <div className="bg-white p-4 rounded-[26px] border border-[#ebe4d8] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {(['All', ...allCategories] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    libraryCategory === cat
                      ? 'bg-[#111115] text-white'
                      : 'bg-[#faf7f2] border border-[#ebe4d8] text-[#57534e] hover:bg-[#f2ece2]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#78716c] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search brochure, supplier, category..."
                className="w-full pl-9 pr-3 py-2 rounded-full border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white text-xs outline-none"
              />
            </div>
          </div>

          {/* Brochure Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBrochures.map((brochure) => {
              const selCount = selections.filter((s) => s.brochureId === brochure.id).length;
              return (
                <div
                  key={brochure.id}
                  className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden flex flex-col justify-between hover:border-[#d8cebe] transition-colors"
                >
                  <div>
                    {/* Cover Preview */}
                    <div
                      onClick={() => openBrochureInViewer(brochure)}
                      className="relative h-48 bg-[#faf7f2] overflow-hidden cursor-pointer group border-b border-[#f0ece5]"
                    >
                      {brochure.coverImage ? (
                        <img
                          src={brochure.coverImage}
                          alt={brochure.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#78716c]">
                          <FileText className="w-10 h-10" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent flex items-end justify-between p-4">
                        <span className="text-[11px] font-bold text-white/95">
                          {brochure.category}
                        </span>
                        <span className="text-[11px] font-bold text-[#fce5be] flex items-center gap-1">
                          <span>Open PDF Viewer</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold text-[#262422] leading-snug">
                            {brochure.title}
                          </h3>
                          <p className="text-xs text-[#78716c] font-medium mt-0.5 tabular-nums">
                            {brochure.supplierName} · {brochure.pageCount} pages
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-bold shrink-0 ${
                            brochure.status === 'Active'
                              ? 'text-emerald-700'
                              : 'text-stone-500'
                          }`}
                        >
                          {brochure.status}
                        </span>
                      </div>

                      <p className="text-xs text-[#57534e] line-clamp-2 leading-relaxed">
                        {brochure.description}
                      </p>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="px-5 py-3.5 bg-[#fdfbf8] border-t border-[#ebe4d8] flex items-center justify-between gap-2 text-xs">
                    <div className="text-[11px] text-[#78716c] font-semibold tabular-nums">
                      {brochure.pages.length} interactive sheets · {selCount} selected
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => launchAiExtractForBrochure(brochure)}
                        className={`${MINT_PILL_BTN} py-1.5 px-3 inline-flex items-center gap-1 shrink-0`}
                        title="Parse PDF products, SKUs & dimensions with Gemini AI"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Extract</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openBrochureInViewer(brochure)}
                        className="px-3.5 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white font-bold text-xs whitespace-nowrap shrink-0 transition-colors"
                      >
                        Select Products
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. UPLOAD BROCHURE */}
      {activeSection === 'upload' && (
        <form
          onSubmit={handleSaveNewBrochure}
          className={`${SECTION_CARD} max-w-4xl`}
        >
          <div className="border-b border-[#ebe4d8] pb-4">
            <h2 className="text-base font-extrabold text-[#262422]">
              Upload Supplier Brochure or Catalogue
            </h2>
            <p className="text-xs text-[#78716c] mt-0.5">
              Upload a multi-page PDF catalogue or product image sheets. Pages are rendered in-browser for zooming, text search, and region cropping.
            </p>
          </div>

          {/* Drag & Drop File Zone */}
          <label className="block border-2 border-dashed border-[#d8cfc2] hover:border-[#1e1e24] bg-[#faf7f2] hover:bg-[#f6f1ea] rounded-3xl p-6 sm:p-8 text-center cursor-pointer transition-colors">
            <input
              type="file"
              accept=".pdf,application/pdf,image/*"
              multiple
              onChange={(e) => handleFileUploadChange(e.target.files)}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-[#1e1e24] text-[#fce5be] flex items-center justify-center mx-auto mb-3 shadow-xs">
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-sm font-bold text-[#262422]">
              {uploadFileName ? uploadFileName : 'Click to upload supplier PDF or catalogue images'}
            </div>
            <div className="text-xs text-[#78716c] mt-1">
              Supports .pdf (up to 20 pages rendered immediately) and .jpg / .png / .webp sheets
            </div>
          </label>

          <BrochureUploadProgressBar
            percent={uploadProgressPct}
            label={uploadProgressText}
          />

          {uploadError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {uploadError}
            </div>
          )}

          {/* Metadata Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Brochure Title *
              </label>
              <input
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="e.g. Designer Terracotta Series 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Supplier Name *
              </label>
              <input
                type="text"
                required
                value={uploadSupplier}
                onChange={(e) => setUploadSupplier(e.target.value)}
                placeholder="e.g. Oasis Ceramics Bengaluru"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-[#78716c] uppercase">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCategory((prev) => !prev);
                    setCategoryError(null);
                  }}
                  className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  {isAddingCategory ? (
                    <>
                      <X className="w-3 h-3" />
                      <span>Close</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3" />
                      <span>Add Category</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={uploadCategory}
                  onChange={(e) => {
                    if (e.target.value === '__add_new__') {
                      setIsAddingCategory(true);
                      setCategoryError(null);
                      return;
                    }
                    setUploadCategory(e.target.value);
                  }}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                >
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__add_new__">+ Add New Category...</option>
                </select>
                {!DEFAULT_BROCHURE_CATEGORIES.includes(uploadCategory) && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomCategory(uploadCategory)}
                    className={`${DELETE_CIRCLE_BTN} shrink-0`}
                    title={`Delete custom category "${uploadCategory}"`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isAddingCategory && (
                <div className="p-2.5 rounded-xl bg-[#faf7f2] border border-[#ece5db] space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => {
                        setNewCategoryName(e.target.value);
                        if (categoryError) setCategoryError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCategory();
                        }
                      }}
                      placeholder="e.g. Garden Lighting, Drip Kits..."
                      className="flex-1 px-3 py-2 rounded-lg border border-[#ece5db] bg-white text-xs outline-none font-medium"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="px-3 py-2 rounded-lg bg-[#1e1e24] hover:bg-black text-white text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {categoryError && (
                    <div className="text-[11px] font-semibold text-rose-600">
                      {categoryError}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Status
              </label>
              <select
                value={uploadStatus}
                onChange={(e) => setUploadStatus(e.target.value as 'Active' | 'Draft')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Description
              </label>
              <textarea
                rows={2}
                value={uploadDescription}
                onChange={(e) => setUploadDescription(e.target.value)}
                placeholder="Key product lines, material notes, lead times..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>
          </div>

          {/* Rendered Pages Preview Strip */}
          {uploadPages.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#262422] tabular-nums">
                Extracted Pages Ready ({uploadPages.length} of {uploadPageCount} total pages)
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {uploadPages.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="w-28 shrink-0 rounded-xl border border-[#ece5db] overflow-hidden bg-[#faf7f2]"
                  >
                    {p.imageUrl && (
                      <img
                        src={p.imageUrl}
                        alt={`Page ${p.pageNumber}`}
                        className="w-full h-24 object-cover"
                      />
                    )}
                    <div className="p-1.5 text-[10px] font-bold text-[#262422] truncate tabular-nums">
                      Page {p.pageNumber}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setActiveSection('library')}
              className={NEUTRAL_PILL_BTN}
            >
              Cancel
            </button>
            {uploadPages.length > 0 && (
              <button
                type="button"
                onClick={launchAiExtractFromUpload}
                className="px-4 py-2 rounded-full bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] text-[#5e481b] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Extract Products</span>
              </button>
            )}
            <button
              type="submit"
              className={`${MINT_PILL_BTN} py-2 px-4 text-xs flex items-center gap-1.5`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => submitNewBrochure(true)}
              className={`${DARK_CTA_PILL} flex items-center gap-2`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Save &amp; Open Selector</span>
            </button>
          </div>
        </form>
      )}

      {/* 2B. AI EXTRACT (GEMINI PDF PRODUCT, SKU, DIMENSION & CATEGORY PARSER) */}
      {activeSection === 'ai-extract' && (
        <BrochureAiExtractPanel
          brochures={brochures}
          existingCategories={allCategories}
          seedSource={aiSeedSource}
          onApplyExtractedItems={handleApplyAiExtractedItems}
          onOpenLibrary={() => setActiveSection('library')}
          onOpenInSelector={(brochure, pageNum) => openBrochureInViewer(brochure, pageNum)}
          onBrochureUploaded={(title, detail) => setBrochureToast({ title, detail })}
        />
      )}

      {/* 3. PDF PRODUCT SELECTOR */}
      {activeSection === 'selector' && activeBrochure && activePage && (
        <div className="space-y-4">
          {/* Top Viewer Toolbar */}
          <div className="bg-white p-3.5 rounded-[26px] border border-[#ebe4d8] shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowThumbnails((prev) => !prev)}
                className="p-2 rounded-xl bg-[#faf7f2] hover:bg-[#f0ece5] border border-[#ece5db] text-[#262422]"
                title={showThumbnails ? 'Hide Thumbnails' : 'Show Thumbnails'}
              >
                {showThumbnails ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>

              <select
                value={activeBrochure.id}
                onChange={(e) => {
                  const found = brochures.find((b) => b.id === e.target.value);
                  if (found) openBrochureInViewer(found);
                }}
                className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs font-bold text-[#262422] outline-none max-w-[230px]"
              >
                {brochures.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.supplierName})
                  </option>
                ))}
              </select>

              {/* Page Navigation */}
              <div className="flex items-center gap-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => {
                    const idx = activeBrochure.pages.findIndex(
                      (p) => p.pageNumber === activePage.pageNumber
                    );
                    if (idx > 0) setCurrentPageNum(activeBrochure.pages[idx - 1].pageNumber);
                  }}
                  className="p-1.5 rounded-lg hover:bg-white text-[#262422] disabled:opacity-35"
                  disabled={
                    activeBrochure.pages.findIndex(
                      (p) => p.pageNumber === activePage.pageNumber
                    ) <= 0
                  }
                  title="Previous Page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-bold text-[#262422] tabular-nums whitespace-nowrap">
                  Page {activePage.pageNumber} / {activeBrochure.pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const idx = activeBrochure.pages.findIndex(
                      (p) => p.pageNumber === activePage.pageNumber
                    );
                    if (idx < activeBrochure.pages.length - 1) {
                      setCurrentPageNum(activeBrochure.pages[idx + 1].pageNumber);
                    }
                  }}
                  className="p-1.5 rounded-lg hover:bg-white text-[#262422] disabled:opacity-35"
                  disabled={
                    activeBrochure.pages.findIndex(
                      (p) => p.pageNumber === activePage.pageNumber
                    ) >=
                    activeBrochure.pages.length - 1
                  }
                  title="Next Page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 15))}
                  className="p-1.5 rounded-lg hover:bg-white text-[#262422]"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-bold text-[#262422] tabular-nums w-12 text-center">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 15))}
                  className="p-1.5 rounded-lg hover:bg-white text-[#262422]"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Search & Mode Toggle */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-48 sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#78716c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={viewerSearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setViewerSearch(val);
                    const q = val.trim().toLowerCase();
                    if (q) {
                      const firstMatch = activeBrochure.pages.find(
                        (p) =>
                          p.title.toLowerCase().includes(q) ||
                          p.searchKeywords.some((k) => k.toLowerCase().includes(q)) ||
                          p.hotspots.some((h) => h.productName.toLowerCase().includes(q))
                      );
                      if (firstMatch) setCurrentPageNum(firstMatch.pageNumber);
                    }
                  }}
                  placeholder="Search inside brochure..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs outline-none"
                />
              </div>

              <div className="flex items-center bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
                <button
                  type="button"
                  onClick={() => setInteractionMode('hotspot')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    interactionMode === 'hotspot'
                      ? 'bg-[#1e1e24] text-white shadow-2xs'
                      : 'text-[#57534e] hover:text-[#1e1e24]'
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  <span>Click Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInteractionMode('draw')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    interactionMode === 'draw'
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-[#57534e] hover:text-[#1e1e24]'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Draw Selection Box</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  launchAiExtractForBrochure(activeBrochure, activePage.pageNumber)
                }
                className="px-3.5 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f6ead0] border border-[#f0e0be] text-[#5e481b] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                title="Auto-detect product names, SKUs, and dimensions from this page with Gemini AI"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Extract</span>
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs font-bold text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{savedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('customer-items')}
                className="underline text-emerald-800 whitespace-nowrap"
              >
                View Selected Items
              </button>
            </div>
          )}

          {/* Main 3-Pane Selector Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left Rail: Page Thumbnails */}
            {showThumbnails && (
              <div className="xl:col-span-2 bg-white rounded-[26px] border border-[#ebe4d8] p-3 space-y-2.5 max-h-[680px] overflow-y-auto shadow-2xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] px-1">
                  Page Thumbnails
                </div>
                <div className="flex xl:flex-col gap-2.5 overflow-x-auto xl:overflow-x-visible pb-1 xl:pb-0">
                  {activeBrochure.pages.map((p) => {
                    const isCur = p.pageNumber === activePage.pageNumber;
                    const isSearchMatch = viewerMatchingPages.has(p.pageNumber);
                    const pageSelCount = selections.filter(
                      (s) => s.brochureId === activeBrochure.id && s.pageNumber === p.pageNumber
                    ).length;

                    return (
                      <button
                        key={p.pageNumber}
                        type="button"
                        onClick={() => {
                          setCurrentPageNum(p.pageNumber);
                          setActiveSelectionBox(null);
                          setActiveHotspotId(null);
                        }}
                        className={`w-28 xl:w-full shrink-0 text-left rounded-[18px] border p-1.5 transition-all ${
                          isCur
                            ? 'border-[#111115] bg-[#fbf3e1] ring-1 ring-[#111115]'
                            : isSearchMatch
                            ? 'border-[#bee2cc] bg-[#e9f7ee]'
                            : 'border-[#ebe4d8] bg-[#fdfbf8] hover:bg-white'
                        }`}
                      >
                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#f0ece5]">
                          {p.imageUrl && (
                            <img
                              src={p.imageUrl}
                              alt={`Page ${p.pageNumber}`}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="mt-1.5 px-1 flex items-center justify-between text-[11px] font-bold text-[#262422] tabular-nums">
                          <span>Page {p.pageNumber}</span>
                          {pageSelCount > 0 && (
                            <span className="text-[10px] text-amber-800">{pageSelCount} sel</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Center: Interactive PDF/Catalogue Page Canvas */}
            <div className={showThumbnails ? 'xl:col-span-6' : 'xl:col-span-8'}>
              <BrochurePageCanvas
                brochureTitle={activeBrochure.title}
                supplierName={activeBrochure.supplierName}
                page={activePage}
                zoom={zoom}
                interactionMode={interactionMode}
                activeSelectionBox={activeSelectionBox}
                activeHotspotId={activeHotspotId}
                savedSelectionsOnPage={selections.filter(
                  (s) =>
                    s.brochureId === activeBrochure.id && s.pageNumber === activePage.pageNumber
                )}
                onRegionSelected={handleRegionSelected}
              />
            </div>

            {/* Right: Product Selection Form ("Add Selected Brochure Item") */}
            <form
              onSubmit={handleSaveSelection}
              className="xl:col-span-4 bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1e1e24]">
                    Add Selected Brochure Item
                  </h2>
                  <p className="text-[11px] text-[#78716c] truncate max-w-[220px]">
                    {activeBrochure.title} · {activeBrochure.supplierName}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] text-[11px] font-extrabold tabular-nums shrink-0">
                  Page {activePage.pageNumber}
                </span>
              </div>

              {/* Cropped Image Preview */}
              <div className="rounded-2xl border border-[#ece5db] bg-[#faf7f2] p-3 flex items-center gap-3">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#e3dbd0] bg-white shrink-0 flex items-center justify-center">
                  {croppedImageDataUrl ? (
                    <img
                      src={croppedImageDataUrl}
                      alt="Selected product crop"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-[#a8a29e]" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-[#262422]">
                    {croppedImageDataUrl
                      ? 'Product Image Cropped'
                      : 'Select Product on Page'}
                  </div>
                  <p className="text-[11px] text-[#78716c] leading-snug">
                    {croppedImageDataUrl
                      ? `Reference saved from Page ${activePage.pageNumber}. Fill specs & assign to customer.`
                      : 'Click a product frame on the left or switch to "Draw Selection Box" to crop any region.'}
                  </p>
                </div>
              </div>

              {/* Specs */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g. Ribbed Charcoal Floor Planter"
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#78716c] uppercase">
                      Size
                    </label>
                    <input
                      type="text"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      placeholder="e.g. 18 inch"
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#78716c] uppercase">
                      Colour / Variety
                    </label>
                    <input
                      type="text"
                      value={colorVariety}
                      onChange={(e) => setColorVariety(e.target.value)}
                      placeholder="e.g. Black / Ribbed"
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#78716c] uppercase">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none tabular-nums font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#78716c] uppercase">
                      Expected (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={expectedPrice || ''}
                      onChange={(e) => setExpectedPrice(Number(e.target.value))}
                      placeholder="2400"
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#78716c] uppercase">
                      Budget (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={budget || ''}
                      onChange={(e) => setBudget(Number(e.target.value))}
                      placeholder="3000"
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Additional Requirements
                  </label>
                  <textarea
                    rows={2}
                    value={additionalRequirements}
                    onChange={(e) => setAdditionalRequirements(e.target.value)}
                    placeholder="Drainage saucer, soil mix, delivery instructions..."
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                  />
                </div>
              </div>

              {/* Assign to Customer / Project */}
              <div className="p-3.5 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2.5">
                <div className="text-[10px] font-bold text-[#78716c] uppercase">
                  Assign to Customer / Project
                </div>
                <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-[#ece5db]">
                  {(
                    [
                      ['enquiry', 'Enquiry'],
                      ['project', 'Project'],
                      ['walk_in', 'Walk-in'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAssignmentType(val)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                        assignmentType === val
                          ? 'bg-[#1e1e24] text-white'
                          : 'text-[#57534e] hover:bg-[#faf7f2]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {assignmentType === 'enquiry' && (
                  <select
                    value={selectedReqId}
                    onChange={(e) => setSelectedReqId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-semibold outline-none"
                  >
                    {requirements.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} · {r.customerName} ({r.mobileNumber || 'No phone'})
                      </option>
                    ))}
                  </select>
                )}

                {assignmentType === 'project' && (
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-semibold outline-none"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} · {p.projectName} ({p.clientName})
                      </option>
                    ))}
                  </select>
                )}

                {assignmentType === 'walk_in' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      placeholder="Customer Name *"
                      className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs outline-none"
                    />
                    <input
                      type="tel"
                      value={walkInMobile}
                      onChange={(e) => setWalkInMobile(e.target.value)}
                      placeholder="Mobile Number"
                      className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyItemDetails}
                  className="px-3.5 py-2.5 rounded-xl bg-[#faf7f2] hover:bg-[#f0ece5] border border-[#ece5db] text-[#262422] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Item Details</span>
                    </>
                  )}
                </button>

                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#1e1e24] hover:bg-black text-white font-bold shadow-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#fce5be]" />
                  <span>Add to Requirements</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. CUSTOMER SELECTED ITEMS (Cross-brochure unified view & Enquiry -> Project Conversion) */}
      {activeSection === 'customer-items' && (
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#1e1e24]">
                Customer Selected Items
              </h2>
              <p className="text-xs text-[#6b655e]">
                All brochure selections grouped per customer or project with original PDF, page number, cropped image &amp; live purchase status
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#78716c] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={customerFilterSearch}
                onChange={(e) => setCustomerFilterSearch(e.target.value)}
                placeholder="Filter by customer, project, item..."
                className="w-full pl-9 pr-3 py-2 rounded-full border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white text-xs outline-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            {groupedCustomerSelections.map((grp) => {
              const isConfirmedProject = Boolean(grp.linkedProjectId);
              const isConverting = convertingCustomerKey === grp.key;

              return (
                <div
                  key={grp.key}
                  className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden"
                >
                  {/* Customer / Project Group Header */}
                  <div className="p-5 bg-[#fdfbf8] border-b border-[#ebe4d8] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-[#262422]">
                          {grp.customerName}
                        </h3>
                        {grp.customerMobile && (
                          <span className="text-xs font-mono text-emerald-700">
                            {grp.customerMobile}
                          </span>
                        )}
                        {isConfirmedProject ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                            <Building2 className="w-3.5 h-3.5" />
                            <span>
                              Confirmed Project · {grp.linkedProjectName} ({grp.linkedProjectId})
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>
                              Enquiry {grp.linkedRequirementId ? `· ${grp.linkedRequirementId}` : ''}
                            </span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#78716c] tabular-nums">
                        {grp.items.length} item{grp.items.length === 1 ? '' : 's'} selected across{' '}
                        {grp.brochuresUsed.length} brochure{grp.brochuresUsed.length === 1 ? '' : 's'} ({grp.brochuresUsed.join(', ')}) · Est. Total {formatRupee(grp.totalBudget)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isConfirmedProject && (
                        <button
                          type="button"
                          onClick={() => {
                            setConvertingCustomerKey(isConverting ? null : grp.key);
                            setNewProjectName(`${grp.customerName} Landscaping Project`);
                            setNewProjectLocation('');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          <span>Convert Enquiry to Confirmed Project</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveTab('customer-requirements')}
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#faf7f2] border border-[#ece5db] text-[#262422] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <span>Open in Requirements</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Enquiry -> Project Conversion Panel */}
                  {isConverting && (
                    <div className="p-4 bg-emerald-50/70 border-b border-emerald-200 flex flex-col sm:flex-row items-stretch sm:items-end gap-3 text-xs">
                      <div className="flex-1 space-y-1">
                        <label className="text-[10px] font-bold text-emerald-900 uppercase">
                          Confirmed Project Name *
                        </label>
                        <input
                          type="text"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          placeholder="e.g. Arun Balcony Garden Setup"
                          className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white outline-none font-semibold"
                        />
                      </div>
                      <div className="flex-1 space-y-1">
                        <label className="text-[10px] font-bold text-emerald-900 uppercase">
                          Site Location
                        </label>
                        <input
                          type="text"
                          value={newProjectLocation}
                          onChange={(e) => setNewProjectLocation(e.target.value)}
                          placeholder="e.g. Koramangala, Bengaluru"
                          className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white outline-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleConvertEnquiryToProject(grp.key)}
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                        >
                          Confirm Conversion
                        </button>
                        <button
                          type="button"
                          onClick={() => setConvertingCustomerKey(null)}
                          className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-emerald-900 font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Selections Table inside Customer Card */}
                  <div className="divide-y divide-[#f4efe8]">
                    {grp.items.map((sel) => {
                      const sourceBrochure = brochures.find((b) => b.id === sel.brochureId);
                      return (
                        <div
                          key={sel.id}
                          className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#faf7f2]/60"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <img
                              src={sel.croppedImageDataUrl}
                              alt={sel.productName}
                              className="w-16 h-16 rounded-2xl object-cover border border-[#ece5db] bg-white shrink-0"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="text-sm font-extrabold text-[#262422]">
                                {sel.productName}
                              </div>
                              <div className="text-xs text-[#57534e]">
                                {[sel.size, sel.colorVariety, `${sel.quantity} qty`]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                              <div className="text-[11px] text-[#78716c] flex flex-wrap items-center gap-x-2 gap-y-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    sourceBrochure &&
                                    openBrochureInViewer(sourceBrochure, sel.pageNumber)
                                  }
                                  className="font-bold text-amber-900 hover:underline inline-flex items-center gap-1"
                                >
                                  <BookOpen className="w-3 h-3" />
                                  <span>
                                    {sel.brochureTitle} · Page {sel.pageNumber}
                                  </span>
                                </button>
                                <span>· {sel.supplierName}</span>
                                {sel.additionalRequirements && (
                                  <span className="truncate max-w-md">
                                    · Note: {sel.additionalRequirements}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <div className="text-right tabular-nums">
                              <div className="text-xs font-extrabold text-[#262422]">
                                {formatRupee(sel.expectedPrice || sel.budget)}
                              </div>
                              <div className="text-[10px] text-[#78716c]">
                                Budget: {formatRupee(sel.budget)}
                              </div>
                            </div>

                            <select
                              value={sel.purchaseStatus}
                              onChange={(e) =>
                                handleUpdatePurchaseStatus(
                                  sel.id,
                                  e.target.value as BrochurePurchaseStatus
                                )
                              }
                              className={`px-3 py-1.5 rounded-xl border text-xs font-bold outline-none ${
                                PURCHASE_STATUS_STYLE[sel.purchaseStatus]
                              }`}
                            >
                              {PURCHASE_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => handleRemoveSelection(sel.id)}
                              className={DELETE_CIRCLE_BTN}
                              title="Remove Selection"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {groupedCustomerSelections.length === 0 && (
              <div className="bg-white p-10 rounded-[26px] border border-[#ebe4d8] text-center text-xs text-[#78716c] shadow-2xs">
                No customer brochure selections found. Open the PDF Product Selector to add items.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. PURCHASE REQUIREMENTS (Procurement To-Do) */}
      {activeSection === 'purchase-requirements' && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#262422]">
                Purchase Requirements &amp; Procurement To-Do
              </h2>
              <p className="text-xs text-[#78716c]">
                Track supplier enquiries, orders, stock arrival, and customer deliveries synced with Customer Requirements
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
                {(['All', ...PURCHASE_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPurchaseStatusFilter(st)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      purchaseStatusFilter === st
                        ? 'bg-[#1e1e24] text-white'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                value={purchaseSupplierFilter}
                onChange={(e) => setPurchaseSupplierFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs font-bold text-[#262422] outline-none"
              >
                {uniqueSuppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup === 'All' ? 'All Suppliers' : sup}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#f0ece5] text-[10px] font-bold text-[#78716c] uppercase">
                  <th className="py-2.5 px-3">Selected Item</th>
                  <th className="py-2.5 px-3">Customer / Project</th>
                  <th className="py-2.5 px-3">Brochure Source</th>
                  <th className="py-2.5 px-3">Supplier</th>
                  <th className="py-2.5 px-3">Qty &amp; Budget</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Procurement Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4efe8]">
                {filteredPurchaseSelections.map((sel) => {
                  const nextStatus = NEXT_PURCHASE_STATUS[sel.purchaseStatus];
                  const sourceBrochure = brochures.find((b) => b.id === sel.brochureId);
                  return (
                    <tr key={sel.id} className="hover:bg-[#faf7f2]/70">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={sel.croppedImageDataUrl}
                            alt={sel.productName}
                            className="w-11 h-11 rounded-xl object-cover border border-[#ece5db] shrink-0"
                          />
                          <div>
                            <div className="font-bold text-[#262422]">{sel.productName}</div>
                            <div className="text-[11px] text-[#78716c]">
                              {sel.size} · {sel.colorVariety}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[#262422]">{sel.customerName}</div>
                        <div className="text-[11px] text-[#78716c]">
                          {sel.linkedProjectName || sel.linkedRequirementId || 'Walk-in'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            sourceBrochure &&
                            openBrochureInViewer(sourceBrochure, sel.pageNumber)
                          }
                          className="text-left text-amber-900 hover:underline font-semibold"
                        >
                          <div>{sel.brochureTitle}</div>
                          <div className="text-[11px] text-[#78716c] tabular-nums">
                            Page {sel.pageNumber}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#57534e]">
                        {sel.supplierName}
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-bold text-[#262422]">{sel.quantity} qty</div>
                        <div className="text-[11px] text-[#78716c]">
                          {formatRupee(sel.budget * sel.quantity)} total
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={sel.purchaseStatus}
                          onChange={(e) =>
                            handleUpdatePurchaseStatus(
                              sel.id,
                              e.target.value as BrochurePurchaseStatus
                            )
                          }
                          className={`px-2.5 py-1 rounded-xl border text-xs font-bold outline-none ${
                            PURCHASE_STATUS_STYLE[sel.purchaseStatus]
                          }`}
                        >
                          {PURCHASE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {nextStatus ? (
                          <button
                            type="button"
                            onClick={() => handleUpdatePurchaseStatus(sel.id, nextStatus)}
                            className="px-3 py-1.5 rounded-xl bg-[#1e1e24] hover:bg-black text-white text-[11px] font-bold whitespace-nowrap"
                          >
                            Mark {nextStatus}
                          </button>
                        ) : (
                          <span className="text-[11px] font-bold text-emerald-700">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredPurchaseSelections.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-[#78716c]">
                      No procurement items match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. SELECTION HISTORY */}
      {activeSection === 'history' && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#262422]">
                Brochure Selection History &amp; Revisions
              </h2>
              <p className="text-xs text-[#78716c]">
                Audit trail of product selections, status updates, and enquiry-to-project conversions
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={historyFilter}
                onChange={(e) => setHistoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs font-bold outline-none"
              >
                <option value="All">All Actions</option>
                <option value="Created">Created</option>
                <option value="Status Changed">Status Changed</option>
                <option value="Converted to Project">Converted to Project</option>
                <option value="Removed">Removed</option>
              </select>
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search history..."
                className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs outline-none w-48"
              />
            </div>
          </div>

          <div className="divide-y divide-[#f4efe8]">
            {filteredHistory.map((entry) => (
              <div
                key={entry.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-[#262422] flex flex-wrap items-center gap-1.5">
                    <span className="text-amber-900">{entry.action}</span>
                    <span>· {entry.productName}</span>
                    <span className="font-normal text-[#78716c]">
                      for {entry.customerName} ({entry.targetLabel})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#78716c] tabular-nums">
                    {entry.brochureTitle} · Page {entry.pageNumber}
                    {entry.previousValue && entry.newValue
                      ? ` · ${entry.previousValue} → ${entry.newValue}`
                      : entry.newValue
                      ? ` · ${entry.newValue}`
                      : ''}
                  </div>
                  {entry.note && (
                    <div className="text-[11px] text-[#57534e]">{entry.note}</div>
                  )}
                </div>
                <div className="text-[11px] font-mono text-[#78716c] shrink-0 tabular-nums">
                  {formatDateDisplay(entry.timestamp)}
                </div>
              </div>
            ))}
            {filteredHistory.length === 0 && (
              <div className="py-8 text-center text-xs text-[#78716c]">
                No matching selection history records.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
