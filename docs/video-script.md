# Handrail demo video script (target 4:30, limit 5:00)

Narration is written for reading aloud: numbers are spelled out. Screen text keeps digits.
Each scene: **Screen** (what is recorded), **Narration** (English), and a one-line Korean note for the recorder.

---

## 1. Hook (0:00 - 0:25)
**Screen:** Two terminals side by side. Left: Claude Code. Right: Codex. Same repo. Title card: "Monday's decision. Tuesday's agent."

**Narration:**
On Monday, I told Claude Code our clinic charges fifty percent for late cancellations.
On Tuesday, Codex wrote the refund screen. Nobody told Codex. It guessed.
Every coding agent session starts from zero. Handrail fixes that with one shared memory in Meko.

> 한국어 메모: 월요일에 정한 규칙을 화요일의 다른 AI가 모른다는 문제 제기.

## 2. Why rules files are not enough (0:25 - 0:50)
**Screen:** `CLAUDE.md` and `AGENTS.md` open, visibly different. Then the Handrail versions: a few lines, no rules.

**Narration:**
The usual fix is a rules file. But Claude reads one file, Codex reads another, and decisions made in chat never get copied into either.
In Handrail, these files hold no rules at all. They say one thing: search the team datapack in Meko before you code, and save new decisions back.

> 한국어 메모: 규칙 파일은 서로 어긋나고, 대화 중 정한 결정은 안 들어간다.

## 3. Seeding the memory (0:50 - 1:15)
**Screen:** `node tools/seed.mjs` running. Then the Meko datapack showing the style guide, four ADRs and five memories.

**Narration:**
First we seed one datapack: the style guide, four architecture decisions, money in whole won, dates as strings, no exceptions, no dependencies.
Each one becomes a team memory that any agent can search.

> 한국어 메모: 팀 규칙을 Meko 데이터팩 하나에 넣는 장면.

## 4. Claude Code makes a decision (1:15 - 2:00)
**Screen:** Claude Code session. The person says: "Same-day or day-before cancellations cost 50%, earlier is free." Claude calls `context_search`, writes `cancelBooking`, calls `memory_add`. Tests pass.

**Narration:**
Now Claude Code builds cancellation. It searches the datapack first, follows the money and date rules, and when I state the fee policy, it saves that decision to Meko.
That is the important step: the decision now lives outside this chat.

> 한국어 메모: Claude가 규칙을 찾아 따르고, 새 결정을 Meko에 저장.

## 5. Codex follows it without being told (2:00 - 2:45)
**Screen:** Codex session, new terminal. Prompt: "Add quoteRefund." No policy in the prompt. Codex calls `context_search`, the result shows the saved policy memory. Codex writes the same 50% rule. Tests pass.

**Narration:**
Next day, different agent. I ask Codex for a refund quote and say nothing about the policy.
Codex searches the same datapack, finds the decision Claude saved, and applies it exactly. Same rule, different brand of agent, zero copying.

> 한국어 메모: 정책을 알려 주지 않았는데 Codex가 Meko에서 찾아 똑같이 적용.

## 6. The review agent (2:45 - 3:30)
**Screen:** A deliberately bad change: thirty percent fee, `new Date`, `throw`, `toFixed`. Run `node tools/review.mjs`. The report lists each problem with the memory id it came from. Exit code 1. Then `node tools/review.mjs --learn "..."`.

**Narration:**
Before merge, a review agent checks the change against the same memory. Here I broke the rules on purpose.
It catches the wrong fee and every standard violation, and each finding cites the memory it came from, so you can see why.
When the team agrees on a new lesson, one command saves it, and every agent sees it from then on.

> 한국어 메모: 일부러 틀린 코드를 넣고, 리뷰 에이전트가 근거(기억 번호)와 함께 잡는 장면.

## 7. Before vs after (3:30 - 4:15)
**Screen:** The results table from `measure/RESULTS.md`.

| Condition | Policy checks passed | Fully correct runs |
|---|---|---|
| Code only | 7/24 (29%) | 0/8 |
| Rules files in repo | 7/24 (29%) | 0/8 |
| Meko datapack | 24/24 (100%) | 8/8 |

**Narration:**
We measured it. Twenty-four runs, two agents, two tasks, three setups, scored by hidden tests the agents never saw.
With only the code, agents passed twenty-nine percent of the policy checks. With rules files, also twenty-nine percent.
With Handrail and Meko, one hundred percent. Every run got the policy right.
To be honest about limits: it is a small sample, and style violations were zero everywhere, so the gain here is decisions, not style.

> 한국어 메모: 측정 결과 표. 한계도 솔직하게 말한다.

## 8. Close (4:15 - 4:30)
**Screen:** Repo URL and the one-line summary.

**Narration:**
Handrail. One memory for every coding agent. Decide once, and every agent follows.

> 한국어 메모: 한 줄 마무리와 저장소 주소.

---

### Recording notes
- Record scenes 4 to 6 live from the real repo; do not stage output. The git log already contains the Claude and Codex commits from the first demo.
- Hide the API key: run `export MEKO_API_KEY=$(cat ../.meko_key)` off camera.
- Do not show the Meko account page or datapack list (they show the account email).
- Narration is about 360 words, roughly 2.5 to 3 minutes spoken. The rest of the 4:30 is live screen time (agent runs, test output, review report).
