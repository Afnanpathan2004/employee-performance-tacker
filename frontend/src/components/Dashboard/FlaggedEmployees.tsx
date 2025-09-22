import { Link } from 'react-router-dom'
import { AlertTriangle, User, TrendingDown } from 'lucide-react'
import type { EmployeePerformance } from '@/types'
import { cn } from '@/utils/cn'

interface FlaggedEmployeesProps {
  employees: EmployeePerformance[]
}

export function FlaggedEmployees({ employees }: FlaggedEmployeesProps) {
  if (!employees || employees.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-gray-400" />
        <p>No employees currently flagged</p>
        <p className="text-sm">All employees are performing within acceptable ranges</p>
      </div>
    )
  }

  const getSeverityColor = (score: number) => {
    if (score < 30) return 'bg-danger-100 text-danger-800 border-danger-200'
    if (score < 50) return 'bg-warning-100 text-warning-800 border-warning-200'
    return 'bg-primary-100 text-primary-800 border-primary-200'
  }

  const getSeverityLabel = (score: number) => {
    if (score < 30) return 'Critical'
    if (score < 50) return 'Warning'
    return 'Monitor'
  }

  return (
    <div className="space-y-3">
      {employees.map((emp) => (
        <div key={emp.employee.employee_id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-gray-600" />
                </div>
              </div>
              <div>
                <Link
                  to={`/employees/${emp.employee.employee_id}`}
                  className="font-medium text-gray-900 hover:text-primary-600"
                >
                  {emp.employee.name}
                </Link>
                <p className="text-sm text-gray-500">
                  {emp.employee.role} • {emp.employee.department}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {emp.latest_score && (
                <div className="text-right">
                  <div className="flex items-center">
                    <TrendingDown className="h-4 w-4 text-danger-500 mr-1" />
                    <span className="text-lg font-semibold text-gray-900">
                      {emp.latest_score.performance_index.toFixed(1)}
                    </span>
                  </div>
                  <div className={cn(
                    'px-2 py-1 rounded-full text-xs font-medium border',
                    getSeverityColor(emp.latest_score.performance_index)
                  )}>
                    {getSeverityLabel(emp.latest_score.performance_index)}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {emp.flags && emp.flags.length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="flex flex-wrap gap-2">
                {emp.flags.slice(0, 3).map((flag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-warning-100 text-warning-800"
                  >
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    {flag}
                  </span>
                ))}
                {emp.flags.length > 3 && (
                  <span className="text-xs text-gray-500">
                    +{emp.flags.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
      
      {employees.length > 0 && (
        <div className="text-center pt-4">
          <Link
            to="/employees?filter=flagged"
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            View all flagged employees →
          </Link>
        </div>
      )}
    </div>
  )
}
