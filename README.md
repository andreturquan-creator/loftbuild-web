# LoftBuild.os — Web Dashboard (Phase 7)

The B2B acquisition dashboard for loft-conversion contractors, built on **Next.js 15 (App Router)**,
**React 19**, **TypeScript**, **Tailwind CSS v4** and a hand-authored **Shadcn-compatible** component
kit. It talks to the `loft-acquisition-engine` modular monolith at `/api/v1`.

> **Scope of this phase:** authentication, shell, scored lead pipeline, outreach manager, ad
> performance hub, workspace settings and billing portal. The backend was not modified.

---

## 1. What is implemented

| Module | Route | Highlights |
| --- | --- | --- |
| Auth & API layer | `/login`, `/api/*` | OIDC authorization-code + PKCE, sealed httpOnly session, BFF proxy, silent refresh, RFC 9457 errors |
| Dashboard shell | `dashboard/layout.tsx` | Collapsible sidebar, brand lockup, tenant context menu, role-aware nav, live gateway status, user menu |
| Command center | `/dashboard` | Greeting + date, four live KPIs, speed-to-lead SLA distribution, first-touch queue with one-tap call/SMS, pipeline stage snapshot, ad budget sliders and a multi-channel activity timeline |
| Lead pipeline | `/dashboard/leads` | Kanban (by stage **or** warmth) + table view, filters, search, bulk follow-up, lead drawer with AI rubric, manual SMS/email/WhatsApp, 15 s live refresh, flame/sun/snowflake warmth badges |
| Outreach | `/dashboard/outreach` | Cadence cards, visual step editor, template studio with validated variables + safe Markdown preview, live multi-channel delivery timeline |
| Discovery | `/dashboard/discovery` | Facebook ad-account connection drawer, campaign sync, **live budget slider control room**, funnel/CPL/leads charts, campaign table |
| Workspace settings | `/dashboard/settings` | Organization rename (Zod + optimistic server refresh), verification re-check, tenant context, team/seats, full role matrix |
| Billing | `/dashboard/billing` | Plan tiers, entitlement state, Stripe Checkout for first subscription, invoice history, seat/role matrix |

Legacy paths (`/leads`, `/outreach`, `/discovery`, `/settings/billing`, `/settings`) permanently
redirect to their `/dashboard/*` equivalents, so old bookmarks keep working.

**Verified in this workspace:** `tsc --noEmit` clean, `next build` clean, and a headless-browser run
(0 console errors / 0 exceptions) covering sign-in, both lead views, the lead drawer, a real manual
send through the BFF, bulk dialog, template studio, cadence dialog, activity polling, connect sheet,
workspace settings, billing dialog, mobile layout and operator RBAC.

### Command center math

The landing route derives every number from the same gateway rows the detail screens use — there is
no second analytics service:

- **Hot leads** — active enquiries (`new`, `contact_attempted`, `qualified`) whose latest evaluation is `hot`.
- **Open pipeline** — stated budgets on those active enquiries. The trailing chip is stated budget on `converted` leads.
- **Median first reply** — median minutes between `capturedAt` and the first successful outbound message (`sent`, `delivered` or `replied`); queued and failed attempts do not count.
- **Cost per lead** — total campaign spend divided by attributed form leads, compared against a £500 target.
- **First-touch queue** — active `new` leads with no successful outbound message, ordered by warmth, then AI score, then time waited.
- **SLA distribution** — first replies bucketed at under 5 minutes, 5–30 minutes, 30 minutes–4 hours and over 4 hours.

`BudgetSlider` commits on pointer release (or Arrow/Home/End key release), shows inline
saving/live/error feedback, and rolls back to the last accepted budget when the gateway rejects the
write. The same component powers the command center and the discovery budget control room.

---

## 2. Quick start

```bash
cd apps/web
pnpm install
cp .env.example .env.local   # then set AUTH_SECRET

# Terminal 1 — either the real gateway...
#   cd ../../loft-acquisition-engine && pnpm dev
# ...or the bundled deterministic fixture:
pnpm dev:mock                # http://127.0.0.1:3100

# Terminal 2
pnpm dev                     # http://localhost:4000
```

Sign in with **Enter development workspace** when the gateway runs `AUTH_MODE=disabled`.

The mock fixture (`scripts/mock-gateway.mjs`) speaks the same JSON contract as the real modules and
seeds 16 leads, 14 evaluations, 4 campaigns, 5 templates, 2 cadences, 12+ messages, plans and
invoices. It is a development aid only; nothing in `src/` imports it.

