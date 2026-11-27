import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
  MapMouseEvent,
} from '@vis.gl/react-google-maps';
import {
  LandscapingProject,
  SiteLocationAttachment,
  SiteLocationShareRecord,
  CompanyResource,
  ResourceAssignment,
} from '../../types/landscaping';
import { AdaptiveModalShell } from './AdaptiveModalShell';
import {
  MapPin,
  Search,
  Navigation,
  Crosshair,
  Share2,
  Copy,
  Check,
  MessageSquare,
  Phone,
  UserCheck,
  Users,
  Truck,
  ExternalLink,
  Loader2,
  Sparkles,
  Trash2,
  FilePlus2,
  AlertCircle,
  Clock,
  Send,
} from 'lucide-react';

interface SiteLocationMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  companyResources: CompanyResource[];
  resourceAssignments: ResourceAssignment[];
  initialFocusTab?: 'pin' | 'share';
  onSaveAttachment: (
    attachment: SiteLocationAttachment,
    options?: { alsoSaveToDocuments?: boolean }
  ) => void;
  onRemoveAttachment?: () => void;
  onRecordShare?: (
    attachment: SiteLocationAttachment,
    shareRecord: SiteLocationShareRecord
  ) => void;
}

interface ShareRecipientOption {
  id: string;
  name: string;
  role: string;
  type: SiteLocationShareRecord['recipientType'];
  phone: string;
  isAssignedToProject?: boolean;
}

const DEFAULT_VIEWPORT_CENTER = { lat: 9.9252, lng: 78.1198 };

