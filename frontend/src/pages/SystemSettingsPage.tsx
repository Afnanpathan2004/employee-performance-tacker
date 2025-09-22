import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Settings, 
  Save, 
  Database, 
  Mail, 
  Shield, 
  Clock,
  HardDrive,
  Zap
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

const systemSettingsSchema = z.object({
  // General Settings
  companyName: z.string().min(1, 'Company name is required'),
  companyLogo: z.string().optional(),
  timezone: z.string(),
  dateFormat: z.enum(['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']),
  
  // Performance Settings
  performanceReviewCycle: z.enum(['monthly', 'quarterly', 'biannual', 'annual']),
  autoCalculateScores: z.boolean(),
  scoreThresholds: z.object({
    excellent: z.number().min(0).max(100),
    good: z.number().min(0).max(100),
    average: z.number().min(0).max(100),
    poor: z.number().min(0).max(100),
  }),
  
  // Email Settings
  emailNotifications: z.boolean(),
  smtpServer: z.string().optional(),
  smtpPort: z.number().optional(),
  smtpUsername: z.string().optional(),
  smtpPassword: z.string().optional(),
  
  // Security Settings
  passwordMinLength: z.number().min(6).max(50),
  requireSpecialChars: z.boolean(),
  sessionTimeout: z.number().min(15).max(480), // minutes
  twoFactorAuth: z.boolean(),
  
  // Data Retention
  dataRetentionPeriod: z.number().min(1).max(120), // months
  autoBackup: z.boolean(),
  backupFrequency: z.enum(['daily', 'weekly', 'monthly']),
})

type SystemSettingsForm = z.infer<typeof systemSettingsSchema>

