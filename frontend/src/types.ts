export type ModuleId =
  | 'dashboard' | 'enquiries' | 'clients' | 'quotations' | 'bookings'
  | 'projects' | 'calendar' | 'team' | 'editing' | 'galleries'
  | 'approvals' | 'commercial' | 'deliveries' | 'finance' | 'settings'

export interface DashboardStats {
  enquiries: number
  bookings: number
  activeProjects: number
  pendingApprovals: number
}
