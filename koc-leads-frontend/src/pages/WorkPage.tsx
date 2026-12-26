import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { getMyWork, getPersonWork, getTeamWork } from "../api/work";
import { Status } from "../components/Status";
import { PeriodPicker } from "../components/work/PeriodPicker";
import { PersonReport } from "../components/work/PersonReport";
import { TeamTable } from "../components/work/TeamTable";
import { useUser } from "../lib/useUser";
import type { Period } from "../types/work";

const PERIODS: Period[] = [1, 7, 30, 0];

function Team({
  days,
  onOpen,
}: {
  days: Period;
  onOpen: (id: number) => void;
}) {
  const { data, error } = useQuery({
    queryKey: ["work", "team", days],
    queryFn: () => getTeamWork(days),
    placeholderData: keepPreviousData,
  });
  if (!data) return <Status error={error} />;
  return (
    <>
      <TeamTable
        title="Chat support"
        people={data.filter((p) => p.role === "chat")}
        onOpen={onOpen}
      />
      <TeamTable
        title="Store executives"
        people={data.filter((p) => p.role === "store")}
        onOpen={onOpen}
      />
      <p className="text-[13px] text-body">
        Leads updated counts saves in this app. Waiting covers all dates, and
        for stores it is the whole branch.
      </p>
    </>
  );
}

/** Without a person it shows the logged-in user's own work */
function Person({ id, days }: { id?: number; days: Period }) {
  const { data, error } = useQuery({
    queryKey: ["work", id ?? "me", days],
    queryFn: () => (id ? getPersonWork(id, days) : getMyWork(days)),
    placeholderData: keepPreviousData,
  });
  if (!data) return <Status error={error} />;
  return (
    <>
      {id && (
        <h2 className="text-xl font-semibold">
          {data.person.name}, {data.person.branch ?? "Chat support"}
        </h2>
      )}
      <PersonReport work={data} admin={Boolean(id)} />
    </>
  );
}

/** Agents and executives see their own work. The admin sees the team, and can open one person. */
export function WorkPage() {
  const [params, setParams] = useSearchParams();
  const { user } = useUser();
  const admin = user?.role === "admin";
  const days = PERIODS.find((p) => String(p) === params.get("days")) ?? 30;
  const person = admin ? Number(params.get("person")) || undefined : undefined;

  const go = (nextDays: Period, nextPerson?: number) =>
    setParams({
      days: String(nextDays),
      ...(nextPerson && { person: String(nextPerson) }),
    });

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="flex-[1_1_200px] text-2xl font-semibold">
          {admin ? "Team work" : "My work"}
        </h1>
        {person && (
          <button type="button" className="btn-light" onClick={() => go(days)}>
            Back to team
          </button>
        )}
        <PeriodPicker value={days} onPick={(next) => go(next, person)} />
      </header>
      {admin && !person ? (
        <Team days={days} onOpen={(id) => go(days, id)} />
      ) : (
        <Person key={person} id={person} days={days} />
      )}
    </>
  );
}
