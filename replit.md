# Serene Mind

## Overview

Serene Mind is a compassionate AI mental health support chatbot built with a full-stack pnpm monorepo. The app provides empathetic, non-judgmental conversations powered by Claude (Anthropic), featuring conversation history, SSE streaming responses, and a calming chat interface.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS (artifacts/serene-mind)
- **API framework**: Express 5 (artifacts/api-server)
- **AI**: Anthropic Claude claude-sonnet-4-6 via Replit AI Integrations
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Architecture

- `artifacts/serene-mind/` — React frontend, chat UI with SSE streaming
- `artifacts/api-server/src/routes/anthropic/` — Anthropic chat routes with Claude integration
- `lib/integrations-anthropic-ai/` — Anthropic SDK client and batch utilities
- `lib/db/src/schema/conversations.ts` — conversations table
- `lib/db/src/schema/messages.ts` — messages table with FK to conversations

## Important Notes

- `lib/api-zod/src/index.ts` only exports from `./generated/api` (not `./generated/types`) to avoid duplicate export conflicts
- SSE streaming endpoint: POST `/api/anthropic/conversations/:id/messages` — client must use raw fetch + ReadableStream
- System prompt embeds Serene Mind persona, crisis detection, and hotline references
- AI_INTEGRATIONS_ANTHROPIC_BASE_URL and AI_INTEGRATIONS_ANTHROPIC_API_KEY are auto-provisioned by Replit

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
