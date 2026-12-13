window.__ModuleLoader__.load({
	id: "dsh-s-m-c-center",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/shared/protocol/api-paths.ts
		/** API paths shared by the host routes and the browser api client. */
		const SMC_API = {
			skills: "/api/dsh-s-m-c-center/skills",
			skillRead: "/api/dsh-s-m-c-center/skills/read",
			skillDelete: "/api/dsh-s-m-c-center/skills/delete",
			skillScan: "/api/dsh-s-m-c-center/skills/scan",
			/** Register external skills: the canonical copy stays where it is. */
			skillRegister: "/api/dsh-s-m-c-center/skills/register",
			/** Drop a registry entry (and its link, when one exists). */
			skillUnregister: "/api/dsh-s-m-c-center/skills/unregister",
			/** Traceability pass: check every registry entry's path still exists. */
			skillRefresh: "/api/dsh-s-m-c-center/skills/refresh",
			/** Read-only: the skills dsh itself provides (not managed here). */
			skillProvided: "/api/dsh-s-m-c-center/skills/provided",
			/** Move a native skill into the store (canonical copy + back-link). */
			skillMigrate: "/api/dsh-s-m-c-center/skills/migrate",
			/** Undo a migration: remove the link, restore the origin, drop the entry. */
			skillUnmigrate: "/api/dsh-s-m-c-center/skills/unmigrate",
			/** Create (or confirm) the `~/.dsh/skills/<slug>` link for one skill. */
			skillLink: "/api/dsh-s-m-c-center/skills/link",
			/** Remove the link for one skill (the canonical copy is never touched). */
			skillUnlink: "/api/dsh-s-m-c-center/skills/unlink",
			/** Verify one link (resolves? target alive? tracked?). */
			skillVerify: "/api/dsh-s-m-c-center/skills/verify",
			/** Delete an untracked link (one the ledger has no record of). */
			skillDeleteLink: "/api/dsh-s-m-c-center/skills/delete-link",
			/** Per-conversation selection index for one workspace. */
			contexts: "/api/dsh-s-m-c-center/contexts",
			/** One conversation's selection (get / toggle). */
			contextsGet: "/api/dsh-s-m-c-center/contexts/get",
			contextsToggle: "/api/dsh-s-m-c-center/contexts/toggle",
			contextsReset: "/api/dsh-s-m-c-center/contexts/reset",
			skillStore: "/api/dsh-s-m-c-center/skills/store",
			skillRollback: "/api/dsh-s-m-c-center/skills/rollback",
			/** Re-run the one-shot migration after a rollback (the uninstall page's undo). */
			skillRemigrate: "/api/dsh-s-m-c-center/skills/remigrate",
			mcp: "/api/dsh-s-m-c-center/mcp",
			mcpSave: "/api/dsh-s-m-c-center/mcp/save",
			/** Activate (true) or archive (false) a definition — see McpServerSummary.archived. */
			mcpEnabled: "/api/dsh-s-m-c-center/mcp/enabled",
			/** Move every archived definition back into the active document (uninstall page). */
			mcpRestoreAll: "/api/dsh-s-m-c-center/mcp/restore-all",
			mcpDelete: "/api/dsh-s-m-c-center/mcp/delete",
			mcpTest: "/api/dsh-s-m-c-center/mcp/test",
			cli: "/api/dsh-s-m-c-center/cli",
			cliState: "/api/dsh-s-m-c-center/cli/state",
			cliSubcommands: "/api/dsh-s-m-c-center/cli/subcommands",
			cliSave: "/api/dsh-s-m-c-center/cli/save",
			cliEnabled: "/api/dsh-s-m-c-center/cli/enabled",
			cliDelete: "/api/dsh-s-m-c-center/cli/delete",
			cliProbe: "/api/dsh-s-m-c-center/cli/probe",
			settings: "/api/dsh-s-m-c-center/settings",
			settingsSave: "/api/dsh-s-m-c-center/settings/save"
		};
		//#endregion
		//#region src/client/shared/format.ts
		/**
		* Pure formatting helpers for the manager UI. No React, no framework imports —
		* everything here is a plain function so it can be unit-tested in isolation.
		*/
		/** Parse `KEY=VALUE` lines into an object (blank/malformed lines are dropped). */
		function parseKv(text) {
			const obj = {};
			if (!text) return obj;
			for (const line of text.split(/\n/)) {
				const t = line.trim();
				if (!t) continue;
				const i = t.indexOf("=");
				if (i < 0) continue;
				obj[t.slice(0, i).trim()] = t.slice(i + 1).trim();
			}
			return obj;
		}
		/** Render an object as `KEY=VALUE` lines (inverse of {@link parseKv}). */
		function kvText(obj) {
			return Object.keys(obj || {}).map((k) => k + "=" + (obj || {})[k]).join("\n");
		}
		/**
		* Fill `{name}` placeholders in a translated string.
		*
		* Copy carries placeholders (never positional concatenation) so each language
		* keeps its own word order — `{n} 条已归档` versus `{n} of them are archived`.
		* An unknown key is left verbatim rather than blanked, so a missing value is
		* visible instead of silently swallowing a word.
		*/
		function format(tpl, vars) {
			return tpl.replace(/\{(\w+)\}/g, (whole, key) => Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : whole);
		}
		/** Normalise an unknown thrown value into a display string. */
		function errorText(e) {
			return String(e?.message || e);
		}
		/** Strip a lower-cased query down for case-insensitive matching. */
		function normalizeQuery(query) {
			return query.trim().toLowerCase();
		}
		//#endregion
		//#region src/client/shell/panel-state.ts
		/**
		* Rows in a stable order, keyed by slug — ascending, without mutating the input.
		*
		* Both the fingerprint and the render go through this, so "the set we compare"
		* and "the set we draw" are the same list in the same order. The Host rebuilds
		* its array from a directory scan, and a reordered list is not a change.
		* @param rows - the rows to normalise.
		* @returns a new, sorted array.
		*/
		function sortedRows(rows) {
			return [...rows].sort((a, b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
		}
		/**
		* A string that changes exactly when the window's content does.
		*
		* Serialised as an array rather than an object: `JSON.stringify` fixes the
		* order of array elements by construction, so no property-ordering question can
		* leak into the comparison. Ordering that carries no meaning (the row list, the
		* selection) is normalised away first — a reordered array is not a change.
		*
		* `level` / `linked` / `kind` / `path` are deliberately absent: the caller
		* filters on them, so they are constants by the time a view reaches here and
		* would only make the print move when nothing visible did.
		* @param view - the normalised view.
		* @returns the fingerprint.
		*/
		function fingerprintOf(view) {
			return JSON.stringify([
				view.sessionId ?? "",
				view.title,
				view.configured,
				view.table,
				view.error,
				sortedRows(view.rows).map((row) => [
					row.slug,
					row.name,
					row.description
				]),
				[...view.selected].sort()
			]);
		}
		//#endregion
		//#region src/client/shell/sidebar.ts
		/**
		* The conversation-skills window: a floating panel, and only that.
		*
		* The sidebar *entry* that opens it lives here too, and sits directly under the
		* New Session button. The shell declares no slot above the workspaces region,
		* so the row is anchored to that button and re-anchored after a re-render.
		* The window itself is deliberately imperative DOM on `document.body`:
		* it must outlive any React tree, survive shell re-renders, and be dragged and
		* resized like a desktop window. Hanging it inside the sidebar was never an
		* option — the sidebar clips overflow (the shell's own footer panel works
		* around it by measuring an anchor), so a `position: fixed` child there would
		* be cut off at the column edge.
		*
		* The window is a *window*, not a docked popover: dragged by its header and
		* resized from its corner, both remembered. A position is chosen for it only
		* the first time — after that the user's word is final.
		*
		* **It keeps itself current.** Once a second it re-reads which conversation you
		* are in and re-fetches the list, then redraws *only if a fingerprint of the
		* whole result moved*. That is what makes switching conversations and renaming
		* one follow within a second — a job that used to belong to a 刷新 button,
		* which is why there is no longer one. Polling stops while the tab is hidden
		* and backs off when rounds fail.
		*
		* **Dismissal is deliberate.** A pointerdown anywhere outside closes the
		* window — same contract as the shell's own popovers — unless the pin is set,
		* which suspends only that rule: pinning never takes away dragging or resizing.
		* Escape is not bound: the shell does not bind it for its popovers either, and
		* this window is not modal, so claiming Escape would steal it from the composer
		* and from any open menu.
		*
		* Toggling writes the same per-conversation JSON the settings page and the
		* `skill_select` tool write, so all three always agree.
		* @module
		*/
		const PANEL_ID = "smc-fp";
		/** Attribute marking our sidebar entry; drives both lookup and the rail styling. */
		const ENTRY_ID = "data-dsh-s-m-c-entry";
		const STYLE_ID = "dsh-s-m-c-sidebar-style";
		const PANEL_Z = 9999;
		/** localStorage key the dsh session controller persists its selection under. */
		const SESSION_STORAGE_KEY = "dsh.sessions.current";
		/** Separator dsh's DocumentTitle layer puts between session and product title. */
		const TITLE_SEPARATOR = " — ";
		/** Remembered window geometry (localStorage: a real preference, kept for good). */
		const PANEL_BOX_KEY = "dsh-s-m-c-center.panel.box";
		/** Whether the window is open (sessionStorage: survives our reload, not a new tab). */
		const PANEL_OPEN_KEY = "dsh-s-m-c-center.panel.open";
		/** Smallest size the window may be dragged down to. */
		const MIN_W = 260;
		const MIN_H = 150;
		/** One poll period while the window is open and its tab is visible. */
		const POLL_MS = 1e3;
		/** Ceiling for the poll's failure backoff. */
		const MAX_BACKOFF_MS = 3e4;
		/** Teardown for the one live window, if there is one. */
		let activeDispose;
		/**
		* The entry button that opened the window.
		*
		* Kept in module scope rather than per-window because the entry can be
		* remounted by the shell while the window stays up.
		*/
		let activeAnchor;
		/** Subscribers to "the window opened or closed" (the sidebar entry reads it). */
		const listeners = /* @__PURE__ */ new Set();
		/** Subscribe to the window's open state. @returns the unsubscribe function. */
		function subscribePanel(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		}
		/** Announce an open/close so the entry can redraw its own affordance. */
		function notifyPanel() {
			for (const listener of listeners) listener();
		}
		/**
		* Whether a window is showing.
		*
		* Read from the DOM rather than mirrored in a variable: the window can be torn
		* down from places React never sees (the plugin unloading), and a stale flag
		* would leave the entry claiming it is open.
		* @returns true when the panel element is in the document.
		*/
		function isPanelOpen() {
			return document.getElementById(PANEL_ID) !== null;
		}
		/** Close the window if one is open. Safe to call when none is. */
		function closePanel() {
			activeDispose?.();
		}
		/** One fetch round trip with the same error shape as the settings client. */
		async function api$1(method, path, payload) {
			const response = await fetch(path, payload === void 0 ? { method } : {
				method,
				headers: { "content-type": "application/json" },
				body: JSON.stringify(payload)
			});
			let body;
			try {
				body = await response.json();
			} catch {
				throw new Error(`HTTP ${response.status}`);
			}
			if (!response.ok || body.ok === false) throw new Error(String(body.error ?? `HTTP ${response.status}`));
			return body;
		}
		/** Remembered geometry, or null when the window has never been moved. */
		function readBox() {
			try {
				const raw = localStorage.getItem(PANEL_BOX_KEY);
				if (raw === null) return null;
				const box = JSON.parse(raw);
				const num = (v) => typeof v === "number" && isFinite(v) ? v : null;
				const left = num(box.left);
				const top = num(box.top);
				const width = num(box.width);
				const height = num(box.height);
				if (left === null || top === null || width === null || height === null) return null;
				return {
					left,
					top,
					width,
					height
				};
			} catch {
				return null;
			}
		}
		/** Persist the window's geometry (best effort — storage can be unavailable). */
		function writeBox(box) {
			try {
				localStorage.setItem(PANEL_BOX_KEY, JSON.stringify(box));
			} catch {}
		}
		/** Whether the window should come back on its own after our reload. */
		function readOpenFlag() {
			try {
				return sessionStorage.getItem(PANEL_OPEN_KEY) === "1";
			} catch {
				return false;
			}
		}
		/** Record the window's open state for the next reload, or forget it. */
		function writeOpenFlag(open) {
			try {
				if (open) sessionStorage.setItem(PANEL_OPEN_KEY, "1");
				else sessionStorage.removeItem(PANEL_OPEN_KEY);
			} catch {}
		}
		/** Pin artwork, path-for-path from the shell's IconPin{Outline,Fill}Regular. */
		const PIN_HEAD = "M9.96976 1.70572L13.1554 3.93629L10.9019 8.12317L11.5158 11.605L10.7192 12.7427L2.52767 7.00693L3.3243 5.86922L6.80612 5.25528L9.96976 1.70572Z";
		const PIN_LEG = "M6.05285 9.47511C6.27284 9.16094 6.70586 9.08458 7.02003 9.30457C7.3342 9.52455 7.41055 9.95757 7.19057 10.2717L3.98587 14.4708L3.21223 13.9291L6.05285 9.47511Z";
		/** The pin glyph: outlined when loose, filled when set — the shell's convention. */
		function pinSvg(pinned) {
			return `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">${pinned ? `<path d="${PIN_HEAD}" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.4"/>` : `<path d="${PIN_HEAD}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.4"/>`}<path d="${PIN_LEG}" fill="currentColor"/></svg>`;
		}
		/** Inject the one-time stylesheet (theme variables + light fallbacks). */
		function ensureStyle() {
			if (document.getElementById(STYLE_ID) !== null) return;
			const style = document.createElement("style");
			style.id = STYLE_ID;
			style.textContent = `
/* Match the shell's own panel row (panelRow): same hover wash, same focus
   ring, and glyph size stepping 16 -> 18 in the rail. The row's static geometry
   lives inline in buildEntry; only state and icon sizing need rules here. */
[${ENTRY_ID}]:hover{background-color:var(--dsw-alias-interactive-bg-hover,#f0f1f3)}
[${ENTRY_ID}]:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d6bff));outline-offset:-2px}
[${ENTRY_ID}] svg{width:16px;height:16px}
/* Collapsed rail: the shell publishes data-sidebar-collapsed on the AppFrame
   root (only while collapsed) and lays controls out as 36x36 boxes with 12px
   rounding — match that so the icon-only entry reads like its neighbours. */
[data-sidebar-collapsed] [${ENTRY_ID}]{justify-content:center!important;width:36px!important;height:36px!important;min-height:36px!important;margin:0 auto!important;padding:0!important;border-inline:0!important;border-radius:12px!important}
[data-sidebar-collapsed] [${ENTRY_ID}] svg{width:18px;height:18px}
[data-sidebar-collapsed] [${ENTRY_ID}]>span:not(:first-child){display:none!important}
/* Default size matches the shell's other status window (dsh-perf-monitor) so the
   two read as siblings; drag and corner-resize still override it, and the
   clamps keep a resized window from growing past the viewport. */
.smc-fp{position:fixed;left:280px;top:80px;width:330px;height:500px;
  max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);
  min-width:${MIN_W}px;min-height:${MIN_H}px;z-index:${PANEL_Z};
  display:flex;flex-direction:column;background:var(--dsw-alias-bg-base,#fdfdfd);color:var(--dsw-alias-label-primary,#1f2328);
  border:1px solid var(--dsw-alias-border-l1,#e2e5ea);border-radius:12px;box-shadow:0 12px 40px rgba(8,10,16,.18);
  font-size:13px;overflow:hidden;resize:both}
.smc-fp-head{display:flex;align-items:center;gap:6px;padding:8px 10px 8px 12px;border-bottom:1px solid var(--dsw-alias-border-l2,#eceef1);
  cursor:grab;user-select:none;touch-action:none}
.smc-fp-head.smc-dragging{cursor:grabbing}
.smc-fp-head b{flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Head buttons share one box so the pin and the close cannot squeeze each other. */
.smc-fp-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;
  border:none;border-radius:6px;background:transparent;color:inherit;cursor:pointer;opacity:.7;line-height:1}
.smc-fp-icon:hover{opacity:1;background:var(--dsw-alias-interactive-bg-hover,#f0f1f3)}
.smc-fp-icon[aria-pressed="true"]{opacity:1}
.smc-fp-pin[aria-pressed="true"]{color:var(--dsw-alias-state-business-primary,#3b6fe0)}
.smc-fp-sub{padding:8px 12px 0;color:var(--dsw-alias-label-tertiary,#8a8f98);font-size:12px}
.smc-fp-sub .t{color:inherit;font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.smc-fp-body{overflow:auto;padding:8px 12px 12px;flex:1}
/* Status strip: the mode in words, plus the one mode-changing action. */
.smc-fp-status{display:flex;align-items:center;gap:8px;padding:2px 0 8px}
.smc-fp-state{flex:1;min-width:0;color:var(--dsw-alias-label-tertiary,#8a8f98);font-size:12px}
.smc-fp-linkbtn{flex:none;border:none;background:transparent;color:var(--dsw-alias-state-business-primary,#3b6fe0);
  font:inherit;font-size:12px;padding:2px 4px;border-radius:4px;cursor:pointer}
.smc-fp-linkbtn:hover{background:var(--dsw-alias-interactive-bg-hover,#f0f1f3)}
.smc-fp-linkbtn:disabled{opacity:.5;cursor:default}
.smc-fp-count{padding:0 0 6px;color:var(--dsw-alias-label-tertiary,#8a8f98);font-size:12px}
/* One row is one control: the label wraps the box, so name and description are
   part of the hit target. Height is deliberate — a list you click should not
   need a steady hand. */
.smc-fp-row{display:flex;align-items:flex-start;gap:9px;padding:8px 6px;margin:0 -6px;
  border-radius:6px;cursor:pointer;border-bottom:1px solid var(--dsw-alias-border-l2,#f1f2f4)}
.smc-fp-row:hover{background:var(--dsw-alias-interactive-bg-hover,#f5f6f8)}
.smc-fp-row:last-child{border-bottom:none}
.smc-fp-row input{margin:2px 0 0;flex:none;width:15px;height:15px;cursor:pointer;accent-color:var(--dsw-alias-state-business-primary,#3b6fe0)}
.smc-fp-row .t{flex:1;min-width:0}
.smc-fp-row .t .n{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.smc-fp-row .t .d{color:var(--dsw-alias-label-tertiary,#8a8f98);font-size:12px;line-height:1.45;
  margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* On rows read as on: the name stays the strongest thing in the row. */
.smc-fp-on .t .n{color:var(--dsw-alias-state-business-primary,#3b6fe0)}
.smc-fp-note{color:var(--dsw-alias-label-tertiary,#8a8f98);font-size:12px;padding:4px 2px}
.smc-fp-err{color:var(--dsw-alias-state-error-primary,#d1242f);font-size:12px;padding:4px 2px}
`;
			document.head.appendChild(style);
		}
		/** The conversation the user is looking at, read from the dsh client's own state. */
		function currentConversation() {
			let id;
			try {
				const raw = localStorage.getItem(SESSION_STORAGE_KEY);
				if (raw !== null) {
					const parsed = JSON.parse(raw);
					if (typeof parsed?.sessionId === "string" && parsed.sessionId !== "") id = parsed.sessionId;
				}
			} catch {}
			const full = document.title;
			const at = full.lastIndexOf(TITLE_SEPARATOR);
			const title = at > 0 ? full.slice(0, at) : "";
			return {
				id,
				title
			};
		}
		/**
		* One toggle round trip against the live routes.
		*
		* No cwd: every selection lives in one relay table on the host, keyed by
		* session id, so this window and the settings page read the same document.
		*/
		async function toggleSkill(sessionId, slug) {
			return (await api$1("POST", SMC_API.contextsToggle, {
				sessionId,
				slug
			})).selection;
		}
		/** Drop this conversation's own selection so it follows the default again. */
		async function resetSelection(sessionId) {
			return (await api$1("POST", SMC_API.contextsReset, { sessionId })).selection.selected;
		}
		/**
		* Own the window's client-side lifetime: its stylesheet, and the window.
		*
		* One disposer for both because they are one feature — the stylesheet has no
		* business outliving the plugin, and the window has to come down when it does.
		* @returns the teardown to hand to `ctx.effect`.
		*/
		function mountConversationPanel() {
			ensureStyle();
			return () => {
				closePanel();
				document.getElementById(STYLE_ID)?.remove();
			};
		}
		/**
		* Open the conversation-skills window, anchored to the sidebar entry.
		* @param anchor - the entry button, used for first placement and excluded from
		*                 outside-pointer dismissal.
		* @param t - the translator, so every string in the window follows the locale.
		*/
		function openPanel(anchor, t) {
			if (document.getElementById(PANEL_ID) !== null) {
				activeAnchor = anchor;
				notifyPanel();
				return;
			}
			ensureStyle();
			activeAnchor = anchor;
			let sessionId;
			const saved = readBox();
			const panel = document.createElement("div");
			panel.id = PANEL_ID;
			panel.className = "smc-fp";
			if (saved !== null) {
				panel.style.width = `${saved.width}px`;
				panel.style.height = `${saved.height}px`;
			}
			const head = document.createElement("div");
			head.className = "smc-fp-head";
			const title = document.createElement("b");
			title.textContent = t("panelTitle");
			/** Pin state: suspends dismissal only — dragging and resizing stay untouched. */
			let pinned = false;
			const pin = document.createElement("button");
			pin.type = "button";
			pin.className = "smc-fp-icon smc-fp-pin";
			const syncPin = () => {
				pin.innerHTML = pinSvg(pinned);
				pin.setAttribute("aria-pressed", pinned ? "true" : "false");
				const label = pinned ? t("panelUnpin") : t("panelPin");
				pin.setAttribute("aria-label", label);
				pin.title = label;
			};
			syncPin();
			pin.addEventListener("click", () => {
				pinned = !pinned;
				syncPin();
			});
			const close = document.createElement("button");
			close.type = "button";
			close.className = "smc-fp-icon";
			close.textContent = "✕";
			close.setAttribute("aria-label", t("panelClose"));
			close.title = t("panelClose");
			head.append(title, pin, close);
			const sub = document.createElement("div");
			sub.className = "smc-fp-sub";
			const subTitle = document.createElement("div");
			subTitle.className = "t";
			sub.append(subTitle);
			const bodyEl = document.createElement("div");
			bodyEl.className = "smc-fp-body";
			panel.append(head, sub, bodyEl);
			document.body.appendChild(panel);
			writeOpenFlag(true);
			notifyPanel();
			/** Where the window currently sits, in viewport coordinates. */
			const boxOf = () => {
				const r = panel.getBoundingClientRect();
				return {
					left: r.left,
					top: r.top,
					width: r.width,
					height: r.height
				};
			};
			let persistTimer;
			let settled = null;
			const persist = () => {
				writeBox(boxOf());
			};
			const schedulePersist = () => {
				if (persistTimer !== void 0) return;
				persistTimer = window.setTimeout(() => {
					persistTimer = void 0;
					persist();
				}, 150);
			};
			const resizeObserver = new ResizeObserver(() => {
				const r = panel.getBoundingClientRect();
				if (settled === null) {
					settled = {
						width: r.width,
						height: r.height
					};
					return;
				}
				if (Math.abs(r.width - settled.width) < 1 && Math.abs(r.height - settled.height) < 1) return;
				settled = {
					width: r.width,
					height: r.height
				};
				schedulePersist();
			});
			/** The listeners a drag installed, so closing mid-drag cannot strand them. */
			let dragCleanup;
			let closed = false;
			let timer;
			let rafId;
			/**
			* Tear the window down completely.
			*
			* Everything it installed has to come off here, or a closed window keeps
			* polling, keeps listening on `document`, and keeps a drag alive across a
			* sidebar re-render:
			*   - the self-rescheduling poll timer
			*   - the pending geometry-persist timeout (which would otherwise measure a
			*     detached rect and write a bogus box to storage)
			*   - the boot placement frame
			*   - the outside-pointerdown and visibilitychange listeners
			*   - the ResizeObserver
			*   - a drag's window mousemove/mouseup, when the window closes mid-drag and
			*     the mouseup that would have removed them never arrives
			*/
			const dispose = () => {
				if (closed) return;
				closed = true;
				if (timer !== void 0) {
					clearTimeout(timer);
					timer = void 0;
				}
				if (persistTimer !== void 0) {
					clearTimeout(persistTimer);
					persistTimer = void 0;
				}
				if (rafId !== void 0) {
					cancelAnimationFrame(rafId);
					rafId = void 0;
				}
				dragCleanup?.();
				dragCleanup = void 0;
				resizeObserver.disconnect();
				document.removeEventListener("pointerdown", onPointerDown);
				document.removeEventListener("visibilitychange", onVisibility);
				writeOpenFlag(false);
				panel.remove();
				if (activeDispose === dispose) {
					activeDispose = void 0;
					activeAnchor = void 0;
				}
				notifyPanel();
			};
			activeDispose = dispose;
			close.addEventListener("click", () => {
				dispose();
			});
			const onPointerDown = (event) => {
				if (pinned) return;
				const target = event.target;
				if (!(target instanceof Node)) return;
				if (panel.contains(target)) return;
				if (activeAnchor?.contains(target) === true) return;
				dispose();
			};
			document.addEventListener("pointerdown", onPointerDown);
			head.addEventListener("mousedown", (event) => {
				if (event.target.closest("button") !== null) return;
				event.preventDefault();
				const start = boxOf();
				const fromX = event.clientX;
				const fromY = event.clientY;
				head.classList.add("smc-dragging");
				const move = (e) => {
					const left = Math.min(Math.max(start.left + e.clientX - fromX, -start.width + 120), window.innerWidth - 40);
					const top = Math.min(Math.max(start.top + e.clientY - fromY, 0), window.innerHeight - 24);
					panel.style.left = `${Math.round(left)}px`;
					panel.style.top = `${Math.round(top)}px`;
				};
				const up = () => {
					dragCleanup?.();
					dragCleanup = void 0;
					persist();
				};
				dragCleanup = () => {
					window.removeEventListener("mousemove", move);
					window.removeEventListener("mouseup", up);
					head.classList.remove("smc-dragging");
				};
				window.addEventListener("mousemove", move);
				window.addEventListener("mouseup", up);
			});
			const entryRect = anchor.getBoundingClientRect();
			panel.style.visibility = "hidden";
			rafId = requestAnimationFrame(() => {
				rafId = void 0;
				const panelRect = panel.getBoundingClientRect();
				let left;
				let top;
				if (saved !== null) {
					left = Math.min(Math.max(saved.left, -panelRect.width + 120), Math.max(0, window.innerWidth - 40));
					top = Math.min(Math.max(saved.top, 0), Math.max(0, window.innerHeight - 24));
				} else {
					left = entryRect.right + 12;
					if (left + panelRect.width > window.innerWidth - 8) left = Math.max(8, entryRect.left - panelRect.width - 12);
					top = Math.min(Math.max(entryRect.top - 4, 8), Math.max(8, window.innerHeight - panelRect.height - 8));
				}
				panel.style.left = `${Math.round(left)}px`;
				panel.style.top = `${Math.round(top)}px`;
				panel.style.visibility = "";
				resizeObserver.observe(panel);
			});
			const note = (text, isError = false) => {
				const el = document.createElement("div");
				el.className = isError ? "smc-fp-err" : "smc-fp-note";
				el.textContent = text;
				bodyEl.appendChild(el);
			};
			const render = (view) => {
				bodyEl.textContent = "";
				if (view.error !== null) {
					note(view.error, true);
					return;
				}
				if (sessionId === void 0) {
					note(t("panelNoSession"));
					return;
				}
				const picked = new Set(view.selected);
				const head = document.createElement("div");
				head.className = "smc-fp-status";
				const state = document.createElement("span");
				state.className = "smc-fp-state";
				state.textContent = view.configured ? t("panelConfigured") : t("panelInherited");
				if (view.table !== "") head.title = view.table;
				head.append(state);
				if (view.configured) {
					const reset = document.createElement("button");
					reset.type = "button";
					reset.className = "smc-fp-linkbtn";
					reset.textContent = t("panelReset");
					reset.title = t("panelResetTitle");
					reset.addEventListener("click", () => {
						const target = sessionId;
						if (target === void 0) return;
						reset.disabled = true;
						pendingWrites += 1;
						resetSelection(target).catch((e) => {
							note(errorText(e), true);
							reset.disabled = false;
						}).finally(() => {
							pendingWrites -= 1;
							lastPrint = null;
							kick();
						});
					});
					head.append(reset);
				}
				bodyEl.appendChild(head);
				if (view.rows.length === 0) {
					note(t("panelEmpty"));
					note(t("panelEmptyHint"));
					return;
				}
				const count = document.createElement("div");
				count.className = "smc-fp-count";
				count.textContent = format(t("panelOnCount"), {
					n: picked.size,
					total: view.rows.length
				});
				bodyEl.appendChild(count);
				for (const row of view.rows) {
					const line = document.createElement("label");
					line.className = picked.has(row.slug) ? "smc-fp-row smc-fp-on" : "smc-fp-row";
					const box = document.createElement("input");
					box.type = "checkbox";
					box.checked = picked.has(row.slug);
					const text = document.createElement("div");
					text.className = "t";
					const nameEl = document.createElement("div");
					nameEl.className = "n";
					nameEl.textContent = row.name;
					const descEl = document.createElement("div");
					descEl.className = "d";
					descEl.textContent = row.description;
					text.append(nameEl);
					if (row.description !== "") text.append(descEl);
					line.append(box, text);
					box.addEventListener("change", () => {
						const target = sessionId;
						if (target === void 0) return;
						box.disabled = true;
						line.classList.toggle("smc-fp-on", box.checked);
						pendingWrites += 1;
						toggleSkill(target, row.slug).then((selection) => {
							picked.clear();
							for (const slug of selection.selected) picked.add(slug);
							box.checked = picked.has(row.slug);
							box.disabled = false;
							if (!box.checked) line.classList.remove("smc-fp-on");
						}).catch((e) => {
							note(errorText(e), true);
							box.checked = picked.has(row.slug);
							box.disabled = false;
							line.classList.toggle("smc-fp-on", box.checked);
						}).finally(() => {
							pendingWrites -= 1;
							lastPrint = null;
							kick();
						});
					});
					bodyEl.appendChild(line);
				}
			};
			/** Fingerprint of the last *drawn* view; null forces the next round to draw. */
			let lastPrint = null;
			/** Writes in flight; while any is, a round would stamp over the user's click. */
			let pendingWrites = 0;
			let inFlight = false;
			let failures = 0;
			let delay = POLL_MS;
			const schedule = () => {
				if (closed) return;
				timer = window.setTimeout(() => {
					tick();
				}, delay);
			};
			/**
			* Poll right now instead of waiting out the period.
			*
			* Immediate on purpose: the two callers both mean "something just happened,
			* reconcile" — a write that settled, or a tab that came back — and making them
			* wait a second would show the user a stale window for no reason. A round
			* already in flight makes this a no-op, so the two cannot stack.
			*/
			const kick = () => {
				if (closed) return;
				if (timer !== void 0) {
					clearTimeout(timer);
					timer = void 0;
				}
				delay = POLL_MS;
				tick();
			};
			/**
			* Read the page and the Host, and fold both into one normalised view.
			*
			* A failed round comes back as a view carrying the message, so the caller
			* does not have to special-case it.
			*/
			const fetchView = async () => {
				const conversation = currentConversation();
				sessionId = conversation.id;
				if (conversation.id === void 0) return {
					sessionId: void 0,
					title: conversation.title,
					rows: [],
					selected: [],
					configured: false,
					table: "",
					error: null
				};
				try {
					const [skillBody, selectionBody] = await Promise.all([api$1("GET", SMC_API.skills), api$1("POST", SMC_API.contextsGet, { sessionId: conversation.id })]);
					const rows = sortedRows(skillBody.items.filter((s) => s.level === "user" && s.linked === true && typeof s.slug === "string" && s.slug !== "").map((s) => ({
						name: s.name,
						slug: s.slug ?? "",
						description: s.description
					})));
					return {
						sessionId: conversation.id,
						title: conversation.title,
						rows,
						selected: selectionBody.selection.selected,
						configured: selectionBody.selection.configured === true,
						table: selectionBody.table,
						error: null
					};
				} catch (e) {
					return {
						sessionId: conversation.id,
						title: conversation.title,
						rows: [],
						selected: [],
						configured: false,
						table: "",
						error: errorText(e)
					};
				}
			};
			/** Redraw only when the fingerprint moved; the caption is cheap and idempotent. */
			const applyView = (view) => {
				const caption = view.sessionId === void 0 ? t("panelNewConversation") : view.title !== "" ? view.title : t("panelCurrentConversation");
				if (subTitle.textContent !== caption) subTitle.textContent = caption;
				const print = fingerprintOf(view);
				if (print === lastPrint) return;
				lastPrint = print;
				render(view);
			};
			/**
			* One round: read the page, fetch, compare, maybe redraw, reschedule.
			*
			* The three early-outs are deliberate:
			*  - a write in flight: drawing now would stamp the Host's older selection
			*    over the box the user just clicked. Skipping a second is invisible, and
			*    the settled request clears the fingerprint so the next round reconciles.
			*  - a hidden tab: no traffic while nobody is looking; `visibilitychange`
			*    polls once immediately on return so the window is never stale.
			*  - an overlapping round: the visibility kick cannot stack on top of a round
			*    that is still awaiting its response.
			*/
			const tick = async () => {
				if (closed) return;
				if (pendingWrites > 0 || document.hidden || inFlight) {
					delay = POLL_MS;
					schedule();
					return;
				}
				inFlight = true;
				const view = await fetchView();
				inFlight = false;
				if (closed) return;
				if (view.error !== null) {
					failures += 1;
					delay = Math.min(POLL_MS * 2 ** failures, MAX_BACKOFF_MS);
				} else {
					failures = 0;
					delay = POLL_MS;
				}
				applyView(view);
				schedule();
			};
			/** A tab coming back polls at once instead of waiting out the period. */
			const onVisibility = () => {
				if (closed || document.hidden) return;
				kick();
			};
			document.addEventListener("visibilitychange", onVisibility);
			bodyEl.textContent = t("loading");
			tick();
		}
		/** Host sprite symbol: the `skill-outline` artwork the shell's own rows are drawn from. */
		const GLYPH_SYMBOL = "dsw-icon-skill-outline-regular";
		/**
		* Hand-drawn stand-in for a document without the sprite (older shell, or
		* ui-theme not mounted yet). Kept at the same 1px weight so it still sits in
		* the set rather than looking bolder than its neighbours.
		*/
		const GLYPH_FALLBACK = "<svg width=\"16\" height=\"16\" viewBox=\"0 0 16 16\" fill=\"none\" aria-hidden=\"true\"><path d=\"M3 2h7l3 3v9H3z\" stroke=\"currentColor\" stroke-width=\"1\" fill=\"none\"/><path d=\"M6 8h4M6 11h4\" stroke=\"currentColor\" stroke-width=\"1\"/></svg>";
		/**
		* The entry's glyph.
		*
		* Prefers the host's own sprite symbol — `skill-outline` is drawn by the same
		* artwork set as 插件 / 自动化任务, down to the 1px regular weight — so this
		* row reads as a member of that list instead of carrying its own drawing.
		* Falls back to the hand-drawn document only when the sprite is absent.
		* @returns the SVG markup for the icon slot.
		*/
		function entryGlyph() {
			if (document.getElementById(GLYPH_SYMBOL) !== null) return `<svg width="16" height="16" aria-hidden="true"><use href="#${GLYPH_SYMBOL}"/></svg>`;
			return GLYPH_FALLBACK;
		}
		/**
		* Build the sidebar entry: icon plus the window's title.
		* @param label - already localised; used for the visible text and both a11y names.
		* @param onClick - toggle. The caller owns the open/close decision.
		* @returns the button, styled to sit in the sidebar's own row rhythm.
		*/
		function buildEntry(label, onClick) {
			const button = document.createElement("button");
			button.type = "button";
			button.setAttribute(ENTRY_ID, "");
			button.setAttribute("aria-label", label);
			button.title = label;
			button.style.cssText = [
				"display:flex",
				"align-items:center",
				"gap:var(--dsh-sidebar-label-gap,6px)",
				"box-sizing:border-box",
				"width:100%",
				"margin:0",
				"min-height:32px",
				"padding:5px calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px))",
				"border:none",
				"border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent",
				"border-radius:var(--dsw-radius-md,8px)",
				"background:transparent",
				"background-clip:padding-box",
				"color:inherit",
				"font:inherit",
				"line-height:22px",
				"text-align:left",
				"cursor:pointer"
			].join(";");
			const icon = document.createElement("span");
			icon.style.display = "flex";
			icon.innerHTML = entryGlyph();
			const text = document.createElement("span");
			text.textContent = label;
			button.append(icon, text);
			button.addEventListener("click", onClick);
			return button;
		}
		/**
		* Place the entry directly under the New Session button.
		*
		* The button is found by the CSS-module class that keeps the original word
		* (`newSession` survives hashing), with the localised aria-label as the backup;
		* the brand button carries the same label, so the class is tried first. The
		* column is matched by the `sidebarCol` fragment or the declared slot mark —
		* the old `data-pane="sidebar"` no longer exists in the shell.
		* @param entry - the row to place.
		* @returns whether the entry now sits directly after New Session.
		*/
		function placeEntry(entry) {
			const column = document.querySelector("[data-slot=\"sidebar\"], [class*=\"sidebarCol\"]");
			if (column === null) return false;
			const buttons = Array.from(column.querySelectorAll("button"));
			const newSession = buttons.find((b) => /newSession/i.test(b.className)) ?? buttons.find((b) => {
				const label = b.getAttribute("aria-label") ?? "";
				return (label === "新建会话" || label === "New session") && !/brand/i.test(b.className);
			});
			if (newSession === void 0) return false;
			const anchor = newSession.closest("[class*=\"newSessionRow\"]") ?? newSession;
			if (entry.parentElement === anchor.parentElement && entry.previousElementSibling === anchor) return true;
			anchor.after(entry);
			return true;
		}
		/**
		* Mount the entry under New Session, and keep it there.
		*
		* The sidebar is the shell's tree and it re-renders: a node inserted into it
		* can be evicted. Placement is therefore re-asserted on mutations, but only
		* placement — the window, its geometry and any drag in progress are untouched,
		* so a re-render never costs the user their position.
		*
		* Two observers, because they watch different things: one on the column for
		* re-renders that keep us mounted, one on the document for the case where the
		* shell replaced the whole column and dropped us. Watching only the document
		* would fire on every streamed token in the message column.
		* @param ctx - client root context; owns the effect's lifetime.
		* @param t - translator, captured for the click handler.
		*/
		function mountSidebarEntry(ctx, t) {
			try {
				ctx.effect(() => {
					ensureStyle();
					const entry = buildEntry(t("panelTitle"), () => {
						if (isPanelOpen()) closePanel();
						else openPanel(entry, t);
					});
					document.body.appendChild(entry);
					/** Mirror the window's state onto the button, whoever opened or closed it. */
					const sync = () => {
						const open = isPanelOpen();
						entry.setAttribute("aria-expanded", open ? "true" : "false");
						if (open) entry.setAttribute("data-active", "");
						else entry.removeAttribute("data-active");
					};
					const unsubscribe = subscribePanel(sync);
					const openOnBoot = readOpenFlag();
					let bootOpened = false;
					const openIfPending = () => {
						if (!openOnBoot || bootOpened) return;
						bootOpened = true;
						openPanel(entry, t);
					};
					let column = null;
					const columnObserver = new MutationObserver(() => {
						place();
					});
					/** Re-point the column observer and re-assert placement. */
					function place() {
						const target = document.querySelector("[data-slot=\"sidebar\"], [class*=\"sidebarCol\"]");
						if (target === null) return false;
						if (target !== column) {
							columnObserver.disconnect();
							columnObserver.observe(target, {
								childList: true,
								subtree: true
							});
							column = target;
						}
						return placeEntry(entry);
					}
					let placed = place();
					sync();
					if (placed) openIfPending();
					const rootObserver = new MutationObserver(() => {
						if (placed && entry.isConnected) return;
						placed = place();
						if (placed) openIfPending();
					});
					rootObserver.observe(document.body, {
						childList: true,
						subtree: true
					});
					return () => {
						rootObserver.disconnect();
						columnObserver.disconnect();
						unsubscribe();
						entry.remove();
					};
				}, "dsh-s-m-c-center: sidebar entry");
			} catch (error) {
				console.warn("[dsh-s-m-c-center] sidebar mount failed:", error);
			}
		}
		//#endregion
		//#region src/client/shared/locales.ts
		/** Simplified Chinese dictionary (the key-set source of truth). */
		const zh = {
			title: "工具管理",
			description: "决定 AI 能用哪些技能和工具。",
			expand: "展开",
			collapse: "收起",
			notExposed: "当前部署未向此客户端提供该插件的设置命名空间。",
			readOnly: "设置文档为只读，无法保存更改。",
			unsaved: "未保存",
			discard: "放弃更改",
			save: "保存",
			saving: "保存中…",
			saveFailed: "保存未成功，请重试。",
			inherit: "继承",
			overridden: "已覆盖",
			reset: "重置",
			invalid: "输入无效",
			enabled: "启用插件",
			enabledHint: "关闭后，路由与 MCP 连接会全部停止。",
			announce: "向 Agent 公告",
			announceHint: "在系统提示中向每个 Agent 说明本插件的存在与能力。",
			on: "开",
			off: "关",
			tabSkills: "技能",
			tabMcp: "MCP 服务",
			tabCli: "CLI 工具",
			tabGuide: "使用说明",
			panelMcp: "MCP 服务器",
			panelCli: "本地 CLI 工具",
			panelUninstall: "卸载准备",
			panelGuide: "使用说明",
			guideIntro: "三类工具各有一页可操作。下面说明每类工具上各个开关会做什么；页面最下方是卸载前的准备步骤。",
			guideSkillsH: "技能",
			guideStoreH: "启用与不启用",
			guideStoreP: "技能行上的开关决定 AI 能不能看到它。",
			guideStoreA: "打开：AI 立刻能用",
			guideStoreB: "关闭：AI 完全看不到，文件原样留着",
			guideStoreC: "两种情况都不改写 SKILL.md",
			guideEnableH: "迁移入库",
			guideEnableP: "把散落在技能目录里的技能收进统一储存库，正本只有一份。随时可以在下方「卸载准备」里撤销。",
			guideSessionH: "会话默认",
			guideSessionP: "决定每个新对话一开始带哪些技能。单个对话的增减在左栏「会话技能」小窗里，或者让 AI 自己在对话中调整。",
			guideSessionA: "没勾的技能，AI 在对话里加载不了",
			guideSessionB: "「/技能名」手势不受影响",
			guideMcpH: "MCP 服务",
			guideConnectH: "开与关",
			guideConnectP: "开关直接连上或断开服务器，工具以 mcp__<服务器>__<工具> 的名字交给 AI。连接失败时，那一行会显示原因。",
			guideArchiveH: "删除",
			guideArchiveP: "删除的是这份定义，服务器上的程序不受影响。",
			guideCliH: "CLI 工具",
			guideDiscoverH: "公告与隐藏",
			guideDiscoverP: "CLI 由系统安装，这里启停不了它。开关只决定要不要把它写进给 AI 的说明里。",
			guideDiscoverA: "随技能装来的 CLI 建议保持隐藏——它们主要供所属技能自己调用",
			guideDiscoverB: "「探测」可以看它是否安装、版本、是否该更新",
			guideDataH: "数据放在哪里",
			guideDataP: "全部数据都在一个目录里，卸载插件不会动它。",
			guideDataA: "技能正本、MCP 定义、CLI 登记表都在其中",
			guideDataB: "密码与环境变量是明文，文件权限需要自己保证",
			sourceSystem: "系统 CLI",
			cliVirtualTitle: "关于本列表",
			cliVirtualHint: "这里自动发现技能自带的 CLI（scripts/run-cli），也可在下方登记系统命令；每一行都可删除或设为「隐藏」。本行只是说明，可随时删除。",
			skillList: "技能列表",
			groupRegistered: "已登记",
			groupProvided: "原生技能（dsh 自带）",
			providedHint: "由 dsh 自身提供，正文在安装包里，不归本插件管理：不能联接、迁移或删除，始终可供模型加载。另有少数技能按 Agent 预设挂载，不在全局清单里，因此这里列不全，但它们同样可以加载。",
			providedNotModel: "不对模型开放",
			registerSkill: "从文件夹添加技能",
			registerHint: "只记录位置，不复制文件。",
			contextHint: "新对话默认带上哪些技能。",
			refreshRegistry: "溯源刷新",
			registerSelected: "登记选中 ({n})",
			newServer: "新建 / 编辑服务器",
			registerCli: "登记系统 CLI",
			modeForm: "表单",
			modeJson: "JSON",
			refresh: "刷新",
			edit: "编辑",
			delete: "删除",
			confirmDelete: "再次点击确认删除",
			add: "添加",
			testConnect: "测试连接",
			testing: "测试中…",
			loading: "加载中…",
			chooseFolder: "选择文件夹",
			scanDir: "扫描目录",
			scanning: "扫描中…",
			rollback: "撤销迁移",
			rollingBack: "撤销中…",
			probe: "探测",
			probing: "探测中…",
			details: "详情",
			announceTitle: "向 AI 公告",
			announceReading: "读取中…",
			announceOnState: "已开启",
			announceOffState: "已关闭",
			announceOnNote: "开启后，插件会在每个智能体的系统提示中声明自身能力（技能 / MCP / CLI 管理）。",
			announceOffNote: "开启后，插件会在每个智能体的系统提示里说明自己管着哪些技能、MCP 和 CLI；关闭后 AI 完全不知道有这个插件。",
			persistA: "设置持久化在",
			persistB: "文件里，位于",
			persistC: "；切换即时生效，无需重启。",
			pluginDisabled: "插件已禁用：路由与 MCP 连接、CLI 探测均已停止，重新启用后刷新即可恢复。",
			stConnecting: "连接中",
			stRunning: "运行中",
			stFailed: "失败",
			stStopped: "已停止",
			stInstalled: "已安装",
			stNotFound: "未找到",
			stNotConnected: "未连接",
			suffixArchived: " （已归档）",
			suffixHidden: " （已隐藏）",
			suffixUntracked: " （⚠ 无记录联接）",
			suffixMissing: " （⚠ 正本已失效）",
			suffixIllegal: " （非法技能）",
			noteIllegal: "这个目录不符合常规技能格式：里面既没有 SKILL.md 也没有 DESCRIPTION.md，所以不是技能、无法加载。dsh 同样不会看到它里面的任何技能——它只是被列出来，让你知道技能根目录里有这么一项。要让它变成技能，补一个合格的 SKILL.md 即可；不然就把它移出技能根目录。",
			suffixOversize: " （超过 10G 上限）",
			suffixDir: " (目录)",
			suffixFile: " (文件)",
			badgeArchive: "归档库",
			badgeActive: "已启用",
			badgeSkill: "Skill",
			cliAdvertised: "公告",
			cliHidden: "隐藏",
			cliSkillSource: "技能 CLI",
			mcpTabManage: "管理",
			mcpTabCreate: "新建",
			activate: "启用中",
			archive: "已归档",
			btnLink: "联接",
			btnUnlink: "断开",
			btnMigrate: "迁移入库",
			btnUnregister: "取消登记",
			btnVerify: "验证",
			btnUntrackCli: "移除登记",
			confirmUntrackCli: "确认移除",
			btnDeleteLink: "删除联接",
			levelProject: "项目级",
			levelUser: "用户级",
			levelStore: "储存库级",
			emptySkills: "没有发现技能",
			emptySkillMatch: "没有匹配的技能",
			emptyMcp: "尚未配置任何 MCP 服务器",
			emptyMcpMatch: "没有匹配的服务器",
			emptyCli: "未发现 CLI 工具",
			emptyCliMatch: "没有匹配的 CLI",
			phSearchSkill: "搜索技能名称…",
			phSearchServer: "搜索服务器名称…",
			phSearchCli: "搜索 CLI 名称…",
			phRegisterDir: "目录路径（向下两层扫描 SKILL.md / DESCRIPTION.md，单技能上限 10G）",
			phCliName: "CLI 命令名，例如 gh",
			phCliCall: "调用名（可留空，默认同命令名）",
			phServerName: "例如 github",
			fieldName: "名称 name",
			fieldTransport: "传输 transport",
			fieldCommand: "命令 command",
			fieldArgs: "参数 args（每行一个）",
			fieldEnv: "环境变量 env（KEY=VALUE 每行一个）",
			fieldCwd: "工作目录 cwd",
			fieldUrl: "URL",
			fieldHeaders: "请求头 headers（KEY=VALUE 每行一个）",
			rowExists: "存在",
			rowPath: "路径",
			rowVersion: "版本",
			rowNeedUpdate: "需要更新",
			rowApiKey: "API Key",
			rowKeyError: "Key 错误",
			yesUpdateRecommended: "是（建议 update）",
			no: "否",
			configured: "已配置",
			msgEnterCliName: "请输入 CLI 命令名",
			msgJsonFailed: "JSON 解析失败：{error}",
			msgSaved: "已保存 {name}",
			msgConnectOk: "连接成功",
			msgConnectFailed: "连接失败：{error}",
			msgActivated: "已激活 {name}",
			msgArchived: "已归档 {name}",
			msgRollbackOk: "已撤销迁移，恢复 {moved} 个技能到原位置",
			msgRollbackPartial: "恢复 {moved} 个技能，{failed} 个失败",
			msgEnterDir: "请输入目录路径",
			msgPickerUnavailable: "当前环境没有系统文件夹选择框（远端 / Linux 服务端）—— 请直接把目录路径粘贴到左侧输入框",
			msgNoImportable: "未发现可登记的技能",
			msgSelectFirst: "请先勾选要登记的技能",
			msgRegistered: "已登记 {n} 个技能",
			msgVerifyTracked: "联接有效（有账本记录）→ ",
			msgVerifyUntracked: "联接有效（无账本记录）→ ",
			msgRefreshOk: "溯源刷新完成：{n} 条记录均存在",
			msgRefreshMissing: "溯源刷新：{n} 条记录的正本已失效 → ",
			msgRefreshPruned: "已清理 {n} 条无对应行的孤条记录。",
			listCount: "共 {n} 个",
			contextTitle: "会话默认",
			contextNote: "新对话默认带上哪些技能。单个对话可在左栏「会话技能」里另行增删。",
			contextCount: "默认 {n} 项",
			contextNoCandidates: "还没有已联接的技能",
			contextTableNote: "存于 {path}",
			msgContextApplied: "已保存，本会话共注入 {n} 个技能（{state}）",
			msgContextLive: "已即时生效",
			msgContextSaved: "会话未运行，下次启动生效",
			detailWhenToUse: "何时使用",
			helpToggle: "/help 帮助文本",
			cliSkillPrefix: "技能",
			uninstallIntro: "准备卸载本插件时，先在这里把托管的数据归还回系统默认位置，再手动删除储存库目录。",
			uninstallSkillsTitle: "技能迁移",
			uninstallSkillsNote: "储存库里有技能时，「撤销迁移」把它们移回原始位置、联接一并移除，agent 看到的技能与迁移前完全一致；储存库空着而 skills 目录里还有技能时，按钮变为「迁移」，可随时把技能重新收进储存库。",
			uninstallMcpTitle: "MCP 注入",
			uninstallMcpNote: "「MCP 全部注入」把归档的服务器一次性移回 mcp.json 并重新连接。此操作无需撤回：不需要的服务器随时可以在「MCP 服务」页单独停用或删除。",
			uninstallFilesTitle: "需要手动删除的文件",
			uninstallFilesNote: "插件卸载不会清理数据。移除插件后，请手动删除整个储存库目录；删除目录即包含以下全部内容：",
			uninstallFilesList: "skills/（技能正本）、settings.json（插件设置）、contexts.json（会话技能表）、mcp.json（激活的 MCP 服务器）、mcp-archive.json（归档的 MCP 服务器）、cli.json（CLI 登记表）",
			uninstallSettingsPath: "插件的全部配置（settings.json）也在 ~/.dsh/S-M-C/ 内，随储存库一并删除；~/.dsh/settings.yaml 里遗留的 dsh-s-m-c-center 旧配置块可以顺手删掉（0.1.7 起 dsh 还会把它归档为 settings.yaml.imported）。",
			starNoteA: "如果这个插件帮到了你，欢迎去 GitHub 给它",
			starNoteB: "——这是对独立开发最好的支持。",
			uninstallNothing: "储存库中没有技能、skills 目录也没有待迁移的技能，归档里也没有 MCP 服务器——无需任何操作。",
			migrateSkills: "迁移",
			migratingSkills: "迁移中…",
			restoreAllMcp: "MCP 全部注入",
			restoringMcp: "注入中…",
			msgMigrateDone: "已迁移 {moved} 个技能。",
			msgRestoreDone: "已注入 {restored} 个 MCP 服务器。",
			panelTitle: "会话技能",
			panelClose: "关闭",
			panelPin: "钉住：钉住后点击窗口外部不再自动关闭",
			panelUnpin: "取消钉住",
			panelNewConversation: "新会话（尚未开始对话）",
			panelCurrentConversation: "当前会话",
			panelConfigured: "已在用你自己的选择",
			panelInherited: "跟随全局默认",
			panelTable: "{path}",
			panelTableUnresolved: "",
			panelReset: "恢复默认",
			panelResetTitle: "放弃本会话的选择，改回跟随全局默认",
			panelEmpty: "还没有可选的技能",
			panelEmptyHint: "到「设置 → 工具管理」里添加",
			panelNoSession: "发一条消息后，这里会显示这个对话的技能",
			panelOnCount: "{n} / {total} 已启用",
			panelAllOff: "全部关闭",
			panelDetail: "说明"
		};
		/** English dictionary, checked complete against the zh key set. */
		const en = {
			title: "Tool Manager",
			description: "Choose which skills and tools the AI can use.",
			expand: "Show",
			collapse: "Hide",
			notExposed: "This deployment does not expose the plugin settings namespace to this client.",
			readOnly: "The settings document is read-only; changes cannot be saved.",
			unsaved: "Unsaved",
			discard: "Discard",
			save: "Save",
			saving: "Saving…",
			saveFailed: "The save did not land; please retry.",
			inherit: "Inherit",
			overridden: "Overridden",
			reset: "Reset",
			invalid: "Invalid",
			enabled: "Enable plugin",
			enabledHint: "When off, routes and MCP connections all stop.",
			announce: "Announce to agent",
			announceHint: "Describe this plugin and its capabilities in every agent system prompt.",
			on: "On",
			off: "Off",
			tabSkills: "Skills",
			tabMcp: "MCP servers",
			tabCli: "CLI tools",
			tabGuide: "Guide",
			panelMcp: "MCP servers",
			panelCli: "Local CLI tools",
			panelUninstall: "Uninstall preparation",
			panelGuide: "Guide",
			guideIntro: "Each of the three tool families has a page of its own. Below is what every switch on those pages does; the bottom of this page is the preparation for uninstalling.",
			guideSkillsH: "Skills",
			guideStoreH: "Enable and disable",
			guideStoreP: "The switch on a skill row decides whether the AI can see it.",
			guideStoreA: "On: the AI can use it right away",
			guideStoreB: "Off: the AI sees nothing; the files stay exactly as they are",
			guideStoreC: "Neither one rewrites SKILL.md",
			guideEnableH: "Move to store",
			guideEnableP: "Brings skills scattered across the skill directories into one store, so there is a single canonical copy. Undo it any time under Uninstall preparation below.",
			guideSessionH: "Session default",
			guideSessionP: "Decides which skills every new conversation starts with. For one conversation, add or remove in the sidebar's Conversation skills window, or let the AI adjust them itself.",
			guideSessionA: "A skill that is not ticked cannot be loaded in a conversation",
			guideSessionB: "The /skill-name gesture is unaffected",
			guideMcpH: "MCP servers",
			guideConnectH: "On and off",
			guideConnectP: "The switch connects or disconnects the server for real, and hands its tools to the AI as mcp__<server>__<tool>. A failed connection shows its reason on that row.",
			guideArchiveH: "Delete",
			guideArchiveP: "Deletes the definition only; the program on the server is untouched.",
			guideCliH: "CLI tools",
			guideDiscoverH: "Announce and hide",
			guideDiscoverP: "The system installs a CLI, so it cannot be started or stopped here. The switch only decides whether to write it into what the AI is told.",
			guideDiscoverA: "CLIs that came with a skill are best left hidden — their own skill calls them",
			guideDiscoverB: "Probe shows whether it is installed, its version, and whether it needs an update",
			guideDataH: "Where the data lives",
			guideDataP: "Everything lives in one directory, and uninstalling the plugin does not touch it.",
			guideDataA: "Canonical skill copies, MCP definitions and the CLI registry are all in it",
			guideDataB: "Secrets and env vars are plain text; file permissions are up to you",
			sourceSystem: "System CLI",
			cliVirtualTitle: "About this list",
			cliVirtualHint: "Skill-wrapped CLIs (scripts/run-cli) are discovered automatically; register system commands below. Every row can be deleted or set to hidden — this row is just the note, delete it whenever you like.",
			skillList: "Skills",
			groupRegistered: "Registered",
			groupProvided: "Native skills (shipped with dsh)",
			providedHint: "Provided by dsh itself, bodies inside its packages. Not managed here: no linking, migration or deletion, and always available to the model. A few skills mount per Agent preset instead of globally, so this list is not exhaustive — they load all the same.",
			providedNotModel: "not offered to the model",
			registerSkill: "Add a skill from a folder",
			registerHint: "Records the location only; no copy is made.",
			contextHint: "Which skills a new conversation starts with.",
			refreshRegistry: "Refresh traceability",
			registerSelected: "Register selected ({n})",
			newServer: "New / edit server",
			registerCli: "Register a system CLI",
			modeForm: "Form",
			modeJson: "JSON",
			refresh: "Refresh",
			edit: "Edit",
			delete: "Delete",
			confirmDelete: "Click again to confirm",
			add: "Add",
			testConnect: "Test connection",
			testing: "Testing…",
			loading: "Loading…",
			chooseFolder: "Choose folder",
			scanDir: "Scan directory",
			scanning: "Scanning…",
			rollback: "Undo migration",
			rollingBack: "Undoing…",
			probe: "Probe",
			probing: "Probing…",
			details: "Details",
			announceTitle: "Announce to AI",
			announceReading: "Loading…",
			announceOnState: "On",
			announceOffState: "Off",
			announceOnNote: "When on, the plugin declares what it can do (skills / MCP / CLI) in every agent system prompt.",
			announceOffNote: "When on, the plugin tells every agent which skills, MCP servers and CLIs it manages; when off, the AI has no idea the plugin exists.",
			persistA: "Settings persist in",
			persistB: ", located at",
			persistC: "; switching takes effect immediately, no restart needed.",
			pluginDisabled: "Plugin disabled: routes, MCP connections and CLI probing have all stopped. Re-enable it and refresh to recover.",
			stConnecting: "Connecting",
			stRunning: "Running",
			stFailed: "Failed",
			stStopped: "Stopped",
			stInstalled: "Installed",
			stNotFound: "Not found",
			stNotConnected: "Not connected",
			suffixArchived: " (archived)",
			suffixHidden: " (hidden)",
			suffixUntracked: " (⚠ untracked link)",
			suffixMissing: " (⚠ source gone)",
			suffixIllegal: " (not a valid skill)",
			noteIllegal: "This directory does not match the usual skill layout: it holds neither SKILL.md nor DESCRIPTION.md, so it is not a skill and cannot be loaded. dsh will not see any skill inside it either — the row is listed only so you know something non-skill sits in the skill root. Add a proper SKILL.md to turn it into a skill, or move it out of the root.",
			suffixOversize: " (over the 10 GB cap)",
			suffixDir: " (dir)",
			suffixFile: " (file)",
			badgeArchive: "Archive",
			badgeActive: "Enabled",
			badgeSkill: "Skill",
			cliAdvertised: "Advertised",
			cliHidden: "Hidden",
			cliSkillSource: "Skill CLI",
			mcpTabManage: "Manage",
			mcpTabCreate: "Create",
			activate: "On",
			archive: "Archived",
			btnLink: "Link",
			btnUnlink: "Disconnect",
			btnMigrate: "Move to store",
			btnUnregister: "Unregister",
			btnVerify: "Verify",
			btnUntrackCli: "Remove from list",
			confirmUntrackCli: "Confirm removal",
			btnDeleteLink: "Delete link",
			levelProject: "Project",
			levelUser: "User",
			levelStore: "Store",
			emptySkills: "No skills found",
			emptySkillMatch: "No matching skills",
			emptyMcp: "No MCP servers configured yet",
			emptyMcpMatch: "No matching servers",
			emptyCli: "No CLI tools found",
			emptyCliMatch: "No matching CLIs",
			phSearchSkill: "Search skill names…",
			phSearchServer: "Search server names…",
			phSearchCli: "Search CLI names…",
			phRegisterDir: "Directory path (scans two levels down for SKILL.md / DESCRIPTION.md, 10 GB cap per skill)",
			phCliName: "CLI command name, e.g. gh",
			phCliCall: "Invoked name (optional; defaults to the command name)",
			phServerName: "e.g. github",
			fieldName: "Name (name)",
			fieldTransport: "Transport (transport)",
			fieldCommand: "Command (command)",
			fieldArgs: "Args (one per line)",
			fieldEnv: "Env (KEY=VALUE, one per line)",
			fieldCwd: "Working directory (cwd)",
			fieldUrl: "URL",
			fieldHeaders: "Headers (KEY=VALUE, one per line)",
			rowExists: "Exists",
			rowPath: "Path",
			rowVersion: "Version",
			rowNeedUpdate: "Update needed",
			rowApiKey: "API key",
			rowKeyError: "Key error",
			yesUpdateRecommended: "Yes (update recommended)",
			no: "No",
			configured: "Configured",
			msgEnterCliName: "Enter the CLI command name",
			msgJsonFailed: "JSON parse failed: {error}",
			msgSaved: "Saved {name}",
			msgConnectOk: "Connected",
			msgConnectFailed: "Connection failed: {error}",
			msgActivated: "Enabled {name}",
			msgArchived: "Archived {name}",
			msgRollbackOk: "Migration undone: {moved} skills restored to their original locations",
			msgRollbackPartial: "Restored {moved} skills, {failed} failed",
			msgEnterDir: "Enter a directory path",
			msgPickerUnavailable: "This environment has no native folder chooser (remote or Linux host) — paste the directory path into the field instead",
			msgNoImportable: "No registrable skills found",
			msgSelectFirst: "Select the skills to register first",
			msgRegistered: "Registered {n} skills",
			msgVerifyTracked: "Link is valid (tracked in the ledger) → ",
			msgVerifyUntracked: "Link is valid (no ledger record) → ",
			msgRefreshOk: "Traceability refresh done: all {n} records exist",
			msgRefreshMissing: "Traceability refresh: {n} record(s) missing → ",
			msgRefreshPruned: "Dropped {n} orphan record(s) with no matching row.",
			listCount: "{n} total",
			contextTitle: "Session default",
			contextNote: "Which skills a new conversation starts with. Add or remove for one conversation in the sidebar's Conversation skills.",
			contextCount: "{n} by default",
			contextNoCandidates: "No linked skills (enable one in the skill list below to create the link)",
			contextTableNote: "All of the above lives in one relay table, read by both this page and the sidebar: {path}",
			msgContextApplied: "Saved; {n} skill(s) injected for this conversation ({state})",
			msgContextLive: "applied live",
			msgContextSaved: "session idle; takes effect on next start",
			detailWhenToUse: "When to use",
			helpToggle: "/help text",
			cliSkillPrefix: "Skill",
			uninstallIntro: "Before uninstalling this plugin, give its managed data back to the system default locations here, then delete the store directory by hand.",
			uninstallSkillsTitle: "Skills migration",
			uninstallSkillsNote: "When the store holds skills, \"Undo migration\" moves them back to their original locations and removes the links — what the agent sees is exactly what it saw before the migration. When the store is empty but skills still sit in the skills directories, the button turns into \"Migrate\" to bring them back into the store.",
			uninstallMcpTitle: "MCP injection",
			uninstallMcpNote: "\"Inject all MCP\" moves every archived server back into mcp.json in one pass and reconnects it. No undo is provided: a server you no longer need can be archived or deleted individually on the MCP tab at any time.",
			uninstallFilesTitle: "Files to remove by hand",
			uninstallFilesNote: "Uninstalling the plugin does not clean up its data. After removal, delete the whole store directory; deleting it covers everything listed below:",
			uninstallFilesList: "skills/ (canonical skill copies), settings.json (plugin settings), contexts.json (session-skill table), mcp.json (active MCP servers), mcp-archive.json (archived MCP servers), cli.json (CLI registry)",
			uninstallSettingsPath: "Everything the plugin persists (settings.json included) lives in ~/.dsh/S-M-C/ and goes with the store; feel free to also delete the leftover dsh-s-m-c-center block in ~/.dsh/settings.yaml (which dsh 0.1.7+ archives as settings.yaml.imported).",
			starNoteA: "If this plugin earns its keep, give it a",
			starNoteB: "on GitHub — the best thank-you for a solo developer.",
			uninstallNothing: "The store holds no skills, no skills await migration, and no MCP servers are archived — nothing to do.",
			migrateSkills: "Migrate",
			migratingSkills: "Migrating…",
			restoreAllMcp: "Inject all MCP",
			restoringMcp: "Injecting…",
			msgMigrateDone: "Migrated {moved} skills.",
			msgRestoreDone: "Injected {restored} MCP servers.",
			panelTitle: "Conversation skills",
			panelClose: "Close",
			panelPin: "Pin: keep this window open when you click outside",
			panelUnpin: "Unpin",
			panelNewConversation: "New conversation (not started yet)",
			panelCurrentConversation: "Current conversation",
			panelConfigured: "Using your own selection",
			panelInherited: "Following the global default",
			panelTable: "{path}",
			panelTableUnresolved: "",
			panelReset: "Reset to default",
			panelResetTitle: "Drop this conversation’s selection and follow the global default again",
			panelEmpty: "No skills to choose from yet",
			panelEmptyHint: "Add some under Settings → Tool management",
			panelNoSession: "Send a message and this panel will show that conversation’s skills",
			panelOnCount: "{n} of {total} on",
			panelAllOff: "Turn all off",
			panelDetail: "Details"
		};
		//#endregion
		//#region src/client/shared/picker.ts
		/**
		* The host's directory picker, classified for the settings page.
		*
		* `ctx.remote.directoryPicker.pick` needs the host's *native* chooser. A host
		* that composes the `browse` backend instead — a remote/Linux deployment — can
		* list and create directories for an in-app browser, but has no OS dialog to
		* open, and answers `directory-picker/unavailable` rather than pretending.
		*
		* That is an environment property, not a failure: the page should stop offering
		* a button that cannot work and say what to do instead. Recognising it needs a
		* discriminator, not a message match on English prose, so the classification
		* lives here and both sides import it.
		* @module
		*/
		/** The host has no native chooser; the operator must type the path. */
		var PickerUnavailableError = class extends Error {
			constructor() {
				super("directory picker is unavailable in this environment");
				this.name = "PickerUnavailableError";
			}
		};
		/**
		* Whether a failure means "this host cannot open a chooser".
		* @param error - anything thrown by the pick path.
		* @returns true for our marker error, and only for it.
		*/
		function isPickerUnavailable(error) {
			return error instanceof PickerUnavailableError;
		}
		/**
		* Map a failed pick onto the scan state.
		*
		* `pickerUnavailable` is only ever *added*, never cleared: a host that has no
		* chooser will not grow one, so a later ordinary failure must not re-enable a
		* button that cannot work.
		* @param error - whatever the pick path rejected with.
		* @returns the fields to merge into the scan state.
		*/
		function pickFailureState(error) {
			if (isPickerUnavailable(error)) return {
				pickerUnavailable: true,
				error: ""
			};
			return { error: errorText(error) };
		}
		/**
		* Turn the host's `pick` result into this page's value-or-throw contract.
		*
		* The host refuses `pick` with `directory-picker/unavailable` when it composed
		* the browse backend — a remote/Linux host has `list` and `createDirectory` for
		* an in-app browser, but no OS dialog. That refusal is an environment fact, so
		* it gets a distinguishable type; every other refusal is a real failure and
		* keeps its own message.
		* @param result - what `remote.directoryPicker.pick()` resolved to.
		* @returns the chosen absolute path, or null when the operator cancelled.
		* @throws PickerUnavailableError when this host has no native chooser.
		*/
		function pickFromResult(result) {
			if (result.ok) return result.value;
			if (result.error.code === "directory-picker/unavailable") throw new PickerUnavailableError();
			throw new Error(`directory picker failed: ${result.error.message}`);
		}
		//#endregion
		//#region \0dsh-css:src/client/shared/settings-card.module.css.mjs
		const css = ".SY7nWG_manager{--line:var(--dsw-alias-border-l2,#8080802e);--line-strong:var(--dsw-alias-border-l3,#8080804d);--line-soft:var(--dsw-alias-border-l1,#8080801a);--fill:var(--dsw-alias-bg-layer-1,transparent);--fill-hover:var(--dsw-alias-interactive-bg-hover,#8080800f);--ink:var(--dsw-alias-label-primary,currentColor);--ink-2:var(--dsw-alias-label-secondary,#808080e6);--ink-3:var(--dsw-alias-label-tertiary,#808080bf);--accent:var(--dsw-alias-state-business-primary,#3b6fe0);--ok:var(--dsw-alias-state-success-primary,#2f9e5b);--warn:var(--dsw-alias-state-warn-primary,#c98a04);--danger:var(--dsw-alias-state-error-primary,#d1242f);--r-xs:var(--dsw-radius-xs,4px);--r-sm:var(--dsw-radius-sm,6px);--r-md:var(--dsw-radius-md,8px);--r-lg:var(--dsw-radius-lg,12px);--r-xl:var(--dsw-radius-xl,16px);--fs-body:var(--dsh-content-font-size,14px);--fs-sub:var(--dsh-content-font-size-secondary,13px);color:var(--ink);font-size:var(--fs-body);flex-direction:column;gap:24px;line-height:22px;display:flex}.SY7nWG_sectionPage{flex-direction:column;gap:12px;max-width:1040px;display:flex}.SY7nWG_pageHeading{margin:0;font-size:18px;font-weight:500;line-height:28px}.SY7nWG_pageIntro{color:var(--ink-3);font-size:var(--fs-sub);margin:0 0 4px}.SY7nWG_tabs{border-bottom:.5px solid var(--line);gap:4px;display:flex}.SY7nWG_tab,.SY7nWG_tabActive{font:inherit;color:var(--ink-3);cursor:pointer;background:0 0;border:none;border-bottom:2px solid #0000;margin-bottom:-1px;padding:8px 14px;transition:color .12s,border-color .12s}.SY7nWG_tab:hover{color:var(--ink)}.SY7nWG_tab:focus-visible,.SY7nWG_tabActive:focus-visible{border-radius:var(--r-sm) var(--r-sm) 0 0;box-shadow:0 0 0 2px var(--accent);outline:none}.SY7nWG_tabActive{color:var(--ink);border-bottom-color:var(--accent);font-weight:500}.SY7nWG_panel{flex-direction:column;gap:24px;display:flex}.SY7nWG_section{flex-direction:column;gap:10px;display:flex}.SY7nWG_h{margin:0;font-size:14px;font-weight:500;line-height:22px}.SY7nWG_hGrow{flex:auto;align-items:baseline;gap:8px;margin:0;font-size:14px;font-weight:500;line-height:22px;display:flex}.SY7nWG_count{color:var(--ink-3);font-size:12px;font-weight:400}.SY7nWG_groupH{font-size:var(--fs-sub);color:var(--ink);align-items:baseline;gap:6px;margin:0;font-weight:500;line-height:22px;display:flex}.SY7nWG_groupCount{color:var(--ink-3);font-size:12px;font-weight:400}.SY7nWG_docH1{margin:20px 0 0;font-size:15px;font-weight:500;line-height:24px}.SY7nWG_inline{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.SY7nWG_card{border:.5px solid var(--dsw-alias-settings-card-stroke,var(--line));border-radius:var(--r-xl);background:var(--dsw-alias-settings-card-fill,var(--fill));flex-direction:column;display:flex;overflow:hidden}.SY7nWG_cardFlush{border-radius:var(--r-lg)}.SY7nWG_row{align-items:center;gap:12px;padding:12px 16px;transition:background .12s;display:flex}.SY7nWG_row+.SY7nWG_row{border-top:.5px solid var(--line-soft)}.SY7nWG_rowGroup{flex-direction:column;display:flex}.SY7nWG_rowGroup+.SY7nWG_rowGroup,.SY7nWG_rowGroup>.SY7nWG_row+.SY7nWG_detail{border-top:.5px solid var(--line-soft)}.SY7nWG_row:hover{background:var(--fill-hover)}.SY7nWG_rowOn .SY7nWG_name{color:var(--accent)}.SY7nWG_rowFlagged .SY7nWG_name{color:var(--danger)}.SY7nWG_main{flex:auto;min-width:0}.SY7nWG_name{color:inherit;flex-wrap:wrap;align-items:center;gap:8px;font-weight:500;display:flex}.SY7nWG_nameText{overflow-wrap:anywhere;word-break:break-word;flex:auto;min-width:0}.SY7nWG_desc{color:var(--ink-3);font-size:var(--fs-sub);-webkit-line-clamp:2;-webkit-box-orient:vertical;margin-top:2px;line-height:20px;display:-webkit-box;overflow:hidden}.SY7nWG_actions{flex:none;align-items:center;gap:8px;margin-left:auto;display:flex}.SY7nWG_topic{flex-direction:column;gap:6px;padding:14px 16px;display:flex}.SY7nWG_topic+.SY7nWG_topic{border-top:.5px solid var(--line-soft)}.SY7nWG_topicHead{color:var(--ink);font-weight:500}.SY7nWG_factList{color:var(--ink-2);font-size:var(--fs-sub);flex-direction:column;gap:4px;margin:2px 0 0;padding:0;line-height:20px;list-style:none;display:flex}.SY7nWG_factList>li{padding-left:14px;position:relative}.SY7nWG_factList>li:before{content:\"\";background:var(--ink-3);border-radius:50%;width:4px;height:4px;position:absolute;top:9px;left:2px}.SY7nWG_actions .SY7nWG_switch{margin-left:0}.SY7nWG_badge{background:var(--dsw-alias-bg-module-platform,var(--fill-hover));color:var(--ink-2);white-space:nowrap;border-radius:999px;flex:none;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}.SY7nWG_status{color:var(--ink-3);white-space:nowrap;flex:none;font-size:12px;font-weight:400}.SY7nWG_switch{white-space:nowrap;cursor:pointer;user-select:none;flex:none;align-items:center;gap:6px;font-size:12px;display:inline-flex}.SY7nWG_switch input{-webkit-appearance:none;appearance:none;box-sizing:border-box;background:var(--dsw-alias-border-l3,var(--line-strong));cursor:pointer;border:none;border-radius:999px;flex:none;width:36px;height:20px;margin:0;padding:2px;transition:background .12s;position:relative}.SY7nWG_switch input:after{content:\"\";background:var(--dsw-alias-switch-thumb,#fff);border-radius:50%;width:16px;height:16px;transition:transform .12s,background .12s;display:block}.SY7nWG_switch input:checked{background:var(--accent)}.SY7nWG_switch input:checked:after{background:var(--dsw-alias-label-primary-foreground,#fff);transform:translate(16px)}.SY7nWG_switch input:focus-visible{box-shadow:0 0 0 2px var(--accent);outline-offset:2px;outline:none}.SY7nWG_switch input:disabled{opacity:.5;cursor:default}.SY7nWG_btn,.SY7nWG_btnPrimary,.SY7nWG_btnDanger,.SY7nWG_btnSuccess,.SY7nWG_btnActive{font:inherit;border-radius:var(--r-sm);height:28px;color:var(--ink);white-space:nowrap;cursor:pointer;background:0 0;border:none;align-items:center;gap:4px;padding:0 10px;font-size:12px;line-height:18px;transition:background .12s,opacity .12s;display:inline-flex}.SY7nWG_btn,.SY7nWG_btnActive{box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--line-strong)}.SY7nWG_btn:hover:not(:disabled),.SY7nWG_btnActive:hover:not(:disabled){background:var(--fill-hover)}.SY7nWG_btn:focus-visible,.SY7nWG_btnPrimary:focus-visible,.SY7nWG_btnDanger:focus-visible,.SY7nWG_btnSuccess:focus-visible,.SY7nWG_btnActive:focus-visible{box-shadow:0 0 0 2px var(--accent);outline:none}.SY7nWG_btn:disabled,.SY7nWG_btnPrimary:disabled,.SY7nWG_btnDanger:disabled,.SY7nWG_btnSuccess:disabled,.SY7nWG_btnActive:disabled{opacity:.4;cursor:not-allowed}.SY7nWG_btnPrimary{background:var(--dsw-alias-button-primary-fill,var(--accent));color:var(--dsw-alias-label-primary-foreground,#fff)}.SY7nWG_btnPrimary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--accent))}.SY7nWG_btnDanger{color:var(--danger);box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) currentColor}.SY7nWG_btnDanger:hover:not(:disabled){background:color-mix(in srgb, var(--danger) 10%, transparent)}.SY7nWG_btnSuccess{color:var(--ok);box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) currentColor;font-weight:500}.SY7nWG_btnSuccess:hover:not(:disabled){background:color-mix(in srgb, var(--ok) 10%, transparent)}.SY7nWG_btnActive{background:var(--dsw-alias-interactive-bg-active,var(--fill-hover));font-weight:500}.SY7nWG_error{color:var(--danger);font-size:12px;line-height:18px}.SY7nWG_note,.SY7nWG_notExposed,.SY7nWG_readOnly{color:var(--ink-3);font-size:12px;line-height:18px}.SY7nWG_noteLines{color:var(--ink-3);flex-direction:column;gap:4px;font-size:12px;line-height:20px;display:flex}.SY7nWG_noteLines>div{margin:0}.SY7nWG_noteFoot{border-top:.5px solid var(--line);padding-top:4px}.SY7nWG_noteLines code{border-radius:var(--r-xs);background:var(--fill-hover);padding:1px 5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}.SY7nWG_disabledBanner{border-radius:var(--r-lg);background:color-mix(in srgb, var(--danger) 10%, transparent);color:var(--danger);margin:0;padding:10px 16px;font-size:12px;line-height:18px}.SY7nWG_collapsible{border:.5px solid var(--dsw-alias-settings-card-stroke,var(--line));border-radius:var(--r-lg);background:var(--dsw-alias-settings-card-fill,var(--fill));flex-direction:column;display:flex;overflow:hidden}.SY7nWG_collapsibleHead{box-sizing:border-box;width:100%;color:inherit;font:inherit;font-size:var(--fs-sub);text-align:left;cursor:pointer;background:0 0;border:none;align-items:center;gap:8px;padding:10px 16px;transition:background .12s;display:flex}.SY7nWG_collapsibleHead:hover{background:var(--fill-hover)}.SY7nWG_collapsibleHead:focus-visible{box-shadow:inset 0 0 0 2px var(--accent);outline:none}.SY7nWG_collapsibleChev{width:12px;color:var(--ink-3);flex:none;font-size:10px;transition:transform .12s}.SY7nWG_collapsibleLabel{overflow-wrap:anywhere;flex:auto;min-width:0;font-weight:500}.SY7nWG_collapsibleAction{color:var(--ink-3);flex:none;font-size:12px}.SY7nWG_collapsibleBody{border-top:.5px solid var(--line-soft);flex-direction:column;display:flex}.SY7nWG_collapsibleBody code{border-radius:var(--r-xs);background:var(--fill-hover);padding:1px 5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}.SY7nWG_pathList{border-radius:var(--r-lg);background:var(--fill-hover);user-select:all;overflow-wrap:anywhere;flex-direction:column;gap:4px;margin:0;padding:10px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;display:flex}.SY7nWG_pathMain{font-weight:500}.SY7nWG_pathSub{color:var(--ink-3)}.SY7nWG_descWrap{color:var(--ink-3);font-size:var(--fs-sub);overflow-wrap:anywhere;word-break:break-word;min-width:0;line-height:20px}.SY7nWG_empty,.SY7nWG_loading{border:.5px dashed var(--line);border-radius:var(--r-lg);color:var(--ink-3);text-align:center;flex-direction:column;justify-content:center;align-items:center;gap:4px;padding:28px 16px;font-size:12px;display:flex}.SY7nWG_loading{border-style:solid;animation:1.4s ease-in-out infinite SY7nWG_pulse}@keyframes SY7nWG_pulse{0%,to{opacity:1}50%{opacity:.55}}@media (prefers-reduced-motion:reduce){.SY7nWG_loading{animation:none}.SY7nWG_switch input,.SY7nWG_switch input:after,.SY7nWG_tab,.SY7nWG_row,.SY7nWG_btn,.SY7nWG_btnPrimary,.SY7nWG_btnDanger,.SY7nWG_btnSuccess,.SY7nWG_btnActive{transition:none}}.SY7nWG_emptyTitle{font-size:var(--fs-sub);color:var(--ink);font-weight:500}.SY7nWG_emptyHint{max-width:46ch;font-size:12px}.SY7nWG_detail{margin:0;padding:4px 16px 14px;font-size:12px;line-height:18px}.SY7nWG_detailActions{flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px;display:flex}.SY7nWG_pre{border-radius:var(--r-md);background:var(--fill-hover);white-space:pre-wrap;word-break:break-word;max-height:320px;margin:8px 0 0;padding:10px 12px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;overflow:auto}.SY7nWG_scanList{flex-direction:column;display:flex}.SY7nWG_input,.SY7nWG_inputGrow,.SY7nWG_inputMono,.SY7nWG_filterSelect{font:inherit;font-size:var(--fs-body);border-radius:var(--r-md);background:var(--dsw-alias-bg-layer-1,var(--fill));height:32px;color:var(--ink);box-sizing:border-box;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--dsw-alias-border-l4,var(--line-strong));border:none;padding:0 10px;line-height:22px;transition:box-shadow .12s}.SY7nWG_input,.SY7nWG_inputMono{width:100%}.SY7nWG_inputGrow{flex:auto;width:auto;min-width:220px}.SY7nWG_inputMono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}.SY7nWG_filterSelect{flex:none;width:auto}.SY7nWG_input:focus,.SY7nWG_inputGrow:focus,.SY7nWG_inputMono:focus,.SY7nWG_filterSelect:focus{box-shadow:inset 0 0 0 1px var(--accent);outline:none}.SY7nWG_input::placeholder,.SY7nWG_inputGrow::placeholder,.SY7nWG_inputMono::placeholder{color:var(--ink-3)}textarea.SY7nWG_input,textarea.SY7nWG_inputMono{resize:vertical;height:auto;min-height:64px;padding:8px 10px;line-height:20px}.SY7nWG_form{flex-direction:column;gap:12px;display:flex}.SY7nWG_fieldLabel{flex-direction:column;gap:4px;display:flex}.SY7nWG_fieldName{color:var(--ink-3);font-size:12px;line-height:18px}@media (width<=720px){.SY7nWG_inputGrow{min-width:100%}.SY7nWG_tabs{scrollbar-width:thin;overflow-x:auto}.SY7nWG_tab,.SY7nWG_tabActive{padding:8px 10px}.SY7nWG_row{padding:10px 12px}}.SY7nWG_starLink{color:inherit;font-weight:500;text-decoration:underline}.SY7nWG_starLink:hover{opacity:.75}";
		const tagId = "dsh-s-m-c-center/settings-card.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-s-m-c-center";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var settings_card_module_css_default = {
			"actions": "SY7nWG_actions",
			"badge": "SY7nWG_badge",
			"btn": "SY7nWG_btn",
			"btnActive": "SY7nWG_btnActive",
			"btnDanger": "SY7nWG_btnDanger",
			"btnPrimary": "SY7nWG_btnPrimary",
			"btnSuccess": "SY7nWG_btnSuccess",
			"card": "SY7nWG_card",
			"cardFlush": "SY7nWG_cardFlush",
			"collapsible": "SY7nWG_collapsible",
			"collapsibleAction": "SY7nWG_collapsibleAction",
			"collapsibleBody": "SY7nWG_collapsibleBody",
			"collapsibleChev": "SY7nWG_collapsibleChev",
			"collapsibleHead": "SY7nWG_collapsibleHead",
			"collapsibleLabel": "SY7nWG_collapsibleLabel",
			"count": "SY7nWG_count",
			"desc": "SY7nWG_desc",
			"descWrap": "SY7nWG_descWrap",
			"detail": "SY7nWG_detail",
			"detailActions": "SY7nWG_detailActions",
			"disabledBanner": "SY7nWG_disabledBanner",
			"docH1": "SY7nWG_docH1",
			"empty": "SY7nWG_empty",
			"emptyHint": "SY7nWG_emptyHint",
			"emptyTitle": "SY7nWG_emptyTitle",
			"error": "SY7nWG_error",
			"factList": "SY7nWG_factList",
			"fieldLabel": "SY7nWG_fieldLabel",
			"fieldName": "SY7nWG_fieldName",
			"filterSelect": "SY7nWG_filterSelect",
			"form": "SY7nWG_form",
			"groupCount": "SY7nWG_groupCount",
			"groupH": "SY7nWG_groupH",
			"h": "SY7nWG_h",
			"hGrow": "SY7nWG_hGrow",
			"inline": "SY7nWG_inline",
			"input": "SY7nWG_input",
			"inputGrow": "SY7nWG_inputGrow",
			"inputMono": "SY7nWG_inputMono",
			"loading": "SY7nWG_loading",
			"main": "SY7nWG_main",
			"manager": "SY7nWG_manager",
			"name": "SY7nWG_name",
			"nameText": "SY7nWG_nameText",
			"notExposed": "SY7nWG_notExposed",
			"note": "SY7nWG_note",
			"noteFoot": "SY7nWG_noteFoot",
			"noteLines": "SY7nWG_noteLines",
			"pageHeading": "SY7nWG_pageHeading",
			"pageIntro": "SY7nWG_pageIntro",
			"panel": "SY7nWG_panel",
			"pathList": "SY7nWG_pathList",
			"pathMain": "SY7nWG_pathMain",
			"pathSub": "SY7nWG_pathSub",
			"pre": "SY7nWG_pre",
			"pulse": "SY7nWG_pulse",
			"readOnly": "SY7nWG_readOnly",
			"row": "SY7nWG_row",
			"rowFlagged": "SY7nWG_rowFlagged",
			"rowGroup": "SY7nWG_rowGroup",
			"rowOn": "SY7nWG_rowOn",
			"scanList": "SY7nWG_scanList",
			"section": "SY7nWG_section",
			"sectionPage": "SY7nWG_sectionPage",
			"starLink": "SY7nWG_starLink",
			"status": "SY7nWG_status",
			"switch": "SY7nWG_switch",
			"tab": "SY7nWG_tab",
			"tabActive": "SY7nWG_tabActive",
			"tabs": "SY7nWG_tabs",
			"topic": "SY7nWG_topic",
			"topicHead": "SY7nWG_topicHead"
		};
		//#endregion
		//#region src/client/shared/ui.tsx
		/**
		* Primitive UI atoms shared by the three panels.
		*
		* These are deliberately dumb: no API access, no data fetching, no knowledge of
		* skills/MCP/CLI. They exist so the panels stay declarative and the class-name
		* vocabulary lives in exactly one place per widget.
		*/
		/** A single styled button; `type=button` so it never submits a form. */
		function Button({ children, onClick, disabled, variant = "default", title }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: variant === "primary" ? settings_card_module_css_default.btnPrimary : variant === "danger" ? settings_card_module_css_default.btnDanger : variant === "active" ? settings_card_module_css_default.btnActive : variant === "success" ? settings_card_module_css_default.btnSuccess : settings_card_module_css_default.btn,
				onClick,
				disabled,
				title,
				children
			});
		}
		/**
		* A destructive button that needs two clicks, and forgets the first one as
		* soon as the pointer goes anywhere else.
		*
		* The arming state lives here rather than in the panel hooks: three panels need
		* it and each had grown its own copy, which also meant an armed button stayed
		* armed until it was clicked again — leaving a red "click again to confirm" on
		* screen while the user went off and did something else entirely. Clicking
		* anywhere but this button now disarms it, so the row always falls back to its
		* ordinary label.
		*/
		function ConfirmButton({ label, confirmLabel, onConfirm, disabled, variant = "default" }) {
			const [armed, setArmed] = (0, react.useState)(false);
			const box = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				if (!armed) return void 0;
				const away = (event) => {
					const target = event.target;
					if (target instanceof Node && box.current?.contains(target) === true) return;
					setArmed(false);
				};
				document.addEventListener("pointerdown", away, true);
				return () => {
					document.removeEventListener("pointerdown", away, true);
				};
			}, [armed]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				ref: box,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
					variant,
					disabled,
					onClick: () => {
						if (!armed) {
							setArmed(true);
							return;
						}
						setArmed(false);
						onConfirm();
					},
					children: armed ? confirmLabel : label
				})
			});
		}
		/** A labelled form row (label wraps the control so clicks focus it). */
		function Field({ label, children }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
				className: settings_card_module_css_default.fieldLabel,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: settings_card_module_css_default.fieldName,
					children: label
				}), children]
			});
		}
		/** A read-only `label: value` row used by the CLI probe detail pane. */
		function StateRow({ label, value }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.inline,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.desc,
					style: { minWidth: 92 },
					children: [label, ":"]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: settings_card_module_css_default.desc,
					children: value || "—"
				})]
			});
		}
		/** Checkbox styled as a toggle switch. */
		function Switch({ checked, onChange, disabled, label }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
				className: settings_card_module_css_default.switch,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
					type: "checkbox",
					checked,
					disabled,
					onChange,
					role: "switch"
				}), label ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: label }) : null]
			});
		}
		/** Small pill for source labels and subcommand chips. */
		function Badge({ children }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: settings_card_module_css_default.badge,
				children
			});
		}
		/** Placeholder shown when a list has no rows. */
		function EmptyState({ title, hint }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.empty,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: settings_card_module_css_default.emptyTitle,
					children: title
				}), hint ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: settings_card_module_css_default.emptyHint,
					children: hint
				}) : null]
			});
		}
		/** Inline failure message. */
		function ErrorText({ children }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: settings_card_module_css_default.error,
				children
			});
		}
		/** Inline loading placeholder. `t` keeps the copy in the plugin dictionary. */
		function Loading({ t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: settings_card_module_css_default.loading,
				children: t("loading")
			});
		}
		//#endregion
		//#region src/client/features/skills/SkillsPanel.tsx
		/**
		* Skills tab view — one list, four groups.
		*
		* Every row shows which of the four groups it belongs to (native / stored /
		* registered — the group heading above it says which, so the row does not
		* repeat it) and offers exactly the operations its group allows:
		*
		* - native:      迁移入库 (canonical copy → store, link back in place)
		* - stored:      联接 / 删除 (the canonical copy goes — the only delete)
		* - registered:  联接 / 取消登记 (the external copy stays where it lives)
		* - untracked:   a link on disk with no ledger record — red flag, with
		*                验证 / 删除联接 instead of the normal actions
		*
		* Deletion is store-only: the plugin destroys nothing but its own canonical
		* copies, because everything else on disk belongs to the user or to another
		* tool. The row offers it exactly where it applies.
		*
		* Migration is deliberately one-way here. Undoing it is an uninstall-time
		* concern, so the bulk 撤销迁移 lives on the Guide tab's uninstall prep.
		*
		* Pure presentation over {@link useSkills}: it owns no state beyond the scan
		* section and never calls the API directly.
		*/
		/** Skills tab. */
		function SkillsPanel({ skills, contexts, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.panel,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.inline,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.hGrow,
							children: [t("skillList"), skills.total > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: settings_card_module_css_default.count,
								children: format(t("listCount"), { n: skills.total })
							}) : null]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Toolbar, {
						skills,
						t
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Messages, { skills }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SkillList, {
						skills,
						t
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ContextSection, {
						contexts,
						t
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RegisterSection, {
						skills,
						t
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProvidedSection, {
						skills,
						t
					})
				]
			});
		}
		/** Search box and refresh, on one line. */
		function Toolbar({ skills, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.inline,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
					className: settings_card_module_css_default.inputGrow,
					placeholder: t("phSearchSkill"),
					value: skills.query,
					onChange: (e) => {
						skills.setQuery(e.target.value);
					}
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
					onClick: skills.reload,
					disabled: skills.refreshing,
					children: t("refresh")
				})]
			});
		}
		/** Errors and transient action feedback. */
		function Messages({ skills }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [skills.message ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: skills.message }) : null, skills.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: skills.error }) : null] });
		}
		/**
		* Phase two: the workspace default skill selection, folded behind a toggle —
		* day-to-day the page is about the stored list, so the block stays collapsed.
		*
		* Only the default (`_default`) is offered: it is the selection every
		* conversation without a file of its own inherits, so it is the one a human
		* needs to set. A conversation's own selection is the agent's business — it
		* writes one through the `skill_select` tool at any time.
		*/
		function ContextSection({ contexts, t }) {
			const [open, setOpen] = (0, react.useState)(false);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.collapsible,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: settings_card_module_css_default.collapsibleHead,
					onClick: () => {
						setOpen((v) => !v);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.collapsibleChev,
							children: open ? "▾" : "▸"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.collapsibleLabel,
							children: t("contextTitle")
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.collapsibleAction,
							children: format(t("contextCount"), { n: contexts.defaultCount })
						})
					]
				}), open ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.collapsibleBody,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.descWrap,
								title: format(t("contextTableNote"), { path: contexts.tablePath || "—" }),
								children: t("contextNote")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.actions,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									onClick: contexts.reload,
									children: t("refresh")
								})
							})]
						}),
						contexts.message ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: contexts.message }) : null,
						contexts.candidates.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.note,
							children: t("contextNoCandidates")
						}) : contexts.candidates.map((skill) => {
							const slug = skill.slug ?? "";
							const on = contexts.checked[slug] === true;
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: on ? settings_card_module_css_default.row + " " + settings_card_module_css_default.rowOn : settings_card_module_css_default.row,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.main,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: settings_card_module_css_default.name,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: settings_card_module_css_default.nameText,
											children: skill.name
										})
									}), skill.description.trim() === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: settings_card_module_css_default.desc,
										children: skill.description
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Switch, {
									checked: on,
									disabled: contexts.busySlug === slug,
									onChange: () => {
										contexts.toggle(slug);
									}
								})]
							}, slug || skill.path);
						})
					]
				}) : null]
			});
		}
		/**
		* What dsh itself provides, listed for reference only.
		*
		* These rows deliberately have **no buttons**: the bodies live inside dsh's own
		* packages, so linking, migrating or deleting them is not a thing this plugin
		* could honestly offer. They are here because the loader has always served
		* them and a reader had no way to see that — the panel used to show only what
		* it manages, which reads as "these are all the skills there are".
		*
		* It is also the last block on the page: nothing here can be acted on, so it
		* sits below everything that can.
		* @param props.skills - the tab controller; only `provided` is used.
		* @param props.t - translator.
		*/
		function ProvidedSection({ skills, t }) {
			const [open, setOpen] = (0, react.useState)(false);
			const rows = skills.provided;
			if (rows.length === 0) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.collapsible,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: settings_card_module_css_default.collapsibleHead,
					onClick: () => {
						setOpen((v) => !v);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.collapsibleChev,
							children: open ? "▾" : "▸"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.collapsibleLabel,
							children: t("groupProvided")
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.collapsibleAction,
							children: rows.length
						})
					]
				}), open ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.collapsibleBody,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.row,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.descWrap,
							children: t("providedHint")
						})
					}), rows.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.row,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.main,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.name,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: settings_card_module_css_default.nameText,
									children: row.name
								}), !row.modelInvocable && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Badge, { children: t("providedNotModel") })]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.desc,
								children: [row.description, row.provider !== "" ? ` — ${row.provider}` : ""]
							})]
						})
					}, row.name))]
				}) : null]
			});
		}
		/** Pick-a-directory flow for registering external skills (copies stay put). */
		function RegisterSection({ skills, t }) {
			const scan = skills.scan;
			const [open, setOpen] = (0, react.useState)(false);
			const shown = open || scan.items.length > 0 || scan.busy || scan.error !== "";
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.collapsible,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: settings_card_module_css_default.collapsibleHead,
					onClick: () => {
						setOpen((v) => !v);
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: settings_card_module_css_default.collapsibleChev,
						children: shown ? "▾" : "▸"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: settings_card_module_css_default.collapsibleLabel,
						children: t("registerSkill")
					})]
				}), shown ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.collapsibleBody,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.descWrap,
								children: t("registerHint")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.actions,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									onClick: skills.refreshRegistry,
									disabled: skills.refreshing,
									children: t("refreshRegistry")
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: settings_card_module_css_default.inputGrow,
								placeholder: t("phRegisterDir"),
								value: scan.dir,
								onChange: (e) => {
									skills.setScanDir(e.target.value);
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.actions,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									onClick: skills.chooseDir,
									disabled: scan.pickerUnavailable,
									children: t("chooseFolder")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									disabled: scan.busy,
									onClick: skills.doScan,
									children: scan.busy ? t("scanning") : t("scanDir")
								})]
							})]
						}),
						scan.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.row,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: scan.error })
						}) : null,
						scan.pickerUnavailable ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.row,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.note,
								children: t("msgPickerUnavailable")
							})
						}) : null,
						scan.items.map((it) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: settings_card_module_css_default.row,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								disabled: it.oversize,
								checked: !!scan.selected[it.sourcePath],
								onChange: () => {
									skills.toggleSelect(it.sourcePath);
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.main,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.name,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: settings_card_module_css_default.nameText,
										children: [
											it.name,
											it.kind === "bundle" ? t("suffixDir") : t("suffixFile"),
											it.oversize ? t("suffixOversize") : ""
										]
									})
								}), it.description ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.desc,
									children: it.description
								}) : null]
							})]
						}, it.sourcePath)),
						scan.items.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.row,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.actions,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									variant: "primary",
									disabled: scan.busy,
									onClick: skills.doRegister,
									children: format(t("registerSelected"), { n: Object.keys(scan.selected).length })
								})
							})
						}) : null,
						scan.note ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.row,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.note,
								children: scan.note
							})
						}) : null
					]
				}) : null]
			});
		}
		/** Grouped list of every skill, with the shared loading / empty states. */
		function SkillList({ skills, t }) {
			if (skills.loading) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Loading, { t });
			if (skills.groups.length === 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, { title: skills.query !== "" ? t("emptySkillMatch") : t("emptySkills") });
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: skills.groups.map((group) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.section,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.groupH,
					children: [group.label, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: settings_card_module_css_default.groupCount,
						children: group.items.length
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: settings_card_module_css_default.card,
					children: group.items.map((skill) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SkillRow, {
						skill,
						skills,
						t
					}, skill.path))
				})]
			}, group.level)) });
		}
		/** Locale key per row flag, in the order a row can carry them. */
		function rowFlagKey(skill) {
			if (skill.untracked === true) return "suffixUntracked";
			if (skill.missing === true) return "suffixMissing";
			if (skill.irregular === "illegal") return "suffixIllegal";
		}
		/**
		* One row: the name and description on the left, exactly the operations the
		* row's group allows on the right. Nothing is badged — the heading above says
		* which group this is and every row under it is the same, so a pill per row
		* said it once more; the path stays visible in 详情.
		*
		* A row can be *flagged* rather than ordinary, and all three flags mean the same
		* thing to the user: this row will not work, and here is why. `untracked` is a
		* link with no ledger record, `missing` is a record whose source no longer
		* resolves, and `illegal` is a directory in a skill root that holds no skill
		* document at all. They are drawn the same way — red outline, no link button —
		* because a user does not care which layer produced the fault, only that the
		* row is not usable. The difference lives in the explanation, not the styling.
		*/
		function SkillRow({ skill, skills, t }) {
			const isBusy = skills.busyPath === skill.path;
			const isOpen = skills.detailPath === skill.path;
			const flagged = skill.untracked === true || skill.missing === true || skill.irregular !== void 0;
			const irregular = skill.irregular !== void 0;
			const flagKey = rowFlagKey(skill);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: flagged ? settings_card_module_css_default.row + " " + settings_card_module_css_default.rowFlagged : settings_card_module_css_default.row,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.main,
					style: { cursor: "pointer" },
					onClick: () => {
						skills.view(skill);
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.name,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: settings_card_module_css_default.nameText,
							children: [skill.name, flagKey !== void 0 ? t(flagKey) : ""]
						})
					}), skill.description ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.desc,
						children: skill.description
					}) : irregular ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.desc,
						children: describeFlag(skill, t)
					}) : null]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.actions,
					children: [skill.untracked === true || skill.missing === true ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
						variant: "danger",
						disabled: isBusy,
						onClick: () => {
							if (skill.untracked === true) skills.deleteUntracked(skill);
							else skills.unregister(skill);
						},
						children: skill.untracked === true ? t("btnDeleteLink") : t("btnUnregister")
					}) : irregular ? null : skill.group === "native" ? skill.level === "user" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
						disabled: isBusy,
						onClick: () => {
							skills.migrate(skill);
						},
						children: t("btnMigrate")
					}) : null : skill.linked ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
						disabled: isBusy,
						onClick: () => {
							skills.unlink(skill);
						},
						children: t("btnUnlink")
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
						variant: "success",
						disabled: isBusy,
						onClick: () => {
							skills.link(skill);
						},
						children: t("btnLink")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
						onClick: () => {
							skills.view(skill);
						},
						children: isOpen ? t("collapse") : t("details")
					})]
				})]
			}), isOpen ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.detail,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: settings_card_module_css_default.detailActions,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DetailActions, {
						skill,
						skills,
						t
					})
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SkillDetail, {
					detail: skills.detail,
					path: skill.path,
					fallback: skill.description,
					t
				})]
			}) : null] });
		}
		/**
		* The sentence a flagged row shows in place of a description.
		*
		* Kept in the locale, not in the host: the reason a traceability pass recorded
		* is a diagnostic string (`path is gone: …`) and is shown as-is in the tooltip,
		* while what the user reads is a translated explanation of what to do.
		*/
		function describeFlag(skill, t) {
			if (skill.irregular === "illegal") return t("noteIllegal");
			return "";
		}
		/** Expanded SKILL.md preview for one row. */
		/**
		* The row's rare actions, shown only once the row is open.
		*
		* These are the same operations the row used to carry beside its primary one.
		* Moving them here is what let a row read as "a skill with one switch" instead
		* of "a skill with four buttons" — and the destructive ones now sit a scroll
		* away from the line the pointer travels along, which is where they belong.
		*/
		function DetailActions({ skill, skills, t }) {
			const isBusy = skills.busyPath === skill.path;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				skill.group === "registered" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
					disabled: isBusy,
					onClick: () => {
						skills.unregister(skill);
					},
					children: t("btnUnregister")
				}) : null,
				skill.untracked === true ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
					disabled: isBusy,
					onClick: () => {
						skills.verify(skill);
					},
					children: t("btnVerify")
				}) : null,
				skill.group === "stored" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfirmButton, {
					variant: "danger",
					label: t("delete"),
					confirmLabel: t("confirmDelete"),
					disabled: isBusy,
					onConfirm: () => {
						skills.remove(skill);
					}
				}) : null
			] });
		}
		function SkillDetail({ detail, path, fallback, t }) {
			const d = detail && detail.path === path ? detail.data : null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: settings_card_module_css_default.detail,
				children: d === null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: t("loading") }) : d && d.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: d.error }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.name,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: settings_card_module_css_default.nameText,
							children: d.description || fallback
						})
					}),
					d.whenToUse ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.desc,
						children: [
							t("detailWhenToUse"),
							": ",
							d.whenToUse
						]
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("pre", {
						className: settings_card_module_css_default.pre,
						children: d.content || ""
					})
				] })
			});
		}
		//#endregion
		//#region src/client/shared/constants.ts
		/** Fresh editor state — a new object per call so callers never share it. */
		function emptyMcpForm() {
			return {
				name: "",
				transport: "stdio",
				command: "",
				args: "",
				env: "",
				cwd: "",
				url: "",
				headers: "",
				mode: "form",
				json: ""
			};
		}
		/** The four management surfaces, in tab order. */
		const TABS = [
			"skills",
			"mcp",
			"cli",
			"guide"
		];
		/** Tab captions as locale keys (bilingual through the plugin's dictionary). */
		const TAB_LABELS = {
			skills: "tabSkills",
			mcp: "tabMcp",
			cli: "tabCli",
			guide: "tabGuide"
		};
		/** MCP server runtime status → locale key. */
		const MCP_STATUS_LABEL = {
			connecting: "stConnecting",
			running: "stRunning",
			failed: "stFailed",
			stopped: "stStopped"
		};
		/**
		* The two states of a local CLI's announcement switch.
		*
		* A CLI is installed and run by the system — this plugin can neither start nor
		* stop it. The switch therefore controls exactly one thing: whether the CLI is
		* listed in the announcement handed to every agent (公告), or left out of it
		* (隐藏). Distinct from the plugin's own 「向 AI 公告」 switch, which announces
		* the plugin's capabilities rather than one tool.
		*/
		const CLI_ANNOUNCE = {
			on: "cliAdvertised",
			off: "cliHidden"
		};
		/** Locale key for a CLI's announcement flag; absent or unrecognized → 隐藏. */
		function cliAnnounceLabel(advertised) {
			return advertised ? CLI_ANNOUNCE.on : CLI_ANNOUNCE.off;
		}
		//#endregion
		//#region src/client/features/mcp/McpPanel.tsx
		/**
		* MCP tab view, split into two sub-pages.
		*
		* 「管理」 is the list: one switch per row (激活 / 归档) plus delete — editing an
		* existing definition is deliberately not offered yet, so the row stays a
		* single decision. 「新建」 is the form / JSON editor that creates a definition.
		*
		* Presentation over {@link UseMcp}: the editor's mode toggle and the connect
		* test both live in the hook, so this file stays declarative.
		*/
		/** MCP tab. */
		function McpPanel({ mcp, t }) {
			const { form, patchForm } = mcp;
			const [sub, setSub] = (0, react.useState)("manage");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.panel,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: settings_card_module_css_default.tabs,
					role: "tablist",
					children: ["manage", "create"].map((id) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": sub === id,
						className: sub === id ? settings_card_module_css_default.tabActive : settings_card_module_css_default.tab,
						onClick: () => {
							setSub(id);
						},
						children: t(id === "manage" ? "mcpTabManage" : "mcpTabCreate")
					}, id))
				}), sub === "manage" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.section,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.inline,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.hGrow,
									children: [t("panelMcp"), mcp.total > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: settings_card_module_css_default.count,
										children: format(t("listCount"), { n: mcp.total })
									}) : null]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: settings_card_module_css_default.inputGrow,
									placeholder: t("phSearchServer"),
									value: mcp.query,
									onChange: (e) => {
										mcp.setQuery(e.target.value);
									}
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									onClick: mcp.reload,
									disabled: mcp.refreshing,
									children: t("refresh")
								})
							]
						}),
						mcp.message ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: mcp.message }) : null,
						mcp.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: mcp.error }) : null,
						mcp.loading ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Loading, { t }) : mcp.servers.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, { title: mcp.total === 0 ? t("emptyMcp") : t("emptyMcpMatch") }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.card,
							children: mcp.servers.map((s) => {
								const statusKey = MCP_STATUS_LABEL[s.status];
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.row,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.main,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: settings_card_module_css_default.name,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: settings_card_module_css_default.nameText,
													children: [s.name, s.archived ? t("suffixArchived") : ""]
												}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: settings_card_module_css_default.status,
													children: s.archived ? t("stNotConnected") : statusKey ? t(statusKey) : s.status
												})]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: settings_card_module_css_default.desc,
												children: [s.transport, s.transport === "stdio" ? " · " + (s.command || "") : " · " + (s.url || "")]
											}),
											s.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: s.error }) : null
										]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.actions,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Switch, {
											checked: s.enabled,
											onChange: () => {
												mcp.toggle(s);
											}
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfirmButton, {
											variant: "danger",
											label: t("delete"),
											confirmLabel: t("confirmDelete"),
											onConfirm: () => {
												mcp.remove(s);
											}
										})]
									})]
								}, s.name);
							})
						})
					]
				}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.section,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.h,
							children: t("newServer")
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.inline,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
								variant: form.mode === "form" ? "active" : "default",
								onClick: () => {
									patchForm({ mode: "form" });
								},
								children: t("modeForm")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
								variant: form.mode === "json" ? "active" : "default",
								onClick: () => {
									patchForm({ mode: "json" });
								},
								children: t("modeJson")
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.form,
							children: form.mode === "form" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
									label: t("fieldName"),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: settings_card_module_css_default.input,
										value: form.name,
										placeholder: t("phServerName"),
										onChange: (e) => {
											patchForm({ name: e.target.value });
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
									label: t("fieldTransport"),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
										className: settings_card_module_css_default.input,
										value: form.transport,
										onChange: (e) => {
											patchForm({ transport: e.target.value });
										},
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "stdio",
											children: "stdio"
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: "streamable-http",
											children: "streamable-http"
										})]
									})
								}),
								form.transport === "stdio" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
										label: t("fieldCommand"),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											className: settings_card_module_css_default.input,
											value: form.command,
											placeholder: "npx",
											onChange: (e) => {
												patchForm({ command: e.target.value });
											}
										})
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
										label: t("fieldArgs"),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
											className: settings_card_module_css_default.input,
											rows: 2,
											value: form.args,
											placeholder: "-y\n@modelcontextprotocol/server-github",
											onChange: (e) => {
												patchForm({ args: e.target.value });
											}
										})
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
										label: t("fieldEnv"),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
											className: settings_card_module_css_default.input,
											rows: 2,
											value: form.env,
											onChange: (e) => {
												patchForm({ env: e.target.value });
											}
										})
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
										label: t("fieldCwd"),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											className: settings_card_module_css_default.input,
											value: form.cwd,
											onChange: (e) => {
												patchForm({ cwd: e.target.value });
											}
										})
									})
								] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
									label: t("fieldUrl"),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										className: settings_card_module_css_default.input,
										value: form.url,
										placeholder: "http://localhost:3000/mcp",
										onChange: (e) => {
											patchForm({ url: e.target.value });
										}
									})
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
									label: t("fieldHeaders"),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
										className: settings_card_module_css_default.input,
										rows: 2,
										value: form.headers,
										onChange: (e) => {
											patchForm({ headers: e.target.value });
										}
									})
								})] }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.inline,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
										variant: "primary",
										disabled: mcp.busy === "save",
										onClick: () => {
											mcp.save();
											setSub("manage");
										},
										children: mcp.busy === "save" ? t("saving") : t("save")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
										disabled: mcp.busy === "test",
										onClick: mcp.test,
										children: mcp.busy === "test" ? t("testing") : t("testConnect")
									})]
								})
							] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
								className: settings_card_module_css_default.inputMono,
								rows: 12,
								value: form.json,
								placeholder: "{\n  \"name\": \"github\",\n  \"transport\": \"stdio\",\n  \"command\": \"npx\",\n  \"args\": [\"-y\", \"@modelcontextprotocol/server-github\"],\n  \"enabled\": true\n}",
								onChange: (e) => {
									patchForm({ json: e.target.value });
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
								variant: "primary",
								disabled: mcp.busy === "save",
								onClick: () => {
									mcp.save();
									setSub("manage");
								},
								children: mcp.busy === "save" ? t("saving") : t("save")
							})] })
						})
					]
				})]
			});
		}
		//#endregion
		//#region src/client/features/cli/CliPanel.tsx
		/**
		* CLI tab view. Presentation over {@link useCli}; the probe result pane is
		* folded in as a small local sub-component since it is only used here.
		*/
		/** CLI tab. */
		function CliPanel({ cli, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.panel,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.section,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.inline,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.hGrow,
									children: [t("panelCli"), cli.total > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: settings_card_module_css_default.count,
										children: format(t("listCount"), { n: cli.total })
									}) : null]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: settings_card_module_css_default.inputGrow,
									placeholder: t("phSearchCli"),
									value: cli.query,
									onChange: (e) => {
										cli.setQuery(e.target.value);
									}
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
									onClick: cli.reload,
									disabled: cli.refreshing,
									children: t("refresh")
								})
							]
						}),
						cli.message ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: cli.message }) : null,
						cli.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: cli.error }) : null,
						cli.loading ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Loading, { t }) : cli.entries.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, { title: cli.total === 0 ? t("emptyCli") : t("emptyCliMatch") }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.card,
							children: cli.entries.map((entry) => {
								const isOpen = cli.detail !== null && cli.detail.name === entry.name;
								const isRegistry = entry.source === "registry";
								const isVirtual = entry.virtual === true;
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.rowGroup,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.row,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: settings_card_module_css_default.main,
											style: { cursor: "pointer" },
											onClick: () => {
												cli.view(entry.name);
											},
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: settings_card_module_css_default.name,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: settings_card_module_css_default.nameText,
													children: isVirtual ? t("cliVirtualTitle") : entry.name
												}), isVirtual ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: settings_card_module_css_default.status,
													children: entry.exists ? t("stInstalled") : t("stNotFound")
												})]
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
												className: settings_card_module_css_default.desc,
												children: isVirtual ? t("cliVirtualHint") : t(entry.source === "skill" ? "cliSkillSource" : "sourceSystem") + " · " + (entry.path || entry.command)
											})]
										}), isVirtual ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: settings_card_module_css_default.actions,
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Switch, {
													checked: entry.enabled,
													onChange: () => {
														cli.toggle(entry);
													},
													label: t(cliAnnounceLabel(entry.enabled))
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
													onClick: () => {
														cli.view(entry.name);
													},
													children: isOpen ? t("collapse") : t("probe")
												}),
												isRegistry ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfirmButton, {
													variant: "danger",
													label: t("btnUntrackCli"),
													confirmLabel: t("confirmUntrackCli"),
													onConfirm: () => {
														cli.remove(entry);
													}
												}) : null
											]
										})]
									}), isOpen && cli.detail ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CliDetailPane, {
										detail: cli.detail,
										t
									}) : null]
								}, entry.name);
							})
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: settings_card_module_css_default.section,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.h,
						children: t("registerCli")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.card,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.row,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: settings_card_module_css_default.inputGrow,
									placeholder: t("phCliName"),
									value: cli.form.name,
									onChange: (e) => {
										cli.setForm((prev) => ({
											...prev,
											name: e.target.value
										}));
									}
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: settings_card_module_css_default.inputGrow,
									placeholder: t("phCliCall"),
									value: cli.form.command,
									onChange: (e) => {
										cli.setForm((prev) => ({
											...prev,
											command: e.target.value
										}));
									}
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.actions,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
										variant: "primary",
										onClick: cli.addEntry,
										children: t("add")
									})
								})
							]
						})
					})]
				})]
			});
		}
		/** Expanded probe result for one CLI row, with the folded /help section. */
		function CliDetailPane({ detail, t }) {
			const [helpOpen, setHelpOpen] = (0, react.useState)(false);
			if (detail.busy) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: settings_card_module_css_default.detail,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: t("probing") })
			});
			if (detail.error) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: settings_card_module_css_default.detail,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: detail.error })
			});
			const { state, subcommands } = detail;
			const help = subcommands?.help ?? "";
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: settings_card_module_css_default.detail,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateRow, {
						label: t("rowExists"),
						value: state?.exists === false ? t("stNotFound") : t("stInstalled")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateRow, {
						label: t("rowPath"),
						value: state?.path
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateRow, {
						label: t("rowVersion"),
						value: state?.version
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateRow, {
						label: t("rowNeedUpdate"),
						value: state?.needUpdate === true ? t("yesUpdateRecommended") : state?.needUpdate === false ? t("no") : void 0
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateRow, {
						label: t("rowApiKey"),
						value: state?.apiKey?.status ? state.apiKey.status === "configured" ? t("configured") : state.apiKey.status : void 0
					}),
					state?.apiKey?.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateRow, {
						label: t("rowKeyError"),
						value: state.apiKey.error
					}) : null,
					subcommands && subcommands.subcommands.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.inline,
						style: {
							flexWrap: "wrap",
							gap: 6
						},
						children: subcommands.subcommands.map((c) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Badge, { children: c }, c))
					}) : null,
					help !== "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
						onClick: () => {
							setHelpOpen((v) => !v);
						},
						children: helpOpen ? t("collapse") : t("helpToggle")
					}), helpOpen ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("pre", {
						className: settings_card_module_css_default.pre,
						children: help
					}) : null] }) : null
				] })
			});
		}
		//#endregion
		//#region src/client/shared/api.ts
		/**
		* Browser-side client for the `/api/dsh-s-m-c-center` route family.
		*
		* The only data path the tabs use: plain `fetch`, same origin, JSON in and
		* out. Every call funnels through {@link call} so the two failure modes a
		* route can produce — an HTTP status, or a 200 carrying `{ ok: false, error }`
		* — surface the same way, and a failure never arrives as a silent `undefined`.
		*/
		/** Raised for any route call that did not come back as `ok`. */
		var SkillsMcpApiError = class extends Error {
			constructor(message) {
				super(message);
				this.name = "SkillsMcpApiError";
			}
		};
		/** Turn a response into its payload, or throw the reason it failed. */
		async function unwrap(response) {
			let body;
			try {
				body = await response.json();
			} catch {
				throw new SkillsMcpApiError(`HTTP ${response.status}: invalid JSON response`);
			}
			if (response.ok) return body;
			const reported = body?.error;
			throw new SkillsMcpApiError(typeof reported === "string" ? reported : `HTTP ${response.status}`);
		}
		/**
		* One round trip.
		*
		* Routes split into reads (GET, no body) and actions (POST, JSON body); the
		* action routes that take no arguments still send `{}`, so the content-type
		* header always describes what actually went out.
		*/
		async function call(method, path, payload) {
			return unwrap(await fetch(path, payload === void 0 ? { method } : {
				method,
				headers: { "content-type": "application/json" },
				body: JSON.stringify(payload)
			}));
		}
		/** Append `?cwd=` when a workspace path is known (several routes are scoped). */
		function withCwd(path, cwd) {
			return cwd ? `${path}?cwd=${encodeURIComponent(cwd)}` : path;
		}
		/** `?name=…` plus an optional `&cwd=` for the CLI routes. */
		function withName(path, name, cwd) {
			return path + (`?name=${encodeURIComponent(name)}` + (cwd ? `&cwd=${encodeURIComponent(cwd)}` : ""));
		}
		/** The browser half's only data entry point. */
		var SkillsMcpApi = class {
			async listSkills(cwd) {
				return (await call("GET", withCwd(SMC_API.skills, cwd))).items;
			}
			/**
			* Skills dsh itself provides, minus the names this manager owns.
			*
			* Read-only by construction: there is no matching write call, because these
			* bodies live in npm packages and this plugin has no business touching them.
			*/
			async listProvidedSkills(cwd) {
				return (await call("GET", withCwd(SMC_API.skillProvided, cwd))).items;
			}
			async readSkill(path) {
				return (await call("POST", SMC_API.skillRead, { path })).skill;
			}
			/** Native → stored: canonical copy into the store, link back in place. */
			async migrateSkill(path, kind, source) {
				return (await call("POST", SMC_API.skillMigrate, {
					path,
					kind,
					source
				})).slug;
			}
			/** Create (or confirm) the `~/.dsh/skills/<slug>` link. */
			async linkSkill(slug) {
				await call("POST", SMC_API.skillLink, { slug });
			}
			/** Remove the link (the canonical copy is never touched). */
			async unlinkSkill(slug) {
				await call("POST", SMC_API.skillUnlink, { slug });
			}
			/** Verify one link (resolves? target alive? tracked?). */
			async verifyLink(slug) {
				return (await call("POST", SMC_API.skillVerify, { slug })).result;
			}
			/** Delete an untracked link (one the ledger has no record of). */
			async deleteUntrackedLink(path) {
				await call("POST", SMC_API.skillDeleteLink, { path });
			}
			/**
			* Delete one **stored** skill by slug. Only the store's canonical copies are
			* addressable this way — a native or registered skill is the user's (or
			* another tool's) file and is never removed by this plugin.
			*/
			async deleteSkill(slug) {
				await call("POST", SMC_API.skillDelete, { slug });
			}
			async scanSkills(dir) {
				return (await call("POST", SMC_API.skillScan, { dir })).items;
			}
			/** Register external skills — the canonical copy stays where it is. */
			async registerSkills(items) {
				return (await call("POST", SMC_API.skillRegister, { items })).results;
			}
			/** Drop a registry entry (and its link, when one exists). */
			async unregisterSkill(slug) {
				await call("POST", SMC_API.skillUnregister, { slug });
			}
			/**
			* Traceability pass: is there a row for every registered record, and does
			* each surviving one still resolve?
			*
			* Takes `cwd` for the same reason the list call does: the pass compares the
			* registry against the rows *the panel is showing*, project-level roots
			* included, so scanning without a cwd would leave those rows out and let
			* their records be mistaken for orphans.
			*
			* Returns the orphan count alongside the verdicts: a pass that quietly
			* dropped records has something to report, not just a list of healthy rows.
			*/
			async refreshRegistry(cwd) {
				return await call("POST", withCwd(SMC_API.skillRefresh, cwd), {});
			}
			/** One conversation's selection: the effective set plus how it differs. */
			async getContext(sessionId) {
				return await call("POST", SMC_API.contextsGet, { sessionId });
			}
			/** Flip one slug in one conversation; applied live when it is running. */
			async toggleContext(sessionId, slug) {
				return await call("POST", SMC_API.contextsToggle, {
					sessionId,
					slug
				});
			}
			/**
			* Drop one conversation's own selection, so it follows the default again.
			* The escape hatch for a conversation that pinned a default it can no longer
			* turn off.
			*/
			async resetContext(sessionId) {
				return await call("POST", SMC_API.contextsReset, { sessionId });
			}
			async storeStatus() {
				return (await call("GET", SMC_API.skillStore)).store;
			}
			/** Undo the one-shot migration: every stored skill returns to its origin. */
			async rollbackStore() {
				return (await call("POST", SMC_API.skillRollback, {})).result;
			}
			/** Run the one-shot migration again — the undo for {@link rollbackStore}. */
			async reMigrateStore() {
				return (await call("POST", SMC_API.skillRemigrate, {})).result;
			}
			async listMcp() {
				return (await call("GET", SMC_API.mcp)).servers;
			}
			async saveMcp(server) {
				await call("POST", SMC_API.mcpSave, { server });
			}
			/** Activate (true) or archive (false) one definition. */
			async setMcpEnabled(name, enabled) {
				await call("POST", SMC_API.mcpEnabled, {
					name,
					enabled
				});
			}
			async deleteMcp(name) {
				await call("POST", SMC_API.mcpDelete, { name });
			}
			/** Restore the whole archive at once; returns how many came back. */
			async restoreAllMcp() {
				return (await call("POST", SMC_API.mcpRestoreAll, {})).restored;
			}
			async testMcp(server) {
				return (await call("POST", SMC_API.mcpTest, { server })).test;
			}
			async listCli(cwd) {
				return (await call("GET", withCwd(SMC_API.cli, cwd))).items;
			}
			async cliState(name, cwd) {
				return (await call("GET", withName(SMC_API.cliState, name, cwd))).state;
			}
			async cliSubcommands(name, cwd) {
				return (await call("GET", withName(SMC_API.cliSubcommands, name, cwd))).subcommands;
			}
			async saveCli(entry) {
				await call("POST", SMC_API.cliSave, { entry });
			}
			async setCliEnabled(name, enabled) {
				await call("POST", SMC_API.cliEnabled, {
					name,
					enabled
				});
			}
			async deleteCli(name) {
				await call("POST", SMC_API.cliDelete, { name });
			}
			/** Both probe halves in one round trip (state + subcommands). */
			async probeCli(name, cwd) {
				const body = await call("POST", SMC_API.cliProbe, {
					name,
					cwd
				});
				return {
					state: body.state,
					subcommands: body.subcommands
				};
			}
			async getSettings() {
				return (await call("GET", SMC_API.settings)).settings;
			}
			async saveSettings(settings) {
				return (await call("POST", SMC_API.settingsSave, { settings })).settings;
			}
		};
		//#endregion
		//#region src/client/shared/useApi.ts
		/**
		* The single owner of the HTTP client instance.
		*
		* Every data-access hook imports the client from here, so exactly one
		* SkillsMcpApi object exists per browser bundle (the old module created it in
		* the component file, which mixed transport concerns into the view layer).
		*/
		/** Stateless fetch client over the /api/dsh-s-m-c-center routes. */
		const api = new SkillsMcpApi();
		//#endregion
		//#region src/client/features/guide/GuidePanel.tsx
		/**
		* Guide tab. Two halves, in this order:
		*
		* 1. How the plugin works — one top-level heading per tool family (skills /
		*    MCP servers / local CLI tools) plus a "where the data lives" section, each
		*    explained by second-level topics. The copy that used to sit on the three
		*    management tabs lives here, so those tabs stay purely operational.
		* 2. Uninstall preparation — the escape hatch itself: give back skills ("撤销
		*    迁移" / "迁移"), inject every archived MCP server back, and list the files
		*    that must be removed by hand.
		*
		* The two heading levels are visually distinct on purpose (`.docH1` for the
		* families, `.groupH` for the topics inside them).
		*
		* Presentation over the skills/mcp hooks the shell already owns: this panel
		* triggers the shared API and asks the shell to bump its refresh counter, so
		* the other tabs stay in step without extra fetching.
		*/
		/** A second-level topic: heading plus its paragraph. */
		/**
		* One topic inside a family card: its name, the sentence that answers "what
		* does this control do", and any facts worth stating outright.
		*
		* A topic is a **row of the card**, not a heading with a paragraph under it,
		* so a family reads as one surface with a few topics in it — the same shape
		* the three management tabs use. Facts are a list because they are things to
		* check off, not a paragraph to parse.
		*/
		function Topic({ h, p, facts = [] }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.topic,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.topicHead,
						children: h
					}),
					p ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.descWrap,
						children: p
					}) : null,
					facts.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: settings_card_module_css_default.factList,
						children: facts.map((fact) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: fact }, fact))
					}) : null
				]
			});
		}
		/** Guide tab. */
		function GuidePanel({ skills, mcp, settings, refresh, t }) {
			const [busy, setBusy] = (0, react.useState)("");
			const [message, setMessage] = (0, react.useState)("");
			const store = skills.store;
			const storeRoot = store?.root || "~/.dsh/S-M-C";
			const storeCount = store?.count ?? 0;
			const archivedCount = mcp.servers.filter((s) => s.archived).length;
			const canRollback = storeCount > 0;
			const canMigrate = storeCount === 0 && skills.userUnmanaged > 0;
			const canRestoreMcp = archivedCount > 0;
			const nothingToDo = !canRollback && !canMigrate && !canRestoreMcp;
			const run = (which, action) => {
				setBusy(which);
				setMessage("");
				action().catch((e) => {
					setMessage(errorText(e));
				}).finally(() => {
					setBusy("");
					refresh();
				});
			};
			const doRollback = () => run("rollback", async () => {
				const op = await api.rollbackStore();
				setMessage(op.failures.length === 0 ? format(t("msgRollbackOk"), { moved: op.moved }) : format(t("msgRollbackPartial"), {
					moved: op.moved,
					failed: op.failures.length
				}));
			});
			const doMigrate = () => run("migrate", async () => {
				const op = await api.reMigrateStore();
				setMessage(format(t("msgMigrateDone"), { moved: op.moved }));
			});
			const doRestore = () => run("restore", async () => {
				const restored = await api.restoreAllMcp();
				setMessage(format(t("msgRestoreDone"), { restored }));
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.panel,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.hGrow,
								children: t("panelGuide")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.descWrap,
								children: t("guideIntro")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.descWrap,
								children: [
									t("starNoteA"),
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
										className: settings_card_module_css_default.starLink,
										href: "https://github.com/YpipaQ/dsh-s-m-c-center",
										target: "_blank",
										rel: "noreferrer",
										children: "⭐ Star"
									}),
									" ",
									t("starNoteB")
								]
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.groupH,
							children: t("guideSkillsH")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.card,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
									h: t("guideStoreH"),
									p: t("guideStoreP"),
									facts: [
										t("guideStoreA"),
										t("guideStoreB"),
										t("guideStoreC")
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
									h: t("guideEnableH"),
									p: t("guideEnableP")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
									h: t("guideSessionH"),
									p: t("guideSessionP"),
									facts: [t("guideSessionA"), t("guideSessionB")]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.groupH,
							children: t("guideMcpH")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.card,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
								h: t("guideConnectH"),
								p: t("guideConnectP")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
								h: t("guideArchiveH"),
								p: t("guideArchiveP")
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.groupH,
							children: t("guideCliH")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.card,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
								h: t("guideDiscoverH"),
								p: t("guideDiscoverP"),
								facts: [t("guideDiscoverA"), t("guideDiscoverB")]
							})
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.groupH,
							children: t("guideDataH")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.card,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Topic, {
								h: t("guideDataP"),
								facts: [t("guideDataA"), t("guideDataB")]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.topic,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.pathList,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.pathMain,
										children: [storeRoot, store === null ? "" : "/"]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: settings_card_module_css_default.pathSub,
										children: t("uninstallFilesList")
									})]
								})
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: settings_card_module_css_default.groupH,
							children: t("announceTitle")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: settings_card_module_css_default.card,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.row,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.main,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: settings_card_module_css_default.descWrap,
										children: settings.value?.announceToAgent === true ? t("announceOnNote") : t("announceOffNote")
									})
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.actions,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Switch, {
										checked: settings.value?.announceToAgent ?? false,
										disabled: settings.loading || settings.saving || settings.value === null,
										onChange: settings.toggleAnnounce,
										label: settings.loading ? t("announceReading") : settings.value?.announceToAgent === true ? t("announceOnState") : t("announceOffState")
									})
								})]
							}), settings.error ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.row,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: settings.error })
							}) : null]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: settings_card_module_css_default.section,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.hGrow,
								children: t("panelUninstall")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: settings_card_module_css_default.descWrap,
								children: t("uninstallIntro")
							}),
							message ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorText, { children: message }) : null,
							nothingToDo ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, { title: t("uninstallNothing") }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.card,
								children: [canRollback || canMigrate ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.row,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.main,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: settings_card_module_css_default.name,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: settings_card_module_css_default.nameText,
												children: t("uninstallSkillsTitle")
											})
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: settings_card_module_css_default.descWrap,
											children: t("uninstallSkillsNote")
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.actions,
										children: [canRollback ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
											variant: "danger",
											disabled: busy !== "",
											onClick: doRollback,
											children: busy === "rollback" ? t("rollingBack") : t("rollback")
										}) : null, canMigrate ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
											variant: "success",
											disabled: busy !== "",
											onClick: doMigrate,
											children: busy === "migrate" ? t("migratingSkills") : t("migrateSkills")
										}) : null]
									})]
								}) : null, canRestoreMcp ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: settings_card_module_css_default.row,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.main,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: settings_card_module_css_default.name,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: settings_card_module_css_default.nameText,
												children: t("uninstallMcpTitle")
											})
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: settings_card_module_css_default.descWrap,
											children: t("uninstallMcpNote")
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: settings_card_module_css_default.actions,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Button, {
											variant: "primary",
											disabled: busy !== "",
											onClick: doRestore,
											children: busy === "restore" ? t("restoringMcp") : t("restoreAllMcp")
										})
									})]
								}) : null]
							}) }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: settings_card_module_css_default.section,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.groupH,
									children: t("uninstallFilesTitle")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: settings_card_module_css_default.card,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: settings_card_module_css_default.topic,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
												className: settings_card_module_css_default.descWrap,
												children: t("uninstallFilesNote")
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
												className: settings_card_module_css_default.pathList,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
													className: settings_card_module_css_default.pathMain,
													children: [storeRoot, store === null ? "" : "/"]
												}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
													className: settings_card_module_css_default.pathSub,
													children: t("uninstallFilesList")
												})]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
												className: settings_card_module_css_default.descWrap,
												children: t("uninstallSettingsPath")
											})
										]
									})
								})]
							})
						]
					})
				]
			});
		}
		//#endregion
		//#region src/client/shared/useAsyncList.ts
		/**
		* Generic "fetch a list on mount / on dependency change" hook.
		*
		* All three panels previously hand-rolled the same shape: a `{loading, items,
		* error}` record, a `load()` that resets it, and a useEffect keyed on the
		* current cwd plus a refresh counter. This factors that out once.
		*
		* Two loading notions are kept apart on purpose. A refetch that follows a local
		* action (toggling a switch, deleting a row) must not blank the panel: the list
		* stays on screen and is simply replaced once the fresh payload lands. Only the
		* very first fetch — where there is genuinely nothing to show — reports
		* `loading`, so the panels' loading placeholder never appears mid-session.
		*/
		/**
		* Fetch a list whenever a dependency changes (or `reload()` is called).
		*
		* @param fetcher - Returns the list. Must be stable or declared inline; it is
		*   read through a ref so an inline closure does not retrigger the effect.
		* @param deps - Values whose change should refetch (cwd, refresh counter, …).
		*/
		function useAsyncList(fetcher, deps) {
			const [state, setState] = (0, react.useState)({
				loading: true,
				refreshing: true,
				items: [],
				error: ""
			});
			const fetcherRef = (0, react.useRef)(fetcher);
			fetcherRef.current = fetcher;
			const run = (0, react.useCallback)(() => {
				setState((prev) => ({
					...prev,
					refreshing: true,
					error: ""
				}));
				fetcherRef.current().then((items) => {
					setState({
						loading: false,
						refreshing: false,
						items,
						error: ""
					});
				}).catch((e) => {
					setState((prev) => ({
						loading: false,
						refreshing: false,
						items: prev.items,
						error: errorText(e)
					}));
				});
			}, []);
			(0, react.useEffect)(() => {
				run();
			}, deps);
			const setItems = (0, react.useCallback)((next) => {
				setState((prev) => ({
					...prev,
					items: typeof next === "function" ? next(prev.items) : next
				}));
			}, []);
			return {
				...state,
				reload: run,
				setItems
			};
		}
		//#endregion
		//#region src/client/features/skills/useSkills.ts
		/**
		* Skills tab state: the four-group skill list, the detail pane, the
		* scan/register flow and the toolbar filters.
		*
		* The view layer receives ready-to-render values (`filtered`, `groups`) plus
		* the action callbacks; it never touches the API client or the raw fetch shape.
		*/
		/** Group captions as locale keys; the panel resolves them with `t`. */
		const GROUP_ORDER = [
			{
				level: "user",
				group: "native",
				label: "levelUser"
			},
			{
				level: "user",
				group: "stored",
				label: "levelStore"
			},
			{
				level: "user",
				group: "registered",
				label: "groupRegistered"
			},
			{
				level: "project",
				label: "levelProject"
			}
		];
		/** Skills tab controller. */
		function useSkills(options) {
			const { cwd, refreshKey, pickDirectory, t } = options;
			const list = useAsyncList(() => api.listSkills(cwd), [cwd, refreshKey]);
			const providedList = useAsyncList(() => api.listProvidedSkills(cwd), [cwd, refreshKey]);
			const [query, setQuery] = (0, react.useState)("");
			const [busyPath, setBusyPath] = (0, react.useState)("");
			const [message, setMessage] = (0, react.useState)("");
			const [detailPath, setDetailPath] = (0, react.useState)(null);
			const [detail, setDetail] = (0, react.useState)(null);
			const [store, setStore] = (0, react.useState)(null);
			const [scan, setScan] = (0, react.useState)({
				dir: "",
				busy: false,
				items: [],
				selected: {},
				error: "",
				note: "",
				pickerUnavailable: false
			});
			const reloadStore = (0, react.useCallback)(() => {
				api.storeStatus().then(setStore).catch(() => {
					setStore(null);
				});
			}, []);
			const reloadList = list.reload;
			const reloadAll = (0, react.useCallback)(() => {
				reloadList();
				reloadStore();
			}, [reloadList, reloadStore]);
			(0, react.useEffect)(() => {
				reloadStore();
			}, [refreshKey, reloadStore]);
			/** Run one mutation against the API, then refresh list + banner. */
			const act = (0, react.useCallback)((skill, run, done) => {
				setBusyPath(skill.path);
				setMessage("");
				run().then((result) => {
					setBusyPath("");
					const note = done?.(result);
					if (typeof note === "string") setMessage(note);
					reloadAll();
				}).catch((e) => {
					setBusyPath("");
					setMessage(errorText(e));
				});
			}, [reloadAll]);
			const link = (0, react.useCallback)((skill) => {
				act(skill, () => api.linkSkill(skill.slug ?? ""));
			}, [act]);
			const unlink = (0, react.useCallback)((skill) => {
				act(skill, () => api.unlinkSkill(skill.slug ?? ""));
			}, [act]);
			const migrate = (0, react.useCallback)((skill) => {
				act(skill, () => api.migrateSkill(skill.path, skill.kind, skill.source));
			}, [act]);
			const unregister = (0, react.useCallback)((skill) => {
				act(skill, () => api.unregisterSkill(skill.slug ?? ""));
			}, [act]);
			const verify = (0, react.useCallback)((skill) => {
				const key = skill.slug ?? skill.path;
				act(skill, () => api.verifyLink(key), (result) => {
					const v = result;
					if (!v.ok) return errorText(v.reason ?? "verify failed");
					return v.tracked ? t("msgVerifyTracked") + (v.target ?? "") : t("msgVerifyUntracked") + (v.target ?? "");
				});
			}, [act, t]);
			const deleteUntracked = (0, react.useCallback)((skill) => {
				act(skill, () => api.deleteUntrackedLink(skill.path));
			}, [act]);
			const refreshRegistry = (0, react.useCallback)(() => {
				setMessage("");
				api.refreshRegistry(cwd).then(({ results, pruned }) => {
					const missing = results.filter((r) => !r.ok);
					let text;
					if (missing.length > 0) text = format(t("msgRefreshMissing"), { n: missing.length }) + " " + missing.map((m) => m.name).join(", ");
					else text = format(t("msgRefreshOk"), { n: results.length });
					if (pruned > 0) text += " " + format(t("msgRefreshPruned"), { n: pruned });
					setMessage(text);
					reloadAll();
				}).catch((e) => {
					setMessage(errorText(e));
				});
			}, [
				cwd,
				reloadAll,
				t
			]);
			const remove = (0, react.useCallback)((skill) => {
				act(skill, () => api.deleteSkill(skill.slug ?? ""));
			}, [act]);
			const view = (0, react.useCallback)((skill) => {
				if (detailPath === skill.path) {
					setDetailPath(null);
					setDetail(null);
					return;
				}
				setDetailPath(skill.path);
				setDetail(null);
				api.readSkill(skill.path).then((data) => {
					setDetail({
						path: skill.path,
						data
					});
				}).catch((e) => {
					setDetail({
						path: skill.path,
						data: { error: errorText(e) }
					});
				});
			}, [detailPath]);
			const setScanDir = (0, react.useCallback)((dir) => {
				setScan((prev) => ({
					...prev,
					dir,
					error: ""
				}));
			}, []);
			const chooseDir = (0, react.useCallback)(() => {
				pickDirectory().then((path) => {
					if (path) setScan((prev) => ({
						...prev,
						dir: path,
						error: ""
					}));
				}).catch((e) => {
					setScan((prev) => ({
						...prev,
						...pickFailureState(e)
					}));
				});
			}, [pickDirectory]);
			const doScan = (0, react.useCallback)(() => {
				setScan((prev) => {
					const dir = prev.dir.trim();
					if (!dir) return {
						...prev,
						error: t("msgEnterDir")
					};
					api.scanSkills(dir).then((items) => {
						setScan((cur) => ({
							...cur,
							busy: false,
							items,
							selected: {},
							note: items.length === 0 ? t("msgNoImportable") : ""
						}));
					}).catch((e) => {
						setScan((cur) => ({
							...cur,
							busy: false,
							items: [],
							error: errorText(e)
						}));
					});
					return {
						...prev,
						busy: true,
						items: [],
						error: "",
						note: ""
					};
				});
			}, [t]);
			const toggleSelect = (0, react.useCallback)((sourcePath) => {
				setScan((prev) => {
					const selected = { ...prev.selected };
					if (selected[sourcePath]) delete selected[sourcePath];
					else selected[sourcePath] = true;
					return {
						...prev,
						selected
					};
				});
			}, []);
			const doRegister = (0, react.useCallback)(() => {
				setScan((prev) => {
					const chosen = prev.items.filter((it) => prev.selected[it.sourcePath] && !it.oversize);
					if (chosen.length === 0) return {
						...prev,
						error: t("msgSelectFirst")
					};
					api.registerSkills(chosen.map((it) => ({
						sourcePath: it.sourcePath,
						kind: it.kind
					}))).then((results) => {
						const registered = results.filter((x) => x.ok).length;
						setScan((cur) => ({
							...cur,
							busy: false,
							selected: {},
							note: format(t("msgRegistered"), { n: registered })
						}));
						reloadAll();
					}).catch((e) => {
						setScan((cur) => ({
							...cur,
							busy: false,
							error: errorText(e)
						}));
					});
					return {
						...prev,
						busy: true,
						error: ""
					};
				});
			}, [reloadAll, t]);
			const filtered = (0, react.useMemo)(() => {
				const q = normalizeQuery(query);
				return list.items.filter((it) => q === "" || it.name.toLowerCase().includes(q));
			}, [list.items, query]);
			const groups = (0, react.useMemo)(() => {
				return GROUP_ORDER.map(({ level, group, label }) => ({
					level,
					label: t(label),
					items: filtered.filter((it) => it.level === level && (group === void 0 || it.group === group))
				})).filter((g) => g.items.length > 0);
			}, [filtered, t]);
			const userUnmanaged = (0, react.useMemo)(() => list.items.filter((it) => it.level === "user" && it.group === "native").length, [list.items]);
			return {
				loading: list.loading,
				refreshing: list.refreshing,
				error: list.error,
				filtered,
				groups,
				total: list.items.length,
				userUnmanaged,
				provided: providedList.items,
				reload: reloadAll,
				query,
				setQuery,
				busyPath,
				message,
				link,
				unlink,
				migrate,
				unregister,
				verify,
				deleteUntracked,
				refreshRegistry,
				remove,
				detailPath,
				detail,
				view,
				store,
				scan,
				setScanDir,
				chooseDir,
				doScan,
				toggleSelect,
				doRegister
			};
		}
		//#endregion
		//#region src/client/features/skills/useContexts.ts
		/**
		* Conversation-context state for the session default: the skills every
		* conversation without a row of its own inherits.
		*
		* All of it lives in **one relay table on the host** (`$STORE_ROOT/
		* contexts.json`, keyed by session id), which is why this hook takes no cwd:
		* the settings page and the sidebar read the same document, so one switch can
		* no longer show two answers. The panel exposes the default alone — a
		* conversation's own selection is the agent's business.
		*/
		/** Session id the session default lives under (host mirror). */
		const DEFAULT_CONTEXT_ID = "_default";
		function useContexts(options) {
			const { refreshKey, skills, t } = options;
			const [checked, setChecked] = (0, react.useState)({});
			const [defaultCount, setDefaultCount] = (0, react.useState)(0);
			const [busySlug, setBusySlug] = (0, react.useState)("");
			const [message, setMessage] = (0, react.useState)("");
			const [tablePath, setTablePath] = (0, react.useState)("");
			const adopt = (0, react.useCallback)((selected, table) => {
				const next = {};
				for (const slug of selected) next[slug] = true;
				setChecked(next);
				setDefaultCount(selected.length);
				setTablePath(table);
			}, []);
			const reload = (0, react.useCallback)(() => {
				api.getContext(DEFAULT_CONTEXT_ID).then((body) => {
					adopt(body.selection.selected, body.table);
				}).catch(() => {
					setChecked({});
					setDefaultCount(0);
				});
			}, [adopt]);
			(0, react.useEffect)(() => {
				reload();
			}, [refreshKey, reload]);
			const toggle = (0, react.useCallback)((slug) => {
				setBusySlug(slug);
				setMessage("");
				api.toggleContext(DEFAULT_CONTEXT_ID, slug).then((body) => {
					adopt(body.selection.selected, body.table);
					setBusySlug("");
					setMessage(format(t("msgContextApplied"), {
						n: body.selection.selected.length,
						state: body.applied ? t("msgContextLive") : t("msgContextSaved")
					}));
				}).catch((e) => {
					setBusySlug("");
					setMessage(errorText(e));
				});
			}, [adopt, t]);
			return {
				checked,
				defaultCount,
				candidates: (0, react.useMemo)(() => skills.filter((s) => s.level === "user" && s.linked && typeof s.slug === "string" && s.slug !== ""), [skills]),
				busySlug,
				message,
				tablePath,
				reload,
				toggle
			};
		}
		//#endregion
		//#region src/client/features/mcp/useMcp.ts
		/**
		* MCP tab state: the server list, the create/edit editor (form + JSON modes)
		* and the connect-test action.
		*/
		/** MCP tab controller. */
		function useMcp(options) {
			const { refreshKey, t } = options;
			const list = useAsyncList(() => api.listMcp(), [refreshKey]);
			const [form, setForm] = (0, react.useState)(emptyMcpForm);
			const [busy, setBusy] = (0, react.useState)("");
			const [message, setMessage] = (0, react.useState)("");
			const [query, setQuery] = (0, react.useState)("");
			const patchForm = (0, react.useCallback)((p) => {
				setForm((prev) => ({
					...prev,
					...p
				}));
			}, []);
			const buildServer = (0, react.useCallback)(() => {
				if (form.mode === "json") try {
					return JSON.parse(form.json);
				} catch (e) {
					setMessage(format(t("msgJsonFailed"), { error: errorText(e) }));
					return null;
				}
				const server = {
					name: form.name.trim(),
					transport: form.transport,
					enabled: true
				};
				if (form.transport === "stdio") {
					server.command = form.command.trim();
					server.args = form.args.split(/\n/).map((l) => l.trim()).filter((l) => l !== "");
					server.cwd = form.cwd.trim();
					server.env = parseKv(form.env);
				} else {
					server.url = form.url.trim();
					server.headers = parseKv(form.headers);
				}
				return server;
			}, [form, t]);
			const save = (0, react.useCallback)(() => {
				const server = buildServer();
				if (!server) return;
				setBusy("save");
				setMessage("");
				api.saveMcp(server).then(() => {
					setBusy("");
					setMessage(format(t("msgSaved"), { name: server.name }));
					setForm(emptyMcpForm());
					list.reload();
				}).catch((e) => {
					setBusy("");
					setMessage(errorText(e));
				});
			}, [
				buildServer,
				list,
				t
			]);
			const test = (0, react.useCallback)(() => {
				const server = buildServer();
				if (!server) return;
				setBusy("test");
				setMessage("");
				api.testMcp(server).then((r) => {
					setBusy("");
					setMessage(r.ok ? t("msgConnectOk") : format(t("msgConnectFailed"), { error: r.error || "unknown error" }));
				}).catch((e) => {
					setBusy("");
					setMessage(errorText(e));
				});
			}, [buildServer, t]);
			const toggle = (0, react.useCallback)((s) => {
				const next = !s.enabled;
				setMessage("");
				const flip = (enabled) => (items) => items.map((it) => it.name === s.name ? {
					...it,
					enabled
				} : it);
				list.setItems(flip(next));
				api.setMcpEnabled(s.name, next).then(() => {
					setMessage(format(next ? t("msgActivated") : t("msgArchived"), { name: s.name }));
					list.reload();
				}).catch((e) => {
					list.setItems(flip(s.enabled));
					setMessage(errorText(e));
				});
			}, [list, t]);
			const remove = (0, react.useCallback)((s) => {
				setMessage("");
				api.deleteMcp(s.name).then(() => {
					list.reload();
				}).catch((e) => {
					setMessage(errorText(e));
				});
			}, [list]);
			const edit = (0, react.useCallback)((s) => {
				setForm({
					name: s.name,
					transport: s.transport || "stdio",
					command: s.command || "",
					args: (s.args || []).join("\n"),
					env: kvText(s.env),
					cwd: s.cwd || "",
					url: s.url || "",
					headers: kvText(s.headers),
					mode: "form",
					json: JSON.stringify(s, null, 2)
				});
			}, []);
			const servers = (0, react.useMemo)(() => {
				const q = normalizeQuery(query);
				return list.items.filter((s) => q === "" || s.name.toLowerCase().includes(q));
			}, [list.items, query]);
			return {
				loading: list.loading,
				refreshing: list.refreshing,
				error: list.error,
				servers,
				total: list.items.length,
				reload: list.reload,
				query,
				setQuery,
				message,
				form,
				patchForm,
				busy,
				save,
				test,
				toggle,
				remove,
				edit
			};
		}
		//#endregion
		//#region src/client/features/cli/useCli.ts
		/**
		* CLI tab state: the discovered/registered CLI list, the on-demand probe
		* (existence / version / subcommands) and the registry add/remove flow.
		*/
		/** CLI tab controller. */
		function useCli(options) {
			const { cwd, refreshKey, t } = options;
			const list = useAsyncList(() => api.listCli(cwd), [cwd, refreshKey]);
			const [form, setForm] = (0, react.useState)({
				name: "",
				command: ""
			});
			const [detail, setDetail] = (0, react.useState)(null);
			const [message, setMessage] = (0, react.useState)("");
			const [query, setQuery] = (0, react.useState)("");
			const probe = (0, react.useCallback)((name) => {
				setDetail((prev) => ({
					name,
					busy: true,
					error: "",
					...prev && prev.name === name ? prev : {}
				}));
				api.probeCli(name, cwd).then((r) => {
					setDetail({
						name,
						state: r.state,
						subcommands: r.subcommands,
						busy: false,
						error: ""
					});
				}).catch((e) => {
					setDetail({
						name,
						busy: false,
						error: errorText(e)
					});
				});
			}, [cwd]);
			const view = (0, react.useCallback)((name) => {
				if (detail && detail.name === name) {
					setDetail(null);
					return;
				}
				probe(name);
			}, [detail, probe]);
			const toggle = (0, react.useCallback)((entry) => {
				setMessage("");
				const flip = (enabled) => (items) => items.map((it) => it.name === entry.name ? {
					...it,
					enabled
				} : it);
				list.setItems(flip(!entry.enabled));
				api.setCliEnabled(entry.name, !entry.enabled).then(() => {
					list.reload();
				}).catch((e) => {
					list.setItems(flip(entry.enabled));
					setMessage(errorText(e));
				});
			}, [list]);
			const remove = (0, react.useCallback)((entry) => {
				if (entry.source !== "registry") return;
				setMessage("");
				api.deleteCli(entry.name).then(() => {
					list.reload();
					setDetail(null);
				}).catch((e) => {
					setMessage(errorText(e));
				});
			}, [list]);
			const addEntry = (0, react.useCallback)(() => {
				const name = form.name.trim();
				const command = form.command.trim() || name;
				if (!name) {
					setMessage(t("msgEnterCliName"));
					return;
				}
				setMessage("");
				api.saveCli({
					name,
					command,
					enabled: true
				}).then(() => {
					setForm({
						name: "",
						command: ""
					});
					list.reload();
				}).catch((e) => {
					setMessage(errorText(e));
				});
			}, [
				form,
				list,
				t
			]);
			const entries = (0, react.useMemo)(() => {
				const q = normalizeQuery(query);
				return list.items.filter((it) => q === "" || it.name.toLowerCase().includes(q) || (it.skill || "").toLowerCase().includes(q));
			}, [list.items, query]);
			return {
				loading: list.loading,
				refreshing: list.refreshing,
				error: list.error,
				entries,
				total: list.items.length,
				reload: list.reload,
				query,
				setQuery,
				message,
				detail,
				view,
				toggle,
				remove,
				form,
				setForm,
				addEntry
			};
		}
		//#endregion
		//#region src/client/shared/useManagerSettings.ts
		/**
		* Own-settings state: the plugin's settings.json in the unified store
		* ($STORE_ROOT/settings.json), read and written through the host routes.
		*
		* The write path is optimistic-free on purpose: the Host round-trips the
		* persisted record, and the Host side re-applies the system-prompt
		* announcement synchronously, so the returned value is the new truth.
		*/
		/** Read + persist the plugin's own settings block. */
		function useManagerSettings() {
			const [state, setState] = (0, react.useState)({
				loading: true,
				value: null,
				error: "",
				saving: false
			});
			(0, react.useEffect)(() => {
				let alive = true;
				api.getSettings().then((value) => {
					if (alive) setState((prev) => ({
						...prev,
						loading: false,
						value
					}));
				}).catch((e) => {
					if (alive) setState((prev) => ({
						...prev,
						loading: false,
						error: errorText(e)
					}));
				});
				return () => {
					alive = false;
				};
			}, []);
			const { value, saving } = state;
			const toggleAnnounce = (0, react.useCallback)(() => {
				if (!value || saving) return;
				setState((prev) => ({
					...prev,
					saving: true,
					error: ""
				}));
				api.saveSettings({ announceToAgent: !value.announceToAgent }).then((next) => {
					setState({
						loading: false,
						value: next,
						error: "",
						saving: false
					});
				}).catch((e) => {
					setState((prev) => ({
						...prev,
						saving: false,
						error: errorText(e)
					}));
				});
			}, [value, saving]);
			return {
				...state,
				toggleAnnounce
			};
		}
		//#endregion
		//#region src/client/shell/ManagerShell.tsx
		/**
		* Top-level manager shell: the tab bar and the active panel.
		*
		* The shell owns only navigation state (active tab, cross-tab refresh counter).
		* All data state lives in the per-tab hooks, so switching tabs is cheap and the
		* panels stay independent.
		*/
		/** Skills / MCP / CLI manager root. */
		function ManagerShell({ cwd, enabled, pickDirectory, t }) {
			const [tab, setTab] = (0, react.useState)("skills");
			const [refreshKey, setRefreshKey] = (0, react.useState)(0);
			const bump = (0, react.useCallback)(() => {
				setRefreshKey((k) => k + 1);
			}, []);
			const settings = useManagerSettings();
			const skills = useSkills({
				cwd,
				refreshKey,
				pickDirectory,
				t
			});
			const contexts = useContexts({
				refreshKey,
				skills: skills.filtered,
				t
			});
			const mcp = useMcp({
				refreshKey,
				t
			});
			const cli = useCli({
				cwd,
				refreshKey,
				t
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.manager,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: settings_card_module_css_default.tabs,
						role: "tablist",
						children: TABS.map((id) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": tab === id,
							className: tab === id ? settings_card_module_css_default.tabActive : settings_card_module_css_default.tab,
							onClick: () => {
								setTab(id);
							},
							children: t(TAB_LABELS[id])
						}, id))
					}),
					enabled ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: settings_card_module_css_default.disabledBanner,
						role: "status",
						children: t("pluginDisabled")
					}),
					tab === "skills" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SkillsPanel, {
						skills,
						contexts,
						t
					}) : null,
					tab === "mcp" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(McpPanel, {
						mcp,
						t
					}) : null,
					tab === "cli" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CliPanel, {
						cli,
						t
					}) : null,
					tab === "guide" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GuidePanel, {
						skills,
						mcp,
						settings,
						refresh: bump,
						t
					}) : null
				]
			});
		}
		//#endregion
		//#region src/client/shell/SettingsCard.tsx
		/**
		* Render the settings section content.
		* @param props - locale copy, the global useWorkspaces hook, and the picker helper.
		* @returns the section page.
		*/
		function SkillsMcpSection(props) {
			const { t } = props;
			const cwd = props.useWorkspaces((s) => s.items[0]?.path ?? "");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: settings_card_module_css_default.sectionPage,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
						className: settings_card_module_css_default.pageHeading,
						children: t("title")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: settings_card_module_css_default.pageIntro,
						children: t("description")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ManagerShell, {
						cwd,
						enabled: true,
						pickDirectory: props.pickDirectory,
						t
					})
				]
			});
		}
		//#endregion
		//#region src/client/index.ts
		/** Locale namespace this plugin owns. */
		const NS = "dsh-s-m-c-center";
		/** Required services (fiber inject waiting — the runtime must be up first).
		* `settings.section` itself is declared by the settings shell, so mounting
		* only waits on the services this page actually reads. */
		const inject = [
			"slots",
			"locale",
			"remote",
			"remote.directoryPicker"
		];
		/**
		* Mount the settings page.
		* @param ctx - client root context (slots, locale, remote).
		*/
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-s-m-c-center: dictionaries");
			ctx.effect(() => mountConversationPanel(), "dsh-s-m-c-center: conversation panel");
			mountSidebarEntry(ctx, ctx.locale.bind(NS));
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "skills-mcp",
				order: 20,
				label: () => ctx.locale.bind(NS)("title"),
				locale: NS,
				inject: () => ({ pickDirectory: async () => {
					return pickFromResult(await ctx.remote.directoryPicker.pick());
				} })
			}, SkillsMcpSection));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map