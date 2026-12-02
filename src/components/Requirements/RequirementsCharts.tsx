import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  CartesianGrid,
} from 'recharts';
import { CustomerRequirement } from '../../types/requirements';

interface RequirementsChartsProps {
  requirements: CustomerRequirement[];
}

const STATUS_COLORS: Record<string, string> = {
  Pending: '#f59e0b',
  Sourcing: '#0ea5e9',
  Arrived: '#10b981',
  Notified: '#8b5cf6',
  Completed: '#78716c',
};

const PRIORITY_COLORS: Record<string, string> = {
  Normal: '#78716c',
  High: '#f59e0b',
  Urgent: '#f43f5e',
};

export const RequirementsCharts: React.FC<RequirementsChartsProps> = ({
  requirements,
}) => {
  const statusData = useMemo(() => {
    const flat = requirements.flatMap((r) => r.items);
    return ['Pending', 'Sourcing', 'Arrived', 'Notified', 'Completed'].map(
      (status) => ({
        name: status,
        count: flat.filter((i) => i.status === status).length,
        fill: STATUS_COLORS[status],
      })
    );
  }, [requirements]);

  const priorityData = useMemo(() => {
    return ['Normal', 'High', 'Urgent']
      .map((priority) => ({
        name: priority,
        value: requirements.filter((r) => r.priority === priority).length,
        color: PRIORITY_COLORS[priority],
      }))
      .filter((d) => d.value > 0);
  }, [requirements]);

  const trendData = useMemo(() => {
    const days: { date: string; label: string; newRequests: number; completed: number }[] = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      const newCount = requirements.filter(
        (r) => r.createdAt && r.createdAt.slice(0, 10) === iso
      ).length;
      const completedCount = requirements
        .filter((r) => r.createdAt && r.createdAt.slice(0, 10) === iso)
        .flatMap((r) => r.items)
        .filter((item) => item.status === 'Completed').length;
      days.push({ date: iso, label, newRequests: newCount, completed: completedCount });
    }
    return days;
  }, [requirements]);

  const completionStats = useMemo(() => {
    const allItems = requirements.flatMap((r) => r.items);
    const total = allItems.length;
    const completed = allItems.filter((i) => i.status === 'Completed').length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percentage };
  }, [requirements]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Status Breakdown Bar Chart */}
      <div className="bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#1e1e24]">
            Requirements by Status
          </h3>
          <p className="text-xs text-[#6b655e]">
            Pending, Sourcing, Arrived, Notified &amp; Completed items
          </p>
        </div>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#78716c' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#78716c' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid #ebe4d8',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Priority Breakdown Pie Chart */}
      <div className="bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#1e1e24]">
            Requirements by Priority
          </h3>
          <p className="text-xs text-[#6b655e]">
            Normal, High &amp; Urgent customer requests
          </p>
        </div>
        <div className="h-52 w-full flex items-center">
          <ResponsiveContainer width="60%" height="100%">
            <PieChart>
              <Pie
                data={priorityData}
                dataKey="value"
                nameKey="name"
                innerRadius={42}
                outerRadius={70}
                paddingAngle={4}
              >
                {priorityData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid #ebe4d8',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="w-[40%] space-y-2 text-xs">
            {priorityData.map((p) => (
              <div key={p.name} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#57534e] font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.name}
                </span>
                <span className="font-bold text-[#1e1e24] tabular-nums">{p.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Overall Completion Progress Bar */}
        <div className="pt-2 border-t border-[#ebe4d8] space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#1e1e24]">Overall Completion</span>
            <span className="font-extrabold text-[#1d5235] tabular-nums">
              {completionStats.percentage}% ({completionStats.completed}/{completionStats.total})
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#faf7f2] border border-[#ebe4d8] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1d5235] rounded-full transition-all duration-500"
              style={{ width: `${completionStats.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* 30-Day Trend Line Chart */}
      <div className="md:col-span-2 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#1e1e24]">
            30-Day Trend: New vs Completed Requests
          </h3>
          <p className="text-xs text-[#6b655e]">
            Daily new customer requirements compared with completed items over the past 30 days
          </p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebe4d8" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#78716c' }} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#78716c' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid #ebe4d8',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="newRequests"
                name="New Requirements"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="completed"
                name="Completed Requests"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
