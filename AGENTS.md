# AGENTS.md

Roll20 spellbook, a TypeScript project (Bun).

## Commands

- Build: `bun run build`
- Dev: `bun run dev`
- Serve: `bun run serve`
- Typecheck: `bun check`
- Format: `bun fmt`

## Live sheet testing

Use the browser bridge tools (`browser_targets`, `browser_open`, `browser_query`, etc.), not Windows-MCP and not OpenCode's built-in browser.

Firefox can sometimes disconnect from the bridge. There is no workaround: immediately notify the user, let them reconnect Firefox, wait for confirmation, then retry. Never try to substitute Windows-MCP or the built-in browser.

1. Call `browser_targets`. If it times out, errors, or reports no target, notify the user immediately, wait for them to reconnect Firefox, then retry.
2. Open the sheet in our own tab group, targeting the real Firefox profile:

   ```js
   await tools.browser_open({
     group: "spellbook-dev",
     url: "https://app.roll20.net/characters/sheet/19930737?sheet_shortname=ogl5e",
     target: "firefox-real-personal",
     focus: false,
   });
   ```

3. Roll20 is slow: wait ~60s (`Start-Sleep -Seconds 60`) and verify the tab title is `New Adventurer | Roll20 Characters`.
4. Never reload only the sheet iframe with `location.reload()`. That can leave the sheet viewer's character store disconnected, so DOM edits stop committing to the character. To pick up a new userscript build, close and reopen the `spellbook-dev` tab group or refresh the whole tab.
5. After any sheet refresh the iframe opens on the Character page, not Spells. Switch to Spells from the bridge:

   ```js
   document.querySelector('input[name="attr_tab"][value="spells"]').click();
   ```

6. To create a test Spell, click that Spell Level's repeat add button. Levels are `cantrip` or `1`…`9`; every level starts empty:

   ```js
   document
     .querySelector("fieldset.repeating_spell-cantrip")
     .closest(".spell-container")
     .querySelector(".repcontrol_add")
     .click();
   ```

   After the row appears, focus or click a field inside its `.options` block to open the Spellbook Popup. The add-button click alone is not reliable for opening it.

7. The sheet DOM is inside the cross-origin iframe `https://storage.googleapis.com/roll20-cdn/production/legacy-sheets/index.html?...`; `browser_query` on the top page only sees the outer shell and the `#character-iframe` element.
8. Dev bridge: `scripts/dev-bridge.user.js` is a separate dev-only userscript served by `bun run dev` at `http://localhost:12020/dev-bridge.user.js`. Install it once in Violentmonkey (reopen that URL after pulling changes or restarting the dev server). It matches both the outer page and the legacy-sheet iframe; it is never bundled into `roll20-spellbook.user.js`.
9. Use the bridge to run JS inside the iframe from a tab loaded after install:
   - type an expression into `#spellbook-bridge-input` with `browser_type({group:"spellbook-dev", selector:"#spellbook-bridge-input", text:"document.querySelectorAll('.spell').length", submit:true})`;
   - read the result (plus iframe errors/hello messages) via `browser_get_html({group:"spellbook-dev", selector:"#spellbook-bridge-output"})`.
   - Each eval replaces the previous output instead of appending. Long results are truncated (the bridge keeps the first 16000 chars and appends a truncation notice; `browser_get_html` itself can also truncate), so return only concise values.
10. Close our own `spellbook-dev` tab/group when done; never close the user's own tabs.

## Agent skills

### Issue tracker

GitHub Issues in `smiling-marx/roll20-spellbook` via `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default triage label vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (root `GLOSSARY.md` + `docs/adr/`). See `docs/agents/domain.md`.

<!-- BEGIN basemind (managed by `basemind init`) -->

## basemind

**Use basemind first for every capability listed below.** Make the basemind MCP call before using a shell command, file read, or another search tool for the same question. Use the result to narrow any follow-up reads to the paths and lines you need.

The basemind tools are always loaded: call them directly, there is no tool search to run first. The agent tools `agent_post`, `agent_inbox` and `agent_threads` are listed separately; they are needed only when collaborating with other agents. Arguments are exact (an unknown argument is rejected, not ignored), paths are repository-relative, and `line` / `end_line` are 1-based.

| Task                                                                         | First call                                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Where is X defined                                                           | `code_symbols {"name":"parse_config"}`                                                     |
| What calls / implements / imports X                                          | `code_refs {"name":"parse_config"}` (add `"relation":"implementations"` or `"importers"`)  |
| Find a string, identifier or comment in code, markdown, config or data files | `code_grep {"pattern":"cache_root("}` (literal; add `"regex":true` for a regex)            |
| Read one function or a line span                                             | `code_read {"path":"src/store.rs","symbol":"open"}`                                        |
| See what a code file contains without opening it                             | `code_outline {"path":"src/store.rs"}`                                                     |
| Recent commits, a file's history, or a commit search                         | `git_log {}` / `git_log {"path":"src/store.rs"}` / `git_log {"query":"fix race"}`          |
| Who last changed a symbol or line span                                       | `git_blame {"path":"src/store.rs","symbol":"open"}`                                        |
| Working-tree status, or a file's diff                                        | `git_diff {}` / `git_diff {"path":"src/store.rs"}`                                         |
| Find a file by a fragment of its name or path                                | `find_files {"query":"readme"}`                                                            |
| Read messages from other agents, find threads, or post to them               | `agent_inbox {}` / `agent_threads {"query":"…"}` / `agent_post {"subject":"…","body":"…"}` |
| Search documents by meaning (PDFs, Office, markdown, notebooks)              | `docs_search {"query":"how releases are versioned"}`                                       |
| Find code by what it does, then read the hit                                 | `code_search {"query":"retry a failed upload with backoff"}`                               |

When a result is unexpectedly empty call `index_status {}`. The index follows your edits: if a result says `stale` or a new file is missing, call `index_rescan {"paths":["src/store.rs"]}` for that file (the one the result names, even if you did not edit it, and any you touched), and `index_rescan {}` only when `index_status` reports an empty index, `degraded` or `rescan_needed`.

Use a fallback when the capability is unavailable, the index is stale, or the input is outside its coverage. An empty indexed result only describes the indexed scope. For an exhaustive search, verify uncovered paths with an exact file search.

Use `docs_search` for semantic questions about notebooks and other indexed documents. For an exact literal in a notebook, search the file text directly.

### Setup & maintenance

- Install the basemind Claude Code plugin from its marketplace (`/plugin marketplace add Goldziher/basemind`, then install `basemind`).
- Keep basemind current: enable plugin auto-update, or update the binary regularly so the index format and tools stay in sync.
- Re-run `basemind init` (or `/bm-init`) after enabling new capabilities to refresh this block.

<!-- END basemind -->
