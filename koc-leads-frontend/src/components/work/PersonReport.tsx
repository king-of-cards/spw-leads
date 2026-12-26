import { Link } from "react-router";
import { dateOnly, dateTime, rupees } from "../../lib/format";
import type { PersonWork, Work, WorkDay } from "../../types/work";
import { StatCard } from "../overview/StatCard";

const count = (value: number) => value.toLocaleString("en-IN");

/** Opens the Leads page with only this person's waiting leads */
function waitingLink(person: PersonWork, admin: boolean): string {
  const query = new URLSearchParams({
    sheet: person.role === "chat" ? "sheet1" : "sheet3",
    remark: "none",
  });
  const owner = person.role === "chat" ? person.name : person.branch;
  if (admin && owner) query.set("owner", owner);
  return `/leads?${query}`;
}

function DaysChart({ days }: { days: WorkDay[] }) {
  const top = Math.max(1, ...days.map((d) => d.updated));
  const total = days.reduce((sum, d) => sum + d.updated, 0);
  return (
    <section className="card">
      <h2 className="text-xl font-semibold">Leads updated each day</h2>
      <p className="mb-6 text-muted">Last 14 days</p>
      {total === 0 ? (
        <p className="py-10 text-center text-body">
          No updates in the last 14 days. A lead counts here when it is saved in
          this app.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <ol className="flex min-w-130 gap-1.5">
            {days.map((d) => (
              <li
                key={d.date}
                className="min-w-0 flex-1 text-center text-xs"
                title={`${dateOnly(d.date)}: ${d.updated}`}
              >
                <div className="flex h-56 flex-col justify-end border-b border-line">
                  <span className="pb-1 font-semibold">{d.updated || ""}</span>
                  <div
                    className="mx-auto w-[70%] max-w-10 rounded-t-md bg-brand"
                    style={{ height: `${(d.updated / top) * 85}%` }}
                  />
                </div>
                <span className="block pt-1.5 whitespace-nowrap text-body">
                  {dateOnly(d.date).replace(/ \d{4}$/, "")}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

/** The cards and the chart for one person. The agent and the admin see the same numbers. */
export function PersonReport({ work, admin }: { work: Work; admin: boolean }) {
  const { person, days } = work;
  const chat = person.role === "chat";
  const remarkShare = person.leads
    ? Math.round((person.with_remark / person.leads) * 100)
    : 0;
  return (
    <>
      <section className="card">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <StatCard
            tone="main"
            label="Leads updated"
            value={count(person.updated)}
            note={
              person.last_update
                ? `Last: ${dateTime(person.last_update)}`
                : "None saved in the app yet"
            }
          />
          <StatCard
            label={admin ? "Their leads" : "My leads"}
            value={count(person.leads)}
            note={`${remarkShare}% have a remark`}
          />
          <StatCard
            label="Order amount"
            value={rupees(person.amount)}
            note={`${count(person.orders)} orders`}
          />
          <StatCard
            tone="warn"
            label={chat ? "Waiting for a remark" : "Branch leads waiting"}
            value={count(person.waiting)}
            note="From all dates"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-160 text-[13px] text-body">
            {chat
              ? "Leads are Sheet 1 leads given to the agent, and Sheet 2 leads the agent updated first."
              : "Leads are Sheet 3 leads with this executive’s name on them."}{" "}
            Leads and orders are counted by the date the lead came in.
          </p>
          {person.waiting > 0 && (
            <Link
              to={waitingLink(person, admin)}
              className="btn-light grid place-items-center"
            >
              Open waiting leads
            </Link>
          )}
        </div>
      </section>
      <DaysChart days={days} />
    </>
  );
}
