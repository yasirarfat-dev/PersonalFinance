# Financial rules

> Owns: the domain glossary, ledger invariants, money representation, rounding, currencies and exchange rates,
> what counts as spending or income, and the formulas for forecasts. **Every worked example here is also a golden test
> fixture** (`packages/testkit/golden/`, gate G-FIN-02). If code and this document disagree, the code is wrong
> until a decision in [decisions.md](decisions.md) changes this document first.
> Storage of these concepts is in [data-model.md](data-model.md).

## Glossary

| Term | Meaning |
|---|---|
| **Book** | An independent ledger with its own accounts, categories and **base currency** (e.g. "Personal", "Rahman Tailoring"). Kind: `personal` or `business`. |
| **Account** | Anything that holds a balance. Kinds: `asset`, `liability`, `income`, `expense`, `equity`, `trading`. Users see asset and liability accounts as "accounts" and income and expense accounts as "categories". |
| **Category** | An `income` or `expense` account. It may have a parent (subcategories). It is not tied to one currency. |
| **Entry** | One financial event, user-facing "transaction". It has a calendar date and ≥ 2 postings. |
| **Posting** | One line of an entry: an account, a signed amount in minor units, and a currency. |
| **Minor unit** | The smallest unit of a currency per ISO 4217 (BDT 2 decimals → poisha; JPY 0; KWD 3). |
| **Transfer** | An entry whose postings touch only asset, liability, book-link and trading accounts. It is never income or spending. |
| **Trading account** | A hidden system account, one per currency per book, that makes cross-currency entries balance per currency (D-007). |
| **Book link** | A pair of entries in two books joined by `link_group_id`, representing an owner moving money between books. |
| **Balance adjustment** | An entry that aligns a recorded balance with reality, posted to the *Unrecorded* category (subtype `adjustment`). |
| **Earmark** | A reservation of part of an account's balance for a goal or bill. It moves no money (no postings). |
| **Fact / estimate** | A fact is computed only from recorded entries and same-day rates. An estimate depends on schedules, averages or older rates and is always labelled. |

## Sign convention

Amounts are signed integers in minor units. **Positive = debit.**

| Account kind | Increase is | UI shows |
|---|---|---|
| asset (cash, bank, wallet, receivable, investment) | + | balance as is |
| expense (category) | + | spending as positive |
| liability (credit card, loan) | − | "You owe" as positive |
| income (category) | − | income as positive |
| equity (opening balances, owner contributions/draws) | − | not shown directly |
| trading | either | never shown; Explain says "currency exchange" |

The UI never shows debit or credit. Users see natural signs, plus words for screen readers.

## Ledger invariants

These are enforced in `packages/ledger` before every write, re-checked by the health check (F-PLAT-08), after
migrations, and in every restore drill (F-BAK-03). They are property-tested (G-FIN-01).

