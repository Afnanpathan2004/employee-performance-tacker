import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Bell, 
  BellOff, 
  Check, 
  Trash2, 
  Settings,
  AlertCircle,
  Info,
  CheckCircle,
  Calendar
} from 'lucide-react'
import toast from 'react-hot-toast'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  read: boolean
  createdAt: string
  actionUrl?: string
  actionLabel?: string
}

export function NotificationsPage() {
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const queryClient = useQueryClient()

  // Mock notifications data
  const mockNotifications: Notification[] = [
    {
      id: '1',
      title: 'Performance Review Due',
      message: 'Your monthly performance review is due for completion by December 15th.',
      type: 'warning',
      read: false,
      createdAt: '2024-12-12T10:00:00Z',
      actionUrl: '/reports',
      actionLabel: 'Complete Review'
    },
    {
      id: '2',
      title: 'New Employee Added',
      message: 'John Doe has been added to the Engineering department.',
      type: 'info',
      read: false,
      createdAt: '2024-12-12T09:30:00Z',
      actionUrl: '/employees',
      actionLabel: 'View Employee'
    },
    {
      id: '3',
      title: 'Report Generated Successfully',
      message: 'Department performance report for November has been generated.',
      type: 'success',
      read: true,
      createdAt: '2024-12-11T16:45:00Z',
      actionUrl: '/reports',
      actionLabel: 'View Report'
    },
    {
      id: '4',
      title: 'System Maintenance Scheduled',
      message: 'System maintenance is scheduled for December 15th from 2:00 AM to 4:00 AM IST.',
      type: 'info',
      read: true,
      createdAt: '2024-12-11T14:20:00Z'
    },
    {
      id: '5',
      title: 'Data Export Failed',
      message: 'The employee data export failed due to a server error. Please try again.',
      type: 'error',
      read: false,
      createdAt: '2024-12-11T12:15:00Z',
      actionUrl: '/employees',
      actionLabel: 'Retry Export'
    },
    {
      id: '6',
      title: 'Performance Scores Updated',
      message: 'Performance scores have been automatically calculated for 25 employees.',
      type: 'success',
      read: true,
      createdAt: '2024-12-10T18:30:00Z'
    }
  ]

  const { data: notifications = mockNotifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => Promise.resolve(mockNotifications),
  })

  const markAsReadMutation = useMutation({
    mutationFn: (notificationId: string) => {
      // Mock API call
      return Promise.resolve(notificationId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllAsReadMutation = useMutation({
    mutationFn: () => {
      // Mock API call
      return Promise.resolve()
    },
    onSuccess: () => {
      toast.success('All notifications marked as read')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const deleteNotificationMutation = useMutation({
    mutationFn: (notificationId: string) => {
      // Mock API call
      return Promise.resolve(notificationId)
    },
    onSuccess: () => {
      toast.success('Notification deleted')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const filteredNotifications = notifications.filter(notification => {
    const matchesReadFilter = filter === 'all' || 
                             (filter === 'read' && notification.read) ||
                             (filter === 'unread' && !notification.read)
    const matchesTypeFilter = !typeFilter || notification.type === typeFilter
    
    return matchesReadFilter && matchesTypeFilter
  })

  const unreadCount = notifications.filter(n => !n.read).length

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'warning': return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case 'error': return <AlertCircle className="h-5 w-5 text-red-500" />
      default: return <Info className="h-5 w-5 text-blue-500" />
    }
  }

  const getNotificationBorder = (type: string) => {
    switch (type) {
      case 'success': return 'border-l-green-500'
      case 'warning': return 'border-l-yellow-500'
      case 'error': return 'border-l-red-500'
      default: return 'border-l-blue-500'
    }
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
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Bell className="h-6 w-6 mr-3" />
            Notifications
            {unreadCount > 0 && (
              <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-1">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Stay updated with system activities and important alerts
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => markAllAsReadMutation.mutate()}
            disabled={markAllAsReadMutation.isLoading || unreadCount === 0}
            className="btn btn-secondary btn-md"
          >
            {markAllAsReadMutation.isLoading ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <Check className="h-4 w-4 mr-2" />
            )}
            Mark All Read
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                filter === 'all' 
                  ? 'bg-primary-100 text-primary-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                filter === 'unread' 
                  ? 'bg-primary-100 text-primary-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              onClick={() => setFilter('read')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                filter === 'read' 
                  ? 'bg-primary-100 text-primary-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Read ({notifications.length - unreadCount})
            </button>
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input w-auto"
          >
            <option value="">All Types</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>

          <div className="text-sm text-gray-600">
            {filteredNotifications.length} notifications
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="card p-8 text-center">
            <BellOff className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
            <p className="text-gray-600">
              {filter === 'unread' 
                ? "You're all caught up! No unread notifications."
                : "No notifications match your current filters."}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notification) => (
            <div
              key={notification.id}
              className={`card p-4 border-l-4 ${getNotificationBorder(notification.type)} ${
                !notification.read ? 'bg-blue-50' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h3 className={`text-sm font-medium ${
                        !notification.read ? 'text-gray-900' : 'text-gray-700'
                      }`}>
                        {notification.title}
                      </h3>
                      {!notification.read && (
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-600">
                      {notification.message}
                    </p>
                    <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(notification.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {notification.actionUrl && (
                      <div className="mt-3">
                        <a
                          href={notification.actionUrl}
                          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                        >
                          {notification.actionLabel}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  {!notification.read && (
                    <button
                      onClick={() => markAsReadMutation.mutate(notification.id)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                      title="Mark as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotificationMutation.mutate(notification.id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                    title="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Notification Settings */}
      <div className="card p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
          <Settings className="h-5 w-5 mr-2" />
          Notification Preferences
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">Email Notifications</h4>
              <p className="text-sm text-gray-600">Receive notifications via email</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">Performance Alerts</h4>
              <p className="text-sm text-gray-600">Get notified about performance reviews and deadlines</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">System Updates</h4>
              <p className="text-sm text-gray-600">Receive notifications about system maintenance and updates</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-gray-900">Report Notifications</h4>
              <p className="text-sm text-gray-600">Get notified when reports are generated or fail</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200">
          <button className="btn btn-primary btn-md">
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  )
}
