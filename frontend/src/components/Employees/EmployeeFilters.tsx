import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { FilterOptions } from '@/types'

interface EmployeeFiltersProps {
  filters: FilterOptions
  onFiltersChange: (filters: FilterOptions) => void
}

// Mock data - in real app this would come from API
const departments = [
  'Engineering',
  'Sales',
  'Marketing',
  'HR',
  'Finance',
  'Operations',
  'Quality Assurance',
  'Research & Development'
]

const roles = [
  'Software Engineer',
  'Senior Software Engineer',
  'Team Lead',
  'Manager',
  'Senior Manager',
  'Director',
  'Sales Executive',
  'Sales Manager',
  'Marketing Specialist',
  'HR Specialist',
  'Financial Analyst',
  'Operations Manager'
]

export function EmployeeFilters({ filters, onFiltersChange }: EmployeeFiltersProps) {
  const [localFilters, setLocalFilters] = useState<FilterOptions>(filters)

  useEffect(() => {
    setLocalFilters(filters)
  }, [filters])

  const handleFilterChange = (key: keyof FilterOptions, value: any) => {
    const newFilters = { ...localFilters, [key]: value }
    setLocalFilters(newFilters)
    onFiltersChange(newFilters)
  }

  const clearFilter = (key: keyof FilterOptions) => {
    const newFilters = { ...localFilters }
    delete newFilters[key]
    setLocalFilters(newFilters)
    onFiltersChange(newFilters)
  }

  const clearAllFilters = () => {
    setLocalFilters({})
    onFiltersChange({})
  }

  const hasActiveFilters = Object.keys(localFilters).length > 0

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Department Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Department
          </label>
          <div className="relative">
            <select
              value={localFilters.department || ''}
              onChange={(e) => handleFilterChange('department', e.target.value || undefined)}
              className="input pr-8"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {localFilters.department && (
              <button
                onClick={() => clearFilter('department')}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Role Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Role
          </label>
          <div className="relative">
            <select
              value={localFilters.role || ''}
              onChange={(e) => handleFilterChange('role', e.target.value || undefined)}
              className="input pr-8"
            >
              <option value="">All Roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            {localFilters.role && (
              <button
                onClick={() => clearFilter('role')}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Performance Range Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Performance Score
          </label>
          <select
            value={
              localFilters.performance_range
                ? `${localFilters.performance_range[0]}-${localFilters.performance_range[1]}`
                : ''
            }
            onChange={(e) => {
              if (e.target.value) {
                const [min, max] = e.target.value.split('-').map(Number)
                handleFilterChange('performance_range', [min, max])
              } else {
                clearFilter('performance_range')
              }
            }}
            className="input"
          >
            <option value="">All Scores</option>
            <option value="80-100">Excellent (80-100)</option>
            <option value="60-79">Good (60-79)</option>
            <option value="40-59">Average (40-59)</option>
            <option value="0-39">Needs Improvement (0-39)</option>
          </select>
        </div>

        {/* Period Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Period
          </label>
          <input
            type="month"
            value={localFilters.period || ''}
            onChange={(e) => handleFilterChange('period', e.target.value || undefined)}
            className="input"
          />
        </div>
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
          {localFilters.department && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              Department: {localFilters.department}
              <button
                onClick={() => clearFilter('department')}
                className="ml-1 text-primary-600 hover:text-primary-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.role && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              Role: {localFilters.role}
              <button
                onClick={() => clearFilter('role')}
                className="ml-1 text-primary-600 hover:text-primary-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.performance_range && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              Score: {localFilters.performance_range[0]}-{localFilters.performance_range[1]}
              <button
                onClick={() => clearFilter('performance_range')}
                className="ml-1 text-primary-600 hover:text-primary-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.period && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              Period: {localFilters.period}
              <button
                onClick={() => clearFilter('period')}
                className="ml-1 text-primary-600 hover:text-primary-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
