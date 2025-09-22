import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { format } from 'date-fns'
import type { PerformanceScore } from '@/types'
import { cn } from '@/utils/cn'

interface PerformanceScoreCardProps {
  score: PerformanceScore
}

export function PerformanceScoreCard({ score }: PerformanceScoreCardProps) {
  const getScoreColor = (scoreValue: number) => {
    if (scoreValue >= 80) return 'text-success-600 bg-success-100 border-success-200'
    if (scoreValue >= 60) return 'text-primary-600 bg-primary-100 border-primary-200'
    if (scoreValue >= 40) return 'text-warning-600 bg-warning-100 border-warning-200'
    return 'text-danger-600 bg-danger-100 border-danger-200'
  }

  const getScoreLabel = (scoreValue: number) => {
    if (scoreValue >= 80) return 'Excellent'
    if (scoreValue >= 60) return 'Good'
    if (scoreValue >= 40) return 'Average'
    return 'Needs Improvement'
  }

  const getTrendIcon = (scoreValue: number) => {
    if (scoreValue >= 70) return <TrendingUp className="h-4 w-4" />
    if (scoreValue >= 50) return <Minus className="h-4 w-4" />
    return <TrendingDown className="h-4 w-4" />
  }

  return (
    <div className="card p-6">
      <div className="text-center">
        <div className={cn(
          'inline-flex items-center justify-center w-24 h-24 rounded-full text-3xl font-bold border-4 mb-4',
          getScoreColor(score.performance_index)
        )}>
          {score.performance_index.toFixed(1)}
        </div>
        
        <h3 className="text-lg font-medium text-gray-900 mb-1">
          Overall Performance
        </h3>
        
        <div className={cn(
          'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border mb-2',
          getScoreColor(score.performance_index)
        )}>
          {getTrendIcon(score.performance_index)}
          <span className="ml-1">{getScoreLabel(score.performance_index)}</span>
        </div>
        
        <p className="text-xs text-gray-500">
          Computed on {format(new Date(score.computed_at), 'MMM dd, yyyy')}
        </p>
      </div>
      
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h4 className="text-sm font-medium text-gray-900 mb-3">Score Components</h4>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Attendance</span>
            <span className="text-sm font-medium">{score.attendance_score.toFixed(1)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Punctuality</span>
            <span className="text-sm font-medium">{score.punctuality_score.toFixed(1)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Output</span>
            <span className="text-sm font-medium">{score.output_score.toFixed(1)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Quality</span>
            <span className="text-sm font-medium">{score.quality_score.toFixed(1)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Behavior</span>
            <span className="text-sm font-medium">{score.behavior_score.toFixed(1)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Cost Efficiency</span>
            <span className="text-sm font-medium">{score.cost_score.toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