```bash
API_BASE_URL=http://127.0.0.1:3100 pnpm dev
```

---

## 3. Architecture

```text
┌────────────────────────────── Browser ──────────────────────────────┐
│  Client Components (React 19)                                       │
│    React Query ──► /api/v1/*  (same origin, no token in JS)         │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ httpOnly lb_session cookie
┌───────────────────────────────▼─────────────────────────────────────┐
│  Next.js server                                                     │
│  middleware.ts ── verifies sealed session (Edge, HS256)             │
│  route handlers ── proxy: inject bearer, refresh once, forward      │
│  Server Components ── call the gateway directly with the token      │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Authorization: Bearer <OIDC JWT>
┌───────────────────────────────▼─────────────────────────────────────┐
│  loft-acquisition-engine  /api/v1                                   │
│  tenant · billing · discovery · ai-engine · outreach                │
└─────────────────────────────────────────────────────────────────────┘
```

### Server vs. client

- **Server Components** own the initial read for every page: session → tenant → module data, in
  parallel, through `getServerApi()`. Each read is wrapped in `attempt()` so a disabled module
  renders a `DataErrorState` with the problem code and request id instead of a 500.
- **Client Components** receive that snapshot as `initialData` and own everything interactive:
  filters, view preference, drawers, forms, optimistic mutations and polling.
- React Query defaults: 30 s stale time, one retry for 5xx only, no refetch on window focus.
  The activity feed polls every 5 s, the lead pipeline every 15 s (visible tab only), and gateway
  health every 30 s.

### Why a BFF proxy?

OIDC tokens stay in an httpOnly cookie and never reach browser JavaScript. The browser calls
`/api/v1/*`; the route handler attaches the bearer, retries once after a refresh, and writes the
rotated session back on the same response. This also removes CORS from the deployment surface.

`globalThis.fetch` is bound in the API client constructor. Browser `fetch` is a `Window` method and
throws `Illegal invocation` when invoked with the client as `this`; this was caught during the
browser verification pass.

### Authentication

Two modes, selected by `AUTH_MODE`:

- **`dev`** — `/api/auth/dev-login` mints a session whose principal matches the gateway's own
  `AUTH_MODE=disabled` identity (`00000000-0000-4000-8000-000000000000` / `…0001`, owner). Refused
  when `AUTH_MODE=oidc`.
- **`oidc`** — `/api/auth/login` performs discovery, generates an RFC 7636 PKCE pair and a `nonce`,
  stores `{state, verifier, next, nonce}` in a short-lived sealed cookie, and redirects to the IdP.
  `/api/auth/callback` verifies state, requires the ID token to echo the stored `nonce`, exchanges
  the code, reads claims and seals the session.

Session cookie: `lb_session`, HS256 JWT, `HttpOnly`, `SameSite=Lax`, `Secure` in production, 7 days.
The middleware verifies the signature on the Edge before any dashboard render. A stale token is
refreshed through `/api/auth/refresh` (RSC) or inline by the proxy (client).

### RBAC

The UI mirrors `shared/auth/principal.ts` exactly — it never grants access, it only avoids rendering
dead affordances. The gateway remains the authority.

| Capability | owner | admin | operator |
| --- | :---: | :---: | :---: |
| Pipeline / discovery read | ✓ | ✓ | ✓ |
| Connect ads, budgets, cadences, dispatch | ✓ | ✓ | ✓ |
| AI scoring read | ✓ | ✓ | ✓ |
| Billing read / manage | ✓ | ✓ | — |
| AI scoring configuration | ✓ | ✓ | — |
| Tenant create / close | ✓ | — | — |

Verified: an operator session sees no Billing nav item and receives the "Billing is restricted"
screen while the gateway would independently return 403.

---

## 4. Design system

Extracted from the brand mark: an electric-blue lowercase **b** merging into a circular bowl, on
deep obsidian. Dark-only by design — the dark palette is the source of truth, not an override.

