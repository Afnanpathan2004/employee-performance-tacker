import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { FileText, Download, Users, Building, Eye, Trash2, Calendar } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { api } from '@/services/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const employeeReportSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required'),
  format: z.enum(['pdf', 'csv']).default('pdf'),
})

const departmentReportSchema = z.object({
  department: z.string().min(1, 'Department is required'),
  period: z.string().min(1, 'Period is required').regex(/^\d{4}-\d{2}$/, 'Period must be in YYYY-MM format'),
  format: z.enum(['pdf', 'csv']).default('pdf'),
})

type EmployeeReportForm = z.infer<typeof employeeReportSchema>
type DepartmentReportForm = z.infer<typeof departmentReportSchema>

interface GeneratedReport {
  id: string
  type: 'employee' | 'department'
  name: string
  format: 'pdf' | 'csv'
  generatedAt: Date
  blob?: Blob
  url?: string
}

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<'employee' | 'department'>('employee')
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>([])

  const employeeForm = useForm<EmployeeReportForm>({
    resolver: zodResolver(employeeReportSchema),
    defaultValues: { format: 'pdf' },
  })

  const departmentForm = useForm<DepartmentReportForm>({
    resolver: zodResolver(departmentReportSchema),
    defaultValues: { 
      format: 'pdf',
      period: new Date().toISOString().slice(0, 7), // Current month
    },
  })

  // Employee report mutation
  const employeeReportMutation = useMutation(
    ({ employeeId, format }: EmployeeReportForm) => api.generateEmployeeReport(employeeId, format),
    {
      onSuccess: (blob, variables) => {
        const reportId = `emp-${variables.employeeId}-${Date.now()}`
        const url = window.URL.createObjectURL(blob)
        const fileName = `employee-report-${variables.employeeId}.${variables.format}`
        
        const newReport: GeneratedReport = {
          id: reportId,
          type: 'employee',
          name: fileName,
          format: variables.format as 'pdf' | 'csv',
          generatedAt: new Date(),
          blob,
          url
        }
        
        setGeneratedReports(prev => [newReport, ...prev])
        
        // Auto-download
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        
        toast.success('Report generated and added to reports list')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Failed to generate report')
      },
    }
  )

  // Department report mutation
  const departmentReportMutation = useMutation(
    ({ department, period, format }: DepartmentReportForm) => 
      api.generateDepartmentReport(department, period, format),
    {
      onSuccess: (blob, variables) => {
        const reportId = `dept-${variables.department}-${variables.period}-${Date.now()}`
        const url = window.URL.createObjectURL(blob)
        const fileName = `department-report-${variables.department}-${variables.period}.${variables.format}`
        
        const newReport: GeneratedReport = {
          id: reportId,
          type: 'department',
          name: fileName,
          format: variables.format as 'pdf' | 'csv',
          generatedAt: new Date(),
          blob,
          url
        }
        
        setGeneratedReports(prev => [newReport, ...prev])
        
        // Auto-download
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        
        toast.success('Report generated and added to reports list')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Failed to generate report')
      },
    }
  )

  const onEmployeeReportSubmit = (data: EmployeeReportForm) => {
    employeeReportMutation.mutate(data)
  }

  const onDepartmentReportSubmit = (data: DepartmentReportForm) => {
    departmentReportMutation.mutate(data)
  }

  const handlePreviewReport = (report: GeneratedReport) => {
    if (report.format === 'pdf' && report.url) {
      // Open PDF in new window for preview
      window.open(report.url, '_blank')
    } else if (report.format === 'csv' && report.blob) {
      // For CSV, download directly
      const a = document.createElement('a')
      a.href = report.url!
      a.download = report.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }

  const handleDownloadReport = (report: GeneratedReport) => {
    if (report.url) {
      const a = document.createElement('a')
      a.href = report.url
      a.download = report.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      toast.success('Report downloaded')
    }
  }

  const handleDeleteReport = (reportId: string) => {
    setGeneratedReports(prev => {
      const report = prev.find(r => r.id === reportId)
      if (report?.url) {
        window.URL.revokeObjectURL(report.url)
      }
      return prev.filter(r => r.id !== reportId)
    })
    toast.success('Report removed')
  }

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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-600">
          Generate detailed performance reports for employees and departments
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('employee')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'employee'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Employee Reports
          </button>
          <button
            onClick={() => setActiveTab('department')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'department'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Building className="h-4 w-4 inline mr-2" />
            Department Reports
          </button>
        </nav>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Report Generation Form */}
        <div className="lg:col-span-2">
          {activeTab === 'employee' ? (
            <div className="card p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Generate Employee Report
              </h2>
              <form onSubmit={employeeForm.handleSubmit(onEmployeeReportSubmit)} className="space-y-4">
                <div>
                  <label className="label">Employee ID *</label>
                  <input
                    type="text"
                    {...employeeForm.register('employeeId')}
                    className="input"
                    placeholder="Enter employee ID (e.g., EMP001)"
                  />
                  {employeeForm.formState.errors.employeeId && (
                    <p className="mt-1 text-sm text-red-600">
                      {employeeForm.formState.errors.employeeId.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="label">Report Format</label>
                  <select {...employeeForm.register('format')} className="input">
                    <option value="pdf">PDF Report</option>
                    <option value="csv">CSV Data</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={employeeReportMutation.isLoading}
                  className="btn btn-primary btn-md w-full"
                >
                  {employeeReportMutation.isLoading ? (
                    <>
                      <LoadingSpinner size="sm" className="mr-2" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Generate Employee Report
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="card p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Generate Department Report
              </h2>
              <form onSubmit={departmentForm.handleSubmit(onDepartmentReportSubmit)} className="space-y-4">
                <div>
                  <label className="label">Department *</label>
                  <select {...departmentForm.register('department')} className="input">
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  {departmentForm.formState.errors.department && (
                    <p className="mt-1 text-sm text-red-600">
                      {departmentForm.formState.errors.department.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="label">Period *</label>
                  <input
                    type="month"
                    {...departmentForm.register('period')}
                    className="input"
                  />
                  {departmentForm.formState.errors.period && (
                    <p className="mt-1 text-sm text-red-600">
                      {departmentForm.formState.errors.period.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="label">Report Format</label>
                  <select {...departmentForm.register('format')} className="input">
                    <option value="pdf">PDF Report</option>
                    <option value="csv">CSV Data</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={departmentReportMutation.isLoading}
                  className="btn btn-primary btn-md w-full"
                >
                  {departmentReportMutation.isLoading ? (
                    <>
                      <LoadingSpinner size="sm" className="mr-2" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Generate Department Report
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Generated Reports List */}
        <div className="lg:col-span-1">
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Generated Reports</h3>
            
            {generatedReports.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-sm">No reports generated yet</p>
                <p className="text-gray-400 text-xs mt-1">Generate a report to see it here</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {generatedReports.map((report) => (
                  <div key={report.id} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {report.name}
                        </p>
                        <div className="flex items-center mt-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3 mr-1" />
                          {report.generatedAt.toLocaleString()}
                        </div>
                        <div className="flex items-center mt-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            report.type === 'employee' 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {report.type === 'employee' ? 'Employee' : 'Department'}
                          </span>
                          <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            report.format === 'pdf' 
                              ? 'bg-red-100 text-red-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {report.format.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handlePreviewReport(report)}
                          className="inline-flex items-center px-2 py-1 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          {report.format === 'pdf' ? 'Preview' : 'Open'}
                        </button>
                        <button
                          onClick={() => handleDownloadReport(report)}
                          className="inline-flex items-center px-2 py-1 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                        >
                          <Download className="h-3 w-3 mr-1" />
                          Download
                        </button>
                      </div>
                      <button
                        onClick={() => handleDeleteReport(report.id)}
                        className="inline-flex items-center px-2 py-1 text-xs font-medium text-red-600 hover:text-red-800 focus:outline-none"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Report Information Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Report Information</h3>
            
            {activeTab === 'employee' ? (
              <div className="space-y-4">
                <div className="flex items-start">
                  <FileText className="h-5 w-5 text-primary-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-gray-900">Employee Performance Report</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Comprehensive performance analysis including scores, trends, and recommendations for individual employees.
                    </p>
                  </div>
                </div>
                
                <div className="text-sm text-gray-600 space-y-2">
                  <h5 className="font-medium text-gray-900">Includes:</h5>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Overall performance index and breakdown</li>
                    <li>Attendance and punctuality metrics</li>
                    <li>Output and quality assessments</li>
                    <li>Behavioral analysis and cost efficiency</li>
                    <li>Performance trends over time</li>
                    <li>Detailed explanations and recommendations</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start">
                  <Building className="h-5 w-5 text-primary-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-gray-900">Department Summary Report</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Aggregated performance metrics and analysis for entire departments including team comparisons.
                    </p>
                  </div>
                </div>
                
                <div className="text-sm text-gray-600 space-y-2">
                  <h5 className="font-medium text-gray-900">Includes:</h5>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Department-wide performance averages</li>
                    <li>Employee distribution and rankings</li>
                    <li>Flagged employees requiring attention</li>
                    <li>Comparative analysis with other departments</li>
                    <li>Resource utilization and cost metrics</li>
                    <li>Actionable insights and recommendations</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Report Formats</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <FileText className="h-4 w-4 text-red-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">PDF Report</p>
                  <p className="text-sm text-gray-600">Formatted document with charts and detailed analysis</p>
                </div>
              </div>
              <div className="flex items-center">
                <FileText className="h-4 w-4 text-green-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">CSV Data</p>
                  <p className="text-sm text-gray-600">Raw data export for further analysis</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Tips</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <p>• Employee reports are generated in real-time based on latest data</p>
              <p>• Department reports include all active employees for the selected period</p>
              <p>• PDF reports include visual charts and detailed explanations</p>
              <p>• CSV exports can be imported into Excel or other analysis tools</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
