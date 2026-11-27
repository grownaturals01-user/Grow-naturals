import React, { useState } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { Plus, User } from 'lucide-react';

interface AddResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddResourceModal: React.FC<AddResourceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { addCompanyResource } = useProjects();

  const [name, setName] = useState('');
  const [roleOrModel, setRoleOrModel] = useState('');
  const [category, setCategory] = useState('Supervision & Logistics');
  const [phoneOrPlate, setPhoneOrPlate] = useState('');
  const [dailyRate, setDailyRate] = useState<number>(1500);
  const [specs, setSpecs] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addCompanyResource({
      type: 'team_member',
      name: name.trim(),
      roleOrModel: roleOrModel.trim() || 'Landscaping Specialist',
      category: category.trim() || 'Supervision & Logistics',
      phoneOrPlate: phoneOrPlate.trim(),
      dailyRate: Number(dailyRate) || 1500,
      status: 'active',
      specsOrSkills: specs
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      operatorRequired: false,
      avatarOrColor: '#047857',
    });

    onClose();
  };

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Add Team Member"
      subtitle="Register personnel for project site deployment & scheduling"
      icon={<User className="w-5 h-5 text-[#143D2B]" />}
      badge={
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]">
          Personnel
        </span>
      }
      defaultMode="popup"
      popupWidth="max-w-2xl"
      sidebarWidth="w-full sm:w-[620px] max-w-[95vw]"
      bodyClassName="p-4 sm:p-6"
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 w-full">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-semibold text-[#5C6661] hover:text-[#1E2522] bg-white border border-[#EAE5DC] rounded-full cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 text-[#A7E3BF]" />
            <span>Add Team Member</span>
          </button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="font-bold text-[#1E2522] block mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Anand Shinde or Suresh Gowda"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#EAE5DC] rounded-xl bg-white text-xs text-[#1E2522] focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-[#1E2522] block mb-1">
              Designation / Specialist Role
            </label>
            <input
              type="text"
              placeholder="e.g. Senior Site Supervisor, Irrigation Engineer"
              value={roleOrModel}
              onChange={e => setRoleOrModel(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#EAE5DC] rounded-xl bg-white text-xs text-[#1E2522] focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] focus:outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-[#1E2522] block mb-1">Department / Category</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] text-xs font-semibold text-[#1E2522] focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] focus:outline-none"
            >
              <option value="Supervision & Logistics">Supervision & Logistics</option>
              <option value="Architecture & Design">Architecture & Design</option>
              <option value="Hydraulics & Civil">Hydraulics & Civil</option>
              <option value="Hardscaping & Masonry">Hardscaping & Masonry</option>
              <option value="Agronomy & Flora">Agronomy & Flora</option>
              <option value="Grading & Earthworks">Grading & Earthworks</option>
              <option value="Lawn & Turf">Lawn & Turf</option>
              <option value="Low Voltage & Pumps">Low Voltage & Pumps</option>
              <option value="Terrace Gardens">Terrace Gardens</option>
              <option value="Water Features & Masonry">Water Features & Masonry</option>
              <option value="Softscape & Planting">Softscape & Planting</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-[#1E2522] block mb-1">
              Phone Number
            </label>
            <input
              type="text"
              placeholder="+91 98451 00000"
              value={phoneOrPlate}
              onChange={e => setPhoneOrPlate(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#EAE5DC] rounded-xl bg-white text-xs text-[#1E2522] focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] focus:outline-none font-mono"
            />
          </div>

          <div>
            <label className="font-bold text-[#1E2522] block mb-1">
              Daily Wage Rate (₹)
            </label>
            <input
              type="number"
              min="0"
              step="50"
              value={dailyRate}
              onChange={e => setDailyRate(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 border border-[#EAE5DC] rounded-xl bg-white text-xs font-mono font-semibold text-[#1E2522] focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="font-bold text-[#1E2522] block mb-1">
            Skills & Specializations (comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g. Bermuda Turf Laying, Drip Automation, Kadappa Flagstones"
            value={specs}
            onChange={e => setSpecs(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#EAE5DC] rounded-xl bg-white text-xs text-[#1E2522] focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] focus:outline-none"
          />
        </div>
      </form>
    </AdaptiveModalShell>
  );
};