| Token | Value | Usage |
| --- | --- | --- |
| `--color-primary` | `#4F75FF` | CTAs, active nav, qualified pipeline column |
| `--color-background` | `#090A0F` | App background |
| `--color-card` / `surface` | `#11141D` | Cards, popovers, sidebar |
| `--color-foreground` | `#FFFFFF` | Headings |
| `--color-muted-foreground` | `#94A3B8` | Body, metadata |
| `--color-hot` | `#10B981` | Hot warmth |
| `--color-warm` | `#F59E0B` | Warm warmth |
| `--color-cool` | `#64748B` | Cool warmth |
| `--color-cold` | `#475569` | Cold warmth (backend's fourth level) |

- `globals.css` defines every token with Tailwind v4 `@theme`, plus `--shadow-glow`, `--shadow-pop`
  and animation tokens.
- `.glass-panel`, `.glass-panel-strong`, `.border-glow`, `.grid-overlay`, `.kanban-column` and
  `.shimmer` provide the glassmorphism / hairline language.
- Ambient light comes from two fixed radial gradients (brand blue top-left, emerald bottom-right) so
  obsidian never reads as flat black.
- Typography: Inter-first system stack with tabular numerals for metrics and tight display tracking.
- Logo and favicon are inline SVG recreations (`components/brand/logo.tsx`, `public/brand/*`), so no
  network font/image request is needed.
- `components.json` is Shadcn-compatible; the primitives are hand-authored against Radix 1.x so the
  theme does not depend on the CLI's generated defaults.

---

## 5. API contract map

All paths are relative to `/api/v1`. Types in `src/lib/api/types.ts` mirror the **serializers**, not
the internal application views (e.g. outbound messages intentionally omit `campaignId`, which the
HTTP adapter does not serialize).

| Area | Endpoint |
| --- | --- |
| Tenant | `GET /tenants/:id`, `PATCH /tenants/:id` (rename), `GET /tenants/:id/verification` |
| Leads | `GET /discovery/tenants/:id/leads?limit` |
| Ad accounts | `GET/POST /discovery/tenants/:id/ad-accounts`, `DELETE …/:externalId` |
| Campaigns | `GET /discovery/tenants/:id/campaigns?limit`, `POST …/campaigns/sync`, `PATCH …/campaigns/:externalId/budget` |
| AI evaluations | `GET /ai-engine/tenants/:id/evaluations?limit` |
| Templates | `GET/POST /outreach/tenants/:id/templates`, `PUT/DELETE …/templates/:id` |
| Cadences | `GET/POST /outreach/tenants/:id/sequences`, `POST …/sequences/:id/status` |
| Follow-ups | `POST /outreach/tenants/:id/leads/:leadId/follow-ups` (with `Idempotency-Key`) |
| Messages | `GET /outreach/tenants/:id/messages?leadId&status&limit` |
| Billing | `GET /billing/plans`, `GET /billing/tenants/:id`, `…/invoices`, `POST …/checkout` |
| Health | `GET /health/live` (through `/api/status` for the shell indicator) |

Errors are RFC 9457 `application/problem+json`; `ApiError` exposes `status`, `code`, `requestId`,
`errors[]` and `fieldErrors()` for React Hook Form.

---

## 6. Forms and validation

Every mutation uses **React Hook Form + Zod**:

- Login is server-driven; no credential form.
- Manual outreach — `manualOutreachSchema` enforces channel/subject/body matrix and the gateway's
  "template **or** inline copy, never both" rule.
- Bulk outreach — one active template per channel; sequential send with progress and per-lead
  failure accounting.
- Template studio — code grammar, channel body ceilings (email 20k / SMS 1.6k / WhatsApp 1.024k),
  WhatsApp provider template, language code, and **placeholder grammar validation** against the
  backend's actual variable parser.
- Cadence editor — 1–10 steps, delay bounds (0–10,080 min), code grammar, sending window, daily
  limit, trigger.
- Facebook connect — `act_…` account id, numeric page id, absolute redirect URI.
- Budget dialog — pounds in the UI, cents on the wire, £1.00 minimum.
- Workspace rename — 1–160 characters, matching the tenant adapter's `RenameTenantBody`; the new
  name lands immediately through `router.refresh()` and the server-rendered shell.

Server field errors are mapped back onto the form with `setError`; 409 template-version conflicts
trigger a refetch and a warning toast.

---

## 7. Project structure

```text
apps/web/
├── components.json                 # Shadcn-compatible manifest
├── next.config.ts
├── package.json
├── pnpm-workspace.yaml             # flat linker for cloud-synced Windows
├── postcss.config.mjs
├── tsconfig.json
├── public/brand/
│   ├── icon.svg                    # favicon
│   └── loftbuild-mark.svg
├── scripts/
│   ├── mock-gateway.mjs            # deterministic /api/v1 fixture (dev only)
│   └── capture-screens.mjs         # optional headless visual QA
└── src/
    ├── middleware.ts               # Edge session gate + path header
    ├── app/
    │   ├── layout.tsx              # fonts, providers, toaster
    │   ├── globals.css             # the entire design system
    │   ├── page.tsx                # → /dashboard/leads
    │   ├── error.tsx / not-found.tsx
    │   ├── (auth)/login/           # split hero + SSO card
    │   ├── dashboard/
    │   │   ├── layout.tsx          # session + tenant + shell
    │   │   ├── page.tsx            # → /dashboard/leads
    │   │   ├── leads/              # RSC page + loading
    │   │   ├── outreach/
    │   │   ├── discovery/
    │   │   ├── settings/           # org, verification, team, role matrix
    │   │   └── billing/
    │   └── api/
    │       ├── auth/               # login, callback, dev-login, refresh, logout
    │       ├── status/             # gateway liveness
    │       └── v1/[...path]/       # authenticated BFF proxy
    ├── components/
    │   ├── brand/                  # logo, Facebook glyph
    │   ├── layout/                 # shell, sidebar, topbar, tenant, user, status
    │   ├── leads/                  # workspace, kanban, card, table, drawer, composer, bulk
    │   ├── outreach/               # workspace, cadences, templates, activity, preview
    │   ├── discovery/              # workspace, connect drawer, campaign table
    │   ├── settings/               # workspace profile, verification, team, role matrix
    │   ├── billing/                # workspace, plans, invoices, seats
    │   └── ui/                     # 21 primitives (button → tooltip) + charts/score
    ├── hooks/
    │   ├── queries.ts              # tenant-scoped query keys + typed hooks
    │   └── use-gateway-health.ts
    ├── lib/
    │   ├── api/
    │   │   ├── http.ts             # ApiClient, ApiError, refresh de-duplication
    │   │   ├── types.ts            # wire types
    │   │   ├── browser.ts          # same-origin client
    │   │   ├── server.ts           # RSC client + attempt()
    │   │   └── endpoints/          # tenant, discovery, ai-engine, outreach, billing
    │   ├── auth/
    │   │   ├── token.ts            # edge-safe seal/unseal + claim projection
    │   │   ├── session.ts          # cookies, requireSession, safe next
    │   │   ├── oidc.ts             # discovery, PKCE exchange, refresh
    │   │   ├── pkce.ts
    │   │   └── permissions.ts      # role → permission matrix
    │   ├── validation/schemas.ts   # every form + placeholder inspector
    │   ├── format.ts               # GBP, dates, relative time, durations
    │   ├── presentation.ts         # warmth/stage/channel/status vocabulary
    │   ├── navigation.ts           # role-aware nav + page metadata
    │   └── utils.ts
    ├── providers/                  # React Query, session context
    └── stores/workspace-store.tsx  # persisted UI state only
```

---

## 8. Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `API_BASE_URL` | yes | Gateway origin, e.g. `http://localhost:3000` |
| `API_PREFIX` | no | Defaults to `/api/v1` |
| `AUTH_MODE` | no | `dev` (default outside production) or `oidc` |
| `AUTH_SECRET` | yes in production | ≥32 chars, seals the session cookie |
| `OIDC_ISSUER` | oidc | Discovery issuer |
| `OIDC_CLIENT_ID` | oidc | Client id |
| `OIDC_CLIENT_SECRET` | confidential clients | Token exchange |
| `OIDC_REDIRECT_URI` | no | Defaults to `${NEXT_PUBLIC_APP_URL}/api/auth/callback` |
| `OIDC_SCOPE` | no | Defaults to `openid profile email` |
| `OIDC_AUTHORIZATION_ENDPOINT` / `OIDC_TOKEN_ENDPOINT` | no | Skip discovery |
| `NEXT_PUBLIC_APP_URL` | yes | Public origin for redirects |
| `NEXT_PUBLIC_FACEBOOK_REDIRECT_URI` | no | Default redirect URI shown in the connect drawer |

`pnpm-workspace.yaml` pins `nodeLinker: hoisted`. Isolated pnpm junctions break Node's resolution of
Next's own dependencies inside iCloud-synced Windows folders — the same workaround the backend
workspace already uses.

---

## 9. Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Next dev server on :4000 |
| `pnpm build` | Production build |
| `pnpm start` | Production server on :4000 |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm dev:mock` | Deterministic gateway fixture on :3100 |
| `node scripts/capture-screens.mjs` | Headless visual QA (requires Chrome; writes `shots/`) |

---

## 10. Contract notes and deliberate decisions

These are places where the brief and the shipped backend diverge. The UI follows the **backend** and
documents the gap rather than faking the missing capability.

1. **Plan names.** The brief says Base / Pro / Enterprise; billing actually exposes
   `starter`, `growth`, `scale` — **Starter, Growth, Scale**. The UI mirrors the real catalogue and
   never invents a plan code.
2. **Template variables.** The brief suggests `{{lead.first_name}}` and `{{tenant.company_name}}`.
   The gateway's parser accepts `^[a-z][a-zA-Z0-9_]{0,63}$` and its personalisation layer provides
   `firstName`, `fullName`, `postcode`, `propertyType`, `warmth`, `senderName` for manual sends;
   `score`, `qualification`, `timeline` and `budgetBand` are only populated by automated cadence
   sends. Dotted names would be rejected. The editor offers exactly the valid vocabulary and marks
   sequence-only variables amber.
3. **Lead stage is read-only.** Discovery exposes lead **reads** but no `PATCH .../leads/:id`. The
   Kanban is therefore a live pipeline view, not a drag-and-drop board — shipping drag without a
   persistence endpoint would either lie or silently lose moves. The drawer states this explicitly.
   To enable drag, the gateway needs `PATCH /discovery/tenants/:id/leads/:id/status` with the
   aggregate's transition rules.
4. **Tenant switching.** The OIDC token is scoped to one `tenant_id` and the gateway has no
   "list my memberships" endpoint. The workspace menu and `/dashboard/settings` present the active
   workspace, its status and copyable id; switching needs a new IdP session.
5. **Seats and team.** There is no member CRUD API. `/dashboard/settings` shows the signed-in
   principal, the plan's seat entitlement and the gateway-enforced role matrix; both settings and
   billing state that membership is provisioned by the IdP and re-checked on every request. No invite
   form is rendered because the tenant adapter exposes no endpoint it could call.
6. **Plan changes.** Billing exposes checkout for a **first** subscription only. Existing subscribers
   get a "Manage in portal" dialog explaining that the Stripe customer-portal endpoint is not part
   of this gateway build; no mutation is attempted.
7. **Facebook connect.** The backend requires an OAuth `code` plus the exact redirect URI; it does
   not initiate OAuth or host the callback. The drawer intentionally accepts a pasted code and
   documents the handshake. A production deployment should add `/integrations/facebook/callback`
   (state validation + code capture) and link to Facebook Login for Business.
8. **Ad metrics are aggregates.** Campaigns expose spend/impressions/clicks/leads per campaign, not
   a time series, so the charts are a funnel and ranked bar lists rather than a fake line chart.
9. **Cold warmth.** The backend has four warmth levels. Cold is rendered in the muted slate scale,
   not hidden.
10. **Bulk send is sequential.** Each lead gets its own `Idempotency-Key`; partial failures are
    reported per lead. It is not a transactional batch because the gateway has no batch endpoint.
11. **Table sorting/pagination are client-side** over the latest 100 leads returned by the gateway.
    Server-side pagination needs a cursor contract the API does not expose yet.
12. **No automated frontend tests yet.** The verification for this phase is typecheck, production
    build and the headless flows described above. The natural next step is Vitest + Testing Library
    for `inspectPlaceholders`, `ApiError.fieldErrors`, the RBAC matrix and the drawer send flow, plus
    Playwright for the end-to-end paths.
13. **Cookie size.** The sealed session stores the access token. Large IdP tokens (or many claims)
    could approach the 4 KB cookie ceiling; a server-side session store is the production hardening
    step.
14. **AI scoring configuration** is fully typed in the API layer but has no screen yet — the brief
    asked for scoring read surfaces, not rubric administration.

---

## 11. Security posture

- No OIDC token is ever exposed to browser JavaScript; the session cookie is `HttpOnly`.
- The Edge middleware performs a real signature verification, not a presence check.
- `safeNextPath` blocks protocol-relative and backslash redirects on login/callback/logout.
- The proxy encodes every path segment and refuses `..`/separator segments.
- Mutations are same-origin; `SameSite=Lax` prevents cross-site cookie attachment on POST.
- The gateway remains the authorization authority for every request; client RBAC only shapes the UI.
- Recommended deployment additions: a strict CSP at the edge, HSTS, and rate limiting at the ingress
  (the gateway already rate-limits `/api/v1`).
