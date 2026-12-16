import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { addDays } from './time'
import type { Break, BreakRule, Page, Profile, Shift, TimeEntry } from './types'

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('/auth/me') })

export const useBreakRules = () =>
  useQuery({ queryKey: ['break-rules'], queryFn: () => api<BreakRule[]>('/break-rules') })

export const useOpenEntry = () =>
  useQuery({
    queryKey: ['entries', 'open'],
    queryFn: async () => (await api<Page<TimeEntry>>('/time-entries/my?status=open&limit=1')).data[0] ?? null,
  })

export const useEntries = (from: string, to: string) =>
  useQuery({
    queryKey: ['entries', from, to],
    queryFn: async () => (await api<Page<TimeEntry>>(`/time-entries/my?from=${from}&to=${to}&limit=100`)).data,
  })

/** Shifts from one day on, four weeks ahead. */
export const useUpcomingShifts = (from: string) =>
  useQuery({
    queryKey: ['shifts', from],
    queryFn: async () => (await api<Page<Shift>>(`/shifts/my?from=${from}&to=${addDays(from, 28)}&limit=100`)).data,
  })

/** Clocking actions. The server sets every timestamp; afterwards the entries are loaded again. */
export const useClockActions = () => {
  const queryClient = useQueryClient()
  const onSettled = () => queryClient.invalidateQueries({ queryKey: ['entries'] })
  return {
    clockIn: useMutation({ mutationFn: () => api<TimeEntry>('/time-entries/clock-in', { method: 'POST' }), onSettled }),
    clockOut: useMutation({ mutationFn: () => api<TimeEntry>('/time-entries/clock-out', { method: 'POST' }), onSettled }),
    startBreak: useMutation({
      mutationFn: (entryId: string) => api<Break>(`/time-entries/${entryId}/breaks`, { method: 'POST' }),
      onSettled,
    }),
    endBreak: useMutation({
      mutationFn: (breakId: string) => api<Break>(`/breaks/${breakId}/end`, { method: 'PATCH' }),
      onSettled,
    }),
  }
}
