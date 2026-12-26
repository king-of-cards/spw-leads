import { Navigate, Route, Routes } from "react-router";
import { AppLayout } from "./components/layout/AppLayout";
import { RequireLogin } from "./components/layout/RequireLogin";
import { ComingSoonPage } from "./pages/ComingSoonPage";
import { LeadsPage } from "./pages/LeadsPage";
import { LoginPage } from "./pages/LoginPage";
import { OverviewPage } from "./pages/OverviewPage";
import { UploadPage } from "./pages/UploadPage";
import { UsersPage } from "./pages/UsersPage";
import { WorkPage } from "./pages/WorkPage";

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<Navigate to="/chat/login" replace />} />
      <Route
        path="chat/login"
        element={<LoginPage key="chat" portal="chat" />}
      />
      <Route
        path="store/login"
        element={<LoginPage key="store" portal="store" />}
      />
      <Route
        path="admin/login"
        element={<LoginPage key="admin" portal="admin" />}
      />

      <Route element={<RequireLogin />}>
        <Route element={<AppLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="leads" element={<LeadsPage />} />
          <Route path="work" element={<WorkPage />} />
          <Route path="admin" element={<Navigate to="/" replace />} />
          <Route element={<RequireLogin roles={["admin"]} />}>
            <Route path="bulk-upload" element={<UploadPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route
              path="stores"
              element={<ComingSoonPage title="Stores and pincodes" />}
            />
            <Route
              path="sync"
              element={<ComingSoonPage title="Sync status" />}
            />
            <Route
              path="settings"
              element={<ComingSoonPage title="Settings" />}
            />
          </Route>
          <Route
            path="*"
            element={
              <ComingSoonPage
                title="Page not found"
                text="Check the address, or pick a screen from the menu."
              />
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
