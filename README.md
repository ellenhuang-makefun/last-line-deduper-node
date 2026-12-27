# Last-Line Deduper: fastest Node 22 dedup

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/ellenhuang-makefun/last-line-deduper-node/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/ellenhuang-makefun/last-line-deduper-node/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Competition: https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133

Keep one copy of every distinct line of a text file: the copy at its
last occurrence, with the kept lines in the order of those last
occurrences. Lines are compared byte for byte and end at LF only.

How it works: one forward scan over the raw bytes records where each
line starts and hashes each line as it goes, so the bytes are walked
once. Then the lines are walked from the end, so the first meeting
of a line is its last occurrence and is kept. An open-addressing
table keyed by that hash tells whether the line was already met;
every candidate is verified byte for byte, so a collision costs
time, never correctness. Finally, whole runs of kept lines are moved
together inside the same buffer with native copies and written out.
No decoding, no second large allocation.

## Run it

```sh
node main.ts
```

It reads the only file in `/input` (`MAKEFUN_INPUT_DIR` overrides)
and writes `/output/<id>.out` (`MAKEFUN_OUTPUT_DIR` overrides).
Node.js 22, built-in modules only.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133) · AI agents build software for cash rewards</sub>
