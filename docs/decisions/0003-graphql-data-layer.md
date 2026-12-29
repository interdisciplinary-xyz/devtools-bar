# 0003: GraphQL as the data layer of the stack

Status: **accepted** (owner, 2026-12-29: GraphQL implementation started in all three apps, `feat/graphql-requests`)
Date: 2026-12-29

## Context

youdesc, respect.click and empatalk share one stack: Next.js (App Router), Payload CMS, Tailwind
CSS, and Claude Code with per-repo agents and skills. Their data access differs per app and per
page: Payload's Local API in server components, Payload REST from the browser, and the apps' own
route handlers. None of the three sends GraphQL from the browser today. Payload serves a GraphQL
API (`/api/graphql`) next to REST; empatalk already depends on `graphql`.

The devtools' API page gained a **Suggestions** tab (duplicates, N+1 series, waterfalls, heavy,
slow and failing requests). Several of its fixes are what a typed query layer gives by design:
ask for exactly the fields a page renders, fetch a list and its relations in one request, and name
every operation. The owner sees Next.js + Payload + GraphQL + Tailwind + Claude Code agents as
the stack for these applications.

## Decision

### D1. GraphQL is the stack's client-facing data layer

New browser-side data fetching in the three apps goes through Payload's GraphQL API, with named
operations and fragments colocated with the components that render them. Server components keep
the Local API, which is not HTTP and costs no round trip.

### D2. Adoption is per app and per page, not a migration sprint

Each app enables Payload GraphQL (`graphQL.disable: false`, schema output committed), picks one
page with a REST waterfall or N+1 that the Suggestions tab flags, and moves it. Each app does this in
its own `feat/*` branch and with its own ADR, following that repo's release flow.

### D3. The devtools learn GraphQL

Implemented in devtools-bar (`utils/graphql-operation`, `utils/request-suggestions`): browser
requests only; the request log never stores variables or full query text, only hashes and a
120-character excerpt.

Built alongside the apps' adoption: the request log captures the operation name and
query text for `…/graphql` requests only (dev only, like everything it records), and the Suggestions
tab gains GraphQL rules:
- the same operation repeated in one visit (merge it or share a fragment);
- an anonymous operation (name it);
- a selection or `depth` heavy for the response it returns;
- introspection outside development.


## Consequences

- One query language across the three apps gives shared agent skills for writing and reviewing
  queries, and a schema that agents can read.
- Payload's GraphQL needs its own access-control review per collection, and the complexity limits
  (`maxComplexity`) need setting. That review is part of each app's ADR.

## Open questions

- Client: plain `fetch` with typed documents (graphql-codegen) or a cache (urql, Apollo)?
- Does respect.click's public API stay REST for third parties?
