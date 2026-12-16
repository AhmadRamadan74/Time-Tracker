import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { api, apiAll } from './api.ts'
import { useSession } from './session.tsx'
import { createRealtimeClient } from './supabase.ts'
import type { Employee, GroupBy, Page, Report, Shift, TimeEntry } from './types.ts'

export const useEmployees = () =>
  useQuery({ queryKey: ['employees'], queryFn: () => api<Employee[]>('/employees'), staleTime: 5 * 60_000 })

export type EntryFilters = { user_id?: string; from?: string; to?: string; status?: string; page?: number; limit?: number }

export const useEntries = (filters: EntryFilters) =>
  useQuery({
    queryKey: ['entries', filters],
    queryFn: () => api<Page<TimeEntry>>('/time-entries', { params: filters }),
    placeholderData: keepPreviousData,
  })

export const useOpenEntries = () =>
  useQuery({
    queryKey: ['entries', 'open'],
    queryFn: () => apiAll<TimeEntry>('/time-entries', { status: 'open' }),
    refetchInterval: 30_000, // keeps the board fresh when the live connection is down
  })

export type ReportFilters = { from: string; to: string; group_by: GroupBy; user_id?: string }

export const useReport = (filters: ReportFilters) =>
  useQuery({
    queryKey: ['report', filters],
    queryFn: () => api<Report>('/reports/summary', { params: filters }),
    placeholderData: keepPreviousData,
  })

export const useShifts = (from: string, to: string) =>
  useQuery({ queryKey: ['shifts', from, to], queryFn: () => apiAll<Shift>('/shifts', { from, to }) })

const useRefreshEntries = () => {
  const queryClient = useQueryClient()
  return () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['entries'] }),
    queryClient.invalidateQueries({ queryKey: ['report'] }),
  ])
}

export const useApproveEntry = () => {
  const refresh = useRefreshEntries()
  return useMutation({
    mutationFn: (entry: TimeEntry) => api<TimeEntry>(`/time-entries/${entry.id}/approve`, { method: 'PATCH' }),
    onSuccess: (entry) => toast.success(`Approved ${entry.employee_name}’s entry`),
    onSettled: refresh,
  })
}

export const useCorrectEntry = () => {
  const refresh = useRefreshEntries()
  return useMutation({
    mutationFn: ({ id, ...json }: { id: string; clock_in?: string; clock_out?: string; note: string }) =>
      api<TimeEntry>(`/time-entries/${id}`, { method: 'PATCH', json }),
    meta: { showsOwnError: true },
    onSuccess: (entry) => toast.success(`Corrected ${entry.employee_name}’s entry`),
    onSettled: refresh,
  })
}

type ShiftInput = Partial<Pick<Shift, 'id' | 'user_id' | 'planned_start' | 'planned_end' | 'location' | 'status'>>

/** Creates a shift, or updates it when an id is given. */
export const useSaveShift = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...json }: ShiftInput) =>
      id ? api<Shift>(`/shifts/${id}`, { method: 'PATCH', json }) : api<Shift>('/shifts', { method: 'POST', json }),
    meta: { showsOwnError: true },
    onSuccess: (shift, input) =>
      toast.success(shift.status === 'cancelled' ? 'Shift cancelled' : input.id ? 'Shift updated' : 'Shift planned'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['shifts'] }),
  })
}

/** Reloads entries and reports whenever someone clocks in or out or takes a break. Returns whether it is connected. */
export const useLiveEntries = () => {
  const token = useSession().session?.access_token
  const refresh = useRefreshEntries()
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    if (!token) return
    const client = createRealtimeClient(token)
    let isActive = true
    // The token has to be set before joining: a channel joined without it gets no rows through RLS.
    void client.realtime.setAuth(token).then(() => {
      if (!isActive) return
      client.channel('clock-board')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, refresh)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'breaks' }, refresh)
        // Joining the channel is not enough: changes only flow once Supabase confirms it is watching the database.
        // Reload then, to pick up whatever happened before (also after a reconnect).
        .on('system', {}, ({ extension, status }: { extension: string; status: string }) => {
          if (extension !== 'postgres_changes') return
          setIsLive(status === 'ok')
          if (status === 'ok') void refresh()
        })
        .subscribe((status) => {
          if (status !== 'SUBSCRIBED') setIsLive(false)
        })
    })
    return () => {
      isActive = false
      void client.removeAllChannels()
    }
    // refresh only wraps the stable query client
  }, [token])

  return isLive
}
