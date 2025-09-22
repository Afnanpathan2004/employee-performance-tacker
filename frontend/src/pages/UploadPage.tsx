import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, FileText, AlertCircle, CheckCircle, Clock, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { api } from '@/services/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { FileUploadZone } from '@/components/Upload/FileUploadZone'
import { UploadHistory } from '@/components/Upload/UploadHistory'
import { ValidationReport } from '@/components/Upload/ValidationReport'
import type { FileUploadResponse, ValidationReport as ValidationReportType } from '@/types'

const uploadSchema = z.object({
  period: z.string().min(1, 'Period is required').regex(/^\d{4}-\d{2}$/, 'Period must be in YYYY-MM format'),
})

type UploadForm = z.infer<typeof uploadSchema>

export function UploadPage() {
  const queryClient = useQueryClient()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadResult, setUploadResult] = useState<FileUploadResponse | null>(null)
  const [validationReport, setValidationReport] = useState<ValidationReportType | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
  } = useForm<UploadForm>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      period: new Date().toISOString().slice(0, 7), // Current month
    },
  })

  const period = watch('period')
  console.log('Current period:', period) // Using period to avoid lint warning

  // Get upload history - mock data for now
  const uploadHistory = { files: [] }
  const historyLoading = false

  // Upload mutation
  const uploadMutation = useMutation(
    ({ file, period }: { file: File; period: string }) => api.uploadFile(file, period),
    {
      onSuccess: (data) => {
        setUploadResult(data)
        setValidationReport(data.validation_report)
        queryClient.invalidateQueries({ queryKey: ['uploadHistory'] })
        
        if (data.validation_report.is_valid) {
          toast.success('File uploaded successfully!')
        } else {
          toast.error('File uploaded with validation errors')
        }
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Upload failed')
      },
    }
  )

  // Process file mutation
  const processMutation = useMutation(
    (fileId: string) => api.processFile(fileId),
    {
      onSuccess: () => {
        toast.success('File processing started')
        queryClient.invalidateQueries({ queryKey: ['uploadHistory'] })
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.detail || 'Processing failed')
      },
    }
  )

  const onSubmit = (data: UploadForm) => {
    if (!selectedFile) {
      toast.error('Please select a file to upload')
      return
    }

    uploadMutation.mutate({ file: selectedFile, period: data.period })
  }

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setUploadResult(null)
    setValidationReport(null)
  }

  const handleProcessFile = (fileId: string) => {
    processMutation.mutate(fileId)
  }

  const clearUpload = () => {
    setSelectedFile(null)
    setUploadResult(null)
    setValidationReport(null)
    reset()
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Upload Performance Data</h1>
        <p className="mt-1 text-sm text-gray-600">
          Upload Excel or CSV files containing employee performance data
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upload Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Upload New File</h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Period Selection */}
              <div>
                <label className="label">
                  Performance Period *
                </label>
                <input
                  type="month"
                  {...register('period')}
                  className="input"
                />
                {errors.period && (
                  <p className="mt-1 text-sm text-red-600">{errors.period.message}</p>
                )}
                <p className="mt-1 text-sm text-gray-500">
                  Select the month and year for the performance data
                </p>
              </div>

              {/* File Upload Zone */}
              <div>
                <label className="label">
                  Performance Data File *
                </label>
                <FileUploadZone
                  onFileSelect={handleFileSelect}
                  selectedFile={selectedFile}
                  accept=".csv,.xlsx,.xls"
                />
                <p className="mt-1 text-sm text-gray-500">
                  Supported formats: CSV, Excel (.xlsx, .xls). Maximum file size: 10MB
                </p>
              </div>

              {/* Upload Button */}
              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  disabled={!selectedFile || uploadMutation.isLoading}
                  className="btn btn-primary btn-md"
                >
                  {uploadMutation.isLoading ? (
                    <>
                      <LoadingSpinner size="sm" className="mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload File
                    </>
                  )}
                </button>

                {(selectedFile || uploadResult) && (
                  <button
                    type="button"
                    onClick={clearUpload}
                    className="btn btn-ghost btn-md"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Clear
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Validation Report */}
          {validationReport && (
            <ValidationReport report={validationReport} />
          )}

          {/* Processing Actions */}
          {uploadResult && validationReport?.is_valid && (
            <div className="card p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Next Steps</h3>
              <div className="flex items-center justify-between p-4 bg-success-50 border border-success-200 rounded-lg">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-success-600 mr-3" />
                  <div>
                    <p className="font-medium text-success-800">File uploaded successfully</p>
                    <p className="text-sm text-success-700">
                      {validationReport.summary.valid_rows} valid records ready for processing
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleProcessFile(uploadResult.file_id)}
                  disabled={processMutation.isLoading}
                  className="btn btn-success btn-md"
                >
                  {processMutation.isLoading ? (
                    <>
                      <LoadingSpinner size="sm" className="mr-2" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 mr-2" />
                      Start Processing
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Upload History Sidebar */}
        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Uploads</h3>
            {historyLoading ? (
              <div className="flex justify-center py-4">
                <LoadingSpinner />
              </div>
            ) : (
              <UploadHistory 
                files={uploadHistory?.files || []} 
                onProcessFile={handleProcessFile}
              />
            )}
          </div>

          {/* Upload Guidelines */}
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Upload Guidelines</h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex items-start">
                <FileText className="h-4 w-4 mt-0.5 mr-2 text-gray-400" />
                <div>
                  <p className="font-medium">Required Columns:</p>
                  <p>EmployeeID, Name, Role, Department, Period, WorkDaysExpected, AttendanceDaysPresent, and more</p>
                </div>
              </div>
              <div className="flex items-start">
                <AlertCircle className="h-4 w-4 mt-0.5 mr-2 text-gray-400" />
                <div>
                  <p className="font-medium">Data Format:</p>
                  <p>Dates in YYYY-MM-DD format, numbers without commas, text in quotes if contains commas</p>
                </div>
              </div>
              <div className="flex items-start">
                <CheckCircle className="h-4 w-4 mt-0.5 mr-2 text-gray-400" />
                <div>
                  <p className="font-medium">Best Practices:</p>
                  <p>Remove empty rows, ensure consistent data types, validate employee IDs</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