function buildGoogleMapsShareUrl(lat: number, lng: number, placeId?: string, googleMapsURI?: string): string {
  if (googleMapsURI && googleMapsURI.startsWith('http')) {
    return googleMapsURI;
  }
  const base = `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
  return placeId ? `${base}&query_place_id=${encodeURIComponent(placeId)}` : base;
}

function isQuotaErrorLike(err: unknown): boolean {
  if (!err) return false;
  const text =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? err.message
      : JSON.stringify(err);
  const upper = text.toUpperCase();
  return (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('QUOTA') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('429')
  );
}

interface PlacesSearchBarProps {
  initialQuery: string;
  onPlaceSelected: (result: {
    lat: number;
    lng: number;
    formattedAddress: string;
    placeName?: string;
    placeId?: string;
    mapsUrl: string;
    viewport?: google.maps.LatLngBounds | google.maps.LatLngBoundsLiteral | null;
  }) => void;
  onLookupAddress: (addressText: string) => void;
  isGeocoding: boolean;
}

const PlacesSearchBar: React.FC<PlacesSearchBarProps> = ({
  initialQuery,
  onPlaceSelected,
  onLookupAddress,
  isGeocoding,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!placesLib || !showDropdown) return;
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const response = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
        });
        if (!cancelled) {
          setSuggestions(response?.suggestions || []);
        }
      } catch (err) {
        if (isQuotaErrorLike(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, placesLib, showDropdown]);

  const handleSelectSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;
    setShowDropdown(false);
    setSuggestions([]);

    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location', 'viewport', 'id', 'googleMapsURI'],
      });
      sessionTokenRef.current = null;

      if (!place.location) return;
      const lat = place.location.lat();
      const lng = place.location.lng();
      const formattedAddress = place.formattedAddress || prediction.text?.text || query;
      const placeName = typeof place.displayName === 'string' ? place.displayName : undefined;
      const placeId = place.id || undefined;
      const mapsUrl = buildGoogleMapsShareUrl(lat, lng, placeId, place.googleMapsURI || undefined);

      setQuery(formattedAddress);

      if (map) {
        if (place.viewport) {
          map.fitBounds(place.viewport);
        } else {
          map.panTo({ lat, lng });
          map.setZoom(17);
        }
      }

      onPlaceSelected({
        lat,
        lng,
        formattedAddress,
        placeName,
        placeId,
        mapsUrl,
        viewport: place.viewport || null,
      });
    } catch (err) {
      sessionTokenRef.current = null;
      if (isQuotaErrorLike(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    }
  };

  return (
    <div className="relative">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setShowDropdown(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                setShowDropdown(false);
                onLookupAddress(query);
              }
            }}
            placeholder="Search street, landmark, layout, or site address..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white text-xs sm:text-sm font-semibold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
          />
          {isSearching && (
            <Loader2 className="w-4 h-4 text-[#143D2B] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setShowDropdown(false);
            onLookupAddress(query);
          }}
          disabled={isGeocoding || !query.trim()}
          className="px-4 py-2.5 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
        >
          {isGeocoding ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Navigation className="w-3.5 h-3.5" />
          )}
          <span>Find Address</span>
        </button>
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-[#EAE5DC] rounded-2xl shadow-xl overflow-hidden max-h-60 overflow-y-auto">
          {suggestions.map((suggestion, idx) => {
            const label = suggestion.placePrediction?.text?.text || 'Unnamed place';
            return (
              <button
                key={`${suggestion.placePrediction?.placeId || idx}`}
                type="button"
                onClick={() => handleSelectSuggestion(suggestion)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF8F4] border-b last:border-b-0 border-[#F1EDE5] flex items-start gap-2.5 cursor-pointer transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#143D2B] shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-[#1E2522] leading-snug">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface MapCameraSyncProps {
  center: { lat: number; lng: number } | null;
  zoomToken: number;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({ center, zoomToken }) => {
  const map = useMap();
  useEffect(() => {
    if (!map || !center) return;
    map.panTo(center);
    if ((map.getZoom() || 12) < 15) {
      map.setZoom(17);
    }
  }, [map, center?.lat, center?.lng, zoomToken]);
  return null;
};

export const SiteLocationMapModal: React.FC<SiteLocationMapModalProps> = ({
  isOpen,
  onClose,
  project,
  companyResources,
  resourceAssignments,
  initialFocusTab = 'pin',
  onSaveAttachment,
  onRemoveAttachment,
  onRecordShare,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const existingAttachment = project.siteLocationAttachment;

  const siteAddressSeed = useMemo(() => {
    const c = project.step1Enquiry;
    return [c.siteAddress, c.landmark, c.city, c.pincode]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .join(', ');
  }, [project.step1Enquiry]);

  const [pinnedCoords, setPinnedCoords] = useState<{ lat: number; lng: number } | null>(
    existingAttachment ? { lat: existingAttachment.lat, lng: existingAttachment.lng } : null
  );
  const [formattedAddress, setFormattedAddress] = useState<string>(
    existingAttachment?.formattedAddress || siteAddressSeed
  );
  const [placeName, setPlaceName] = useState<string>(existingAttachment?.placeName || '');
  const [placeId, setPlaceId] = useState<string>(existingAttachment?.placeId || '');
  const [mapsUrl, setMapsUrl] = useState<string>(existingAttachment?.mapsUrl || '');
  const [pinNotes, setPinNotes] = useState<string>(
    existingAttachment?.pinNotes || project.step1Enquiry.landmark || ''
  );
  const [sharedWith, setSharedWith] = useState<SiteLocationShareRecord[]>(
    existingAttachment?.sharedWith || []
  );
  const [alsoSaveToDocuments, setAlsoSaveToDocuments] = useState<boolean>(true);
  const [zoomToken, setZoomToken] = useState<number>(0);

  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: 'info' | 'success' | 'warning';
  } | null>(null);

  // Share Panel State
  const [recipientFilter, setRecipientFilter] = useState<'all' | 'supervisor' | 'crew' | 'equipment'>('all');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('');
  const [customRecipientName, setCustomRecipientName] = useState<string>('');
  const [customRecipientPhone, setCustomRecipientPhone] = useState<string>('');
  const [shareNote, setShareNote] = useState<string>(
    `Site Gate / Pin ready for ${project.title}. Follow Google Maps pin below.`
  );
  const [copiedType, setCopiedType] = useState<'link' | 'message' | null>(null);

  const autoGeocodedRef = useRef(false);

  // Sync state when modal opens for a project
  useEffect(() => {
    if (!isOpen) {
      autoGeocodedRef.current = false;
      return;
    }
    const current = project.siteLocationAttachment;
    setPinnedCoords(current ? { lat: current.lat, lng: current.lng } : null);
    setFormattedAddress(current?.formattedAddress || siteAddressSeed);
    setPlaceName(current?.placeName || '');
    setPlaceId(current?.placeId || '');
    setMapsUrl(current?.mapsUrl || '');
    setPinNotes(current?.pinNotes || project.step1Enquiry.landmark || '');
    setSharedWith(current?.sharedWith || []);
    setStatusMessage(null);
  }, [isOpen, project.id]);

  // Build available Supervisor + Resource Recipients
  const recipientOptions = useMemo<ShareRecipientOption[]>(() => {
    const list: ShareRecipientOption[] = [];
    const seen = new Set<string>();

    const supName = project.step4Planning?.supervisorName?.trim();
    const supPhone = project.step4Planning?.supervisorPhone?.trim();
    if (supName) {
      const matchedSup = companyResources.find(
        (r) => r.name.toLowerCase() === supName.toLowerCase()
      );
      const id = `supervisor-${supName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      seen.add(supName.toLowerCase());
      list.push({
        id,
        name: supName,
        role: 'Assigned Project Supervisor',
        type: 'Supervisor',
        phone: supPhone || matchedSup?.phoneOrPlate || '',
        isAssignedToProject: true,
      });
    }

    const assignedIds = new Set(
      resourceAssignments
        .filter((a) => a.projectId === project.id)
        .map((a) => a.resourceId)
    );

    companyResources
      .filter((r) => r.status !== 'on_leave')
      .forEach((res) => {
        if (seen.has(res.name.toLowerCase())) return;
        seen.add(res.name.toLowerCase());
        const isSupervisorRole =
          res.roleOrModel.toLowerCase().includes('supervisor') ||
          res.category.toLowerCase().includes('supervision');
        list.push({
          id: res.id,
          name: res.name,
          role: res.roleOrModel || res.category,
          type:
            res.type === 'heavy_equipment'
              ? 'Equipment / Driver'
              : isSupervisorRole
              ? 'Supervisor'
              : 'Team Member',
          phone: res.type === 'team_member' ? res.phoneOrPlate || '' : '',
          isAssignedToProject: assignedIds.has(res.id),
        });
      });

    return list;
  }, [project.id, project.step4Planning, companyResources, resourceAssignments]);

  // Select default recipient on open
  useEffect(() => {
    if (!isOpen) return;
    if (recipientOptions.length > 0 && !selectedRecipientId) {
      const preferred =
        recipientOptions.find((r) => r.type === 'Supervisor') ||
        recipientOptions.find((r) => r.isAssignedToProject) ||
        recipientOptions[0];
      setSelectedRecipientId(preferred.id);
    } else if (recipientOptions.length === 0 && !selectedRecipientId) {
      setSelectedRecipientId('custom');
    }
  }, [isOpen, recipientOptions, selectedRecipientId]);

  const activeRecipient = useMemo(() => {
    if (selectedRecipientId === 'custom') {
      return {
        id: 'custom',
        name: customRecipientName.trim() || 'Field Resource',
        role: 'Custom Recipient / Driver',
        type: 'Custom Resource' as const,
        phone: customRecipientPhone.trim(),
      };
    }
    return (
      recipientOptions.find((r) => r.id === selectedRecipientId) || {
        id: 'custom',
        name: customRecipientName.trim() || 'Project Supervisor',
        role: 'Field Contact',
        type: 'Custom Resource' as const,
        phone: customRecipientPhone.trim(),
      }
    );
  }, [selectedRecipientId, recipientOptions, customRecipientName, customRecipientPhone]);

  const filteredRecipients = useMemo(() => {
    return recipientOptions.filter((r) => {
      if (recipientFilter === 'supervisor') return r.type === 'Supervisor';
      if (recipientFilter === 'crew') return r.type === 'Team Member';
      if (recipientFilter === 'equipment') return r.type === 'Equipment / Driver';
      return true;
    });
  }, [recipientOptions, recipientFilter]);

  const callGeocodeProxy = async (payload: { address?: string; lat?: number; lng?: number }) => {
    setIsGeocoding(true);
    try {
      const res = await fetch('/api/maps/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);

      if (
        res.status === 429 ||
        data?.status === 'OVER_QUERY_LIMIT' ||
        data?.status === 'RESOURCE_EXHAUSTED'
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setStatusMessage({
          text: 'Google Maps daily quota reached. Please verify quota or try again later.',
          tone: 'warning',
        });
        return null;
      }

      if (!res.ok) {
        setStatusMessage({
          text: data?.error || 'Could not look up that address. Try clicking directly on the map.',
          tone: 'warning',
        });
        return null;
      }

      if (data?.status === 'ZERO_RESULTS' || !Array.isArray(data?.results) || data.results.length === 0) {
        setStatusMessage({
          text: 'No exact match found for that address. Search a nearby landmark or click the map to drop the pin.',
          tone: 'info',
        });
        return null;
      }

      return data.results[0] as {
        formattedAddress: string;
        placeId: string;
        lat: number;
        lng: number;
      };
    } catch {
      setStatusMessage({
        text: 'Network error while resolving location. You can still drop a pin directly on the map.',
        tone: 'warning',
      });
      return null;
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleLookupAddress = async (addressText: string) => {
    const target = addressText.trim();
    if (!target) return;
    const match = await callGeocodeProxy({ address: target });
    if (!match) return;
    setPinnedCoords({ lat: match.lat, lng: match.lng });
    setFormattedAddress(match.formattedAddress || target);
    setPlaceId(match.placeId || '');
    setMapsUrl(buildGoogleMapsShareUrl(match.lat, match.lng, match.placeId));
    setZoomToken((n) => n + 1);
    setStatusMessage({
      text: 'Address located. Drag the marker or click anywhere to refine the exact site entrance.',
      tone: 'success',
    });
  };

  // Initial auto-lookup if no attachment yet and site address is available
  useEffect(() => {
    if (!isOpen || existingAttachment || autoGeocodedRef.current || !siteAddressSeed || !apiKey) {
      return;
    }
    autoGeocodedRef.current = true;
    handleLookupAddress(siteAddressSeed);
  }, [isOpen, existingAttachment, siteAddressSeed, apiKey]);

  const handlePinMoved = async (lat: number, lng: number) => {
    setPinnedCoords({ lat, lng });
    setMapsUrl(buildGoogleMapsShareUrl(lat, lng));
    const rev = await callGeocodeProxy({ lat, lng });
    if (rev) {
      setFormattedAddress(rev.formattedAddress || `${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      setPlaceId(rev.placeId || '');
      setMapsUrl(buildGoogleMapsShareUrl(lat, lng, rev.placeId));
    }
    setStatusMessage({
      text: 'Pin position updated. Ready to save and share.',
      tone: 'success',
    });
  };

  const handleMapClick = (e: MapMouseEvent) => {
    const latLng = e.detail?.latLng;
    if (!latLng) return;
    handlePinMoved(latLng.lat, latLng.lng);
  };

  const handleMarkerDragEnd = (e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    handlePinMoved(e.latLng.lat(), e.latLng.lng());
  };

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusMessage({
        text: 'GPS geolocation is not supported in this browser.',
        tone: 'warning',
      });
      return;
    }
    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setIsLocatingGps(false);
        const { latitude, longitude } = pos.coords;
        setZoomToken((n) => n + 1);
        await handlePinMoved(latitude, longitude);
      },
      () => {
        setIsLocatingGps(false);
        setStatusMessage({
          text: 'Location access denied or unavailable. Search an address or click the map instead.',
          tone: 'warning',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const buildCurrentAttachmentObject = (
    nextSharedWith: SiteLocationShareRecord[] = sharedWith
  ): SiteLocationAttachment | null => {
    if (!pinnedCoords) return null;
    const finalUrl =
      mapsUrl || buildGoogleMapsShareUrl(pinnedCoords.lat, pinnedCoords.lng, placeId || undefined);
    return {
      lat: Number(pinnedCoords.lat.toFixed(6)),
      lng: Number(pinnedCoords.lng.toFixed(6)),
      formattedAddress:
        formattedAddress.trim() ||
        siteAddressSeed ||
        `${pinnedCoords.lat.toFixed(6)}, ${pinnedCoords.lng.toFixed(6)}`,
      placeId: placeId || undefined,
      placeName: placeName || undefined,
      mapsUrl: finalUrl,
      pinNotes: pinNotes.trim() || undefined,
      attachedAt: existingAttachment?.attachedAt || new Date().toISOString(),
      attachedBy: existingAttachment?.attachedBy || 'Account Lead',
      sharedWith: nextSharedWith,
    };
  };

  const effectiveShareUrl = useMemo(() => {
    if (!pinnedCoords) return '';
    return mapsUrl || buildGoogleMapsShareUrl(pinnedCoords.lat, pinnedCoords.lng, placeId || undefined);
  }, [pinnedCoords, mapsUrl, placeId]);

  const shareMessageText = useMemo(() => {
    if (!pinnedCoords) return '';
    const code = project.convertedProjectId || project.enquiryId || project.code;
    const lines = [
      `📍 *Site Location: ${project.title}* (${code})`,
      `Client: ${project.step1Enquiry.clientName} (${project.step1Enquiry.phone})`,
      `Address: ${formattedAddress || siteAddressSeed}`,
      pinNotes.trim() ? `Landmark / Gate Note: ${pinNotes.trim()}` : '',
      shareNote.trim() ? `Dispatch Note: ${shareNote.trim()}` : '',
      `GPS: ${pinnedCoords.lat.toFixed(6)}, ${pinnedCoords.lng.toFixed(6)}`,
      `Google Maps: ${effectiveShareUrl}`,
    ].filter(Boolean);
    return lines.join('\n');
  }, [
    pinnedCoords,
    project.title,
    project.convertedProjectId,
    project.enquiryId,
    project.code,
    project.step1Enquiry.clientName,
    project.step1Enquiry.phone,
    formattedAddress,
    siteAddressSeed,
    pinNotes,
    shareNote,
    effectiveShareUrl,
  ]);

  const recordShareEvent = (channel: SiteLocationShareRecord['channel']) => {
    const currentAttachment = buildCurrentAttachmentObject();
    if (!currentAttachment) return;

    const entry: SiteLocationShareRecord = {
      id: `loc-share-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipientName: activeRecipient.name,
      recipientRole: activeRecipient.role,
      recipientType: activeRecipient.type,
      phone: activeRecipient.phone || undefined,
      channel,
      sharedAt: new Date().toISOString(),
      note: shareNote.trim() || undefined,
    };

    const nextHistory = [entry, ...sharedWith];
    setSharedWith(nextHistory);

    const updatedAttachment = buildCurrentAttachmentObject(nextHistory);
    if (updatedAttachment) {
      if (onRecordShare) {
        onRecordShare(updatedAttachment, entry);
      } else {
        onSaveAttachment(updatedAttachment, { alsoSaveToDocuments });
      }
    }
  };

  const handleCopy = async (kind: 'link' | 'message') => {
    const text = kind === 'link' ? effectiveShareUrl : shareMessageText;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 2000);
      recordShareEvent('Copy Link');
      setStatusMessage({
        text: `${kind === 'link' ? 'Google Maps link' : 'Dispatch message'} copied & logged for ${activeRecipient.name}.`,
        tone: 'success',
      });
    } catch {
      setStatusMessage({
        text: 'Clipboard access unavailable in this browser.',
        tone: 'warning',
      });
    }
  };

  const handleWebShare = async () => {
    if (!pinnedCoords || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      return;
    }
    try {
      await navigator.share({
        title: `Site Location: ${project.title}`,
        text: shareMessageText,
        url: effectiveShareUrl,
      });
      recordShareEvent('Web Share');
      setStatusMessage({
        text: `Shared site pin with ${activeRecipient.name}.`,
        tone: 'success',
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleSaveAndClose = () => {
    const attachment = buildCurrentAttachmentObject();
    if (!attachment) return;
    onSaveAttachment(attachment, { alsoSaveToDocuments });
    onClose();
  };

  const cleanRecipientDigits = (activeRecipient.phone || '').replace(/[^0-9]/g, '');
  const whatsAppHref = cleanRecipientDigits
    ? `https://wa.me/${cleanRecipientDigits}?text=${encodeURIComponent(shareMessageText)}`
    : `https://wa.me/?text=${encodeURIComponent(shareMessageText)}`;
  const smsHref = cleanRecipientDigits
    ? `sms:${cleanRecipientDigits}?body=${encodeURIComponent(shareMessageText)}`
    : `sms:?body=${encodeURIComponent(shareMessageText)}`;

  const sideSharePanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAE5DC]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center">
            <Share2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#1E2522]">
              Share to Supervisor or Resource
            </h3>
            <p className="text-[11px] text-[#6B726E]">
              Dispatch verified Maps pin to field team or drivers
            </p>
          </div>
        </div>
      </div>

      {/* Filter Pills (standard clean tabs) */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'all', label: 'All Resources' },
          { key: 'supervisor', label: 'Supervisors' },
          { key: 'crew', label: 'Field Crew' },
          { key: 'equipment', label: 'Drivers / Equip' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setRecipientFilter(tab.key as any)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              recipientFilter === tab.key
                ? 'bg-[#161918] text-white'
                : 'bg-white border border-[#EAE5DC] text-[#5C6661] hover:bg-[#F5F2EB]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Recipient Picker */}
      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
        {filteredRecipients.map((rec) => {
          const isSelected = selectedRecipientId === rec.id;
          return (
            <button
              key={rec.id}
              type="button"
              onClick={() => setSelectedRecipientId(rec.id)}
              className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                isSelected
                  ? 'bg-[#E9F4ED] border-[#143D2B] shadow-2xs'
                  : 'bg-white border-[#EAE5DC] hover:border-[#CFC8BA]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    rec.type === 'Supervisor'
                      ? 'bg-[#143D2B] text-white'
                      : rec.type === 'Equipment / Driver'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-[#F5F2EB] text-[#1E2522]'
                  }`}
                >
                  {rec.type === 'Supervisor' ? (
                    <UserCheck className="w-3.5 h-3.5" />
                  ) : rec.type === 'Equipment / Driver' ? (
                    <Truck className="w-3.5 h-3.5" />
                  ) : (
                    <Users className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-[#1E2522] truncate">
                      {rec.name}
                    </span>
                    {rec.isAssignedToProject && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#143D2B] text-white">
                        Assigned
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B726E] truncate">
                    {rec.role}
                    {rec.phone ? ` · ${rec.phone}` : ''}
                  </p>
                </div>
              </div>
              {isSelected && <Check className="w-4 h-4 text-[#143D2B] shrink-0" />}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSelectedRecipientId('custom')}
          className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
            selectedRecipientId === 'custom'
              ? 'bg-[#E9F4ED] border-[#143D2B]'
              : 'bg-white border-dashed border-[#CFC8BA] hover:border-[#143D2B]'
          }`}
        >
          <span className="text-xs font-bold text-[#143D2B]">
            + Enter Custom Supervisor / Driver Contact
          </span>
          {selectedRecipientId === 'custom' && <Check className="w-4 h-4 text-[#143D2B]" />}
        </button>
      </div>

      {selectedRecipientId === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-white border border-[#EAE5DC]">
          <div>
            <label className="text-[10px] font-bold uppercase text-[#6B726E] block mb-1">
              Recipient Name
            </label>
            <input
              type="text"
              value={customRecipientName}
              onChange={(e) => setCustomRecipientName(e.target.value)}
              placeholder="e.g. Suresh (Driver)"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE5DC] text-xs font-semibold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-[#6B726E] block mb-1">
              WhatsApp / Mobile
            </label>
            <input
              type="tel"
              value={customRecipientPhone}
              onChange={(e) => setCustomRecipientPhone(e.target.value)}
              placeholder="+91 98..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE5DC] text-xs font-mono font-semibold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>
        </div>
      )}

      {/* Optional Dispatch Note */}
      <div>
        <label className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block mb-1">
          Instructions for {activeRecipient.name}
        </label>
        <textarea
          rows={2}
          value={shareNote}
          onChange={(e) => setShareNote(e.target.value)}
          placeholder="e.g. Enter via East Service Gate, call supervisor 15 mins prior..."
          className="w-full px-3 py-2 rounded-xl border border-[#EAE5DC] bg-white text-xs font-medium text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B] resize-none"
        />
      </div>

      {/* Share Action Buttons */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <a
            href={pinnedCoords ? whatsAppHref : '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!pinnedCoords) {
                e.preventDefault();
                return;
              }
              recordShareEvent('WhatsApp');
            }}
            aria-disabled={!pinnedCoords}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              pinnedCoords
                ? 'bg-[#143D2B] hover:bg-[#1B5139] text-white'
                : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Send WhatsApp</span>
          </a>

          <a
            href={pinnedCoords ? smsHref : '#'}
            onClick={(e) => {
              if (!pinnedCoords) {
                e.preventDefault();
                return;
              }
              recordShareEvent('SMS');
            }}
            aria-disabled={!pinnedCoords}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              pinnedCoords
                ? 'bg-white border border-[#EAE5DC] hover:bg-[#F5F2EB] text-[#1E2522]'
                : 'bg-neutral-100 border border-neutral-200 text-neutral-400 cursor-not-allowed'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Send SMS</span>
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!pinnedCoords}
            onClick={() => handleCopy('link')}
            className="px-3 py-2 rounded-xl bg-white border border-[#EAE5DC] hover:bg-[#F5F2EB] disabled:opacity-50 text-[#1E2522] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            {copiedType === 'link' ? (
              <Check className="w-3.5 h-3.5 text-[#17593A]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedType === 'link' ? 'Link Copied' : 'Copy Maps Link'}</span>
          </button>

          <button
            type="button"
            disabled={!pinnedCoords}
            onClick={() => handleCopy('message')}
            className="px-3 py-2 rounded-xl bg-white border border-[#EAE5DC] hover:bg-[#F5F2EB] disabled:opacity-50 text-[#1E2522] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            {copiedType === 'message' ? (
              <Check className="w-3.5 h-3.5 text-[#17593A]" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{copiedType === 'message' ? 'Copied Dispatch' : 'Copy Dispatch'}</span>
          </button>
        </div>

        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            disabled={!pinnedCoords}
            onClick={handleWebShare}
            className="w-full px-3 py-2 rounded-xl bg-[#E9F4ED] hover:bg-[#DDF0E4] disabled:opacity-50 text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share via Device Sheet</span>
          </button>
        )}
      </div>

      {/* Share Dispatch History */}
      {sharedWith.length > 0 && (
        <div className="pt-3 border-t border-[#EAE5DC] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Shared Log ({sharedWith.length})</span>
            </span>
          </div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {sharedWith.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="p-2 rounded-xl bg-white border border-[#EAE5DC] text-[11px] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-extrabold text-[#1E2522] block truncate">
                    {item.recipientName}{' '}
                    <span className="font-semibold text-[#6B726E]">({item.recipientType})</span>
                  </span>
                  <span className="text-[10px] text-[#6B726E]">
                    via {item.channel} · {new Date(item.sharedAt).toLocaleDateString()}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[#E9F4ED] text-[#17593A] font-bold text-[10px] shrink-0">
                  Sent
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Site Google Map Attachment & Location Share"
      subtitle={`${project.convertedProjectId || project.enquiryId || project.code} · ${project.title}`}
      icon={<MapPin className="w-5 h-5" />}
      badge={
        pinnedCoords ? (
          <span className="px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] text-[11px] font-bold">
            Pin Attached
          </span>
        ) : (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
            {initialFocusTab === 'share' ? 'Select Pin to Share' : 'Pin Required'}
          </span>
        )
      }
      sidePanel={sideSharePanel}
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {existingAttachment && onRemoveAttachment && (
              <button
                type="button"
                onClick={() => {
                  onRemoveAttachment();
                  onClose();
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Attachment</span>
              </button>
            )}
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C6661] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={alsoSaveToDocuments}
                onChange={(e) => setAlsoSaveToDocuments(e.target.checked)}
                className="rounded border-[#CFC8BA] text-[#143D2B] focus:ring-[#143D2B]"
              />
              <FilePlus2 className="w-3.5 h-3.5 text-[#143D2B]" />
              <span>Save Maps link in Project Documents</span>
            </label>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C6661] hover:bg-[#FAF8F4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!pinnedCoords}
              onClick={handleSaveAndClose}
              className="px-5 py-2.5 rounded-xl bg-[#143D2B] hover:bg-[#1B5139] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Attach Map Location</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {!apiKey ? (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Google Maps API key is missing from the environment.</p>
              <p className="mt-1">
                Ensure <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> is configured in your environment to render interactive maps and Places search.
              </p>
            </div>
          </div>
        ) : (
          <APIProvider apiKey={apiKey} libraries={['places', 'marker']}>
            <div className="space-y-3">
              {/* Place Search Bar (Places API New) */}
              <PlacesSearchBar
                initialQuery={formattedAddress}
                onLookupAddress={handleLookupAddress}
                isGeocoding={isGeocoding}
                onPlaceSelected={(res) => {
                  setPinnedCoords({ lat: res.lat, lng: res.lng });
                  setFormattedAddress(res.formattedAddress);
                  setPlaceName(res.placeName || '');
                  setPlaceId(res.placeId || '');
                  setMapsUrl(res.mapsUrl);
                  setZoomToken((n) => n + 1);
                  setStatusMessage({
                    text: 'Place selected. Drag the marker if you need to adjust to the exact site gate.',
                    tone: 'success',
                  });
                }}
              />

              {/* Quick Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentGps}
                    disabled={isLocatingGps}
                    className="px-3 py-1.5 rounded-xl bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {isLocatingGps ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5" />
                    )}
                    <span>Use My Current GPS</span>
                  </button>

                  {siteAddressSeed && (
                    <button
                      type="button"
                      onClick={() => handleLookupAddress(siteAddressSeed)}
                      disabled={isGeocoding}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] hover:bg-[#F1ECE2] text-[#1E2522] border border-[#EAE5DC] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#143D2B]" />
                      <span>Locate Site Address</span>
                    </button>
                  )}
                </div>

                {effectiveShareUrl && (
                  <a
                    href={effectiveShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF8F4] text-[#17593A] border border-[#EAE5DC] text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                  </a>
                )}
              </div>

              {statusMessage && (
                <div
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                    statusMessage.tone === 'success'
                      ? 'bg-[#E9F4ED] border-[#CBE4D4] text-[#143D2B]'
                      : statusMessage.tone === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-[#FAF8F4] border-[#EAE5DC] text-[#5C6661]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {/* Interactive Map Container with explicit CSS height */}
              <div className="relative w-full h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-[#EAE5DC] shadow-2xs bg-[#FAF8F4]">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  defaultCenter={pinnedCoords || DEFAULT_VIEWPORT_CENTER}
                  defaultZoom={pinnedCoords ? 17 : 12}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  onClick={handleMapClick}
                  className="w-full h-full"
                >
                  <MapCameraSync center={pinnedCoords} zoomToken={zoomToken} />
                  {pinnedCoords && (
                    <AdvancedMarker
                      position={pinnedCoords}
                      draggable={true}
                      onDragEnd={handleMarkerDragEnd}
                      title={placeName || formattedAddress || 'Site Location Pin'}
                    >
                      <Pin
                        background="#143D2B"
                        glyphColor="#FFFFFF"
                        borderColor="#0B2419"
                      />
                    </AdvancedMarker>
                  )}
                </GoogleMap>
              </div>
            </div>
          </APIProvider>
        )}

        {/* Coordinates, Verified Address & Pin Landmark Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Verified Google Maps Address
            </span>
            <input
              type="text"
              value={formattedAddress}
              onChange={(e) => setFormattedAddress(e.target.value)}
              placeholder="Click map or search to populate verified address"
              className="w-full bg-white px-2.5 py-1.5 rounded-lg border border-[#EAE5DC] text-xs font-bold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
            <span className="text-[11px] font-mono text-[#17593A] block pt-0.5">
              {pinnedCoords
                ? `GPS: ${pinnedCoords.lat.toFixed(6)}, ${pinnedCoords.lng.toFixed(6)}`
                : 'No pin dropped yet — click anywhere on the map or search above'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Gate / Landmark / Truck Access Note
            </span>
            <input
              type="text"
              value={pinNotes}
              onChange={(e) => setPinNotes(e.target.value)}
              placeholder="e.g. Opposite Blue Archway, North Service Gate for Tipper Truck"
              className="w-full bg-white px-2.5 py-1.5 rounded-lg border border-[#EAE5DC] text-xs font-semibold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
            <span className="text-[11px] text-[#6B726E] block pt-0.5">
              Included automatically when sharing with supervisor or drivers
            </span>
          </div>
        </div>
      </div>
    </AdaptiveModalShell>
  );
};
