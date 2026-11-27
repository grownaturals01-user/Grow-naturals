import React, { useState, useRef } from 'react';
import { LandscapingProject, ProjectDocument } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import {
  EditActionButton,
  DeleteActionButton,
  DELETE_PILL_BUTTON_BASE,
} from '../common/ActionIconButtons';
import {
  Paperclip,
  Upload,
  Link2,
  FileText,
  Image as ImageIcon,
  Map,
  ShieldCheck,
  Droplets,
  Receipt,
  Search,
  Trash2,
  ExternalLink,
  Eye,
  Plus,
  Check,
  Copy,
  FolderOpen,
  Filter,
  Grid,
  List as ListIcon,
  X,
  FileCheck,
  Calendar,
  User,
  Sparkles,
  Tag,
  Tags,
  Loader2,
  CheckCircle2,
  Files,
  SlidersHorizontal,
  RefreshCw,
  FolderPlus,
  ArrowRight,
  History,
  RotateCcw,
  Stamp,
  GitBranch,
  AlertCircle,
  Pencil,
  Download,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { ProjectDocumentVersion } from '../../types/landscaping';

interface ProjectDocumentsSectionProps {
  project: LandscapingProject;
  initialOpenModal?: boolean;
  onCloseModal?: () => void;
  isModalView?: boolean;
}

type CategoryFilter = 'all' | ProjectDocument['category'];

const CATEGORIES: Array<ProjectDocument['category']> = [
  'Site Plan',
  'Contract',
  'Permit',
  'Site Photo',
  'Soil/Water Report',
  'Irrigation Scheme',
  'Invoice / Receipt',
  'Uncategorized',
  'Other',
];

interface BatchFileItem {
  id: string;
  file: File;
  title: string;
  category: ProjectDocument['category'];
  fileSize: string;
  mimeType: string;
  previewUrl: string;
  tags: string[]; // defaulted to ['Uncategorized']
  notes: string;
  status: 'ready' | 'processing' | 'done' | 'error';
}

const PRESET_SAMPLE_DOCS: Array<Omit<ProjectDocument, 'id' | 'uploadedAt'>> = [
  {
    title: 'Master CAD Plot Plan & Hardscape Details',
    category: 'Site Plan',
    type: 'file',
    fileName: 'Cadastral_Master_Landscape_Plan_v2.dwg',
    fileSize: '4.6 MB',
    mimeType: 'application/octet-stream',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    uploadedBy: 'Senior Landscape Architect',
    notes: 'Approved architectural drawings with levels, boundary offsets, and hardscape paving.',
    tags: ['Master Plan', 'CAD', 'Uncategorized'],
  },
  {
    title: 'Signed Client Landscaping Work Order & Scope Contract',
    category: 'Contract',
    type: 'file',
    fileName: 'Landscaping_Agreement_Signed.pdf',
    fileSize: '1.9 MB',
    mimeType: 'application/pdf',
    url: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80',
    uploadedBy: 'Project Management Office',
    notes: 'Signed contract detailing scope of work, milestone payments, and plant warranty.',
    tags: ['Contract', 'Signed', 'Uncategorized'],
    versionNumber: 1,
    versionLabel: 'v1.0',
  },
  {
    title: 'Municipal Landscaping & Tree Clearance Permit',
    category: 'Permit',
    type: 'file',
    fileName: 'Municipal_Site_Clearance_Permit_v1.pdf',
    fileSize: '980 KB',
    mimeType: 'application/pdf',
    url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
    uploadedBy: 'Compliance Coordinator',
    notes: 'Approved local authority permit for excavation, borewell trenching, and boundary tree pruning.',
    tags: ['Permit', 'Approved', 'Compliance'],
    versionNumber: 1,
    versionLabel: 'v1.0',
  },
  {
    title: 'Pre-work Site Topography & Existing Soil Photo',
    category: 'Site Photo',
    type: 'file',
    fileName: 'Site_Condition_Before_Excavation.jpg',
    fileSize: '3.2 MB',
    mimeType: 'image/jpeg',
    url: 'https://images.unsplash.com/photo-1558904541-efa8c4a08931?auto=format&fit=crop&w=1200&q=80',
    uploadedBy: 'Site Surveyor',
    notes: 'Pre-construction inspection photograph taken during initial site visit.',
    tags: ['Site Photo', 'Before', 'Uncategorized'],
  },
  {
    title: 'Soil pH, Organic Carbon & Water TDS Lab Report',
    category: 'Soil/Water Report',
    type: 'file',
    fileName: 'Soil_Water_Agronomy_Lab_Certificate.pdf',
    fileSize: '740 KB',
    mimeType: 'application/pdf',
    url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80',
    uploadedBy: 'Horticulture Agronomist',
    notes: 'pH 6.8, TDS 360ppm. Recommended 2 inches sand bed and vermicompost enrichment.',
    tags: ['Soil Lab', 'Agronomy', 'Uncategorized'],
  },
  {
    title: 'Cloud BIM & 3D Irrigation Hydraulic Map Link',
    category: 'Irrigation Scheme',
    type: 'link',
    url: 'https://drive.google.com/drive/folders/terraflow-cad-drawings',
    uploadedBy: 'Irrigation Lead',
    notes: 'Interactive cloud folder containing pop-up valve layouts and pipe sizing diagrams.',
    tags: ['Irrigation', 'Cloud BIM', 'Uncategorized'],
  },
];

export const ProjectDocumentsSection: React.FC<ProjectDocumentsSectionProps> = ({
  project,
  initialOpenModal = false,
  isModalView = false,
  onCloseModal,
}) => {
  const { addProjectDocument, addProjectDocuments, deleteProjectDocument, updateProjectDocument } = useProjects();
  const documents = project.documents || [];

  // Filter & View State
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Attachment Modal / Tab State
  const [showAddModal, setShowAddModal] = useState(initialOpenModal);
  const [attachType, setAttachType] = useState<'upload' | 'link'>('upload');
  const [presetUploadCategory, setPresetUploadCategory] = useState<ProjectDocument['category'] | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Batch Files Queue State
  const [batchFiles, setBatchFiles] = useState<BatchFileItem[]>([]);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [bulkCategory, setBulkCategory] = useState<ProjectDocument['category'] | ''>('');
  const [bulkNewTag, setBulkNewTag] = useState('');
  const [newTagInputPerItem, setNewTagInputPerItem] = useState<{ [id: string]: string }>({});

  // Single Link URL Form State
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<ProjectDocument['category']>('Site Plan');
  const [docLinkUrl, setDocLinkUrl] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [docUploadedBy, setDocUploadedBy] = useState(
    project.step4Planning?.supervisorName || project.step1Enquiry?.clientName || 'Landscape Architect'
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const additionalFileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview / Details Modal State
  const [previewDoc, setPreviewDoc] = useState<ProjectDocument | null>(null);
  const [previewNewTagInput, setPreviewNewTagInput] = useState('');
  const [copiedDocId, setCopiedDocId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [deleteConfirmDoc, setDeleteConfirmDoc] = useState<ProjectDocument | null>(null);

  // Edit Document Metadata Modal State
  const [editingDoc, setEditingDoc] = useState<ProjectDocument | null>(null);
  const [editDocTitle, setEditDocTitle] = useState('');
  const [editDocCategory, setEditDocCategory] = useState<ProjectDocument['category']>('Site Plan');
  const [editDocTagsInput, setEditDocTagsInput] = useState('');
  const [editDocUploadedBy, setEditDocUploadedBy] = useState('');
  const [editDocNotes, setEditDocNotes] = useState('');

  // Version Upload Modal State
  const [versionTargetDoc, setVersionTargetDoc] = useState<ProjectDocument | null>(null);
  const [versionSourceType, setVersionSourceType] = useState<'file' | 'link'>('file');
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [versionPreviewUrl, setVersionPreviewUrl] = useState<string>('');
  const [versionLinkUrl, setVersionLinkUrl] = useState<string>('');
  const [versionLabelInput, setVersionLabelInput] = useState<string>('v2.0');
  const [versionNotesInput, setVersionNotesInput] = useState<string>('');
  const [versionAuthorInput, setVersionAuthorInput] = useState<string>(
    project.step4Planning?.supervisorName || 'Landscape Architect'
  );
  const [versionError, setVersionError] = useState<string | null>(null);
  const versionFileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleOpenEditDoc = (doc: ProjectDocument) => {
    setEditingDoc(doc);
    setEditDocTitle(doc.title || '');
    setEditDocCategory(doc.category || 'Site Plan');
    setEditDocTagsInput((doc.tags || []).join(', '));
    setEditDocUploadedBy(doc.uploadedBy || '');
    setEditDocNotes(doc.notes || '');
  };

  const handleSaveEditDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc || !editDocTitle.trim()) return;
    const parsedTags = editDocTagsInput
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    const updatedFields: Partial<ProjectDocument> = {
      title: editDocTitle.trim(),
      category: editDocCategory,
      tags: parsedTags.length > 0 ? parsedTags : ['Uncategorized'],
      uploadedBy: editDocUploadedBy.trim() || editingDoc.uploadedBy || 'Landscape Architect',
      notes: editDocNotes.trim(),
    };
    updateProjectDocument(project.id, editingDoc.id, updatedFields);
    if (previewDoc?.id === editingDoc.id) {
      setPreviewDoc({ ...previewDoc, ...updatedFields });
    }
    setEditingDoc(null);
    showNotification('Document metadata updated.');
  };

  const getVersionLabel = (doc: ProjectDocument): string => {
    if (doc.versionLabel) return doc.versionLabel;
    if (doc.versionNumber) return `v${doc.versionNumber}.0`;
    return 'v1.0';
  };

  const getNormalizedVersions = (doc: ProjectDocument): ProjectDocumentVersion[] => {
    if (doc.versionHistory && doc.versionHistory.length > 0) {
      return [...doc.versionHistory].sort((a, b) => b.versionNumber - a.versionNumber);
    }
    return [
      {
        id: `${doc.id}-v1`,
        versionNumber: doc.versionNumber || 1,
        versionLabel: getVersionLabel(doc),
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        url: doc.url,
        uploadedAt: doc.uploadedAt,
        uploadedBy: doc.uploadedBy || 'Landscape Architect',
        changeNotes: doc.notes || 'Initial document upload',
      },
    ];
  };

  const handleOpenUploadVersion = (doc: ProjectDocument) => {
    const versions = getNormalizedVersions(doc);
    const maxNum = versions.reduce((m, v) => Math.max(m, v.versionNumber), doc.versionNumber || 1);
    const nextNum = maxNum + 1;
    setVersionTargetDoc(doc);
    setVersionSourceType(doc.type === 'link' ? 'link' : 'file');
    setVersionFile(null);
    setVersionPreviewUrl('');
    setVersionLinkUrl(doc.type === 'link' ? doc.url : '');
    setVersionLabelInput(`v${nextNum}.0`);
    setVersionNotesInput('');
    setVersionAuthorInput(project.step4Planning?.supervisorName || doc.uploadedBy || 'Landscape Architect');
    setVersionError(null);
  };

  const readFileAsDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        resolve(typeof e.target?.result === 'string' ? e.target.result : '');
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const handleVersionFilePicked = (file: File) => {
    setVersionFile(file);
    setVersionError(null);
    readFileAsDataUrl(file)
      .then(dataUrl => {
        if (dataUrl) setVersionPreviewUrl(dataUrl);
      })
      .catch(() => {
        setVersionPreviewUrl('');
      });
  };

  const handleSaveNewVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionTargetDoc) return;

    if (versionSourceType === 'file' && !versionFile) {
      setVersionError('Please select a file for this new version.');
      return;
    }
    if (versionSourceType === 'link' && !versionLinkUrl.trim()) {
      setVersionError('Please enter a resource URL for this new version.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const existingHistory = getNormalizedVersions(versionTargetDoc);
    const nextNum =
      existingHistory.reduce((m, v) => Math.max(m, v.versionNumber), versionTargetDoc.versionNumber || 1) + 1;
    const nextLabel = versionLabelInput.trim() || `v${nextNum}.0`;

    const fallbackUrl =
      versionTargetDoc.category === 'Contract'
        ? 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80'
        : versionTargetDoc.category === 'Permit'
        ? 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80'
        : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';

    const newUrl =
      versionSourceType === 'link'
        ? versionLinkUrl.trim()
        : versionPreviewUrl || fallbackUrl;
    const newFileName =
      versionSourceType === 'file' && versionFile ? versionFile.name : undefined;
    const newFileSize =
      versionSourceType === 'file' && versionFile
        ? formatFileSize(versionFile.size)
        : undefined;
    const newMimeType =
      versionSourceType === 'file' && versionFile
        ? versionFile.type || 'application/octet-stream'
        : undefined;
    const author = versionAuthorInput.trim() || 'Landscape Architect';

    const newVersionEntry: ProjectDocumentVersion = {
      id: `ver-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      versionNumber: nextNum,
      versionLabel: nextLabel,
      fileName: newFileName,
      fileSize: newFileSize,
      mimeType: newMimeType,
      url: newUrl,
      uploadedAt: today,
      uploadedBy: author,
      changeNotes: versionNotesInput.trim() || `Uploaded ${nextLabel} revision`,
    };

    const updatedHistory = [newVersionEntry, ...existingHistory];

    const updates: Partial<ProjectDocument> = {
      type: versionSourceType === 'link' ? 'link' : 'file',
      fileName: newFileName || versionTargetDoc.fileName,
      fileSize: newFileSize || versionTargetDoc.fileSize,
      mimeType: newMimeType || versionTargetDoc.mimeType,
      url: newUrl,
      uploadedAt: today,
      uploadedBy: author,
      versionNumber: nextNum,
      versionLabel: nextLabel,
      versionHistory: updatedHistory,
    };

    updateProjectDocument(project.id, versionTargetDoc.id, updates);

    if (previewDoc && previewDoc.id === versionTargetDoc.id) {
      setPreviewDoc({ ...previewDoc, ...updates });
    }

    showNotification(`Uploaded ${nextLabel} for "${versionTargetDoc.title}".`);
    setVersionTargetDoc(null);
  };

  const handleRestoreVersion = (doc: ProjectDocument, ver: ProjectDocumentVersion) => {
    const today = new Date().toISOString().split('T')[0];
    const existingHistory = getNormalizedVersions(doc);
    const nextNum =
      existingHistory.reduce((m, v) => Math.max(m, v.versionNumber), doc.versionNumber || 1) + 1;
    const nextLabel = `v${nextNum}.0`;

    const restoredEntry: ProjectDocumentVersion = {
      id: `ver-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      versionNumber: nextNum,
      versionLabel: nextLabel,
      fileName: ver.fileName,
      fileSize: ver.fileSize,
      mimeType: ver.mimeType,
      url: ver.url,
      uploadedAt: today,
      uploadedBy: project.step4Planning?.supervisorName || 'Landscape Architect',
      changeNotes: `Restored from ${ver.versionLabel} (${ver.uploadedAt})`,
    };

    const updates: Partial<ProjectDocument> = {
      fileName: ver.fileName,
      fileSize: ver.fileSize,
      mimeType: ver.mimeType,
      url: ver.url,
      uploadedAt: today,
      uploadedBy: restoredEntry.uploadedBy,
      versionNumber: nextNum,
      versionLabel: nextLabel,
      versionHistory: [restoredEntry, ...existingHistory],
    };

    updateProjectDocument(project.id, doc.id, updates);
    if (previewDoc && previewDoc.id === doc.id) {
      setPreviewDoc({ ...previewDoc, ...updates });
    }
    showNotification(`Restored ${ver.versionLabel} as ${nextLabel}.`);
  };

  // Helper for category icon and colors
  const getCategoryMeta = (category: ProjectDocument['category']) => {
    switch (category) {
      case 'Site Plan':
        return {
          icon: <Map className="w-3.5 h-3.5" />,
          colorClass: 'bg-blue-50 text-blue-700 border-blue-200',
          badgeClass: 'bg-blue-100 text-blue-800',
        };
      case 'Contract':
        return {
          icon: <ShieldCheck className="w-3.5 h-3.5" />,
          colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          badgeClass: 'bg-emerald-100 text-emerald-900 font-semibold',
        };
      case 'Permit':
        return {
          icon: <Stamp className="w-3.5 h-3.5" />,
          colorClass: 'bg-[#FCF3E1] text-[#6B4E1B] border-[#F3E5C8]',
          badgeClass: 'bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8] font-semibold',
        };
      case 'Site Photo':
        return {
          icon: <ImageIcon className="w-3.5 h-3.5" />,
          colorClass: 'bg-violet-50 text-violet-700 border-violet-200',
          badgeClass: 'bg-violet-100 text-violet-800',
        };
      case 'Soil/Water Report':
        return {
          icon: <Droplets className="w-3.5 h-3.5" />,
          colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
          badgeClass: 'bg-amber-100 text-amber-900',
        };
      case 'Irrigation Scheme':
        return {
          icon: <FileText className="w-3.5 h-3.5" />,
          colorClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
          badgeClass: 'bg-cyan-100 text-cyan-900',
        };
      case 'Invoice / Receipt':
        return {
          icon: <Receipt className="w-3.5 h-3.5" />,
          colorClass: 'bg-rose-50 text-rose-700 border-rose-200',
          badgeClass: 'bg-rose-100 text-rose-800',
        };
      case 'Uncategorized':
        return {
          icon: <Tag className="w-3.5 h-3.5" />,
          colorClass: 'bg-neutral-100 text-neutral-700 border-neutral-200',
          badgeClass: 'bg-neutral-200/90 text-neutral-800 font-semibold',
        };
      default:
        return {
          icon: <FileCheck className="w-3.5 h-3.5" />,
          colorClass: 'bg-neutral-50 text-neutral-700 border-neutral-200',
          badgeClass: 'bg-neutral-100 text-neutral-800',
        };
    }
  };

  // Format File Size
  const formatFileSize = (bytes?: number | string): string => {
    if (!bytes) return '1.2 MB';
    if (typeof bytes === 'string') return bytes;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Auto-detect category from file name or type
  const detectCategory = (filename: string, mime: string): ProjectDocument['category'] => {
    const lower = filename.toLowerCase();
    if (lower.includes('plan') || lower.includes('cad') || lower.includes('layout') || lower.includes('dwg') || lower.includes('dxf')) {
      return 'Site Plan';
    }
    if (lower.includes('contract') || lower.includes('agreement') || lower.includes('order') || lower.includes('scope')) {
      return 'Contract';
    }
    if (lower.includes('permit') || lower.includes('approval') || lower.includes('noc') || lower.includes('clearance') || lower.includes('license')) {
      return 'Permit';
    }
    if (mime.startsWith('image/') || lower.includes('photo') || lower.includes('pic') || lower.includes('site') || lower.includes('camera')) {
      return 'Site Photo';
    }
    if (lower.includes('soil') || lower.includes('water') || lower.includes('tds') || lower.includes('lab') || lower.includes('report')) {
      return 'Soil/Water Report';
    }
    if (lower.includes('irrigation') || lower.includes('sprinkler') || lower.includes('drip') || lower.includes('valve') || lower.includes('pipe')) {
      return 'Irrigation Scheme';
    }
    if (lower.includes('invoice') || lower.includes('bill') || lower.includes('receipt') || lower.includes('payment') || lower.includes('po')) {
      return 'Invoice / Receipt';
    }
    return 'Uncategorized';
  };

  // Multi-file Selection & Batch Processing initialization
  const handleFilesSelected = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    const newBatchItems: BatchFileItem[] = fileArray.map((file, idx) => {
      // Readable clean title
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      const detectedCat = presetUploadCategory || detectCategory(file.name, file.type || '');
      const uniqueId = `batch-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`;

      return {
        id: uniqueId,
        file,
        title: cleanName,
        category: detectedCat,
        fileSize: formatFileSize(file.size),
        mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'),
        previewUrl: '',
        tags: presetUploadCategory ? [presetUploadCategory] : ['Uncategorized'],
        notes: '',
        status: 'ready',
      };
    });

    // Asynchronously create Data URLs for ALL selected files (photos, PDF plans, contracts, etc.)
    fileArray.forEach((file) => {
      readFileAsDataUrl(file)
        .then(resultUrl => {
          if (resultUrl) {
            setBatchFiles(prev =>
              prev.map(item => (item.file === file ? { ...item, previewUrl: resultUrl } : item))
            );
          }
        })
        .catch(() => {
          // Ignore individual read error; will retry at upload time
        });
    });

    setBatchFiles(prev => [...prev, ...newBatchItems]);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  // Item updates in batch queue
  const updateBatchItem = (id: string, updates: Partial<BatchFileItem>) => {
    setBatchFiles(prev => prev.map(item => (item.id === id ? { ...item, ...updates } : item)));
  };

  const removeBatchItem = (id: string) => {
    setBatchFiles(prev => prev.filter(item => item.id !== id));
  };

  const addTagToBatchItem = (id: string, tag: string) => {
    const trimmed = tag.trim();
    if (!trimmed) return;
    setBatchFiles(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        if (item.tags.includes(trimmed)) return item;
        return { ...item, tags: [...item.tags, trimmed] };
      })
    );
    setNewTagInputPerItem(prev => ({ ...prev, [id]: '' }));
  };

  const removeTagFromBatchItem = (id: string, tagToRemove: string) => {
    setBatchFiles(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        return { ...item, tags: item.tags.filter(t => t !== tagToRemove) };
      })
    );
  };

  // Bulk Apply to All in Batch
  const handleApplyBulkCategory = () => {
    if (!bulkCategory) return;
    setBatchFiles(prev => prev.map(item => ({ ...item, category: bulkCategory })));
    showNotification(`Updated category to "${bulkCategory}" for all ${batchFiles.length} staged files.`);
    setBulkCategory('');
  };

  const handleApplyBulkTag = () => {
    const trimmed = bulkNewTag.trim();
    if (!trimmed) return;
    setBatchFiles(prev =>
      prev.map(item => ({
        ...item,
        tags: item.tags.includes(trimmed) ? item.tags : [...item.tags, trimmed],
      }))
    );
    showNotification(`Added tag "#${trimmed}" to all ${batchFiles.length} staged files.`);
    setBulkNewTag('');
  };

  // Reset form
  const resetForm = () => {
    setDocTitle('');
    setDocCategory('Site Plan');
    setPresetUploadCategory(null);
    setDocLinkUrl('');
    setDocNotes('');
    setBatchFiles([]);
    setIsBatchProcessing(false);
    setBatchProgress({ current: 0, total: 0 });
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (additionalFileInputRef.current) additionalFileInputRef.current.value = '';
    setShowAddModal(false);
  };

  // Process Batch Upload and Save All Files
  const handleBatchProcessUpload = async () => {
    if (batchFiles.length === 0) {
      showNotification('Please select at least one file to upload.');
      return;
    }

    setIsBatchProcessing(true);
    setBatchProgress({ current: 0, total: batchFiles.length });

    const today = new Date().toISOString().split('T')[0];
    const docsToAdd: Array<Omit<ProjectDocument, 'id' | 'uploadedAt'>> = [];

    for (let i = 0; i < batchFiles.length; i++) {
      const item = batchFiles[i];
      setBatchProgress({ current: i + 1, total: batchFiles.length });

      let fileUrl = item.previewUrl;
      if (!fileUrl) {
        try {
          fileUrl = await readFileAsDataUrl(item.file);
        } catch {
          fileUrl = '';
        }
      }

      if (!fileUrl) {
        fileUrl = item.file.type.startsWith('image/')
          ? 'https://images.unsplash.com/photo-1558904541-efa8c4a08931?auto=format&fit=crop&w=1200&q=80'
          : item.category === 'Contract'
          ? 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1200&q=80'
          : item.category === 'Permit'
          ? 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80'
          : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';
      }

      const effectiveTags = item.tags.length > 0 ? item.tags : ['Uncategorized'];
      const author = docUploadedBy.trim() || 'Landscape Architect';

      docsToAdd.push({
        title: item.title.trim() || item.file.name,
        category: item.category,
        type: 'file',
        fileName: item.file.name,
        fileSize: item.fileSize,
        mimeType: item.mimeType,
        url: fileUrl,
        uploadedBy: author,
        notes: item.notes.trim(),
        tags: effectiveTags,
        versionNumber: 1,
        versionLabel: 'v1.0',
        versionHistory: [
          {
            id: `ver-${Date.now()}-${i}`,
            versionNumber: 1,
            versionLabel: 'v1.0',
            fileName: item.file.name,
            fileSize: item.fileSize,
            mimeType: item.mimeType,
            url: fileUrl,
            uploadedAt: today,
            uploadedBy: author,
            changeNotes: item.notes.trim() || 'Initial document upload',
          },
        ],
      });

      await new Promise(r => setTimeout(r, 40));
    }

    addProjectDocuments(project.id, docsToAdd);

    showNotification(
      `Uploaded ${docsToAdd.length} file${docsToAdd.length === 1 ? '' : 's'} (v1.0) to Project Documents.`
    );
    resetForm();
  };

  // Save Link Type Document
  const handleSaveLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docLinkUrl.trim()) {
      showNotification('Please enter a valid document or cloud URL.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const author = docUploadedBy.trim() || 'Landscape Architect';
    const newDoc: Omit<ProjectDocument, 'id' | 'uploadedAt'> = {
      title: docTitle.trim() || 'Cloud Document Reference',
      category: docCategory,
      type: 'link',
      url: docLinkUrl.trim(),
      uploadedBy: author,
      notes: docNotes.trim(),
      tags: ['Uncategorized'],
      versionNumber: 1,
      versionLabel: 'v1.0',
      versionHistory: [
        {
          id: `ver-${Date.now()}`,
          versionNumber: 1,
          versionLabel: 'v1.0',
          url: docLinkUrl.trim(),
          uploadedAt: today,
          uploadedBy: author,
          changeNotes: docNotes.trim() || 'Initial cloud link attached',
        },
      ],
    };

    addProjectDocument(project.id, newDoc);
    showNotification(`"${newDoc.title}" (v1.0) attached to Project Documents.`);
    resetForm();
  };

  // Quick Add Sample
  const handleAddSample = (sample: typeof PRESET_SAMPLE_DOCS[0]) => {
    const today = new Date().toISOString().split('T')[0];
    addProjectDocument(project.id, {
      ...sample,
      versionNumber: sample.versionNumber || 1,
      versionLabel: sample.versionLabel || 'v1.0',
      versionHistory: [
        {
          id: `ver-${Date.now()}`,
          versionNumber: sample.versionNumber || 1,
          versionLabel: sample.versionLabel || 'v1.0',
          fileName: sample.fileName,
          fileSize: sample.fileSize,
          mimeType: sample.mimeType,
          url: sample.url,
          uploadedAt: today,
          uploadedBy: sample.uploadedBy,
          changeNotes: sample.notes || 'Sample document added',
        },
      ],
    });
    showNotification(`Sample "${sample.title}" attached.`);
  };

  // Copy Link to clipboard
  const handleCopyLink = (doc: ProjectDocument) => {
    navigator.clipboard.writeText(doc.url);
    setCopiedDocId(doc.id);
    showNotification(`Link copied to clipboard!`);
    setTimeout(() => setCopiedDocId(null), 2000);
  };

  // Tag Management in Preview Lightbox
  const handleAddTagToPreviewDoc = () => {
    if (!previewDoc || !previewNewTagInput.trim()) return;
    const trimmed = previewNewTagInput.trim();
    const currentTags = previewDoc.tags || ['Uncategorized'];
    if (currentTags.includes(trimmed)) return;
    const updatedTags = [...currentTags, trimmed];
    updateProjectDocument(project.id, previewDoc.id, { tags: updatedTags });
    setPreviewDoc(prev => (prev ? { ...prev, tags: updatedTags } : null));
    setPreviewNewTagInput('');
    showNotification(`Added tag "#${trimmed}".`);
  };

  const handleRemoveTagFromPreviewDoc = (tagToRemove: string) => {
    if (!previewDoc) return;
    const currentTags = previewDoc.tags || ['Uncategorized'];
    const updatedTags = currentTags.filter(t => t !== tagToRemove);
    updateProjectDocument(project.id, previewDoc.id, { tags: updatedTags });
    setPreviewDoc(prev => (prev ? { ...prev, tags: updatedTags } : null));
    showNotification(`Removed tag "#${tagToRemove}".`);
  };

  // Extract all unique tags present across documents for filtering
  const allUniqueTags = Array.from(
    new Set(
      documents.flatMap(doc => (doc.tags && doc.tags.length > 0 ? doc.tags : ['Uncategorized']))
    )
  );

  // Filtered Documents
  const filteredDocs = documents.filter(doc => {
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    const docTags = doc.tags || ['Uncategorized'];
    const matchesTag = !selectedTag || docTags.includes(selectedTag);
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.fileName && doc.fileName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (doc.notes && doc.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (doc.uploadedBy && doc.uploadedBy.toLowerCase().includes(searchTerm.toLowerCase())) ||
      docTags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesTag && matchesSearch;
  });

  // Category counts
  const categoryCounts = documents.reduce((acc, doc) => {
    acc[doc.category] = (acc[doc.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Total batch size
  const totalBatchBytes = batchFiles.reduce((acc, item) => acc + item.file.size, 0);

  return (
    <div className={`space-y-5 ${isModalView ? '' : 'bg-white border border-neutral-200 rounded-xl p-5 shadow-xs'}`}>
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-fade-in border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-[#A7E3BF] shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-100">
              <Paperclip className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522] flex items-center gap-2 flex-wrap">
                <span>Project Documents Vault</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#E2F2E8] text-[#143D2B] font-bold tabular-nums">
                  {documents.length} {documents.length === 1 ? 'file' : 'files'}
                </span>
              </h3>
            </div>
          </div>
          <p className="text-xs text-[#6B726E] mt-1">
            Upload and categorize site plans, contracts, municipal permits & field reports with revision version tracking.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick Attach Type Presets: Site Photo, PDF Plan, Contract */}
          <button
            type="button"
            onClick={() => {
              setPresetUploadCategory('Site Photo');
              setAttachType('upload');
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 text-xs font-semibold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F1EDE5] border border-[#EAE5DC] rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-violet-700" />
            <span>+ Site Photo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPresetUploadCategory('Site Plan');
              setAttachType('upload');
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 text-xs font-semibold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F1EDE5] border border-[#EAE5DC] rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Map className="w-3.5 h-3.5 text-blue-700" />
            <span>+ PDF Plan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPresetUploadCategory('Contract');
              setAttachType('upload');
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 text-xs font-semibold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F1EDE5] border border-[#EAE5DC] rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>+ Contract</span>
          </button>

          {/* Quick Preset Dropdown */}
          <div className="relative group">
            <button
              type="button"
              className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Sample Docs</span>
            </button>
            <div className="absolute right-0 top-full mt-1 w-64 bg-white border border-neutral-200 rounded-xl shadow-lg p-2 z-30 hidden group-hover:block text-xs space-y-1">
              <div className="font-semibold text-neutral-700 px-2 py-1 text-[11px] uppercase tracking-wider">
                Instant Landscape Samples:
              </div>
              {PRESET_SAMPLE_DOCS.map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAddSample(sample)}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-neutral-100 flex items-center justify-between gap-2 text-neutral-800 text-[11px] cursor-pointer"
                >
                  <span className="truncate">{sample.title}</span>
                  <span className="text-[10px] bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-500 shrink-0">
                    {sample.category}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Add Link CTA */}
          <button
            onClick={() => {
              setPresetUploadCategory(null);
              setAttachType('link');
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-neutral-600" />
            <span>Add Link</span>
          </button>

          {/* Batch Upload Multi-Files CTA */}
          <button
            onClick={() => {
              setPresetUploadCategory(null);
              setAttachType('upload');
              setShowAddModal(true);
            }}
            className="px-4 py-1.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Attach Files</span>
          </button>

          {isModalView && onCloseModal && (
            <button
              onClick={onCloseModal}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 ml-1 cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search, Category Filters, and Tag Chips Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-black text-white font-semibold'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              All Files ({documents.length})
            </button>
            {CATEGORIES.map(cat => {
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-black text-white font-semibold'
                      : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }`}
                >
                  <span>{cat}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        selectedCategory === cat ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search input & View mode */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search plans, tags, contracts..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs border border-neutral-300 rounded-lg w-48 sm:w-56 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-neutral-50/50"
              />
            </div>

            <div className="flex items-center bg-neutral-100 rounded-lg p-0.5 border border-neutral-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded cursor-pointer ${viewMode === 'grid' ? 'bg-white shadow-xs text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Grid View"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1 rounded cursor-pointer ${viewMode === 'table' ? 'bg-white shadow-xs text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Table View"
              >
                <ListIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Tag Filters Row (Highlighting #Uncategorized and other tags) */}
        {allUniqueTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px] border-t border-neutral-100">
            <span className="text-neutral-400 font-semibold flex items-center gap-1 text-[10px] uppercase tracking-wider mr-1">
              <Tags className="w-3 h-3 text-neutral-400" />
              Filter by Tag:
            </span>
            {selectedTag && (
              <button
                onClick={() => setSelectedTag(null)}
                className="px-2 py-0.5 rounded-full bg-neutral-900 text-white font-semibold flex items-center gap-1 cursor-pointer transition-colors text-[10px]"
              >
                <span>Clear Tag</span>
                <X className="w-2.5 h-2.5" />
              </button>
            )}
            {allUniqueTags.map(tag => {
              const isSelected = selectedTag === tag;
              const isUncategorized = tag.toLowerCase() === 'uncategorized';
              const count = documents.filter(d => (d.tags || ['Uncategorized']).includes(tag)).length;

              return (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(isSelected ? null : tag)}
                  className={`px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer flex items-center gap-1 border ${
                    isSelected
                      ? 'bg-black text-white border-black shadow-2xs font-bold'
                      : isUncategorized
                      ? 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100 font-semibold'
                      : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  <Tag className="w-2.5 h-2.5 opacity-60" />
                  <span>#{tag}</span>
                  <span className={`text-[9px] px-1 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-neutral-200/80 text-neutral-700'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {filteredDocs.length === 0 ? (
        <div className="bg-neutral-50/80 border-2 border-dashed border-neutral-200 rounded-xl p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <FolderOpen className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-neutral-900">
              {searchTerm || selectedCategory !== 'all' || selectedTag
                ? 'No matching documents found'
                : 'No documents attached yet'}
            </h4>
            <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
              Attach site photos, PDF landscape plans, signed client contracts, or municipal permits into the project vault.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
            <button
              onClick={() => {
                setPresetUploadCategory(null);
                setAttachType('upload');
                setShowAddModal(true);
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Attach Photos, PDFs &amp; Contracts</span>
            </button>
            <button
              onClick={() => handleAddSample(PRESET_SAMPLE_DOCS[0])}
              className="px-3.5 py-2 text-xs font-semibold text-neutral-700 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-full flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Load Sample Site Plan</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map(doc => {
            const meta = getCategoryMeta(doc.category);
            const isImage = doc.mimeType?.startsWith('image/') || doc.fileName?.match(/\.(jpg|jpeg|png|webp|svg)$/i);
            const docTags = doc.tags && doc.tags.length > 0 ? doc.tags : ['Uncategorized'];

            return (
              <div
                key={doc.id}
                className="bg-white border border-neutral-200 hover:border-neutral-300 rounded-xl overflow-hidden transition-all duration-150 flex flex-col group shadow-xs"
              >
                {/* Visual Thumbnail or Icon Header */}
                <div
                  onClick={() => setPreviewDoc(doc)}
                  className="h-32 bg-neutral-100 relative cursor-pointer overflow-hidden border-b border-neutral-100 flex items-center justify-center group-hover:opacity-95"
                >
                  {isImage && doc.url ? (
                    <img
                      src={doc.url}
                      alt={doc.title}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-neutral-50 to-neutral-100">
                      <div className="w-12 h-12 rounded-xl bg-white shadow-xs border border-neutral-200 flex items-center justify-center text-neutral-700 mb-2">
                        {meta.icon}
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-neutral-500 uppercase tracking-wider">
                        {doc.fileName ? doc.fileName.split('.').pop() || 'DOC' : 'LINK'}
                      </span>
                    </div>
                  )}

                  {/* Category Badge overlay */}
                  <div className="absolute top-2 left-2 flex items-center gap-1 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-xs ${meta.badgeClass}`}
                    >
                      {meta.icon}
                      <span>{doc.category}</span>
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-black text-white shadow-xs flex items-center gap-1">
                      <GitBranch className="w-2.5 h-2.5 text-[#A7E3BF]" />
                      <span>{getVersionLabel(doc)}</span>
                    </span>
                  </div>

                  {/* Type Badge (File / Link) */}
                  <div className="absolute top-2 right-2">
                    <span className="text-[10px] font-semibold bg-neutral-900/75 text-white backdrop-blur-xs px-2 py-0.5 rounded-md flex items-center gap-1">
                      {doc.type === 'link' ? <Link2 className="w-3 h-3" /> : <Paperclip className="w-3 h-3" />}
                      <span>{doc.type === 'link' ? 'Cloud Link' : doc.fileSize || 'File'}</span>
                    </span>
                  </div>

                  {/* Hover Quick Action */}
                  <div className="absolute inset-0 bg-neutral-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <span className="px-3 py-1.5 rounded-lg bg-white/95 text-neutral-900 text-xs font-bold flex items-center gap-1 shadow-md">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </span>
                  </div>
                </div>

                {/* Card Details Body */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h4
                      onClick={() => setPreviewDoc(doc)}
                      className="text-xs font-bold text-neutral-900 line-clamp-1 hover:text-emerald-800 cursor-pointer"
                      title={doc.title}
                    >
                      {doc.title}
                    </h4>

                    {doc.fileName && (
                      <p className="text-[11px] font-mono text-neutral-500 truncate mt-0.5" title={doc.fileName}>
                        {doc.fileName}
                      </p>
                    )}

                    {/* Automatic Tags Badges */}
                    <div className="flex items-center gap-1 flex-wrap mt-1.5">
                      {docTags.map(tag => (
                        <span
                          key={tag}
                          onClick={e => {
                            e.stopPropagation();
                            setSelectedTag(tag);
                          }}
                          className={`inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.2 rounded border transition-colors cursor-pointer ${
                            tag.toLowerCase() === 'uncategorized'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          <Tag className="w-2.5 h-2.5 opacity-60" />
                          <span>#{tag}</span>
                        </span>
                      ))}
                    </div>

                    {doc.notes && (
                      <p className="text-[11px] text-neutral-600 line-clamp-2 mt-2 leading-relaxed bg-neutral-50 p-1.5 rounded border border-neutral-100">
                        {doc.notes}
                      </p>
                    )}
                  </div>

                  {/* Metadata and Actions footer */}
                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <Calendar className="w-3 h-3 text-neutral-400 shrink-0" />
                      <span>{doc.uploadedAt}</span>
                      {doc.uploadedBy && (
                        <>
                          <span>·</span>
                          <span className="truncate max-w-[90px]">{doc.uploadedBy}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenUploadVersion(doc)}
                        className="px-2 py-1 text-[10px] font-bold text-[#143D2B] bg-[#E2F2E8] hover:bg-[#CBE4D4] rounded-md cursor-pointer flex items-center gap-1 transition-colors"
                        title="Upload new version"
                      >
                        <History className="w-3 h-3" />
                        <span>New Ver</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyLink(doc)}
                        className="p-1 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded cursor-pointer"
                        title={copiedDocId === doc.id ? 'Copied!' : 'Copy link'}
                      >
                        {copiedDocId === doc.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <a
                        href={doc.url}
                        download={doc.type === 'file' ? (doc.fileName || doc.title) : undefined}
                        target={doc.type === 'link' ? '_blank' : undefined}
                        rel="noreferrer"
                        className="p-1 text-neutral-400 hover:text-black hover:bg-neutral-100 rounded cursor-pointer"
                        title={doc.type === 'file' ? 'Download file' : 'Open link'}
                      >
                        {doc.type === 'file' ? <Download className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
                      </a>

                      <EditActionButton
                        size="sm"
                        onClick={() => handleOpenEditDoc(doc)}
                        title="Edit document details"
                      />

                      <DeleteActionButton
                        size="sm"
                        onClick={() => setDeleteConfirmDoc(doc)}
                        title="Delete document"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="border border-neutral-200 rounded-xl overflow-x-auto no-scrollbar bg-white">
          <table className="w-full min-w-[800px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50/80 border-b border-neutral-200 text-neutral-500 font-semibold">
                <th className="py-2.5 px-4">Document / File</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Version</th>
                <th className="py-2.5 px-3">Tags</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Type / Size</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Author</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredDocs.map(doc => {
                const meta = getCategoryMeta(doc.category);
                const docTags = doc.tags && doc.tags.length > 0 ? doc.tags : ['Uncategorized'];
                const versionsCount = getNormalizedVersions(doc).length;

                return (
                  <tr key={doc.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
                          {meta.icon}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="font-bold text-neutral-900 hover:text-emerald-800 text-left truncate block max-w-xs cursor-pointer"
                          >
                            {doc.title}
                          </button>
                          {doc.fileName && (
                            <div className="text-[11px] font-mono text-neutral-400 truncate">{doc.fileName}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${meta.badgeClass}`}>
                        {doc.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#E2F2E8] text-[#143D2B] inline-flex items-center gap-1">
                        <GitBranch className="w-2.5 h-2.5" />
                        <span>{getVersionLabel(doc)}</span>
                      </span>
                      {versionsCount > 1 && (
                        <span className="text-[10px] text-[#6B726E] ml-1.5">
                          ({versionsCount} rev)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1 flex-wrap max-w-xs">
                        {docTags.map(tag => (
                          <span
                            key={tag}
                            onClick={() => setSelectedTag(tag)}
                            className={`text-[9px] font-medium px-1.5 py-0.2 rounded border cursor-pointer ${
                              tag.toLowerCase() === 'uncategorized'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-neutral-50 text-neutral-600 border-neutral-200'
                            }`}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-neutral-600 font-mono text-[11px]">
                      {doc.type === 'link' ? 'Cloud Link' : doc.fileSize || 'File'}
                    </td>
                    <td className="py-2.5 px-3 text-neutral-600 truncate max-w-[120px]">
                      {doc.uploadedBy || 'Landscape Architect'}
                    </td>
                    <td className="py-2.5 px-3 text-neutral-500 tabular-nums">{doc.uploadedAt}</td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenUploadVersion(doc)}
                          className="px-2 py-1 text-[10px] font-bold text-[#143D2B] bg-[#E2F2E8] hover:bg-[#CBE4D4] rounded cursor-pointer"
                          title="Upload New Version"
                        >
                          + Ver
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1 text-neutral-500 hover:text-emerald-800 hover:bg-neutral-100 rounded cursor-pointer"
                          title="Preview & Version History"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded cursor-pointer"
                          title="Open Link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <EditActionButton
                          size="sm"
                          onClick={() => handleOpenEditDoc(doc)}
                          title="Edit Metadata"
                        />
                        <DeleteActionButton
                          size="sm"
                          onClick={() => setDeleteConfirmDoc(doc)}
                          title="Delete"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Upload File (Multi-file & Batch) / Add Link Modal */}
      {showAddModal && (
        <AdaptiveModalShell
          isOpen={showAddModal}
          onClose={resetForm}
          title={attachType === 'upload' ? 'Batch Upload Documents' : 'Add Cloud Link'}
          subtitle={`Multi-file batch processing with default #Uncategorized tags for ${project.code}`}
          icon={<Paperclip className="w-5 h-5 text-[#0d4777]" />}
          defaultMode="popup"
          popupWidth={batchFiles.length > 0 ? 'max-w-4xl' : 'max-w-2xl'}
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={resetForm}
                disabled={isBatchProcessing}
                className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              {attachType === 'upload' ? (
                <div className="flex items-center gap-2">
                  {batchFiles.length > 0 && (
                    <button
                      type="button"
                      disabled={isBatchProcessing}
                      onClick={() => additionalFileInputRef.current?.click()}
                      className="px-3.5 py-2.5 rounded-full font-semibold text-xs text-[#1E2522] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#EAE5DC] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add More Files</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBatchProcessing || batchFiles.length === 0}
                    onClick={handleBatchProcessUpload}
                    className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isBatchProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>
                          Processing {batchProgress.current} of {batchProgress.total}...
                        </span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>
                          Upload All ({batchFiles.length} {batchFiles.length === 1 ? 'File' : 'Files'})
                        </span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  form="add-link-form"
                  className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Attach Link</span>
                </button>
              )}
            </div>
          }
        >
          <div className="space-y-4">
            {/* Attach Type Switcher Tabs */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAttachType('upload')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  attachType === 'upload'
                    ? 'bg-black text-white shadow-xs'
                    : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>Batch File Upload</span>
              </button>
              <button
                type="button"
                onClick={() => setAttachType('link')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  attachType === 'link'
                    ? 'bg-black text-white shadow-xs'
                    : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>Cloud Link</span>
              </button>
            </div>

            {attachType === 'upload' ? (
              <div className="space-y-4">
                {/* Hidden file inputs for multi-selection */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={e => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFilesSelected(e.target.files);
                    }
                  }}
                  accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.xlsx,.csv,.txt"
                />
                <input
                  ref={additionalFileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={e => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFilesSelected(e.target.files);
                    }
                  }}
                  accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.xlsx,.csv,.txt"
                />

                {/* Initial Dropzone when no files are staged */}
                {batchFiles.length === 0 ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                      isDragging
                        ? 'border-emerald-600 bg-emerald-50/50 scale-[0.99]'
                        : 'border-neutral-300 hover:border-emerald-600 bg-neutral-50/70 hover:bg-emerald-50/20'
                    }`}
                  >
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100/70 text-emerald-800 flex items-center justify-center mb-3">
                      <FolderPlus className="w-7 h-7" />
                    </div>
                    <div className="text-sm font-bold text-neutral-900">
                      Select multiple files or drag & drop them here
                    </div>
                    <p className="text-xs text-neutral-500 mt-1.5 max-w-md mx-auto">
                      Choose multiple Site Plans, Contracts, CAD files, or Site Photos at once. Each file will be automatically assigned default{' '}
                      <span className="font-semibold text-amber-800 bg-amber-50 px-1 rounded border border-amber-200">#Uncategorized</span> tags.
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-black text-white text-xs font-bold rounded-full shadow-xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Browse Files (Select Multiple)</span>
                    </div>
                    <div className="mt-3 text-[11px] text-neutral-400 font-mono">
                      Supports PDF, DWG, DXF, PNG, JPG, DOCX, XLSX (up to 30 MB each)
                    </div>
                  </div>
                ) : (
                  /* Staged Batch Queue View */
                  <div className="space-y-4">
                    {/* Batch Summary & Bulk Toolbar */}
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {batchFiles.length}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                              <span>Batch Queue Staged</span>
                              <span className="text-[11px] font-normal text-emerald-800">
                                ({formatFileSize(totalBatchBytes)} total)
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-800 flex items-center gap-1">
                              <Tag className="w-3 h-3 text-amber-700" />
                              <span>Default tag applied: </span>
                              <span className="font-bold text-amber-900 bg-amber-100 px-1 py-0.2 rounded text-[10px]">
                                #Uncategorized
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Bulk Controls */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Bulk Category Selector */}
                          <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-xl border border-emerald-200 text-xs">
                            <SlidersHorizontal className="w-3 h-3 text-neutral-500" />
                            <select
                              value={bulkCategory}
                              onChange={e => setBulkCategory(e.target.value as ProjectDocument['category'])}
                              className="text-xs bg-transparent focus:outline-none font-medium text-neutral-800"
                            >
                              <option value="">Bulk Category...</option>
                              {CATEGORIES.map(c => (
                                <option key={c} value={c}>
                                  Set all to {c}
                                </option>
                              ))}
                            </select>
                            {bulkCategory && (
                              <button
                                type="button"
                                onClick={handleApplyBulkCategory}
                                className="px-2 py-0.5 bg-emerald-800 text-white font-bold text-[10px] rounded-lg cursor-pointer"
                              >
                                Apply
                              </button>
                            )}
                          </div>

                          {/* Bulk Tag Input */}
                          <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-xl border border-emerald-200 text-xs">
                            <Tag className="w-3 h-3 text-neutral-500" />
                            <input
                              type="text"
                              placeholder="Add tag to all..."
                              value={bulkNewTag}
                              onChange={e => setBulkNewTag(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleApplyBulkTag();
                                }
                              }}
                              className="text-xs bg-transparent focus:outline-none w-24 text-neutral-800"
                            />
                            {bulkNewTag && (
                              <button
                                type="button"
                                onClick={handleApplyBulkTag}
                                className="px-2 py-0.5 bg-emerald-800 text-white font-bold text-[10px] rounded-lg cursor-pointer"
                              >
                                Add
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setBatchFiles([])}
                            className="text-[11px] text-rose-700 hover:text-rose-900 font-semibold px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            Clear All
                          </button>
                        </div>
                      </div>

                      {/* Processing Progress Bar */}
                      {isBatchProcessing && (
                        <div className="mt-3 pt-3 border-t border-emerald-200/60">
                          <div className="flex items-center justify-between text-xs text-emerald-950 font-bold mb-1">
                            <span className="flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-800" />
                              <span>Processing batch queue...</span>
                            </span>
                            <span>
                              {Math.round((batchProgress.current / batchProgress.total) * 100)}% ({batchProgress.current}/{batchProgress.total})
                            </span>
                          </div>
                          <div className="w-full bg-emerald-200/60 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-emerald-700 h-full transition-all duration-200"
                              style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Staged File Cards List */}
                    <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
                      {batchFiles.map((item, index) => {
                        const isImage = item.file.type.startsWith('image/');
                        const catMeta = getCategoryMeta(item.category);

                        return (
                          <div
                            key={item.id}
                            className="bg-white border border-neutral-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs hover:border-neutral-300 transition-colors"
                          >
                            {/* File Preview & Details */}
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* Preview Thumbnail */}
                              <div className="w-12 h-12 rounded-xl bg-neutral-100 border border-neutral-200 overflow-hidden flex items-center justify-center shrink-0">
                                {isImage && item.previewUrl ? (
                                  <img src={item.previewUrl} alt={item.title} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="text-neutral-500 flex flex-col items-center">
                                    {catMeta.icon}
                                    <span className="text-[9px] font-mono mt-0.5 uppercase">
                                      {item.file.name.split('.').pop()}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Title & Metadata inputs */}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={item.title}
                                    onChange={e => updateBatchItem(item.id, { title: e.target.value })}
                                    className="font-bold text-xs text-neutral-900 bg-transparent border-b border-transparent hover:border-neutral-300 focus:border-emerald-600 focus:outline-none truncate w-full"
                                    placeholder="Document Title"
                                  />
                                </div>

                                <div className="text-[11px] text-neutral-400 font-mono flex items-center gap-2">
                                  <span className="truncate max-w-[150px]">{item.file.name}</span>
                                  <span>·</span>
                                  <span>{item.fileSize}</span>
                                </div>

                                {/* Tags Pill Row for this Item */}
                                <div className="flex items-center gap-1 flex-wrap pt-0.5">
                                  {item.tags.map(tag => (
                                    <span
                                      key={tag}
                                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                        tag.toLowerCase() === 'uncategorized'
                                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                                          : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                                      }`}
                                    >
                                      <span>#{tag}</span>
                                      <button
                                        type="button"
                                        onClick={() => removeTagFromBatchItem(item.id, tag)}
                                        className="hover:text-rose-600 rounded-full cursor-pointer"
                                        title={`Remove tag ${tag}`}
                                      >
                                        <X className="w-2.5 h-2.5" />
                                      </button>
                                    </span>
                                  ))}

                                  {/* Inline Quick Add Tag */}
                                  <div className="inline-flex items-center gap-1">
                                    <input
                                      type="text"
                                      placeholder="+ Tag"
                                      value={newTagInputPerItem[item.id] || ''}
                                      onChange={e =>
                                        setNewTagInputPerItem(prev => ({ ...prev, [item.id]: e.target.value }))
                                      }
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          addTagToBatchItem(item.id, newTagInputPerItem[item.id] || '');
                                        }
                                      }}
                                      className="text-[10px] px-1.5 py-0.5 border border-dashed border-neutral-300 rounded focus:outline-none focus:border-emerald-600 w-16"
                                    />
                                    {(newTagInputPerItem[item.id] || '').trim() && (
                                      <button
                                        type="button"
                                        onClick={() => addTagToBatchItem(item.id, newTagInputPerItem[item.id] || '')}
                                        className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1 py-0.5 rounded cursor-pointer"
                                      >
                                        +
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Category Selector & Remove */}
                            <div className="flex items-center gap-2 shrink-0 justify-between md:justify-end border-t md:border-t-0 pt-2 md:pt-0">
                              <select
                                value={item.category}
                                onChange={e =>
                                  updateBatchItem(item.id, {
                                    category: e.target.value as ProjectDocument['category'],
                                  })
                                }
                                className="px-2 py-1 text-xs border border-neutral-200 rounded-lg bg-neutral-50 font-semibold text-neutral-800 cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-600"
                              >
                                {CATEGORIES.map(c => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>

                              <DeleteActionButton
                                size="sm"
                                onClick={() => removeBatchItem(item.id)}
                                title="Remove file from queue"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Common Author / Uploader field */}
                <div className="pt-2 border-t border-neutral-100">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700 block">Uploaded By / Author</label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="e.g. Karthik Raja (Senior Architect)"
                        value={docUploadedBy}
                        onChange={e => setDocUploadedBy(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Cloud Link Form */
              <form id="add-link-form" onSubmit={handleSaveLink} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 block">
                    Document or Cloud URL <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Link2 className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                    <input
                      type="url"
                      required
                      placeholder="https://drive.google.com/... or https://onedrive.live.com/..."
                      value={docLinkUrl}
                      onChange={e => setDocLinkUrl(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-500">
                    Paste Google Drive, Dropbox, BIM 360, or Figma shared link
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700 block">
                      Document Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 3D Architectural Model"
                      value={docTitle}
                      onChange={e => setDocTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700 block">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={docCategory}
                      onChange={e => setDocCategory(e.target.value as ProjectDocument['category'])}
                      className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                    >
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 block">Uploaded By</label>
                  <input
                    type="text"
                    value={docUploadedBy}
                    onChange={e => setDocUploadedBy(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 block">Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={docNotes}
                    onChange={e => setDocNotes(e.target.value)}
                    placeholder="Brief description or access permissions..."
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </form>
            )}
          </div>
        </AdaptiveModalShell>
      )}

      {/* Preview & Details Lightbox Popup Modal with Live Tag Management */}
      {previewDoc && (
        <AdaptiveModalShell
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          title={`${previewDoc.title} (${getVersionLabel(previewDoc)})`}
          subtitle={`${previewDoc.category} · ${previewDoc.type === 'link' ? 'External Link' : previewDoc.fileSize || 'File'} · Updated ${previewDoc.uploadedAt}`}
          icon={<FileText className="w-5 h-5 text-[#713f12]" />}
          defaultMode="popup"
          defaultSize="extend"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => setDeleteConfirmDoc(previewDoc)}
                className={`px-3.5 py-2 text-xs ${DELETE_PILL_BUTTON_BASE}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Document</span>
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenUploadVersion(previewDoc)}
                  className="px-4 py-2.5 rounded-full font-bold text-xs text-[#143D2B] bg-[#E2F2E8] hover:bg-[#CBE4D4] border border-[#CBE4D4] transition-all text-center cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Upload New Version</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
                >
                  Close
                </button>
                <a
                  href={previewDoc.url}
                  download={previewDoc.type === 'file' ? (previewDoc.fileName || previewDoc.title) : undefined}
                  target={previewDoc.type === 'link' ? '_blank' : undefined}
                  rel="noreferrer"
                  className="px-5 py-2.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  {previewDoc.type === 'file' ? (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Download File</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Full Resource</span>
                    </>
                  )}
                </a>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Image Viewer OR Embedded PDF Plan / Contract Viewer OR Document Summary */}
            {previewDoc.mimeType?.startsWith('image/') ||
            previewDoc.url?.startsWith('data:image/') ||
            previewDoc.fileName?.match(/\.(jpg|jpeg|png|webp|svg)$/i) ? (
              <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-950 flex items-center justify-center max-h-96">
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="max-h-96 max-w-full object-contain mx-auto"
                />
              </div>
            ) : previewDoc.mimeType === 'application/pdf' ||
              previewDoc.url?.startsWith('data:application/pdf') ||
              previewDoc.fileName?.toLowerCase().endsWith('.pdf') ? (
              <div className="rounded-xl overflow-hidden border border-[#EAE5DC] bg-[#FAF8F4]">
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.title}
                  className="w-full h-[420px] bg-white"
                />
              </div>
            ) : (
              /* Non-image / Non-PDF Document Display Box */
              <div className="p-6 bg-neutral-50 border border-neutral-200 rounded-xl flex flex-col items-center justify-center text-center space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-white shadow-xs border border-neutral-200 flex items-center justify-center text-emerald-800">
                  {getCategoryMeta(previewDoc.category).icon}
                </div>
                <h4 className="text-sm font-bold text-neutral-900">{previewDoc.title}</h4>
                {previewDoc.fileName && (
                  <div className="text-xs font-mono text-neutral-500 bg-white px-2.5 py-1 rounded border border-neutral-200">
                    {previewDoc.fileName} ({previewDoc.fileSize || 'Standard'})
                  </div>
                )}
                <p className="text-xs text-neutral-500 max-w-md">
                  This file is stored in the project document vault. Click Download File below to save or open it locally.
                </p>
              </div>
            )}

            {/* Tags Management Box */}
            <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-neutral-700 flex items-center gap-1">
                  <Tags className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Document Tags:</span>
                </span>
                <span className="text-[10px] text-neutral-400">Click &apos;x&apos; to remove, or type to add new tag</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(previewDoc.tags || ['Uncategorized']).map(t => (
                  <span
                    key={t}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                      t.toLowerCase() === 'uncategorized'
                        ? 'bg-amber-100/80 text-amber-900 border-amber-300'
                        : 'bg-white text-neutral-800 border-neutral-200 shadow-2xs'
                    }`}
                  >
                    <span>#{t}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTagFromPreviewDoc(t)}
                      className="hover:text-rose-600 rounded-full cursor-pointer ml-0.5"
                      title={`Remove tag ${t}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="+ New Tag"
                    value={previewNewTagInput}
                    onChange={e => setPreviewNewTagInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTagToPreviewDoc();
                      }
                    }}
                    className="px-2 py-0.5 text-xs bg-white border border-neutral-300 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-600 w-24"
                  />
                  {previewNewTagInput.trim() && (
                    <button
                      type="button"
                      onClick={handleAddTagToPreviewDoc}
                      className="px-2 py-0.5 text-xs font-bold text-white bg-emerald-800 rounded-full cursor-pointer"
                    >
                      Add
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Metadata Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-neutral-50/70 p-3.5 rounded-xl border border-neutral-100">
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Category</span>
                <span className="font-bold text-neutral-900">{previewDoc.category}</span>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Type</span>
                <span className="font-bold text-neutral-900">
                  {previewDoc.type === 'link' ? 'Cloud Link' : 'Stored File'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Uploaded By</span>
                <span className="font-medium text-neutral-900">{previewDoc.uploadedBy || 'Operations Team'}</span>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Upload Date</span>
                <span className="font-medium text-neutral-900">{previewDoc.uploadedAt}</span>
              </div>
            </div>

            {previewDoc.notes && (
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-neutral-700 block">Notes & Scope Context:</span>
                <p className="text-xs text-neutral-700 bg-neutral-50 p-3 rounded-lg border border-neutral-200 leading-relaxed">
                  {previewDoc.notes}
                </p>
              </div>
            )}

            {/* Version History Timeline */}
            <div className="p-4 bg-[#FAF8F4] rounded-2xl border border-[#EAE5DC] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#143D2B]" />
                  <span className="text-xs font-extrabold text-[#1E2522]">
                    Version History ({getNormalizedVersions(previewDoc).length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenUploadVersion(previewDoc)}
                  className="px-3 py-1 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Upload Revision</span>
                </button>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {getNormalizedVersions(previewDoc).map((ver, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <div
                      key={ver.id}
                      className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                        isLatest
                          ? 'bg-[#E2F2E8]/60 border-[#CBE4D4]'
                          : 'bg-white border-[#EAE5DC]'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-black text-white">
                            {ver.versionLabel}
                          </span>
                          {isLatest && (
                            <span className="text-[10px] font-bold text-[#165738] bg-white px-2 py-0.5 rounded-full border border-[#CBE4D4]">
                              Current Version
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-[#6B726E] truncate max-w-[200px]">
                            {ver.fileName || 'Cloud Resource'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#4B524E]">
                          {ver.changeNotes || 'Revision logged'} · Uploaded {ver.uploadedAt} by{' '}
                          <strong>{ver.uploadedBy}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={ver.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-full bg-white hover:bg-[#F7F3EC] border border-[#EAE5DC] text-[11px] font-bold text-[#1E2522] inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open</span>
                        </a>
                        {!isLatest && (
                          <button
                            type="button"
                            onClick={() => handleRestoreVersion(previewDoc, ver)}
                            className="px-2.5 py-1 rounded-full bg-[#E9F2FC] hover:bg-[#D6E6F9] border border-[#D6E6F9] text-[11px] font-bold text-[#184B8C] inline-flex items-center gap-1 cursor-pointer"
                            title="Restore this version as the latest revision"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* URL Reference Bar */}
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-neutral-700 block">Resource URL:</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={previewDoc.url}
                  className="flex-1 px-3 py-1.5 text-xs font-mono bg-neutral-100 border border-neutral-200 rounded-lg text-neutral-600 truncate"
                />
                <button
                  type="button"
                  onClick={() => handleCopyLink(previewDoc)}
                  className="px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  {copiedDocId === previewDoc.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy</span>
                </button>
              </div>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* Upload New Document Version Modal */}
      {versionTargetDoc && (
        <AdaptiveModalShell
          isOpen={!!versionTargetDoc}
          onClose={() => setVersionTargetDoc(null)}
          title={`Upload New Version · ${versionTargetDoc.title}`}
          subtitle={`Current: ${getVersionLabel(versionTargetDoc)} · Category: ${versionTargetDoc.category}`}
          icon={<GitBranch className="w-5 h-5 text-[#143D2B]" />}
          defaultMode="popup"
        >
          <form onSubmit={handleSaveNewVersion} className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVersionSourceType('file')}
                className={`py-2 px-3 rounded-full font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                  versionSourceType === 'file'
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                onClick={() => setVersionSourceType('link')}
                className={`py-2 px-3 rounded-full font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                  versionSourceType === 'link'
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Cloud Link</span>
              </button>
            </div>

            {versionSourceType === 'file' ? (
              <div className="space-y-2">
                <input
                  ref={versionFileInputRef}
                  type="file"
                  className="hidden"
                  onChange={e => {
                    if (e.target.files?.[0]) handleVersionFilePicked(e.target.files[0]);
                  }}
                  accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.xlsx,.csv,.txt"
                />
                <div
                  onClick={() => versionFileInputRef.current?.click()}
                  className="p-5 rounded-2xl border-2 border-dashed border-[#DFD8CC] hover:border-[#143D2B] bg-[#FAF8F4] text-center cursor-pointer space-y-1.5 transition-colors"
                >
                  <Upload className="w-6 h-6 text-[#143D2B] mx-auto" />
                  <div className="font-bold text-[#1E2522]">
                    {versionFile ? versionFile.name : 'Click to select revised file'}
                  </div>
                  <div className="text-[11px] text-[#6B726E]">
                    {versionFile
                      ? `${formatFileSize(versionFile.size)} · Ready to save as ${versionLabelInput}`
                      : 'Supports PDF, DWG, DXF, PNG, JPG, DOCX, XLSX'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <label className="font-bold text-[#1E2522] block">Updated Resource URL *</label>
                <input
                  type="url"
                  required
                  value={versionLinkUrl}
                  onChange={e => {
                    setVersionLinkUrl(e.target.value);
                    setVersionError(null);
                  }}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-[#1E2522] block">Version Label *</label>
                <input
                  type="text"
                  required
                  value={versionLabelInput}
                  onChange={e => setVersionLabelInput(e.target.value)}
                  placeholder="v2.0"
                  className="w-full px-3 py-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#1E2522] block">Uploaded By</label>
                <input
                  type="text"
                  value={versionAuthorInput}
                  onChange={e => setVersionAuthorInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Revision / Change Notes *</label>
              <textarea
                rows={2}
                required
                value={versionNotesInput}
                onChange={e => setVersionNotesInput(e.target.value)}
                placeholder="Describe what changed in this revision (e.g. Revised setback dimensions & signed permit stamp)..."
                className="w-full px-3 py-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            {versionError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{versionError}</span>
              </div>
            )}

            <div className="pt-3 border-t border-[#F1EDE5] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setVersionTargetDoc(null)}
                className="px-4 py-2 rounded-full text-[#4B524E] hover:bg-[#F7F3EC] font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save {versionLabelInput || 'New Version'}</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmDoc && (
        <AdaptiveModalShell
          isOpen={!!deleteConfirmDoc}
          onClose={() => setDeleteConfirmDoc(null)}
          title="Delete Project Document"
          subtitle="Are you sure you want to remove this document and its version history?"
        >
          <div className="p-6 space-y-4">
            <p className="text-xs text-[#4B524E]">
              This will permanently delete <strong>"{deleteConfirmDoc.title}"</strong> (
              {getVersionLabel(deleteConfirmDoc)}) from the project document vault.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setDeleteConfirmDoc(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProjectDocument(project.id, deleteConfirmDoc.id);
                  if (previewDoc?.id === deleteConfirmDoc.id) setPreviewDoc(null);
                  setDeleteConfirmDoc(null);
                  showNotification('Document deleted.');
                }}
                className="px-4 py-2 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* Edit Document Metadata Modal */}
      {editingDoc && (
        <AdaptiveModalShell
          isOpen={!!editingDoc}
          onClose={() => setEditingDoc(null)}
          title="Edit Document Metadata"
          subtitle={`Editing ${getVersionLabel(editingDoc)} · Version history preserved`}
          icon={<Pencil className="w-5 h-5 text-emerald-800" />}
          defaultMode="popup"
          popupWidth="max-w-lg"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-project-doc-form"
                className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm text-center cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          }
        >
          <form id="edit-project-doc-form" onSubmit={handleSaveEditDoc} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Document Title *</label>
              <input
                type="text"
                required
                value={editDocTitle}
                onChange={e => setEditDocTitle(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#143D2B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#1E2522] block mb-1">Category</label>
                <select
                  value={editDocCategory}
                  onChange={e => setEditDocCategory(e.target.value as ProjectDocument['category'])}
                  className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-[#1E2522] block mb-1">Uploaded By</label>
                <input
                  type="text"
                  value={editDocUploadedBy}
                  onChange={e => setEditDocUploadedBy(e.target.value)}
                  className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#143D2B]"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Tags (comma separated)</label>
              <input
                type="text"
                value={editDocTagsInput}
                onChange={e => setEditDocTagsInput(e.target.value)}
                placeholder="e.g. Master Plan, Permit, Approved"
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#143D2B]"
              />
            </div>

            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Notes</label>
              <textarea
                rows={3}
                value={editDocNotes}
                onChange={e => setEditDocNotes(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#143D2B]"
              />
            </div>
          </form>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
