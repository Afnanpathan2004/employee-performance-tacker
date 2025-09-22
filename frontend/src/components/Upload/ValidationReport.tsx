import { CheckCircle, AlertTriangle, XCircle, FileText } from 'lucide-react'
import type { ValidationReport as ValidationReportType } from '@/types'
import { cn } from '@/utils/cn'

interface ValidationReportProps {
  report: ValidationReportType
}

export function ValidationReport({ report }: ValidationReportProps) {
  const getStatusIcon = () => {
    if (report.is_valid) {
      return <CheckCircle className="h-5 w-5 text-success-600" />
    }
    return <XCircle className="h-5 w-5 text-danger-600" />
  }

  const getStatusColor = () => {
    if (report.is_valid) {
      return 'border-success-200 bg-success-50'
    }
    return 'border-danger-200 bg-danger-50'
  }

  const getStatusText = () => {
    if (report.is_valid) {
      return 'File validation passed'
    }
    return 'File validation failed'
  }

  const getStatusTextColor = () => {
    if (report.is_valid) {
      return 'text-success-800'
    }
    return 'text-danger-800'
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">Validation Report</h3>
        <div className={cn('flex items-center px-3 py-1 rounded-full border', getStatusColor())}>
          {getStatusIcon()}
          <span className={cn('ml-2 text-sm font-medium', getStatusTextColor())}>
            {getStatusText()}
          </span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6 sm:grid-cols-4">
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl font-semibold text-gray-900">
            {report.summary.total_rows}
          </div>
          <div className="text-sm text-gray-600">Total Rows</div>
        </div>
        <div className="text-center p-3 bg-success-50 rounded-lg">
          <div className="text-2xl font-semibold text-success-700">
            {report.summary.valid_rows}
          </div>
          <div className="text-sm text-success-600">Valid Rows</div>
        </div>
        <div className="text-center p-3 bg-danger-50 rounded-lg">
          <div className="text-2xl font-semibold text-danger-700">
            {report.summary.invalid_rows}
          </div>
          <div className="text-sm text-danger-600">Invalid Rows</div>
        </div>
        <div className="text-center p-3 bg-primary-50 rounded-lg">
          <div className="text-2xl font-semibold text-primary-700">
            {report.summary.columns_found.length}
          </div>
          <div className="text-sm text-primary-600">Columns Found</div>
        </div>
      </div>

      {/* Missing Columns */}
      {report.summary.missing_columns.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
            <AlertTriangle className="h-4 w-4 text-warning-500 mr-2" />
            Missing Required Columns
          </h4>
          <div className="flex flex-wrap gap-2">
            {report.summary.missing_columns.map((column) => (
              <span
                key={column}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-warning-100 text-warning-800"
              >
                {column}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Warnings */}
      {report.warnings.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
            <AlertTriangle className="h-4 w-4 text-warning-500 mr-2" />
            Warnings ({report.warnings.length})
          </h4>
          <div className="space-y-2">
            {report.warnings.slice(0, 5).map((warning, index) => (
              <div key={index} className="flex items-start p-2 bg-warning-50 border border-warning-200 rounded">
                <AlertTriangle className="h-4 w-4 text-warning-600 mr-2 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-warning-800">{warning}</span>
              </div>
            ))}
            {report.warnings.length > 5 && (
              <p className="text-sm text-gray-500">
                ... and {report.warnings.length - 5} more warnings
              </p>
            )}
          </div>
        </div>
      )}

      {/* Errors */}
      {report.errors.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
            <XCircle className="h-4 w-4 text-danger-500 mr-2" />
            Errors ({report.errors.length})
          </h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {report.errors.slice(0, 10).map((error, index) => (
              <div key={index} className="flex items-start p-2 bg-danger-50 border border-danger-200 rounded">
                <XCircle className="h-4 w-4 text-danger-600 mr-2 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-danger-800">
                  <span className="font-medium">Row {error.row}, Column {error.column}:</span>
                  <span className="ml-1">{error.error}</span>
                  {error.value && (
                    <span className="block text-xs text-danger-600 mt-1">
                      Value: "{error.value}"
                    </span>
                  )}
                </div>
              </div>
            ))}
            {report.errors.length > 10 && (
              <p className="text-sm text-gray-500">
                ... and {report.errors.length - 10} more errors
              </p>
            )}
          </div>
        </div>
      )}

      {/* Columns Found */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
          <FileText className="h-4 w-4 text-gray-500 mr-2" />
          Columns Found ({report.summary.columns_found.length})
        </h4>
        <div className="flex flex-wrap gap-2">
          {report.summary.columns_found.map((column) => (
            <span
              key={column}
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
            >
              {column}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
