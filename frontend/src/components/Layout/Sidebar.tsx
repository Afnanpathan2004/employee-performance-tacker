import { NavLink } from 'react-router-dom'
import { X, BarChart3, Users, Upload, FileText, Settings, Home } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { UserRole } from '@/types'
import { cn } from '@/utils/cn'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home, roles: [UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER] },
  { name: 'Employees', href: '/employees', icon: Users, roles: [UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.VIEWER] },
  { name: 'Upload Data', href: '/upload', icon: Upload, roles: [UserRole.ADMIN, UserRole.HR, UserRole.MANAGER] },
  { name: 'Reports', href: '/reports', icon: FileText, roles: [UserRole.ADMIN, UserRole.HR, UserRole.MANAGER] },
  { name: 'Administration', href: '/admin', icon: Settings, roles: [UserRole.ADMIN] },
]

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth()

  const filteredNavigation = navigation.filter(item => 
    user && item.roles.includes(user.role as UserRole)
  )

  return (
    <>
      <div
        className={cn(
          'fixed inset-y-0 z-50 flex w-64 flex-col transition-transform duration-300 ease-in-out lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-white border-r border-gray-200 px-6 pb-4">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <div className="flex items-center">
              <BarChart3 className="h-8 w-8 text-primary-600" />
              <span className="ml-2 text-lg font-semibold text-gray-900">
                Tata Motors
              </span>
            </div>
            <button
              type="button"
              className="-m-2.5 p-2.5 lg:hidden"
              onClick={onClose}
            >
              <span className="sr-only">Close sidebar</span>
              <X className="h-6 w-6 text-gray-400" aria-hidden="true" />
            </button>
          </div>
          
          <nav className="flex flex-1 flex-col">
            <ul role="list" className="flex flex-1 flex-col gap-y-7">
              <li>
                <ul role="list" className="-mx-2 space-y-1">
                  {filteredNavigation.map((item) => (
                    <li key={item.name}>
                      <NavLink
                        to={item.href}
                        className={({ isActive }) =>
                          cn(
                            'group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold transition-colors',
                            isActive
                              ? 'bg-primary-50 text-primary-600'
                              : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
                          )
                        }
                        onClick={() => onClose()}
                      >
                        <item.icon
                          className="h-6 w-6 shrink-0"
                          aria-hidden="true"
                        />
                        {item.name}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </li>
              
              <li className="mt-auto">
                <div className="rounded-lg bg-gray-50 p-4">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 text-white">
                        <Users className="h-6 w-6" />
                      </div>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">
                        {user?.full_name}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {user?.role} • {user?.department}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </>
  )
}
