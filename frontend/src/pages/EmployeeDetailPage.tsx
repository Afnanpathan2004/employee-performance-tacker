import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, User, Calendar, DollarSign, Building, FileText, TrendingUp, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { api } from '@/services/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { PerformanceScoreCard } from '@/components/Employee/PerformanceScoreCard'
import { PerformanceTrendChart } from '@/components/Employee/PerformanceTrendChart'
import { PerformanceBreakdown } from '@/components/Employee/PerformanceBreakdown'

export function EmployeeDetailPage() {
  const { employeeId } = useParams<{ employeeId: string }>()

  const { data: employee, isLoading: employeeLoading } = useQuery({
    queryKey: ['employee', employeeId],
    queryFn: () => api.getEmployee(employeeId!),
    enabled: !!employeeId,
  })

  const { data: performance, isLoading: performanceLoading } = useQuery({
    queryKey: ['employeePerformance', employeeId],
    queryFn: () => api.getEmployeePerformance(employeeId!),
    enabled: !!employeeId,
  })

  if (employeeLoading || performanceLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Employee not found</h2>
        <p className="text-gray-600 mb-4">The employee you're looking for doesn't exist.</p>
        <Link to="/employees" className="btn btn-primary">
          Back to Employees
        </Link>
      </div>
    )
  }

  const formatSalary = (salary: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(salary)
  }

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="badge badge-success">Active</span>
    ) : (
      <span className="badge badge-secondary">Inactive</span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back Navigation */}
      <div className="flex items-center">
        <Link
          to="/employees"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Employees
        </Link>
      </div>

      {/* Employee Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center">
              <User className="h-8 w-8 text-gray-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{employee.name}</h1>
              <p className="text-gray-600">Employee ID: {employee.employee_id}</p>
              <div className="mt-2">
                {getStatusBadge(employee.is_active)}
              </div>
            </div>
          </div>
          <div className="flex space-x-3">
            <button className="btn btn-secondary btn-md">
              <FileText className="h-4 w-4 mr-2" />
              Generate Report
            </button>
          </div>
        </div>

        {/* Employee Details Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center space-x-3">
            <Building className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Department</p>
              <p className="font-medium">{employee.department}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <User className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Role</p>
              <p className="font-medium">{employee.role}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Calendar className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Hire Date</p>
              <p className="font-medium">{format(new Date(employee.hire_date), 'MMM dd, yyyy')}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <DollarSign className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-500">Current Salary</p>
              <p className="font-medium">{formatSalary(employee.current_salary)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Overview */}
      {performance?.latest_score && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <PerformanceScoreCard score={performance.latest_score} />
          </div>
          <div className="lg:col-span-2">
            <div className="card p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Breakdown</h3>
              <PerformanceBreakdown score={performance.latest_score} />
            </div>
          </div>
        </div>
      )}

      {/* Flags and Alerts */}
      {performance?.flags && performance.flags.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center mb-4">
            <AlertTriangle className="h-5 w-5 text-warning-500 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Performance Alerts</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {performance.flags.map((flag, index) => (
              <div key={index} className="flex items-center p-3 bg-warning-50 border border-warning-200 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-warning-600 mr-2 flex-shrink-0" />
                <span className="text-sm text-warning-800">{flag}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance Trend */}
      {performance?.performance_trend && performance.performance_trend.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Performance Trend</h3>
            <div className="flex items-center text-sm text-gray-500">
              <TrendingUp className="h-4 w-4 mr-1" />
              Last 6 months
            </div>
          </div>
          <PerformanceTrendChart data={performance.performance_trend} />
        </div>
      )}

      {/* Performance Explanation */}
      {performance?.latest_score?.explanation && (
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Analysis</h3>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Summary</h4>
              <p className="text-gray-700">{performance.latest_score.explanation.summary}</p>
            </div>
            
            {performance.latest_score.explanation.recommendations && 
             performance.latest_score.explanation.recommendations.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Recommendations</h4>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  {performance.latest_score.explanation.recommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* No Performance Data */}
      {!performance?.latest_score && (
        <div className="card p-6 text-center">
          <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Performance Data</h3>
          <p className="text-gray-600">
            No performance records have been processed for this employee yet.
          </p>
        </div>
      )}
    </div>
  )
}
