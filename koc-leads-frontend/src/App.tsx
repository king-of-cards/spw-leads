import { Route, Routes } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { LeadsPage } from './pages/LeadsPage'
import { OverviewPage } from './pages/OverviewPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="bulk-upload" element={<ComingSoonPage title="Bulk upload" />} />
        <Route path="users" element={<ComingSoonPage title="Users" />} />
        <Route path="stores" element={<ComingSoonPage title="Stores and pincodes" />} />
        <Route path="sync" element={<ComingSoonPage title="Sync status" />} />
        <Route path="settings" element={<ComingSoonPage title="Settings" />} />
        <Route path="*" element={<ComingSoonPage title="Page not found" text="Check the address, or pick a screen from the menu." />} />
      </Route>
    </Routes>
  )
}
