import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/utils/cn'

interface DashboardCardProps {
  title: string
  value: string
  icon: LucideIcon
  trend?: string
  trendUp?: boolean
  variant?: 'default' | 'warning' | 'success' | 'danger'
}

export function DashboardCard({
  title,
  value,
  icon: Icon,
  trend,
  trendUp,
  variant = 'default'
}: DashboardCardProps) {
  const variants = {
    default: 'bg-white border-gray-200',
    warning: 'bg-warning-50 border-warning-200',
    success: 'bg-success-50 border-success-200',
    danger: 'bg-danger-50 border-danger-200',
  }

  const iconVariants = {
    default: 'text-primary-600 bg-primary-100',
    warning: 'text-warning-600 bg-warning-100',
    success: 'text-success-600 bg-success-100',
    danger: 'text-danger-600 bg-danger-100',
  }

  return (
    <div className={cn('card p-6', variants[variant])}>
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={cn('p-3 rounded-lg', iconVariants[variant])}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
        <div className="ml-4 flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <div className="flex items-baseline">
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
            {trend && (
              <div className={cn(
                'ml-2 flex items-center text-sm font-medium',
                trendUp ? 'text-success-600' : 'text-danger-600'
              )}>
                {trendUp ? (
                  <TrendingUp className="h-4 w-4 mr-1" />
                ) : (
                  <TrendingDown className="h-4 w-4 mr-1" />
                )}
                {trend}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
