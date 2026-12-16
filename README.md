# Solana Hourly Trend Guard

Entry for make.fun "Free Solana Hourly Bars Sprint II" (solana-bars-1h paper trading).
Slow-trend state entry: holds only symbols whose EMA(10) sits at least 0.3% above
EMA(26) with positive 6-bar momentum, stake equity/8 per position, exits on trend
break, -7% hard stop, or 6% trailing give-back, with a 8-bar cooldown after exits.
Run: `node main.ts` (speaks the bars-replay protocol on stdin/stdout).
