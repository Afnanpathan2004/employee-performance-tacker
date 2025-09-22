import React, { useState } from 'react'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('Dashboard')
  const [employees, setEmployees] = useState([
    { id: 1, name: 'John Doe', department: 'Engineering', role: 'Senior Developer', score: 85, status: 'Active', email: 'john.doe@company.com', phone: '+1-555-0101', hireDate: '2022-01-15', salary: 95000 },
    { id: 2, name: 'Jane Smith', department: 'Sales', role: 'Account Manager', score: 92, status: 'Active', email: 'jane.smith@company.com', phone: '+1-555-0102', hireDate: '2021-03-22', salary: 87000 },
    { id: 3, name: 'Mike Johnson', department: 'HR', role: 'HR Specialist', score: 78, status: 'Active', email: 'mike.johnson@company.com', phone: '+1-555-0103', hireDate: '2023-06-10', salary: 72000 },
    { id: 4, name: 'Sarah Wilson', department: 'Marketing', role: 'Marketing Coordinator', score: 88, status: 'Active', email: 'sarah.wilson@company.com', phone: '+1-555-0104', hireDate: '2022-09-05', salary: 68000 },
    { id: 5, name: 'David Brown', department: 'Engineering', role: 'Frontend Developer', score: 91, status: 'Active', email: 'david.brown@company.com', phone: '+1-555-0105', hireDate: '2023-02-14', salary: 82000 },
    { id: 6, name: 'Lisa Chen', department: 'Sales', role: 'Sales Director', score: 96, status: 'Active', email: 'lisa.chen@company.com', phone: '+1-555-0106', hireDate: '2020-11-30', salary: 125000 },
    { id: 7, name: 'Robert Taylor', department: 'Marketing', role: 'Content Manager', score: 83, status: 'Active', email: 'robert.taylor@company.com', phone: '+1-555-0107', hireDate: '2022-07-18', salary: 65000 },
    { id: 8, name: 'Emily Davis', department: 'HR', role: 'Recruiter', score: 89, status: 'Active', email: 'emily.davis@company.com', phone: '+1-555-0108', hireDate: '2023-01-09', salary: 58000 }
  ])
  const [loginData, setLoginData] = useState({
    username: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [showSignUp, setShowSignUp] = useState(false)
  const [signUpData, setSignUpData] = useState({
    username: '',
    email: '',
    fullName: '',
    password: '',
    confirmPassword: ''
  })
  const [reportData, setReportData] = useState<any>(null)
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportType, setReportType] = useState('')
  const [showEmployeeModal, setShowEmployeeModal] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterDepartment, setFilterDepartment] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState('asc')
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [generatingReport, setGeneratingReport] = useState(false)
  const [selectedEmployeeProfile, setSelectedEmployeeProfile] = useState<any>(null)
  const [showEmployeeProfile, setShowEmployeeProfile] = useState(false)
  const [employeeFormData, setEmployeeFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    role: '',
    salary: '',
    hireDate: '',
    status: 'Active'
  })
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [employeeToDelete, setEmployeeToDelete] = useState<any>(null)

  // Authentication state
  const [authToken, setAuthToken] = useState<string | null>(localStorage.getItem('auth_token'))
  const [currentUser, setCurrentUser] = useState<any>(null)

  const loginWithAPI = async (username: string, password: string) => {
    // Mock login for development
    const mockUsers = {
      'admin': { username: 'admin', role: 'admin', email: 'admin@company.com' },
      'hr_manager': { username: 'hr_manager', role: 'hr', email: 'hr@company.com' },
      'dept_manager': { username: 'dept_manager', role: 'manager', email: 'manager@company.com' },
      'viewer': { username: 'viewer', role: 'viewer', email: 'viewer@company.com' }
    }
    
    const mockPasswords = {
      'admin': 'admin123',
      'hr_manager': 'hr123', 
      'dept_manager': 'manager123',
      'viewer': 'viewer123'
    }
    
    if (mockUsers[username as keyof typeof mockUsers] && mockPasswords[username as keyof typeof mockPasswords] === password) {
      const user = mockUsers[username as keyof typeof mockUsers]
      const token = 'mock-jwt-token-' + Date.now()
      setAuthToken(token)
      setCurrentUser(user)
      localStorage.setItem('auth_token', token)
      localStorage.setItem('current_user', JSON.stringify(user))
      return true
    } else {
      alert('Invalid credentials')
      return false
    }
  }

  const signUpWithAPI = async () => {
    if (signUpData.password !== signUpData.confirmPassword) {
      alert('Passwords do not match')
      return false
    }

    // Mock signup
    alert('Account created successfully! You can now log in.')
    setShowSignUp(false)
    setSignUpData({
      username: '',
      email: '',
      fullName: '',
      password: '',
      confirmPassword: ''
    })
    return true
  }

  const generateReport = async (type: string) => {
    setGeneratingReport(true)
    setReportType(type)
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    const stats = getPerformanceStats()
    const deptStats = getDepartmentStats()
    
    const mockData = {
      'Performance Summary': {
        title: 'Employee Performance Summary Report',
        generatedAt: new Date().toLocaleString(),
        summary: {
          totalEmployees: stats.totalEmployees,
          averageScore: stats.avgScore,
          highPerformers: stats.highPerformers,
          lowPerformers: stats.lowPerformers
        },
        departments: deptStats.map(dept => ({
          name: dept.department,
          employees: dept.employees,
          avgScore: dept.avgScore,
          avgSalary: dept.avgSalary,
          trend: `+${Math.random() * 3 + 0.5}%`.substring(0, 5)
        })),
        topPerformers: employees
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map(emp => ({
            name: emp.name,
            department: emp.department,
            score: emp.score,
            salary: emp.salary
          }))
      },
      'Department Analysis': {
        title: 'Department Performance Analysis',
        generatedAt: new Date().toLocaleString(),
        summary: {
          totalDepartments: deptStats.length,
          bestPerforming: `${deptStats.sort((a, b) => b.avgScore - a.avgScore)[0]?.department} (${deptStats.sort((a, b) => b.avgScore - a.avgScore)[0]?.avgScore}%)`,
          highestPaid: `${deptStats.sort((a, b) => b.avgSalary - a.avgSalary)[0]?.department} ($${deptStats.sort((a, b) => b.avgSalary - a.avgSalary)[0]?.avgSalary.toLocaleString()})`,
          needsAttention: `${deptStats.sort((a, b) => a.avgScore - b.avgScore)[0]?.department} (${deptStats.sort((a, b) => a.avgScore - b.avgScore)[0]?.avgScore}%)`
        },
        details: deptStats.map(dept => ({
          department: dept.department,
          metrics: {
            headcount: dept.employees,
            avgScore: dept.avgScore,
            avgSalary: dept.avgSalary,
            retention: `${Math.floor(Math.random() * 10 + 85)}%`,
            satisfaction: `${(Math.random() * 1.5 + 3.5).toFixed(1)}/5`,
            productivity: dept.avgScore >= 85 ? 'High' : dept.avgScore >= 75 ? 'Medium' : 'Low'
          }
        }))
      },
      'Salary Analysis': {
        title: 'Salary and Compensation Analysis',
        generatedAt: new Date().toLocaleString(),
        summary: {
          totalPayroll: employees.reduce((sum, emp) => sum + emp.salary, 0),
          averageSalary: Math.round(employees.reduce((sum, emp) => sum + emp.salary, 0) / employees.length),
          highestPaid: Math.max(...employees.map(emp => emp.salary)),
          lowestPaid: Math.min(...employees.map(emp => emp.salary))
        },
        salaryRanges: [
          { range: '$40,000 - $60,000', count: employees.filter(emp => emp.salary >= 40000 && emp.salary < 60000).length },
          { range: '$60,000 - $80,000', count: employees.filter(emp => emp.salary >= 60000 && emp.salary < 80000).length },
          { range: '$80,000 - $100,000', count: employees.filter(emp => emp.salary >= 80000 && emp.salary < 100000).length },
          { range: '$100,000+', count: employees.filter(emp => emp.salary >= 100000).length }
        ],
        departmentSalaries: deptStats
      }
    }
    
    setReportData(mockData[type as keyof typeof mockData])
    setShowReportModal(true)
    setGeneratingReport(false)
    addNotification(`Generated ${type} report successfully`, 'success')
  }

  const exportReport = (format: 'pdf' | 'excel' | 'csv') => {
    if (!reportData) return
    
    // Simulate export functionality
    const exportData = {
      title: reportData.title,
      generatedAt: reportData.generatedAt,
      data: reportData
    }
    
    const dataStr = format === 'csv' 
      ? convertToCSV(exportData)
      : JSON.stringify(exportData, null, 2)
    
    const dataBlob = new Blob([dataStr], { type: format === 'csv' ? 'text/csv' : 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${reportData.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'json' : format}`
    link.click()
    URL.revokeObjectURL(url)
    
    addNotification(`Report exported as ${format.toUpperCase()}`, 'success')
  }

  const convertToCSV = (data: any) => {
    const headers = Object.keys(data.data.summary || {}).join(',')
    const values = Object.values(data.data.summary || {}).join(',')
    return `${headers}\n${values}`
  }

  // Employee Profile Functions
  const viewEmployeeProfile = (employee: any) => {
    setSelectedEmployeeProfile(employee)
    setShowEmployeeProfile(true)
  }

  const closeEmployeeProfile = () => {
    setSelectedEmployeeProfile(null)
    setShowEmployeeProfile(false)
  }

  // Generate performance history for employee profile
  const generatePerformanceHistory = (employee: any) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months.slice(0, 6).map((month) => ({
      month,
      score: Math.max(60, employee.score + (Math.random() - 0.5) * 20),
      goals: Math.floor(Math.random() * 5) + 3,
      completed: Math.floor(Math.random() * 4) + 2
    }))
  }

  const handleFileUpload = (file: File) => {
    setLoading(true)
    // Mock file upload
    setTimeout(() => {
      alert(`File "${file.name}" uploaded successfully!`)
      setLoading(false)
    }, 1000)
  }

  const openEmployeeModal = (employee: any = null) => {
    if (employee) {
      // Edit mode
      setEditingEmployee(employee)
      setEmployeeFormData({
        name: employee.name,
        email: employee.email,
        phone: employee.phone,
        department: employee.department,
        role: employee.role,
        salary: employee.salary.toString(),
        hireDate: employee.hireDate,
        status: employee.status
      })
    } else {
      // Add mode
      setEditingEmployee(null)
      setEmployeeFormData({
        name: '',
        email: '',
        phone: '',
        department: '',
        role: '',
        salary: '',
        hireDate: new Date().toISOString().split('T')[0],
        status: 'Active'
      })
    }
    setShowEmployeeModal(true)
  }

  const saveEmployee = () => {
    if (!employeeFormData.name || !employeeFormData.email || !employeeFormData.department || !employeeFormData.role) {
      alert('Please fill in all required fields')
      return
    }

    const employeeData = {
      ...employeeFormData,
      salary: parseInt(employeeFormData.salary) || 0,
      score: editingEmployee ? editingEmployee.score : Math.floor(Math.random() * 30) + 70 // Random score for new employees
    }

    if (editingEmployee) {
      // Update existing employee
      setEmployees(employees.map(emp => 
        emp.id === editingEmployee.id 
          ? { ...emp, ...employeeData }
          : emp
      ))
    } else {
      // Add new employee
      const newEmployee = {
        id: Math.max(...employees.map(e => e.id)) + 1,
        ...employeeData
      }
      setEmployees([...employees, newEmployee])
    }

    setShowEmployeeModal(false)
    setEditingEmployee(null)
  }

  const confirmDeleteEmployee = (employee: any) => {
    setEmployeeToDelete(employee)
    setShowDeleteConfirm(true)
  }

  const deleteEmployee = () => {
    if (employeeToDelete) {
      setEmployees(employees.filter(emp => emp.id !== employeeToDelete.id))
      setShowDeleteConfirm(false)
      setEmployeeToDelete(null)
    }
  }

  const addEmployee = () => openEmployeeModal()
  const editEmployee = (employee: any) => openEmployeeModal(employee)

  // Advanced filtering and search
  const getFilteredEmployees = () => {
    let filtered = employees.filter(emp => {
      const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           emp.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           emp.role.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesDepartment = !filterDepartment || emp.department === filterDepartment
      const matchesStatus = !filterStatus || emp.status === filterStatus
      
      return matchesSearch && matchesDepartment && matchesStatus
    })

    // Sort employees
    filtered.sort((a, b) => {
      let aVal = a[sortBy as keyof typeof a]
      let bVal = b[sortBy as keyof typeof b]
      
      if (typeof aVal === 'string') aVal = aVal.toLowerCase()
      if (typeof bVal === 'string') bVal = bVal.toLowerCase()
      
      if (sortOrder === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0
      }
    })

    return filtered
  }

  // Bulk operations
  const toggleEmployeeSelection = (employeeId: number) => {
    setSelectedEmployees(prev => 
      prev.includes(employeeId) 
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    )
  }

  const selectAllEmployees = () => {
    const filteredIds = getFilteredEmployees().map(emp => emp.id)
    setSelectedEmployees(
      selectedEmployees.length === filteredIds.length ? [] : filteredIds
    )
  }

  const bulkUpdateStatus = (newStatus: string) => {
    setEmployees(employees.map(emp => 
      selectedEmployees.includes(emp.id) 
        ? { ...emp, status: newStatus }
        : emp
    ))
    setSelectedEmployees([])
    addNotification(`Updated ${selectedEmployees.length} employees to ${newStatus}`, 'success')
  }

  const bulkDelete = () => {
    if (confirm(`Delete ${selectedEmployees.length} selected employees?`)) {
      setEmployees(employees.filter(emp => !selectedEmployees.includes(emp.id)))
      addNotification(`Deleted ${selectedEmployees.length} employees`, 'success')
      setSelectedEmployees([])
    }
  }

  // Notification system
  const addNotification = (message: string, type: 'success' | 'error' | 'warning' | 'info') => {
    const notification = {
      id: Date.now(),
      message,
      type,
      timestamp: new Date()
    }
    setNotifications(prev => [notification, ...prev.slice(0, 4)]) // Keep only 5 notifications
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id))
    }, 5000)
  }

  // Performance analytics
  const getPerformanceStats = () => {
    const scores = employees.map(emp => emp.score)
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length
    const highPerformers = employees.filter(emp => emp.score >= 90).length
    const lowPerformers = employees.filter(emp => emp.score < 70).length
    
    return {
      avgScore: Math.round(avgScore * 10) / 10,
      highPerformers,
      lowPerformers,
      totalEmployees: employees.length
    }
  }

  // Department analytics
  const getDepartmentStats = () => {
    const deptStats: any = {}
    employees.forEach(emp => {
      if (!deptStats[emp.department]) {
        deptStats[emp.department] = { count: 0, totalScore: 0, totalSalary: 0 }
      }
      deptStats[emp.department].count++
      deptStats[emp.department].totalScore += emp.score
      deptStats[emp.department].totalSalary += emp.salary
    })
    
    return Object.entries(deptStats).map(([dept, stats]: [string, any]) => ({
      department: dept,
      employees: stats.count,
      avgScore: Math.round((stats.totalScore / stats.count) * 10) / 10,
      avgSalary: Math.round(stats.totalSalary / stats.count)
    }))
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    const success = await loginWithAPI(loginData.username, loginData.password)
    if (success) {
      setLoginData({ username: '', password: '' })
    }
    
    setLoading(false)
  }

  const getAvailablePages = () => {
    const role = currentUser?.role
    const allPages = ['Dashboard', 'Employees', 'Upload', 'Reports', 'Admin']
    
    switch(role) {
      case 'admin':
        return allPages
      case 'hr':
        return ['Dashboard', 'Employees', 'Upload', 'Reports']
      case 'manager':
        return ['Dashboard', 'Employees', 'Reports']
      case 'viewer':
        return ['Dashboard', 'Reports']
      default:
        return ['Dashboard']
    }
  }

  const renderLogin = () => (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f5f5f5'
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        width: '100%',
        maxWidth: '400px'
      }}>
        <h1 style={{ textAlign: 'center', marginBottom: '2rem', color: '#333' }}>
          Employee Performance Tracker
        </h1>
        
        {!showSignUp ? (
          <>
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                  Username
                </label>
                <input
                  type="text"
                  value={loginData.username}
                  onChange={(e) => setLoginData({...loginData, username: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  required
                />
              </div>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                  Password
                </label>
                <input
                  type="password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  required
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  backgroundColor: loading ? '#ccc' : '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  fontSize: '1rem',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
            
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button
                onClick={() => setShowSignUp(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#007bff',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  fontSize: '0.9rem'
                }}
              >
                Create new account
              </button>
            </div>
            
            <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#e3f2fd', borderRadius: '4px' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#1976d2' }}>Demo Credentials:</h4>
              <div style={{ fontSize: '0.85rem', color: '#333' }}>
                <div><strong>Admin:</strong> admin / admin123</div>
                <div><strong>HR Manager:</strong> hr_manager / hr123</div>
                <div><strong>Dept Manager:</strong> dept_manager / manager123</div>
                <div><strong>Viewer:</strong> viewer / viewer123</div>
              </div>
            </div>
          </>
        ) : (
          <>
            <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#333' }}>
              Create Account
            </h2>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                Username
              </label>
              <input
                type="text"
                value={signUpData.username}
                onChange={(e) => setSignUpData({...signUpData, username: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
                required
              />
            </div>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                Email
              </label>
              <input
                type="email"
                value={signUpData.email}
                onChange={(e) => setSignUpData({...signUpData, email: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
                required
              />
            </div>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                Full Name
              </label>
              <input
                type="text"
                value={signUpData.fullName}
                onChange={(e) => setSignUpData({...signUpData, fullName: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
                required
              />
            </div>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                Password
              </label>
              <input
                type="password"
                value={signUpData.password}
                onChange={(e) => setSignUpData({...signUpData, password: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
                required
              />
            </div>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555' }}>
                Confirm Password
              </label>
              <input
                type="password"
                value={signUpData.confirmPassword}
                onChange={(e) => setSignUpData({...signUpData, confirmPassword: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
                required
              />
            </div>
            
            <button
              onClick={signUpWithAPI}
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '1rem',
                cursor: 'pointer',
                marginBottom: '1rem'
              }}
            >
              Create Account
            </button>
            
            <div style={{ textAlign: 'center' }}>
              <button
                onClick={() => setShowSignUp(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#007bff',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  fontSize: '0.9rem'
                }}
              >
                Already have an account? Sign in
              </button>
            </div>
            <div style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.85rem', color: '#666' }}>
              Note: New accounts are created with viewer permissions
            </div>
          </>
        )}
      </div>
    </div>
  )

  const renderNavigation = () => (
    <nav style={{
      backgroundColor: '#f8f9fa',
      padding: '1rem',
      borderBottom: '1px solid #dee2e6',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div style={{ display: 'flex', gap: '1rem' }}>
        {getAvailablePages().map(page => (
          <button
            key={page}
            onClick={() => setCurrentPage(page)}
            style={{
              padding: '0.5rem 1rem',
              border: 'none',
              backgroundColor: currentPage === page ? '#007bff' : 'transparent',
              color: currentPage === page ? 'white' : '#007bff',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            {page}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ fontSize: '0.9rem', color: '#666' }}>
          Welcome, {currentUser?.username} ({currentUser?.role})
        </span>
        <button
          onClick={() => {
            setAuthToken(null)
            setCurrentUser(null)
            localStorage.removeItem('auth_token')
            localStorage.removeItem('current_user')
            setCurrentPage('Dashboard')
          }}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #dc3545',
            backgroundColor: 'transparent',
            color: '#dc3545',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '0.9rem'
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  )

  const renderDashboard = () => {
    const stats = getPerformanceStats()
    const deptStats = getDepartmentStats()
    
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h2 style={{ margin: 0, color: '#333' }}>Dashboard - {currentUser?.role} View</h2>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: notifications.length > 0 ? '#dc3545' : '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              position: 'relative'
            }}
          >
            🔔 Notifications {notifications.length > 0 && `(${notifications.length})`}
          </button>
        </div>

        {/* Notifications Panel */}
        {showNotifications && (
          <div style={{
            position: 'fixed',
            top: '80px',
            right: '20px',
            width: '350px',
            maxHeight: '400px',
            backgroundColor: '#fff',
            border: '1px solid #ddd',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000,
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '1rem',
              borderBottom: '1px solid #eee',
              backgroundColor: '#f8f9fa',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h4 style={{ margin: 0 }}>Notifications</h4>
              <button
                onClick={() => setShowNotifications(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                ×
              </button>
            </div>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
                  No notifications
                </div>
              ) : (
                notifications.map(notification => (
                  <div key={notification.id} style={{
                    padding: '1rem',
                    borderBottom: '1px solid #eee',
                    backgroundColor: notification.type === 'error' ? '#fff5f5' : 
                                   notification.type === 'warning' ? '#fffbf0' :
                                   notification.type === 'success' ? '#f0fff4' : '#f8f9fa'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.5rem'
                    }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: notification.type === 'error' ? '#dc3545' :
                                       notification.type === 'warning' ? '#ffc107' :
                                       notification.type === 'success' ? '#28a745' : '#17a2b8',
                        marginTop: '0.5rem',
                        flexShrink: 0
                      }}></div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                          {notification.message}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#666' }}>
                          {notification.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Performance Stats Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{
            backgroundColor: '#e3f2fd',
            padding: '1.5rem',
            borderRadius: '8px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#1976d2' }}>Total Employees</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#1976d2' }}>{stats.totalEmployees}</div>
            <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>Active workforce</div>
          </div>
          
          <div style={{
            backgroundColor: '#e8f5e8',
            padding: '1.5rem',
            borderRadius: '8px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#2e7d32' }}>Avg Performance</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#2e7d32' }}>{stats.avgScore}%</div>
            <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>Company average</div>
          </div>
          
          <div style={{
            backgroundColor: '#e8f5e8',
            padding: '1.5rem',
            borderRadius: '8px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#2e7d32' }}>High Performers</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#2e7d32' }}>{stats.highPerformers}</div>
            <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>90%+ score</div>
          </div>
          
          <div style={{
            backgroundColor: '#fff3e0',
            padding: '1.5rem',
            borderRadius: '8px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#f57c00' }}>Needs Attention</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#f57c00' }}>{stats.lowPerformers}</div>
            <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>Below 70% score</div>
          </div>
        </div>

        {/* Advanced Charts Section */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
          {/* Department Performance Chart */}
          <div style={{
            backgroundColor: '#fff',
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ marginBottom: '1.5rem', color: '#333' }}>Department Performance</h3>
            <div style={{ height: '300px', display: 'flex', alignItems: 'end', gap: '1rem', padding: '1rem 0' }}>
              {deptStats.map((dept, index) => (
                <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{
                    width: '100%',
                    backgroundColor: dept.avgScore >= 85 ? '#4caf50' : dept.avgScore >= 70 ? '#ff9800' : '#f44336',
                    borderRadius: '4px 4px 0 0',
                    height: `${(dept.avgScore / 100) * 200}px`,
                    marginBottom: '0.5rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    paddingTop: '0.5rem',
                    color: 'white',
                    fontSize: '0.8rem',
                    fontWeight: 'bold'
                  }}>
                    {dept.avgScore}%
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#333', fontWeight: 'bold', textAlign: 'center' }}>
                    {dept.department}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#666' }}>
                    {dept.employees} emp
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Distribution Pie Chart */}
          <div style={{
            backgroundColor: '#fff',
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ marginBottom: '1.5rem', color: '#333' }}>Performance Distribution</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              {/* Simple Pie Chart Representation */}
              <div style={{ position: 'relative', width: '150px', height: '150px' }}>
                <div style={{
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  background: `conic-gradient(
                    #4caf50 0deg ${(stats.highPerformers / stats.totalEmployees) * 360}deg,
                    #ff9800 ${(stats.highPerformers / stats.totalEmployees) * 360}deg ${((stats.totalEmployees - stats.lowPerformers - stats.highPerformers) / stats.totalEmployees) * 360 + (stats.highPerformers / stats.totalEmployees) * 360}deg,
                    #f44336 ${((stats.totalEmployees - stats.lowPerformers - stats.highPerformers) / stats.totalEmployees) * 360 + (stats.highPerformers / stats.totalEmployees) * 360}deg 360deg
                  )`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    backgroundColor: '#fff',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    color: '#333'
                  }}>
                    {stats.totalEmployees}
                    <div style={{ fontSize: '0.6rem', color: '#666' }}>Total</div>
                  </div>
                </div>
              </div>
              
              {/* Legend */}
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '16px', height: '16px', backgroundColor: '#4caf50', borderRadius: '50%' }}></div>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>High Performers</div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>{stats.highPerformers} employees (90%+)</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '16px', height: '16px', backgroundColor: '#ff9800', borderRadius: '50%' }}></div>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>Average Performers</div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>{stats.totalEmployees - stats.highPerformers - stats.lowPerformers} employees (70-89%)</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '16px', height: '16px', backgroundColor: '#f44336', borderRadius: '50%' }}></div>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>Needs Improvement</div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>{stats.lowPerformers} employees (&lt;70%)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Salary Analysis Chart */}
        <div style={{
          backgroundColor: '#fff',
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1.5rem',
          marginBottom: '2rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h3 style={{ marginBottom: '1.5rem', color: '#333' }}>Salary vs Performance Analysis</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
            {/* Scatter Plot Representation */}
            <div style={{ position: 'relative', height: '250px', border: '1px solid #e0e0e0', borderRadius: '4px', padding: '1rem' }}>
              <div style={{ position: 'absolute', bottom: '10px', left: '10px', fontSize: '0.8rem', color: '#666' }}>
                Salary ($)
              </div>
              <div style={{ position: 'absolute', top: '10px', left: '10px', fontSize: '0.8rem', color: '#666', transform: 'rotate(-90deg)', transformOrigin: 'left' }}>
                Performance (%)
              </div>
              
              {/* Data Points */}
              <div style={{ position: 'relative', width: '100%', height: '100%', padding: '20px' }}>
                {employees.slice(0, 15).map((emp, index) => (
                  <div
                    key={index}
                    style={{
                      position: 'absolute',
                      width: '8px',
                      height: '8px',
                      backgroundColor: emp.score >= 85 ? '#4caf50' : emp.score >= 70 ? '#ff9800' : '#f44336',
                      borderRadius: '50%',
                      left: `${(emp.salary / 120000) * 80}%`,
                      bottom: `${(emp.score / 100) * 80}%`,
                      cursor: 'pointer'
                    }}
                  ></div>
                ))}
              </div>
            </div>

            {/* Department Salary Summary */}
            <div>
              <h4 style={{ margin: '0 0 1rem 0', color: '#333' }}>Department Averages</h4>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {deptStats.map((dept, index) => (
                  <div key={index} style={{
                    padding: '0.75rem',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '4px',
                    border: '1px solid #e9ecef'
                  }}>
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{dept.department}</div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>
                      Avg: ${dept.avgSalary.toLocaleString()} | {dept.avgScore}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {currentUser?.role !== 'viewer' && (
          <div style={{
            backgroundColor: '#fff',
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '1.5rem',
            marginBottom: '2rem',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#333' }}>Recent Activity</h3>
            <div style={{ padding: '1rem', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center' }}>
              <div style={{ width: '8px', height: '8px', backgroundColor: '#ff9800', borderRadius: '50%', marginRight: '1rem' }}></div>
              <div>
                <strong>Employee performance review due</strong> - 2 hours ago
                <div style={{ fontSize: '0.8rem', color: '#666' }}>3 employees need quarterly reviews</div>
              </div>
            </div>
            <div style={{ padding: '1rem', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center' }}>
              <div style={{ width: '8px', height: '8px', backgroundColor: '#4caf50', borderRadius: '50%', marginRight: '1rem' }}></div>
              <div>
                <strong>New employee onboarded</strong> - 1 day ago
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Sarah Johnson joined Engineering team</div>
              </div>
            </div>
            <div style={{ padding: '1rem', display: 'flex', alignItems: 'center' }}>
              <div style={{ width: '8px', height: '8px', backgroundColor: '#2196f3', borderRadius: '50%', marginRight: '1rem' }}></div>
              <div>
                <strong>Monthly report generated</strong> - 2 days ago
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Performance analytics updated</div>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderEmployees = () => {
    const role = currentUser?.role
    const canAddEmployee = role === 'admin' || role === 'hr'
    const filteredEmployees = getFilteredEmployees()
    const departments = [...new Set(employees.map(emp => emp.department))]
    const statuses = [...new Set(employees.map(emp => emp.status))]
    
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, color: '#333' }}>Employee Management</h2>
          {canAddEmployee && (
            <button
              onClick={addEmployee}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
            >
              Add Employee
            </button>
          )}
        </div>

        {/* Search and Filter Controls */}
        <div style={{
          backgroundColor: '#f8f9fa',
          padding: '1.5rem',
          borderRadius: '8px',
          marginBottom: '1.5rem',
          border: '1px solid #e9ecef'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Search</label>
              <input
                type="text"
                placeholder="Search by name, email, department, or role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Department</label>
              <select
                value={filterDepartment}
                onChange={(e) => setFilterDepartment(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
              >
                <option value="">All Statuses</option>
                {statuses.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '1rem'
                }}
              >
                <option value="name">Name</option>
                <option value="department">Department</option>
                <option value="score">Performance</option>
                <option value="salary">Salary</option>
                <option value="hireDate">Hire Date</option>
              </select>
            </div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                {sortOrder === 'asc' ? '↑ Ascending' : '↓ Descending'}
              </button>
              
              {canAddEmployee && (
                <button
                  onClick={selectAllEmployees}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#17a2b8',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  {selectedEmployees.length === filteredEmployees.length ? 'Deselect All' : 'Select All'}
                </button>
              )}
            </div>
            
            <div style={{ fontSize: '0.9rem', color: '#666' }}>
              Showing {filteredEmployees.length} of {employees.length} employees
              {selectedEmployees.length > 0 && ` (${selectedEmployees.length} selected)`}
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {canAddEmployee && selectedEmployees.length > 0 && (
          <div style={{
            backgroundColor: '#fff3cd',
            border: '1px solid #ffeaa7',
            borderRadius: '4px',
            padding: '1rem',
            marginBottom: '1rem',
            display: 'flex',
            gap: '1rem',
            alignItems: 'center'
          }}>
            <span style={{ fontWeight: 'bold' }}>{selectedEmployees.length} employees selected:</span>
            <button
              onClick={() => bulkUpdateStatus('Active')}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Mark Active
            </button>
            <button
              onClick={() => bulkUpdateStatus('On Leave')}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#ffc107',
                color: 'black',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Mark On Leave
            </button>
            <button
              onClick={() => bulkUpdateStatus('Inactive')}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Mark Inactive
            </button>
            <button
              onClick={bulkDelete}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Delete Selected
            </button>
          </div>
        )}
        
        <div style={{
          backgroundColor: '#fff',
          border: '1px solid #ddd',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa' }}>
                {canAddEmployee && (
                  <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd', width: '50px' }}>
                    <input
                      type="checkbox"
                      checked={selectedEmployees.length === filteredEmployees.length && filteredEmployees.length > 0}
                      onChange={selectAllEmployees}
                      style={{ cursor: 'pointer' }}
                    />
                  </th>
                )}
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Name</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Email</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Department</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Role</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Performance</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Status</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Salary</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Hire Date</th>
                {canAddEmployee && <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} style={{ 
                  borderBottom: '1px solid #eee',
                  backgroundColor: selectedEmployees.includes(employee.id) ? '#e3f2fd' : 'transparent'
                }}>
                  {canAddEmployee && (
                    <td style={{ padding: '1rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedEmployees.includes(employee.id)}
                        onChange={() => toggleEmployeeSelection(employee.id)}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>
                  )}
                  <td style={{ padding: '1rem' }}>
                    <button
                      onClick={() => viewEmployeeProfile(employee)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#007bff',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        textDecoration: 'underline',
                        fontSize: '1rem'
                      }}
                    >
                      {employee.name}
                    </button>
                  </td>
                  <td style={{ padding: '1rem' }}>{employee.email}</td>
                  <td style={{ padding: '1rem' }}>{employee.department}</td>
                  <td style={{ padding: '1rem' }}>{employee.role}</td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      backgroundColor: employee.score >= 90 ? '#d4edda' : employee.score >= 80 ? '#fff3cd' : employee.score >= 70 ? '#ffeaa7' : '#f8d7da',
                      color: employee.score >= 90 ? '#155724' : employee.score >= 80 ? '#856404' : employee.score >= 70 ? '#856404' : '#721c24'
                    }}>
                      {employee.score}%
                    </span>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      backgroundColor: employee.status === 'Active' ? '#d4edda' : employee.status === 'On Leave' ? '#fff3cd' : '#f8d7da',
                      color: employee.status === 'Active' ? '#155724' : employee.status === 'On Leave' ? '#856404' : '#721c24'
                    }}>
                      {employee.status}
                    </span>
                  </td>
                  <td style={{ padding: '1rem' }}>${employee.salary.toLocaleString()}</td>
                  <td style={{ padding: '1rem' }}>{new Date(employee.hireDate).toLocaleDateString()}</td>
                  {canAddEmployee && (
                    <td style={{ padding: '1rem' }}>
                      <button
                        onClick={() => editEmployee(employee)}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: '#28a745',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          marginRight: '0.5rem',
                          fontSize: '0.8rem'
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => confirmDeleteEmployee(employee)}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: '#dc3545',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.8rem'
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredEmployees.length === 0 && (
            <div style={{
              padding: '2rem',
              textAlign: 'center',
              color: '#666',
              fontSize: '1.1rem'
            }}>
              No employees found matching your search criteria.
            </div>
          )}
        </div>
      </div>
    )
  }

  const renderUpload = () => {
    const role = currentUser?.role
    const canUpload = role === 'admin' || role === 'hr'
    
    if (!canUpload) {
      return (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <h2 style={{ color: '#666' }}>Access Denied</h2>
          <p>You don't have permission to upload files.</p>
        </div>
      )
    }
    
    return (
      <div>
        <h2 style={{ marginBottom: '1rem', color: '#333' }}>Upload Performance Data</h2>
        <div style={{
          border: '2px dashed #ddd',
          borderRadius: '8px',
          padding: '3rem',
          textAlign: 'center',
          marginBottom: '2rem'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📁</div>
          <p style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Drag and drop your CSV file here</p>
          <p style={{ color: '#666', marginBottom: '1rem' }}>or</p>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) {
                handleFileUpload(file)
              }
            }}
            style={{ display: 'none' }}
            id="file-upload"
          />
          <label htmlFor="file-upload" style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '1rem',
            display: 'inline-block'
          }}>
            Choose File
          </label>
        </div>
      </div>
    )
  }

  const renderReports = () => (
    <div>
      <h2 style={{ marginBottom: '1rem', color: '#333' }}>Reports - {currentUser?.role} Access</h2>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '1rem'
      }}>
        <div style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1.5rem',
          backgroundColor: '#fff'
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>Performance Summary</h3>
          <p style={{ color: '#666', marginBottom: '1rem' }}>Monthly performance overview for all departments</p>
          <button 
            onClick={() => generateReport('performance')}
            disabled={loading}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: loading && reportType === 'performance' ? '#6c757d' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loading && reportType === 'performance' ? 'not-allowed' : 'pointer'
            }}
          >
            {loading && reportType === 'performance' ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
        
        <div style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1.5rem',
          backgroundColor: '#fff'
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>Department Analysis</h3>
          <p style={{ color: '#666', marginBottom: '1rem' }}>Detailed breakdown by department and role</p>
          <button 
            onClick={() => generateReport('department')}
            disabled={loading}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: loading && reportType === 'department' ? '#6c757d' : '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loading && reportType === 'department' ? 'not-allowed' : 'pointer'
            }}
          >
            {loading && reportType === 'department' ? 'Generating...' : 'View Analysis'}
          </button>
        </div>
      </div>
    </div>
  )

  const renderUserManagement = () => {
    const role = currentUser?.role
    
    if (role !== 'admin') {
      return (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <h2 style={{ color: '#666' }}>Access Denied</h2>
          <p>You don't have administrator privileges.</p>
        </div>
      )
    }
    
    return (
      <div>
        <h2 style={{ marginBottom: '1rem', color: '#333' }}>User Management</h2>
        <div style={{ backgroundColor: '#f8f9fa', padding: '2rem', borderRadius: '8px' }}>
          <h3>Mock User Management Interface</h3>
          <p>This would contain user CRUD operations, role management, and permissions.</p>
          <button 
            onClick={() => setCurrentPage('Admin')}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              marginTop: '1rem'
            }}>
            Back to Admin Panel
          </button>
        </div>
      </div>
    )
  }

  const renderSystemSettings = () => {
    const role = currentUser?.role
    
    if (role !== 'admin') {
      return (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <h2 style={{ color: '#666' }}>Access Denied</h2>
          <p>You don't have administrator privileges.</p>
        </div>
      )
    }
    
    return (
      <div>
        <h2 style={{ marginBottom: '1rem', color: '#333' }}>System Settings</h2>
        <div style={{ backgroundColor: '#f8f9fa', padding: '2rem', borderRadius: '8px' }}>
          <h3>Mock System Settings Interface</h3>
          <p>This would contain system configuration, performance thresholds, and security settings.</p>
          <button 
            onClick={() => setCurrentPage('Admin')}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              marginTop: '1rem'
            }}>
            Back to Admin Panel
          </button>
        </div>
      </div>
    )
  }

  const renderAdmin = () => {
    const role = currentUser?.role
    
    if (role !== 'admin') {
      return (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <h2 style={{ color: '#666' }}>Access Denied</h2>
          <p>You don't have administrator privileges.</p>
        </div>
      )
    }
    
    return (
      <div>
        <h2 style={{ marginBottom: '1rem', color: '#333' }}>Admin Panel</h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1rem'
        }}>
          <div style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '1.5rem',
            backgroundColor: '#fff'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#333' }}>User Management</h3>
            <p style={{ color: '#666', marginBottom: '1rem' }}>Manage user accounts and permissions</p>
            <button 
              onClick={() => setCurrentPage('UserManagement')}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}>
              Manage Users
            </button>
          </div>
          
          <div style={{
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '1.5rem',
            backgroundColor: '#fff'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#333' }}>System Settings</h3>
            <p style={{ color: '#666', marginBottom: '1rem' }}>Configure system parameters and thresholds</p>
            <button 
              onClick={() => setCurrentPage('SystemSettings')}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}>
              Settings
            </button>
          </div>
        </div>
      </div>
    )
  }

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'Dashboard':
        return renderDashboard()
      case 'Employees':
        return renderEmployees()
      case 'Upload':
        return renderUpload()
      case 'Reports':
        return renderReports()
      case 'Admin':
        return renderAdmin()
      case 'UserManagement':
        return renderUserManagement()
      case 'SystemSettings':
        return renderSystemSettings()
      default:
        return renderDashboard()
    }
  }

  // Check for existing auth on component mount
  React.useEffect(() => {
    const token = localStorage.getItem('auth_token')
    const user = localStorage.getItem('current_user')
    if (token && user) {
      setAuthToken(token)
      setCurrentUser(JSON.parse(user))
    }
  }, [])

  if (!authToken || !currentUser) {
    return renderLogin()
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      {renderNavigation()}
      <div style={{ padding: '2rem' }}>
        {renderCurrentPage()}
      </div>
      
      {/* Report Modal */}
      {showReportModal && reportData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '800px',
            maxHeight: '80vh',
            overflow: 'auto',
            width: '90%'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, color: '#333' }}>{reportData.title}</h2>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  onClick={() => exportReport('csv')}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.8rem'
                  }}
                >
                  📄 CSV
                </button>
                <button
                  onClick={() => exportReport('excel')}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#17a2b8',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.8rem'
                  }}
                >
                  📊 Excel
                </button>
                <button
                  onClick={() => exportReport('pdf')}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.8rem'
                  }}
                >
                  📑 PDF
                </button>
                <button 
                  onClick={() => setShowReportModal(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '1.5rem',
                    cursor: 'pointer',
                    color: '#666'
                  }}
                >
                  ×
                </button>
              </div>
            </div>
            
            <p style={{ color: '#666', marginBottom: '1.5rem' }}>Generated: {reportData.generatedAt}</p>
            
            {reportType === 'performance' && (
              <div>
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ color: '#333' }}>Summary</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    <div style={{ padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                      <strong>Total Employees:</strong> {reportData.data.totalEmployees}
                    </div>
                    <div style={{ padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                      <strong>Average Performance:</strong> {reportData.data.avgPerformance}%
                    </div>
                  </div>
                </div>
                
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ color: '#333' }}>Top Performers</h3>
                  {reportData.data.topPerformers.map((performer: any, index: number) => (
                    <div key={index} style={{ padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                      {performer.name} - {performer.score}% ({performer.department})
                    </div>
                  ))}
                </div>
                
                <div>
                  <h3 style={{ color: '#333' }}>Department Averages</h3>
                  {Object.entries(reportData.data.departmentAvg).map(([dept, avg]) => (
                    <div key={dept} style={{ padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                      {dept}: {avg as number}%
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {reportType === 'department' && (
              <div>
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ color: '#333' }}>Department Performance</h3>
                  {reportData.data.departments.map((dept: any, index: number) => (
                    <div key={index} style={{ padding: '1rem', marginBottom: '1rem', border: '1px solid #ddd', borderRadius: '4px' }}>
                      <h4 style={{ margin: '0 0 0.5rem 0' }}>{dept.name}</h4>
                      <div>Employees: {dept.employees}</div>
                      <div>Average Score: {dept.avgScore}%</div>
                      <div style={{ color: dept.trend.startsWith('+') ? 'green' : 'red' }}>Trend: {dept.trend}</div>
                    </div>
                  ))}
                </div>
                
                <div>
                  <h3 style={{ color: '#333' }}>Key Insights</h3>
                  {reportData.data.insights.map((insight: string, index: number) => (
                    <div key={index} style={{ padding: '0.5rem', marginBottom: '0.5rem', backgroundColor: '#e3f2fd', borderRadius: '4px' }}>
                      • {insight}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Employee Modal */}
      {showEmployeeModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, color: '#333' }}>
                {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
              </h2>
              <button 
                onClick={() => setShowEmployeeModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                ×
              </button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  value={employeeFormData.name}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, name: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  placeholder="Enter full name"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  value={employeeFormData.email}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, email: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  placeholder="Enter email address"
                />
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={employeeFormData.phone}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, phone: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  placeholder="+1-555-0000"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Department *
                </label>
                <select
                  value={employeeFormData.department}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, department: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">Select Department</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Sales">Sales</option>
                  <option value="Marketing">Marketing</option>
                  <option value="HR">Human Resources</option>
                  <option value="Finance">Finance</option>
                  <option value="Operations">Operations</option>
                </select>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Job Role *
                </label>
                <input
                  type="text"
                  value={employeeFormData.role}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, role: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  placeholder="e.g. Senior Developer"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Annual Salary
                </label>
                <input
                  type="number"
                  value={employeeFormData.salary}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, salary: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                  placeholder="65000"
                />
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Hire Date
                </label>
                <input
                  type="date"
                  value={employeeFormData.hireDate}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, hireDate: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: 'bold' }}>
                  Status
                </label>
                <select
                  value={employeeFormData.status}
                  onChange={(e) => setEmployeeFormData({...employeeFormData, status: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowEmployeeModal(false)}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Cancel
              </button>
              <button
                onClick={saveEmployee}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                {editingEmployee ? 'Update Employee' : 'Add Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
        gap: '1rem', 
        marginBottom: '2rem' 
      }}>
        <div style={{
          backgroundColor: '#fff',
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1.5rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#333' }}>📊 Performance Summary</h4>
          <p style={{ margin: '0 0 1rem 0', color: '#666', fontSize: '0.9rem' }}>
            Comprehensive overview of employee performance metrics, top performers, and department comparisons.
          </p>
          <button
            onClick={() => generateReport('Performance Summary')}
            disabled={generatingReport}
            style={{
              width: '100%',
              padding: '0.75rem 1.5rem',
              backgroundColor: generatingReport ? '#6c757d' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: generatingReport ? 'not-allowed' : 'pointer',
              fontSize: '1rem'
            }}
          >
            {generatingReport && reportType === 'Performance Summary' ? 'Generating...' : 'Generate Report'}
          </button>
        </div>

        <div style={{
          backgroundColor: '#fff',
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1.5rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#333' }}>🏢 Department Analysis</h4>
          <p style={{ margin: '0 0 1rem 0', color: '#666', fontSize: '0.9rem' }}>
            Detailed breakdown of department performance, productivity metrics, and team insights.
          </p>
          <button
            onClick={() => generateReport('Department Analysis')}
            disabled={generatingReport}
            style={{
              width: '100%',
              padding: '0.75rem 1.5rem',
              backgroundColor: generatingReport ? '#6c757d' : '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: generatingReport ? 'not-allowed' : 'pointer',
              fontSize: '1rem'
            }}
          >
            {generatingReport && reportType === 'Department Analysis' ? 'Generating...' : 'Generate Report'}
          </button>
        </div>

        <div style={{
          backgroundColor: '#fff',
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1.5rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#333' }}>💰 Salary Analysis</h4>
          <p style={{ margin: '0 0 1rem 0', color: '#666', fontSize: '0.9rem' }}>
            Compensation analysis, salary ranges, and department-wise payroll breakdown.
          </p>
          <button
            onClick={() => generateReport('Salary Analysis')}
            disabled={generatingReport}
            style={{
              width: '100%',
              padding: '0.75rem 1.5rem',
              backgroundColor: generatingReport ? '#6c757d' : '#ffc107',
              color: generatingReport ? 'white' : 'black',
              border: 'none',
              borderRadius: '4px',
              cursor: generatingReport ? 'not-allowed' : 'pointer',
              fontSize: '1rem'
            }}
          >
            {generatingReport && reportType === 'Salary Analysis' ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>
      
      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && employeeToDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '400px',
            width: '90%'
          }}>
            <h3 style={{ margin: '0 0 1rem 0', color: '#dc3545' }}>Confirm Delete</h3>
            <p style={{ margin: '0 0 1.5rem 0', color: '#333' }}>
              Are you sure you want to delete <strong>{employeeToDelete.name}</strong>? 
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Cancel
              </button>
              <button
                onClick={deleteEmployee}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Delete Employee
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Employee Profile Modal */}
      {showEmployeeProfile && selectedEmployeeProfile && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '8px',
            padding: '2rem',
            width: '90%',
            maxWidth: '800px',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h2 style={{ margin: 0, color: '#333' }}>Employee Profile</h2>
              <button
                onClick={closeEmployeeProfile}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', marginBottom: '2rem' }}>
              {/* Employee Info Card */}
              <div style={{
                backgroundColor: '#f8f9fa',
                padding: '1.5rem',
                borderRadius: '8px',
                border: '1px solid #e9ecef'
              }}>
                <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    backgroundColor: '#007bff',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2rem',
                    fontWeight: 'bold',
                    margin: '0 auto 1rem'
                  }}>
                    {selectedEmployeeProfile.name.charAt(0)}
                  </div>
                  <h3 style={{ margin: '0 0 0.5rem 0', color: '#333' }}>{selectedEmployeeProfile.name}</h3>
                  <p style={{ margin: 0, color: '#666' }}>{selectedEmployeeProfile.role}</p>
                </div>

                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <div>
                    <strong>Department:</strong> {selectedEmployeeProfile.department}
                  </div>
                  <div>
                    <strong>Email:</strong> {selectedEmployeeProfile.email}
                  </div>
                  <div>
                    <strong>Phone:</strong> {selectedEmployeeProfile.phone}
                  </div>
                  <div>
                    <strong>Hire Date:</strong> {new Date(selectedEmployeeProfile.hireDate).toLocaleDateString()}
                  </div>
                  <div>
                    <strong>Salary:</strong> ${selectedEmployeeProfile.salary.toLocaleString()}
                  </div>
                  <div>
                    <strong>Status:</strong>
                    <span style={{
                      marginLeft: '0.5rem',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      backgroundColor: selectedEmployeeProfile.status === 'Active' ? '#d4edda' : selectedEmployeeProfile.status === 'On Leave' ? '#fff3cd' : '#f8d7da',
                      color: selectedEmployeeProfile.status === 'Active' ? '#155724' : selectedEmployeeProfile.status === 'On Leave' ? '#856404' : '#721c24'
                    }}>
                      {selectedEmployeeProfile.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Performance Overview */}
              <div>
                <h4 style={{ margin: '0 0 1rem 0', color: '#333' }}>Performance Overview</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{
                    backgroundColor: '#e3f2fd',
                    padding: '1rem',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1976d2' }}>
                      {selectedEmployeeProfile.score}%
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Current Score</div>
                  </div>
                  <div style={{
                    backgroundColor: '#e8f5e8',
                    padding: '1rem',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2e7d32' }}>
                      {Math.floor(Math.random() * 12) + 1}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Goals Completed</div>
                  </div>
                  <div style={{
                    backgroundColor: '#fff3e0',
                    padding: '1rem',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f57c00' }}>
                      {Math.floor((Date.now() - new Date(selectedEmployeeProfile.hireDate).getTime()) / (1000 * 60 * 60 * 24 * 365 * 1000)) || 1}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Years of Service</div>
                  </div>
                </div>

                {/* Performance Chart */}
                <div style={{
                  backgroundColor: '#fff',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '1rem'
                }}>
                  <h5 style={{ margin: '0 0 1rem 0', color: '#333' }}>Performance Trend (Last 6 Months)</h5>
                  <div style={{ display: 'flex', alignItems: 'end', gap: '0.5rem', height: '120px' }}>
                    {generatePerformanceHistory(selectedEmployeeProfile).map((data, index) => (
                      <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{
                          width: '100%',
                          backgroundColor: '#007bff',
                          borderRadius: '4px 4px 0 0',
                          height: `${data.score}px`,
                          marginBottom: '0.5rem',
                          opacity: 0.8
                        }}></div>
                        <div style={{ fontSize: '0.7rem', color: '#666' }}>{data.month}</div>
                        <div style={{ fontSize: '0.6rem', color: '#333', fontWeight: 'bold' }}>{Math.round(data.score)}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activities */}
            <div style={{
              backgroundColor: '#f8f9fa',
              padding: '1.5rem',
              borderRadius: '8px',
              border: '1px solid #e9ecef'
            }}>
              <h4 style={{ margin: '0 0 1rem 0', color: '#333' }}>Recent Activities</h4>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '8px', height: '8px', backgroundColor: '#28a745', borderRadius: '50%' }}></div>
                  <div>
                    <strong>Completed Q4 Performance Review</strong> - 2 days ago
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Scored 95% on quarterly objectives</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '8px', height: '8px', backgroundColor: '#17a2b8', borderRadius: '50%' }}></div>
                  <div>
                    <strong>Attended Leadership Training</strong> - 1 week ago
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Professional development course completion</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '8px', height: '8px', backgroundColor: '#ffc107', borderRadius: '50%' }}></div>
                  <div>
                    <strong>Project Milestone Achieved</strong> - 2 weeks ago
                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Successfully delivered major project component</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <button
                onClick={() => {
                  closeEmployeeProfile()
                  editEmployee(selectedEmployeeProfile)
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Edit Employee
              </button>
              <button
                onClick={closeEmployeeProfile}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
