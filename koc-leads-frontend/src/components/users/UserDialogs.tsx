import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  changeUser,
  createUser,
  getBranches,
  setPassword,
} from "../../api/users";
import type { TeamUser } from "../../types/user";
import { Dialog } from "../Dialog";
import { PasswordField } from "./PasswordField";

interface Props {
  user: TeamUser;
  onClose: () => void;
  onDone: (message: string) => void;
}

function Problem({ error }: { error: Error | null }) {
  return (
    error && (
      <p
        role="alert"
        className="rounded-[10px] bg-[#fdeeee] px-3 py-2.5 font-semibold text-bad"
      >
        {error.message}
      </p>
    )
  );
}

function BranchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const { data, error } = useQuery({
    queryKey: ["branches"],
    queryFn: getBranches,
    staleTime: Infinity,
    refetchInterval: false,
  });
  return (
    <label className="field-label">
      Branch
      <select
        className="field"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          {error ? "Branches could not be loaded" : "Choose a branch"}
        </option>
        {data?.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function NewLeadsField({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 font-medium">
      <input
        type="checkbox"
        className="size-5 accent-brand"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      Gets new Sheet 1 leads
    </label>
  );
}

export function AddUserDialog({ onClose, onDone }: Omit<Props, "user">) {
  const [role, setRole] = useState<"chat" | "store">("chat");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setNewPassword] = useState("");
  const [branchId, setBranchId] = useState("");
  const [getsNewLeads, setGetsNewLeads] = useState(true);
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: () =>
      createUser({
        username,
        password,
        role,
        full_name: fullName,
        branch_id: role === "store" ? Number(branchId) : null,
        gets_new_leads: role === "chat" && getsNewLeads,
      }),
    onSuccess: async (user) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      onDone(`${user.full_name} was added. Username: ${user.username}`);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate();
  };

  return (
    <Dialog title="Add user" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <label className="field-label">
          Type of user
          <select
            className="field"
            value={role}
            onChange={(e) => setRole(e.target.value as "chat" | "store")}
          >
            <option value="chat">Chat support agent</option>
            <option value="store">Store executive</option>
          </select>
        </label>
        <label className="field-label">
          Full name
          <input
            className="field"
            required
            maxLength={150}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>
        <label className="field-label">
          Username
          <input
            className="field"
            required
            minLength={3}
            maxLength={50}
            pattern="[a-z0-9._\-]+"
            autoCapitalize="none"
            spellCheck={false}
            title="Use small letters, numbers, dots and dashes, without spaces"
            placeholder={role === "store" ? "umesh.hoodi" : "harshitha"}
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
          />
        </label>
        {role === "store" ? (
          <BranchField value={branchId} onChange={setBranchId} />
        ) : (
          <NewLeadsField value={getsNewLeads} onChange={setGetsNewLeads} />
        )}
        <PasswordField value={password} onChange={setNewPassword} />
        <Problem error={add.error} />
        <button type="submit" className="btn" disabled={add.isPending}>
          {add.isPending ? "Adding…" : "Add user"}
        </button>
      </form>
    </Dialog>
  );
}

export function EditUserDialog({ user, onClose, onDone }: Props) {
  const [fullName, setFullName] = useState(user.full_name);
  const [branchId, setBranchId] = useState(String(user.branch_id ?? ""));
  const [getsNewLeads, setGetsNewLeads] = useState(user.gets_new_leads);
  const [active, setActive] = useState(user.active);
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () =>
      changeUser(user.id, {
        full_name: fullName,
        active,
        ...(user.role === "store"
          ? { branch_id: Number(branchId) }
          : { gets_new_leads: getsNewLeads }),
      }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      onDone(`${saved.full_name} was saved`);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <Dialog title={`Edit ${user.full_name}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <label className="field-label">
          Full name
          <input
            className="field"
            required
            maxLength={150}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>
        {user.role === "store" ? (
          <BranchField value={branchId} onChange={setBranchId} />
        ) : (
          <NewLeadsField value={getsNewLeads} onChange={setGetsNewLeads} />
        )}
        <label className="flex min-h-11 items-center gap-3 font-medium">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Can log in
        </label>
        {!active && user.active && (
          <p className="text-body">
            {user.full_name} will be logged out now. Their leads and remarks
            stay
            {user.role === "chat"
              ? ", and new leads go to the other agents"
              : ""}
            .
          </p>
        )}
        <Problem error={save.error} />
        <button type="submit" className="btn" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </form>
    </Dialog>
  );
}

export function PasswordDialog({ user, onClose, onDone }: Props) {
  const [password, setNewPassword] = useState("");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () => setPassword(user.id, password),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      onDone(`New password saved for ${user.full_name}`);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <Dialog title={`Password for ${user.full_name}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <p className="text-body">
          Username: <strong className="text-ink">{user.username}</strong>. Copy
          the password before you save, because it cannot be seen again.
        </p>
        {user.role === "admin" && (
          <p className="font-semibold text-bad">
            This is your own login. You will need to log in again.
          </p>
        )}
        <PasswordField value={password} onChange={setNewPassword} />
        <Problem error={save.error} />
        <button type="submit" className="btn" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save password"}
        </button>
      </form>
    </Dialog>
  );
}
