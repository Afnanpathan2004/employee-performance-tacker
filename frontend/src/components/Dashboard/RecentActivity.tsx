import { Clock, Upload, User, FileText, AlertTriangle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

// Mock data - in real app this would come from API
const mockActivities = [
  {
    id: '1',
    type: 'file_upload',
    message: 'Performance data uploaded for July 2025',
    user: 'HR Manager',
    timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
    icon: Upload,
    color: 'text-primary-600'
  },
  {
    id: '2',
    type: 'employee_flagged',
    message: 'Employee John Doe flagged for review',
    user: 'System',
    timestamp: new Date(Date.now() - 1000 * 60 * 45), // 45 minutes ago
    icon: AlertTriangle,
    color: 'text-warning-600'
  },
  {
    id: '3',
    type: 'report_generated',
    message: 'Department report generated for Engineering',
    user: 'Manager',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    icon: FileText,
    color: 'text-success-600'
  },
  {
    id: '4',
    type: 'user_login',
    message: 'Admin user logged in',
    user: 'Admin',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3), // 3 hours ago
    icon: User,
    color: 'text-gray-600'
  },
  {
    id: '5',
    type: 'processing_complete',
    message: 'Batch processing completed for 150 records',
    user: 'System',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4), // 4 hours ago
    icon: Clock,
    color: 'text-primary-600'
  }
]

export function RecentActivity() {
  return (
    <div className="space-y-4">
      {mockActivities.map((activity) => (
        <div key={activity.id} className="flex items-start space-x-3">
          <div className={`flex-shrink-0 p-2 rounded-lg bg-gray-100 ${activity.color}`}>
            <activity.icon className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-900">{activity.message}</p>
            <div className="flex items-center mt-1 text-xs text-gray-500">
              <span>{activity.user}</span>
              <span className="mx-1">•</span>
              <span>{formatDistanceToNow(activity.timestamp, { addSuffix: true })}</span>
            </div>
          </div>
        </div>
      ))}
      
      <div className="text-center pt-4 border-t border-gray-100">
        <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
          View all activity
        </button>
      </div>
    </div>
  )
}
