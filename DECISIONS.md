# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.

## Money type

Chosen: amount and balance are DECIMAL(12, 2) in the database,
Prisma.Decimal in code and a Money string scalar ("10.50") in GraphQL

Amounts are stored as DECIMAL because float loses precision in arithmetic (for example, 5723.68 could become 5723.67999...). They are returned as strings because most clients, JavaScript included, parse JSON numbers as floats, which would cause the same problem (5723.67999... instead of 5723.68). With the other option, the stored values would be inexact, which would lead to errors in calculations.


## Primary keys and seed data

Chosen: SERIAL ids; the migration moves each sequence past the seeded ids
with setval

The first insert after the seed fails with a duplicate id error, because the
seeds insert ids explicitly and the sequence stays at 1. I fixed it with
setval: the migration sets each table's sequence to that table's MAX(id).


## Balance and available

Chosen: computed from the append-only journal plus balance snapshots;
balance = completed in − completed out; available = balance − outgoing
HELD rows that have no child

Balance counts only COMPLETED transactions. Available is balance minus
active HELD transactions; a hold is active while it has no child transaction
(no row points to it through parent_id). For example, account 101 has a
balance of 5723.68 and an available amount of 5423.68, and the 300.00
difference is its active holds.


## Monthly stats

Chosen: one row per month (UTC, by created_at) and currency; COMPLETED
only; transfers between the user's own accounts are left out; refunds count
as income

Months are cut by UTC, because users have no stored time zone and the result must not depend on the server's settings. Transfers between the user's own accounts are not counted: they do not make the user richer or poorer, and otherwise one transfer would show up as both income and expense. Refunds and chargebacks count as income in the month the money comes in, so past months do not change afterwards. Each currency is counted separately, because there are no exchange rates and adding dollars to euros makes no sense


## Mutations and concurrency

Chosen: one DB transaction per operation; SELECT … FOR UPDATE on the
accounts in ascending id order; available recomputed after the lock; an
idempotency key with a unique index

I lock the account rows in the database with SELECT … FOR UPDATE inside one DB transaction, and recompute available after the lock is taken, because a value read before the lock may already be stale. The lock lives in Postgres because each replica has its own memory, so an in-process lock would not protect one replica from the other. Accounts are locked in ascending id order, so two opposite transfers cannot deadlock. An idempotency key with a unique index stops a retried request from charging twice


## Nested data in GraphQL

Chosen: an @ResolveField for each nested field; DataLoader for
Account.transactions; one SQL query each for accounts and for monthly stats

Each nested field has its own ResolveField, so it is loaded only when the client asks for it. Transactions go through a DataLoader, which collects the ids of all accounts in the request and loads their transactions in one query instead of one query per account (the n+1 problem). Without transactions, the README query makes 3 database queries: the user by name, the accounts with their balances, and the monthly stats. With transactions it makes 4, whatever the number of accounts

## Database initialization

Chosen: a separate one-shot migrate service runs prisma migrate deploy;
the app replicas start only after it exits with 0
(service_completed_successfully)

Migrations run in a separate migrate service; the apps start only after it exits with code 0 (service_completed_successfully). If each replica migrated on startup, two replicas would run migrations at the same time. The migrate service runs once, and prisma migrate deploy also takes a Postgres advisory lock, so a migration is never applied twice

## Dockerfile

Chosen: a multi-stage build on node:24-alpine (build, migrate,
prod-deps, runtime); the final image holds production dependencies and
dist only, runs as node and has a healthcheck

A multi-stage build on node:24-alpine: TS is compiled in a build stage, and the final image gets only dist and the production dependencies. Sources, TS and dev dependencies are not needed at runtime, so leaving them out keeps the image smaller. The app runs as the node user and has a healthcheck. The image is 511 MB, most of it node_modules (406 MB), and Nest starts in under a second


## Template conventions

Chosen: didn't use skills

## What I delegated

Chosen: no delegate, all features are mine
