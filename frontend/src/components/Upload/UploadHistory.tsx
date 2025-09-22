import { format } from 'date-fns'
import { FileText, Clock, CheckCircle, XCircle, AlertTriangle, Play } from 'lucide-react'
import type { UploadedFile, ProcessingStatus } from '@/types'
import { cn } from '@/utils/cn'

interface UploadHistoryProps {
  files: UploadedFile[]
  onProcessFile: (fileId: string) => void
}

export function UploadHistory({ files, onProcessFile }: UploadHistoryProps) {
  const getStatusIcon = (status: ProcessingStatus) => {
    switch (status) {
      case ProcessingStatus.UPLOADED:
        return <Clock className="h-4 w-4 text-gray-500" />
      case ProcessingStatus.QUEUED:
        return <Clock className="h-4 w-4 text-primary-500" />
      case ProcessingStatus.PROCESSING:
        return <Clock className="h-4 w-4 text-primary-500 animate-spin" />
      case ProcessingStatus.COMPLETED:
        return <CheckCircle className="h-4 w-4 text-success-500" />
      case ProcessingStatus.COMPLETED_WITH_ERRORS:
        return <AlertTriangle className="h-4 w-4 text-warning-500" />
      case ProcessingStatus.FAILED:
        return <XCircle className="h-4 w-4 text-danger-500" />
      default:
        return <FileText className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: ProcessingStatus) => {
    switch (status) {
      case ProcessingStatus.UPLOADED:
        return 'text-gray-600 bg-gray-100'
      case ProcessingStatus.QUEUED:
        return 'text-primary-600 bg-primary-100'
      case ProcessingStatus.PROCESSING:
        return 'text-primary-600 bg-primary-100'
      case ProcessingStatus.COMPLETED:
        return 'text-success-600 bg-success-100'
      case ProcessingStatus.COMPLETED_WITH_ERRORS:
        return 'text-warning-600 bg-warning-100'
      case ProcessingStatus.FAILED:
        return 'text-danger-600 bg-danger-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusText = (status: ProcessingStatus) => {
    switch (status) {
      case ProcessingStatus.UPLOADED:
        return 'Uploaded'
      case ProcessingStatus.QUEUED:
        return 'Queued'
      case ProcessingStatus.PROCESSING:
        return 'Processing'
      case ProcessingStatus.COMPLETED:
        return 'Completed'
      case ProcessingStatus.COMPLETED_WITH_ERRORS:
        return 'Completed with Errors'
      case ProcessingStatus.FAILED:
        return 'Failed'
      default:
        return 'Unknown'
    }
  }

  const canProcess = (status: ProcessingStatus) => {
    return status === ProcessingStatus.UPLOADED || status === ProcessingStatus.FAILED
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  if (files.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <FileText className="h-8 w-8 mx-auto mb-2 text-gray-300" />
        <p>No files uploaded yet</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {files.map((file) => (
        <div key={file.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1 min-w-0">
              <div className="flex-shrink-0 mt-1">
                <FileText className="h-4 w-4 text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {file.original_filename}
                </p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                    getStatusColor(file.processing_status)
                  )}>
                    {getStatusIcon(file.processing_status)}
                    <span className="ml-1">{getStatusText(file.processing_status)}</span>
                  </span>
                  <span className="text-xs text-gray-500">
                    {file.upload_period}
                  </span>
                </div>
                <div className="flex items-center space-x-2 mt-1 text-xs text-gray-500">
                  <span>{formatFileSize(file.file_size)}</span>
                  <span>•</span>
                  <span>{format(new Date(file.uploaded_at), 'MMM dd, HH:mm')}</span>
                </div>
                
                {/* Processing Results */}
                {file.records_processed !== null && (
                  <div className="mt-2 text-xs text-gray-600">
                    <span className="text-success-600">{file.records_processed} processed</span>
                    {file.records_failed && file.records_failed > 0 && (
                      <>
                        <span className="mx-1">•</span>
                        <span className="text-danger-600">{file.records_failed} failed</span>
                      </>
                    )}
                  </div>
                )}
                
                {/* Error Message */}
                {file.processing_error && (
                  <div className="mt-2 p-2 bg-danger-50 border border-danger-200 rounded text-xs text-danger-700">
                    {file.processing_error.split('\n')[0]} {/* Show first line only */}
                  </div>
                )}
              </div>
            </div>
            
            {/* Action Button */}
            {canProcess(file.processing_status) && (
              <button
                onClick={() => onProcessFile(file.id)}
                className="ml-2 p-1 text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded"
                title="Process file"
              >
                <Play className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
