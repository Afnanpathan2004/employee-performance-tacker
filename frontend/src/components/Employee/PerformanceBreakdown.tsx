import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import type { PerformanceScore } from '@/types'
import { cn } from '@/utils/cn'

interface PerformanceBreakdownProps {
  score: PerformanceScore
}

export function PerformanceBreakdown({ score }: PerformanceBreakdownProps) {
  const data = [
    { name: 'Attendance', score: score.attendance_score, color: '#10b981' },
    { name: 'Punctuality', score: score.punctuality_score, color: '#3b82f6' },
    { name: 'Output', score: score.output_score, color: '#f59e0b' },
    { name: 'Quality', score: score.quality_score, color: '#ef4444' },
    { name: 'Behavior', score: score.behavior_score, color: '#8b5cf6' },
    { name: 'Cost Efficiency', score: score.cost_score, color: '#06b6d4' },
  ]

  const getScoreColor = (scoreValue: number) => {
    if (scoreValue >= 80) return 'bg-success-500'
    if (scoreValue >= 60) return 'bg-primary-500'
    if (scoreValue >= 40) return 'bg-warning-500'
    return 'bg-danger-500'
  }

  return (
    <div className="space-y-6">
      {/* Bar Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="name" 
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis 
              domain={[0, 100]}
              tick={{ fontSize: 12 }}
            />
            <Tooltip 
              formatter={(value: number) => [`${value.toFixed(1)}`, 'Score']}
            />
            <Bar 
              dataKey="score" 
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {data.map((item) => (
          <div key={item.name} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900">{item.name}</h4>
              <span className="text-lg font-semibold text-gray-900">
                {item.score.toFixed(1)}
              </span>
            </div>
            
            {/* Progress bar */}
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={cn(
                  'h-2 rounded-full transition-all duration-300',
                  getScoreColor(item.score)
                )}
                style={{ width: `${Math.min(item.score, 100)}%` }}
              />
            </div>
            
            {/* Score interpretation */}
            <div className="mt-2 text-xs text-gray-500">
              {item.score >= 80 && 'Excellent performance'}
              {item.score >= 60 && item.score < 80 && 'Good performance'}
              {item.score >= 40 && item.score < 60 && 'Average performance'}
              {item.score < 40 && 'Needs improvement'}
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Explanations */}
      {score.explanation?.breakdown && (
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">Detailed Analysis</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Object.entries(score.explanation.breakdown).map(([key, explanation]) => (
              <div key={key} className="bg-gray-50 rounded-lg p-3">
                <h5 className="text-sm font-medium text-gray-900 capitalize mb-1">
                  {key}
                </h5>
                <p className="text-sm text-gray-700">{explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
