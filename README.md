# EasyTypingJobs

A typing-task and reward platform concept being built in the existing `typedesk` repository.

## Current status
The first commit on `feature/easytypingjobs-foundation` adds a responsive frontend prototype. It uses sample tasks, balances, users and simulated withdrawal statuses only. It does not create accounts, accept real task submissions, store payment details, or transfer money.

## Design palette
- `#051F20` Deep Obsidian
- `#0B2B26` Dark Forest Green
- `#163832` Hunter Green
- `#235347` Deep Spruce
- `#8EB69B` Soft Sage
- `#DAF1DE` Light Mint

## Run
Open `index.html` in a browser, or deploy the repository as a static site on Vercel.

## Before a real launch
Implement server-side authentication and admin role checks, database-backed tasks and submissions, objective review rules, an auditable reward/withdrawal ledger, secure handling of payment details, rate limits, and payment reconciliation. Never request UPI PINs, OTPs, ATM PINs, or card PINs. Clearly disclose eligibility, task conditions, payout timelines, disputes, and applicable legal/tax requirements. Sample rewards must never be represented as guaranteed income.
