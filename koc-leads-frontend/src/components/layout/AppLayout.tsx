import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Outlet, useNavigate } from "react-router";
import { logout } from "../../api/auth";
import { USER_KEY, useUser } from "../../lib/useUser";
import { Icon } from "../Icon";
import { Sidebar } from "./Sidebar";

/** Side menu on the left, the current page on the right. On a phone the menu opens with a button. */
export function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const leave = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      navigate(`/${user?.role ?? "chat"}/login`, { replace: true });
      queryClient.clear();
      queryClient.setQueryData(USER_KEY, null);
    },
  });
  if (!user) return null;

  return (
    <div className="compact min-h-dvh lg:flex">
      <aside className="border-line p-4 lg:w-68 lg:shrink-0 lg:border-r lg:px-4.5 lg:py-6.5">
        <div className="flex items-center justify-between lg:mb-6.5">
          <div className="flex items-center gap-2.5 px-2">
            <img src="/favicon.svg" alt="" width={26} height={26} />
            <span className="text-xl font-bold text-brand">KOC Leads</span>
          </div>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
        <div className={`${open ? "mt-4 block" : "hidden"} lg:mt-0 lg:block`}>
          <Sidebar role={user.role} onPick={() => setOpen(false)} />
          <div className="mt-6 border-t border-line pt-4">
            <p className="px-3 font-semibold">{user.full_name}</p>
            <p className="px-3 text-[13px] text-muted">
              {user.branch ??
                (user.role === "admin"
                  ? "All leads and users"
                  : "Chat support")}
            </p>
            <button
              type="button"
              onClick={() => leave.mutate()}
              disabled={leave.isPending}
              className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 font-medium text-body hover:bg-brand-tint"
            >
              <Icon name="logout" />
              Log out
            </button>
            {leave.isError && (
              <p role="alert" className="px-3 text-[13px] text-bad">
                {leave.error.message}
              </p>
            )}
          </div>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-4 pb-7 lg:px-6 lg:pt-5.5">
        <Outlet />
      </main>
    </div>
  );
}
