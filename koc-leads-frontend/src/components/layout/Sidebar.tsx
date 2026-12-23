import { NavLink } from 'react-router'
import { Icon, type IconName } from '../Icon'

const MENU: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Overview', icon: 'overview' },
  { to: '/leads', label: 'Leads', icon: 'leads' },
  { to: '/bulk-upload', label: 'Bulk upload', icon: 'upload' },
  { to: '/users', label: 'Users', icon: 'users' },
  { to: '/stores', label: 'Stores and pincodes', icon: 'stores' },
]

const SUPPORT: typeof MENU = [
  { to: '/sync', label: 'Sync status', icon: 'sync' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

function Group({ title, items, onPick }: { title: string; items: typeof MENU; onPick: () => void }) {
  return (
    <nav aria-label={title} className="flex flex-col gap-1">
      <p className="px-3 pb-2 text-xs font-semibold text-muted">{title}</p>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onPick}
          className={({ isActive }) =>
            `flex min-h-11 items-center gap-3 rounded-[10px] px-3 ${
              isActive ? 'bg-brand-soft font-semibold text-brand' : 'font-medium text-body hover:bg-brand-tint'
            }`
          }
        >
          <Icon name={item.icon} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function Sidebar({ onPick }: { onPick: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <Group title="Menu" items={MENU} onPick={onPick} />
      <Group title="Support" items={SUPPORT} onPick={onPick} />
    </div>
  )
}
