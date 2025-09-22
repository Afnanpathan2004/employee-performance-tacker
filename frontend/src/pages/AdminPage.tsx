import React, { useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Settings, Activity, Save, Users, FileSearch, Database } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { api } from '@/services/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { SystemStats } from '@/components/Admin/SystemStats'

const configSchema = z.object({
  name: z.string().min(1, 'Configuration name is required'),
  weights: z.object({
    attendance: z.number().min(0, 'Must be >= 0').max(1, 'Must be <= 1'),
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

const DEFAULT_VALUES: ConfigForm = {
  name: '',
  weights: {
    attendance: 0,
    punctuality: 0,
    output: 0,
    quality: 0,
    behavior: 0,
    cost: 0,
  },
  thresholds: {
    excellent: 85,
    good: 70,
    average: 50,
  },
}

export function AdminPage() {
  const [activeTab, setActiveTab] = React.useState<'overview' | 'config'>('overview')
  const queryClient = useQueryClient()

  const adminQuickActions = useMemo(() => [
    {
      title: 'User Management',
      description: 'Manage user accounts, roles, and permissions',
      href: '/admin/users',
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      title: 'System Settings',
      description: 'Configure system-wide settings and preferences',
      href: '/admin/settings',
      icon: Settings,
      color: 'bg-green-500',
    },
    {
      title: 'Audit Logs',
      description: 'View system activities and security logs',
      href: '/admin/audit',
      icon: FileSearch,
      color: 'bg-purple-500',
    },
    {
      title: 'Data Management',
      description: 'Backup, restore, and manage system data',
      href: '/admin/data',
      icon: Database,
      color: 'bg-orange-500',
    },
  ], [])

  // Get system stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['systemStats'],
    queryFn: api.getSystemStats,
    refetchInterval: 30_000,
  })

  // Get current configuration
  const { data: config, isLoading: configLoading } = useQuery({
    queryKey: ['computationConfig'],
    queryFn: api.getComputationConfig,
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ConfigForm>({
    resolver: zodResolver(configSchema),
    defaultValues: DEFAULT_VALUES,
    mode: 'onChange',
  })

  // Update configuration mutation
  const updateConfigMutation = useMutation(api.updateComputationConfig, {
    onSuccess: () => {
      toast.success('Configuration updated successfully')
      queryClient.invalidateQueries({ queryKey: ['computationConfig'] })
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.detail || error?.message || 'Failed to update configuration'
      toast.error(msg)
    },
  })

  // Initialize form when config loads
  React.useEffect(() => {
    if (config) {
      // Safely pick values from config ensuring the form doesn't receive undefined
      reset({
        name: config.name ?? DEFAULT_VALUES.name,
        weights: {
          attendance: Number(config.weights?.attendance ?? DEFAULT_VALUES.weights.attendance),
          punctuality: Number(config.weights?.punctuality ?? DEFAULT_VALUES.weights.punctuality),
          output: Number(config.weights?.output ?? DEFAULT_VALUES.weights.output),
          quality: Number(config.weights?.quality ?? DEFAULT_VALUES.weights.quality),
          behavior: Number(config.weights?.behavior ?? DEFAULT_VALUES.weights.behavior),
          cost: Number(config.weights?.cost ?? DEFAULT_VALUES.weights.cost),
        },
        thresholds: {
          excellent: Number(config.thresholds?.excellent ?? DEFAULT_VALUES.thresholds.excellent),
          good: Number(config.thresholds?.good ?? DEFAULT_VALUES.thresholds.good),
          average: Number(config.thresholds?.average ?? DEFAULT_VALUES.thresholds.average),
        },
      })
    }
  }, [config, reset])

  const onSubmit = (data: ConfigForm) => {
    // Prevent saving when weight total is far from 1.0
    const total = Object.values(data.weights).reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0)
    if (Math.abs(total - 1) >= 0.01) {
      toast.error('Weights must sum to 1.0 (within ±0.01). Adjust before saving.')
      return
    }

    updateConfigMutation.mutate(data)
  }

  // Watch weights to calculate total (robust to NaN)
  const watchedWeights = watch('weights')
  const totalWeight = React.useMemo(() => {
    if (!watchedWeights) return 0
    return Object.values(watchedWeights).reduce((sum, w) => {
      const n = typeof w === 'number' && !isNaN(w) ? w : 0
      return sum + n
    }, 0)
  }, [watchedWeights])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
        <p className="mt-1 text-sm text-gray-600">System administration and configuration</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {adminQuickActions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.href}
              to={action.href}
              className="card p-6 hover:shadow-lg transition-shadow duration-200 group"
              aria-label={action.title}
            >
              <div className="flex items-center">
                <div className={`flex-shrink-0 p-3 rounded-lg ${action.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900 group-hover:text-primary-600">{action.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{action.description}</p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            aria-current={activeTab === 'overview' ? 'page' : undefined}
          >
            <Activity className="h-4 w-4 inline mr-2" />
            System Overview
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'config'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            aria-current={activeTab === 'config' ? 'page' : undefined}
          >
            <Settings className="h-4 w-4 inline mr-2" />
            Configuration
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {statsLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <SystemStats stats={stats} />
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Configuration Form */}
            <div className="lg:col-span-2">
              <div className="card p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">Performance Scoring Configuration</h2>

                {configLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <LoadingSpinner />
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
                    {/* Configuration Name */}
                    <div>
                      <label className="label">Configuration Name</label>
                      <input
                        type="text"
                        {...register('name')}
                        className="input"
                        placeholder="e.g., Default Scoring Config"
                        aria-invalid={!!errors.name}
                      />
                      {errors.name && (
                        <p className="mt-1 text-sm text-red-600">{errors.name.message as string}</p>
                      )}
                    </div>

                    {/* Weights Section */}
                    <div>
                      <h3 className="text-md font-medium text-gray-900 mb-3">Performance Component Weights</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {(
                          [
                            ['attendance', 'Attendance Weight'],
                            ['punctuality', 'Punctuality Weight'],
                            ['output', 'Output Weight'],
                            ['quality', 'Quality Weight'],
                            ['behavior', 'Behavior Weight'],
                            ['cost', 'Cost Efficiency Weight'],
                          ] as const
                        ).map(([key, label]) => {
                          const fieldName = `weights.${key}` as const
                          // @ts-ignore - register types for nested keys
                          return (
                            <div key={key}>
                              <label className="label">{label}</label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                max="1"
                                {...register(fieldName, { valueAsNumber: true })}
                                className="input"
                                aria-invalid={!!(errors.weights && (errors.weights as any)[key])}
                              />
                              {/* Field-level zod messages (if any) */}
                              {errors.weights && (errors.weights as any)[key] && (
                                <p className="mt-1 text-sm text-red-600">{(errors.weights as any)[key]?.message}</p>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {/* Weight Total Indicator */}
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Total Weight:</span>
                          <span className={`text-sm font-medium ${
                            Math.abs(totalWeight - 1) < 0.01 ? 'text-success-600' : 'text-warning-600'
                          }`}>{totalWeight.toFixed(2)}</span>
                        </div>
                        {Math.abs(totalWeight - 1) >= 0.01 && (
                          <p className="text-xs text-warning-600 mt-1">Warning: Weights should sum to 1.0 for optimal scoring</p>
                        )}
                      </div>
                    </div>

                    {/* Thresholds Section */}
                    <div>
                      <h3 className="text-md font-medium text-gray-900 mb-3">Performance Thresholds</h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="label">Excellent Threshold</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            {...register('thresholds.excellent', { valueAsNumber: true })}
                            className="input"
                            aria-invalid={!!errors.thresholds?.excellent}
                          />
                          {errors.thresholds?.excellent && (
                            <p className="mt-1 text-sm text-red-600">{errors.thresholds.excellent.message}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">Score ≥ this value</p>
                        </div>

                        <div>
                          <label className="label">Good Threshold</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            {...register('thresholds.good', { valueAsNumber: true })}
                            className="input"
                            aria-invalid={!!errors.thresholds?.good}
                          />
                          {errors.thresholds?.good && (
                            <p className="mt-1 text-sm text-red-600">{errors.thresholds.good.message}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">Score ≥ this value</p>
                        </div>

                        <div>
                          <label className="label">Average Threshold</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            {...register('thresholds.average', { valueAsNumber: true })}
                            className="input"
                            aria-invalid={!!errors.thresholds?.average}
                          />
                          {errors.thresholds?.average && (
                            <p className="mt-1 text-sm text-red-600">{errors.thresholds.average.message}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">Score ≥ this value</p>
                        </div>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={updateConfigMutation.isLoading || Math.abs(totalWeight - 1) >= 0.01}
                        className="btn btn-primary btn-md"
                        aria-disabled={updateConfigMutation.isLoading || Math.abs(totalWeight - 1) >= 0.01}
                      >
                        {updateConfigMutation.isLoading ? (
                          <>
                            <LoadingSpinner size="sm" className="mr-2" />
                            Saving...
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
                )}
              </div>
            </div>

            {/* Configuration Info Sidebar */}
            <div className="space-y-6">
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Configuration Guide</h3>
                <div className="space-y-4 text-sm text-gray-600">
                  <div>
                    <h4 className="font-medium text-gray-900">Weights</h4>
                    <p>Control the importance of each performance component. Higher weights give more influence to that component in the overall score.</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Thresholds</h4>
                    <p>Define score ranges for performance categories. Scores above the threshold qualify for that performance level.</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Best Practices</h4>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Ensure weights sum to 1.0</li>
                      <li>Set thresholds in descending order</li>
                      <li>Test changes with sample data</li>
                      <li>Document configuration changes</li>
                    </ul>
                  </div>
                </div>
              </div>

              {config && (
                <div className="card p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Current Configuration</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Name:</span>
                      <span className="font-medium">{config.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Active:</span>
                      <span className={config.active ? 'text-success-600' : 'text-gray-600'}>{config.active ? 'Yes' : 'No'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Created:</span>
                      <span className="font-medium">{new Date(config.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
