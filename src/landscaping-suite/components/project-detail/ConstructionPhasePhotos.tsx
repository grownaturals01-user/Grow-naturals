import React, { useState, useRef, useEffect, useMemo } from 'react';
import { LandscapingProject, ProjectDocument } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { compressImageFile } from '../../utils/imageUpload';
import {
  Camera,
  Upload,
  Clock,
  AlertCircle,
  Trash2,
  X,
  RefreshCw,
  Sliders,
  Sparkles,
  Download,
  Calendar,
  Layers,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pencil,
  Check,
  LayoutGrid,
  GalleryHorizontal,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface ConstructionPhasePhotosProps {
  project: LandscapingProject;
  onClose?: () => void;
  isModal?: boolean;
  compact?: boolean;
  onOpenFullGallery?: () => void;
  onOpenUploadModal?: () => void;
}

type PhaseType = 'Before' | 'During' | 'After';
type DisplayMode = 'carousel' | 'grid' | 'comparison';
type GroupByMode = 'task_phase' | 'date';

interface PendingCapturedPhoto {
  id: string;
  dataUrl: string;
  fileName: string;
  fileSize: string;
  mimeType: string;
  caption: string;
  notes: string;
  stage: PhaseType;
  taskPhase: string;
  photoDate: string;
  timestampTag: string;
}

export const TASK_PHASE_OPTIONS = [
  'Site Survey & Clearing',
  'Excavation & Grading',
  'Soil & Manure Prep',
  'Irrigation & Drainage',
  'Hardscaping & Stone',
  'Turf & Sod Laying',
  'Planting & Flora',
  'Lighting & Water Features',
  'Final Handover',
] as const;

export const resolvePhotoDate = (doc: ProjectDocument): string => {
  if (doc.photoDate && /^\d{4}-\d{2}-\d{2}/.test(doc.photoDate)) {
    return doc.photoDate.slice(0, 10);
  }
  if (doc.uploadedAt && /^\d{4}-\d{2}-\d{2}/.test(doc.uploadedAt)) {
    return doc.uploadedAt.slice(0, 10);
  }
  return 'Undated';
};

export const resolveTaskPhase = (doc: ProjectDocument): string => {
  if (doc.taskPhase && doc.taskPhase.trim()) return doc.taskPhase.trim();
  if (doc.phase === 'Before') return 'Site Survey & Clearing';
  if (doc.phase === 'After') return 'Final Handover';
  return 'Active Site Execution';
};

const formatDisplayDate = (dateKey: string): string => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  try {
    return new Date(`${dateKey}T12:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateKey;
  }
};

export const ConstructionPhasePhotos: React.FC<ConstructionPhasePhotosProps> = ({
  project,
  onClose,
  isModal = false,
  compact = false,
  onOpenFullGallery,
  onOpenUploadModal,
}) => {
  const { addProjectDocument, updateProjectDocument, deleteProjectDocument, updateProject } =
    useProjects();
  const allDocs = project.documents || [];

  // All site photos sorted newest-first by date
  const sitePhotos = useMemo(() => {
    const filtered = allDocs.filter(
      (d) =>
        d.category === 'Site Photo' ||
        d.mimeType?.startsWith('image/') ||
        d.url?.startsWith('data:image/')
    );
    return [...filtered].sort((a, b) =>
      resolvePhotoDate(b).localeCompare(resolvePhotoDate(a))
    );
  }, [allDocs]);

  // Display & grouping controls
  const [displayMode, setDisplayMode] = useState<DisplayMode>('carousel');
  const [groupBy, setGroupBy] = useState<GroupByMode>('task_phase');
  const [phaseFilter, setPhaseFilter] = useState<'all' | PhaseType>('all');
  const [selectedGroupKey, setSelectedGroupKey] = useState<string>('all');
  const [carouselIndex, setCarouselIndex] = useState(0);

  const derivedDefaultStage = useMemo<PhaseType>(() => {
    if (project.step7Settlement?.isCompleted || project.currentStage === 'settlement') {
      return 'After';
    }
    if (
      project.currentStage === 'enquiry' ||
      project.currentStage === 'site_visit' ||
      project.currentStage === 'quotation'
    ) {
      return 'Before';
    }
    return 'During';
  }, [project.currentStage, project.step7Settlement?.isCompleted]);

  const dynamicTaskPhaseOptions = useMemo(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    const addOption = (val?: string) => {
      const trimmed = val?.trim();
      if (!trimmed || seen.has(trimmed)) return;
      seen.add(trimmed);
      ordered.push(trimmed);
    };

    const milestones = project.step4Planning?.milestones || [];
    // Active / in-progress milestones first, then pending, then completed
    milestones
      .filter((m) => m.status === 'In Progress')
      .forEach((m) => {
        addOption(m.phase);
        addOption(m.title);
      });
    milestones
      .filter((m) => m.status === 'Pending' || m.status === 'Delayed')
      .forEach((m) => {
        addOption(m.phase);
        addOption(m.title);
      });

    // Recent daily log tasks
    const logs = project.step5DailyOperations || [];
    [...logs].reverse().forEach((log) => {
      log.completedTasks?.forEach((t) => addOption(t));
    });

    // Extra work items
    (project.step6ExtraWork?.extraWorks || []).forEach((ew) => addOption(ew.title));

    // Existing photo task phases
    sitePhotos.forEach((p) => {
      if (p.taskPhase?.trim()) addOption(p.taskPhase);
    });

    // Completed milestones and standard fallback landscaping phases
    milestones
      .filter((m) => m.status === 'Completed')
      .forEach((m) => {
        addOption(m.phase);
        addOption(m.title);
      });
    TASK_PHASE_OPTIONS.forEach((tp) => addOption(tp));

    return ordered;
  }, [
    project.step4Planning?.milestones,
    project.step5DailyOperations,
    project.step6ExtraWork?.extraWorks,
    sitePhotos,
  ]);

  const derivedDefaultTaskPhase = dynamicTaskPhaseOptions[0] || 'Turf & Sod Laying';

  // Quick Upload Tray state (full mode)
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadDate, setUploadDate] = useState(new Date().toISOString().split('T')[0]);
  const [uploadTaskPhase, setUploadTaskPhase] = useState<string>(derivedDefaultTaskPhase);
  const [uploadStage, setUploadStage] = useState<PhaseType>(derivedDefaultStage);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState(
    project.step4Planning?.supervisorName || 'Site Lead'
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  // Lightbox / Edit / Delete modal states
  const [selectedPhotoForLightbox, setSelectedPhotoForLightbox] = useState<ProjectDocument | null>(null);
  const [editingPhoto, setEditingPhoto] = useState<ProjectDocument | null>(null);
  const [editPhotoTitle, setEditPhotoTitle] = useState('');
  const [editPhotoPhase, setEditPhotoPhase] = useState<PhaseType>('During');
  const [editPhotoTaskPhase, setEditPhotoTaskPhase] = useState<string>(derivedDefaultTaskPhase);
  const [editPhotoDate, setEditPhotoDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [editPhotoNotes, setEditPhotoNotes] = useState('');
  const [editPhotoUploadedBy, setEditPhotoUploadedBy] = useState('');
  const [deleteConfirmPhoto, setDeleteConfirmPhoto] = useState<ProjectDocument | null>(null);

  // Camera & Capture Review State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhase, setCapturedPhase] = useState<PhaseType>(derivedDefaultStage);
  const [capturedTaskPhase, setCapturedTaskPhase] = useState<string>(derivedDefaultTaskPhase);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoNotes, setPhotoNotes] = useState('');
  const [pendingCaptures, setPendingCaptures] = useState<PendingCapturedPhoto[]>([]);
  const [customTaskPhaseIds, setCustomTaskPhaseIds] = useState<Record<string, boolean>>({});

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Before vs After Slider & Image Mapping State
  const [sliderPosition, setSliderPosition] = useState(50);
  const [mappingLabel, setMappingLabel] = useState('');
  const beforePhotos = useMemo(() => sitePhotos.filter((p) => p.phase === 'Before'), [sitePhotos]);
  const duringPhotos = useMemo(() => sitePhotos.filter((p) => p.phase === 'During'), [sitePhotos]);
  const afterPhotos = useMemo(() => sitePhotos.filter((p) => p.phase === 'After'), [sitePhotos]);
  const savedMappings = project.beforeAfterMappings || [];

  const [selectedBeforePhoto, setSelectedBeforePhoto] = useState<ProjectDocument | null>(
    () =>
      (project.selectedBeforePhotoId &&
        sitePhotos.find((p) => p.id === project.selectedBeforePhotoId)) ||
      beforePhotos[0] ||
      sitePhotos[0] ||
      null
  );
  const [selectedAfterPhoto, setSelectedAfterPhoto] = useState<ProjectDocument | null>(
    () =>
      (project.selectedAfterPhotoId &&
        sitePhotos.find((p) => p.id === project.selectedAfterPhotoId)) ||
      afterPhotos[0] ||
      (sitePhotos.length > 1 ? sitePhotos[sitePhotos.length - 1] : sitePhotos[0]) ||
      null
  );

  useEffect(() => {
    setSelectedBeforePhoto((prev) => {
      if (project.selectedBeforePhotoId) {
        const persisted = sitePhotos.find((p) => p.id === project.selectedBeforePhotoId);
        if (persisted) return persisted;
      }
      if (prev && sitePhotos.some((p) => p.id === prev.id)) return prev;
      return beforePhotos[0] || sitePhotos[0] || null;
    });
    setSelectedAfterPhoto((prev) => {
      if (project.selectedAfterPhotoId) {
        const persisted = sitePhotos.find((p) => p.id === project.selectedAfterPhotoId);
        if (persisted) return persisted;
      }
      if (prev && sitePhotos.some((p) => p.id === prev.id)) return prev;
      return (
        afterPhotos[0] ||
        (sitePhotos.length > 1 ? sitePhotos[sitePhotos.length - 1] : sitePhotos[0]) ||
        null
      );
    });
  }, [
    sitePhotos,
    beforePhotos,
    afterPhotos,
    project.selectedBeforePhotoId,
    project.selectedAfterPhotoId,
  ]);

  const handleSelectBeforePhoto = (photo: ProjectDocument) => {
    setSelectedBeforePhoto(photo);
    updateProject({
      ...project,
      selectedBeforePhotoId: photo.id,
    });
  };

  const handleSelectAfterPhoto = (photo: ProjectDocument) => {
    setSelectedAfterPhoto(photo);
    updateProject({
      ...project,
      selectedAfterPhotoId: photo.id,
    });
  };

  const handleSwapBeforeAfter = () => {
    if (!selectedBeforePhoto && !selectedAfterPhoto) return;
    const nextBefore = selectedAfterPhoto;
    const nextAfter = selectedBeforePhoto;
    setSelectedBeforePhoto(nextBefore);
    setSelectedAfterPhoto(nextAfter);
    updateProject({
      ...project,
      selectedBeforePhotoId: nextBefore?.id,
      selectedAfterPhotoId: nextAfter?.id,
    });
  };

  const handleSaveBeforeAfterMapping = () => {
    if (!selectedBeforePhoto || !selectedAfterPhoto) return;
    const label =
      mappingLabel.trim() ||
      `${selectedBeforePhoto.title.slice(0, 18)} → ${selectedAfterPhoto.title.slice(0, 18)}`;
    const nextMappings = [
      ...savedMappings,
      {
        id: `bam-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        beforePhotoId: selectedBeforePhoto.id,
        afterPhotoId: selectedAfterPhoto.id,
        createdAt: new Date().toISOString().split('T')[0],
      },
    ];
    updateProject({
      ...project,
      selectedBeforePhotoId: selectedBeforePhoto.id,
      selectedAfterPhotoId: selectedAfterPhoto.id,
      beforeAfterMappings: nextMappings,
    });
    setMappingLabel('');
    setUploadMessage(`Saved Before/After pair "${label}".`);
    setTimeout(() => setUploadMessage(null), 3000);
  };

  const handleLoadSavedMapping = (mapping: {
    beforePhotoId: string;
    afterPhotoId: string;
  }) => {
    const b = sitePhotos.find((p) => p.id === mapping.beforePhotoId) || null;
    const a = sitePhotos.find((p) => p.id === mapping.afterPhotoId) || null;
    if (b) setSelectedBeforePhoto(b);
    if (a) setSelectedAfterPhoto(a);
    updateProject({
      ...project,
      selectedBeforePhotoId: b?.id || project.selectedBeforePhotoId,
      selectedAfterPhotoId: a?.id || project.selectedAfterPhotoId,
    });
  };

  const handleDeleteSavedMapping = (mappingId: string) => {
    updateProject({
      ...project,
      beforeAfterMappings: savedMappings.filter((m) => m.id !== mappingId),
    });
  };

  // Filter by Before/During/After stage first
  const stageFilteredPhotos = useMemo(() => {
    if (phaseFilter === 'all') return sitePhotos;
    return sitePhotos.filter((p) => (p.phase || 'During') === phaseFilter);
  }, [sitePhotos, phaseFilter]);

  // Group photos by Task Phase or Date
  const groupedSections = useMemo(() => {
    const map = new Map<string, ProjectDocument[]>();
    stageFilteredPhotos.forEach((photo) => {
      const key =
        groupBy === 'date' ? resolvePhotoDate(photo) : resolveTaskPhase(photo);
      const bucket = map.get(key) || [];
      bucket.push(photo);
      map.set(key, bucket);
    });

    const entries = Array.from(map.entries());
    if (groupBy === 'date') {
      entries.sort((a, b) => b[0].localeCompare(a[0]));
    } else {
      const orderIdx = (label: string) => {
        const idx = TASK_PHASE_OPTIONS.indexOf(label as (typeof TASK_PHASE_OPTIONS)[number]);
        return idx >= 0 ? idx : 99;
      };
      entries.sort((a, b) => orderIdx(a[0]) - orderIdx(b[0]) || a[0].localeCompare(b[0]));
    }

    return entries.map(([key, items]) => ({
      key,
      label: groupBy === 'date' ? formatDisplayDate(key) : key,
      sublabel: groupBy === 'date' ? key : `${items.length} photo${items.length === 1 ? '' : 's'}`,
      items,
    }));
  }, [stageFilteredPhotos, groupBy]);

  // Photos visible in Carousel (filtered by stage + optional selected group)
  const carouselPhotos = useMemo(() => {
    if (selectedGroupKey === 'all') return stageFilteredPhotos;
    return stageFilteredPhotos.filter((photo) => {
      const key = groupBy === 'date' ? resolvePhotoDate(photo) : resolveTaskPhase(photo);
      return key === selectedGroupKey;
    });
  }, [stageFilteredPhotos, selectedGroupKey, groupBy]);

  // Keep carouselIndex in bounds
  useEffect(() => {
    setCarouselIndex((idx) => {
      if (carouselPhotos.length === 0) return 0;
      return Math.min(idx, carouselPhotos.length - 1);
    });
  }, [carouselPhotos.length]);

  useEffect(() => {
    setSelectedGroupKey('all');
    setCarouselIndex(0);
  }, [groupBy, phaseFilter, project.id]);

  useEffect(() => {
    setUploadStage(derivedDefaultStage);
    setCapturedPhase(derivedDefaultStage);
    setUploadTaskPhase(derivedDefaultTaskPhase);
    setCapturedTaskPhase(derivedDefaultTaskPhase);
  }, [project.id, derivedDefaultStage, derivedDefaultTaskPhase]);

  const visibleCarouselPhotos = useMemo(() => {
    if (carouselPhotos.length === 0) return [];
    if (carouselPhotos.length <= 3) return carouselPhotos;
    return [0, 1, 2].map(
      (offset) => carouselPhotos[(carouselIndex + offset) % carouselPhotos.length]
    );
  }, [carouselPhotos, carouselIndex]);

  // Camera controls
  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    stopCamera();
    setCameraError(null);
    setIsCameraActive(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API is not supported on this browser or environment.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to access camera. Please allow camera permissions or upload photos from device.';
      setCameraError(message);
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const now = new Date();
    const isoDate = now.toISOString().split('T')[0];
    const dateStr = now.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const timestampTag = `${dateStr} ${timeStr}`;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
    ctx.fillRect(0, canvas.height - 48, canvas.width, 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${project.code} • ${capturedTaskPhase} (${capturedPhase})`, 20, canvas.height - 20);

    ctx.fillStyle = '#34d399';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(timestampTag, canvas.width - 20, canvas.height - 20);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    setPendingCaptures((prev) => [
      ...prev,
      {
        id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        fileName: `SitePhoto_${capturedPhase}_${Date.now()}.jpg`,
        fileSize: `${Math.max(0.1, (dataUrl.length * 0.75) / (1024 * 1024)).toFixed(1)} MB`,
        mimeType: 'image/jpeg',
        caption: photoTitle.trim(),
        notes: photoNotes.trim(),
        stage: capturedPhase,
        taskPhase: capturedTaskPhase,
        photoDate: isoDate,
        timestampTag,
      },
    ]);

    stopCamera();
    setPhotoTitle('');
    setPhotoNotes('');
  };

  // Native Device Camera capture handler — stages captured photo for descriptive captioning
  const handleCameraFileCaptured = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    try {
      setIsUploading(true);
      const dateStamp = uploadDate || new Date().toISOString().split('T')[0];
      const formattedDate = formatDisplayDate(dateStamp);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const staged: PendingCapturedPhoto[] = [];

      for (const file of selectedFiles) {
        const compressedUrl = await compressImageFile(file);
        staged.push({
          id: `camfile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: compressedUrl,
          fileName: file.name,
          fileSize: `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`,
          mimeType: file.type || 'image/jpeg',
          caption: uploadCaption.trim(),
          notes: uploadNotes.trim(),
          stage: uploadStage,
          taskPhase: uploadTaskPhase,
          photoDate: dateStamp,
          timestampTag: `${formattedDate} ${timeStr}`,
        });
      }

      setPendingCaptures((prev) => [...prev, ...staged]);
    } catch {
      setUploadMessage('Unable to process captured photo.');
    } finally {
      setIsUploading(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleSavePendingCaptures = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingCaptures.length === 0) return;

    pendingCaptures.forEach((item) => {
      const resolvedTaskPhase = item.taskPhase.trim() || derivedDefaultTaskPhase;
      const resolvedTitle =
        item.caption.trim() || `${resolvedTaskPhase} (${item.timestampTag})`;
      addProjectDocument(project.id, {
        title: resolvedTitle,
        category: 'Site Photo',
        type: 'file',
        fileName: item.fileName,
        fileSize: item.fileSize,
        mimeType: item.mimeType,
        url: item.dataUrl,
        uploadedBy: uploadAuthor.trim() || 'Site Lead',
        notes:
          item.notes.trim() ||
          `Field capture during ${resolvedTaskPhase} (${item.stage} phase).`,
        phase: item.stage,
        taskPhase: resolvedTaskPhase,
        photoDate: item.photoDate,
        timestamp: item.timestampTag,
      });
    });

    const count = pendingCaptures.length;
    setPendingCaptures([]);
    setCustomTaskPhaseIds({});
    setCarouselIndex(0);
    setUploadMessage(
      `Saved ${count} documented site photo${count > 1 ? 's' : ''} to gallery.`
    );
    setTimeout(() => setUploadMessage(null), 3500);
  };

  // Multi-file upload handler with compression
  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    try {
      setIsUploading(true);
      const dateStamp = uploadDate || new Date().toISOString().split('T')[0];
      const formattedDate = formatDisplayDate(dateStamp);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const compressedUrl = await compressImageFile(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        const resolvedTitle = uploadCaption.trim()
          ? selectedFiles.length > 1
            ? `${uploadCaption.trim()} (#${i + 1})`
            : uploadCaption.trim()
          : `${uploadTaskPhase}: ${cleanName}`;

        addProjectDocument(project.id, {
          title: resolvedTitle,
          category: 'Site Photo',
          type: 'file',
          fileName: file.name,
          fileSize: `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`,
          mimeType: file.type || 'image/jpeg',
          url: compressedUrl,
          uploadedBy: uploadAuthor.trim() || 'Site Lead',
          notes:
            uploadNotes.trim() ||
            `Site photo uploaded for ${uploadTaskPhase} (${uploadStage} phase).`,
          phase: uploadStage,
          taskPhase: uploadTaskPhase,
          photoDate: dateStamp,
          timestamp: `${formattedDate} ${timeStr}`,
        });
      }

      setUploadCaption('');
      setUploadNotes('');
      setCarouselIndex(0);
      setUploadMessage(
        `Uploaded ${selectedFiles.length} site photo${selectedFiles.length > 1 ? 's' : ''} to ${uploadTaskPhase}.`
      );
      setTimeout(() => setUploadMessage(null), 3500);
    } catch {
      setUploadMessage('Unable to process selected image file(s).');
    } finally {
      setIsUploading(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleOpenEditPhoto = (photo: ProjectDocument) => {
    setEditingPhoto(photo);
    setEditPhotoTitle(photo.title || '');
    setEditPhotoPhase((photo.phase as PhaseType) || 'During');
    setEditPhotoTaskPhase(resolveTaskPhase(photo));
    const resolvedDate = resolvePhotoDate(photo);
    setEditPhotoDate(/^\d{4}-\d{2}-\d{2}$/.test(resolvedDate) ? resolvedDate : new Date().toISOString().split('T')[0]);
    setEditPhotoNotes(photo.notes || '');
    setEditPhotoUploadedBy(photo.uploadedBy || 'Site Lead');
  };

  const handleSaveEditPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto) return;
    updateProjectDocument(project.id, editingPhoto.id, {
      title: editPhotoTitle.trim() || editingPhoto.title,
      phase: editPhotoPhase,
      taskPhase: editPhotoTaskPhase,
      photoDate: editPhotoDate,
      uploadedAt: editPhotoDate,
      notes: editPhotoNotes.trim(),
      uploadedBy: editPhotoUploadedBy.trim() || editingPhoto.uploadedBy,
    });
    setEditingPhoto(null);
  };

  const handleQuickUploadToGroup = (groupKey: string) => {
    if (compact && onOpenUploadModal) {
      onOpenUploadModal();
      return;
    }
    if (groupBy === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(groupKey)) {
      setUploadDate(groupKey);
    } else if (groupBy === 'task_phase') {
      setUploadTaskPhase(groupKey);
    }
    setShowUploadPanel(true);
    fileInputRef.current?.click();
  };

  const lightboxIndex = selectedPhotoForLightbox
    ? carouselPhotos.findIndex((p) => p.id === selectedPhotoForLightbox.id)
    : -1;

  const stepLightbox = (delta: number) => {
    if (carouselPhotos.length === 0 || lightboxIndex < 0) return;
    const nextIdx = (lightboxIndex + delta + carouselPhotos.length) % carouselPhotos.length;
    setSelectedPhotoForLightbox(carouselPhotos[nextIdx]);
  };

  return (
    <div
      className={`space-y-4 ${
        isModal
          ? 'p-6 bg-white'
          : 'bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)]'
      }`}
    >
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EFEBFB] text-[#523A96] border border-[#DFD8F7] flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522] tracking-tight">
                {compact ? 'Site Progress Photo Gallery' : 'Job Site Photo Gallery & Carousel'}
              </h3>
              <span className="text-xs font-semibold text-[#6B726E] tabular-nums">
                {sitePhotos.length} {sitePhotos.length === 1 ? 'photo' : 'photos'}
              </span>
              {uploadMessage && (
                <span className="text-xs font-bold text-[#143D2B]">
                  · {uploadMessage}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B726E] mt-0.5 truncate">
              {compact
                ? 'Capture site progress directly with the camera or browse uploaded job photos.'
                : 'Upload, capture, and review site progress photos grouped by task phase or date.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {!isCameraActive ? (
            <button
              type="button"
              onClick={() => startCamera()}
              className="px-3.5 py-1.5 rounded-full bg-[#143D2B] hover:bg-[#1B4D36] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Live Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Camera</span>
            </button>
          )}

          <button
            type="button"
            disabled={isUploading}
            onClick={() => cameraInputRef.current?.click()}
            className="px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] border border-[#EAE5DC] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5 text-[#523A96]" />
            <span>Take Photo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (compact && onOpenUploadModal) {
                onOpenUploadModal();
              } else {
                setShowUploadPanel((prev) => !prev);
              }
            }}
            className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              {compact
                ? 'Upload'
                : showUploadPanel
                ? 'Hide Upload Bar'
                : 'Upload Photos'}
            </span>
          </button>

          {compact && onOpenFullGallery && (
            <button
              type="button"
              onClick={onOpenFullGallery}
              className="px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] border border-[#EAE5DC] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Full Gallery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <input
            type="file"
            ref={cameraInputRef}
            accept="image/*"
            capture="environment"
            onChange={handleCameraFileCaptured}
            className="hidden"
          />

          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />

          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Multi-File Upload Drawer (Full View) */}
      {!compact && showUploadPanel && (
        <div className="rounded-2xl border border-[#EAE5DC] bg-[#FAF8F4] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#1E2522]">
              Upload Photos by Date &amp; Task Phase
            </span>
            <span className="text-[11px] text-[#6B726E]">
              Select one or multiple site photos at once
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="font-bold text-[#4B524E] block mb-1">Photo Date</label>
              <input
                type="date"
                value={uploadDate}
                onChange={(e) => setUploadDate(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-[#E6DFD3] bg-white font-semibold text-[#1E2522]"
              />
            </div>

            <div>
              <label className="font-bold text-[#4B524E] block mb-1">Task Phase</label>
              <select
                value={uploadTaskPhase}
                onChange={(e) => setUploadTaskPhase(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-[#E6DFD3] bg-white font-semibold text-[#1E2522] cursor-pointer"
              >
                {TASK_PHASE_OPTIONS.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-[#4B524E] block mb-1">Construction Stage</label>
              <select
                value={uploadStage}
                onChange={(e) => setUploadStage(e.target.value as PhaseType)}
                className="w-full py-2 px-3 rounded-xl border border-[#E6DFD3] bg-white font-semibold text-[#1E2522] cursor-pointer"
              >
                <option value="Before">Before (Survey)</option>
                <option value="During">During (Execution)</option>
                <option value="After">After (Handover)</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-[#4B524E] block mb-1">Caption (Optional)</label>
              <input
                type="text"
                value={uploadCaption}
                onChange={(e) => setUploadCaption(e.target.value)}
                placeholder="e.g. Pergola footing & gravel bed"
                className="w-full py-2 px-3 rounded-xl border border-[#E6DFD3] bg-white font-medium text-[#1E2522]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <input
              type="text"
              value={uploadNotes}
              onChange={(e) => setUploadNotes(e.target.value)}
              placeholder="Optional site observation notes for these photos..."
              className="flex-1 py-2 px-3 rounded-xl border border-[#E6DFD3] bg-white text-xs font-medium text-[#1E2522]"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isUploading ? 'Processing...' : 'Choose Photos from Device'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Live Camera Viewfinder Section */}
      {isCameraActive && (
        <div className="bg-neutral-950 rounded-2xl p-4 text-white shadow-xl space-y-4 border border-neutral-800">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="font-bold">Live Site Camera Viewfinder</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = cameraFacing === 'environment' ? 'user' : 'environment';
                  setCameraFacing(next);
                  startCamera(next);
                }}
                className="flex items-center gap-1 px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-neutral-200 text-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Switch Camera</span>
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="p-1 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative aspect-video max-h-[380px] mx-auto bg-black rounded-xl overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-0 inset-x-0 bg-black/65 px-4 py-2 flex items-center justify-between text-xs font-mono">
              <span className="text-neutral-200">
                {project.code} • {capturedTaskPhase} ({capturedPhase})
              </span>
              <span className="text-emerald-400 text-[11px]">
                {new Date().toLocaleTimeString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs pt-1">
            <div>
              <label className="font-medium text-neutral-400 block mb-1">Stage</label>
              <div className="grid grid-cols-3 gap-1 bg-neutral-900 p-1 rounded-xl">
                {(['Before', 'During', 'After'] as PhaseType[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCapturedPhase(p)}
                    className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      capturedPhase === p
                        ? 'bg-white text-black'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-medium text-neutral-400 block mb-1">Task Phase</label>
              <select
                value={capturedTaskPhase}
                onChange={(e) => setCapturedTaskPhase(e.target.value)}
                className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs"
              >
                {dynamicTaskPhaseOptions.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-medium text-neutral-400 block mb-1">Descriptive Caption</label>
              <input
                type="text"
                placeholder="e.g. Stepping stones alignment"
                value={photoTitle}
                onChange={(e) => setPhotoTitle(e.target.value)}
                className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs"
              />
            </div>

            <div>
              <label className="font-medium text-neutral-400 block mb-1">Documentation Notes</label>
              <input
                type="text"
                placeholder="Observations or measurements..."
                value={photoNotes}
                onChange={(e) => setPhotoNotes(e.target.value)}
                className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="w-full py-2 px-4 font-bold text-xs bg-white hover:bg-neutral-200 text-black rounded-xl transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Capture &amp; Add Caption</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pending Captured Photos — Add Descriptive Captions Before Saving */}
      {pendingCaptures.length > 0 && (
        <form
          onSubmit={handleSavePendingCaptures}
          className="rounded-2xl border border-[#D8E5DD] bg-[#F5FAF7] p-4 space-y-3.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#DCE8E0]">
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-[#143D2B]">
                Add Descriptive Captions for Captured Site Photos ({pendingCaptures.length})
              </h4>
              <p className="text-[11px] text-[#4B5E54]">
                Describe what was captured and log field notes for project documentation before saving.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPendingCaptures([]);
                  startCamera();
                }}
                className="px-3 py-1.5 rounded-full bg-white border border-[#D8E5DD] text-[#1E2522] hover:bg-[#FAF8F4] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Retake
              </button>
              <button
                type="button"
                onClick={() => setPendingCaptures([])}
                className="px-3 py-1.5 rounded-full bg-white border border-[#EAE5DC] text-[#5C6661] hover:text-rose-700 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Discard
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-[#143D2B] hover:bg-[#1B4D36] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save to Gallery</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {pendingCaptures.map((cap, idx) => (
              <div
                key={cap.id}
                className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-3.5 p-3 rounded-xl bg-white border border-[#E5EBE7]"
              >
                <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-[#141716] border border-[#EAE5DC]">
                  <img
                    src={cap.dataUrl}
                    alt={cap.caption || `Captured site photo ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingCaptures((prev) => prev.filter((item) => item.id !== cap.id))
                    }
                    aria-label="Remove captured photo"
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-bold text-[#1E2522] block mb-1">
                        Descriptive Caption *
                      </label>
                      <input
                        type="text"
                        autoFocus={idx === 0}
                        value={cap.caption}
                        onChange={(e) =>
                          setPendingCaptures((prev) =>
                            prev.map((item) =>
                              item.id === cap.id ? { ...item, caption: e.target.value } : item
                            )
                          )
                        }
                        placeholder="e.g. Irrigation trench & lateral pipe layout along west border"
                        className="w-full py-2 px-3 rounded-xl border border-[#DCE5DF] bg-[#FAF8F4] focus:bg-white focus:border-[#143D2B] focus:outline-none font-semibold text-[#1E2522]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-[#1E2522] flex items-center justify-between gap-1 mb-1">
                          <span>Stage</span>
                          <span className="text-[10px] font-semibold text-[#5C6661] tabular-nums">
                            {cap.stage === derivedDefaultStage
                              ? 'Active'
                              : `${
                                  cap.stage === 'Before'
                                    ? beforePhotos.length
                                    : cap.stage === 'During'
                                    ? duringPhotos.length
                                    : afterPhotos.length
                                } saved`}
                          </span>
                        </label>
                        <select
                          value={cap.stage}
                          onChange={(e) =>
                            setPendingCaptures((prev) =>
                              prev.map((item) =>
                                item.id === cap.id
                                  ? { ...item, stage: e.target.value as PhaseType }
                                  : item
                              )
                            )
                          }
                          className="w-full py-2 px-2.5 rounded-xl border border-[#DCE5DF] bg-[#FAF8F4] font-semibold text-[#1E2522] cursor-pointer"
                        >
                          <option value="Before">
                            Before ({beforePhotos.length})
                          </option>
                          <option value="During">
                            During ({duringPhotos.length})
                          </option>
                          <option value="After">
                            After ({afterPhotos.length})
                          </option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-[#1E2522] flex items-center justify-between gap-1 mb-1">
                          <span>Task Phase</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustomTaskPhaseIds((prev) => ({
                                ...prev,
                                [cap.id]: !prev[cap.id],
                              }))
                            }
                            className="text-[10px] font-semibold text-[#143D2B] hover:underline cursor-pointer"
                          >
                            {customTaskPhaseIds[cap.id] ? 'Select list' : '+ Custom'}
                          </button>
                        </label>
                        {customTaskPhaseIds[cap.id] ? (
                          <input
                            type="text"
                            value={cap.taskPhase}
                            onChange={(e) =>
                              setPendingCaptures((prev) =>
                                prev.map((item) =>
                                  item.id === cap.id
                                    ? { ...item, taskPhase: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="Type custom task phase..."
                            className="w-full py-2 px-2.5 rounded-xl border border-[#DCE5DF] bg-white font-semibold text-[#1E2522] focus:border-[#143D2B] focus:outline-none"
                          />
                        ) : (
                          <select
                            value={
                              dynamicTaskPhaseOptions.includes(cap.taskPhase)
                                ? cap.taskPhase
                                : '__custom__'
                            }
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setCustomTaskPhaseIds((prev) => ({
                                  ...prev,
                                  [cap.id]: true,
                                }));
                              } else {
                                setPendingCaptures((prev) =>
                                  prev.map((item) =>
                                    item.id === cap.id
                                      ? { ...item, taskPhase: e.target.value }
                                      : item
                                  )
                                );
                              }
                            }}
                            className="w-full py-2 px-2.5 rounded-xl border border-[#DCE5DF] bg-[#FAF8F4] font-semibold text-[#1E2522] cursor-pointer"
                          >
                            {dynamicTaskPhaseOptions.map((tp) => (
                              <option key={tp} value={tp}>
                                {tp}
                              </option>
                            ))}
                            <option value="__custom__">+ Custom Task Phase...</option>
                          </select>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-[#1E2522] block mb-1">
                      Site Documentation Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={cap.notes}
                      onChange={(e) =>
                        setPendingCaptures((prev) =>
                          prev.map((item) =>
                            item.id === cap.id ? { ...item, notes: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Add depth, dimensions, materials used, or supervisor remarks..."
                      className="w-full py-2 px-3 rounded-xl border border-[#DCE5DF] bg-[#FAF8F4] focus:bg-white focus:border-[#143D2B] focus:outline-none font-medium text-[#1E2522]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </form>
      )}

      {cameraError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3.5 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{cameraError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="px-3 py-1.5 bg-[#143D2B] text-white font-bold rounded-full whitespace-nowrap cursor-pointer"
            >
              Use Device Camera
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-black text-white font-bold rounded-full whitespace-nowrap cursor-pointer"
            >
              Upload from Files
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          COMPACT PROJECT OVERVIEW GALLERY (SIMPLE GRID + CAMERA INPUT)
         ========================================================================= */}
      {compact ? (
        <div className="space-y-3.5 pt-2 border-t border-[#F1EDE5]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
              {(
                [
                  { id: 'all', label: `All (${sitePhotos.length})` },
                  { id: 'Before', label: `Before (${beforePhotos.length})` },
                  { id: 'During', label: `During (${duringPhotos.length})` },
                  { id: 'After', label: `After (${afterPhotos.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPhaseFilter(tab.id);
                    if (tab.id !== 'all') {
                      setUploadStage(tab.id);
                      setCapturedPhase(tab.id);
                    }
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    phaseFilter === tab.id
                      ? 'bg-black text-white'
                      : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {onOpenFullGallery && stageFilteredPhotos.length > 10 && (
              <button
                type="button"
                onClick={onOpenFullGallery}
                className="text-xs font-bold text-[#143D2B] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>View all {stageFilteredPhotos.length} photos</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {stageFilteredPhotos.length === 0 ? (
            <div className="p-8 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-3">
              <Camera className="w-9 h-9 text-[#8C9490] mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#1E2522]">
                  No site progress photos yet
                </h4>
                <p className="text-xs text-[#6B726E] max-w-md mx-auto">
                  Use the camera to snap site progress on location or upload existing images from your device.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => startCamera()}
                  className="px-4 py-2 rounded-full bg-[#143D2B] hover:bg-[#1B4D36] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Open Live Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Take or Upload Photo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {stageFilteredPhotos.slice(0, 10).map((photo) => {
                const photoStage = photo.phase || 'During';
                return (
                  <div
                    key={photo.id}
                    className="bg-white border border-[#EAE5DC] rounded-xl overflow-hidden hover:border-[#D3CBBF] transition-colors group flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPhotoForLightbox(photo)}
                      className="relative aspect-4/3 w-full bg-[#F1EDE5] overflow-hidden cursor-pointer block text-left"
                    >
                      {photo.url ? (
                        <img
                          src={photo.url}
                          alt={photo.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[#8C9490]">
                          <ImageIcon className="w-5 h-5" />
                          <span className="text-[10px] font-medium">Preview unavailable</span>
                        </div>
                      )}
                      <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-3 h-3" />
                      </span>
                    </button>

                    <div className="p-2 space-y-1 flex-1 flex flex-col justify-between">
                      <div>
                        <h5 className="text-[11px] font-bold text-[#1E2522] line-clamp-1" title={photo.title}>
                          {photo.title}
                        </h5>
                        <div className="text-[10px] text-[#6B726E] flex items-center gap-1 mt-0.5 truncate">
                          <span className="font-semibold text-[#143D2B]">{photoStage}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDisplayDate(resolvePhotoDate(photo))}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-[#F1EDE5] text-[10px] text-[#6B726E]">
                        <span className="truncate font-medium max-w-[90px]">{resolveTaskPhase(photo)}</span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <a
                            href={photo.url}
                            download={photo.fileName || 'SitePhoto.jpg'}
                            className="p-1 text-[#5C6661] hover:text-black transition-colors"
                            title="Download photo"
                          >
                            <Download className="w-3 h-3" />
                          </a>
                          <EditActionButton
                            size="sm"
                            onClick={() => handleOpenEditPhoto(photo)}
                            title="Edit photo details"
                          />
                          <DeleteActionButton
                            size="sm"
                            onClick={() => setDeleteConfirmPhoto(photo)}
                            title="Delete photo"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Toolbar: Display Switcher (Carousel / Grouped Grid / Slider) + Group By (Task Phase / Date) + Stage Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1 border-t border-[#F1EDE5]">
            {/* Display View Tabs */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
                <button
                  type="button"
                  onClick={() => setDisplayMode('carousel')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    displayMode === 'carousel'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  <GalleryHorizontal className="w-3.5 h-3.5" />
                  <span>Carousel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('grid')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    displayMode === 'grid'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grouped Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('comparison')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    displayMode === 'comparison'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Before vs After</span>
                </button>
              </div>

              {/* Group By Toggle */}
              {displayMode !== 'comparison' && (
                <div className="inline-flex items-center gap-1 bg-[#FAF8F4] p-1 rounded-full border border-[#EAE5DC]">
                  <span className="text-[11px] font-bold text-[#6B726E] px-2">Group:</span>
                  <button
                    type="button"
                    onClick={() => setGroupBy('task_phase')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                      groupBy === 'task_phase'
                        ? 'bg-black text-white'
                        : 'text-[#4B524E] hover:text-black'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>Task Phase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupBy('date')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                      groupBy === 'date'
                        ? 'bg-black text-white'
                        : 'text-[#4B524E] hover:text-black'
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    <span>Date</span>
                  </button>
                </div>
              )}
            </div>

            {/* Stage Filter Pills */}
            {displayMode !== 'comparison' && (
              <div className="flex items-center gap-1.5 flex-wrap text-xs">
                {(
                  [
                    { id: 'all', label: `All (${sitePhotos.length})` },
                    { id: 'Before', label: `Before (${beforePhotos.length})` },
                    { id: 'During', label: `During (${duringPhotos.length})` },
                    { id: 'After', label: `After (${afterPhotos.length})` },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPhaseFilter(pill.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      phaseFilter === pill.id
                        ? 'bg-black text-white'
                        : 'bg-[#F7F3EC] text-[#4B524E] hover:bg-[#EFE9DF] hover:text-black'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* =========================================================================
              VIEW 1: DEDICATED IMAGE CAROUSEL (WITH GROUP FILTER CHIPS & FILMSTRIP)
             ========================================================================= */}
          {displayMode === 'carousel' && (
        <div className="space-y-3.5">
          {/* Group Filter Chips (Task Phase or Date) */}
          {groupedSections.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedGroupKey('all');
                  setCarouselIndex(0);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedGroupKey === 'all'
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:text-black'
                }`}
              >
                All Groups ({stageFilteredPhotos.length})
              </button>
              {groupedSections.map((group) => (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => {
                    setSelectedGroupKey(group.key);
                    setCarouselIndex(0);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedGroupKey === group.key
                      ? 'bg-black text-white border-black'
                      : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:text-black'
                  }`}
                >
                  {group.label} ({group.items.length})
                </button>
              ))}
            </div>
          )}

          {carouselPhotos.length === 0 || visibleCarouselPhotos.length === 0 ? (
            <div className="p-8 sm:p-10 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-3">
              <ImageIcon className="w-10 h-10 text-[#9AA09C] mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#1E2522]">
                  No site photos uploaded for this view yet
                </h4>
                <p className="text-xs text-[#6B726E] max-w-md mx-auto">
                  Upload progress photos from the job site to organize them automatically by date and task phase.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (compact && onOpenUploadModal) {
                    onOpenUploadModal();
                  } else {
                    setShowUploadPanel(true);
                    fileInputRef.current?.click();
                  }
                }}
                className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload First Site Photo</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* 3-in-1 Carousel Header & Controls */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#4B524E] tabular-nums">
                  Showing {visibleCarouselPhotos.length} of {carouselPhotos.length} photos (3-in-1 Carousel)
                </span>
                {carouselPhotos.length > 3 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex(
                          (prev) => (prev - 1 + carouselPhotos.length) % carouselPhotos.length
                        )
                      }
                      aria-label="Previous 3-in-1 carousel slide"
                      className="px-2.5 py-1 rounded-full bg-[#FAF8F4] hover:bg-black hover:text-white border border-[#EAE5DC] text-[#1E2522] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex((prev) => (prev + 1) % carouselPhotos.length)
                      }
                      aria-label="Next 3-in-1 carousel slide"
                      className="px-2.5 py-1 rounded-full bg-[#FAF8F4] hover:bg-black hover:text-white border border-[#EAE5DC] text-[#1E2522] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* 3-in-1 Carousel Stage */}
              <div className="relative">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {visibleCarouselPhotos.map((cPhoto, slotIdx) => {
                    const actualIdx =
                      carouselPhotos.length <= 3
                        ? slotIdx
                        : (carouselIndex + slotIdx) % carouselPhotos.length;
                    const isMappedBefore = selectedBeforePhoto?.id === cPhoto.id;
                    const isMappedAfter = selectedAfterPhoto?.id === cPhoto.id;

                    return (
                      <div
                        key={`${cPhoto.id}-${slotIdx}`}
                        className="rounded-2xl overflow-hidden border border-[#EAE5DC] bg-white shadow-2xs flex flex-col group"
                      >
                        <div
                          className="relative aspect-4/3 bg-[#141716] cursor-pointer overflow-hidden"
                          onClick={() => setSelectedPhotoForLightbox(cPhoto)}
                        >
                          <img
                            src={cPhoto.url}
                            alt={cPhoto.title}
                            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-200"
                          />

                          {/* Top Badges */}
                          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="px-2 py-0.5 rounded-full bg-black/80 text-white text-[10px] font-bold">
                                {cPhoto.phase || 'During'}
                              </span>
                              {isMappedBefore && (
                                <span className="px-2 py-0.5 rounded-full bg-[#184B8C] text-white text-[10px] font-extrabold">
                                  BEFORE
                                </span>
                              )}
                              {isMappedAfter && (
                                <span className="px-2 py-0.5 rounded-full bg-[#17593A] text-white text-[10px] font-extrabold">
                                  AFTER
                                </span>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-mono font-bold tabular-nums">
                              {actualIdx + 1}/{carouselPhotos.length}
                            </span>
                          </div>

                          <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Maximize2 className="w-3.5 h-3.5" />
                          </span>
                        </div>

                        {/* Card Details + Before/After Map Buttons */}
                        <div className="p-3 bg-[#FAF8F4] border-t border-[#EAE5DC] space-y-2 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="text-xs font-extrabold text-[#1E2522] line-clamp-1" title={cPhoto.title}>
                              {cPhoto.title}
                            </h4>
                            <div className="text-[11px] text-[#6B726E] flex items-center gap-1.5 mt-0.5 truncate">
                              <span className="font-semibold text-[#143D2B] truncate">
                                {resolveTaskPhase(cPhoto)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums shrink-0">
                                {formatDisplayDate(resolvePhotoDate(cPhoto))}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-[#EAE5DC]">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSelectBeforePhoto(cPhoto)}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                                  isMappedBefore
                                    ? 'bg-[#184B8C] text-white border-[#184B8C]'
                                    : 'bg-white text-[#184B8C] border-[#D6E6F9] hover:bg-[#E9F2FC]'
                                }`}
                              >
                                {isMappedBefore ? 'Before ✓' : 'Set Before'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectAfterPhoto(cPhoto)}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                                  isMappedAfter
                                    ? 'bg-[#17593A] text-white border-[#17593A]'
                                    : 'bg-white text-[#17593A] border-[#CBE4D4] hover:bg-[#E9F4ED]'
                                }`}
                              >
                                {isMappedAfter ? 'After ✓' : 'Set After'}
                              </button>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <a
                                href={cPhoto.url}
                                download={cPhoto.fileName || 'SitePhoto.jpg'}
                                className="p-1 text-[#5C6661] hover:text-black"
                                title="Download photo"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              <EditActionButton
                                size="sm"
                                onClick={() => handleOpenEditPhoto(cPhoto)}
                                title="Edit photo details"
                              />
                              <DeleteActionButton
                                size="sm"
                                onClick={() => setDeleteConfirmPhoto(cPhoto)}
                                title="Delete photo"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Prev / Next Overlaid Arrow Buttons when > 3 photos */}
                {carouselPhotos.length > 3 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex(
                          (prev) => (prev - 1 + carouselPhotos.length) % carouselPhotos.length
                        )
                      }
                      aria-label="Previous slide"
                      className="hidden sm:flex absolute -left-3 top-1/3 -translate-y-1/2 w-8 h-8 rounded-full bg-black/80 hover:bg-black text-white items-center justify-center shadow-md cursor-pointer z-10"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex((prev) => (prev + 1) % carouselPhotos.length)
                      }
                      aria-label="Next slide"
                      className="hidden sm:flex absolute -right-3 top-1/3 -translate-y-1/2 w-8 h-8 rounded-full bg-black/80 hover:bg-black text-white items-center justify-center shadow-md cursor-pointer z-10"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnail Filmstrip */}
              {carouselPhotos.length > 3 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {carouselPhotos.map((photo, idx) => {
                    const isVisibleInWindow = visibleCarouselPhotos.some(
                      (vp) => vp.id === photo.id
                    );
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setCarouselIndex(idx)}
                        className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                          isVisibleInWindow
                            ? 'border-black ring-2 ring-black/15 scale-[1.02]'
                            : 'border-[#EAE5DC] opacity-70 hover:opacity-100'
                        }`}
                        title={`${photo.title} (${formatDisplayDate(resolvePhotoDate(photo))})`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-white text-[9px] font-mono">
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 2: COMPACT GALLERY GRID (5 IMAGES IN ONE ROW, GROUPED BY TASK PHASE OR DATE)
         ========================================================================= */}
      {displayMode === 'grid' && (
        <div className="space-y-4">
          {groupedSections.length === 0 ? (
            <div className="p-8 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-3">
              <ImageIcon className="w-10 h-10 text-[#9AA09C] mx-auto" />
              <h4 className="text-sm font-extrabold text-[#1E2522]">
                No photos match this filter
              </h4>
              <p className="text-xs text-[#6B726E]">
                Upload site photos or switch the filter to view all project phases.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (compact && onOpenUploadModal) {
                    onOpenUploadModal();
                  } else {
                    setShowUploadPanel(true);
                    fileInputRef.current?.click();
                  }
                }}
                className="px-4 py-2 rounded-full bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Site Photo</span>
              </button>
            </div>
          ) : (
            groupedSections.map((group) => (
              <div
                key={group.key}
                className="rounded-2xl border border-[#EAE5DC] bg-[#FAF8F4]/70 p-3.5 space-y-3"
              >
                {/* Group Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EAE5DC]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522] flex items-center justify-center shrink-0">
                      {groupBy === 'date' ? (
                        <Calendar className="w-3.5 h-3.5" />
                      ) : (
                        <Layers className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-extrabold text-[#1E2522] truncate">
                        {group.label}
                      </h4>
                      <span className="text-[10px] font-semibold text-[#6B726E] block">
                        {group.items.length} site photo{group.items.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickUploadToGroup(group.key)}
                    className="px-2.5 py-1 rounded-full bg-white hover:bg-black hover:text-white text-[#1E2522] border border-[#EAE5DC] text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Photo</span>
                  </button>
                </div>

                {/* Compact 5-Images-Per-Row Gallery Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {group.items.map((photo) => {
                    const photoPhase = photo.phase || 'During';
                    const isMappedBefore = selectedBeforePhoto?.id === photo.id;
                    const isMappedAfter = selectedAfterPhoto?.id === photo.id;
                    return (
                      <div
                        key={photo.id}
                        className="bg-white border border-[#EAE5DC] rounded-xl overflow-hidden shadow-2xs hover:shadow-sm transition-all group flex flex-col"
                      >
                        <div
                          className="relative aspect-4/3 bg-[#F1EDE5] cursor-pointer overflow-hidden"
                          onClick={() => setSelectedPhotoForLightbox(photo)}
                        >
                          <img
                            src={photo.url}
                            alt={photo.title}
                            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                          />

                          <div className="absolute top-1.5 left-1.5 flex items-center gap-1 flex-wrap">
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/80 text-white">
                              {photoPhase}
                            </span>
                            {isMappedBefore && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#184B8C] text-white">
                                B
                              </span>
                            )}
                            {isMappedAfter && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#17593A] text-white">
                                A
                              </span>
                            )}
                          </div>

                          <div className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Maximize2 className="w-3 h-3" />
                          </div>
                        </div>

                        <div className="p-2 space-y-1 flex-1 flex flex-col justify-between">
                          <div>
                            <h5 className="text-[11px] font-extrabold text-[#1E2522] line-clamp-1" title={photo.title}>
                              {photo.title}
                            </h5>
                            <span className="text-[10px] text-[#6B726E] tabular-nums block truncate">
                              {groupBy === 'date'
                                ? resolveTaskPhase(photo)
                                : formatDisplayDate(resolvePhotoDate(photo))}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#F1EDE5] text-[10px]">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSelectBeforePhoto(photo)}
                                title="Select as Before image"
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                  isMappedBefore
                                    ? 'bg-[#184B8C] text-white border-[#184B8C]'
                                    : 'bg-[#FAF8F4] text-[#184B8C] border-[#D6E6F9] hover:bg-[#E9F2FC]'
                                }`}
                              >
                                Before
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectAfterPhoto(photo)}
                                title="Select as After image"
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                  isMappedAfter
                                    ? 'bg-[#17593A] text-white border-[#17593A]'
                                    : 'bg-[#FAF8F4] text-[#17593A] border-[#CBE4D4] hover:bg-[#E9F4ED]'
                                }`}
                              >
                                After
                              </button>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <EditActionButton
                                size="sm"
                                onClick={() => handleOpenEditPhoto(photo)}
                                title="Edit photo details"
                              />
                              <DeleteActionButton
                                size="sm"
                                onClick={() => setDeleteConfirmPhoto(photo)}
                                title="Delete photo"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 3: BEFORE VS AFTER TRANSFORMATION SLIDER & VISUAL IMAGE MAPPING
         ========================================================================= */}
      {!compact && displayMode === 'comparison' && (
        <div className="bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#EAE5DC] pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#1E2522] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#143D2B]" />
                <span>Before vs. After Image Mapping &amp; Comparison</span>
              </h3>
              <p className="text-xs text-[#6B726E]">
                Select any uploaded photo below to map it as the Before or After image, then drag the slider to compare.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs flex-wrap">
              <HeaderStyleDropdown
                label="Before"
                icon={<ImageIcon className="w-3.5 h-3.5" />}
                title="Select Before Photo"
                value={selectedBeforePhoto?.id || ''}
                onChange={(val) => {
                  const found = sitePhotos.find((p) => p.id === val);
                  if (found) handleSelectBeforePhoto(found);
                }}
                options={sitePhotos.map((p) => ({
                  value: p.id,
                  label: `[${p.phase || 'During'}] ${p.title}`,
                }))}
                size="sm"
              />
              <HeaderStyleDropdown
                label="After"
                icon={<Sparkles className="w-3.5 h-3.5" />}
                title="Select After Photo"
                value={selectedAfterPhoto?.id || ''}
                onChange={(val) => {
                  const found = sitePhotos.find((p) => p.id === val);
                  if (found) handleSelectAfterPhoto(found);
                }}
                options={sitePhotos.map((p) => ({
                  value: p.id,
                  label: `[${p.phase || 'During'}] ${p.title}`,
                }))}
                size="sm"
              />
              <button
                type="button"
                onClick={handleSwapBeforeAfter}
                disabled={!selectedBeforePhoto || !selectedAfterPhoto}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-[#EFE9DF] border border-[#EAE5DC] text-[#1E2522] text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                title="Swap Before and After images"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Swap</span>
              </button>
            </div>
          </div>

          {/* Comparison Slider */}
          {selectedBeforePhoto && selectedAfterPhoto ? (
            <div className="space-y-3">
              <div className="relative aspect-16/10 max-h-[460px] w-full mx-auto rounded-2xl overflow-hidden select-none border border-[#EAE5DC] shadow-md">
                <img
                  src={selectedAfterPhoto.url}
                  alt="After landscape"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                />
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
                >
                  <img
                    src={selectedBeforePhoto.url}
                    alt="Before landscape"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute top-4 left-4 bg-[#184B8C]/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Before: {selectedBeforePhoto.title}
                  </div>
                </div>
                <div className="absolute top-4 right-4 bg-[#17593A]/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  After: {selectedAfterPhoto.title}
                </div>
                <div
                  className="absolute top-0 bottom-0 w-1 bg-white shadow-xl cursor-ew-resize flex items-center justify-center"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <div className="w-8 h-8 rounded-full bg-white text-black shadow-2xl flex items-center justify-center font-bold text-xs -ml-3.5 border-2 border-black">
                    <Sliders className="w-4 h-4 text-black" />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPosition}
                  onChange={(e) => setSliderPosition(Number(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                />
              </div>

              {/* Save Named Before/After Pair Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-xl border border-[#EAE5DC] p-2.5 text-xs">
                <input
                  type="text"
                  value={mappingLabel}
                  onChange={(e) => setMappingLabel(e.target.value)}
                  placeholder="Optional pair label (e.g. Front Lawn, Patio Stonework)..."
                  className="flex-1 py-1.5 px-3 rounded-lg bg-[#FAF8F4] border border-[#EAE5DC] text-[#1E2522] text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveBeforeAfterMapping}
                  className="px-3.5 py-1.5 rounded-full bg-[#143D2B] hover:bg-black text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Before &amp; After Pair</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-[#6B726E] bg-white rounded-xl border border-dashed border-[#DFD8CC]">
              Upload at least two site photos and select a Before image and an After image below to compare.
            </div>
          )}

          {/* Saved Before / After Mappings */}
          {savedMappings.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                Saved Before &amp; After Pairs ({savedMappings.length})
              </span>
              <div className="flex flex-wrap gap-2">
                {savedMappings.map((m) => {
                  const isActivePair =
                    selectedBeforePhoto?.id === m.beforePhotoId &&
                    selectedAfterPhoto?.id === m.afterPhotoId;
                  return (
                    <div
                      key={m.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold transition-colors ${
                        isActivePair
                          ? 'bg-black text-white border-black'
                          : 'bg-white text-[#1E2522] border-[#EAE5DC]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadSavedMapping(m)}
                        className="cursor-pointer hover:underline"
                      >
                        {m.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedMapping(m.id)}
                        title="Remove saved pair"
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Visual 5-per-row Image Mapper: Select any photo as Before or After */}
          {sitePhotos.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[#EAE5DC]">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-[#1E2522]">
                  Select Images to Map Before &amp; After ({sitePhotos.length} photos)
                </span>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-[#E9F2FC] text-[#184B8C] border border-[#D6E6F9]">
                    Before: {selectedBeforePhoto?.title || 'None'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4]">
                    After: {selectedAfterPhoto?.title || 'None'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {sitePhotos.map((photo) => {
                  const isBefore = selectedBeforePhoto?.id === photo.id;
                  const isAfter = selectedAfterPhoto?.id === photo.id;
                  return (
                    <div
                      key={photo.id}
                      className={`rounded-xl border bg-white overflow-hidden transition-all ${
                        isBefore
                          ? 'border-[#184B8C] ring-2 ring-[#184B8C]/20'
                          : isAfter
                          ? 'border-[#17593A] ring-2 ring-[#17593A]/20'
                          : 'border-[#EAE5DC]'
                      }`}
                    >
                      <div className="relative aspect-4/3 bg-[#F1EDE5]">
                        <img
                          src={photo.url}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded-full bg-black/75 text-white text-[9px] font-bold">
                            {photo.phase || 'During'}
                          </span>
                          {isBefore && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#184B8C] text-white text-[9px] font-extrabold">
                              BEFORE
                            </span>
                          )}
                          {isAfter && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#17593A] text-white text-[9px] font-extrabold">
                              AFTER
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-2 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#1E2522] line-clamp-1" title={photo.title}>
                          {photo.title}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => handleSelectBeforePhoto(photo)}
                            className={`py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                              isBefore
                                ? 'bg-[#184B8C] text-white border-[#184B8C]'
                                : 'bg-[#FAF8F4] text-[#184B8C] border-[#D6E6F9] hover:bg-[#E9F2FC]'
                            }`}
                          >
                            {isBefore ? 'Before ✓' : 'Select Before'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectAfterPhoto(photo)}
                            className={`py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                              isAfter
                                ? 'bg-[#17593A] text-white border-[#17593A]'
                                : 'bg-[#FAF8F4] text-[#17593A] border-[#CBE4D4] hover:bg-[#E9F4ED]'
                            }`}
                          >
                            {isAfter ? 'After ✓' : 'Select After'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}

      {/* Lightbox Carousel Adaptive Modal */}
      {selectedPhotoForLightbox && (
        <AdaptiveModalShell
          isOpen={!!selectedPhotoForLightbox}
          onClose={() => setSelectedPhotoForLightbox(null)}
          title={selectedPhotoForLightbox.title}
          subtitle={`${formatDisplayDate(resolvePhotoDate(selectedPhotoForLightbox))} • ${resolveTaskPhase(selectedPhotoForLightbox)} • ${selectedPhotoForLightbox.uploadedBy || 'Site Lead'}`}
          badge={
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black text-white">
              {selectedPhotoForLightbox.phase || 'Site Photo'}
            </span>
          }
          icon={<ImageIcon className="w-5 h-5 text-[#1E2522]" />}
          defaultMode="popup"
          defaultSize="extend"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2">
                {carouselPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepLightbox(-1)}
                      className="px-3.5 py-2 rounded-full bg-[#FAF8F4] hover:bg-[#EFE9DF] border border-[#EAE5DC] text-xs font-bold text-[#1E2522] flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => stepLightbox(1)}
                      className="px-3.5 py-2 rounded-full bg-[#FAF8F4] hover:bg-[#EFE9DF] border border-[#EAE5DC] text-xs font-bold text-[#1E2522] flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 justify-end flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPhotoForLightbox;
                    setSelectedPhotoForLightbox(null);
                    handleOpenEditPhoto(target);
                  }}
                  className="px-4 py-2 rounded-full font-bold text-xs text-[#1E2522] bg-[#FAF8F4] hover:bg-[#EFE9DF] border border-[#EAE5DC] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Caption</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPhotoForLightbox(null)}
                  className="px-4 py-2 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] cursor-pointer"
                >
                  Close
                </button>
                <a
                  href={selectedPhotoForLightbox.url}
                  download={selectedPhotoForLightbox.fileName || 'SitePhoto.jpg'}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-black hover:bg-[#1E1E1E] text-white rounded-full font-bold text-xs shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save Photo</span>
                </a>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center justify-center bg-black/95 p-3 rounded-2xl overflow-hidden max-h-[65vh]">
              <img
                src={selectedPhotoForLightbox.url}
                alt={selectedPhotoForLightbox.title}
                className="max-h-[60vh] w-auto object-contain mx-auto rounded-lg shadow-lg"
              />
            </div>
            <div className="p-3.5 bg-[#FAF8F4] rounded-xl border border-[#EAE5DC] text-xs space-y-1.5">
              <div>
                <span className="text-[11px] font-bold text-[#6B726E] block">
                  Descriptive Caption
                </span>
                <p className="text-[#1E2522] font-bold">{selectedPhotoForLightbox.title}</p>
              </div>
              {selectedPhotoForLightbox.notes && (
                <div className="pt-1 border-t border-[#EAE5DC]">
                  <span className="text-[11px] font-bold text-[#6B726E] block">
                    Site Documentation Notes
                  </span>
                  <p className="text-[#4B524E] font-medium">{selectedPhotoForLightbox.notes}</p>
                </div>
              )}
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* Edit Photo Details Modal */}
      {editingPhoto && (
        <AdaptiveModalShell
          isOpen={!!editingPhoto}
          onClose={() => setEditingPhoto(null)}
          title="Edit Site Photo Details"
          subtitle="Update caption, capture date, task phase, and notes"
          icon={<Pencil className="w-5 h-5 text-[#1E2522]" />}
          defaultMode="popup"
          popupWidth="max-w-lg"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-site-photo-form"
                className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm text-center cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Photo Details</span>
              </button>
            </div>
          }
        >
          <form id="edit-site-photo-form" onSubmit={handleSaveEditPhoto} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Photo Title / Caption *</label>
              <input
                type="text"
                required
                value={editPhotoTitle}
                onChange={(e) => setEditPhotoTitle(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:border-black"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#1E2522] block mb-1">Capture Date</label>
                <input
                  type="date"
                  value={editPhotoDate}
                  onChange={(e) => setEditPhotoDate(e.target.value)}
                  className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                />
              </div>
              <div>
                <label className="font-bold text-[#1E2522] block mb-1">Construction Stage</label>
                <select
                  value={editPhotoPhase}
                  onChange={(e) => setEditPhotoPhase(e.target.value as PhaseType)}
                  className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                >
                  <option value="Before">Before (Site Survey)</option>
                  <option value="During">During (Execution)</option>
                  <option value="After">After (Handover)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#1E2522] block mb-1">Task Phase</label>
                <select
                  value={editPhotoTaskPhase}
                  onChange={(e) => setEditPhotoTaskPhase(e.target.value)}
                  className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                >
                  {TASK_PHASE_OPTIONS.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-[#1E2522] block mb-1">Uploaded By</label>
                <input
                  type="text"
                  value={editPhotoUploadedBy}
                  onChange={(e) => setEditPhotoUploadedBy(e.target.value)}
                  className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Observation Notes</label>
              <textarea
                rows={3}
                value={editPhotoNotes}
                onChange={(e) => setEditPhotoNotes(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:border-black"
              />
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* Delete Photo Confirmation Modal */}
      {deleteConfirmPhoto && (
        <AdaptiveModalShell
          isOpen={!!deleteConfirmPhoto}
          onClose={() => setDeleteConfirmPhoto(null)}
          title="Delete Site Photo"
          subtitle="Are you sure you want to remove this photo from the gallery?"
          icon={<Trash2 className="w-5 h-5 text-rose-700" />}
          defaultMode="popup"
          popupWidth="max-w-md"
        >
          <div className="space-y-4 text-xs text-neutral-600">
            <p>
              This will permanently delete <strong>&ldquo;{deleteConfirmPhoto.title}&rdquo;</strong> (
              {resolveTaskPhase(deleteConfirmPhoto)}) from the project gallery.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmPhoto(null)}
                className="px-4 py-2 rounded-full font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProjectDocument(project.id, deleteConfirmPhoto.id);
                  if (selectedPhotoForLightbox?.id === deleteConfirmPhoto.id) {
                    setSelectedPhotoForLightbox(null);
                  }
                  setDeleteConfirmPhoto(null);
                }}
                className="px-5 py-2 rounded-full font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
