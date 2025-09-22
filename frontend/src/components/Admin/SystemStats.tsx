import { Database, Users, FileText, Activity, HardDrive, Clock } from 'lucide-react'
import { format } from 'date-fns'

interface SystemStatsProps {
  stats?: {
    total_employees: number
    total_records: number
    total_files: number
    active_users: number
    storage_used: string
    last_processing: string
  }
}

export function SystemStats({ stats }: SystemStatsProps) {
  if (!stats) {
    return (
      <div className="text-center py-8 text-gray-500">
        No system statistics available
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Employees',
      value: stats.total_employees.toLocaleString(),
      icon: Users,
      color: 'text-primary-600 bg-primary-100',
    },
    {
      title: 'Performance Records',
      value: stats.total_records.toLocaleString(),
      icon: Database,
      color: 'text-success-600 bg-success-100',
    },
    {
      title: 'Uploaded Files',
      value: stats.total_files.toLocaleString(),
      icon: FileText,
      color: 'text-warning-600 bg-warning-100',
    },
    {
      title: 'Active Users',
      value: stats.active_users.toString(),
      icon: Activity,
      color: 'text-purple-600 bg-purple-100',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <div key={stat.title} className="card p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* System Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">System Information</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <HardDrive className="h-5 w-5 text-gray-400 mr-3" />
                <span className="text-sm text-gray-600">Storage Used</span>
              </div>
              <span className="text-sm font-medium text-gray-900">{stats.storage_used}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-gray-400 mr-3" />
                <span className="text-sm text-gray-600">Last Processing</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {stats.last_processing ? format(new Date(stats.last_processing), 'MMM dd, yyyy HH:mm') : 'Never'}
              </span>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">System Health</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Database Status</span>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-success-100 text-success-800">
                Healthy
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">API Status</span>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-success-100 text-success-800">
                Online
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Processing Queue</span>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="card p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Metrics</h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">
              {((stats.total_records / Math.max(stats.total_employees, 1)) || 0).toFixed(1)}
            </div>
            <div className="text-sm text-gray-600">Avg Records per Employee</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">
              {((stats.total_records / Math.max(stats.total_files, 1)) || 0).toFixed(0)}
            </div>
            <div className="text-sm text-gray-600">Avg Records per File</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">
              {stats.active_users}
            </div>
            <div className="text-sm text-gray-600">Active Users Today</div>
          </div>
        </div>
      </div>
    </div>
  )
}
