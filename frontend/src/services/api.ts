import axios, { AxiosInstance, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import type {
  User,
  Employee,
  EmployeePerformance,
  DashboardSummary,
  UploadedFile,
  FileUploadResponse,
  ProcessingResponse,
  LoginRequest,
  LoginResponse,
  ApiError,
  PaginationInfo,
  FilterOptions,
} from '@/types'

class ApiClient {
  private client: AxiosInstance
  private token: string | null = null

  constructor() {
    this.client = axios.create({
      baseURL: '/api/v1',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.clearToken()
          window.location.href = '/login'
        } else if (error.response?.status >= 500) {
          toast.error('Server error. Please try again later.')
        } else if (error.response?.data?.detail) {
          toast.error(error.response.data.detail)
        }
        return Promise.reject(error)
      }
    )

    // Load token from localStorage
    this.loadToken()
  }

  private loadToken() {
    const stored = localStorage.getItem('auth_token')
    if (stored) {
      this.token = stored
    }
  }

  private saveToken(token: string) {
    this.token = token
    localStorage.setItem('auth_token', token)
  }

  private clearToken() {
    this.token = null
    localStorage.removeItem('auth_token')
  }

  // Auth endpoints
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.client.post<LoginResponse>('/auth/login', credentials)
    this.saveToken(response.data.access_token)
    return response.data
  }

  async logout(): Promise<void> {
    try {
      await this.client.post('/auth/logout')
    } finally {
      this.clearToken()
    }
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<User>('/auth/me')
    return response.data
  }

  // Dashboard endpoints
  async getDashboardSummary(): Promise<DashboardSummary> {
    const response = await this.client.get<DashboardSummary>('/dashboard/summary')
    return response.data
  }

  async getFlaggedEmployees(limit = 10): Promise<EmployeePerformance[]> {
    const response = await this.client.get<EmployeePerformance[]>('/dashboard/flagged', {
      params: { limit }
    })
    return response.data
  }

  // Employee endpoints
  async getEmployees(params?: {
    page?: number
    limit?: number
    department?: string
    role?: string
    search?: string
  }): Promise<{ employees: Employee[]; pagination: PaginationInfo }> {
    const response = await this.client.get('/employees', { params })
    return response.data
  }

  async getEmployee(employeeId: string): Promise<Employee> {
    const response = await this.client.get<Employee>(`/employees/${employeeId}`)
    return response.data
  }

  async getEmployeePerformance(employeeId: string): Promise<EmployeePerformance> {
    const response = await this.client.get<EmployeePerformance>(`/employees/${employeeId}/performance`)
    return response.data
  }

  // File upload endpoints
  async uploadFile(file: File, period: string): Promise<FileUploadResponse> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('period', period)

    const response = await this.client.post<FileUploadResponse>('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  }

  async getUploadedFiles(params?: {
    page?: number
    limit?: number
    status?: string
  }): Promise<{ files: UploadedFile[]; pagination: PaginationInfo }> {
    const response = await this.client.get('/upload/files', { params })
    return response.data
  }

  async getFileStatus(fileId: string): Promise<UploadedFile> {
    const response = await this.client.get<UploadedFile>(`/upload/status/${fileId}`)
    return response.data
  }

  // Processing endpoints
  async processFile(fileId: string): Promise<ProcessingResponse> {
    const response = await this.client.post<ProcessingResponse>(`/processing/process/${fileId}`)
    return response.data
  }

  async reprocessFile(fileId: string): Promise<ProcessingResponse> {
    const response = await this.client.post<ProcessingResponse>(`/processing/reprocess/${fileId}`)
    return response.data
  }

  async getProcessingStatus(fileId: string): Promise<UploadedFile> {
    const response = await this.client.get<UploadedFile>(`/processing/status/${fileId}`)
    return response.data
  }

  async getQueueStatus(): Promise<{
    status_summary: Record<string, number>
    queued_files: Array<{ file_id: string; filename: string; uploaded_at: string }>
    processing_files: Array<{ file_id: string; filename: string; uploaded_at: string }>
  }> {
    const response = await this.client.get('/processing/queue/status')
    return response.data
  }

  // Reports endpoints
  async generateEmployeeReport(employeeId: string, format = 'pdf'): Promise<Blob> {
    const response = await this.client.get(`/reports/employee/${employeeId}`, {
      params: { format },
      responseType: 'blob',
    })
    return response.data
  }

  async generateDepartmentReport(department: string, period: string, format = 'pdf'): Promise<Blob> {
    const response = await this.client.get(`/reports/department/${department}`, {
      params: { period, format },
      responseType: 'blob',
    })
    return response.data
  }

  // Admin endpoints
  async getSystemStats(): Promise<{
    total_employees: number
    total_records: number
    total_files: number
    active_users: number
    storage_used: string
    last_processing: string
  }> {
    const response = await this.client.get('/admin/stats')
    return response.data
  }

  async getComputationConfig(): Promise<{
    id: string
    name: string
    weights: Record<string, number>
    thresholds: Record<string, number>
    active: boolean
    created_at: string
  }> {
    const response = await this.client.get('/admin/config')
    return response.data
  }

  async updateComputationConfig(config: {
    name: string
    weights: Record<string, number>
    thresholds: Record<string, number>
  }): Promise<void> {
    await this.client.put('/admin/config', config)
  }
}

// Create singleton instance
export const api = new ApiClient()

// Export for use in React Query
export default api
