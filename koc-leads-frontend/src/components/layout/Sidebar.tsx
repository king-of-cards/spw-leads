import { NavLink } from "react-router";
import type { Role } from "../../types/auth";
import { Icon, type IconName } from "../Icon";

interface Item {
  to: string;
  label: string;
  icon: IconName;
}

const OVERVIEW: Item = { to: "/", label: "Overview", icon: "overview" };
const LEADS: Item = { to: "/leads", label: "Leads", icon: "leads" };

const TEAM_MENU: Item[] = [
  OVERVIEW,
  LEADS,
  { to: "/work", label: "My work", icon: "work" },
];

const ADMIN_MENU: Item[] = [
  OVERVIEW,
  LEADS,
  { to: "/work", label: "Team work", icon: "work" },
  { to: "/bulk-upload", label: "Bulk upload", icon: "upload" },
  { to: "/users", label: "Users", icon: "users" },
  { to: "/stores", label: "Stores and pincodes", icon: "stores" },
];

const SUPPORT: Item[] = [
  { to: "/sync", label: "Sync status", icon: "sync" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

function Group({
  title,
  items,
  onPick,
}: {
  title: string;
  items: Item[];
  onPick: () => void;
}) {
  return (
    <nav aria-label={title} className="flex flex-col gap-1">
      <p className="px-3 pb-2 text-xs font-semibold text-muted">{title}</p>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          onClick={onPick}
          className={({ isActive }) =>
            `flex min-h-11 items-center gap-3 rounded-[10px] px-3 ${
              isActive
                ? "bg-brand-soft font-semibold text-brand"
                : "font-medium text-body hover:bg-brand-tint"
            }`
          }
        >
          <Icon name={item.icon} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Each role sees only its own menu */
export function Sidebar({ role, onPick }: { role: Role; onPick: () => void }) {
  const admin = role === "admin";
  return (
    <div className="flex flex-col gap-6">
      <Group
        title="Menu"
        items={admin ? ADMIN_MENU : TEAM_MENU}
        onPick={onPick}
      />
      {admin && <Group title="Support" items={SUPPORT} onPick={onPick} />}
    </div>
  );
}
