# Handrail demo video narration

Every screen in the video is real output from the runs in this repo (`tools/seed.mjs`, the Claude Code and Codex sessions, `tools/review.mjs`, `measure/`).


## 1. Hook

In one session, I told Claude Code our clinic charges fifty percent for late cancellations.
Later, in a new session, I asked Codex for a refund quote. Nobody told Codex the policy. It couldn't find it.
A new coding agent session starts without the team's earlier decisions. Handrail fixes that with one shared memory in Meko.

## 2. Rules files

The usual fix is a rules file. But Claude reads one file, Codex reads another, and decisions made in chat often never get copied into either.
In Handrail, these files hold no team rules. They only say: search the team datapack in Meko before you code, and save new decisions back.

## 3. Seed the datapack

First we seed one datapack: the style guide, four architecture decisions, money in whole won, dates as strings, no exceptions, no runtime dependencies.
Each one becomes a team memory that any agent can search.

## 4. Inside Meko

Under the hood, Claude Code and Codex connect to the same Meko server over MCP. Neither config holds the key. It comes from the environment.
Each session opens a conversation, then one context search returns both kinds of team knowledge: chunks from the standards documents, and short memories, each tagged with its kind and the agent that wrote it.
Handrail uses nine Meko tools in all, from creating the datapack to saving decisions and lessons.

## 5. Claude Code saves the decision

Now Claude Code builds cancellation. It searches the datapack first, follows the money and date rules, and when I state the fee policy, it saves that decision to Meko.
That is the important step: the decision now lives outside this chat.

## 6. Codex follows it

New session, different agent. I ask Codex for a refund quote and say nothing about the policy.
Codex searches the same datapack, finds the decision Claude saved, and applies it exactly. Same rule, different brand of agent, zero copying.

## 7. Review

Before merge, a review agent checks the change against the same memory. Here I broke the rules on purpose.
It flags the wrong fee and four standards problems, and each finding cites the memory it came from, so you can see why.

## 8. Review teaches

Review also teaches. The team agrees on a lesson: every booking change is written to the history. One command saves it to Meko.
Then a fresh Codex session is asked to add rescheduling. Nobody mentions history.
It searches, finds the lesson from review, and writes the history entry, with tests. Eleven tests pass, zero violations.

## 9. Measurement

We measured it. Twenty-four runs: two agents, two tasks, two rounds, three setups, scored by hidden tests the agents never saw.
One thing to know: both policies were stated once, in chat. In the rules file setup, nobody had copied them into the files. That copying gap is what we measured.
With only the code, agents passed seven of twenty-four policy checks. With rules files, also seven.
With Handrail and Meko, twenty-four of twenty-four. Every run got the policy right.
The limits: a small sample, style violations were zero in every setup, and Meko runs took about ten to fifteen seconds longer for the search.

## 10. Close

Handrail. One memory for every coding agent. Decide once, and every agent can find it.
