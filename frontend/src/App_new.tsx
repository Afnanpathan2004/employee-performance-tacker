import React, { useState } from 'react'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('Dashboard')
  const [employees] = useState([
    { id: 1, name: 'John Doe', department: 'Engineering', role: 'Senior Developer', score: 85, status: 'Active' },
    { id: 2, name: 'Jane Smith', department: 'Sales', role: 'Account Manager', score: 92, status: 'Active' },
    { id: 3, name: 'Mike Johnson', department: 'HR', role: 'HR Specialist', score: 78, status: 'Active' },
    { id: 4, name: 'Sarah Wilson', department: 'Marketing', role: 'Marketing Coordinator', score: 88, status: 'Active' }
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

  const renderDashboard = () => (
    <div>
      <h2 style={{ marginBottom: '1rem', color: '#333' }}>Dashboard - {currentUser?.role} View</h2>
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
          textAlign: 'center'
        }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#1976d2' }}>Total Employees</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1976d2' }}>152</div>
        </div>
        
        <div style={{
          backgroundColor: '#e8f5e8',
          padding: '1.5rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#2e7d32' }}>Avg Performance</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#2e7d32' }}>84.2%</div>
        </div>
        
        <div style={{
          backgroundColor: '#fff3e0',
          padding: '1.5rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#f57c00' }}>Alerts</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f57c00' }}>7</div>
        </div>
      </div>
      
      {currentUser?.role !== 'viewer' && (
        <div style={{
          backgroundColor: '#fff',
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '2rem'
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>Recent Activity</h3>
          <div style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
            <strong>Employee John Doe flagged</strong> - 4 hours ago
          </div>
          <div style={{ padding: '1rem' }}>
            <strong>Monthly report generated</strong> - 1 day ago
          </div>
        </div>
      )}
    </div>
  )

  const renderEmployees = () => {
    const role = currentUser?.role
    const canAddEmployee = role === 'admin' || role === 'hr'
    
    return (
      <div>
        <h2 style={{ marginBottom: '1rem', color: '#333' }}>Employee Management</h2>
        {canAddEmployee && (
          <div style={{ marginBottom: '1rem' }}>
            <button style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '1rem'
            }}>
              Add New Employee
            </button>
          </div>
        )}
        
        <div style={{ border: '1px solid #ddd', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ backgroundColor: '#f8f9fa' }}>
              <tr>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Name</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Department</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Role</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Score</th>
                <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Status</th>
                {canAddEmployee && (
                  <th style={{ padding: '1rem', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {employees.map(employee => (
                <tr key={employee.id}>
                  <td style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>{employee.name}</td>
                  <td style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>{employee.department}</td>
                  <td style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>{employee.role}</td>
                  <td style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      backgroundColor: employee.score >= 80 ? '#d4edda' : employee.score >= 60 ? '#fff3cd' : '#f8d7da',
                      color: employee.score >= 80 ? '#155724' : employee.score >= 60 ? '#856404' : '#721c24',
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold'
                    }}>
                      {employee.score}%
                    </span>
                  </td>
                  <td style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      backgroundColor: employee.status === 'Active' ? '#d4edda' : '#f8d7da',
                      color: employee.status === 'Active' ? '#155724' : '#721c24',
                      borderRadius: '12px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold'
                    }}>
                      {employee.status}
                    </span>
                  </td>
                  {canAddEmployee && (
                    <td style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
                      <button style={{
                        padding: '0.25rem 0.5rem',
                        backgroundColor: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        marginRight: '0.5rem'
                      }}>
                        Edit
                      </button>
                      <button style={{
                        padding: '0.25rem 0.5rem',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                      }}>
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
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
          <button style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '1rem'
          }}>
            Choose File
          </button>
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
          <button style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}>
            Generate Report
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
          <button style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}>
            View Analysis
          </button>
        </div>
      </div>
    </div>
  )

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
            <button style={{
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
            <button style={{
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
    </div>
  )
}

export default App
