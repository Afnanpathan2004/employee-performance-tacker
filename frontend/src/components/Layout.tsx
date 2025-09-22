import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Users, 
  Upload, 
  FileText, 
  Settings, 
  Bell, 
  User, 
  LogOut,
  Menu,
  X,
  Shield,
  UserCog,
  FileSearch
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

interface NavigationItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles?: string[]
}

const navigation: NavigationItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Employees', href: '/employees', icon: Users },
  { name: 'Upload Data', href: '/upload', icon: Upload, roles: ['admin', 'hr'] },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'Admin', href: '/admin', icon: Settings, roles: ['admin'] },
]

const adminSubNavigation: NavigationItem[] = [
  { name: 'System Overview', href: '/admin', icon: LayoutDashboard },
  { name: 'User Management', href: '/admin/users', icon: UserCog },
  { name: 'System Settings', href: '/admin/settings', icon: Settings },
  { name: 'Audit Logs', href: '/admin/audit', icon: FileSearch },
]

export function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const filteredNavigation = navigation.filter(item => 
    !item.roles || (user?.role && item.roles.includes(user.role))
  )

  const isAdminRoute = location.pathname.startsWith('/admin')
  const currentNavigation = isAdminRoute && user?.role === 'admin' ? adminSubNavigation : filteredNavigation

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-40 lg:hidden ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white">
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button
              type="button"
              className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>
          <SidebarContent 
            navigation={currentNavigation} 
            currentPath={location.pathname}
            user={user}
            onLogout={handleLogout}
            isAdminRoute={isAdminRoute}
          />
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0">
        <SidebarContent 
          navigation={currentNavigation} 
          currentPath={location.pathname}
          user={user}
          onLogout={handleLogout}
          isAdminRoute={isAdminRoute}
        />
      </div>

      {/* Main content */}
      <div className="lg:pl-64 flex flex-col flex-1">
        {/* Top bar */}
        <div className="sticky top-0 z-10 lg:hidden pl-1 pt-1 sm:pl-3 sm:pt-3 bg-gray-50">
          <button
            type="button"
            className="-ml-0.5 -mt-0.5 h-12 w-12 inline-flex items-center justify-center rounded-md text-gray-500 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>

        {/* Page content */}
        <main className="flex-1">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ 
  navigation, 
  currentPath, 
  user, 
  onLogout, 
  isAdminRoute 
}: { 
  navigation: NavigationItem[]
  currentPath: string
  user: any
  onLogout: () => void
  isAdminRoute: boolean
}) {
  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white border-r border-gray-200">
      {/* Logo */}
      <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
        <div className="flex items-center flex-shrink-0 px-4">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div className="ml-3">
              <h1 className="text-lg font-semibold text-gray-900">EmpTracker</h1>
              <p className="text-xs text-gray-500">Performance System</p>
            </div>
          </div>
        </div>

        {/* Admin breadcrumb */}
        {isAdminRoute && (
          <div className="mt-4 px-4">
            <nav className="flex" aria-label="Breadcrumb">
              <ol className="flex items-center space-x-2">
                <li>
                  <Link to="/admin" className="text-sm text-gray-500 hover:text-gray-700">
                    Admin Panel
                  </Link>
                </li>
                {currentPath !== '/admin' && (
                  <>
                    <span className="text-gray-300">/</span>
                    <li className="text-sm text-gray-900">
                      {navigation.find(item => item.href === currentPath)?.name}
                    </li>
                  </>
                )}
              </ol>
            </nav>
          </div>
        )}

        {/* Navigation */}
        <nav className="mt-5 flex-1 px-2 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            const isActive = currentPath === item.href
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                  isActive
                    ? 'bg-primary-100 text-primary-900'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon
                  className={`mr-3 flex-shrink-0 h-5 w-5 ${
                    isActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'
                  }`}
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* User profile */}
      <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
        <div className="flex items-center w-full">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-primary-600 font-medium text-sm">
                {user?.fullName?.split(' ').map((n: string) => n[0]).join('') || 'U'}
              </span>
            </div>
          </div>
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.fullName || 'User'}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1) || 'Role'}
            </p>
          </div>
          <div className="flex space-x-2">
            <Link
              to="/notifications"
              className="p-1 rounded-full text-gray-400 hover:text-gray-500"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <Link
              to="/profile"
              className="p-1 rounded-full text-gray-400 hover:text-gray-500"
              title="Profile"
            >
              <User className="h-4 w-4" />
            </Link>
            <button
              onClick={onLogout}
              className="p-1 rounded-full text-gray-400 hover:text-red-500"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
