import React from 'react'

interface UploadedFile {
  id: string
  original_filename: string
  upload_period: string
  uploaded_at: string
  processed_at?: string
  processing_status: ProcessingStatusType
  records_processed?: number
  records_failed?: number
  processing_error?: string
}

type ProcessingStatusType = 'uploaded' | 'queued' | 'processing' | 'completed' | 'completed_with_errors' | 'failed'

interface ProcessingStatusProps {
  file: UploadedFile
  onRefresh?: () => void
}

const Clock = () => <span>🕐</span>
const CheckCircle = () => <span>✅</span>
const XCircle = () => <span>❌</span>
const AlertTriangle = () => <span>⚠️</span>
const RefreshCw = ({ className }: { className?: string }) => <span className={className}>🔄</span>

const cn = (...classes: string[]) => classes.filter(Boolean).join(' ')

const format = (date: Date, formatStr: string) => {
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
}

export function ProcessingStatus({ file, onRefresh }: ProcessingStatusProps) {
  const getStatusConfig = (status: ProcessingStatusType) => {
    switch (status) {
      case 'uploaded':
        return {
          icon: Clock,
          color: 'text-gray-600 bg-gray-100 border-gray-200',
          title: 'Ready for Processing',
          description: 'File has been uploaded and validated successfully'
        }
      case 'queued':
        return {
          icon: Clock,
          color: 'text-primary-600 bg-primary-100 border-primary-200',
          title: 'Queued for Processing',
          description: 'File is in the processing queue'
        }
      case 'processing':
        return {
          icon: RefreshCw,
          color: 'text-primary-600 bg-primary-100 border-primary-200',
          title: 'Processing in Progress',
          description: 'Performance scores are being computed'
        }
      case 'completed':
        return {
          icon: CheckCircle,
          color: 'text-success-600 bg-success-100 border-success-200',
          title: 'Processing Completed',
          description: 'All records have been processed successfully'
        }
      case 'completed_with_errors':
        return {
          icon: AlertTriangle,
          color: 'text-warning-600 bg-warning-100 border-warning-200',
          title: 'Completed with Errors',
          description: 'Processing completed but some records failed'
        }
      case 'failed':
        return {
          icon: XCircle,
          color: 'text-danger-600 bg-danger-100 border-danger-200',
          title: 'Processing Failed',
          description: 'An error occurred during processing'
        }
      default:
        return {
          icon: Clock,
          color: 'text-gray-600 bg-gray-100 border-gray-200',
          title: 'Unknown Status',
          description: 'Status information unavailable'
        }
    }
  }

  const config = getStatusConfig(file.processing_status)
  const Icon = config.icon

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">Processing Status</h3>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
            title="Refresh status"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className={cn('border rounded-lg p-4', config.color)}>
        <div className="flex items-center mb-3">
          <Icon className={cn(
            'h-6 w-6 mr-3',
            file.processing_status === 'processing' && 'animate-spin'
          )} />
          <div>
            <h4 className="font-medium">{config.title}</h4>
            <p className="text-sm opacity-90">{config.description}</p>
          </div>
        </div>

        {/* File Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium">File:</span>
            <span className="ml-1">{file.original_filename}</span>
          </div>
          <div>
            <span className="font-medium">Period:</span>
            <span className="ml-1">{file.upload_period}</span>
          </div>
          <div>
            <span className="font-medium">Uploaded:</span>
            <span className="ml-1">{format(new Date(file.uploaded_at), 'MMM dd, yyyy HH:mm')}</span>
          </div>
          {file.processed_at && (
            <div>
              <span className="font-medium">Processed:</span>
              <span className="ml-1">{format(new Date(file.processed_at), 'MMM dd, yyyy HH:mm')}</span>
            </div>
          )}
        </div>

        {/* Processing Results */}
        {(file.records_processed !== null || file.records_failed !== null) && (
          <div className="mt-4 pt-4 border-t border-current border-opacity-20">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem' }}>
              {file.records_processed !== null && (
                <div>
                  <span style={{ fontWeight: '500' }}>Records Processed:</span>
                  <span style={{ marginLeft: '0.25rem' }}>{file.records_processed}</span>
                </div>
              )}
              {file.records_failed !== null && file.records_failed > 0 && (
                <div>
                  <span style={{ fontWeight: '500' }}>Records Failed:</span>
                  <span style={{ marginLeft: '0.25rem' }}>{file.records_failed}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Error Details */}
        {file.processing_error && (
          <div className="mt-4 pt-4 border-t border-current border-opacity-20">
            <h5 className="font-medium mb-2">Error Details:</h5>
            <div className="text-sm bg-white bg-opacity-50 rounded p-2 max-h-32 overflow-y-auto">
              {file.processing_error.split('\n').map((line, index) => (
                <div key={index}>{line}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
