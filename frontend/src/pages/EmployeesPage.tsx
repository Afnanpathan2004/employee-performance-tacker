import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Filter, Users, Download } from 'lucide-react'
import { api } from '@/services/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { EmployeeTable } from '@/components/Employees/EmployeeTable'
import { EmployeeFilters } from '@/components/Employees/EmployeeFilters'
import { cn } from '@/utils/cn'
import type { FilterOptions } from '@/types'

export function EmployeesPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState<FilterOptions>({})
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)
  const limit = 20

  const { data: employeesData, isLoading, error } = useQuery({
    queryKey: ['employees', { page, limit, search: searchTerm, ...filters }],
    queryFn: () => api.getEmployees({
      page,
      limit,
      search: searchTerm || undefined,
      department: filters.department,
      role: filters.role,
    }),
    keepPreviousData: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1) // Reset to first page when searching
  }

  const handleFilterChange = (newFilters: FilterOptions) => {
    setFilters(newFilters)
    setPage(1) // Reset to first page when filtering
  }

  const handleExport = () => {
    // TODO: Implement CSV export
    console.log('Export employees')
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-gray-200 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage and view employee performance data
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExport}
              className="btn btn-secondary btn-md"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex items-center space-x-4">
          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 max-w-lg">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </form>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'btn btn-md',
              showFilters ? 'btn-primary' : 'btn-secondary'
            )}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </button>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="card p-4">
            <EmployeeFilters
              filters={filters}
              onFiltersChange={handleFilterChange}
            />
          </div>
        )}
      </div>

      {/* Results Summary */}
      {employeesData && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center">
            <Users className="h-4 w-4 mr-2" />
            Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, employeesData.pagination.total)} of {employeesData.pagination.total} employees
          </div>
          {(searchTerm || Object.keys(filters).length > 0) && (
            <button
              onClick={() => {
                setSearchTerm('')
                setFilters({})
                setPage(1)
              }}
              className="text-primary-600 hover:text-primary-700"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Employee Table */}
      <div className="card">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-600">
            Error loading employees. Please try again.
          </div>
        ) : employeesData && employeesData.employees.length > 0 ? (
          <EmployeeTable
            employees={employeesData?.employees || []}
            pagination={employeesData?.pagination}
            currentPage={page}
            onPageChange={setPage}
          />
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium mb-2">No employees found</h3>
            <p>
              {searchTerm || Object.keys(filters).length > 0
                ? 'Try adjusting your search or filters'
                : 'No employees have been added yet'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
