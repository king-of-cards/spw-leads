import { useState } from 'react'
import { Outlet } from 'react-router'
import { Icon } from '../Icon'
import { Sidebar } from './Sidebar'

/** Side menu on the left, the current page on the right. On a phone the menu opens with a button. */
export function AppLayout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="border-line p-4 lg:w-58 lg:shrink-0 lg:border-r lg:px-4.5 lg:py-6.5">
        <div className="flex items-center justify-between lg:mb-6.5">
          <div className="flex items-center gap-2.5 px-2">
            <img src="/favicon.svg" alt="" width={26} height={26} />
            <span className="text-xl font-bold text-brand">KOC Leads</span>
          </div>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
        <div className={`${open ? 'mt-4 block' : 'hidden'} lg:mt-0 lg:block`}>
          <Sidebar onPick={() => setOpen(false)} />
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-4 pb-7 lg:px-6 lg:pt-5.5">
        <Outlet />
      </main>
    </div>
  )
}