- **I1.** Every entry has **≥ 2 postings**, and every posting has a non-zero amount.
- **I2.** For every entry and **every currency** that appears in it, **Σ posting amounts = 0** exactly. No exceptions:
  cross-currency entries balance through trading accounts ([Example 5](#ex5)).
- **I3.** A posting to an asset, liability or trading account uses that account's currency. Category and equity postings may use any
  currency. Each book has a separate trading account for each currency it trades.
- **I4.** All postings of an entry belong to accounts of the entry's book. Cross-book effects are two entries
  sharing a `link_group_id` ([Example 4](#ex4)).
- **I5.** Every balance is derivable as Σ postings of non-deleted entries. Cached balances (data-model § caches) must equal the
  recomputed value (G-FIN-03).
- **I6.** `|amount| ≤ 9,007,199,254,740,991` minor units (JS `Number.MAX_SAFE_INTEGER`). Commodity precision is capped
  at 8 decimals, so a value like 1 ETH (18 decimals natively) is stored with 8 (A-10).
- **I7.** A refund links to its original entry, and its category postings use the original's categories with the opposite sign.
  A cumulative amount above the original in a category and currency requires confirmation. Recheck linked refunds when editing the original's postings.
- **I8.** Reconciled postings change only through an explicit confirmation, which writes a revision.

## Money representation and arithmetic

- Amounts are stored and processed as **integer minor units** (`INTEGER` in SQLite, `number` in TypeScript guarded
  by `Number.isSafeInteger`). **No floating-point arithmetic touches money**, which is enforced by lint (conventions.md).
- Exchange rates are **decimal strings** (e.g. `"119.5"`, `"0.00836"`), up to 12 significant digits. `1 BASE = rate QUOTE`.
- Conversion is exact rational arithmetic on `BigInt` (amount × rate mantissa × 10^(scale difference)), and **only the
  final result is rounded**.
- The currency registry is the bundled ISO 4217 list with a pinned version recorded in `packages/money`. Users may add custom
  commodities (gold grams, a cryptocurrency, fund units) with a precision of 0–8 decimals. ISO entries with a minor unit of
  `N.A.` remain in the registry without a usable precision. A separately coded commodity such as `XAU-g` can represent measured
  units with an explicit precision.

## Rounding

**Rule R1: banker's rounding (round half to even) to the target currency's minor unit, applied once per posting at
the moment of conversion.**

**Rule R2: totals are sums of already-rounded values.** A converted total is the sum of its converted parts, never a
re-conversion of an unconverted sum. This way every visible total equals the sum of its visible lines.

**Rule R3: user input is never rounded silently.** Typing more decimals than the currency allows is prevented at
the keypad. Imported values with excess precision are rejected per row with a message, never truncated.

Why half-even: it is unbiased over many conversions (half-up drifts upward over years of history) and matches IEEE 754 and
common banking practice.

**Display rounding** (e.g. "≈ ৳1,369/day") is presentation only. Explain always shows the exact stored value.

## Currencies and exchange rates

- Each **book has a base currency**. Each asset or liability **account has one currency** (I3).
- **Rate sources:** `manual` (user-entered), `implied` (derived from a cross-currency entry the user recorded; [Example 5](#ex5)),
  `imported` (from a CSV rate file), and `triangulated` (through the base currency when no direct pair exists).
  Online fetching is not available in release builds (D-002).
- **Rate lookup for date D, pair A→B:** same-date direct pair, then same-date inverse, then the most recent earlier
  rate (the result becomes an **estimate**, labelled "rate from ‹date›"), then triangulation, then **unconvertible**. An unconvertible
  amount is **excluded** from converted totals with a visible note ("1 item couldn't be converted — add a rate"). It never
  becomes 0 silently.
- **Two contexts, two rules:**
  - **Flows** (spending, income, cash flow over a period) convert **each posting at the rate on its entry date**.
  - **Stocks** (a balance or net worth on date V) convert **the balance at V's rate**.
  - The difference between the two is reported as **currency revaluation** in net-worth Explain ([Example 5](#ex5)). It is
    neither income nor spending.
- **R1 shows per-currency totals without conversion** (D-016). Converted reports arrive with F-FX-03 in M3.

## What counts as spending and income

| Event | Postings (simplified) | Spending | Income |
|---|---|---|---|
| Expense | expense +, asset/liability − | ✔ | |
| Income | asset +, income − | | ✔ |
| Transfer between own accounts (bank → wallet, cash-out) | asset +, asset − | ✘ | ✘ |
| **Credit-card purchase** | expense +, card − | ✔ (when purchased) | |
| **Credit-card repayment** | card +, bank − | **✘ never** | |
| Fee on a transfer | separate expense posting | ✔ fee only | |
| Refund (full/partial) | expense − (original category), asset + | reduces spending | ✘ not income |
| Loan received | bank +, loan − | | ✘ not income |
| Loan repayment | loan + (principal), expense:interest +, bank − | interest only | |
| Lending to someone | receivable +, cash − | ✘ | |
| Owner contribution to a business book | link pair ([Example 4](#ex4)) | ✘ either book | ✘ either book |
| Owner pay from a business book | link pair, personal side income | | ✔ personal only |
| Opening balance | asset +, equity:opening − | ✘ | ✘ |
| Balance adjustment | asset ±, expense/income:Unrecorded ∓ | separate line, outside budgets | separate line |
| Currency exchange | asset ±, trading ∓ per currency | ✘ | ✘ |

**Why transfers and card repayments must never count:** the money was spent once, when the purchase happened. Counting
the repayment as well would double the spending, make budgets wrong, and teach users to distrust the app. The rule is
structural: spending is **only** the sum of postings to expense accounts. Transfers have none, so no report option
can double-count them.

**Refund attribution:** by default a refund reduces spending **in the period it happens**, so closed months never change
retroactively and it matches the bank statement. The report option "Count refunds in the original month" moves it,
and the report header shows that the option is on.

## Periods and dates

- An entry has a **calendar date** (`YYYY-MM-DD`, the user's local date) and an optional local **time** (`HH:MM`) used
  only for ordering within the day. `created_at` (UTC instant plus offset minutes) records when it was typed. Never
  derive the calendar date from an instant: a 23:30 entry must not move to tomorrow after a timezone change.
- Month = Gregorian calendar month. Week start comes from the locale (CLDR) and can be overridden. Each book has a fiscal year start
  month (default January; business books suggest July in `bn-BD`; A-05).
- Edits keep revisions ([data-model.md](data-model.md#revisions-and-deletion)). Deletes are soft: undo is available, items stay in
  *Recently deleted* for 90 days, then are purged.

## Forecasts and estimates

All outputs below are **estimates**: labelled with ≈, every assumption listed in Explain, and every assumption editable.

**Spendable balance** = Σ balances (in book currency) of asset accounts flagged `spendable` (cash, bank and wallet by default;
savings, investments and receivables are not). Credit-card available credit is **not** spendable money.

**Safe to spend until next income** (F-FC-01):

```
horizon      = today … (next expected income date − 1 day)        (inclusive day count = days)
safe         = spendable
             − Σ unpaid scheduled outflows due within the horizon (bills, loan payments, planned transfers out)
             − Σ protected earmarks (goals/reserves marked "protect")
             − safety buffer (user setting, default 0)
per_day      = safe / days     (shown floored to the display unit; never negative per day → shows "0" + explanation)
```

Variable bills use the average of the last 3 occurrences (an estimate assumption). With no expected income the app shows
runway instead.

**Runway** (F-FC-02):

```
outflow_avg(n) = Σ spending over the last n days (excluding adjustments and entries flagged one-off) / n
runway_days    = spendable / outflow_avg(n)   for n = 30 and n = 90   → shown as a range (min..max)
```

Recurring bills are already part of the historical average, so they are **not** subtracted again (no double count). A window with
zero or negative net outflow has no finite runway estimate.

## Worked examples

All amounts are in the book's base currency unless shown. Postings are listed as *account: amount (currency)*.

<a id="ex1"></a>
### Example 1: mobile-wallet cash-out with a fee

bKash cash-out of ৳1,000.00 at an agent, fee ৳18.50.

| Posting | Amount |
|---|---|
| Asset: bKash | −1,018.50 BDT |
| Asset: Cash | +1,000.00 BDT |
| Expense: Fees | +18.50 BDT |

Effects: bKash −1,018.50, Cash +1,000.00. Spending +18.50 (Fees only). Net worth −18.50. I2 holds:
−1,018.50 + 1,000.00 + 18.50 = 0.

<a id="ex2"></a>
### Example 2: partial refund

On 5 March, shoes cost ৳1,200 from Bank. On 2 April, ৳300 is refunded.

| Entry | Posting | Amount |
|---|---|---|
| A (5 Mar) | Expense: Clothing | +1,200.00 |
| | Asset: Bank | −1,200.00 |
| B (2 Apr, `refund_of = A`) | Expense: Clothing | −300.00 |
| | Asset: Bank | +300.00 |

Reports (default): March Clothing 1,200; April Clothing −300 (shown as "refund −300", so April net spending in Clothing is lower).
With "Count refunds in the original month": March 900, April 0. Income is unaffected. Bank net −900.

<a id="ex3"></a>
### Example 3: credit-card purchase, then repayment

| Entry | Posting | Amount |
|---|---|---|
| 10 May: dinner on card | Expense: Eating out | +5,000.00 |
| | Liability: Credit card | −5,000.00 |
| 2 Jun: pay card from bank | Liability: Credit card | +5,000.00 |
| | Asset: Bank | −5,000.00 |

May spending 5,000. **June spending 0.** The card's "You owe" goes 5,000 → 0. The bank drops 5,000. Net worth falls 5,000
in May (the spending) and is **unchanged** by the June repayment. Card interest, if charged, is a separate entry: Expense: Interest +,
Card −.

<a id="ex4"></a>
### Example 4: owner moves money between personal and business books

**Contribution.** ৳50,000 moves from personal Savings into the "Rahman Tailoring" business book. The app writes two entries with the
same `link_group_id`.

| Book | Posting | Amount |
|---|---|---|
| Personal | Asset: Savings | −50,000.00 |
| Personal | Asset: Stake in Rahman Tailoring (book link) | +50,000.00 |
| Tailoring | Asset: Tailoring Bank | +50,000.00 |
| Tailoring | Equity: Owner contributions | −50,000.00 |

Neither book records spending or income. Personal net worth is unchanged (cash became a stake recorded at contributed
amount). The business has ৳50,000 more cash, balanced by owner equity.

**Owner pay.** ৳20,000 moves from "Rahman Courier" to the owner, who chooses **"This is my pay"** (the default) or "Return of my money".

| Book | Posting (my pay) | Amount |
|---|---|---|
| Courier | Equity: Owner draws | +20,000.00 |
| Courier | Asset: Courier Bank | −20,000.00 |
| Personal | Asset: Bank | +20,000.00 |
| Personal | Income: Owner pay — Rahman Courier (book link) | −20,000.00 |

Personal income +20,000. Courier records **no expense**: draws are not business costs, so business profit is not distorted.
With "Return of my money", the personal side credits *Stake in Rahman Courier* instead of income.

**Consolidated view** (F-BOOK-03) eliminates every posting to book-link and owner-equity accounts of linked pairs. The cash
movements remain and net to zero across books, so totals are never doubled.

<a id="ex5"></a>
### Example 5: cross-currency transfer with a fee (trading accounts)

The user moves USD 100.00 from a USD account to the BDT bank and receives ৳11,950.00. The USD side charges a USD 2.00 fee.
The book base is BDT.

| Posting | Amount |
|---|---|
| Asset: USD account | −102.00 USD |
| Expense: Fees | +2.00 USD |
| Trading: USD | +100.00 USD |
| Trading: BDT | −11,950.00 BDT |
| Asset: BDT Bank | +11,950.00 BDT |

I2: USD −102 + 2 + 100 = 0 ✔. BDT −11,950 + 11,950 = 0 ✔. The implied rate 1 USD = 119.5 BDT is stored with source `implied`.
Spending: Fees USD 2.00. A BDT-converted report shows it as ৳239.00 (2.00 × 119.5, same-day implied rate = fact).
The user sees one line: "USD 100 → ৳11,950 (rate 119.50) · fee $2".

**Revaluation.** Suppose USD 500 remains in the USD account and on 30 Nov the rate is 121.0. Net worth (stock) values it at ৳60,500.
If it was ৳59,750 at the earlier rate, Explain shows **"Currency revaluation +৳750"**, which is neither income nor spending.

<a id="ex6"></a>
### Example 6: split transaction

A supermarket receipt for ৳2,450 is paid in cash.

| Posting | Amount |
|---|---|
| Expense: Groceries | +1,800.00 |
| Expense: Household | +450.00 |
| Expense: Personal care | +200.00 |
| Asset: Cash | −2,450.00 |

The split total must equal the paid amount (I2). The UI shows "remaining to assign" until it reaches 0. A partial refund of a
split entry chooses which categories to reverse (I7).

<a id="ex7"></a>
### Example 7: currencies with 0 and 3 decimals, and half-even ties

| Input | Stored (minor units) | Converted | Exact | Stored after R1 |
|---|---|---|---|---|
| ¥1,280 (JPY, 0 dp) | 1280 | — | — | — |
| KWD 12.345 (3 dp) | 12345 | → BDT at 389.2715 | 4,805.5566675 | 480556 (৳4,805.56) |
| USD 2.50 | 250 | → JPY at 151 | 377.5 (tie) | 378 (round to even) |
| USD 3.50 | 350 | → JPY at 151 | 528.5 (tie) | 528 (round to even) |

<a id="ex8"></a>
### Example 8: why totals are sums of rounded parts (R2)

Three BDT 100.00 expenses are converted to USD at 0.00836: each is 0.836 → **0.84**. The converted report total is
**0.84 × 3 = 2.52**, not 300 × 0.00836 = 2.508 → 2.51. The report shows 2.52, so the lines add up to it. Explain notes that "converted
totals are the sum of individually converted lines".

<a id="ex9"></a>
### Example 9: balance adjustment after a gap

The app shows Cash ৳4,000. The user counts ৳2,650.

| Posting | Amount |
|---|---|
| Expense: Unrecorded (adjustment) | +1,350.00 |
| Asset: Cash | −1,350.00 |

It is dated today and labelled "Catch-up adjustment". Reports show an *Unrecorded* line. Budgets and runway averages exclude it by default. If the
actual amount is **higher**, the adjustment posts to Income: Unrecorded instead.

<a id="ex10"></a>
### Example 10: safe to spend before payday

Today is 18 Nov. The next salary is 1 Dec, so the horizon is 18–30 Nov (13 days). Spendable: Cash 3,200 + Bank 41,500 + bKash 2,300 = 47,000.
Unpaid bills in the horizon: Rent 18,000 (25 Nov), Internet 1,200 (28 Nov), DPS savings transfer 5,000 (30 Nov) = 24,200.
The protected earmark "Eid shopping" is 5,000. The buffer is 0.

safe = 47,000 − 24,200 − 5,000 = **17,800**. Per day = 17,800 / 13 = 1,369.23…, shown as **"≈ ৳1,369 a day"**.
Explain lists the balances (facts), the bills (scheduled; Electricity would be marked "≈ average of last 3"), the earmark and the horizon.

<a id="ex11"></a>
### Example 11: runway with no income

Spendable ৳85,000. Spending averages (excluding adjustments and one-offs): 30-day ৳1,400/day, 90-day ৳1,150/day.
runway = 85,000/1,400 = 60.7 days, and 85,000/1,150 = 73.9 days. Both are floored to whole weeks (8.67 → 8, 10.56 → 10) and shown as
**"≈ 8 to 10 weeks (until about 17–30 January)"**: 18 Nov + 60 days and + 73 days, using whole days. Explain lists both averages and the excluded items.
