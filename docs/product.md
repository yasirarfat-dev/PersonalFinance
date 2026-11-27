# Product

> Owns: personas and journeys, screen structure and navigation, progressive disclosure, the Explain pattern,
> copy tone, accessibility commitments and scope boundaries. The *why* is in [vision.md](vision.md), the
> *what exactly* is in [features.md](features.md) (feature IDs), and the money rules are in [financial-rules.md](financial-rules.md).
> Visual rules are in [design-system.md](design-system.md).

## Vocabulary shown to users

| User sees | Internally ([glossary](financial-rules.md#glossary)) | Notes |
|---|---|---|
| Account | asset or liability account | Cash, Bank, Mobile wallet, Credit card, Loan, Savings, Investment, Property, Owed to me |
| Category | income or expense account | "Food", "Salary"; it can have subcategories |
| Transaction | entry | One thing that happened, with one or more lines |
| Transfer | entry with no category lines | Moving your own money; it is never spending |
| Book | book | "Personal", "Rahman Tailoring"; each book has its own accounts and categories |
| Backup | backup file | An encrypted file in a folder the user chose |
| Recovery Key | recovery key | The 32-character key printed in the Recovery Kit |

Users never see "posting", "debit", "credit", "equity" or "trading account". Expert detail is available inside
**Explain** without that jargon.

## Navigation and screen structure

```
┌──────────────────────────────────────────────────────────────┐
│ [Book switcher — only when ≥2 books]          [Backup dot]   │
│                                                              │
│  Home │ Activity │  ( + )  │ Plan           │ More           │
└──────────────────────────────────────────────────────────────┘
```

| Tab | Purpose | Main screens |
|---|---|---|
| **Home** | Answers the five questions at a glance | Answer cards: *What I have* (spendable now, per currency) → Accounts list; *Where it went* (this month, top categories) → Report; *What I owe* (cards, loans) → Debts; *Safe to spend* (M2); *Backup status* (only when not green, or as a small dot) |
| **Activity** | All transactions | Day-grouped list, search, filters (account, category, type, amount, date, tag, payee), calendar view (M2), transaction detail (lines, history, Explain, refund, duplicate, delete) |
| **+ (Add)** | Capture in seconds | Amount keypad → type (Expense / Income / Transfer) → category → account → date → note → Save. Split, attach, tag and repeat are under "More options". Long-press **+** opens templates |
| **Plan** (content from M2) | The future | Bills & income schedule, budgets, savings goals, debts & IOUs, safe-to-spend, runway, cash-flow forecast |
| **More** | Everything else | Accounts & categories, Reports, Books (M4), Import / Export, Backup & recovery, Security (app lock), Language & region, Appearance, Rules & templates, Diagnostics, About (licences, privacy statement, source code link) |

Rules:
- **Every number is tappable** and opens **Explain** (below).
- The **book switcher** is hidden until a second book exists. "All books (consolidated)" is a view, never a place to enter data.
- The tab bar always has **five slots** with the raised **+** in the centre (D-031). Until M2 ships, Plan explains what it will answer
  (bills and income, budgets, goals, safe to spend) instead of showing empty numbers.
- One-handed reach: primary actions sit in the bottom third, and Save is bottom-trailing (it mirrors in RTL).
- Back always preserves unsaved input as a draft. An unsaved transaction is never lost to a lock, a call or a crash ([F-CAP-12](features.md#f-cap-12)).

## The Explain pattern (facts vs estimates)

Every computed number has an Explain sheet answering: *what is this, how was it computed, and from what?*

- **Facts** (recorded balances, totals of entered transactions): shown normally. Explain lists the
  contributing transactions, which can be filtered and opened.
- **Estimates** (safe-to-spend, runway, forecast, converted totals using a non-same-day rate, variable bills):
  marked with an "≈" prefix and the word "estimate" for screen readers. Explain lists every
  **assumption** (for example "Rent ৳18,000 due 25 Nov — from schedule", "Electricity ≈ ৳1,450 — average of last 3 bills",
  "USD→BDT 119.50 — implied by your transfer on 14 Nov") and lets the user correct any of them in place.
- Converted amounts always show which rate was used and its date.

## Progressive disclosure

| Capability | Hidden until | Trigger |
|---|---|---|
| Multiple accounts | First launch has one *Cash* account | User adds an account, or picks "Bank/Wallet/Card" in the account chip |
| Currencies | One home currency, from device region and confirmable on first save | User adds an account in another currency |
| Splits, attachments, tags, payees | Behind "More options" in Add | Used once → becomes a remembered shortcut |
| Plan tab content | Empty states with one clear action | Adding the first bill, budget or goal |
| Books | Single "Personal" book | More → Books → Add business book |
| Reconciliation | Not shown | Account → "Match with statement" |
| Investments, assets | Not shown | Adding an account of type Investment or Property |
| Exchange-rate table | Not shown | Second currency exists |

Settings never change ledger meaning silently. Any option that changes how reports count (for example the refund
attribution option) is shown in the report header.

## Journeys

Each journey lists its features. Gates in [verification.md](verification.md) test the R1 journeys end to end
(J1, J2, J3, J8, J10), including with TalkBack.

### J1. The first five minutes (R1)

| Time | What happens | Features |
|---|---|---|
| 0 s | App opens (no splash wait beyond cold start) straight to: *"What did you spend?"* with the amount keypad. The currency comes from the device region and is shown as a tappable chip. A small link reads "Restoring from another phone?" | F-CAP-01, F-L10N-02 |
| ~4 s | Types `120`. The category grid shows 8 localized common categories. Tap **Food** | F-CAT-01 |
| ~6 s | Account is *Cash* and date is *Today*, both as chips. Tap **Save**. Confirmation: "Saved. Your records stay on this phone." with **Undo** | F-CAP-01, F-CAP-06 |
| ~1 min | Adds two more. Home now answers *What I have* (Cash −৳370 → "Set your cash balance?" prompt, never an error) and *Where it went* | F-ACC-02, F-RPT-03 |
| After the 3rd entry or the next day | A calm card: "Protect your records: choose where backups go." The flow is to choose a folder (Drive, phone or SD), save the Recovery Kit, re-type two groups of the key, run the first backup and check it. The card can be dismissed for 3 days and is never blocking | F-BAK-01, F-SEC-05, F-BAK-03 |
| Optional | "Lock the app with your fingerprint or screen lock?" | F-SEC-01 |

Negative cash is allowed and explained ("You may have started with cash you haven't recorded"). It is never blocked.

### J2. A normal week (R1)

- **Mon.** Pays a shop ৳640 by bKash: Add → 640 → Groceries → account chip *bKash* (remembered as the last used for Groceries) → Save.
- **Tue.** Cash-out ৳1,000 from bKash with an ৳18.50 fee. Add → Transfer → from bKash to Cash → amount 1,000 → "Add fee" 18.50 → Save. Home shows the spending as ৳18.50 in *Fees* only ([Example 1](financial-rules.md#ex1)).
- **Wed.** Credit-card dinner ৳2,300 (it counts as spending today). **Fri.** Pays the card bill from the bank (it doesn't count as spending again; [Example 3](financial-rules.md#ex3)).
- **Sat.** A shop refunds ৳300 of a ৳1,200 purchase. Opens the original → **Refund** → 300 ([Example 2](financial-rules.md#ex2)).
- **Nightly.** Automatic backup. The dot stays green. If the folder becomes unreachable, Home shows an amber card with one action.

### J3. Return after three months away (R1 for balances; M2 adds recurring catch-up)

1. Home: "Welcome back. Your last entry was on 14 August." No guilt language.
2. **Catch up** (F-REC-03; the R1 subset is F-ACC-02):
   - *Optional:* add any big items you remember (date picker defaults to the gap period).
   - *Update balances:* each account shows "Recorded ৳4,000 → Actual? ____". Each difference becomes one
     **balance adjustment** dated today in the *Unrecorded* category. It is visible in reports as its own line,
     excluded from budgets by default, and never hidden inside another category ([Example 9](financial-rules.md#ex9)).
   - *(M2)* Recurring items that came due in the gap: list with **Confirm all / review / skip**.
3. If backups stopped during the gap, the backup card explains why (for example "Backup folder not found") and offers to choose it again.

### J4. Salaried household planning the month (M2)

Salary is set as recurring income on the 1st. Rent, utilities, school fees and DPS savings are bills. On payday, Plan shows
*Reserved for bills ৳24,200 · Safe to spend until next salary ≈ ৳17,800 (≈ ৳1,369/day)* ([Example 10](financial-rules.md#ex10)).
Budgets per category show remaining amounts with calm wording ("৳500 over in Eating out this month").

### J5. No current income: how long will my money last? (M2)

The user marks "No regular income right now" in Plan. Plan shows **runway** "≈ 8 to 10 weeks (until mid-January to
early February)" from 30- and 90-day spending averages ([Example 11](financial-rules.md#ex11)). It also offers a breakdown of essential
vs flexible spending (category flag) and "what if I cut Eating out by half". There is no alarmist colour.

### J6. Freelancer owed money in another currency (M3)

Records "Owed to me: Client A, USD 800, due 30 Nov" (receivable account). When paid into a USD account, the
receivable closes. Moving USD 100 to the BDT bank records both amounts, and the rate is implied ([Example 5](financial-rules.md#ex5)).
Reports in BDT show converted totals with rate sources, and net worth shows currency revaluation separately.

### J7. Owner of several businesses (M4)

The owner creates books "Rahman Tailoring" and "Rahman Courier" (business type, own fiscal year July–June). Moving
৳50,000 from personal savings into Tailoring records a linked pair, and neither book counts it as spending or income
([Example 4](financial-rules.md#ex4)). Monthly owner pay from Courier is recorded as personal income. The consolidated view
removes the internal moves so totals are not doubled.

### J8. Lost phone: recovering on a replacement (R1)

1. Install the app on the new phone. On the first screen, tap "Restoring from another phone?"
2. Pick the backup folder (for example Google Drive → *PersonalFinance Backups*). The app lists backups by date, newest first, and shows which have been checked.
3. Enter the Recovery Key from the Recovery Kit (spaces, case and missing hyphens are tolerated).
4. The app decrypts into a staging area and shows a comparison: "Backup from 17 Nov 23:10 · 4,812 transactions · 1 Jan 2021 – 17 Nov 2026 · Cash ৳2,650 …"
5. **Restore**. The app records *Last fresh-device restore: today* and asks to choose the backup folder for this phone.
Failure branches are in [security-and-recovery.md § Failure walkthroughs](security-and-recovery.md#failure-walkthroughs).

### J9. Reconcile with a bank statement (M2)

Account → **Match with statement** → enter the statement date and closing balance → tick the transactions that appear
→ the difference is shown live. When it reaches 0, **Finish** locks those lines. Editing a locked line later asks for confirmation and
records the change in history ([F-ACC-03](features.md#f-acc-03)).

### J10. Paying a credit-card bill (R1)

The card account shows "You owe ৳7,300". **Pay card** pre-fills a transfer from the default bank for the full amount. Saving
reduces the debt and the bank balance, and spending is unchanged ([Example 3](financial-rules.md#ex3)).

## Copy and tone

- **Calm and factual.** "You've spent ৳500 more than planned on Eating out" rather than "Over budget!"
- **No judgement about debt, unemployment or missed entries.** "Welcome back", never "You haven't logged in 90 days".
- **Plain words.** "Money in / money out", "You owe", "Owed to you".
- **Every error has one next action.** "Couldn't reach your backup folder. [Choose folder]"
- **Never alarm with colour alone.** Red is reserved for destructive actions and failed safety states (red backup),
  never for ordinary spending.
- **Estimates say so**: "≈" plus the word "estimate" for screen readers.
- Strings are written for translation: full sentences with placeholders, no concatenation ([conventions.md § i18n](conventions.md#i18n)).

## Accessibility commitments

These are tested by G-A11Y in [verification.md](verification.md).

- Every R1 journey can be completed with **TalkBack** and **Switch Access**, with a logical focus order and named controls.
- Text scales to **200%** (Android nonlinear scaling) without clipping amounts. Layouts reflow instead of truncating.
- Minimum **48×48 dp** touch targets. Contrast is at least **4.5:1** for text and **3:1** for meaningful non-text, in light and dark themes.
- Positive and negative amounts use a sign **and** words for screen readers ("minus 1,250 taka"), never colour alone.
- **Reduced motion** is respected. No information is conveyed only through animation or haptics.
- The amount keypad is fully accessible (each key labelled, the running value announced).
- Works in **RTL** layouts (mirroring verified with a pseudo-locale), ready for Arabic and Urdu.
- Runs on low-end devices: the performance budgets in [verification.md § G-PERF](verification.md#g-perf).

## Scope boundaries

**Personal finance ends where accrual accounting begins.** A business book tracks the owner's view on a cash basis: money in,
money out, owed to and by, and owner contributions and draws. When someone needs invoices with tax, payroll, inventory valuation, accruals,
VAT/GST returns or audited statements, they need accounting software. We export clean data (CSV/JSON) for their
accountant.

| In scope (somewhere on the roadmap) | Deliberately out of scope |
|---|---|
| Cash, bank, mobile-wallet, card, loan, savings, investment and property accounts | Bank or wallet login, screen scraping, open-banking sync (it needs a backend and credentials) |
| Paste or share SMS **text** to pre-fill (user action) | Reading SMS automatically (`READ_SMS` is restricted by Play policy and is a privacy risk) |
| Separate books for personal use and several businesses; consolidated view | Invoicing, payroll, inventory, VAT/GST filing, accrual or audited accounting |
| Budgets, goals, debts, forecasts as **estimates with assumptions** | Financial, tax or investment advice; credit scoring; lending |
| Manual and implied exchange rates; importing rate files | Fetching rates online in the release build (D-002), until an opt-in network ADR |
| Encrypted backups to a user-chosen folder (incl. Google Drive via the system picker) | App-operated cloud, accounts, multi-device live sync (backlog research only: F-SYNC-01) |
| Shared expenses and IOUs with people (recorded by you) | Social features, sending money, payment initiation |
| Android phones and tablets | iOS, web and desktop in v1 (the architecture keeps them possible: [architecture.md](architecture.md)) |
