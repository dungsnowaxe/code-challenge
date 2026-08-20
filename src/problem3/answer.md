# Problem 3: issues in `WalletPage`

The snippet is React with TypeScript, a functional component, and hooks. Most of the score is for naming the problems and saying how to fix them. The rewrite lives in [`WalletPage.tsx`](./WalletPage.tsx).

Bugs come first. Several of the "performance" notes are really wrong output, and the rewrite only makes sense if you know what the original was trying to do.

## Bugs

### A1. `lhsPriority` is not defined

The filter computes `balancePriority`, then reads a different name:

```ts
const balancePriority = getPriority(balance.blockchain);
if (lhsPriority > -99) {
```

`lhsPriority` belongs to the sort comparator a few lines down. First render throws `ReferenceError`. Use `balancePriority`.

### A2. `WalletBalance` has no `blockchain` field

`getPriority(balance.blockchain)` reads a field the interface never declared. TypeScript rejects that. Add `blockchain` to the type. A union of the chains the switch already names is better than a plain `string`.

### A3. `formattedBalances` is built, then ignored

`rows` maps `sortedBalances`, not `formattedBalances`. The formatted array is allocated for nothing. `balance.formatted` is `undefined` on every row, so `formattedAmount` never shows a real string.

The callback is typed as `FormattedWalletBalance` while the array holds `WalletBalance`. That lie is how this should have failed the type check. Map the formatted list, or format in the same pass that builds rows, and delete the unused array.

### A4. The filter keeps empty wallets and drops funded ones

After A1 is fixed, the predicate is `priority > -99 && amount <= 0`. Positive balances disappear. A wallet page that only shows zeros is not the intent. Hide unknown chains and empty wallets:

```ts
return balancePriority > -99 && balance.amount > 0;
```

One boolean. Nested `if` plus `return true` / `return false` is how the inversion survived.

### A5. The sort comparator returns `undefined` on a tie

It handles `left > right` and `right > left`, then falls off the end. JavaScript treats that as `0`, so the list happens to sort. TypeScript types the function as `number | undefined`. `return rightPriority - leftPriority` covers all three cases.

### A6. `classes`, `BoxProps`, `WalletRow`, and the hooks are never imported

As given, the file does not compile. Fine if the prompt trimmed them. The rewrite imports `WalletRow` and the two hooks, leaves styling to the project, and replaces `BoxProps` with a local prop type (see C2).

### A7. `children` is pulled out of props and never rendered

```ts
const { children, ...rest } = props;
```

Then `<div {...rest}>`. Anything between the component's tags is gone. Render `{children}`, or stop taking the prop.

## Computational inefficiencies

### B1. `prices` is in the `useMemo` deps, and the memo never reads it

Filter and sort only use `balances`. Price feeds often tick many times a second. Each tick throws the memo away and rebuilds arrays for no reason. Those new arrays also give new identities to everything downstream (B6, B8). Depend on `[balances]`. Put USD values in a second memo that actually uses `prices`.

### B2. `getPriority` is created on every render

It is a pure function of its argument. Leave it in the component and it is a new function every time, which `react-hooks/exhaustive-deps` then wants in the memo array. Hoist it to module scope. A `Record<string, number>` is a single lookup and easier to extend than a `switch`.

### B3. The comparator calls `getPriority` about `2 * n * log n` times

Each comparison looks up both sides. Priorities do not change during the sort. Map once to `{ balance, priority }`, then filter and sort on that number. The original already computes priority in `filter`, then computes it again for every comparison.

### B4. `formattedBalances` and `rows` run on every render

No memo. Parent update, context change, unrelated state: new arrays and new elements. Formatting only needs `balances`. Rows also need `prices`. Fold both into the memos from B1.

### B5. Four array walks

`filter` → `sort` → `map` (format) → `map` (rows). After computing priority once, the pipeline is decorate, filter, sort, then one map that formats and builds the row. No dead pass.

### B6. `key={index}` on a list that reorders

The list sorts by priority. When balances change, order and length change. Index keys make React reuse the wrong row's DOM and state. Use a stable id, for example `` `${balance.blockchain}:${balance.currency}` ``.

### B7. A missing price becomes `NaN`

`prices[balance.currency] * balance.amount` is `NaN` if the currency is not in the map yet (still loading, newly listed, delisted). That `NaN` goes straight into `WalletRow`. Use `prices[balance.currency] ?? 0`, or skip the row.

### B8. Every `WalletRow` re-renders when any price ticks

The whole `rows` array is rebuilt. Wrap `WalletRow` in `React.memo` so rows whose primitive props did not change skip the update. Splitting the memos in B1 also stops price ticks from recreating the sorted list.

## Anti-patterns

### C1. `blockchain: any`

`any` turns off checking on the only input that matters, which is why A2 survived. Type it as `string`, or a `Blockchain` union that matches the lookup table's keys.

### C2. `React.FC<Props>`, empty `Props extends BoxProps`, and `{...rest}` on a `<div>`

`Props extends BoxProps {}` is just `BoxProps`. `React.FC` no longer adds `children` and does nothing a typed function does not. Spreading the rest of a box component's props onto a raw `div` dumps library props (`sx` and the rest) onto the DOM.

Declare `className`, `id`, and `children`, and pass them by name. Adding another attribute later is a one-line change on purpose.

### C3. `toFixed()` with no digits

That is `toFixed(0)`. `0.9995 ETH` renders as `0`. Use `toLocaleString` or `Intl.NumberFormat` with an explicit fraction-digit cap. Build the formatter once, not per row. Constructing `Intl.NumberFormat` inside the loop is slow for no benefit.

### C4. `.sort()` mutates its array

Safe here only because it follows `.filter()`, which already copied. Drop the filter later and you mutate the array the hook owns. `toSorted()` (ES2023) or a copy first.

### C5. Nested `if`s for a one-line predicate

`return priority > -99 && amount > 0` is the whole filter. The nested version is how the inverted `<= 0` in A4 survived.

## Rewrite

Mapped to the issues above:

- `getPriority` lives at module scope, backed by a `Record` (B2, C1).
- Priority is computed once per balance and reused by filter and sort (B3).
- Two memos, split by what they actually read: sort depends on `[balances]`, rows on `[sortedBalances, prices]` (B1, B4).
- Filter is one predicate, comparator is a subtraction (A4, A5, C5).
- Formatting happens in the row pass and is actually used (A3, B5), with locale-aware digits (C3).
- Stable composite keys (B6), `?? 0` on prices (B7).
- `blockchain: Blockchain` on `WalletBalance` (A2, C1). Plain function instead of `React.FC`. `className` / `id` / `children` passed by name (C2, A7). `toSorted` (C4).
- `WalletRow` should be wrapped in `React.memo` (B8).

See [`WalletPage.tsx`](./WalletPage.tsx).
