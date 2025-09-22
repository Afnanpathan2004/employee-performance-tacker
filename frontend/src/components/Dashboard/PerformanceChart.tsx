import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import type { DepartmentSummary } from '@/types'

interface PerformanceChartProps {
  data: DepartmentSummary[]
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

export function PerformanceChart({ data }: PerformanceChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        No performance data available
      </div>
    )
  }

  // Prepare data for charts
  const barData = data.map(dept => ({
    department: dept.department,
    averageScore: dept.average_score,
    employeeCount: dept.employee_count,
    flaggedCount: dept.flagged_count
  }))

  const pieData = data.map((dept, index) => ({
    name: dept.department,
    value: dept.employee_count,
    color: COLORS[index % COLORS.length]
  }))

  return (
    <div className="space-y-6">
      {/* Bar Chart - Average Scores by Department */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">
          Average Performance Score by Department
        </h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="department" 
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis 
              domain={[0, 100]}
              tick={{ fontSize: 12 }}
            />
            <Tooltip 
              formatter={(value: number, name: string) => [
                `${value.toFixed(1)}`, 
                name === 'averageScore' ? 'Avg Score' : name
              ]}
            />
            <Bar 
              dataKey="averageScore" 
              fill="#3b82f6" 
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Pie Chart - Employee Distribution */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">
          Employee Distribution by Department
        </h4>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              outerRadius={80}
              dataKey="value"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
