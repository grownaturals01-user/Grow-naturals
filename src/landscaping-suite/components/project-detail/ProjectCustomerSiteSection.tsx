import React, { useState } from 'react';
import {
  LandscapingProject,
  SiteLocationAttachment,
  SiteLocationShareRecord,
  ProjectDocument,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { SiteLocationMapModal } from '../common/SiteLocationMapModal';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Building,
  Layers,
  Compass,
  Droplets,
  Sun,
  Edit3,
  Pencil,
  Check,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Share2,
  Trash2,
} from 'lucide-react';
import { EDIT_PILL_BUTTON_BASE } from '../common/ActionIconButtons';

interface ProjectCustomerSiteSectionProps {
  project: LandscapingProject;
}

export const ProjectCustomerSiteSection: React.FC<ProjectCustomerSiteSectionProps> = ({ project }) => {
  const { updateProject, companyResources, resourceAssignments } = useProjects();
  const client = project.step1Enquiry;
  const site = project.step2SiteVisit?.measurements || {
    totalPlotAreaSqFt: 3800,
    lawnAreaSqFt: 2200,
    hardscapeAreaSqFt: 800,
    plantingBedAreaSqFt: 800,
    slopeGrading: 'Flat (1.5% gentle gradient)',
    soilType: 'Red Loam Soil',
    sunlightExposure: 'Full Direct Sun (7+ hrs)',
    waterSource: 'Borewell (Sweet Water)',
    waterTdsPpm: 320,
  };

  const [isEditing, setIsEditing] = useState(false);
  const [clientName, setClientName] = useState(client.clientName || '');
  const [phone, setPhone] = useState(client.phone || '');
  const [email, setEmail] = useState(client.email || '');
  const [city, setCity] = useState(client.city || 'Madurai');
  const [siteAddress, setSiteAddress] = useState(client.siteAddress || '');
  const [landmark, setLandmark] = useState(client.landmark || '');
  const [pincode, setPincode] = useState(client.pincode || '');
  const [locationType, setLocationType] = useState(client.locationType || 'Inside Madurai');

  // Measurements
  const [totalPlotAreaSqFt, setTotalPlotAreaSqFt] = useState(site.totalPlotAreaSqFt || 3800);
  const [lawnAreaSqFt, setLawnAreaSqFt] = useState(site.lawnAreaSqFt || 2200);
  const [plantingBedAreaSqFt, setPlantingBedAreaSqFt] = useState(site.plantingBedAreaSqFt || 800);
  const [hardscapeAreaSqFt, setHardscapeAreaSqFt] = useState(site.hardscapeAreaSqFt || 800);
  const [soilType, setSoilType] = useState(site.soilType || 'Red Loam Soil');
  const [waterSource, setWaterSource] = useState(site.waterSource || 'Borewell (Sweet Water)');
  const [waterTdsPpm, setWaterTdsPpm] = useState(site.waterTdsPpm || 320);
  const [sunlightExposure, setSunlightExposure] = useState(site.sunlightExposure || 'Full Direct Sunlight (7+ hrs)');
  const [slopeGrading, setSlopeGrading] = useState(site.slopeGrading || 'Flat (1.5% gentle gradient)');

  const [toast, setToast] = useState<string | null>(null);
  const [showSiteMapModal, setShowSiteMapModal] = useState(false);
  const [siteMapTab, setSiteMapTab] = useState<'pin' | 'share'>('pin');

  const handleSaveSiteLocation = (
    attachment: SiteLocationAttachment,
    options?: { alsoSaveToDocuments?: boolean }
  ) => {
    const existingDocs = project.documents || [];
    let nextDocs = existingDocs;
    if (options?.alsoSaveToDocuments) {
      const idx = existingDocs.findIndex((d) => d.tags?.includes('google-maps-pin'));
      const docEntry: ProjectDocument = {
        id: idx >= 0 ? existingDocs[idx].id : `doc-map-${Date.now()}`,
        title: `Google Map Pin — ${project.title}`,
        category: 'Site Plan',
        type: 'link',
        url: attachment.mapsUrl,
        uploadedAt: new Date().toISOString().split('T')[0],
        uploadedBy: attachment.attachedBy || 'Project Manager',
        locationTag: `${attachment.lat.toFixed(6)}, ${attachment.lng.toFixed(6)}`,
        notes: [attachment.formattedAddress, attachment.pinNotes].filter(Boolean).join(' · '),
        tags: ['google-maps-pin', 'site-location'],
      };
      nextDocs =
        idx >= 0
          ? existingDocs.map((d, i) => (i === idx ? docEntry : d))
          : [docEntry, ...existingDocs];
    }
    updateProject({
      ...project,
      siteLocationAttachment: attachment,
      documents: nextDocs,
    });
    setToast('Google Maps site location attached.');
    setTimeout(() => setToast(null), 3000);
  };

  const handleRemoveSiteLocation = () => {
    updateProject({
      ...project,
      siteLocationAttachment: undefined,
      documents: (project.documents || []).filter((d) => !d.tags?.includes('google-maps-pin')),
    });
    setToast('Google Maps attachment removed.');
    setTimeout(() => setToast(null), 3000);
  };

  const handleRecordLocationShare = (
    attachment: SiteLocationAttachment,
    shareRecord: SiteLocationShareRecord
  ) => {
    updateProject({
      ...project,
      siteLocationAttachment: attachment,
    });
    setToast(`Site pin shared with ${shareRecord.recipientName}.`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: LandscapingProject = {
      ...project,
      step1Enquiry: {
        ...project.step1Enquiry,
        clientName,
        phone,
        email,
        city,
        siteAddress,
        landmark,
        pincode,
        locationType,
        turfRequirement: project.step1Enquiry.turfRequirement
          ? {
              ...project.step1Enquiry.turfRequirement,
              lawnAreaSqFt: Number(lawnAreaSqFt),
            }
          : undefined,
      },
      step2SiteVisit: {
        ...(project.step2SiteVisit || {
          visitDate: new Date().toISOString().split('T')[0],
          assessedBy: 'Senior Surveyor',
          distanceFromHubKm: 10,
          ratePerKm: 0,
          isFreeVisit: true,
          distanceChargeTotal: 0,
          measurements: site,
          photos: [],
          checklist: [],
        }),
        measurements: {
          totalPlotAreaSqFt: Number(totalPlotAreaSqFt),
          lawnAreaSqFt: Number(lawnAreaSqFt),
          plantingBedAreaSqFt: Number(plantingBedAreaSqFt),
          hardscapeAreaSqFt: Number(hardscapeAreaSqFt),
          soilType: soilType as any,
          waterSource: waterSource as any,
          waterTdsPpm: Number(waterTdsPpm),
          sunlightExposure: sunlightExposure as any,
          slopeGrading: slopeGrading as any,
          siteAccessibility: site.siteAccessibility || 'Direct Truck Access',
        },
      },
    };

    updateProject(updated);
    setIsEditing(false);
    setToast('Customer profile & site measurements updated successfully.');
    setTimeout(() => setToast(null), 3000);
  };

  const isChargeableVisit = project.step2SiteVisit?.isFreeVisit === false && (project.step2SiteVisit?.distanceChargeTotal || 0) > 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast */}
      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header with Edit Toggle */}
      <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Section 02
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
            Customer Profile & Site Measurements
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Client contact records, property survey dimensions & environmental parameters
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing((prev) => !prev)}
          className={
            isEditing
              ? 'px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 bg-neutral-200 text-neutral-800 hover:bg-neutral-300'
              : `px-4 py-2 text-xs ${EDIT_PILL_BUTTON_BASE}`
          }
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>{isEditing ? 'Cancel Editing' : 'Edit Customer & Site'}</span>
        </button>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 p-6 shadow-2xs space-y-6">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-sm font-extrabold text-neutral-900">Edit Customer Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Client Full Name *</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-neutral-700 block mb-1">Site Street Address *</label>
              <input
                type="text"
                required
                value={siteAddress}
                onChange={(e) => setSiteAddress(e.target.value)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">City / Region *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Landmark</label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Site Zone</label>
              <select
                value={locationType}
                onChange={(e) => setLocationType(e.target.value as any)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900 cursor-pointer"
              >
                <option value="Inside Madurai">Local Area</option>
                <option value="Outside Madurai">Outstation</option>
              </select>
            </div>
          </div>

          <div className="border-b border-neutral-100 pb-3 pt-4">
            <h3 className="text-sm font-extrabold text-neutral-900">Edit Site Measurements & Topography</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Total Plot (sq ft)</label>
              <input
                type="number"
                value={totalPlotAreaSqFt}
                onChange={(e) => setTotalPlotAreaSqFt(Number(e.target.value))}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Lawn Area (sq ft)</label>
              <input
                type="number"
                value={lawnAreaSqFt}
                onChange={(e) => setLawnAreaSqFt(Number(e.target.value))}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Planting Beds (sq ft)</label>
              <input
                type="number"
                value={plantingBedAreaSqFt}
                onChange={(e) => setPlantingBedAreaSqFt(Number(e.target.value))}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Hardscape (sq ft)</label>
              <input
                type="number"
                value={hardscapeAreaSqFt}
                onChange={(e) => setHardscapeAreaSqFt(Number(e.target.value))}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Soil Type</label>
              <input
                type="text"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value as any)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Water Source</label>
              <input
                type="text"
                value={waterSource}
                onChange={(e) => setWaterSource(e.target.value as any)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Water TDS (PPM)</label>
              <input
                type="number"
                value={waterTdsPpm}
                onChange={(e) => setWaterTdsPpm(Number(e.target.value))}
                className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-700 block mb-1">Slope & Grading</label>
              <input
                type="text"
                value={slopeGrading}
                onChange={(e) => setSlopeGrading(e.target.value as any)}
                className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 text-neutral-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: Customer Profile Card (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE3]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center">
                  <User className="w-4 h-4 text-emerald-800" />
                </div>
                <h3 className="text-base font-extrabold text-[#1E293B]">Customer Profile</h3>
              </div>

              {isChargeableVisit ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Chargeable Visit
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {city || 'Local Site'}
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block">Client Name</span>
                <span className="text-sm font-extrabold text-neutral-900">{client.clientName}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block">Phone</span>
                  <a href={`tel:${client.phone}`} className="font-mono font-bold text-emerald-800 hover:underline flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3" />
                    <span>{client.phone}</span>
                  </a>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block">Email</span>
                  <a href={`mailto:${client.email}`} className="font-bold text-neutral-700 hover:underline flex items-center gap-1 mt-0.5 truncate">
                    <Mail className="w-3 h-3" />
                    <span className="truncate">{client.email || 'N/A'}</span>
                  </a>
                </div>
              </div>

              <div className="space-y-2.5">
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block">Site Address</span>
                <p className="text-neutral-800 font-medium mt-0.5 leading-relaxed">
                  {client.siteAddress}, {client.city || 'Madurai'} - {client.pincode || '625023'}
                </p>
                {client.landmark && (
                  <span className="text-[11px] text-neutral-500 block mt-0.5">Landmark: {client.landmark}</span>
                )}

                <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-2">
                  {project.siteLocationAttachment ? (
                    <>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          Map Pin Attached
                        </span>
                        <span className="font-mono text-[10px] font-bold text-neutral-600">
                          {project.siteLocationAttachment.lat.toFixed(5)}, {project.siteLocationAttachment.lng.toFixed(5)}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-neutral-800 leading-snug">
                        {project.siteLocationAttachment.formattedAddress}
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-neutral-500">
                      Attach a Google Maps pin to dispatch exact site access to your supervisor, crew, or drivers.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSiteMapTab('pin');
                        setShowSiteMapModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#143D2B] hover:bg-[#1B5139] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{project.siteLocationAttachment ? 'Edit Map Pin' : 'Attach Google Map'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSiteMapTab('share');
                        setShowSiteMapModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-[#143D2B] border border-[#CBE4D4] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Share to Supervisor / Resource</span>
                    </button>

                    {project.siteLocationAttachment && (
                      <>
                        <a
                          href={project.siteLocationAttachment.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-neutral-50 text-emerald-800 border border-[#EAE5DC] text-[11px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleRemoveSiteLocation}
                          title="Remove Google Maps attachment"
                          className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-neutral-500 hover:text-rose-700 border border-[#EAE5DC] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#F0EBE3] flex items-center justify-between text-neutral-500">
                <span>Property Category</span>
                <span className="font-bold text-neutral-900">{client.clientType || 'Residential Garden'}</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Site Measurements & Environmental Parameters (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE3]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center">
                  <Compass className="w-4 h-4 text-emerald-800" />
                </div>
                <h3 className="text-base font-extrabold text-[#1E293B]">Site Survey & Dimensions</h3>
              </div>

              <span className="font-mono text-xs font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-lg">
                Total {site.totalPlotAreaSqFt?.toLocaleString() || '3,800'} sq ft
              </span>
            </div>

            {/* Area Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Lawn Turf Area</span>
                <span className="text-base font-black font-mono text-emerald-950">
                  {site.lawnAreaSqFt?.toLocaleString() || '2,200'} sq ft
                </span>
                <span className="text-[10px] text-emerald-700 block">Natural Grass Sod</span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-100 space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">Planting Beds</span>
                <span className="text-base font-black font-mono text-amber-950">
                  {site.plantingBedAreaSqFt?.toLocaleString() || '800'} sq ft
                </span>
                <span className="text-[10px] text-amber-700 block">Perimeter Shrubs</span>
              </div>

              <div className="p-3 rounded-xl bg-neutral-100 border border-neutral-200 space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600 block">Hardscape & Pavers</span>
                <span className="text-base font-black font-mono text-neutral-900">
                  {site.hardscapeAreaSqFt?.toLocaleString() || '800'} sq ft
                </span>
                <span className="text-[10px] text-neutral-500 block">Stepping Stones</span>
              </div>
            </div>

            {/* Environmental Conditions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Soil Texture</span>
                <span className="text-xs font-extrabold text-neutral-900 block">{site.soilType || 'Red Loam Soil'}</span>
                <span className="text-[10px] text-neutral-500 block">Well-drained</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Sunlight</span>
                <span className="text-xs font-extrabold text-neutral-900 block flex items-center gap-1">
                  <Sun className="w-3 h-3 text-amber-500" />
                  <span>{site.sunlightExposure || 'Full Direct Sun'}</span>
                </span>
                <span className="text-[10px] text-neutral-500 block">7+ hrs exposure</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Water Source</span>
                <span className="text-xs font-extrabold text-neutral-900 block flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-sky-500" />
                  <span>{site.waterSource || 'Borewell'}</span>
                </span>
                <span className="text-[10px] text-neutral-500 block">Sweet water ({site.waterTdsPpm || 320} PPM)</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Slope & Runoff</span>
                <span className="text-xs font-extrabold text-neutral-900 block">{site.slopeGrading || 'Flat (1.5%)'}</span>
                <span className="text-[10px] text-neutral-500 block">Graded for storm runoff</span>
              </div>
            </div>
          </div>

          {/* Transferred Scope of Work & Approved Extra Conditions */}
          {(project.convertedFromEnquiryId ||
            (client.projectRequirements && client.projectRequirements.length > 0) ||
            (project.approvedExtraConditions && project.approvedExtraConditions.length > 0)) && (
            <div className="lg:col-span-12 bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0EBE3]">
                  <h4 className="text-sm font-extrabold text-[#1E293B]">Project Scope of Work</h4>
                  {project.convertedFromEnquiryId && (
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      From {project.convertedFromEnquiryId}
                    </span>
                  )}
                </div>
                {client.projectRequirements && client.projectRequirements.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-neutral-700">
                    {client.projectRequirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-neutral-500">{client.notes || 'Standard turnkey landscaping scope.'}</p>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0EBE3]">
                  <h4 className="text-sm font-extrabold text-[#1E293B]">Project Notes & Approved Extra Conditions</h4>
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    {project.lockedApprovedQuotation?.revisionCode || 'Locked Agreement'}
                  </span>
                </div>
                {project.approvedExtraConditions && project.approvedExtraConditions.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-neutral-700">
                    {project.approvedExtraConditions.map((cond, idx) => (
                      <li key={idx} className="p-2 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC]">
                        {cond}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {project.step3Quotation?.termsConditions || client.notes || 'No extra conditions specified.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <SiteLocationMapModal
        isOpen={showSiteMapModal}
        onClose={() => setShowSiteMapModal(false)}
        project={project}
        companyResources={companyResources}
        resourceAssignments={resourceAssignments}
        initialFocusTab={siteMapTab}
        onSaveAttachment={handleSaveSiteLocation}
        onRemoveAttachment={handleRemoveSiteLocation}
        onRecordShare={handleRecordLocationShare}
      />
    </div>
  );
};
