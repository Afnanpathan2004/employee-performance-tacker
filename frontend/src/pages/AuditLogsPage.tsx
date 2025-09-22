import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  FileText, 
  User, 
  Calendar, 
  Search, 
  Download,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info
} from 'lucide-react'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

interface AuditLog {
  id: string
  timestamp: string
  userId: string
  userName: string
  action: string
  resource: string
  resourceId?: string
  details: string
  ipAddress: string
  userAgent: string
  severity: 'info' | 'warning' | 'error' | 'success'
}

export function AuditLogsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [severityFilter, setSeverityFilter] = useState<string>('')
  const [actionFilter, setActionFilter] = useState<string>('')
  const [dateRange, setDateRange] = useState<string>('7')

  // Mock audit logs data
  const mockLogs: AuditLog[] = [
    {
      id: '1',
      timestamp: '2024-12-12T10:30:00Z',
      userId: '1',
      userName: 'admin',
      action: 'USER_LOGIN',
      resource: 'authentication',
      details: 'User logged in successfully',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'success'
    },
    {
      id: '2',
      timestamp: '2024-12-12T09:45:00Z',
      userId: '2',
      userName: 'hr_manager',
      action: 'EMPLOYEE_CREATE',
      resource: 'employee',
      resourceId: 'EMP001',
      details: 'Created new employee record for John Doe',
      ipAddress: '192.168.1.101',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'info'
    },
    {
      id: '3',
      timestamp: '2024-12-12T09:30:00Z',
      userId: '1',
      userName: 'admin',
      action: 'SETTINGS_UPDATE',
      resource: 'system_settings',
      details: 'Updated performance review cycle to monthly',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'info'
    },
    {
      id: '4',
      timestamp: '2024-12-12T08:15:00Z',
      userId: '3',
      userName: 'dept_manager',
      action: 'LOGIN_FAILED',
      resource: 'authentication',
      details: 'Failed login attempt - invalid password',
      ipAddress: '192.168.1.102',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'warning'
    },
    {
      id: '5',
      timestamp: '2024-12-11T16:20:00Z',
      userId: '2',
      userName: 'hr_manager',
      action: 'REPORT_GENERATE',
      resource: 'report',
      resourceId: 'RPT001',
      details: 'Generated department performance report for Engineering',
      ipAddress: '192.168.1.101',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'info'
    },
    {
      id: '6',
      timestamp: '2024-12-11T14:30:00Z',
      userId: '1',
      userName: 'admin',
      action: 'USER_DELETE',
      resource: 'user',
      resourceId: 'USR005',
      details: 'Deleted user account for inactive employee',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'warning'
    },
    {
      id: '7',
      timestamp: '2024-12-11T12:00:00Z',
      userId: '4',
      userName: 'viewer',
      action: 'DATA_EXPORT',
      resource: 'employee_data',
      details: 'Exported employee list to CSV',
      ipAddress: '192.168.1.103',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: 'info'
    },
    {
      id: '8',
      timestamp: '2024-12-11T10:45:00Z',
      userId: '1',
      userName: 'admin',
      action: 'SYSTEM_ERROR',
      resource: 'database',
      details: 'Database connection timeout during backup process',
      ipAddress: '192.168.1.100',
      userAgent: 'System Process',
      severity: 'error'
    }
  ]

  const { data: logs = mockLogs, isLoading } = useQuery({
    queryKey: ['auditLogs', dateRange],
    queryFn: () => Promise.resolve(mockLogs),
  })

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.details.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSeverity = !severityFilter || log.severity === severityFilter
    const matchesAction = !actionFilter || log.action.includes(actionFilter)
    
    return matchesSearch && matchesSeverity && matchesAction
  })

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'info': return <Info className="h-4 w-4 text-blue-500" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'error': return <XCircle className="h-4 w-4 text-red-500" />
      default: return <Info className="h-4 w-4 text-gray-500" />
    }
  }

  const getSeverityBadge = (severity: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    switch (severity) {
      case 'success': return `${baseClasses} bg-green-100 text-green-800`
      case 'info': return `${baseClasses} bg-blue-100 text-blue-800`
      case 'warning': return `${baseClasses} bg-yellow-100 text-yellow-800`
      case 'error': return `${baseClasses} bg-red-100 text-red-800`
      default: return `${baseClasses} bg-gray-100 text-gray-800`
    }
  }

  const exportLogs = () => {
    const csvContent = [
      ['Timestamp', 'User', 'Action', 'Resource', 'Details', 'IP Address', 'Severity'].join(','),
      ...filteredLogs.map(log => [
        log.timestamp,
        log.userName,
        log.action,
        log.resource,
        `"${log.details}"`,
        log.ipAddress,
        log.severity
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
          <p className="mt-1 text-sm text-gray-600">
            Track all system activities and user actions
          </p>
        </div>
        <button
          onClick={exportLogs}
          className="btn btn-secondary btn-md"
        >
          <Download className="h-4 w-4 mr-2" />
          Export Logs
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="input"
          >
            <option value="">All Severities</option>
            <option value="success">Success</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="input"
          >
            <option value="">All Actions</option>
            <option value="LOGIN">Login Events</option>
            <option value="CREATE">Create Actions</option>
            <option value="UPDATE">Update Actions</option>
            <option value="DELETE">Delete Actions</option>
            <option value="EXPORT">Export Actions</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input"
          >
            <option value="1">Last 24 hours</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>

          <div className="flex items-center text-sm text-gray-600">
            <FileText className="h-4 w-4 mr-2" />
            {filteredLogs.length} logs
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resource
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Severity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                      <div>
                        <div>{new Date(log.timestamp).toLocaleDateString()}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="h-4 w-4 text-gray-400 mr-2" />
                      <div className="text-sm font-medium text-gray-900">
                        {log.userName}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.resource}
                    {log.resourceId && (
                      <div className="text-xs text-gray-500">ID: {log.resourceId}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                    <div className="truncate" title={log.details}>
                      {log.details}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getSeverityBadge(log.severity)}>
                      {getSeverityIcon(log.severity)}
                      <span className="ml-1 capitalize">{log.severity}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {log.ipAddress}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-green-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Success</p>
              <p className="text-lg font-semibold text-gray-900">
                {logs.filter(log => log.severity === 'success').length}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <Info className="h-8 w-8 text-blue-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Info</p>
              <p className="text-lg font-semibold text-gray-900">
                {logs.filter(log => log.severity === 'info').length}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <AlertTriangle className="h-8 w-8 text-yellow-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Warnings</p>
              <p className="text-lg font-semibold text-gray-900">
                {logs.filter(log => log.severity === 'warning').length}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center">
            <XCircle className="h-8 w-8 text-red-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Errors</p>
              <p className="text-lg font-semibold text-gray-900">
                {logs.filter(log => log.severity === 'error').length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
