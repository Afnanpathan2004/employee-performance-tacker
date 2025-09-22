import { Settings, Save, RotateCcw } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const configSchema = z.object({
  name: z.string().min(1, 'Configuration name is required'),
  weights: z.object({
    attendance: z.number().min(0).max(1),
    punctuality: z.number().min(0).max(1),
    output: z.number().min(0).max(1),
    quality: z.number().min(0).max(1),
    behavior: z.number().min(0).max(1),
    cost: z.number().min(0).max(1),
  }),
  thresholds: z.object({
    excellent: z.number().min(0).max(100),
    good: z.number().min(0).max(100),
    average: z.number().min(0).max(100),
  }),
})

type ConfigForm = z.infer<typeof configSchema>

interface ConfigurationPanelProps {
  config?: ConfigForm
  onSave: (config: ConfigForm) => void
  isLoading?: boolean
}

export function ConfigurationPanel({ config, onSave, isLoading }: ConfigurationPanelProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ConfigForm>({
    resolver: zodResolver(configSchema),
    defaultValues: config,
  })

  const weights = watch('weights')
  const totalWeight = weights ? Object.values(weights).reduce((sum, weight) => sum + weight, 0) : 0

  const onSubmit = (data: ConfigForm) => {
    onSave(data)
  }

  const resetToDefaults = () => {
    reset({
      name: 'Default Configuration',
      weights: {
        attendance: 0.2,
        punctuality: 0.15,
        output: 0.25,
        quality: 0.2,
        behavior: 0.1,
        cost: 0.1,
      },
      thresholds: {
        excellent: 85,
        good: 70,
        average: 55,
      },
    })
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-medium text-gray-900 flex items-center">
          <Settings className="h-5 w-5 mr-2" />
          Performance Scoring Configuration
        </h2>
        <button
          type="button"
          onClick={resetToDefaults}
          className="btn btn-outline btn-sm"
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          Reset to Defaults
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Configuration Name */}
        <div>
          <label className="label">Configuration Name</label>
          <input
            type="text"
            {...register('name')}
            className="input"
            placeholder="e.g., Default Scoring Config"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        {/* Weights Section */}
        <div>
          <h3 className="text-md font-medium text-gray-900 mb-3">
            Performance Component Weights
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Define how much each component contributes to the overall performance score.
          </p>
          
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Attendance Weight</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...register('weights.attendance', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Days present vs total working days</p>
            </div>
            <div>
              <label className="label">Punctuality Weight</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...register('weights.punctuality', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">On-time arrival performance</p>
            </div>
            <div>
              <label className="label">Output Weight</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...register('weights.output', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Productivity and task completion</p>
            </div>
            <div>
              <label className="label">Quality Weight</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...register('weights.quality', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Work quality and accuracy</p>
            </div>
            <div>
              <label className="label">Behavior Weight</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...register('weights.behavior', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Professional conduct and teamwork</p>
            </div>
            <div>
              <label className="label">Cost Efficiency Weight</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                {...register('weights.cost', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Resource utilization efficiency</p>
            </div>
          </div>
          
          {/* Weight Total Indicator */}
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Total Weight:</span>
              <span className={`text-sm font-medium ${
                Math.abs(totalWeight - 1) < 0.01 ? 'text-success-600' : 'text-warning-600'
              }`}>
                {totalWeight.toFixed(2)}
              </span>
            </div>
            {Math.abs(totalWeight - 1) >= 0.01 && (
              <p className="text-xs text-warning-600 mt-1">
                Warning: Weights should sum to 1.0 for optimal scoring
              </p>
            )}
          </div>
        </div>

        {/* Thresholds Section */}
        <div>
          <h3 className="text-md font-medium text-gray-900 mb-3">
            Performance Category Thresholds
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Set score ranges that define different performance levels.
          </p>
          
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Excellent Threshold</label>
              <input
                type="number"
                min="0"
                max="100"
                {...register('thresholds.excellent', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Score ≥ this value = Excellent</p>
            </div>
            <div>
              <label className="label">Good Threshold</label>
              <input
                type="number"
                min="0"
                max="100"
                {...register('thresholds.good', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Score ≥ this value = Good</p>
            </div>
            <div>
              <label className="label">Average Threshold</label>
              <input
                type="number"
                min="0"
                max="100"
                {...register('thresholds.average', { valueAsNumber: true })}
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">Score ≥ this value = Average</p>
            </div>
          </div>
          
          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-700">
              <strong>Note:</strong> Scores below the Average threshold are categorized as "Needs Improvement"
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary btn-md"
          >
            {isLoading ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Saving Configuration...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Configuration
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