export function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState<'general' | 'performance' | 'email' | 'security' | 'data'>('general')
  const queryClient = useQueryClient()

  // Mock settings data
  const mockSettings: SystemSettingsForm = {
    companyName: 'Tata Motors',
    companyLogo: '',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    performanceReviewCycle: 'monthly',
    autoCalculateScores: true,
    scoreThresholds: {
      excellent: 90,
      good: 75,
      average: 60,
      poor: 40,
    },
    emailNotifications: true,
    smtpServer: 'smtp.company.com',
    smtpPort: 587,
    smtpUsername: 'noreply@company.com',
    smtpPassword: '',
    passwordMinLength: 8,
    requireSpecialChars: true,
    sessionTimeout: 120,
    twoFactorAuth: false,
    dataRetentionPeriod: 36,
    autoBackup: true,
    backupFrequency: 'daily',
  }

  const { data: settings = mockSettings, isLoading } = useQuery({
    queryKey: ['systemSettings'],
    queryFn: () => Promise.resolve(mockSettings),
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<SystemSettingsForm>({
    resolver: zodResolver(systemSettingsSchema),
    defaultValues: settings,
  })

  const updateSettingsMutation = useMutation({
    mutationFn: (data: SystemSettingsForm) => {
      // Mock API call
      return new Promise(resolve => setTimeout(() => resolve(data), 1000))
    },
    onSuccess: () => {
      toast.success('Settings updated successfully')
      queryClient.invalidateQueries({ queryKey: ['systemSettings'] })
    },
    onError: () => {
      toast.error('Failed to update settings')
    },
  })

  const testEmailMutation = useMutation({
    mutationFn: () => {
      // Mock API call
      return new Promise(resolve => setTimeout(resolve, 2000))
    },
    onSuccess: () => {
      toast.success('Test email sent successfully')
    },
    onError: () => {
      toast.error('Failed to send test email')
    },
  })

  const onSubmit = (data: SystemSettingsForm) => {
    updateSettingsMutation.mutate(data)
  }

  React.useEffect(() => {
    if (settings) {
      reset(settings)
    }
  }, [settings, reset])

  const tabs = [
    { id: 'general', label: 'General', icon: Settings },
    { id: 'performance', label: 'Performance', icon: Zap },
    { id: 'email', label: 'Email', icon: Mail },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'data', label: 'Data & Backup', icon: Database },
  ]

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
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
        <p className="mt-1 text-sm text-gray-600">
          Configure system-wide settings and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Navigation */}
        <div className="lg:col-span-1">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                    activeTab === tab.id
                      ? 'bg-primary-100 text-primary-700 border-primary-200'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-3" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* General Settings */}
            {activeTab === 'general' && (
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">General Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="label">Company Name</label>
                    <input
                      type="text"
                      {...register('companyName')}
                      className="input"
                    />
                    {errors.companyName && (
                      <p className="mt-1 text-sm text-red-600">{errors.companyName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label">Company Logo URL</label>
                    <input
                      type="url"
                      {...register('companyLogo')}
                      className="input"
                      placeholder="https://example.com/logo.png"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Timezone</label>
                      <select {...register('timezone')} className="input">
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="America/New_York">America/New_York (EST)</option>
                        <option value="Europe/London">Europe/London (GMT)</option>
                        <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                        <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
                      </select>
                    </div>

                    <div>
                      <label className="label">Date Format</label>
                      <select {...register('dateFormat')} className="input">
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Performance Settings */}
            {activeTab === 'performance' && (
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="label">Performance Review Cycle</label>
                    <select {...register('performanceReviewCycle')} className="input">
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="biannual">Bi-annual</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('autoCalculateScores')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Auto-calculate performance scores
                    </label>
                  </div>

                  <div>
                    <h4 className="text-md font-medium text-gray-900 mb-3">Score Thresholds</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="label">Excellent (≥)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          {...register('scoreThresholds.excellent', { valueAsNumber: true })}
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">Good (≥)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          {...register('scoreThresholds.good', { valueAsNumber: true })}
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">Average (≥)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          {...register('scoreThresholds.average', { valueAsNumber: true })}
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">Poor (≥)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          {...register('scoreThresholds.poor', { valueAsNumber: true })}
                          className="input"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Email Settings */}
            {activeTab === 'email' && (
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Email Settings</h3>
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('emailNotifications')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable email notifications
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">SMTP Server</label>
                      <input
                        type="text"
                        {...register('smtpServer')}
                        className="input"
                        placeholder="smtp.gmail.com"
                      />
                    </div>
                    <div>
                      <label className="label">SMTP Port</label>
                      <input
                        type="number"
                        {...register('smtpPort', { valueAsNumber: true })}
                        className="input"
                        placeholder="587"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label">SMTP Username</label>
                    <input
                      type="email"
                      {...register('smtpUsername')}
                      className="input"
                      placeholder="noreply@company.com"
                    />
                  </div>

                  <div>
                    <label className="label">SMTP Password</label>
                    <input
                      type="password"
                      {...register('smtpPassword')}
                      className="input"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => testEmailMutation.mutate()}
                      disabled={testEmailMutation.isLoading}
                      className="btn btn-secondary btn-md"
                    >
                      {testEmailMutation.isLoading ? (
                        <>
                          <LoadingSpinner size="sm" className="mr-2" />
                          Sending Test Email...
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4 mr-2" />
                          Send Test Email
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Security Settings */}
            {activeTab === 'security' && (
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Security Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="label">Minimum Password Length</label>
                    <input
                      type="number"
                      min="6"
                      max="50"
                      {...register('passwordMinLength', { valueAsNumber: true })}
                      className="input"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('requireSpecialChars')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Require special characters in passwords
                    </label>
                  </div>

                  <div>
                    <label className="label">Session Timeout (minutes)</label>
                    <input
                      type="number"
                      min="15"
                      max="480"
                      {...register('sessionTimeout', { valueAsNumber: true })}
                      className="input"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('twoFactorAuth')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable two-factor authentication
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Data & Backup Settings */}
            {activeTab === 'data' && (
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Data & Backup Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="label">Data Retention Period (months)</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      {...register('dataRetentionPeriod', { valueAsNumber: true })}
                      className="input"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      How long to keep employee performance data
                    </p>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('autoBackup')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Enable automatic backups
                    </label>
                  </div>

                  <div>
                    <label className="label">Backup Frequency</label>
                    <select {...register('backupFrequency')} className="input">
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <h4 className="text-md font-medium text-gray-900 mb-3">System Information</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center">
                        <HardDrive className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-gray-600">Storage Used:</span>
                        <span className="ml-2 font-medium">2.4 GB / 10 GB</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-gray-600">Last Backup:</span>
                        <span className="ml-2 font-medium">2 hours ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Save Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={updateSettingsMutation.isLoading}
                className="btn btn-primary btn-md"
              >
                {updateSettingsMutation.isLoading ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Settings
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
