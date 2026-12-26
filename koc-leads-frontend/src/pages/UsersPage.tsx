import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getUsers } from "../api/users";
import { Status } from "../components/Status";
import {
  AddUserDialog,
  EditUserDialog,
  PasswordDialog,
} from "../components/users/UserDialogs";
import type { TeamUser } from "../types/user";

const ROLE = { admin: "Admin", chat: "Chat support", store: "Store executive" };

const FILTERS: { label: string; matches: (user: TeamUser) => boolean }[] = [
  { label: "All", matches: () => true },
  { label: "Chat support", matches: (u) => u.role === "chat" },
  { label: "Store executives", matches: (u) => u.role === "store" },
  { label: "No password", matches: (u) => !u.has_password },
];

type Open = { box: "add" } | { box: "edit" | "password"; user: TeamUser };

function Badge({ good, children }: { good: boolean; children: string }) {
  return (
    <span
      className={`rounded-xl px-2.5 py-1 text-[13px] font-semibold ${good ? "bg-[#dff3ea] text-[#14553f]" : "bg-[#fbe9c6] text-[#6b4300]"}`}
    >
      {children}
    </span>
  );
}

export function UsersPage() {
  const { data: users, error } = useQuery({
    queryKey: ["users"],
    queryFn: getUsers,
  });
  const [filter, setFilter] = useState(0);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Open>();
  const [message, setMessage] = useState("");

  const show = (next: Open) => {
    setMessage("");
    setOpen(next);
  };
  const close = () => setOpen(undefined);
  const done = (text: string) => {
    close();
    setMessage(text);
  };

  const typed = search.trim().toLowerCase();
  const shown = users?.filter(
    (u) =>
      FILTERS[filter].matches(u) &&
      `${u.full_name} ${u.username} ${u.branch ?? ""}`
        .toLowerCase()
        .includes(typed),
  );

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="flex-[1_1_200px] text-2xl font-semibold">Users</h1>
        <button
          type="button"
          className="btn"
          onClick={() => show({ box: "add" })}
        >
          Add user
        </button>
      </header>
      <p
        role="status"
        className={
          message
            ? "rounded-xl bg-[#dff3ea] px-4 py-3 font-semibold text-[#14553f]"
            : "sr-only"
        }
      >
        {message}
      </p>

      {!users || !shown ? (
        <Status error={error} />
      ) : (
        <section className="card flex flex-col gap-3.5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map(({ label, matches }, index) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={filter === index}
                  onClick={() => setFilter(index)}
                  className={`min-h-11 rounded-full border px-4 font-semibold ${
                    filter === index
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line text-body"
                  }`}
                >
                  {label} {users.filter(matches).length}
                </button>
              ))}
            </div>
            <label className="field-label ml-auto w-full sm:w-64">
              Search
              <input
                type="search"
                className="field"
                placeholder="Name, username or branch"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="font-semibold text-bad">
              Could not refresh. {error.message}
            </p>
          )}

          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full whitespace-nowrap">
              <thead className="bg-[#faf8fe] text-left text-[13px] text-body">
                <tr>
                  {[
                    "Name",
                    "Type",
                    "Branch",
                    "New leads",
                    "Password",
                    "Login",
                    "Change",
                  ].map((title) => (
                    <th key={title} scope="col" className="p-3 font-semibold">
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((user) => (
                  <tr key={user.id} className="border-t border-line">
                    <th scope="row" className="p-3 text-left font-bold">
                      {user.full_name}
                      <span className="block text-[13px] font-medium text-body">
                        {user.username}
                      </span>
                    </th>
                    <td className="p-3">{ROLE[user.role]}</td>
                    <td className="p-3">{user.branch ?? "–"}</td>
                    <td className="p-3">
                      {user.role === "chat"
                        ? user.gets_new_leads && user.active
                          ? "Yes"
                          : "No"
                        : "–"}
                    </td>
                    <td className="p-3">
                      <Badge good={user.has_password}>
                        {user.has_password ? "Set" : "Not set"}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <Badge good={user.active}>
                        {user.active ? "On" : "Off"}
                      </Badge>
                    </td>
                    <td className="px-3 py-1.5">
                      <span className="flex gap-2">
                        <button
                          type="button"
                          className="btn-light"
                          aria-label={`Set password for ${user.full_name}`}
                          onClick={() => show({ box: "password", user })}
                        >
                          Set password
                        </button>
                        {user.role !== "admin" && (
                          <button
                            type="button"
                            className="btn-light"
                            aria-label={`Edit ${user.full_name}`}
                            onClick={() => show({ box: "edit", user })}
                          >
                            Edit
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && (
              <p className="p-6 text-center text-body">No users match</p>
            )}
          </div>
        </section>
      )}

      {open?.box === "add" && <AddUserDialog onClose={close} onDone={done} />}
      {open?.box === "edit" && (
        <EditUserDialog user={open.user} onClose={close} onDone={done} />
      )}
      {open?.box === "password" && (
        <PasswordDialog user={open.user} onClose={close} onDone={done} />
      )}
    </>
  );
}
