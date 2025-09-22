import { useQuery } from '@tanstack/react-query'
import { Users, FileText, AlertTriangle, TrendingUp, Clock } from 'lucide-react'
import { api } from '@/services/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { DashboardCard } from '@/components/Dashboard/DashboardCard'
import { PerformanceChart } from '@/components/Dashboard/PerformanceChart'
import { DepartmentSummary } from '@/components/Dashboard/DepartmentSummary'
import { FlaggedEmployees } from '@/components/Dashboard/FlaggedEmployees'
import { RecentActivity } from '@/components/Dashboard/RecentActivity'

export function DashboardPage() {
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: api.getDashboardSummary,
    refetchInterval: 30000, // Refresh every 30 seconds
  })

  const { isLoading: flaggedLoading } = useQuery({
    queryKey: ['flaggedEmployees'],
    queryFn: () => api.getEmployees({ limit: 10 }),
    refetchInterval: 60000, // Refresh every minute
  })

  const { data: processingQueue } = useQuery({
    queryKey: ['processingQueue'],
    queryFn: api.getQueueStatus,
    refetchInterval: 10000, // Refresh every 10 seconds
  })

  if (summaryLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Overview of employee performance metrics and system status
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total Employees"
          value={summary?.total_employees?.toLocaleString() || '0'}
          icon={Users}
          trend={summary?.total_employees ? '+12%' : undefined}
          trendUp={true}
        />
        <DashboardCard
          title="Performance Records"
          value={summary?.total_records?.toLocaleString() || '0'}
          icon={FileText}
          trend={summary?.total_records ? '+8%' : undefined}
          trendUp={true}
        />
        <DashboardCard
          title="Average Performance"
          value={summary?.average_performance?.toFixed(1) || '0.0'}
          icon={TrendingUp}
          trend={summary?.average_performance ? '+2.3' : undefined}
          trendUp={summary?.average_performance ? summary.average_performance > 70 : false}
        />
        <DashboardCard
          title="Flagged Employees"
          value={summary?.flagged_employees?.toString() || '0'}
          icon={AlertTriangle}
          trend={summary?.flagged_employees ? '-5%' : undefined}
          trendUp={false}
          variant="warning"
        />
      </div>

      {/* Processing Queue Status */}
      {processingQueue && processingQueue.queued_files && processingQueue.queued_files.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <Clock className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-sm font-medium text-blue-800">Processing Status</h3>
          </div>
          <div className="mt-2 text-sm text-blue-700">
            {processingQueue.processing_files && processingQueue.processing_files.length > 0 && (
              <p>{processingQueue.processing_files.length} file(s) currently processing</p>
            )}
            {processingQueue.queued_files && processingQueue.queued_files.length > 0 && (
              <p>{processingQueue.queued_files.length} file(s) in queue</p>
            )}
          </div>
        </div>
      )}

      {/* Charts and Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Performance Distribution Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Performance Distribution
          </h3>
          <PerformanceChart data={summary?.department_summaries || []} />
        </div>

        {/* Department Summary */}
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Department Overview
          </h3>
          <DepartmentSummary departments={summary?.department_summaries || []} />
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Flagged Employees */}
        <div className="lg:col-span-2">
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Employees Requiring Attention
            </h3>
            {flaggedLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : (
              <FlaggedEmployees employees={[]} />
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Recent Activity
          </h3>
          <RecentActivity />
        </div>
      </div>
    </div>
  )
}
