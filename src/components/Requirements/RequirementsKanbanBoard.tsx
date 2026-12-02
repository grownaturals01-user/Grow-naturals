import React, { useState, useMemo } from 'react';
import { Clock, Truck, PackageCheck, GripVertical } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import {
  CustomerRequirement,
  RequirementStatus,
} from '../../types/requirements';
import { formatRupee } from '../../utils/formatters';
import { SECTION_CARD } from '../../utils/cardTheme';

interface RequirementsKanbanBoardProps {
  requirements: CustomerRequirement[];
  onUpdateStatus: (reqId: string, itemId: string, newStatus: RequirementStatus) => void;
}

const COLUMNS: {
  status: 'Pending' | 'Sourcing' | 'Arrived';
  label: string;
  bg: string;
  border: string;
  badge: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    status: 'Pending',
    label: 'Pending',
    bg: 'bg-[#fbf3e1]',
    border: 'border-[#f0e0be]',
    badge: 'bg-white border border-[#f0e0be] text-[#5e481b]',
    icon: Clock,
  },
  {
    status: 'Sourcing',
    label: 'Sourcing',
    bg: 'bg-[#eef5fc]',
    border: 'border-[#d0e2f4]',
    badge: 'bg-white border border-[#d0e2f4] text-[#1d4870]',
    icon: Truck,
  },
  {
    status: 'Arrived',
    label: 'Arrived',
    bg: 'bg-[#e9f7ee]',
    border: 'border-[#c3e6cf]',
    badge: 'bg-white border border-[#c3e6cf] text-[#1d5235]',
    icon: PackageCheck,
  },
];

export const RequirementsKanbanBoard: React.FC<RequirementsKanbanBoardProps> = ({
  requirements,
  onUpdateStatus,
}) => {
  const [draggedItem, setDraggedItem] = useState<{
    reqId: string;
    itemId: string;
  } | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const flatItems = requirements.flatMap((req) =>
    req.items.map((item) => ({ req, item }))
  );

  const kanbanChartData = useMemo(
    () => [
      {
        name: 'Pending',
        value: flatItems.filter((x) => x.item.status === 'Pending').length,
        color: '#f59e0b',
      },
      {
        name: 'Sourcing',
        value: flatItems.filter((x) => x.item.status === 'Sourcing').length,
        color: '#0ea5e9',
      },
      {
        name: 'Arrived',
        value: flatItems.filter((x) => x.item.status === 'Arrived').length,
        color: '#10b981',
      },
    ],
    [flatItems]
  );

  return (
    <div className={SECTION_CARD}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-[#1e1e24]">
            Requirements Kanban Board
          </h2>
          <p className="text-xs text-[#6b655e]">
            Drag and drop customer requirement cards between Pending, Sourcing, and Arrived stages
          </p>
        </div>

        {/* Compact Kanban Stage Distribution Donut Widget */}
        <div className="flex items-center gap-3 bg-[#fdfbf8] px-4 py-2 rounded-full border border-[#ebe4d8]">
          <div className="w-12 h-12 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={kanbanChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={14}
                  outerRadius={22}
                  paddingAngle={3}
                >
                  {kanbanChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #ebe4d8',
                    fontSize: '11px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {kanbanChartData.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: d.color }}
                />
                <span className="text-[#57534e] font-medium">{d.name}:</span>
                <span className="font-bold text-[#262422]">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => {
          const Icon = col.icon;
          const colItems = flatItems.filter((x) => x.item.status === col.status);
          const isOver = dragOverCol === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.status);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                if (draggedItem) {
                  onUpdateStatus(draggedItem.reqId, draggedItem.itemId, col.status);
                  setDraggedItem(null);
                }
              }}
              className={`rounded-2xl p-3.5 border transition-all min-h-[320px] flex flex-col gap-3 ${
                col.bg
              } ${col.border} ${isOver ? 'ring-2 ring-[#1e1e24]' : ''}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#262422]">
                  <Icon className="w-4 h-4" />
                  <span>{col.label}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${col.badge}`}
                >
                  {colItems.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {colItems.map(({ req, item }) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() =>
                      setDraggedItem({ reqId: req.id, itemId: item.id })
                    }
                    onDragEnd={() => {
                      setDraggedItem(null);
                      setDragOverCol(null);
                    }}
                    className="bg-white p-3.5 rounded-[18px] border border-[#ebe4d8] shadow-2xs cursor-grab active:cursor-grabbing hover:border-[#d8cebe] transition-colors space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1e1e24] truncate">
                        {req.customerName}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10px] font-mono text-[#8e8e93]">
                          {req.id}
                        </span>
                        <GripVertical className="w-3.5 h-3.5 text-[#a8a29e]" />
                      </div>
                    </div>

                    <div className="font-semibold text-[#57534e]">
                      {item.productName} ({item.quantity} qty)
                    </div>

                    <div className="text-[11px] text-[#6b655e]">
                      {[item.size, item.color, item.variety].filter(Boolean).join(' · ') || '—'}
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-[#ebe4d8]/70 text-[11px]">
                      <span className="font-bold text-[#1e1e24] tabular-nums">
                        {formatRupee(item.minBudget)}–{formatRupee(item.maxBudget)}
                      </span>
                      <span className="text-[10px] font-semibold text-[#78716c]">
                        {req.priority}
                      </span>
                    </div>
                  </div>
                ))}

                {colItems.length === 0 && (
                  <div className="h-24 flex items-center justify-center text-[11px] text-[#8e8e93] border border-dashed border-[#d6cbbf] rounded-xl">
                    Drop items here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
