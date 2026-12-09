# Ship smaller: script

One line per slide. Build it with `python3 <skill>/scripts/build.py --script script.md`.

- **Audience:** the leadership team.
- **Length:** about 4 minutes, 40 slides.
- **Spine:** big releases hide risk; small releases show it early.

## 00. The big release

- `001` WORD   [B]  Friday.
- `002` LINE   [B]  The release went out at five. The pager went off at six.
- `003` STAT   [B]  Changes in that release |
- `004` STAT   [B]  Changes in that release | 412
- `005` SPLIT  [W]  One release | 412 suspects
- `006` HAND   [W]  Which one broke it?
- `007` LINE   [W]  Nobody knew. So we _rolled back_ all of it.

## 01. Smaller

- `008` SECTION [S1]  01 / Smaller
- `009` TERM   [B]  _Batch size_.
- `010` LINE   [B]  How much changes at once.
- `011` QUOTE  [W]  Small batches make problems visible. (Toyota Production System)
- `012` KANJI  [P]  改善
- `013` EN     [P]  Small steps, every day.
- `014` BUILD  [W]  Write
- `015` BUILD  [W]  + Review
- `016` BUILD  [W]  + !Ship
- `017` BUILD  [W]  + Watch
- `018` LINE   [W]  One change through the whole line. Then the next.

## 02. The team

- `019` SECTION [S2]  02 / The team
- `020` BUILD  [W]  One release owner, in the middle
- `021` BUILD  [W]  + an agent that writes the change
- `022` BUILD  [W]  + an agent that reviews it
- `023` BUILD  [W]  + an agent that watches production
- `024` LINE   [W]  Each one needs a decision. Each decision is small.
- `025` MODEL  [W]  2025 | Weekly releases
- `026` MODEL  [W]  2026 | Daily releases

## 03. The loop

- `027` SECTION [S3]  03 / The loop
- `028` BUILD  [W]  Ring: Plan
- `029` BUILD  [W]  + Build
- `030` BUILD  [W]  + Ship
- `031` BUILD  [W]  + Learn
- `032` MAP    [W]  Ship
- `033` BUILD  [W]  Kanban: Plan, Build, Review, Ship, Watch
- `034` BUILD  [W]  + Today: 2 3
- `035` BUILD  [W]  + Next: 2* 3 4* 5*
- `036` BUILD  [P]  改善 Kaizen: small steps
- `037` BUILD  [P]  + 見える化 Mieruka: make it visible
- `038` BUILD  [P]  + 行灯 Andon: stop the line
- `039` WORD   [B]  Ship _smaller_.
- `040` FINAL  [B]  Next Friday | try one small release
