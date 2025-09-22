import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

export interface User {
  id: string
  username: string
  email: string
  fullName: string
  role: 'admin' | 'hr' | 'manager' | 'viewer'
  department?: string
}

export interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Mock users for development
const mockUsers: User[] = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@company.com',
    fullName: 'System Administrator',
    role: 'admin',
    department: 'IT'
  },
  {
    id: '2',
    username: 'hr',
    email: 'hr@company.com',
    fullName: 'HR Manager',
    role: 'hr',
    department: 'Human Resources'
  },
  {
    id: '3',
    username: 'manager',
    email: 'manager@company.com',
    fullName: 'Department Manager',
    role: 'manager',
    department: 'Engineering'
  },
  {
    id: '4',
    username: 'viewer',
    email: 'viewer@company.com',
    fullName: 'John Viewer',
    role: 'viewer',
    department: 'Sales'
  }
]

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for stored auth token
    const token = localStorage.getItem('authToken')
    const userData = localStorage.getItem('userData')
    
    if (token && userData) {
      try {
        setUser(JSON.parse(userData))
      } catch (error) {
        localStorage.removeItem('authToken')
        localStorage.removeItem('userData')
      }
    }
    
    setIsLoading(false)
  }, [])

  const login = async (username: string, password: string) => {
    setIsLoading(true)
    
    // Mock authentication - replace with real API call
    const foundUser = mockUsers.find(u => u.username === username)
    
    if (foundUser && password === 'password') {
      const token = `mock-token-${foundUser.id}`
      localStorage.setItem('authToken', token)
      localStorage.setItem('userData', JSON.stringify(foundUser))
      setUser(foundUser)
    } else {
      throw new Error('Invalid credentials')
    }
    
    setIsLoading(false)
  }

  const logout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userData')
    setUser(null)
  }

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export { AuthProvider, useAuth }
