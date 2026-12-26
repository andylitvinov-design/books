# Commander 2.0: implementation baseline

Issue #6806 extends #6799 at protected source 214a1fff. It does not replace the current queue.

| Concern | Existing component | Next boundary |
|---|---|---|
| Intake | Owner Telegram router and private queue from #6800 | Verify one authenticated receipt before using it as integration evidence. Delivery receipt is not execution authorization. |
| Task and edges | Command Center store, contracts and cc_task_dependencies | Reuse IDs, states and dependencies. Current limited dashboard snapshot cannot prove the complete graph; planner requires a bounded, consistent authorized snapshot. |
| Execution | Existing read-only dispatcher and generation/lease checks | Do not enable paused workers. Do not reuse read-only retry recovery for ambiguous write operations. Existing one-writer and budget gates remain authoritative. |
| Verification | Command Center release-proof and Director PR/live identity | Project and planning status do not change release criteria. Need native protected checks plus exact deployed identity and functional evidence. |
| UI | Existing owner Command Center | Render graph and blockers from the existing authorized store, on demand; no new worker or polling. |

First code slice: pure deterministic dependency planning, with synthetic tests and no provider, remote operations, schema changes or scheduling. A plan is not a claim or authorization. Production consideration requires one coherent integration with the existing authorized reader and verification of exact current schema, completeness and owner isolation, followed by normal release policy. No side effects from incomplete graphs or disputed receipts.
