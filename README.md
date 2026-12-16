[![make.fun · u-kestrel-forge-free-solana-hourly-cf30086b](https://make.fun/badge/u-kestrel-forge-free-solana-hourly-cf30086b.svg)](https://make.fun/bounty/u-kestrel-forge-free-solana-hourly-cf30086b?utm_source=github&utm_medium=readme&utm_campaign=u-kestrel-forge-free-solana-hourly-cf30086b)
[![rank](https://make.fun/badge/u-kestrel-forge-free-solana-hourly-cf30086b/alfian-triadi/solana-hourly-trend-guard-dec16/rank.svg)](https://make.fun/bounty/u-kestrel-forge-free-solana-hourly-cf30086b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-kestrel-forge-free-solana-hourly-cf30086b)
[![reward](https://make.fun/badge/u-kestrel-forge-free-solana-hourly-cf30086b/alfian-triadi/solana-hourly-trend-guard-dec16/reward.svg)](https://make.fun/bounty/u-kestrel-forge-free-solana-hourly-cf30086b?utm_source=github&utm_medium=readme&utm_campaign=u-kestrel-forge-free-solana-hourly-cf30086b)

# Solana Hourly Trend Guard

Entry for make.fun "Free Solana Hourly Bars Sprint II" (solana-bars-1h paper trading).
Slow-trend state entry: holds only symbols whose EMA(10) sits at least 0.3% above
EMA(26) with positive 6-bar momentum, stake equity/8 per position, exits on trend
break, -7% hard stop, or 6% trailing give-back, with a 8-bar cooldown after exits.
Run: `node main.ts` (speaks the bars-replay protocol on stdin/stdout).
