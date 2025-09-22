import { Users, AlertTriangle, TrendingUp } from 'lucide-react'
import type { DepartmentSummary as DepartmentSummaryType } from '@/types'
import { cn } from '@/utils/cn'

interface DepartmentSummaryProps {
  departments: DepartmentSummaryType[]
}

export function DepartmentSummary({ departments }: DepartmentSummaryProps) {
  if (!departments || departments.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No department data available
      </div>
    )
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success-600 bg-success-100'
    if (score >= 60) return 'text-primary-600 bg-primary-100'
    if (score >= 40) return 'text-warning-600 bg-warning-100'
    return 'text-danger-600 bg-danger-100'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent'
    if (score >= 60) return 'Good'
    if (score >= 40) return 'Average'
    return 'Needs Improvement'
  }

  return (
    <div className="space-y-4">
      {departments.map((dept) => (
        <div key={dept.department} className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-gray-900">{dept.department}</h4>
            <div className={cn(
              'px-2 py-1 rounded-full text-xs font-medium',
              getScoreColor(dept.average_score)
            )}>
              {dept.average_score.toFixed(1)} - {getScoreLabel(dept.average_score)}
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-gray-400 mr-2" />
              <span className="text-gray-600">Employees:</span>
              <span className="ml-1 font-medium">{dept.employee_count}</span>
            </div>
            
            <div className="flex items-center">
              <TrendingUp className="h-4 w-4 text-gray-400 mr-2" />
              <span className="text-gray-600">Avg Score:</span>
              <span className="ml-1 font-medium">{dept.average_score.toFixed(1)}</span>
            </div>
            
            <div className="flex items-center">
              <AlertTriangle className={cn(
                'h-4 w-4 mr-2',
                dept.flagged_count > 0 ? 'text-warning-500' : 'text-gray-400'
              )} />
              <span className="text-gray-600">Flagged:</span>
              <span className={cn(
                'ml-1 font-medium',
                dept.flagged_count > 0 ? 'text-warning-600' : 'text-gray-900'
              )}>
                {dept.flagged_count}
              </span>
            </div>
          </div>
          
          {/* Progress bar for average score */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Performance</span>
              <span>{dept.average_score.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={cn(
                  'h-2 rounded-full transition-all duration-300',
                  dept.average_score >= 80 ? 'bg-success-500' :
                  dept.average_score >= 60 ? 'bg-primary-500' :
                  dept.average_score >= 40 ? 'bg-warning-500' : 'bg-danger-500'
                )}
                style={{ width: `${Math.min(dept.average_score, 100)}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
