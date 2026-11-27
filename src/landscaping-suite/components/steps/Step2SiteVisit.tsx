import React, { useState } from 'react';
import { LandscapingProject, SiteVisitAssessment, SitePhoto } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { formatCurrency } from '../../utils/calculations';
import { MapPin, Ruler, Camera, Plus, Trash2, Save, ArrowRight, CheckCircle, Calendar, Clock, Sparkles, CalendarDays, Pencil, X, Check } from 'lucide-react';
import { AiQuickQuoteModal } from '../modals/AiQuickQuoteModal';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface Step2SiteVisitProps {
  project: LandscapingProject;
}

export const Step2SiteVisit: React.FC<Step2SiteVisitProps> = ({ project }) => {
  const { updateProjectStep, setSelectedStep, currency } = useProjects();
  const [data, setData] = useState<SiteVisitAssessment>(project.step2SiteVisit);
  const [isSavedNotice, setIsSavedNotice] = useState(false);
  const [showAiQuoteModal, setShowAiQuoteModal] = useState(false);

  // New photo state
  const [newPhotoTitle, setNewPhotoTitle] = useState('');
  const [newPhotoCat, setNewPhotoCat] = useState<SitePhoto['category']>('Site Boundary');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');

  const calculatedDistanceCharge = data.isFreeVisit ? 0 : data.distanceFromHubKm * data.ratePerKm;

  const handleDistanceChange = (km: number, rate: number, free: boolean) => {
    const total = free ? 0 : km * rate;
    setData({
      ...data,
      distanceFromHubKm: km,
      ratePerKm: rate,
      isFreeVisit: free,
      distanceChargeTotal: total,
    });
  };

  const handleSave = () => {
    const updated = {
      ...data,
      distanceChargeTotal: calculatedDistanceCharge,
    };
    updateProjectStep(project.id, 'step2SiteVisit', updated);
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2000);
  };

  const handleNextStep = () => {
    handleSave();
    setSelectedStep('quotation');
  };

  const addPhoto = () => {
    if (!newPhotoTitle.trim()) return;
    const colors = ['#166534', '#15803d', '#14532d', '#047857', '#0f766e', '#854d0e'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const photo: SitePhoto = {
      id: `photo-${Date.now()}`,
      title: newPhotoTitle.trim(),
      category: newPhotoCat,
      dateTaken: new Date().toISOString().split('T')[0],
      caption: newPhotoCaption.trim() || 'Visual site assessment capture',
      aspectColor: randomColor,
    };

    setData({
      ...data,
      photos: [...data.photos, photo],
    });

    setNewPhotoTitle('');
    setNewPhotoCaption('');
  };

  const removePhoto = (id: string) => {
    setData({
      ...data,
      photos: data.photos.filter(p => p.id !== id),
    });
  };


  // Photo edit state
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editPhotoTitle, setEditPhotoTitle] = useState('');
  const [editPhotoCat, setEditPhotoCat] = useState<SitePhoto['category']>('Site Boundary');
  const [editPhotoCaption, setEditPhotoCaption] = useState('');

  const startEditPhoto = (photo: SitePhoto) => {
    setEditingPhotoId(photo.id);
    setEditPhotoTitle(photo.title);
    setEditPhotoCat(photo.category);
    setEditPhotoCaption(photo.caption);
  };

  const saveEditPhoto = (photoId: string) => {
    const updated = data.photos.map(p =>
      p.id === photoId
        ? {
            ...p,
            title: editPhotoTitle.trim() || p.title,
            category: editPhotoCat,
            caption: editPhotoCaption.trim(),
          }
        : p
    );
    setData({ ...data, photos: updated });
    setEditingPhotoId(null);
  };


  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            Step 2 of 7 · Physical Survey
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mt-1">Site Visit, Measurements & Condition Assessment</h2>
          <p className="text-xs text-neutral-500 mt-1">
            Log site visit distance & fees, exact plot dimensions, soil and sunlight profile, and site condition photos.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAiQuoteModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-800 to-teal-800 hover:from-emerald-900 hover:to-teal-900 rounded-lg transition-all shadow-xs hover:scale-[1.02]"
            title="Instant Quick Quote from Site Measurements"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
            <span>AI Quick Quote</span>
          </button>

          {isSavedNotice && (
            <span className="text-xs text-emerald-700 flex items-center gap-1 font-medium">
              <CheckCircle className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full shadow-xs transition-all cursor-pointer"
            title="Save Step 2 Site Visit Assessment"
          >
            <Save className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>Save Assessment</span>
          </button>
          <button
            type="button"
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#185437] bg-[#E2F2E8] hover:bg-[#CBE4D4] border border-[#CBE4D4] rounded-full transition-colors cursor-pointer"
          >
            <span>Proceed to Step 3: Quotation</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Upcoming Site Visits & Assessment Appointments Widget */}
      <div className="bg-white border border-neutral-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-neutral-900">
              Upcoming Site Visits & Assessment Appointments
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              {(project.siteVisitAppointments || []).length} Scheduled
            </span>
          </div>

          <div className="text-xs text-neutral-500 font-medium">
            Project: <strong className="text-neutral-800">{project.code}</strong>
          </div>
        </div>

        {(project.siteVisitAppointments && project.siteVisitAppointments.length > 0) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {project.siteVisitAppointments.map((appt) => (
              <div
                key={appt.id}
                className="p-3 rounded-xl border border-neutral-200/90 bg-neutral-50/70 hover:bg-neutral-50 transition-colors flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-neutral-700">
                      {appt.type}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      appt.status === 'Completed'
                        ? 'bg-neutral-200 text-neutral-700'
                        : appt.status === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}>
                      {appt.status}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-neutral-900 line-clamp-1">{appt.title}</h4>

                  <div className="flex items-center gap-2 text-[11px] text-neutral-600 mt-1">
                    <CalendarDays className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="font-mono font-medium">{appt.date}</span>
                    <span>·</span>
                    <Clock className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="font-mono">{appt.time}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between text-[11px] text-neutral-500">
                  <span className="truncate">Lead: {appt.assignedTo}</span>
                  {appt.weatherForecast && (
                    <span className="text-amber-800 font-medium shrink-0">{appt.weatherForecast.split('·')[0]}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-dashed border-neutral-200 text-center text-xs text-neutral-500">
            No upcoming assessment visits booked yet for this project.
          </div>
        )}
      </div>

      {/* Row 1: Distance & Logistics Charges */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <span>Travel & Site Distance Charges</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Account for surveyor travel expenses and fuel from base nursery hub.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium bg-neutral-50 border border-neutral-200 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-neutral-100 transition-colors">
            <input
              type="checkbox"
              checked={data.isFreeVisit}
              onChange={e => handleDistanceChange(data.distanceFromHubKm, data.ratePerKm, e.target.checked)}
              className="rounded text-emerald-700 focus:ring-emerald-600"
            />
            <span className={data.isFreeVisit ? 'text-emerald-700 font-bold' : 'text-neutral-700'}>
              Free / Complimentary Visit (Waive travel fee)
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Assessed By (Surveyor)</label>
            <input
              type="text"
              value={data.assessedBy}
              onChange={e => setData({ ...data, assessedBy: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
              placeholder="e.g. Karthik Raja (Senior Architect)"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Distance from Hub (Km)</label>
            <input
              type="number"
              value={data.distanceFromHubKm}
              onChange={e => handleDistanceChange(Number(e.target.value), data.ratePerKm, data.isFreeVisit)}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums"
              placeholder="25"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Standard Rate per Km ({currency})</label>
            <input
              type="number"
              value={data.ratePerKm}
              onChange={e => handleDistanceChange(data.distanceFromHubKm, Number(e.target.value), data.isFreeVisit)}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums"
              placeholder="25"
            />
          </div>

          <div className="bg-neutral-50 rounded-lg p-3 flex flex-col justify-center border border-neutral-200">
            <span className="text-[11px] font-medium text-neutral-500">Effective Distance Charge</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-lg font-bold text-neutral-900 tabular-nums">
                {formatCurrency(calculatedDistanceCharge, currency)}
              </span>
              {data.isFreeVisit && (
                <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  Free
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Measurements & Plot Area Breakdown */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="border-b border-neutral-100 pb-3 mb-4">
          <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
            <Ruler className="w-4 h-4 text-emerald-700" />
            <span>Site Area Measurements (Sq.Ft)</span>
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Physical on-site tape measurements used to calculate lawn turf sod, pavers, and plant counts.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Total Plot Area</label>
            <div className="relative">
              <input
                type="number"
                value={data.measurements.totalPlotAreaSqFt}
                onChange={e =>
                  setData({
                    ...data,
                    measurements: { ...data.measurements, totalPlotAreaSqFt: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums font-semibold"
              />
              <span className="absolute right-3 top-2 text-[11px] text-neutral-400">sq.ft</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Target Lawn Area</label>
            <div className="relative">
              <input
                type="number"
                value={data.measurements.lawnAreaSqFt}
                onChange={e =>
                  setData({
                    ...data,
                    measurements: { ...data.measurements, lawnAreaSqFt: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums font-semibold text-emerald-800"
              />
              <span className="absolute right-3 top-2 text-[11px] text-neutral-400">sq.ft</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Hardscape / Paver Area</label>
            <div className="relative">
              <input
                type="number"
                value={data.measurements.hardscapeAreaSqFt}
                onChange={e =>
                  setData({
                    ...data,
                    measurements: { ...data.measurements, hardscapeAreaSqFt: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums font-semibold"
              />
              <span className="absolute right-3 top-2 text-[11px] text-neutral-400">sq.ft</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Planting Bed Area</label>
            <div className="relative">
              <input
                type="number"
                value={data.measurements.plantingBedAreaSqFt}
                onChange={e =>
                  setData({
                    ...data,
                    measurements: { ...data.measurements, plantingBedAreaSqFt: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums font-semibold"
              />
              <span className="absolute right-3 top-2 text-[11px] text-neutral-400">sq.ft</span>
            </div>
          </div>
        </div>

        {/* Visual area proportion bar */}
        {data.measurements.totalPlotAreaSqFt > 0 && (
          <div className="mt-4 pt-3 border-t border-neutral-100">
            <div className="flex items-center justify-between text-[11px] text-neutral-500 mb-1">
              <span>Zoning Allocation:</span>
              <span className="tabular-nums">
                Lawn: {Math.round((data.measurements.lawnAreaSqFt / data.measurements.totalPlotAreaSqFt) * 100)}% · 
                Hardscape: {Math.round((data.measurements.hardscapeAreaSqFt / data.measurements.totalPlotAreaSqFt) * 100)}% · 
                Beds: {Math.round((data.measurements.plantingBedAreaSqFt / data.measurements.totalPlotAreaSqFt) * 100)}%
              </span>
            </div>
            <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden flex">
              <div
                style={{ width: `${Math.min(100, (data.measurements.lawnAreaSqFt / data.measurements.totalPlotAreaSqFt) * 100)}%` }}
                className="bg-emerald-600 h-full"
                title="Lawn"
              />
              <div
                style={{ width: `${Math.min(100, (data.measurements.hardscapeAreaSqFt / data.measurements.totalPlotAreaSqFt) * 100)}%` }}
                className="bg-neutral-600 h-full"
                title="Hardscape"
              />
              <div
                style={{ width: `${Math.min(100, (data.measurements.plantingBedAreaSqFt / data.measurements.totalPlotAreaSqFt) * 100)}%` }}
                className="bg-amber-600 h-full"
                title="Planting Beds"
              />
            </div>
          </div>
        )}
      </div>



      {/* Row 4: Site Assessment Photos & Visual Evidence */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-700" />
              <span>Site Assessment Photos & Visual Logs</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Visual records of ground conditions, slope, existing utilities, and boundaries prior to work start.
            </p>
          </div>

          <span className="text-xs text-neutral-500">
            {data.photos.length} photos logged
          </span>
        </div>

        {/* Photos grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
          {data.photos.length === 0 ? (
            <div className="col-span-full p-6 text-center bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
              <Camera className="w-8 h-8 text-neutral-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-neutral-600">No site assessment photos logged yet</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">Use the card below to capture visual site conditions and boundary evidence.</p>
            </div>
          ) : (
            data.photos.map(photo => {
              const isEditing = editingPhotoId === photo.id;
              if (isEditing) {
                return (
                  <div key={photo.id} className="border border-emerald-300 rounded-lg overflow-hidden bg-emerald-50/50 p-3 space-y-2">
                    <div className="text-xs font-bold text-emerald-900 flex items-center justify-between">
                      <span>Edit Photo Details</span>
                      <button
                        type="button"
                        onClick={() => setEditingPhotoId(null)}
                        className="text-neutral-400 hover:text-neutral-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={editPhotoTitle}
                      onChange={e => setEditPhotoTitle(e.target.value)}
                      placeholder="Title"
                      className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                    />
                    <select
                      value={editPhotoCat}
                      onChange={e => setEditPhotoCat(e.target.value as any)}
                      className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                    >
                      <option value="Site Boundary">Site Boundary</option>
                      <option value="Slope & Topography">Slope & Topography</option>
                      <option value="Soil Condition">Soil Condition</option>
                      <option value="Water Connection">Water Connection</option>
                      <option value="Obstacles">Obstacles & Debris</option>
                    </select>
                    <textarea
                      rows={2}
                      value={editPhotoCaption}
                      onChange={e => setEditPhotoCaption(e.target.value)}
                      placeholder="Caption notes"
                      className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded resize-none"
                    />
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => saveEditPhoto(photo.id)}
                        className="px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPhotoId(null)}
                        className="px-2.5 py-1 text-xs font-medium text-neutral-600 bg-neutral-200 hover:bg-neutral-300 rounded flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Cancel
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={photo.id} className="border border-neutral-200 rounded-lg overflow-hidden bg-neutral-50 flex flex-col group">
                  {/* Photo representation box */}
                  <div
                    style={{ backgroundColor: photo.aspectColor || '#166534' }}
                    className="h-32 flex items-center justify-center text-white/90 p-4 relative"
                  >
                    <div className="text-center">
                      <Camera className="w-6 h-6 mx-auto mb-1 opacity-80" />
                      <span className="text-xs font-bold tracking-tight">{photo.title}</span>
                    </div>
                    <div className="absolute top-2 right-2 flex items-center gap-1.5">
                      <EditActionButton
                        size="sm"
                        onClick={() => startEditPhoto(photo)}
                        title="Edit photo details"
                      />
                      <DeleteActionButton
                        size="sm"
                        onClick={() => removePhoto(photo.id)}
                        title="Delete photo record"
                      />
                    </div>
                  </div>

                  <div className="p-3 text-xs flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-neutral-500 mb-1">
                        <span className="font-semibold text-neutral-700">{photo.category}</span>
                        <span>{photo.dateTaken}</span>
                      </div>
                      <p className="text-neutral-600 line-clamp-3">{photo.caption}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Add photo card */}
          <div className="border border-dashed border-neutral-300 rounded-lg p-4 bg-neutral-50/50 flex flex-col justify-between space-y-3">
            <div>
              <div className="text-xs font-bold text-neutral-800 flex items-center gap-1.5 mb-2">
                <Plus className="w-4 h-4 text-emerald-700" />
                <span>Log New Site Photo</span>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Photo subject (e.g. Lawn Slope Area)"
                  value={newPhotoTitle}
                  onChange={e => setNewPhotoTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                />

                <select
                  value={newPhotoCat}
                  onChange={e => setNewPhotoCat(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                >
                  <option value="Site Boundary">Site Boundary</option>
                  <option value="Slope & Topography">Slope & Topography</option>
                  <option value="Soil Condition">Soil Condition</option>
                  <option value="Water Connection">Water Connection</option>
                  <option value="Obstacles">Obstacles & Debris</option>
                </select>

                <textarea
                  rows={2}
                  placeholder="Observation notes & dimensions..."
                  value={newPhotoCaption}
                  onChange={e => setNewPhotoCaption(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white resize-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={addPhoto}
              className="w-full py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors"
            >
              Add Photo Observation
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Save & Proceed Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#EAE5DC] mt-4">
        <div className="flex items-center gap-2">
          {isSavedNotice && (
            <span className="text-xs text-[#185437] bg-[#E2F2E8] border border-[#CBE4D4] px-3 py-1.5 rounded-full flex items-center gap-1.5 font-bold animate-fade-in shadow-2xs">
              <CheckCircle className="w-4 h-4 text-[#17593A]" />
              <span>Step 2: Site assessment saved successfully!</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full shadow-xs transition-all cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>Save Assessment</span>
          </button>

          <button
            type="button"
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#42307D] bg-[#EFEBFB] hover:bg-[#DFD8F7] border border-[#DFD8F7] rounded-full shadow-2xs transition-all cursor-pointer"
          >
            <span>Proceed to Step 3: Quotation & BoQ</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#42307D]" />
          </button>
        </div>
      </div>

      {showAiQuoteModal && (
        <AiQuickQuoteModal
          project={project}
          isOpen={showAiQuoteModal}
          onClose={() => setShowAiQuoteModal(false)}
          onApplySuccess={() => {
            setSelectedStep('quotation');
          }}
        />
      )}
    </div>
  );
};
