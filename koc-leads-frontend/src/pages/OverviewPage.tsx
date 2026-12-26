import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { getDashboard } from "../api/dashboard";
import { Icon } from "../components/Icon";
import { IndiaMap } from "../components/overview/IndiaMap";
import { LeadsChart } from "../components/overview/LeadsChart";
import { StatCard } from "../components/overview/StatCard";
import { SummaryTable } from "../components/overview/SummaryTable";
import { Status } from "../components/Status";
import { dateOnly, rupees } from "../lib/format";
import { useUser } from "../lib/useUser";

function Header() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { user } = useUser();
  const name = user?.full_name ?? "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/leads?search=${encodeURIComponent(search.trim())}`);
  };
  return (
    <header className="flex flex-wrap items-center gap-3.5">
      <h1 className="flex-[1_1_160px] text-2xl font-semibold">Overview</h1>
      <form
        onSubmit={submit}
        className="flex min-h-11 min-w-0 flex-[0_1_320px] items-center gap-2.5 rounded-full border border-line bg-white px-4 text-muted focus-within:border-brand"
      >
        <Icon name="search" size={18} />
        <input
          type="search"
          aria-label="Search leads"
          placeholder="Search name, phone or order ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full min-w-0 text-ink outline-none"
        />
      </form>
      <div className="flex items-center gap-2.5 font-semibold">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-full bg-brand text-white"
        >
          {name.charAt(0)}
        </span>
        {name}
      </div>
    </header>
  );
}

const ABOUT = {
  admin: "All three sheets together",
  chat: "Your Sheet 1 leads and all chat support leads",
  store: "The leads of your branch",
};

export function OverviewPage() {
  const role = useUser().user?.role ?? "chat";
  const { data, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
  });
  if (!data)
    return (
      <>
        <Header />
        <Status error={error} />
      </>
    );

  const convertedShare = data.total
    ? ((data.converted / data.total) * 100).toFixed(1)
    : "0";
  return (
    <>
      <Header />
      <section className="card">
        <div className="mb-4.5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Lead performance</h2>
            <p className="text-muted">{ABOUT[role]}</p>
          </div>
          <p className="rounded-xl border border-line bg-[#faf8fe] px-4 py-2.5 font-medium">
            {dateOnly(data.from)} to {dateOnly(data.to)}
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <StatCard
            tone="main"
            label="Total leads"
            value={data.total.toLocaleString("en-IN")}
            note={`${data.today} today`}
          />
          <StatCard
            tone="warn"
            label="No remark yet"
            value={data.no_remark.toLocaleString("en-IN")}
            note={
              role === "store"
                ? "In your branch"
                : `${data.no_remark_chat} are chat leads`
            }
          />
          <StatCard
            label="Converted"
            value={data.converted.toLocaleString("en-IN")}
            note={`${convertedShare}% of leads`}
          />
          <StatCard
            label="Order amount"
            value={rupees(data.order_amount)}
            note={`From ${data.order_leads} leads`}
          />
        </div>
      </section>
      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <LeadsChart received={data.received} />
        <IndiaMap states={data.states} stores={data.stores} />
        <SummaryTable
          title="Top 5 campaigns"
          columns={["Campaign", "Leads", "40% off", "10% off", "With remark"]}
          rows={data.campaigns.map((c) => [
            c.name,
            c.leads,
            c.forty,
            c.ten,
            c.with_remark,
          ])}
          action={
            <Link
              to="/leads"
              className="py-2.5 font-semibold text-brand hover:text-brand-dark"
            >
              View leads
            </Link>
          }
        />
        {role === "admin" && (
          <SummaryTable
            title="Most leads waiting, by agent"
            columns={["Agent", "Assigned", "No remark"]}
            rows={data.agents.map((a) => [a.name, a.assigned, a.no_remark])}
          />
        )}
      </div>
    </>
  );
}
