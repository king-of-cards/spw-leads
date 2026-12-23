# KOC Leads frontend

React, TypeScript, Vite, Bun, Tailwind CSS, TanStack Query.

## Run it

```
bun install
bun run dev
```

Open http://localhost:5173. It starts with sample data, so no backend is needed.

## Where things are

| Folder | What it holds |
|---|---|
| `src/pages` | One file per screen |
| `src/components/layout` | Side menu and page frame |
| `src/components/overview` | Cards, chart, India map, tables |
| `src/components/leads` | Sheet tabs, filters, table, update form |
| `src/components/leads/columns.ts` | Which columns show for each sheet |
| `src/api` | Calls to the backend, or sample data |
| `src/data` | Sample data and the India map shapes |
| `src/types` | Field names, the same as the MySQL columns |
| `src/index.css` | Colours and font |

## Connect the backend

1. Start FastAPI on port 8000.
2. Copy `.env.example` to `.env` and set `VITE_USE_MOCK=false`.
3. Restart `bun run dev`.

The backend needs these three APIs. The JSON must match the types in `src/types`.

- `GET /api/dashboard` returns `Dashboard`
- `GET /api/leads?sheet=&search=&owner=&remark=&from=&page=` returns `LeadPage`
- `PATCH /api/leads/{id}` takes `LeadUpdate` and returns `Lead`

Send times in UTC with a `Z` at the end, such as `2026-12-23T07:09:16Z`. The screens show them in Indian time.

India map: @svg-maps/india by Victor Cazanave, CC BY 4.0, simplified.
