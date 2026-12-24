import {
  CalendarDays, CheckCircle2, Clapperboard, ClipboardList,
  CreditCard, FolderKanban, GalleryVerticalEnd, LayoutDashboard, PackageCheck,
  ReceiptText, Settings, Users, UserRoundSearch, BriefcaseBusiness, LogOut,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ModuleId } from '../types'

interface NavItem { id: ModuleId; label: string; icon: LucideIcon }
interface NavGroup { label: string; items: NavItem[] }

const groups: NavGroup[] = [
  { label: 'OVERVIEW', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  { label: 'BUSINESS', items: [
    { id: 'enquiries', label: 'Enquiries', icon: UserRoundSearch },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'quotations', label: 'Quotations', icon: ReceiptText },
    { id: 'bookings', label: 'Bookings', icon: ClipboardList },
  ] },
  { label: 'OPERATIONS', items: [
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'calendar', label: 'Shoot Calendar', icon: CalendarDays },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'editing', label: 'Editing', icon: Clapperboard },
  ] },
  { label: 'CLIENT EXPERIENCE', items: [
    { id: 'galleries', label: 'Galleries', icon: GalleryVerticalEnd },
    { id: 'approvals', label: 'Approvals', icon: CheckCircle2 },
    { id: 'commercial', label: 'Commercial', icon: BriefcaseBusiness },
    { id: 'deliveries', label: 'Deliveries', icon: PackageCheck },
  ] },
  { label: 'BUSINESS INSIGHTS', items: [{ id: 'finance', label: 'Finance', icon: CreditCard }] },
  { label: 'SETTINGS', items: [{ id: 'settings', label: 'Settings', icon: Settings }] },
]

interface Props { active: ModuleId; onNavigate: (id: ModuleId) => void; onLogout: () => void }

export default function Sidebar({ active, onNavigate, onLogout }: Props) {
  return (
    <aside className="sidebar">
      <div className="brand-lockup">
        <div className="brand-mark">ST</div>
        <div>
          <div className="brand-name">STORY TELLER</div>
          <div className="brand-subtitle">STUDIO OS</div>
        </div>
      </div>
      <div className="studio-location">NAGPUR & PUNE HQ</div>
      <div className="sidebar-scroll">
        {groups.map(group => (
          <section className="nav-group" key={group.label}>
            <p className="nav-heading">{group.label}</p>
            {group.items.map(item => {
              const Icon = item.icon
              return (
                <button
                  className={`nav-item ${active === item.id ? 'active' : ''}`}
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                >
                  <Icon size={16} strokeWidth={1.7} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </section>
        ))}
      </div>
      <div className="sidebar-footer">
        <div className="avatar">RD</div>
        <div className="profile-copy"><strong>Rohan Deshmukh</strong><span>Studio Director</span></div>
        <button className="sidebar-logout" onClick={onLogout} title="Logout" aria-label="Logout"><LogOut size={16} /></button>
      </div>
    </aside>
  )
}


