# LES.API Discovery — Higgsfield pilot

Status: experimental, read-only. Evidence from authenticated Higgsfield MCP observations on 2026-12-05; internal web HTTP routes have not been captured. Not deployed to Hermes.

## Observations

- `models_search`: tested; five Seedance-related model entries returned.
- `models_get`: tested for `seedance_2_5`. Supports draft and draft_job_id, with 4–30s durations.
- `balance`, `list_workspaces`, `list_projects`, `list_project_assets`: tested; project assets and global history are different views.
- `editing_room_list_projects`, `scene_builder_3d_list_projects`, `scene_builder_3d_list_generations`: tested.
- `show_generations`: tested on first 24 rows, 23 completed with rawUrl, one waiting, none with folder_id; next_cursor returned. Payment data absent in that sample. This is a sample, not a complete inventory.
- `estimate_video_cost`: tested on 10s 16:9 text-to-video without audio or media uploads. Seedance 2.5: 480p 30 credits, draft 480p 30, 720p 70, 1080p 160; Flash 720p 50. Quotes are point-in-time observations and not payment or entitlement guarantees.
- HTTP/XHR route names, auth contracts and replay via API Anything: not verified.
- No generation submitted, no production account changes, no paid requests.

## Collector

Node.js ES module, no external dependencies. Inject the authorized MCP transport (operation name mapping, authentication and decoded JSON result remain the caller's responsibility):

```js
import { collectHistory } from './collector.mjs';
// callTool is supplied by the authorized Hermes MCP runtime.
const snapshot = await collectHistory(callTool, { pageSize: 50, maxPages: 20 });
if (!snapshot.complete) {
  // Do not treat missing records as deleted; continue/reconcile separately.
}
```

Run `node integrations/higgsfield/collector.test.mjs` locally. Mock tests cover paging, duplicates, state preservation, cursor failure, incomplete results and privacy defaults. The function itself was exercised in an isolated JavaScript execution environment with mocked responses; Node and live transport have not been tested.

Only show_generations is invoked. This MCP operation is intended for explicitly requested history browsing and may render galleries. Do not schedule it unattended unless the authorized runtime/provider supports that use. No endpoints, tokens, prompts, signed URLs or real account records are committed. Full params and media URLs are opt-in and must stay in access-controlled artifact storage. Do not publish them to Git. The collector returns metadata, not media bytes; v0.2 adds content-addressed local storage for supplied binary streams and snapshot reconciliation; live download transport, persistent manifest and deployment remain future tasks.

## Web API discovery

Use authorized browser session locally. Inspect only user-owned data and operations permitted by provider. Record method, origin/path template, request/response schema, observed timestamp, authentication *type* (never secret), redacted fixture, and test result. Do not export cookies or bearer tokens. Prefer documented API/MCP; do not bypass access controls, subscription restrictions or rate limits. No guessed endpoints. A web route is verified only after observed request and validated response.

Sources:
- https://github.com/goodnight000/api-anything
- https://higgsfield.ai/blog/higgsfield-api

This branch is an isolated experiment in a Houdini/Solaris lab repository; merge and deployment require review of the actual Hermes runtime and repository layout.

## v0.2 — Integrity and reconciliation

- `reconcile.mjs`: compare observations from the same explicitly supplied scope. New and changed records, partial and complete non-observations. Never infer deletion from absence. Compare only fields present in both observations. Stable JSON key ordering; signed URLs excluded from comparison.
- `archive.mjs`: stream authorized binary input into a private temporary file; enforce size limit, compute SHA-256, optionally compare an independently known digest, and publish to a hash-named file using a hard link (no overwrite). Verify existing blob before reuse. Reject empty inputs and corrupt existing blobs. Requires a trusted local archive root on a filesystem supporting hard links. SHA-256 proves byte consistency, not provenance; authenticated fetch, media-type/length validation, manifest linkage and crash recovery are caller responsibilities.
- No direct HTTP fetching, automatic schedule or deletion behavior. The caller must supply authorized data and secure storage. Do not commit actual media or private snapshots to Git.
- Tests: 10 reconciliation assertions passed using synthetic snapshots in isolated JavaScript; 11 archive assertions passed using Node.js v22.16.0 and temporary files. Actual Higgsfield media was not downloaded; production Hermes transport and internal HTTP capture remain unverified.

Run:
```bash
node integrations/higgsfield/collector.test.mjs
node integrations/higgsfield/reconcile.test.mjs
node integrations/higgsfield/archive.test.mjs
```
