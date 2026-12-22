# Fill through the sheet viewer's character store

Roll20's legacy sheet viewer debounces `change` events by 500 ms and only forwards the last one, so writing 35 spell fields with synthetic events loses all but the final value. Fill still updates the form controls for immediate feedback, then commits all values in one `updateAttribute` call against the viewer's Pinia `character` store (`#dialog-window.__vue_app__`).

## Consequences

- This depends on viewer internals: the `__vue_app__` property, the `character` store id, `.repcontainer[data-groupname]` and `.repitem[data-reprowid]`. Check them when Roll20 updates the viewer.
- One bulk update means sheet workers run once per Fill instead of once per field.
- A DOM-event fallback remains for when the store is unavailable.
