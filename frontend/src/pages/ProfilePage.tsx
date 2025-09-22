import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  User, 
  Calendar, 
  Edit, 
  Save, 
  Camera,
  Shield,
  Key,
  Bell
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

const profileSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  location: z.string().optional(),
  bio: z.string().optional(),
})

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type ProfileForm = z.infer<typeof profileSchema>
type PasswordForm = z.infer<typeof passwordSchema>

interface UserProfile {
  id: string
  username: string
  fullName: string
  email: string
  phone?: string
  department?: string
  position?: string
  location?: string
  bio?: string
  avatar?: string
  role: string
  joinedAt: string
  lastLogin?: string
}

export function ProfilePage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'preferences'>('profile')
  const [isEditing, setIsEditing] = useState(false)
  const queryClient = useQueryClient()

  // Mock user profile data
  const mockProfile: UserProfile = {
    id: '1',
    username: 'admin',
    fullName: 'System Administrator',
    email: 'admin@company.com',
    phone: '+91 98765 43210',
    department: 'IT',
    position: 'System Administrator',
    location: 'Mumbai, India',
    bio: 'Experienced system administrator with 5+ years in enterprise software management.',
    role: 'admin',
    joinedAt: '2024-01-15T10:00:00Z',
    lastLogin: '2024-12-12T08:30:00Z'
  }

  const { data: profile = mockProfile, isLoading } = useQuery({
    queryKey: ['userProfile'],
    queryFn: () => Promise.resolve(mockProfile),
  })

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
    reset: resetProfile,
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  })

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
    reset: resetPassword,
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  const updateProfileMutation = useMutation({
    mutationFn: (data: ProfileForm) => {
      // Mock API call
      return new Promise(resolve => setTimeout(() => resolve(data), 1000))
    },
    onSuccess: () => {
      toast.success('Profile updated successfully')
      setIsEditing(false)
      queryClient.invalidateQueries({ queryKey: ['userProfile'] })
    },
    onError: () => {
      toast.error('Failed to update profile')
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: (_data: PasswordForm) => {
      // Mock API call
      return new Promise(resolve => setTimeout(resolve, 1000))
    },
    onSuccess: () => {
      toast.success('Password changed successfully')
      resetPassword()
    },
    onError: () => {
      toast.error('Failed to change password')
    },
  })

  React.useEffect(() => {
    if (profile) {
      resetProfile(profile)
    }
  }, [profile, resetProfile])

  const onProfileSubmit = (data: ProfileForm) => {
    updateProfileMutation.mutate(data)
  }

  const onPasswordSubmit = (data: PasswordForm) => {
    changePasswordMutation.mutate(data)
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'preferences', label: 'Preferences', icon: Bell },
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
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage your account settings and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Profile Navigation */}
        <div className="lg:col-span-1">
          {/* Profile Summary */}
          <div className="card p-6 mb-6">
            <div className="text-center">
              <div className="relative inline-block">
                <div className="h-20 w-20 rounded-full bg-primary-100 flex items-center justify-center mx-auto">
                  <span className="text-primary-600 font-medium text-xl">
                    {profile.fullName.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                <button className="absolute bottom-0 right-0 bg-white rounded-full p-1 shadow-md border border-gray-200 hover:bg-gray-50">
                  <Camera className="h-4 w-4 text-gray-600" />
                </button>
              </div>
              <h3 className="mt-3 text-lg font-medium text-gray-900">{profile.fullName}</h3>
              <p className="text-sm text-gray-600">@{profile.username}</p>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 mt-2">
                <Shield className="h-3 w-3 mr-1" />
                {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
              </span>
            </div>
          </div>

          {/* Navigation */}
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

        {/* Profile Content */}
        <div className="lg:col-span-3">
          {/* Profile Information */}
          {activeTab === 'profile' && (
            <div className="card p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium text-gray-900">Profile Information</h3>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="btn btn-secondary btn-md"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  {isEditing ? 'Cancel' : 'Edit Profile'}
                </button>
              </div>

              <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="label">Full Name</label>
                    <input
                      type="text"
                      {...registerProfile('fullName')}
                      disabled={!isEditing}
                      className="input"
                    />
                    {profileErrors.fullName && (
                      <p className="mt-1 text-sm text-red-600">{profileErrors.fullName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      {...registerProfile('email')}
                      disabled={!isEditing}
                      className="input"
                    />
                    {profileErrors.email && (
                      <p className="mt-1 text-sm text-red-600">{profileErrors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label">Phone</label>
                    <input
                      type="tel"
                      {...registerProfile('phone')}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Department</label>
                    <input
                      type="text"
                      {...registerProfile('department')}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Position</label>
                    <input
                      type="text"
                      {...registerProfile('position')}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Location</label>
                    <input
                      type="text"
                      {...registerProfile('location')}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Bio</label>
                  <textarea
                    {...registerProfile('bio')}
                    disabled={!isEditing}
                    rows={4}
                    className="input"
                    placeholder="Tell us about yourself..."
                  />
                </div>

                {isEditing && (
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updateProfileMutation.isLoading}
                      className="btn btn-primary btn-md"
                    >
                      {updateProfileMutation.isLoading ? (
                        <>
                          <LoadingSpinner size="sm" className="mr-2" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                )}
              </form>

              {/* Account Information */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h4 className="text-md font-medium text-gray-900 mb-4">Account Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">Joined:</span>
                    <span className="ml-2 font-medium">{new Date(profile.joinedAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">Last Login:</span>
                    <span className="ml-2 font-medium">
                      {profile.lastLogin ? new Date(profile.lastLogin).toLocaleString() : 'Never'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Change Password */}
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                  <Key className="h-5 w-5 mr-2" />
                  Change Password
                </h3>
                <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
                  <div>
                    <label className="label">Current Password</label>
                    <input
                      type="password"
                      {...registerPassword('currentPassword')}
                      className="input"
                    />
                    {passwordErrors.currentPassword && (
                      <p className="mt-1 text-sm text-red-600">{passwordErrors.currentPassword.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label">New Password</label>
                    <input
                      type="password"
                      {...registerPassword('newPassword')}
                      className="input"
                    />
                    {passwordErrors.newPassword && (
                      <p className="mt-1 text-sm text-red-600">{passwordErrors.newPassword.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="label">Confirm New Password</label>
                    <input
                      type="password"
                      {...registerPassword('confirmPassword')}
                      className="input"
                    />
                    {passwordErrors.confirmPassword && (
                      <p className="mt-1 text-sm text-red-600">{passwordErrors.confirmPassword.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={changePasswordMutation.isLoading}
                    className="btn btn-primary btn-md"
                  >
                    {changePasswordMutation.isLoading ? (
                      <>
                        <LoadingSpinner size="sm" className="mr-2" />
                        Changing Password...
                      </>
                    ) : (
                      'Change Password'
                    )}
                  </button>
                </form>
              </div>

              {/* Two-Factor Authentication */}
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Two-Factor Authentication</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <button className="btn btn-secondary btn-md">
                    Enable 2FA
                  </button>
                </div>
              </div>

              {/* Login Sessions */}
              <div className="card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Active Sessions</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Current Session</p>
                      <p className="text-xs text-gray-600">Windows • Chrome • 192.168.1.100</p>
                    </div>
                    <span className="text-xs text-green-600 font-medium">Active</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preferences */}
          {activeTab === 'preferences' && (
            <div className="card p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-6">Preferences</h3>
              <div className="space-y-6">
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-3">Notifications</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Email Notifications</p>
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
                        <p className="text-sm font-medium text-gray-900">Performance Alerts</p>
                        <p className="text-sm text-gray-600">Get notified about performance reviews</p>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-3">Display</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="label">Language</label>
                      <select className="input w-full">
                        <option value="en">English</option>
                        <option value="hi">Hindi</option>
                        <option value="mr">Marathi</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Timezone</label>
                      <select className="input w-full">
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="America/New_York">America/New_York (EST)</option>
                        <option value="Europe/London">Europe/London (GMT)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button className="btn btn-primary btn-md">
                    Save Preferences
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
