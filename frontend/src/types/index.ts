// API Response Types
export interface User {
  id: string
  username: string
  email: string
  full_name: string
  role: UserRole
  department?: string
  is_active: boolean
  created_at: string
  last_login?: string
}

export enum UserRole {
  ADMIN = 'admin',
  HR = 'hr',
  MANAGER = 'manager',
  VIEWER = 'viewer',
}

export interface Employee {
  employee_id: string
  name: string
  role: string
  department: string
  hire_date: string
  current_salary: number
  cost_center: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface PerformanceRecord {
  id: string
  employee_id: string
  period: string
  work_days_expected: number
  attendance_days_present: number
  late_count: number
  absence_unexcused: number
  leaves_approved: number
  project_deliverables_completed: number
  expected_deliverables: number
  quality_issues: number
  manager_remarks?: string
  disciplinary_remarks?: string
  overtime_hours: number
  customer_complaints: number
  revenue_generated: number
  source_file_id: string
  created_at: string
}

export interface PerformanceScore {
  id: string
  performance_record_id: string
  computation_config_id?: string
  attendance_score: number
  punctuality_score: number
  output_score: number
  quality_score: number
  behavior_score: number
  cost_score: number
  performance_index: number
  explanation: PerformanceExplanation
  computed_at: string
}

export interface PerformanceExplanation {
  summary: string
  breakdown: {
    attendance: string
    punctuality: string
    output: string
    quality: string
    behavior: string
    cost: string
  }
  recommendations: string[]
  flags: string[]
}

export interface DashboardSummary {
  total_employees: number
  total_records: number
  average_performance: number
  flagged_employees: number
  department_summaries: DepartmentSummary[]
  recent_uploads: number
  processing_queue: number
}

export interface DepartmentSummary {
  department: string
  employee_count: number
  average_score: number
  flagged_count: number
}

export interface EmployeePerformance {
  employee: Employee
  latest_score?: PerformanceScore
  performance_trend: PerformanceTrend[]
  flags: string[]
}

export interface PerformanceTrend {
  period: string
  performance_index: number
  attendance_score: number
  quality_score: number
  behavior_score: number
}

export interface UploadedFile {
  id: string
  filename: string
  original_filename: string
  file_size: number
  upload_period: string
  processing_status: ProcessingStatus
  uploaded_by: string
  uploaded_at: string
  processed_at?: string
  records_processed?: number
  records_failed?: number
  processing_error?: string
  s3_key: string
}

export enum ProcessingStatus {
  UPLOADED = 'uploaded',
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  COMPLETED_WITH_ERRORS = 'completed_with_errors',
  FAILED = 'failed',
}

export interface ProcessingResponse {
  file_id: string
  status: string
  message: string
  correlation_id: string
}

// API Request Types
export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

export interface FileUploadResponse {
  file_id: string
  filename: string
  validation_report: ValidationReport
  s3_url?: string
}

export interface ValidationReport {
  is_valid: boolean
  errors: ValidationError[]
  warnings: string[]
  summary: {
    total_rows: number
    valid_rows: number
    invalid_rows: number
    columns_found: string[]
    missing_columns: string[]
  }
}

export interface ValidationError {
  row: number
  column: string
  error: string
  value?: any
}

// UI State Types
export interface TableColumn<T = any> {
  key: keyof T
  label: string
  sortable?: boolean
  render?: (value: any, row: T) => React.ReactNode
}

export interface FilterOptions {
  department?: string
  role?: string
  performance_range?: [number, number]
  period?: string
  status?: ProcessingStatus
}

export interface PaginationInfo {
  page: number
  limit: number
  total: number
  total_pages: number
}

// Chart Data Types
export interface ChartData {
  name: string
  value: number
  color?: string
}

export interface TrendData {
  period: string
  [key: string]: number | string
}

// Error Types
export interface ApiError {
  detail: string
  status_code: number
}

export interface FormErrors {
  [key: string]: string
}
