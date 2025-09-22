import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { api } from '@/services/api'
import type { LoginRequest } from '@/types'

export function useAuth() {
  const queryClient = useQueryClient()
  const [isInitialized, setIsInitialized] = useState(false)

  // Query current user
  const {
    data: user,
    isLoading,
  } = useQuery({
    queryKey: ['currentUser'],
    queryFn: api.getCurrentUser,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!localStorage.getItem('auth_token'),
    onSettled: () => setIsInitialized(true),
  })

  // Login mutation
  const loginMutation = useMutation(api.login, {
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
      queryClient.setQueryData(['currentUser'], data.user)
      toast.success(`Welcome back, ${data.user.full_name}!`)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Login failed')
    },
  })

  // Logout mutation
  const logoutMutation = useMutation(api.logout, {
    onSuccess: () => {
      queryClient.clear()
      toast.success('Logged out successfully')
    },
  })

  const login = (credentials: LoginRequest) => {
    return loginMutation.mutateAsync(credentials)
  }

  const logout = () => {
    return logoutMutation.mutateAsync()
  }

  return {
    user,
    isLoading: !isInitialized || isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    isLoggingIn: loginMutation.isLoading,
    isLoggingOut: logoutMutation.isLoading,
  }
}
