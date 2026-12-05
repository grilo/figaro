# Figaro architecture notes

This companion to the [product specification](docs/PROMPT.md) explains Figaro's
architecture decisions, effect boundaries, and data flow. Start with the
[user guides](docs/README.md) for everyday workflows.

For implementation, start with `npm run context` and select a feature route for
source symbols and relevant documentation sections. The full
[feature index](docs/FEATURE_INDEX.md) remains a browsable reference. Its source
map is maintained with structural changes; generated navigation and focused test tooling run only
during
development and add no application assets or runtime dependencies. The compact
CLI and full Markdown index share one map. Optional named JavaScript entry points
are checked with the existing Babel parser; filesystem reads and check execution
remain in the CLI adapter.

## Boundaries and source of truth

Figaro is a Wails desktop application with three layers:

- Go owns vault-scoped filesystem operations, settings, session repair,
  history, native window integration, and browser-backed PDF export.
- The frontend owns the workspace UI, CodeMirror editor, transient editor
  state, rendering, and accessibility behavior.
- The vault is the source of truth for notes and files. Vault-specific settings
  and workspace state live beneath its `.config/` directory rather than in a
  database.
- Device-specific application state is the deliberate exception: native
  window state and the selected PDF-browser executable live in the operating
  system's per-user local application-data directory and are never written
  into or derived from the selected vault.

The Wails asset server embeds `frontend/` at package-build time. Backend code
may use an on-disk fallback during development, but a released application must
not depend on a package manager, content delivery network (CDN), or source
checkout at runtime. `assets_production.go` adds explicit embed patterns for the
generated application entry and all four workers under Wails' `production` tag.
A missing file therefore fails compilation instead of yielding a shell whose
JavaScript entry point cannot load. Source-only backend tests remain available
without generating the frontend.

The composition root separately embeds `wails.json`, validates its
`info.productVersion` through the pure `internal/appinfo` parser, and injects
that immutable value into the Wails facade. The Settings application-version
use case then reads it through the normal backend adapter and presents it only
while the requesting Settings panel is active. Packaged binaries and the About
card therefore share the release metadata source instead of maintaining
another version literal.

Release publication uses the changelog as its single editorial source. The
pure `scripts/releaseNotes.cjs` parser selects one bracketed dated version,
validates its Keep a Changelog category order and non-empty bullet groups, and
returns only that release body. The `.mjs` CLI owns file I/O. Local release
preparation runs the same parser after metadata synchronization and before any
commit or tag; the tag workflow runs it again before verification and uses the
result as the GitHub release body. Creation and retry therefore publish the
same curated Added/Changed/Fixed content rather than GitHub-generated commit
summaries. The metadata synchronizer owns version/date movement and comparison
links from 1.14.0 onward; historical headings remain untouched.

The release workflow verifies backend behavior on Linux, then runs the complete
Go platform contracts on the Windows and macOS build runners before compiling
their packages. Frontend preparation runs synchronously through an explicit
Bash shell on every release build platform, including Windows; PowerShell file
associations must not launch the `.sh` generator outside the build step. Publication
depends on success of the entire build matrix; an ordinary CI failure cannot be
masked by a successful native compile of the same broken platform behavior.

The discoverable release skill lives in `.agents/skills/prepare-figaro-release/`.
Its proposal phase uses `scripts/prepare-release.sh --check` to run the existing
metadata synchronizer and curated-note parser against a disposable copy of the
four release metadata files. `scripts/verify-release.sh` owns the shared effect
sequence for provisional and approved releases; the proposal path never stages,
commits, tags, pushes, or cuts the repository changelog. Finalization applies the
selected metadata and repeats verification before creating refs. User intent,
version recommendation, and approval of the final action belong to the skill;
the shell targets implement the explicit check, local, and publishing operations.
Native checks remain separately recorded where the testing contract requires them.

## Design-system review surface

### Token contract, catalogue and approved components

`frontend/design-system/` owns the canonical token contract,
`primitives.css`, semantic theme surfaces, and the approved component registry.
Both the production application and the static catalogue eagerly load the same
ordered CSS modules recorded by `style-manifest.json`: token defaults first,
base/shell/workspace/editor and focused feature modules next, approved
primitives after feature CSS, and stable theme-surface selectors last. Feature
selectors may keep behavior and deliberate layout dimensions but cannot
redefine primitive state presentation. `frontend/styles.css` is only a
compatibility aggregate for standalone consumers; application startup uses
explicit links, so it does not defer module loading through CSS imports. The
catalogue applies one existing theme stylesheet and renders mostly static
specimens with production classes. A specimen with a meaningful open state
reuses its eagerly imported production controller:
select-only controls use `selectCombobox.js`, retaining the native select as
state while replacing the host-painted popup with the same themed listbox used
by Settings. The adapter measures trigger and menu geometry, while
`core/floatingMenuModel.js` purely chooses above/below placement and viewport
clamping for both trigger-width menus and explicitly sized palettes; fixed popup
positioning escapes scroll-container clipping without changing the approved
picker presentation. `floatingMenu.js` owns that shared body-overlay mount,
scroll/resize tracking, and restoration lifecycle for Settings, Link Style,
native-select replacements, document properties, and Kanban card actions.
Internal popup scrolling skips repositioning because the invoker has not moved.
External scroll/resize and explicit updates measure outer border-box dimensions,
including borders and scrollbar chrome, so repeated placement cannot subtract
those pixels from an already constrained surface.
Mermaid Diagram/Template controls opt into that adapter's approved quiet picker
variant, and Graph search opts into the same quiet field primitive as Search
notes; their feature styles own only sizing and placement.
`colorPalettePicker.js` owns one body-level, accessible
palette lifecycle and reuses the established Kanban swatches for Kanban and
Chart Editor color choices, while feature adapters own only the selected value
and subsequent effect. `catalog.css` is limited to the page shell and to containing open
menus, dialogs, and loaders for inspection.

`approved-components.json` is the architectural gate for the twenty-one accepted
families. Extending it with a family, primitive, or visual variant requires
explicit approval before implementation. Focused tests verify that every
registered selector is implemented in `primitives.css`, that no unregistered
`.ui-*` selector appears there, and that both production and review surfaces
load the canonical asset.

The approved `.ui-field--quiet` modifier is the sidebar-search expression of
the border budget. It changes only the field's decorative border to transparent
while the base field continues to own its dimensions, filled surface, focus
halo, disabled state, and semantic validation boundary. Quick Note keeps its
existing feature geometry and an invisible border that preserves layout; its
rest paint mixes 3% `--text-color` into `--sidebar-bg`, hover/focus uses
`--hover-bg`, and its action icon remains `--accent-color`. File-tree operation selection remains
theme-token-owned:
the selected surface, font weight, `aria-selected`, and independent focus
outline carry the state while bundled themes set the decorative selected-row
shadow, including the former leading accent stripe, to `none`.

The two approved icon-button hosts retain one interaction primitive but use
purpose-specific content: the top bar's `PanelLeft` geometry denotes the
workspace-navigation surface, while the editor launcher's `ListTree` geometry
denotes the active document's heading hierarchy. The static catalogue carries
the same pair so icon review cannot drift from production.

The approved `.ui-skeleton` primitive owns one theme-derived shimmer and its
reduced-motion fallback. Calendar synchronously projects locale-shaped weekday
and day placeholders only when its month cache misses; Kanban mounts the same
primitive in its existing three-column loading structure before awaiting the
board ports. Their adapters retain request ownership and replace placeholders
only with the latest data, while feature CSS owns only grid/card dimensions.

The approved tooltip family is split at the same deterministic/effect seam.
`core/tooltipModel.js` decides below/above placement and viewport clamping from
plain rectangles. The eagerly initialized `tooltip.js` adapter adopts ordinary
static and dynamically mounted `title` hints, preserves iframe accessible
names, owns hover/focus/Escape lifecycle and `aria-describedby`, and renders one
body-level `.ui-tooltip`. While visible, it revalidates the pointer owner on an
animation frame and after DOM mutations; owner removal or reflow away from a
stationary pointer dismisses the hint and removes the relationship. Rich Calendar, managed-file, and
Markdown-link hints
reuse that visual primitive while retaining only feature content and placement
hooks. CodeMirror diagnostics and autocomplete remain separately themed
interactive popovers rather than being coerced into hint semantics.

The explicitly approved `.custom-modal--resizable` host variant is composed only
by the Table, Mermaid, and Chart editors and reuses the existing
`.ui-image-resize-handle` interaction primitive. `core/editorModalResizeModel.js`
owns width/height, keyboard-delta, minimum-size, and viewport-clamping decisions
over plain numbers. `editorModalResize.js` alone measures and pins DOM geometry,
owns pointer capture and keyboard/readout lifecycle, cancels an active gesture
before shared modal Escape handling, and discards session geometry on close.
Editor feature CSS uses named modal containers for internal reflow; generic
dialogs remain on the shared responsive shell without the variant.

The selector reads `frontend/themes/manifest.json`, so theme membership has one
source of truth. Manifest normalization, safe stylesheet-path construction,
and multi-word catalogue matching are pure functions in
`themeCatalogModel.js`; `catalog.js` owns fetch, DOM indexing, link replacement,
and computed-style display. This preserves the same logic/effect direction as
the application even though the catalogue is a developer-facing surface.

`catalogEntry.js` imports that canonical manifest and is eagerly built into a
classic `catalog.bundle.js`, allowing the same initialized catalogue to run
from `file://` without module-fetch or local-JSON CORS failures. Relative HTML,
stylesheet, font, icon, and theme paths keep the artifact portable between
direct-file and local-server use; the generated bundle contains no second
hand-maintained theme list.

### Title-bar help, authoring macros and find

Title-bar authoring help is another eager, local DOM boundary.
`helpPopup.js` owns pointer/F1 disclosure, invoker-specific focus return, and
the accessible Markdown/Macros/Shortcuts tab state over static startup HTML; it
performs no backend request and loads no feature code on first use. Pure
`core/helpSearchModel.js` ranks plain Help and Settings destinations, while the
DOM adapter indexes the static rows and dispatches only a Settings deep-link.
Pointer activation retains focus on the search field until the selected result
has been applied, and the adapter ignores only the transient focus loss caused
by removing that result; ordinary focus leaving the popup still dismisses it.
`settingsNavigation.js` owns opening the existing Settings tab, scrolling, and
exact-control focus/highlight, so the Help search cannot become an action
command palette. The topic buttons, search field, and results reuse approved
primitives, while Markdown syntax, the complete Figaro macro inventory, and the
global/editor shortcut inventory remain separate labelled tabpanels that can
be audited directly against their command sources.

Structured authoring macros keep their deterministic policy below the browser
layer. `core/authoringMacroModel.js` owns whitespace-delimited matching, exact
portable Markdown, Draw.io and Excalidraw name/reference normalization
(through `core/editableDiagramModel.js`), block-boundary
planning, and cursor/target offsets. `authoringMacroCompletions.js` executes one
CodeMirror transaction for direct insertions, or retains an effectful token
until an injected Calendar or diagram-creation callback can replace that exact unchanged
range. It then hands structured ranges to the injected table or Mermaid editor.
`editor.js` wires those callbacks to already eager date-picker, diagram creator,
and modal modules and re-scans the exact range before any delayed replacement or
editor handoff, so the pure model has no DOM, CodeMirror, timer, or modal
dependency.

Find and Replace keeps CodeMirror's native query state, commands, fields, and
keyboard scopes. The pure `core/searchMatchModel.js` formats empty, invalid,
zero, singular, plural, and current-result announcements; the
`searchMatchStatus.js` CodeMirror adapter counts the native query cursor and
publishes that result through a nonvisual polite status without replacing the
upstream panel. Figaro otherwise changes only presentation: `editor.css` assigns the
existing direct children to three explicit 28px grid rows for query/navigation,
matching options, and replacement actions. The upstream panel adapter therefore
continues to own searching and mutation while the application stylesheet owns
stable themed geometry.

### Shell layout, tabs and Pure mode

Document-tab ordering follows the same dependency direction. The pure
`tabReorderModel.js` owns movement thresholds, pin-group constraints, and the
resulting order; `tabManager.js` translates pointer events into that model and
owns DOM feedback plus session persistence. Figaro therefore does not depend
on native HTML drag-and-drop behavior that differs between desktop webviews.
The pure `tabNavigationModel.js` separately selects one bounded adjacent tab;
both `tabWheelModel.js` and the Ctrl+PageUp/PageDown adapter reuse it, so pointer
and keyboard switching stop at the same first/last boundaries. Overflow
measurement remains a DOM concern: `tabManager.js` temporarily gives the strip
its full width to decide whether the all-tabs button is necessary, restores the
pre-measurement scroll offset after the browser's automatic clamp, and only
then reveals the active tab flush with the buffer boundary.
The approved connected rounded tab modifiers own the theme-aware active,
hover, and focus presentation; the workspace stylesheet only bottom-aligns
them inside the 44px title bar and manages overflow geometry. Their semantic
radius token rounds the top corners, while the connected active modifier uses
two pointer-transparent, radius-sized radial feet to invert that curvature at
the lower junctions without restoring a bottom border. The pure overflow target
expands the active tab bounds by that same radius so both feet are revealed and
edge fades describe genuinely hidden content. Tabs are explicit
native no-drag regions, while unused title-bar space retains the Wails drag and
double-click contract. Divider ownership stays on the title-bar surface rather
than changing with rail contents: themes that expose the divider get one
continuous inset line, and the opaque, bottom-aligned active tab's higher
stacking level covers that line only across its own width. Figaro Dark and
Figaro Light override that token to transparent and distinguish the active tab
solely with the editor surface, without changing the ownership rule.

Sidebar/title-bar alignment is decided independently of the DOM.
`core/sidebarLayoutModel.js` clamps the remembered 225–500px expanded width and
chooses either that boundary or the 44px collapsed rail. `sidebarResizer.js`
applies the plan to both the sidebar and the shell grid custom property;
`app.js` coordinates collapse state through the same adapter. The title-bar
column and sidebar therefore animate and resize from one decision instead of
maintaining parallel geometry rules. Pure `core/paneSeparatorModel.js` plans
normal/accelerated arrow movement and Home/End bounds for both pane edges; the
left and right adapters invert only the physical direction required by their
mounting side and keep ARIA values synchronized with pointer and keyboard
changes.

The fixed-height footer consumes that same `--shell-sidebar-width` plan for its
application region, a flexible buffer region, and a trailing right-pane spacer.
The right-sidebar adapter publishes `--shell-right-sidebar-width` from the same
layout plan as the pane, including overlay placement and pointer/keyboard
resizing, and clears it when the pane closes. The buffer region uses container
queries to hide lower-priority metrics as its available width shrinks. The
window resize grip sits outside that contained region at the physical window
corner, remains visible during ordinary writing, and is hidden in Pure mode.
Its application-status adapter owns only the left live region,
startup progress, delayed activity, and optional Undo action; its buffer region
separates non-live state into a left-anchored history/relationship/editor-state
group and a right-anchored document-metrics group. Collapsing retains the
complete live sentence offscreen for assistive technology, exposes it through
the shared tooltip, reduces vault progress to a
20px track, and preserves the action target. No second footer, resize observer,
or duplicate sidebar-width calculation is introduced. The pure
`core/statusBarPresentationModel.js` decision distinguishes idle application
status from focused writing; `statusBar.js` publishes those informational
markers and observes activity and editor-margin pointer targets. They no longer
control footer visibility: normal-mode CSS keeps the application text, available
buffer groups, and resize grip visible throughout focus and pointer changes,
with the same 24px footprint and opaque application-status surface.
In Pure mode, CSS makes the footer surface transparent and
non-interactive, clips but retains the application live region for assistive
technology, removes invisible actions from focus, and exposes only the real
`#word-count` node at bottom-right during healthy operation. An active
file-attention button is the deliberate data-confidence exception: it remains
operable at bottom-left without restoring unrelated footer contents. No hover,
focus, side-lane, or ordinary application state restores the other footer
contents.

Pure mode composes those existing shell decisions without creating a
second title bar, tab rail, footer, or editor. The deterministic
`core/pureEditingChromeModel.js` rule admits only an active file with the left
sidebar collapsed. `pureEditingChrome.js` adapts reactive tab/sidebar state,
publishes one class on `#app`, and asks the
right-pane state adapter to suppress an open pane without removing its `open`
class, owner mode, or mounted contents. The pane becomes inert and
accessibility-hidden while suppressed; expanding the sidebar exposes the exact
same pane again. Shell CSS takes the existing title bar and footer out of flex
flow as top and bottom overlays; the editor therefore owns the full physical height,
while `--wails-draggable: drag` stays on the transparent title-bar hit region.
That resting hit region reaches 28px down from the window edge, deep enough for
a natural upward pointer approach but short of the full overlay so ordinary
document interaction does not become a title-bar trigger.
Hover/focus reveal the same approved title-bar tabs and icon buttons without a
CodeMirror document or measurement change. Breadcrumbs, the existing Document
outline launcher, and the sticky-heading stack are omitted throughout Pure mode
rather than joining that reveal; the stack's computed zero height contributes
no scroll margin. The empty Properties action retains its measured widget slot
and changes only opacity/pointer relevance, so the first paragraph never moves.
The collapsed-sidebar state and Pure behavior preferences use local state
storage and are restored synchronously before the shell is initialized. A tiny
inline startup mirror applies the 44px rail before the application graph runs; `initTopBar()` then
replaces that hint with the normalized sidebar plan. The portable vault session
remains authoritative for the open tabs and active buffer, and the pure
controller activates before the restored CodeMirror frame is revealed once
that active file returns. Eligibility continues to change synchronously as
tabs or sidebar state move.

Pure writing behavior is a CodeMirror view adapter, not a second editor mode.
`core/pureWritingModel.js` owns focus-scope normalization, authored-input
eligibility, the 42% scroll target, bounded motion duration, and three-band
adaptive-type hysteresis without importing DOM or CodeMirror state.
`pureWriting.js` supplies locale-aware phrase segments and Markdown syntax-node
block boundaries, decorates only visible surrounding ranges, temporarily dims
mounted block widgets, and translates eligible input transactions into one
keyed CodeMirror measurement. Its requestAnimationFrame adapter cancels or
retargets the current cubic ease rather than queueing animations; pointer/wheel
input cancels it and reduced motion assigns the final offset immediately.
Measured top/bottom canvas lets the first and final caret rows reach the same
anchor. Optional adaptive typography derives active font size and writing width
from the configured base and the actual editor viewport, so normal mode,
per-buffer scale ownership, Markdown source, and printable output stay
unchanged.

### Theme tokens, surfaces and ambient treatment

Default semantic values and optional art-direction surfaces live in
`frontend/design-system/tokens.css`; `theme-surfaces.css` is the only shared
selector layer that consumes the art-direction tokens. Every file in
`frontend/themes/` is therefore a token-only `:root` override. The required
palette and optional surface keys are machine-readable in
`theme-contract.json`, including optional contrast and semantic-role values, so
a theme can change a whole workspace treatment without owning component
selectors. The browser-development adapter reads the same manifest and CSS
through the injected asset-fetch port in `debugThemeAssets.js`, rather than
auditing fallback tokens under the Figaro Dark name. Component tokens and shared `.ui-*`
primitives live in `primitives.css`. Pickers, steppers, compact and icon
actions, badges, menu presentation, fields, independent-selection checkboxes,
and notices use that canonical
asset. `settingsPicker.js` binds Theme, Font, and Code Font to one select-only
combobox adapter whose deterministic key decisions live in
`core/pickerModel.js`; native-select enhancements retain their separate state
source. Open select-only menus leave transformed and clipping ancestors for the
shared body overlay, remain aligned to their trigger while the window scrolls,
and return to their control wrapper on close. Inline Help and sidebar-search
results deliberately remain inside their own result surfaces.
The approved quiet picker and stepper modifiers remove only decorative resting
borders. Their canonical CSS preserves disabled, busy, validation, keyboard
focus, and forced-colors behavior; a pointer-open picker uses tonal state rather
than borrowing the keyboard focus halo. Settings cards and Kanban card/column
hosts own their distinct layouts while consuming the same theme surfaces.
Feature classes retain behavior and narrow host-layout differences, but
do not restate shared hover, focus, open, selected, disabled, validation, or
semantic rules. The approved `.ui-checkbox` owns independent-selection paint
for Properties and dialogs, including checked, hover, focus, and disabled
states; persistent binary Settings remain semantically distinct switches, and
rendered Markdown tasks keep their source-coupled editor widget. Card layouts
remain deliberately distinct.

The same optional surface-token seam lets the native Dark/Light pair flatten
the application without feature-local exceptions. Their titlebar, file tree,
sidebar tools, Calendar/Kanban/Graph host, and application-status region share the
navigation surface; their active tab, CodeMirror gutter, editor, and
buffer-status region share the reading surface. Figaro Dark assigns that
reading token a modestly higher luminance than its navigation token so the two
planes remain distinguishable without restoring a structural seam. Independent
tokens suppress the titlebar, sidebar-resizer, workspace, active-tab, and
status-bar borders while retaining a deliberately faint sidebar-tools divider
and status separator. Other bundled themes inherit the neutral structural
defaults or provide their own art direction.

The shell owns the file-tree/buffer boundary geometry independently from those
colors. Its 1px sidebar rail is painted one pixel outward at the exact shared
edge, so a visible theme rail and the leading connected-tab outline occupy the
same coordinate instead of adjacent pixels. Borderless themes keep that rail
transparent. CRT Phosphor keeps the rail, shell dividers, and frameless-window
outline transparent so dark overscan defines the screen edge.

The same theme-surface boundary owns optional ambient screen treatment. Neutral
defaults leave content geometry untouched and both non-interactive overlays inert.
CRT Phosphor keeps content geometry flat: its `::before` glass layer combines
radial falloff, a repeating
scanline texture, a repeating 128px multi-level high-pass dither tile, inset
overscan shadow, and independently timed flicker, warp, and brightness
keyframes; its `::after` layer combines the ordinary
frameless-window outline contract with a separate one-minute beam, while the
theme makes that outline transparent. This separation prevents the vignette
from disappearing with the beam. `prefers-reduced-motion` removes animations
from both layers while preserving the static glass, dither, and texture. Both
overlays ignore pointer input, and all behavior remains in shared selectors and CSS
keyframes rather than theme-owned selectors or runtime timers.

### Sidebar allocation and workspace timelines

The shell also owns the sidebar's vertical allocation. The fixed workspace
tools sit outside the clipping `.sidebar-content` flex column, leaving the file
tree with its own overflow. Calendar is eagerly staged in the central host and,
once selected, its narrow `.calendar-main-pane` layout hook and selected-day
region consume equal grid tracks. Flex alignment centers the complete month
unit within the left track; the right track owns only result overflow and has
no structural border. A relational shell rule preserves the shared footer row
while the Calendar panel is active but makes its main-pane buffer region hidden
and non-interactive. The file-tree-aligned application status remains live, and
the central workspace geometry no longer changes when another view takes over.

Timeline keeps the same dependency split. Shared `core/timelineModel.js`
plans Calendar's centered 42-day/14-day-button window, the 14-day prefetch threshold,
and seven-day range shifts, and classifies genuine scroll edges.
`core/calendarTimelineModel.js` applies the shared locale-weekend projection and merges
saved rows, dirty buffer associations, and direct note appearance into day/pill
presentation. `calendarTimeline.js` owns note/day rendering and delegates
horizontal input, measured key/wheel movement, bounded pointer panning, and
date-marker capture/restoration to the same `timelineViewport.js` widget as
Gantt. It keeps the old track visible and scrollable while the adjacent range loads.
The shared widget's synchronous content commit captures the latest marker,
patches keyed days/rows in place, and rebases scroll coordinates before paint.
It disables competing browser scroll anchoring and carries unfinished smooth
scroll destinations and active pan origins across range shifts; pure `timelineScrollTarget`
accumulates
input at that destination. Only edge-event suppression waits for later frames.
Calendar receives its
range read, appearance read, and note-open effects as injected functions from
`calendar.js`. The eagerly imported Calendar composition wires those ports to
`GetCalendarTimelineData`, `GetFileTreeStyles`, and the existing `openTab`
line-target contract. The native range use case validates an inclusive maximum
span, reads the already-built `calendarDateIndex` under the vault read lock,
copies populated note slices, and performs no filesystem walk. Empty dates are
materialized only by the frontend model, keeping payload size proportional to
activity. The Calendar composition disposes the Timeline controller whenever
another workspace becomes active, which invalidates pending work and releases
its rendered dates, range promises, and appearance cache.

Calendar, Kanban, and Graph keep session-local, tab-backed content lifecycles
for activation history and renderer reuse, but sidebar navigation owns their
visible tabs. The pure `titleBarTabs` projection removes all three workspaces
from the title-bar rail, overflow menu, drag order, and bounded keyboard
navigation. Calendar moves its eagerly staged month view into the central panel
on first selection; Kanban entry points converge on the single `kanban`
identity and may update its focused column; Graph retains one all-notes canvas
session and its deferred refresh policy. Kanban likewise retains its mounted
Board/Gantt session while inactive, deactivating Gantt status and transient
menus without discarding the populated board; warm activation therefore skips
both remounting and the panel entrance animation. The approved `.ui-document-tab--side-connected`
primitive rotates the connected-tab seam onto the sidebar's right edge and
removes selected borders. Its explicit transparent border channels and
surface/text-only transition prevent transient text-colored border paint during
pointer selection without changing the keyboard focus ring. Two radius-sized,
pointer-transparent radial corners
round the upper and lower workspace junctions without closing that seam or
creating a detached pill; the feature hook owns only footer/rail sizing, and a
shared workspace surface paints above the theme rail while the inactive
resizer tint is suppressed across the selected row. Resizer hover, focus, and
drag feedback remains authoritative during direct separator interaction.
The central workspace host owns one narrow relational layout rule for the
title-bar rail: its top-left corner uses the shared tab radius unless the active
title-bar tab is the first displayed child. A selected leading tab instead
keeps that corner square so the tab and editor remain one continuous surface.
`workspaceChromeState.js` mirrors that state onto `#app` as
`data-first-tab-active` (plus `data-first-tab-hover` for an inactive leading
tab under the pointer, and `data-workspace-view="calendar"` for the Calendar
footer), observing only the small tab strip and the active tab. CSS must not
use `:has()` on `html`, `body` or `#app`: with the application root as the
subject, every DOM change anywhere (each cursor move updates the editor and the
Ln/Col status) re-checks the rule and restyles most of the page. A unit test
rejects such selectors; see
[the held-key benchmark](docs/benchmarks/held-key-style-invalidation-2026-09-25.md). The editor
host,
CodeMirror surface, tab-panel host, and active panel inherit that computed
corner so a square inner paint layer cannot bleed through the outer clip. When
theme divider tokens are visible, the title-bar center masks the radius-wide
horizontal segment and the sidebar rail starts one radius below the workspace;
the full rules return with the square leading-tab state. The main-container
underlay uses the sidebar surface, so the transparent pixels outside the curve
cannot expose the differently colored application canvas as a square patch.
The narrow first-tab hover selector temporarily changes only that underlay to
the shared tab-hover surface and raises the hovered tab above the 1px title-bar
mask. The mask still hides the divider beneath, while the tab supplies one clean
hover layer without adding tab state to JavaScript.

### Draw.io editing and image creation

Draw.io is the deliberate exception to that offline-editor boundary: its hosted
iframe returns editable SVG through the documented cross-origin message
protocol, and Figaro performs the vault write only after that export arrives.
The host keeps a themed, accessible loading overlay above the cross-origin
iframe until its `load` event, so the remote editor cannot flash a white buffer
while it starts. It derives the editor's dark-mode flag from Figaro's rendered
surface, but explicitly requests the light SVG export theme when saving; UI
appearance therefore does not silently change the vault's portable output. The
frontend gives that handoff a 30-second deadline. A protocol error or missing
export clears the iframe spinner, reports a retryable failure, and never starts
a filesystem write, so a service-side interruption cannot leave a diagram tab
permanently locked in Saving state. An open session never keeps the tab record
it was mounted with: renaming or moving the file replaces that record, and the
tab owner keeps the panel's id and path current, so `drawio.js` resolves the
tab from the panel at each use and a later save writes to the new path.

`core/editableDiagramModel.js` is the registry of editable SVG kinds: Draw.io
(`.drawio.svg`) and Excalidraw (`.excalidraw.svg`). Each kind's id is also its
tab type and block-guide label, and the registry owns suffix detection, name
validation, and sibling-reference text. Go mirrors the suffix list in
`mutations.EditableDiagramSuffix` so copies keep the compound extension and
`ReadDiagram` accepts both kinds.

Markdown can also initiate either workflow from a not-yet-created local
editable SVG image. `core/diagramImageCreationModel.js` resolves and validates
the authored destination without I/O, including note-relative, vault-root,
encoded, and escape-rejection rules, and classifies a backend read as Create,
Open, recovered SVG preview, or inspection error without conflating an empty
file with absence. A recovered preview uses the already-read SVG as a data URL,
so browser caching of the earlier failed blank-file request cannot hide a later
successful diagram save. Each deliberate image-field reconfiguration carries a
new render token: CodeMirror may reuse widgets during normal selection changes,
but returning to a file tab remounts them so that fallback state is re-read.
The token also versions the diagram's local `/vault/` preview URL, bypassing the
image loader's successful cache after a mutation. File-tree deletion publishes
`vault-path-deleted` immediately after backend success, before discovery
refresh; the mounted editor reconfigures its image field on that signal and on
ordinary tree publication, so a removed SVG cannot survive as a cached image.
`usecases/createDiagramImage.js` coordinates the injected create, optional
Markdown-reference insertion, tab-opening, and tree-refresh ports. It creates
first, inserts the macro reference only while its original token is unchanged,
and activates the new blank diagram in its kind's tab before starting a non-blocking discovery
refresh. A slow or failed refresh therefore cannot strand the originating
widget, while a stale token leaves a recoverable vault asset without opening an
unlinked tab. `core/markdownImageModel.js` independently parses the optional
trailing `|WIDTHxHEIGHT` alt-text hint, serializes size/reset edits, and plans
width, height, and proportional constraints without DOM or CodeMirror access.
`markdownImagePlugin.js` owns only the CodeMirror widget, approved resize
handle and diagram button interactions, pointer capture, available-edge
measurements, source transaction, and mounted Create-to-Open state transition.
Pointer moves update only the mounted frame and readout. Pointer release sends
changed final geometry through one `image.resize` source transaction; a release
without movement dispatches nothing, while pointer cancellation restores the
captured starting geometry without dispatching.
History therefore receives exactly one item per completed drag without a
feature-specific grouping layer or typed-input side effects.
`editor.js` composes those pieces with the Wails backend, file tree, dialog,
guide-reset, and tab adapters.

`core/markdownBlockGuideModel.js` classifies every complete standalone image
line as an `image` whole-source fold, specializing local editable SVG images
with their kind (`drawio` or `excalidraw`) and the `diagram` guide type. The
CodeMirror guide adapter also scans exact Image nodes because Markdown may keep
a standalone-looking line inside a larger Paragraph node.
Ordinary images reuse the approved block-guide stack for `image` and the
injected **original size** source transformation; editable diagrams reuse their
kind label and `editor`. The injected editor composition resolves the current
note path, reads or creates the target through existing ports, and activates
its kind's tab. Fold state stays editor-only and makes the image field yield its
replacement and source-height line decoration to the native CodeMirror fold
placeholder. Source-height continuity belongs only to an intentionally revealed
image source, never to a folded range.

### Excalidraw drawings

Excalidraw runs inside Figaro rather than in a hosted iframe.
`scripts/vendor-excalidraw.mjs` (`npm run vendor:excalidraw`) bundles pinned
Excalidraw, React, and ReactDOM with the small imperative entry in
`scripts/vendor/excalidraw-entry.js` into one IIFE that exposes
`window.FigaroExcalidraw` (`mount`, `loadSceneFromSVG`). First-party code never
imports React. The build stubs Mermaid conversion and non-English locales,
removes Excalidraw's remote font fallback with a guarded exact-match rewrite,
rejects any runtime `import(`, copies the fonts except the CJK Xiaolai family,
stamps the bundle with a hash of its entry, and writes `LICENSES.txt`. `index.html` loads the stylesheet and bundle eagerly
and sets `EXCALIDRAW_ASSET_PATH`, so fonts load from `/vendored/excalidraw/`.
The entry disables file, export, background, theme, and web-embed actions that
would bypass Figaro or reach the network.

`excalidraw.js` owns one session per tab panel. It reads the file with
`ReadDiagram`, refuses an SVG without an embedded scene instead of opening it
blank, and mounts the editor with a transparent canvas over Figaro's surface.
Pure decisions live in `core/excalidrawDrawingModel.js`: a new scene version
after the loaded baseline is an edit, and a clean, not-saving drawing whose path
is in a `vault-filesystem-changed` scope reloads. Edits go through the injected
`recordTabEdit` port, so drawings share the note tab's dirty state, edit
generation, close prompt, autosave, window-close save, and move/rename
persistence. Saving captures the edit generation before exporting the SVG with
its embedded scene and the light export theme, then writes through the same
`saveFileSnapshot` path as notes, so mtime conflicts and auto-commit behave
identically. The session finds its tab through `panel.dataset.tabId` because
tab ids follow moved paths.

The editor theme follows the rendered surface on `figaro:appearance-changed`.
`embedded-widgets.css` maps Excalidraw's chrome variables to Figaro theme
tokens, so islands, buttons, accents, and borders match every theme. The drawing
palette and Excalidraw's dark-mode canvas inversion remain Excalidraw's own,
which keeps saved colors portable. Embedded images in a dark surface use the
same inversion filter.

## Dependency direction and I/O boundaries

Figaro separates decisions from effects so each can be tested independently.
New code and staged refactors use four layers:

1. **Pure core** — validation, normalization, planning, transformations, and
   state reducers. Core code accepts plain values and does not access Wails,
   the filesystem, Git, browser processes, the DOM, CodeMirror, timers, or
   mutable application globals.
2. **Application use cases** — operation sequencing, conflict handling,
   cancellation, compensation, and notification decisions. Use cases depend on
   narrow ports declared beside the consumer and receive those dependencies
   explicitly.
3. **I/O adapters** — root-scoped vault operations, settings/session JSON,
   Git history, Wails bindings, browser processes, DOM views, CodeMirror views,
   clocks, and schedulers. Adapters translate external representations into the
   stable values consumed by use cases and the core.
4. **Composition roots** — Wails `App` and frontend startup construct the
   adapters and connect them to use cases. No core or application module imports
   a composition root.

`frontend/js/app.js` is the sole workspace composition root. Feature adapters
declare narrow `configure*Workspace` ports for tab, editor, file-tree, preview,
and save coordination; `app.js` injects the concrete operations during eager
startup. File-tree refresh/transfer and document-save use cases are constructed
only when those ports are installed, rather than capturing browser effects at
module evaluation. Dialog decisions are passed as ports instead of published on
`window`. Only `bootstrap.js` imports `app.js`, and only `app.js` imports
`tabManager.js`. The first-party module graph is acyclic, so feature modules do
not recover composition-root access through an import loop.

`tabManager.js` is the sole owner of workspace tab records.
`core/tabPresentationModel.js` projects only visible tab properties for rail
invalidation. Text, caret, mtime and generation publications preserve tab DOM and
skip overflow measurement; dirty/save, title/path, order, pinning and active-tab
changes still update it. The existing resize observer owns geometry changes.
Save/session state publications remain synchronous and independent of this guard.
`core/workspaceTabModel.js` returns immutable edit, content, temporary text-scale
and save-generation transitions. `core/workspaceCursorModel.js` owns remembered
selections separately by tab ID; CodeMirror and startup use the state cursor
ports for recording/restoring them. Callers use those owner ports instead of
mutating objects obtained from `state.js`. Save snapshots carry
plain IDs, generations, revisions, and content rather than live tab references,
so queued effects cannot mutate or retain an obsolete state object.

The shared right pane has the equivalent single-owner protocol.
`rightPaneCoordinator.js` registers each mode's cleanup callback and transfers
ownership before the next adapter mounts. History, Document Outline, Raw Text,
and PDF Preview know only their own lifecycle; they do not broadcast or listen
for pairwise peer-close events.

`frontend/js/backend.js` is the frontend's sole backend entry point. It calls
the native binding at `window.go.desktop.App` using the Go PascalCase method
names; `wailsRuntime.js` installs that object, and `window.runtime`, over the
Wails v3 `@wailsio/runtime` module before any other startup code runs. Browser debugging installs an explicit same-shaped mock through
that module, rather than emulating a retired desktop runtime.
`frontend/js/backendContract.js` is the canonical JavaScript inventory of that
facade. Debug and shared test doubles are generated from it, production binding
discovery requires the complete surface, and an architecture test compares the
inventory with every exported Go `*App` method so either side fails immediately
when the bridge contract drifts.

Strings from the vault reach markup through one pure helper. `escapeHtml` in
`core/htmlEscape.js` escapes `&`, `<`, `>`, both quotation marks and the
backtick, so the same function is safe for text and for quoted attribute
values. `fileTree.js`, `tabManager.js`, `backlinks.js`, `calendar.js`,
`datePicker.js`, `dialogs.js`, `home.js` and `pdfExport.js` import it instead
of keeping their own DOM-based copies, which left quotation marks as they
were. Tab lookups by path use `CSS.escape`. Kanban column names are escaped
wherever the board writes them, and a stored column color reaches markup only
as `#rrggbb`: `storedAccentColor` in `core/colorPaletteModel.js` and Go's
`validKanbanColor` apply the same six-digit rule, on load and in
`SetColumnColor`.

The Go executable keeps a deliberately thin root `main.go` to embed the
root-owned `frontend/` tree and `wails.json`. Its production-only asset guard
also lives at this boundary; the repository check rejects function declarations,
calls, and imports other than `embed` in that file. The launcher passes its immutable
inputs to `internal/desktop.Run`, which assembles Wails and owns the bound
`desktop.App`. Desktop capabilities and their package-internal tests live
beside that composition root under `internal/desktop`; pure logic and use cases
continue to point inward to the smaller packages described above.
`NewApp` constructs only in-memory collaborators; the explicit `OpenApp`
composition step resolves and creates the vault, loads persisted color policy,
and attaches Git history. A regression test proves bare construction creates no
directory or repository.
The bound `desktop.App` remains the Wails API facade, but no longer owns a
package-global asset filesystem or exposes unrelated runtime/capability locks.
`Run` injects the immutable `AssetFS` into each App instance;
`runtimeBridge` owns Wails context, readiness, focus, and event delivery; and
`externalFileRegistry` owns launch-file capability IDs and synchronization.
`vaultLoadTracker` independently owns progress generations, bounded emission
cadence, and its lock-protected status snapshot while App only publishes the
tracker's decisions.
Tests prove separate App instances cannot leak asset bundles into one another.

This is a behavioral boundary, not a directory-size target. Dividing a large
module into smaller services is not sufficient if those services still mix
domain decisions with I/O. Interfaces remain narrow and are introduced only at
real effect boundaries; pure functions do not need wrapper interfaces.

### Wails v3 bridge, asset routes, and updates

The main window loads nothing from outside the application on its own.
`frontend/index.html` declares a content security policy in its first
`<meta>` elements: every fetch directive allows only `'self'`, `wails:` (the
Linux and macOS asset scheme) and `http://wails.localhost` (Windows), plus
inline `data:`/`blob:` where a load needs it, and `frame-src` adds only
`https://embed.diagrams.net` for the Draw.io editor. Scripts keep
`'unsafe-inline'` for the theme and locale bootstraps and the importmap, and
`'unsafe-eval'` for Vega, so the policy confines what a page can reach rather
than which script runs; escaping vault text (`core/htmlEscape.js`) is what
keeps injected script out. The Markdown image widget does not rely on the
policy alone: `markdownImageSourceIsOutsideVault` decides before any request
and shows why. `contentSecurityPolicy.test.js` keeps the policy free of other
hosts, and `noExternalContent.spec.js` proves a hostile note contacts nothing.
The PDF preview frame has its own stricter policy.

`Run` creates the Wails application before opening the vault, because Wails
handles the updater's helper-process mode inside `application.New`. It then
registers the bound `App` and a lifecycle service whose startup and shutdown
hooks call `App.startup` and `App.shutdown`; the window's runtime-ready event
calls `domReady`. Native file drops arrive as a window event; `Run` records
the dropped paths in `externalPathGrants`, whose limits the external-document
paragraph under [Implemented refactoring order](#implemented-refactoring-order)
describes, and then re-emits the drop to the frontend as
`native:files-dropped`; `<body>` is the only drop target.
`wailsWindowRuntime` adapts window state, script execution, and the file
chooser for the App's `windowRuntime` port.

A close the operating system asks for does not end the process. `Run` installs
a `WindowClosing` hook, which runs before the Wails listener that destroys the
window, and the application's `ShouldQuit`; both call `App.holdNativeClose`.
`window_close_gate.go` keeps the decision pure:
`nextWindowCloseDecision(state, pageReady, now)` answers proceed, ask, or hold.
The first request emits `native:close-requested` and holds; the page answers
through the `WindowCloseAcknowledged` and `WindowCloseDeclined` bindings. The
page is ready only once it has subscribed to that event and said so through
`WindowCloseListening`; the native runtime is up seconds earlier, while the
page still loads. A close proceeds when the page is not ready yet, when the
page has approved its own exit, or when it is requested again after a
forwarded request has stayed unacknowledged for the 3-second
`windowCloseAnswerGrace`, so a page that never answers cannot trap the window.
`Run` disables Wails' signal handler, which acts on the first signal only and
swallows the rest; `quit_signals.go` turns every SIGINT and SIGTERM into its
own `Quit`, so a repeated signal reaches the gate as a repeated close. Once acknowledged, a request holds until the
page declines it, which lets the next close ask again, or approves its exit.
`WindowClose` and `UpdateRestart` approve the gate before they leave, so the
teardown's own close event is not forwarded back; a restart that fails
withdraws the approval. On the page, `usecases/editorSaveProtection.js` owns
the single `requestExit(exit)` flow behind the window button, the forwarded
close (its optional `nativeClose` port: listen, listening, acknowledge,
decline), and the
update restart, which `updateSettings.js` reaches through
`requestApplicationExit` in `windowChrome.js`. Beyond its unit coverage, the
path has been checked in the packaged Linux build (WebKitGTK) only; the native
checks still needed on Windows and macOS are listed in
[the testing contract](docs/testing/workspace.md#desktop-bridge-and-in-app-update-regressions).

Asset middleware in `asset_routes.go` runs before Wails' own routes.
`vaultRouteMiddleware` serves `/vault/` from the vault root.
`nativeBridgeOriginGuard` protects every `/wails/` endpoint, because Wails
dispatches bound methods to any frame that can POST to `/wails/runtime`.
`allowNativeBridgeRequest` is the pure decision: a present Origin or Referer
must name Figaro's own document (`wails://localhost`, or
`http://wails.localhost` on Windows), and method calls must carry the runtime
client header. WebKitGTK omits Origin only on same-origin requests, so the
hosted Draw.io frame and the sandboxed PDF preview are refused by origin.

`internal/updates` owns the pure release decisions: published platforms, the
`figaro-<tag>-<platform>-update` archive name and matcher, version parsing,
and the checksum requirement. `app_updates.go` coordinates the opt-in setting,
the startup check, and the Settings states through a narrow `updateService`
port; `wailsUpdateService` adapts the Wails updater and its GitHub provider,
which verifies a download against the release's `SHA256SUMS` before it is
staged. Each update archive
holds exactly one entry (the executable, or `figaro.app`) so the updater
can swap it in place.

Verification is mandatory. The Wails provider attaches a digest only when the
release has a `SHA256SUMS` line for the chosen archive and would otherwise
install the download unverified, so `update_download.go` wraps it in
`checksumRequiredProvider`. The pure `updates.RequireChecksum` refuses a
missing manifest, a missing line, and a value that is not a SHA-256 digest;
the wrapper still reports such a release from `Check` and refuses it in
`Download`, before any byte is fetched. There is no signature verification:
the checksum file comes from the same release as the archive.

`newUpdateHTTPClient` replaces the Wails default client, whose 30-second total
timeout a slow link could never meet. It sets no total timeout. The limits are
15 seconds to dial, 15 seconds for the TLS handshake, 30 seconds for response
headers, and, through `stallGuardTransport`, 60 seconds without body bytes;
the stall timer runs only while a read waits, so a slow disk is not mistaken
for a quiet server. `updateInstallCeiling` bounds one install at six hours.

### Applying the boundary to future work

The dependency direction applies to new features as well as staged cleanup.
Before implementing a workflow, identify which parts answer deterministic
questions and which parts observe or change the outside world. When both are
present:

1. Represent the decision as a pure plan, transformation, validator, or reducer
   over plain values.
2. Put ordering, cancellation, conflicts, compensation, and notifications in
   an application use case.
3. Inject only the effect ports that use case actually consumes.
4. Keep filesystem, Wails, Git, browser-process, DOM, CodeMirror-view, clock,
   and scheduler access in concrete adapters.
5. Test the pure decision and use-case sequencing independently, then add a
   focused adapter contract for the real effect.

Apply the split at the smallest useful seam in the area being changed. A
trivial pass-through with no policy, branching, sequencing, or reusable
transformation does not need an artificial core module or interface. Conversely,
“the code is short” is not a reason to mix a meaningful decision with I/O.
Future work should leave the touched boundary clearer without requiring an
unrelated whole-application rewrite.

The safe vault adapter retains `os.Root` containment and atomic-write
semantics. In-memory stores make use-case failure and rollback tests fast, but
they cannot prove symlink containment, permissions, atomic replacement, or
filesystem compensation. Those properties remain adapter contract tests
against a real temporary root.

The existing link-rewrite split is the model: `internal/links` transforms
supplied Markdown without I/O, while the vault-facing layer collects and
applies file changes. Vault indexing follows the same pattern by separating
the transformation of supplied note content from vault discovery and
publication.

## Eager application loading

Figaro favors a predictable startup cost and smooth first interaction. All
bundled first-party feature modules and local feature dependencies must be
imported and initialized as part of application startup. A user action must not
trigger its first module download, dynamic `import()`, parser load, renderer
load, or feature-code initialization. `window._appReady` means the local
application code needed by normal workflows is ready, not merely that the
initial shell is visible.

Asynchronous startup is still allowed: independent initialization may run in
parallel, and background work such as vault indexing, writing engines and
dictionary restoration, tree construction, and parser warming may continue after the themed shell
and
restored active buffer are usable. Interaction- or geometry-affecting saved
preferences instead settle behind the startup hydration barrier before the
editor is mounted or exposed. All eager work must begin during startup and
finish before the application advertises the affected feature as ready. The bundled
classic renderer scripts remain static startup dependencies but use `defer` so
they do not block HTML parsing; language parser warming begins immediately and
settles before `window._appReady`, without delaying the initial Markdown
buffer. Production embeds one minified `app.bundle.js` ESM entry assembled by
`scripts/build-app-bundle.mjs`; it still contains and initializes the complete
static application graph eagerly. The development server substitutes the raw
`js/bootstrap.js` entry so source modules remain inspectable during browser
testing. A source-level architecture test rejects dynamic imports and source
modules that are unreachable through static imports or explicit worker edges
from the application bootstrap or the three print-renderer build entries,
while assembled startup checks verify the production bundle and development
substitution contracts. The browser harness can explicitly request the
production entry, where it proves the generated bundle boots without falling
back to first-party source-module requests; normal development requests retain
the inspectable source graph.

Demand-driven **work** is distinct from lazy-loaded **application code**.
Operations that inherently require a user selection or current vault content,
such as opening a hosted Draw.io document, running Vault health, rendering a
PDF, or expanding already-loaded tree data, remain request-driven. Their
application modules, local parsers, renderers, and command handlers are loaded
and initialized up front, so the request performs only the work itself.

Startup diagnostics are observational. `internal/startup.Trace` receives a
clock and a nonblocking emitter, validates fixed native/webview stage names,
deduplicates events, and caps a launch at 128 events. The native composition root
starts this trace before opening the vault. The `startupTimings` frontend use
case receives a monotonic clock, buffers at most 64 events before bridge
connection, and serializes reporting without making application work await
delivery. This preserves stage order across concurrent Wails dispatch.
`RecordStartupTiming` rejects arbitrary
labels, non-finite durations, and out-of-range values; no note data, paths, or
raw error strings are serialized. Normal recording ends at frontend readiness;
spans already started may finish, and shutdown remains observable.

`startup.Sink` opens and writes on its own bounded worker queue. Storage failure
or a full queue drops diagnostics instead of delaying startup, saves, or native
calls; process shutdown grants at most 100 ms for draining. The desktop log
adapter uses exclusive, private JSONL files under `os.UserCacheDir()/Figaro/logs`,
a pure ten-launch retention plan, and rooted removal of matching regular logs.
It preserves unrelated files and symlinks. Existing settings and WebView storage
are unchanged. `OpenStartupLogs` takes no path argument and opens only that
configured directory using the existing file-manager adapter. Settings reuses
approved buttons and notices for pending, success, and retryable failure states.

### Implemented refactoring order

The architecture cleanup proceeded in dependency order so tests protected each
seam before its callers were rewired:

1. Import-direction guardrails and characterization tests established the
   startup-ready baseline.
2. Settings normalization and session persistence were split into pure models,
   injected use cases, and effect adapters.
3. Workspace search was separated into a pure model, use case, controller, and
   DOM view.
4. Shared CodeMirror document profiles and the document-session
   controller centralized editor policy, stale-mount ownership, and per-buffer
   undo boundaries.
5. Frontend document-save and backend note-save use cases were separated from
   Wails, dialog, status, history, and filesystem adapters. The frontend tracks
   save-failure presentation episodes around that use case without changing
   its write policy, and `usecases/windowClose.js` coordinates injected saves
   so native close is allowed only after every dirty buffer is confirmed clean.
6. Move, copy, merge, descendant, and collision decisions moved into pure
   mutation plans while real-filesystem execution and rollback coverage stayed
   at the adapter boundary.
7. Right-pane geometry, file-tree selection and refresh coordination, and
   browser state storage moved behind independently tested policies and ports.
8. All first-party dynamic imports were removed; the static bootstrap now
   eagerly loads the application graph and warms bundled language and diagram
   support before readiness.
9. The root Wails facade moved to `internal/desktop` and its former monolithic
   source was split by capability, leaving only the executable embed boundary
   and its focused contract test at repository root.
10. Workspace adapters replaced upward `app.js`, `tabManager.js`, `fileTree.js`,
    and `editor.js` imports with startup-injected ports, removing the former
    23-module frontend dependency cycle.
11. File-tree keyboard policy moved into the pure `fileTreeKeyCommand` planner,
    while the DOM adapter now only gathers context and executes the returned
    command. Editor link completion became a focused port-driven assembly, and
    editor construction delegates cohesive gutter, frontmatter, diagram,
    hashtag, and empty-link extension factories.
12. Native copy and recursive-merge imports now share one external-source
    inspection pass for absolute-path, file-type, nested-tree, duplicate-name,
    resolution, and recursive-copy checks while retaining root-scoped execution
    and rollback in the desktop adapter.
13. Workspace tab writes moved behind immutable pure transitions, including
    queued save generations and restored cursor state.
14. Shared right-pane modes replaced pairwise close events with one ownership
    coordinator, and dialog effects became injected workspace ports.
15. The frontend/Go bridge gained a parity-checked canonical contract, while
    the desktop facade received instance-scoped assets plus dedicated runtime
    and external-file capability components.

The frontend backend adapter absorbed the generated Wails namespace change, so
user workflows and application use-case contracts remain unchanged. Further
physical splitting of `editor.js`, `tabManager.js`, or a desktop capability
file should follow tested ownership seams rather than creating pass-through
modules.

Markdown documents supplied as operating-system launch arguments are deliberately outside that
boundary. The desktop composition root installs Wails' process-wide single-instance lock. A second
launch sends its arguments and working directory to the existing process; launch-path resolution
retains only existing Markdown files, and the desktop coordinator registers them before emitting one
runtime event and restoring/focusing the existing window. Go records only those explicit launch
documents under process-local opaque IDs; the frontend can read, save, open, or reveal an ID but
cannot turn it into arbitrary filesystem access. The one webview-supplied path that becomes such a
capability is a dropped Markdown file: `OpenDroppedMarkdownFiles` accepts only absolute paths to
regular `.md`/`.markdown` files that are not symbolic links, returns vault members by their relative
path instead, and reuses the existing ID for a repeated path. `CopyExternalPaths`,
`MergeExternalPaths` and `OpenDroppedMarkdownFiles` all take absolute source paths from the page,
and act only on a path Figaro was handed: one recorded in `externalPathGrants` by the
`WindowFilesDropped` handler before the page hears about the drop, or one already registered in
`externalFileRegistry`. The ledger keeps the most recent 4,096 dropped paths and always keeps the
newest drop whole. Any other path is refused with a message before it is inspected, or skipped
among dropped Markdown files, so the page cannot probe for files. This is defence in depth, not a
security boundary: under Wails v3.1.0 every platform's native drop handler passes the file names to
the page, and only the runtime call the page sends back raises `WindowFilesDropped`, so a script
already running in the window can forge a drop. The file-type, symbolic-link and containment rules
above, not the drop itself, bound what the editor can write outside the vault. The pure
`externalDropAction` routes each drop by target (the
tree imports, Markdown elsewhere opens, other files ask only over the editor), and
`externalFileNotice.js` renders the approved info notice for the active external tab. The initial capability snapshot closes the race
when a second launch arrives before the webview event subscriber is ready, and frontend ID claiming
prevents the snapshot and event from prompting twice. Later batches share the same serialized
import/keep-outside use case. Before opening, the frontend offers a collision-safe vault import.
Declining creates a process-local root projection in the file tree and an external tab; that
projection is not vault membership and is never persisted or passed to vault mutation APIs. Removing
it closes the capability-backed tab after dirty-state protection and mutates only frontend state, so
the original file cannot be deleted by that workflow. The pure external-file model distinguishes
capability-backed reads from vault-relative reads and describes destination-specific native-drop
confirmation without calling a dialog or backend. Tab activation executes that read plan before
committing an external tab as selected; failed or superseded reads leave the previous active tab and
CodeMirror owner paired. An external tab writes atomically to its original document and does not
join the recent-files list, vault index, watcher, session, or Git history. Native drops on the file
tree require confirmation before the copy adapter runs. Copy and recursive-merge modes share the
same complete source-batch inspection before either mode writes into the vault. Native drops over
the editor use one themed choice: insert their paths at the drop location, or reuse the recursive
merge operation to import the full batch. CodeMirror prevents its uncontrolled browser fallback from
inserting an absolute path before that choice is made. After refresh, imported result paths that are
files open as active tabs; directory paths intentionally leave the current buffer in place.

## Incremental vault index and native changes

### Shared index, Graph projection and cold build

Search, backlinks, Graph, Kanban, and Calendar project the same Markdown vault data,
so they share one Go-owned in-memory index rather than independently walking
and reopening every note. The index retains a note's source text and derives
its hashtags/cards, date links, and daily-note state; this makes Kanban and
calendar lookups direct and keeps search/backlinks disk-free after the initial
index build.

`GetVaultGraph` is another read-only projection of that shared index. Its pure
builder resolves exact and unambiguous Markdown/Wikilink targets, deduplicates
directed edges, derives folder groups and node degree, and returns stable path
order without performing filesystem I/O. `frontend/js/core/graphModel.js`
owns normalization, query/orphan filtering, deterministic fixed-45/45 layout,
vault-appearance inheritance and tint decisions, viewport fitting/zooming, and
keyboard selection plus pointer-gesture action policy over plain values. The
eagerly loaded `graphView.js` adapter coordinates independently injected graph
and file-tree-appearance reads, then owns canvas drawing, safe Lucide overlays,
pointer and keyboard events,
resize/theme observation, floating-control layout, status presentation, and the
note-opening port. Plain click changes only the persistent trace selection;
double-click, Ctrl/Cmd-click, and Enter invoke the note-opening port. A
successful file-tree appearance write emits a narrow refresh event so an active graph can reproject
colors and icons without coupling the graph adapter to file-tree state. One
full-vault layout remains authoritative for every filtered projection;
identity-equal projections skip rebuild and paint entirely. At large scale the
model bounds force refinement, while the adapter paints edges, arrows, nodes,
and labels into an off-screen canvas in interruptible time-budgeted slices and
atomically publishes only the latest completed frame. A screen-space grid
limits pointer hit-testing to nearby nodes, and per-node edge adjacency avoids
walking every edge for a sparse trace. The completed untraced large topology is
cached by viewport, palette, and graph identity: clearing a trace republishes
that canvas directly, while a trace composites the cached base with only its
related edges and nodes. Filtering or any topology/appearance change
invalidates the base.

The cold-build adapter first discovers the exact ordinary Markdown workload,
then reads and transforms that retained path list. It publishes discovery,
loading, finalization, ready, and error snapshots through a progress mutex that
is independent of the main vault lock; `GetVaultLoadStatus` therefore remains
responsive throughout discovery and indexing. Count-based event sampling bounds a
10,000-note build to about one hundred bridge updates, with phase boundaries
always delivered. Native startup leaves both the recursive watcher and cold
index pending. A small webview-local mirror paints the last confirmed bundled
theme, fonts, and normalized sidebar width in the first shell frame;
vault-backed settings remain authoritative. The injected
`startupHydration` use case begins the repaired portable session plus tab-size,
link-style, automation, and complete editor-preference ports in the same turn
and exposes one promise as their correctness barrier. Only after it settles
does the composition root create CodeMirror, recreate inactive tabs as
metadata, and read and mount the selected file. The editor document-session use
case resolves each mount only after its scheduled CodeMirror replacement lands
or is rejected as stale, so restored tab activation is an explicit readiness
boundary. A presentation adapter then keeps that mounted editor concealed for
two animation frames so document-dependent line-number, focus-decoration, and
scroll measurements settle without an intermediate paint.
Once that authoritative buffer is visible and usable, the frontend invokes
the idempotent `StartVaultLoad` port, reconciles the current snapshot, and
starts the initial file-tree read while remaining parser warming continues.

The initial index reads and transforms a private snapshot without the vault
lock. Concurrent note writes are journaled and reconciled before publication;
unknown subtree changes restart the scan. Early sidebar queries return loading
instead of starting a synchronous scan before `StartVaultLoad`. The independent
`GetFileTree` read uses a dedicated tree-build mutex to prevent duplicate cache
builds, and initial indexing does not invalidate its cache. A pure generation/phase
reducer rejects delayed or regressive updates. A small DOM adapter updates the
approved determinate progress primitive in the file-tree-aligned
application-status region, leaving the active editor interactive. `window._appReady` is published
only after the
index reaches a terminal phase and the initial tree, language warming, and
writing initialization have settled. Successful indexing hides compact progress
independently of remaining writing preparation; an
index error remains visible.

### Native change propagation and per-file projections

Figaro writes known Markdown files atomically and updates that one index entry
in the same vault lock. The recursive native watcher sends a debounced set of
changed paths to the backend: a one-file external edit similarly rereads and
reprojects only that file, while creates/removes update the tree as needed.
Operations are OR-ed per path over the quiet period, so the pure
`planVaultWatchChange` decides from what the path is on disk now, never from
the operation alone: a note saved by remove-and-create is read again, a folder
that vanished takes its indexed notes with it, and a folder that appeared has
its Markdown reconciled by the single-note rules without re-reading notes
whose metadata already matches. One batch may index or drop at most 256 notes
one at a time; beyond that the index is invalidated for a single rebuild. The
quiet period is 180 ms but a batch is never postponed past two seconds, watch
sets are resynchronized once per batch, and a kernel event overflow is
delivered as an unknown-scope refresh instead of being logged and lost.
Recent Figaro-originated write events are recognized so the watcher does not
repeat the save work; that includes the link rewrites of a rename, move or
merge. A link-style conversion, which may rewrite most notes, invalidates the
index and cached tree once instead. After an internal copy reaches disk, an active watcher is
the production authority for intervening external changes, so a current index
parses only the copied subtree and exact copied paths acknowledge the
corresponding watcher batch. Watcher-less adapters retain the complete
pre-existing Markdown metadata validation and cold fallback used by tests and
unsupported environments. A move or referenced-file rename prunes link
rewriting to indexed source/target candidates, then remaps path-derived records
while retaining already parsed bodies, tokens, trigrams, and content-derived
projections. The index revision advances on every rebuild and mutation so
dependent caches cannot outlive their source. Other ambiguous broad changes,
such as merges or an unscoped notification, deliberately invalidate and rebuild
one coherent snapshot; correctness wins over a speculative partial update.

The `vault:changed` event includes `tree_changed`, `kanban_changed` and, when
the batch is scoped and at most 256 entries, `paths`: the external
vault-relative changes (empty for pure acknowledgements of Figaro's own
writes). `core/vaultChangeScopeModel.js` treats a missing list as an unknown
scope. Coalesced tree refreshes merge scopes; rendered image and diagram
previews remount only when a changed path is an image or diagram, and Activity
dates and Git status re-read history only when the open note changed. On a
cloud-synced vault this keeps unrelated sync activity from re-reading every
preview or running Git status. An unknown scope refreshes everything, as before.
Content-only external Markdown changes refresh dependent data without
requesting a new file tree; directory or entry changes schedule the normal
coalesced tree refresh. An acknowledgement of a Figaro-originated save has
both flags false: the frontend already replaces that file's Kanban cards from
the saved snapshot, so it does not request the complete board again. The
initial index is still built after the first Wails window and restored active
buffer are allowed to appear, so indexing does not delay shell creation or the
first editable note. Compact status progress owns the remaining warm-up
interval while the initial tree and index finish concurrently.

Each indexed file owns its own tag, Kanban-card, daily-note, date-link,
month-grouped Calendar-day, accent-folded search fields, term frequencies,
trigram, and Markdown-backlink
contributions. Those projections are derived in one line-oriented document
walk. A known
one-file update removes its old contributions before adding its new ones,
retaining unrelated card slices, Calendar projections, and reverse-link
entries. The pure `internal/search` package owns Unicode normalization, query
tokenization, bounded prefix/edit expansion, BM25F field scoring, and
best-passage selection without filesystem or Wails dependencies. The native
index incrementally maintains sorted term postings, document frequencies,
field lengths, and a vocabulary over title, headings, tags, path, and body.
Cold rebuilds append postings in deterministic path order and therefore avoid
per-entry sorted insertion; incremental replacements retain exact sorted
remove/insert semantics.
Exact variants lead prefix and conservative fuzzy variants; field and match
weights live in explicit global, title-only, and link-completion profiles.
Case-sensitive search reanalyzes only candidate text against the original
spelling instead of duplicating the complete index.

The older compact three-byte postings remain the verified substring fallback
for literal single-term fragments and legacy date lookup. Exceptionally large
or high-entropy notes remain in that bounded fallback set, so correctness never
depends on indexing every trigram. Ranked results transfer one strongest source
line plus the exact matching-line total; one query reuses that passage across
byte-identical pooled content. Markdown link completion calls the same native
search use case with a title/path-heavy profile and a ten-result boundary.
This keeps the common save/watcher path proportional to the changed note and
its affected derived data; a full derived rebuild remains reserved for the
first vault scan and genuinely broad filesystem changes.

The file tree has a separate metadata projection under the same vault lock.
Its published hierarchy is immutable and may be returned unchanged across
no-change refreshes; a flat path map updates known file writes/creates and
adds known copied subtrees or remaps known moves before rebuilding the hierarchy in memory. Broad
mutations,
ambiguous watcher batches, and unscoped notifications discard that projection,
so the next request repeats the established root-scoped scan. The bridge still
returns the complete hierarchy; this cache removes rediscovery cost without
changing tree membership, sorting, hidden-path, or symlink rules.

### Relationships and vault health

`relationship_paths.go` owns the pure mention-path plan: validate both Markdown
identities, reject traversal and self-links, then return portable slash-separated
vault-index keys. The relationship coordinator reads the index and executes writes
only after that plan succeeds, including for Windows nested note paths.

Relationships reuse that same index for both reverse backlinks and unlinked
mentions. Trigram postings first exclude files that cannot contain the target
title; the exact mention scan then walks only candidate cached sources,
excludes fenced code and existing link syntax, and returns a small context
window around each plain-text title match. Linking one mention is a root-scoped, line-specific
atomic write: it rechecks the current source under the vault lock, refuses
ambiguous/stale targets, updates the affected index entry, and renders the
user's selected Markdown or conventional Wikilink syntax. The frontend saves
open Markdown buffers before that operation so an in-memory edit cannot be
silently overwritten.

Vault health is deliberately separate from the hot index projections. It is a
user-triggered, read-only root-scoped analysis: cached Markdown source checks
vault-local Markdown/Wikilinks and structural frontmatter delimiters, while
the warm file-tree inventory identifies common unreferenced attachments and
repeated basenames. The pure `internal/notenames` package canonicalizes Markdown
names and applies the conservative content-overlap rule used for possible
duplicates: same-folder variants need no content evidence, while cross-folder
variants do. Exact repeated basenames stay informational. The frontend mirrors
the same pure canonical-name rule for sibling create/rename planning and missing
conventional Markdown-link review. Injected use cases own the dialog/navigation
sequences before filesystem effects begin. A separate pure link plan locates
only the clicked destination and revalidates its source bytes after the dialog;
the CodeMirror adapter then dispatches the ordinary dirty editor transaction
before the existing tab-replacement save guard runs. The same pure link core
normalizes Markdown reference labels and distinguishes unresolved bracket text
from defined full, collapsed, and shortcut references. New-link autocomplete
uses the native relevance index's link profile for existing targets, then a
pure same-folder creation/insertion plan plus an injected coordinator;
the backend create must succeed before the adapter replaces the typed prefix,
while cancellation and failure perform no editor transaction. Dot-directories and
symlinks are excluded; external URLs, mail links, and code fences are not
findings. A report cache is keyed by index identity and revision; any known or
ambiguous vault mutation invalidates it. The report contains only
vault-relative paths and lines, so UI navigation needs no filesystem access.

### Today dashboard, Calendar and Kanban projections

The full Kanban board remains available for its workspace, but the Today dashboard asks the
backend for its bounded unfinished-card projection and due-task summary directly. A bounded top-k
selection avoids copying and sorting the complete
board for that small result. Due work is deduplicated by source line,
prioritized ahead of undated work, and joined from private task metadata onto copies of indexed
cards. The joined schedule projection is cached by index
revision and schedule revision, so Calendar, Today, and due-task reads do not
repeat a full-board overlay. The Markdown
index never interprets due-link syntax. Pure Go and JavaScript helpers own
date validation, local-day comparison, priority, locale week normalization, month-grid construction,
note-intensity buckets, shared sidebar/picker month presentation, accessible day-label composition,
and tooltip placement; root-scoped task
mutation, DOM presentation, and the local-midnight timer remain effect adapters. Its Inbox,
pinned, recent, and rediscovery collections are pure projections of the
already-loaded tree, vault appearance settings, local recent-file state, and
the local calendar date. The open-or-create daily-note use case receives its
tree, Inbox-directory creation, exclusive file creation, refresh, and navigation
effects as explicit ports. It prefers `Inbox/YYYY-MM-DD.md`, retains a root-file
fallback for existing vaults, and opens a same-name creation collision without
replacing it. The eager `calendarLocale.js` adapter reads the operating-system locale through
`Intl`, while its pure
model accepts the resulting first weekday and weekend set; no holiday source or calendar permission
enters the application. Its pure session-selection plan chooses local Today when no in-memory
selection exists; the panel-open coordinator restores the selected month on later openings without
persisting that selection across launches. The shared vault index maintains per-date note-path
reference counts and
matching note rows so a daily note or normally linked Markdown file contributes once to both the
month count and selected-day results, while metadata deadlines supply the independent task signal.
Calendar month navigation similarly copies only that month's pre-grouped daily-note, linked-day, and
metadata-derived due-task lists plus compact day summaries containing note counts and due titles.
While a Markdown tab
is dirty, the pure Calendar model replaces that file's saved date associations with its current
in-memory buffer; editor events schedule this projection on the next frame without scanning or
saving
the vault. Vertical wheel policy is isolated in `core/calendarWheelModel.js`: it rejects modified
and
horizontal gestures, accumulates high-resolution deltas, and returns only a month offset. The
Calendar
DOM adapter claims wheel input from the month grid, while the distinct selected-day overflow region
keeps native scrolling. These narrow methods avoid per-day requests and avoid transferring or
filtering the rest
of a large vault merely to render a small overview.

The central Calendar workspace and the date picker both consume the pure
`calendarMonthPresentation` plan and the shared `calendarDayTooltip.js` DOM adapter. The application
composition root injects Calendar's cached, dirty-buffer-aware month loader into `datePicker.js`, so
the picker receives the same visible activity data without importing the sidebar controller or
calling the backend itself. The overlay still owns shortcut/footer controls and makes every in-month
day operable for due-date selection; its grid typography, locale order, theme state classes, labels,
and rich activity details stay identical to the sidebar presentation.

The frontend has two complementary hot paths. An unsaved Kanban change is
projected from the dirty tab buffers on the next animation frame, without an
RPC; a Figaro save folds its final buffer into the same board snapshot, while
external changes still request backend data. The file tree still receives the
complete structural model for correct sorting and session restore, but it
renders descendants only for explicitly expanded folders. The active
document's selected state and dirty-buffer markers are patched on mounted nodes
during tab and save-state changes rather than rebuilding that structural DOM.
Clean background tabs have no tree projection because their open state does
not alter a file operation. This prevents large collapsed or expanded trees
from imposing a hidden DOM/layout cost on ordinary tab switches.

Keyboard card ordering is a separate presentation projection rather than a
rewrite of note lines. The pure Go `orderedKanbanCards` transformation and the
matching frontend `core/kanbanKeyboardModel.js` reconcile saved references by
file/line/text, fall back to file/text after edits shift a task, and append all
unmatched cards. The root-scoped adapter atomically stores only those references
in `.config/kanban-order.json`; column and vault-path rename/delete workflows
rewrite or prune them. `kanban.js` owns keyboard events, status/focus handoff,
and the existing hashtag mutation boundary for horizontal moves. Large board
columns keep variable-height geometry in a deterministic Fenwick height index
owned by `core/kanbanKeyboardModel.js`. The DOM adapter calibrates that index
from rendered card strides, resolves scroll anchors through it, and reconciles
only entering/leaving window edges so shared cards retain identity. Browser
scroll anchoring is disabled for that explicitly rebased surface, and transient
hover elevation pauses until scrolling is quiet.

`core/kanbanBufferModel.js` retains parsed cards per dirty buffer and evicts saved
or closed buffers. Equivalent card fields preserve projection identity through
prose edits; source-line changes still invalidate task references. Cards and
column discovery share those projections. The adapter caches the overlay by
saved-board and dirty-projection identity, skipping board publication, schedule
projection, badges, and mounted card updates when tasks are unchanged.

Hashtag completion deliberately reads a second, stable projection of the saved
Kanban columns rather than the dirty-buffer column list. Unsaved tags still
reproject the visible board immediately, but a partial new tag cannot become
its own completion candidate during the same typing frame. The pure
`core/taskDueDateCompletionModel.js` owns column normalization, saved-column
suggestion matching, and literal hashtag eligibility. It no longer offers
post-Space due-link insertions. `core/taskDueMetadataModel.js` plans preferred-style
date-link insertion and removal of the unchanged `@date` command, assigning an
untagged checklist item to TODO. `core/taskLineTokens.js` supplies source ranges
for replacing exactly one date/tag while preserving multiple values and protected
inline syntax. Plain prose receives only the link, without metadata I/O.
`taskDueMetadata.js` coordinates injected note-save/current-snapshot/deadline
ports. The CodeMirror adapter owns the source transaction and shared date
picker; normal save conflict handling must succeed before metadata is attached.
A stale buffer or failed save attaches no deadline. Cancelling the picker
leaves source untouched. `SetTaskDueDate` checks the exact saved task source and
preserves its existing start while atomically changing only private metadata.
The Board card adapter uses the same `SetTaskSchedule` port for its independent
Start and Due pills and its clear-both command. Pure `taskScheduleUpdatePlan`
validation preserves the untouched endpoint and schedule identity before any
write; the DOM layer owns picker/menu events and refreshes the shared Board,
Gantt, Calendar, Today, and reminder projection afterward.
Known note saves use `taskschedule.DateEdits` and `RebindDateEdits` to preserve
schedule identity across uniquely matched date-only source changes. This leaves
ordinary identity rules intact, rejects schedule collisions, and uses the same
metadata-first/note-write/rollback adapter as first-start changes. Unrelated or
ambiguous title edits remain unresolved instead of guessing.
The picker receives its visible-month source eagerly at startup.

### Timeline, Gantt and task schedules

Kanban's alternative Gantt projection is eagerly imported through `kanban.js`.
Calendar and Gantt both consume `timelineViewport.js`, the shared measured
date-anchor, wheel/pan/keyboard, and buffered-edge component. Its pure policies
and localized labels live in `core/timelineModel.js`; Calendar's existing API
re-exports those policies while retaining only its note projection locally.
Calendar supplies note/day rendering and cached native date reads; Gantt
supplies task rows, sticky-name inset, and denser day widths. No task metadata
or note-loading policy enters the shared viewport.
`core/ganttModel.js` owns deduplication, schedule precedence, inclusive date
geometry, range shifts, row windows, counts, and measured pointer-zone
classification. Compact bars reserve a center move target between proportional
endpoint hit regions, so the DOM event's child target is never authoritative.
`kanbanGantt.js` adapts DOM, pointer capture, and the existing date/picker primitives through
injected
save/open/status ports. Each endpoint's geometry remains feature-owned while
its visible dot reuses the approved image-resize-handle primitive. The hit
region stays inside the bar, while only that primitive's pseudo-element is
translated by half its own width to straddle the painted boundary; pointer-zone
policy and the one-day center target therefore do not change. Its empty
status is a sibling overlay of the translated
timeline track, so it remains centered and announced even when the horizontal
viewport is scrolled. `kanban.js` coordinates native persistence, dirty-buffer
preconditions, and ownership of the one application status region; leaving the
workspace deactivates Gantt and releases its status ownership while retaining
the session for a stable warm return. Actual session disposal still removes its
listeners, pending work, and detached controls.
Gantt date-picker choices and clearing persist immediately through the existing
save port; failed writes preserve displayed saved dates. Inspector-scoped document
listeners dismiss on outside pointer presses or unconsumed Escape and are removed
on closure, deactivation, and disposal. The body-portalled date picker is owned
by its inspector: inside clicks remain interactive and its Escape is consumed
before the parent closes. Outside dismissal keeps the clicked control's focus;
Escape restores task focus even if persistence has blurred a disabled control.
Neither cancels a submitted write nor lets its completion reopen the UI.
Ambiguous-record reconnection retains its
explicit action. Keyed row patches preserve mounted bars, names, and focus
instead of replaying their initial visual states at every page boundary. Native
vertical scroll events are passive and coalesce into one row-window projection
per animation frame; keyboard navigation retains its synchronous reveal/focus
path, and disposal cancels any queued projection.

`internal/taskschedule` owns pure identity reconciliation, immutable date
updates, collision refusal, and path rewriting. `task_schedules.go` supplies
current indexed source references and root-scoped atomic JSON I/O under the
vault/settings locks. `.config/task-schedules.json` is separate vault-local
application state: it supplies Board, Gantt, Calendar, Today, and reminders
without modifying notes or adding Calendar links. `task_schedule_projection.go`
joins resolved dates onto copies without mutating the Markdown index.
`transitions.go` plans first starts on actual moves into non-TODO columns;
initial indexing never starts tasks. Explicit tag moves and the synchronous
native save command use `CommitChange`: write metadata, atomically replace the
note, and restore metadata if replacement fails. Editor saves instead establish
durability first through `SaveFileToDisk`; after the Git attempt,
`RefreshSavedFile` applies metadata against the retained prior text without
rewriting the note. A metadata failure is reported separately and retains its
retry baseline. Existing starts and overdue deadlines
are preserved; an end date before the actual start is a valid late task.
Unique canonical task text follows line/tag changes; duplicates require their
unchanged source-task fingerprint. Unresolved records are preserved rather than
silently deleted or attached to a replacement. Explicit reconnection validates
both the live source and target ownership before replacing one record.

## Passage activity attribution

`internal/activity` owns pure snapshot attribution and path-move planning.
Unchanged-line matching combines stable edges, unique anchors, and bounded
local LCS; uncertain duplicate regions stay unattributed. Events carry parent
links to earlier edits and source excerpts. `internal/history/activity.go`
reads bounded immutable first-parent Git snapshots and supplies committer time,
with a disposable four-entry cache behind a lock separate from Git mutations.
It follows persisted Figaro move boundaries and detected Git renames. The
rooted `activity_paths.go` adapter bounds metadata reads; desktop relocation
includes `.config/activity-paths.json` in the same atomic, rollback-capable move
transaction as writing choices. No activity state is inserted into Markdown.
The desktop activity entry point validates vault containment first, then converts
the native path to Git's slash-separated form. The history adapter continues to
reject backslashes, drive prefixes, and escaping paths; Windows folder paths are
normalized at the caller boundary rather than weakening that validation.

`core/activityModel.js` owns draft alignment, Markdown passage projection, local
day grouping, compact year-bearing date labels, selected-range remapping, and
parent-event traversal.
`usecases/activityReview.js` coordinates injected native loading, worker
projection, cancellation, timers, source snapshots, and publication. The
composition adapter `activity.js` wires those ports to the owned Markdown
buffer and shared pane. `activityWorkerClient.js` initializes eagerly and
restarts cancelled/failed workers; it has no renderer-thread fallback.
`activityGutter.js` maps CodeMirror ranges through edits without parsing text,
rebuilds markers for the viewport, and adds line backgrounds without replacing
source. Edit transactions supply a local day through an adapter annotation;
range reconciliation applies the pure temporary-date policy without parsing
source. Confirmed Git attribution wins, and document resets discard temporary
dates. Its outer rail participates in the existing measured writing inset.
`views/activityView.js` renders safe source text and approved buttons/cards;
`historyPaneTabs.js` coordinates Activity/Versions without coupling their owners.

## Git status and history restoration

Editor changes mark their tab model dirty synchronously, then publish the
one-time dirty transition to the tab bar and status controls. This ordering
keeps saves and rapid tab switches safe while ensuring the active-file
local-history action immediately becomes actionable again after a later edit.
A clean state is deliberately silent: the frontend shows **Save to history**
only when recording that file is an available action.

The active-note dirty query is path-scoped below the Wails layer. Its adapter
compares that one path in HEAD, the Git index, and the root-scoped worktree;
clean tracked files use the index stat cache, while uncertain content is hashed.
Untracked paths evaluate only applicable ancestor `.gitignore` files. Unmerged
entries are observably dirty, and submodules retain go-git's complete-status
fallback. This keeps the status control independent of unrelated vault size
without replacing Git's result semantics.

Auto-Commit deliberately has no timer or repository-wide operation. Its
single persisted boolean causes a successful active-file save to invoke the
same root-scoped `CommitFile(path)` path as the explicit history action. That
path stages only the requested file and refuses when another path is already
staged, because go-git commits the index as a whole. Unstaged changes in other
notes therefore remain outside both the new commit and the target note's
restore history. `commit_plan.go` compares immutable HEAD/index/target metadata,
including HEAD-only staged deletions; `commit_file.go` captures the requested
file through `os.Root`, writes its immutable blob, and stages exactly that
snapshot. It avoids whole-worktree status/Add scans and caches HEAD metadata
under the exact commit hash. It rechecks index and HEAD after blob storage,
refuses observed external changes, and restores the original index if commit
creation fails. This is not a cross-process Git transaction; external Git
clients should finish their operations before retrying a refused history save.

`vaultPathMu` protects path identity for the history operation; `vaultMu` is
held only for the target-file capture. The order is path lock, repository mutex,
then short content read lock. Rename/move/merge/delete/restore take the path
write lock before the content write lock, so waiting on Git cannot monopolize
the content lock. Ordinary note saves need only the content lock and can land
a newer revision while Git stores the captured bytes. Archive/recovery entry
points called with vault locks already held must also hold the path write lock.

File-tree deletion is a separate, explicit history boundary. The frontend
first persists dirty affected CodeMirror tabs; the backend then holds the vault
write lock while the history adapter enumerates the target through `os.Root`,
stages the exact current target—including tracked children already removed—and
creates or identifies the commit that reconstructs it. Whether anything else
is staged, and whether the target itself changed, is read by the pure
`compareArchiveIndexWithHead` from the Git index and the cached HEAD tree; no
repository-wide status is taken, and unmerged, intent-to-add or submodule
entries select the complete-status fallback. The deleted notes are then
dropped from the shared index in place rather than through a rebuild. The pure
`internal/recovery` registry rules order, find, and remove opaque records; the
desktop coordinator atomically persists those records in vault-local
`.config/recently-deleted.json` before `RemoveAll`. The archive path refuses
unrelated staged entries and restores the prior index if staging or commit
fails. Any preparation, archive, or registry error aborts removal, so the
recorded bytes and filesystem deletion cannot be reordered by another Figaro
mutation.

After successful deletion, tab removal uses the same pure
`core/tabNavigationModel.js` close-navigation plan as ordinary tab closing.
The plan returns a surviving tab ID and the remaining activation history;
`tabManager.js` owns the state update and editor activation. It prefers the
most recently used surviving tab, then a remaining file, then another tab;
the empty workspace shows Home. The adapter passes the ID directly so the
deleted document cannot remain editable without a corresponding open tab.

Recovery reverses that coordinator without treating Git as a filesystem API.
The history adapter reads regular-file and symlink blobs from the exact commit;
the desktop adapter validates the record and destination through `os.Root`,
builds the complete file/folder beneath a unique sibling staging name, and
publishes it with one rename only when the original path is absent. Extraction
failure removes the stage, destination collisions and missing parents change
nothing, and the durable record is removed only after successful publication.
The frontend's ten-second Undo and Settings list call the same native restore
use case and request a normal tree refresh.

History is non-destructive: a revert saves and commits the pre-revert content,
saves and commits the selected historical content, then reloads the right-pane
list. The selected-version action lives with its History entry, while the
editor banner remains informational; this makes the resulting latest commit
and the current editable version unambiguous. Commit hashes remain panel-local
lookup keys only: the user interface identifies revisions by their timestamp
and latest-state marker rather than exposing Git plumbing.

The optional History comparison is intentionally a bounded Markdown-source
diff rather than rendered HTML. It classifies headings, lists, fences, and
frontmatter while retaining the original text. The UI renders only additions,
removals, and two surrounding context lines per hunk in a full-width action
row; long unchanged stretches collapse to one separator. Small revisions use
a line LCS; large revision pairs preserve their shared prefix/suffix and cap
changed-line output so inspecting history cannot create an unbounded UI
allocation.

### Note merge and revision counts

Merge Notes removes its sources by the same rule as deletion: nothing is
removed that was not first archived. `usecases/noteMerge.js`
(`createNoteMerge`) sequences four injected ports: save unsaved edits in the
chosen notes (`prepareTabsForNoteMerge`; a note that cannot be saved stops the
merge), call the backend, close the merged-away notes' tabs, and reload the
surviving note's open tab from disk, because a stale buffer would replace the
merged file on its next save. `MergeNotes` in `app_merge.go` compares the
chosen notes by file identity and refuses one chosen twice. It archives every
source in local history and registers each in the recovery list, with
`recovery.UniqueID` keeping record IDs distinct, before the master is
rewritten; unavailable history or an unreadable or unwritable list merges
nothing. Records are withdrawn again for sources a failed write or removal
left in the vault. The result carries `deleted_ids` beside `deleted`, and the
shared index is updated for the affected notes only.

Neither the History panel nor the status bar's revision count walks the
history per call. `path_history.go` keeps a `pathHistoryIndex` for one state
of the repository's references: the first `GetFileHistory` or
`GetCommitCount` walks every reference once, newest committer time first, and
records for every path the revisions in which it differs from the parent (for
a merge, from every parent), so a revision is listed whatever another branch
has in front of it. Later calls answer from memory while the references are
unchanged, and new single-parent commits on the current branch, which is what
each save adds, are diffed alone for up to 256 revisions. Any other reference
change, such as a branch, tag, merge or rewrite made with Git, drops the index
and walks again.

## Writing lenses and prose analysis

### Lens coordination, inline findings and rule policy

Writing lenses share the right-pane coordinator and responsive layout.
The coordinator applies the pure `core/rightPaneState.js` tab-selection plan,
closes the outgoing owner, and invokes the registered opener only after the
matching tab activation mounts its buffer. Pane selection is per tab; requested
splitter width is shared across modes. Settings and planning round trips
therefore restore the document pane without copying stale preview content.
`usecases/writingLensesApplyAll.js` drains document writes before its injected
atomic vault update, then replaces all cached preferences after outstanding
loads settle. The pure Go plan validates all entries and preserves metadata.
`usecases/writingPathContinuity.js` gates storage access around file-tree native
rename/move/merge calls; active writes finish first and queued operations resolve
a mutable document entry's current path after completion. `core/writingPathModel.js`
prioritizes specific merge collision names over the containing folder mapping.
Mounted preference/review controllers retain their identity and retry state.
`internal/settings/writing_relocation.go` plans document-key changes without I/O
and preserves opaque fields; `internal/writing/relocation.go` applies them through
a narrow injected writer with reverse rollback, including uncertain writes.
The desktop adapter supplies root-scoped atomic writes and holds `writingStateMu`
across metadata and path mutation. This lock is distinct from the Vale lifecycle
lock and from general settings. Destination records are not merged or overwritten.
`core/writingLensesModel.js` normalizes independent lens combinations, language,
and buffer-ownership decisions for nine internal check families exposed as five UI groups.
`writingLensGroups` composes Proofreading, Clarity, Directness, Inclusive language,
and Formulaic writing; `writingLensGroupState` derives selected/partial state and
language-specific coverage without changing persisted IDs or analyzer memberships.
Group actions expand only supported members; loading preserves exact legacy subsets.
`writingLensesExpansion` owns loaded-document/default versus explicit expansion
policy without DOM effects. The eagerly imported `disclosure.js` DOM adapter
composes the shared `.ui-disclosure` primitive, native button, stable summary and
chevron, and inert/ARIA visibility. CSS owns the reversible in-flow animation;
there are no timer, measured-height or editor dependencies.
`core/writingLensHelpModel.js` owns editorial examples, limitations, and language-specific
help content as pure data. `writingLensesModel` separates the one-sentence summary
from partial/support detail. `views/writingLensHelpView.js` owns the nonmodal
help portal and dismissal/focus lifecycle, reusing the shared example renderer
and approved menu/icon buttons. `core/floatingMenuModel.js` plans optional left
placement with the existing vertical fallback; `floatingMenu.js` measures and
positions it. The shared pane/Pure view owns help across document changes and
parent closure. All modules are eagerly imported; opening help performs no
analysis, source transformation, or preference write.
The model derives each disabled-lens explanation
from language support and preference state. The shared writing view publishes
that reason to the existing checkbox/label tooltip and accessible description.
`usecases/writingLensesPreferences.js` owns
serialized/coalesced persistence and retry state. The views compose
the existing Settings combobox, checkboxes, buttons, and notices, plus the user-approved
rounded borderless suggestion primitive. `core/writingInlineModel.js` selects current visible ranges
and overlapping occurrences without I/O. `writingInline.js` owns the CodeMirror
current-finding state, viewport-only marks, hover geometry constrained to the
visible editor, and keyboard focus; `views/writingInlineView.js`
composes the approved menu and buttons. `core/writingLinkModel.js` computes exact
label ranges and disjoint paint segments without effects. `writingLinkHints.js`
adapts mounted link widgets through public CodeMirror DOM positions, limits
matching to the viewport, and decorates labels after drawing without rebuilding
widgets; a measure still queued when a file-mode switch removes the plugin is
ignored. The writing StateField owns persistent decoration range trees; mounted link
labels query that tree directly, avoiding a rebuilt full finding-array index. Mounted labels retain
their document/range/text and
visible-findings plan; unchanged reconciliation skips source reads and painting. Covered source
marks schedule a measure write even when CodeMirror
needs no redraw. Hover requires the painted plan to belong to the current
finding range tree, so cached choices cannot outlive result invalidation. Link hover uses the
existing writing tooltip with the widget
range for geometry and retains destination information. A document transaction closes the popup and
uses `core/writingRetentionModel.js`
for structural/global invalidation policy. The CodeMirror adapter filters only
touched paragraph ranges from a separate local-finding tree and maps that tree
through actual changes. Snapshot callers may lazily enumerate findings; editing
and hover never need that array. The adapter reads only touched paragraphs;
structural Markdown edits invalidate all marks, and document-dependent concepts
are never retained. Retained marks have no action callbacks. The analysis
coordinator keeps prior cards and their original analyzed identity while the
replacement engines settle; an explicit stale flag blocks Apply and bulk Apply. Every popup action
captures its displayed analysis identity and
uses the same fresh-source guard as pane actions. The editor eagerly registers
the extension; the snapshot adapter publishes effects without re-running engines.
`core/writingTokenCache.js` owns a bounded LRU computation cache; the vendor build
wraps the unchanged pinned Slopless word and sentence splitters, and the phrase
matcher's normalized-word helper, through `writingSloplessCache.js`.
Each analysis clears it in `finally`, and callers receive copies. No package
files in node_modules are modified. `core/writingParagraphModel.js` rebases a
paragraph, while `writingParagraphRule.js` supplies the original rule with that
local tree and reports against the original node. This avoids quadratic prefix
allocation by sentence-splitter without approximating punctuation checks.
`core/writingWorkBudget.js` and `internal/writing/budget.go` keep size-based timeout
policy separate from timer/process adapters: two seconds per started 64 Ki source
units, bounded to 5–30 seconds. Worker initialization remains five seconds, and
cancellation rejects callers immediately. Prose and spelling workers stop at cooperative checkpoints
and retain caches; initialization failures, errors and deadlines still terminate them. Native Vale
uses its existing cooperative worker.
`core/writingTechnicalModel.js` separates URL contents from surrounding punctuation
and shares technical-token ranges between prose projection and spelling.
Opaque tokens need explicit path, known filename-extension, email/URL, or
identifier structure; ambiguous slash/dot-separated words remain prose. Both
also share pure footnote-identifier ranges from `core/writingFootnoteModel.js`.
Undefined markers stay protected; spelling parses neutralized opening brackets
to retain definition-body prose at original offsets. Spelling
masks parsed emphasis delimiters before identifying paths; token boundaries
preserve quotes, possessives and numeric compounds. `core/spellingVocabulary.js`
contains recognition-only English terms. `core/spellingVariantsModel.js` holds
two pure English tables behind a supplied dictionary predicate: the other
variety's spelling of a word, and nouns that take no added “s”. The dictionary
adapter marks reviewed and regional corrections explicitly; the pure bulk
planner requires this flag for spelling. The resolver, not the adapter, decides
that a repeated unfamiliar word is reviewed once, so that rule sees the whole
note and the saved decisions together.
`core/writingContextModel.js` bounds phrase context to nearby prose in the same
block, guarding technical noun senses, familiar vocabulary, meaningful modifiers,
acronym-definition wording and Directness reader-assumption advice (instructions
or reader-addressed sentences only). It also classifies modifiers as filler or
vague quantity and detects a named passive actor; `writingAnalysisModel.js`
applies the passive cluster rule after findings are built. Technical passive guards use nearby subject and
predicate evidence; descriptive guards use bounded time, location, physical
state and possessive-gerund cues. Passive context reads at most 256 projected
characters on each side and does not cross sentence/block boundaries. Explicit
actors remain reviewable, including after time/location phrases. Pure existential
guards preserve reviewed quantity/location and availability wording within a
160-character context; they retain weak introductions and never read hidden text.
These decisions suppress only their editorial concern, preserving overlapping
grammar corrections. Quote-style review uses the pure typography convention in the
worker; raw paragraph caches remain unchanged and every resolution uses the
current whole-note convention. The resolver maps each rule to a kind and lens;
moved kinds keep a `legacyKind` so earlier Ignore decisions still match.
`core/writingLensesModel.js` groups check IDs under distinct UI group IDs and
counts visible findings per group for the pane badges. Acronym
definitions are cached per acronym within one resolution, never in global state.
Spelling does not consult them: its dictionary policy accepts a word of two to
five capitals as an acronym, so only the Clarity check depends on definitions.
Technical masking includes lower-camel-case and PascalCase identifier shapes,
including dotted members with at least one internal-capital segment. Ordinary
slash/dot-separated prose remains eligible. A separate
linear nesting check verifies visible opening marks inside one projection block
before retaining a textlint unmatched-pair warning. Equivalent indirect-opening
advice shares a canonical finding and retains its contributing lenses, raw
evidence and legacy Ignore kind. No new effect boundary or input-handler work
is introduced. Pure grammar keeps bounded noun-head and clause decisions separate
from the native adapter. Its CountableAmount finding spans the complete local
phrase; advisory-only CommaSplice establishes its own finite-clause evidence.
The frontend grants local eligibility only to these two explicit rule entries;
every other grammar rule needs its clause free of hidden text (its sentence, for
the four checks that read part-of-speech tags) and keeps exact-source action guards.
`core/writingAdditionalRules.js` owns curated consistency, punctuation, and
sentence-length rules over mapped prose, with no external effects. The eager
runtime eagerly initializes pinned article, contraction, redundant-acronym,
quotation, equality, sentence-spacing, diacritics, and readability plugins and
rejects context spanning hidden text. `core/writingPackagePolicy.js` holds the
formula thresholds and paragraph eligibility, and expands spacing observations
to meaningful adjacent words without crossing protected content or line breaks.
The same pure policy restricts equality advice to reviewed generic expressions,
gendered occupations and the paired computing terms, names concise alternatives
without authorizing an edit, reports possessive roles the package tokenizer
misses, and handles reviewed/uncertain article pronunciations; exact source
mapping is separate from editorial suitability. The resolver owns the reviewed
plain-language replacement table and gathers the alternatives named by each
package for manual editing.
Mapping version 29 includes curated grammar policy 13, the local formulaic frames, package pins, reviewed terms/acronym
exceptions, editorial policy version 11, spelling vocabulary version 7, and formula options in
snapshot
identity. The resolver keeps formula and length advice distinct, merging only equivalent
concerns and retaining every contributing lens and native source. A pure comma-spacing
comparison trims unchanged context from the two reviewed rules’ safe edits. Only
identical minimal edits adopt the local occurrence range, intent and action; the
original native observation remains attached. Different edits, advisory-only
observations, protected ranges and unrelated grammar rules retain their identities. Enabled lenses
alone may supply fixes; unreviewed simplification matches remain advisory. Readability never
generates fixes.
`core/writingTypographyModel.js` identifies balanced quotations and derives
existing punctuation conventions without I/O. A second mapped projection
exposes quotation punctuation to its own checker while prose wording remains
masked. The pure resolver validates each delimiter before composing a single
source-preserving quote edit, including across Markdown formatting. Fourteen pinned
proselint rules are loaded from embedded data with the fixed Vale configuration and
notices; equivalent cliché/jargon spans retain both sources in one finding.
The use case requests Vale for the Plain language, Directness, Repetition,
Consistency, Readability, or Grammar & punctuation check families; enabling one through its UI group
runs missing Vale work before evidence can be reused. Every
finding retains its exact source slice separately from its projected wording so
sentence-wide marks across Markdown formatting keep the same freshness guard.

### Analyzer runtime, review decisions and spelling

`writingRuntime.js` is a build entry for the eagerly loaded retext/textlint worker. It
parses Markdown into prose with exact source mappings and retains analyzer-native
evidence. Its asynchronous `analyzeWriting` coordinates retext with the actual
textlint kernel and maintained text parser in `writingTextlintRuntime.js`.
The adapter initializes the punctuation, terminology and selected Slopless rules before worker
readiness; failed initialization
terminates that worker and remains retryable. `core/writingTextlintModel.js` owns
the reviewed names, escaped-mark projection, relevance prefilter, native span
conversion, reviewed uppercase-word exceptions, and acronym-definition recognition
across soft wraps within one eligible projection region. Ordinary
prose without opening marks or reviewed names skips punctuation/terminology execution, while
the dependencies remain eager. Build adapters disable terminology's optional
Node file loaders with explicit errors; browser `assert`/`process` dependencies
support the real kernel. No runtime filesystem or dynamic import is introduced.
`writingSloplessRuntime.js` statically imports 30 public Slopless 0.2.38 rule modules
into this worker. Its CLI is not bundled. The pure `core/writingFormulaicFrames.js`
detects five Figaro-local frames; the textlint adapter appends its messages to each
Slopless paragraph result, so they share the paragraph cache. `core/writingSloplessModel.js` owns
selection, neutral messages/examples, native-range validation, the vocabulary-cluster guard,
package-first merging of local frames
and first-occurrence anchors for each verified repeated word. All selected rules
use protected prose; quote style comes from `retext-quotes` instead. Snapshot configuration includes
the exact rule map.
The new Formulaic writing lens only filters the resulting advisory findings.
See [the complete rule inventory](docs/WRITING_SLOPLESS.md).
Six checksum-pinned Microsoft rules join seven write-good and fourteen proselint
rules in the private Vale style set. Sentence-length first-word anchors expand to
a complete eligible paragraph sentence in the pure adapter. All selections and
remaining exclusions are recorded in [the package review](docs/WRITING_PACKAGE_REVIEW.md).
The resolver suppresses familiar/defined acronyms with retained reasons and
offers advisory examples, without guessing expansions or checking unit spacing.
`core/noteLinks.js` shares wiki target/alias ranges between editor navigation and both
writing/spelling exclusions.
`core/writingAnalysisModel.js` purely converts coordinates, maps
canonical concepts, resolves conservative equivalence/conflicts, applies policy,
groups passages, maps display continuity, and validates fixes.
`core/writingDecisionsModel.js` constructs unique context anchors, remaps intact
targets through plain ranges adapted from actual CodeMirror changes, conservatively matches a
distinctive
surviving side on reload, and applies
language-scoped occurrence/acronym suppression without I/O. Decisions participate
in snapshot configuration, so changing them reuses current analyzer evidence
while invalidating stale actions. `usecases/writingDecisions.js` owns one note's
pessimistic load/change/retry/reconcile state and debounced anchor updates through
injected storage/timer and background tracking ports. Input observation only queues immutable source
readers and numeric ranges; deferred jobs track both committed and pending records. Pending commands
remain immutable, while separate anchors reconcile source changes before a response takes effect.
Inactive IDs are computed in the decision worker, never by the view. Definite capacity rejection
releases the pending
command so removals remain possible; uncertain writes keep idempotent retry
until an explicit reload reconciles disk. Reload requests coalesce and wait for
the active tracking job to settle before replacing decisions. Tracking pauses
between edits during loading; remaining source changes run against the loaded
set, with ID-based result matching and no stale-source append. Each workspace caches
these controllers by path. The two `WritingDecisions*` bindings lock rooted
read/modify/write around pure `internal/settings/writing_decisions.go` plans.
Version 1 `.config/writing-decisions.json` preserves unknown fields and other
notes, bounds record/file size, rejects colliding IDs, and supports idempotent
add/remove/reanchor commands. Reanchor updates only context on an existing
identity, preserving unknown fields and never resurrecting a removed record.
The optional `exactOnly` field disables fallback after target edits/deletions;
restoring the original full context (including Undo) can reactivate the decision.
`views/writingDecisionsView.js` shows context/inactive records and composes approved buttons,
notices and suggestion cards in both existing review surfaces. Reversal remains
available independently of selected lenses or whether the original text exists.
`usecases/writingAnalysis.js` owns bounded snapshot generations, debounce,
latest-request scheduling, partial results, and display identity through
injected analyzer, background resolver, and timer ports. `core/writingReviewWork.js` owns pure
resolution, identity continuity, presentation grouping, and decision-tracking transformations.
Result generations reject late resolutions as well as late analyzer responses. `writingLenses.js`
adapts the owned editor snapshot,
document-specific preferences, source navigation, and isolated undoable transactions.
`core/writingReviewModel.js` groups identical suggestions independently of passage
size and plans all-or-nothing bulk edits only for reviewed single-choice kinds.
Every bulk range shares the normal snapshot/source guard and must not overlap;
one CodeMirror dispatch creates one history item. The results view mounts four
distinct cards per page, cycles source occurrences, and creates raw diagnostics
only on request. Shared view helpers disclose extra alternatives and explain rules
before technical evidence; configured lens controls start collapsed.
Spelling runs the existing conservative nspell implementation in a separate
cancellable worker, with current-source eligibility and up to 4,096 cached lookups keyed by language
and exact word across edits. One pass flags every unknown word but spends a
bounded time generating replacements; the rest carry `suggestionsPending` and
the analysis use case repeats the pass over the unchanged source until the
cache is complete, so a note with many unfamiliar words reports at once and
never needs all lookups inside one watchdog window. A token longer than any
dictionary word gets no replacement search at all.
`core/spellingModel.js` uses the eagerly bundled Lezer Markdown parser for
UTF-16 eligibility shared by spelling, context menus and background resolution.
Reference IDs/definitions and indented code are excluded. Defined implicit
link/image labels remain advisory because their text also owns the reference key;
the resolver withholds all wording fixes crossing those labels.
`core/frontmatterRegionModel.js` shares exact leading-YAML ranges with metadata,
including unfinished frontmatter. `core/spellingSuggestionsModel.js` owns the
pure dictionary/suggestion policy through supplied checkers: English possessives
validate their stems and retain the authored suffix in corrections. Loading
dictionaries remains in `spellcheck.js`.
`usecases/spellingDictionary.js` serializes additions through injected load/add
ports and publishes accepted words only after successful persistence. The writing
snapshot includes those words in its effective configuration.
`core/spellingDictionaryModel.js` owns normalized personal-word matching for
review resolution and right-click/standalone spelling. It builds a private
nspell checker with only the pinned English noun plural/possessive affixes;
terminal apostrophes require an accepted s-ending base or plural. English
US/UK expand saved base words and recover the base of a singular possessive;
a terminal possessive also accepts its unpossessed s-ending word without guessing
a singular. Other languages and internal-apostrophe entries retain exact matching.
Frontend lookups and Go persistence use NFC keys while retaining original note
text and UTF-16 ranges; read-only restoration does not rewrite old dictionaries. No shared language
checker is mutated, and no generated form
is persisted. The existing nspell package is eagerly mapped to its browser bundle.
The Spelling
lens owns all spelling enablement and language; no standalone linter is mounted.
Settings mounts `views/spellingDictionarySettings.js` with the same injected
`createSpellingDictionary` instance used by inline review. The Settings wrapper
renders a compact count and Manage launcher; `createSpellingDictionaryEditor`
retains the searchable editor across modal closes. `createDialogShell`,
`activateModal` and `makeEditorModalResizable` own shell, inert/focus lifecycle
and sizing. Pending completions only focus a connected editor; hidden failures
remain visible in the launcher summary. Settings-target navigation can explicitly
activate the launcher after revealing it, so Proofreading shortcuts open the same
dialog. The subscriber is released when the Settings panel closes. Pure normalized filtering and
bounded
alphabetical list planning live in `core/spellingDictionaryModel.js`. Add and
Remove share one pessimistic mutation queue; Undo calls Add for one entry rather
than replacing a snapshot. Backend Remove holds the settings lock over a rooted
read/plan/atomic write and preserves unknown metadata.

`internal/settings/spelling_words.go` validates and plans dictionary changes
purely; `app_spelling_dictionary.go` owns the locked rooted read/atomic-write
boundary for `.config/spelling-dictionary.json`, preserving unreadable data.

### Native grammar, Vale, workers and lens preferences

`internal/writing/grammar` owns 214 bounded pure English decisions and lexical
transformations, including bounded noun/verb, homophone, and pronoun/question
context, reviewed phrase mappings, and punctuation/number mechanics.
`phrase_rules.go` prepares a first-word lookup eagerly with the lexicon;
`phrases.go`, `constructions.go`, and `mechanics.go` own pure bounded checks.
`prepositions.go`, `usage_words.go`, and `noun_agreement.go` keep complement,
word-choice, noun-subject, and countability decisions inside that pure layer.
Noun-subject checks require a bounded determiner/common-noun phrase and an
adjacent auxiliary; they do not infer agreement across a preposition.
Reviewed split-word and lexical corrections suppress only competing pronoun
agreement at the same start.
`learner_tense.go` and `learner_articles.go` hold the tense, article and
word-order checks that need a marker in the sentence. `learner_tagged.go` holds
the checks that need the reading a word has in its sentence; they depend on the
`Tagger` port declared in `grammar.go`, a function from the words of one
sentence to Penn Treebank labels, and abstain when the lexicon has none.
`tagging.go` presents each sentence to it in the shape the model was trained on
(punctuation and the parts of a contraction as separate words) and gives every
token one label. The package still imports no model.
The article checks read their reviewed noun lists as lexicon labels, set once
when the lexicon is built. A `Finding` may carry ordered alternatives after its
default replacement (“a car”, then “the car”); the adapter sends them in that
order as the alert's replacement parameters, and the frontend offers each.
Its possessive-gerund guard distinguishes bounded infinitive/auxiliary
chains from the later finite predicate without performing I/O. `grammar_adapter.go` composes them
with the existing Vale engine, supplies the tagger port from the perceptron model that engine
already loads (one shared copy),
and translates rune spans into the bridge contract. `parts.go` plans the scan as a pure split of
the projected prose after blank lines into parts of at most 8 KiB; the adapter reviews each part,
adds its line offset, and keeps the previous scan's parts by content hash so an edit rescans only
its own part. Spelling consistency is the one rule a part cannot judge: the pure
`consistency.go` reads its pairs from the embedded `Spelling.yml` when the analyzer is built and
compares the whole text in one linear pass, whose alerts replace the per-part ones. The pure
`grammar_alerts.go` transformation suppresses generic doubled-determiner advice
only where a reviewed contraction correction starts at the same position.
The memory loader adds
15 pinned Harper rules and eagerly prepares their dictionary; content-addressed
model names prevent cross-engine dictionary contamination.
`core/writingGrammarModel.js` owns the reviewed action allowlist, per-rule kinds,
and clause-context guard. The native engine sees a hidden quotation or technical
token as spaces, so the resolver withholds a grammar finding whose clause holds
such text; a masked code span ends the clause in both layers, and prose beside it
stays eligible. The resolver validates exact text before allowing a fix. Per-review
Unicode column tables avoid repeatedly scanning a long line for every finding;
they never survive the immutable review input. The
[grammar contract](docs/WRITING_HARPER.md) lists scope and verification.

Vale's adapted Go library is vendored in `third_party/vale`. The in-memory facade
is the analyzer port consumed by `internal/writing`: one worker, one pending
replacement, prompt cancellation/close responses, cooperative engine checkpoints,
and bounded regex/alert/output work. Rule and local NLP initialization stays
outside editor readiness and shutdown locks. No CLI or executable assets are
part of application composition. The [prototype report](docs/VALE_EMBEDDED_PROTOTYPE.md)
retains historical measurements and explains the process-isolation tradeoff.

`writingAdapters.js` eagerly creates three bundled workers (prose/resolution, spelling, and decision
tracking) and initializes
Vale during startup without placing its readiness promise on the editor reveal barrier. Prose and
resolution requests serialize through the same worker so full projections and raw observations
remain there; only Vale input and resolved results cross the UI boundary.
`usecases/writingProse.js` owns the worker-local source cache through an injected
analysis port. `usecases/writingParagraphChecks.js` admits bounded exact-input
paragraph caches through injected package/checkpoint ports. Cold misses run in
batches of at most 64 paragraphs (a 16 Ki-character target, with a single larger
paragraph kept intact). Each of the three caches has an 8,192-entry / 4 MiB
estimated retained-data cap. `core/writingIncrementalModel.js` splits projected
paragraphs and rebases native positions; it never stores source maps in caches.
`usecases/writingSourceProjection.js` retains one note’s top-level block maps.
`core/writingProjectionModel.js` plans safe paragraph/heading edits and rebases
UTF-16 source/prose offsets. The Markdown adapter reparses the changed block when
there are no reference definitions and its parsed type/bounds survive. Structural
edits parse the complete note and reuse exact unchanged blocks only when reference
context is unchanged. Failed work leaves the previous cache intact. Convention
and consistency policy, acronym definitions, source eligibility and native Vale
still receive the complete current document.
The worker adapter yields between batches after about 8 ms; an individual
synchronous package call is not preemptible, and the watchdog remains the bound.
Cancellation acknowledgements gate the next request so old and new scans cannot
mutate caches concurrently. Resolution carries an explicit `proseRequired` flag: cache misses
rebuild inside the worker, and failed recovery returns independent spelling
with `proseFailure`, excluding unmappable Vale output. The analysis coordinator
keeps that review partial and retryable until recovery actually succeeds.
Decision requests serialize separately across document controllers. No worker failure falls back to
synchronous UI computation. `internal/writing` embeds only the selected write-good, proselint, and
Microsoft
rules. The locally adapted Vale 3.20.0 Go module in `third_party/vale` compiles
into Figaro, initializes sentence data and rules from memory, and never extracts
or starts a helper executable. A pure admission policy accepts at most one active
scan and one pending replacement. The coordinator owns deadlines and cancellation
through an injected analyzer port; callers and shutdown never wait for an active
scan to reach its next cooperative checkpoint. Pending cancelled snapshots are
reclaimed immediately. The worker serializes actual engine calls, bounds JSON
output, and suppresses late results. The library adds match, block, alert, and
regex-time limits; failures remain retryable instead of becoming partial successful
scans. Desktop initialization releases its state mutex while preparing the engine
and closes a late result after shutdown. Analyzers receive projected strings and
trusted embedded rules, never note paths or vault styles. No failure falls back to
the typing thread. Build preparation, source provenance, and limits are detailed
in [docs/WRITING_ENGINE.md](docs/WRITING_ENGINE.md).

`internal/settings/writing_lenses.go` validates and plans preference migration
and updates independently of I/O. The desktop adapter loads version 1/2/3
`.config/writing-lenses.json` and atomically saves version 3 through the rooted
vault adapter. Legacy primary/overlays become default lens combinations; each
note path can store its own combination and language. Unknown fields and other
notes survive; corrupt/newer records are refused. The workspace adapter keeps
separate preference controllers per path, so late loads, save errors, and retries
remain bound to the initiating document. The history adapter's pure ignore migration
removes the exact legacy `.config/` rule while preserving other patterns and line
endings. Configuration is eligible for explicit vault Git tracking; startup and
preference saves neither stage nor commit it, and automatic note history remains
file-scoped.

## Outline navigation

Outline is intentionally a source-navigation surface rather than another
CodeMirror live-preview feature. `core/outlineModel.js` parses only the active
Markdown document's headings, keeps their document offsets, ignores
frontmatter plus heading-shaped text in fenced code, derives every active
ancestor, and decides whether a measured line has crossed the visible sticky
boundary. The same pure model keeps the launcher present but disabled for an
active Markdown note with no headings, including its explanatory tooltip and
accessible-description content. Guarded `aria-disabled` preserves keyboard
focus so the same tooltip is reachable without a pointer. Keyboard activation
focuses the current/first heading; close from the pane restores the launcher/editor.
`rightPaneLauncher.js` prevents primary mouse-down focus transfer from an
already focused editor for Outline, Writing lenses, Raw, PDF, and History.
It passes the activation's focus intent to panes with explicit entry focus;
it never schedules a later editor refocus that could override a sidebar click.
Refresh retains a focused heading without stealing outside focus, and pane
replacement or tab switching never restores stale launcher focus.
The DOM adapter renders that hierarchy in an edge-to-edge, flat
editor-top strip and renders the same typed headings in the right pane; both
dispatch ordinary selection transactions with CodeMirror's `scrollIntoView`
effect using `y: 'start'` when activated. Navigation aligns the heading at the
top of the available editor viewport, respecting the sticky strip's scroll
margin and the document's scroll limits. It retains editor focus and normal
cursor behavior without changing source. A ResizeObserver follows actual sticky
height changes after a jump; there is no frame polling or assumption about how
quickly layout completes. The pure plan permits at most six corrections, and
each changed height coalesces into a next-frame scroll effect. The next user
input releases the observer before handling; source, ownership, or cursor changes
also invalidate correction. Source/tab changes disconnect it immediately.
Sticky titles consume the shared `--font-size-editor` token, while the level marker
remains compact metadata; the measured scroll margin absorbs the resulting
row height without changing editor source geometry.
CodeMirror's scroll margin matches the strip's measured height, so the
full-width surface does not change source geometry or hide navigation targets
beneath an obsolete floating-card inset.

Document changes or a tab source swap rebuild the cached model. A passive
listener on the current shared editor's scroll surface requests a keyed
CodeMirror read/write measurement; repeated scroll events coalesce, the read
phase resolves one line through CodeMirror's height map, and the write phase
touches the sticky DOM only when the hierarchy signature changes. This follows
the visible covered edge instead of the deliberately batched virtual viewport
without parsing Markdown or forcing layout from the scroll handler. The small
top-right launcher uses the approved icon-button disabled state when the model
has no headings and remains visible with a pressed state while the outline owns the right pane.
History,
Raw Text Preview, and PDF Preview release the outline before taking that shared
pane.

Document Outline's width transition is coordinated at its existing UI-effect
boundary. A bounded request-animation-frame loop asks CodeMirror to measure
while the editor width changes, then stops after three stable frames (or thirty
frames maximum), keeping block widgets and gutters in one layout generation
without introducing a persistent observer. A shared adapter publishes that
visible width plus the measured gap between CodeMirror's outer left gutter and
the padded, centered writing edge through block-action CSS properties during
ordinary geometry updates and the bounded transition. A pure layout model
bounds that left-rail inset and decides from the measured editor-to-writing-edge
gap whether a full text action can fit without entering the sidebar. Mermaid
and table actions share the helper stack; a constrained writing margin gains
stable left padding instead of an overlapping or clipped action row.
The left-side layout hook positions both entries in each control stack
toward the writing surface without redefining the shared button primitive. It
uses the primitive's monospace typography capped at 12px, shares CodeMirror's
row offsets without extra vertical padding, and translates the helper rail just
outside the writing edge. Editor width stays unchanged; the writing column is measured
with its reserved helper lane before pointer interaction.

## Editor buffer ownership and undo history

The shared gutter-layout adapter ignores zero-width hidden editor measurements,
retaining the last valid widths/inset across Settings and workspace-panel visits.
This prevents a first-frame flex-layout shift when an existing buffer returns.

File tabs share one CodeMirror `EditorView`, but never its undo state. The pure
`usecases/editorDocumentSession.js` coordinator decides when a requested mount
changes document ownership, rejects stale mounts, and requires a history swap
even when the incoming text is byte-for-byte identical. The editor adapter
serializes history against the outgoing file-tab object in a `WeakMap`, removes
history and the complete Markdown presentation together before installing the target source, and
marks that whole-document transaction as excluded from history. It restores
the target's serialized state only when the saved document exactly matches the
incoming text; new, closed-and-reopened, or externally changed buffers start
with empty history. Normal transactions then remain undoable across switches
for that open buffer alone. This keeps delayed I/O and DOM effects outside the
ownership decision while making it impossible for Undo or Redo to replay a
document replacement from another tab.

`core/editorDocumentMountModel.js` separately decides when a Markdown source is
large enough to require a staged mount, splits it at a source line boundary,
and returns a pure content-sensitive presentation plan. The editor adapter
installs those chunks as two history-free transactions while presentation is
absent, restores the target history, then prioritizes leading frontmatter and
only the image, diagram, table, or math stages whose markers occur in the
incoming source. Dormant authoring fields attach afterward, preserving the
ability to type new syntax without placing their initial scans on the ready
path. Feature scanners have cheap marker exits and frontmatter materializes
only the leading prefix. The source itself is never left half mounted: until
the tail lands the requested text remains the mounted source for every reader
(`getEditorContent`), authored changes are refused, and the tail is appended
whenever the document and its owner still match. Activating a workspace panel
or cancelling presentation stages does not abandon it; only a replacement of
the document makes it obsolete. The active tab and document owner guard each
presentation stage, and switching away cancels those. Visible source, saved
cursor, isolated undo history, and the complete Markdown feature set are
unchanged—only their scheduling differs.

Ownership follows the buffer, not the path. File-tab IDs are paths, so a rename
or move calls the session's `renameDocumentTab` and the mounted document keeps
recording edits under its new ID without a remount. A replacement the editor
rejects leaves the previous document attributed to its own tab. The adapter
installs every source through transactions carrying one `documentReplacement`
annotation, and a change filter applying the pure `documentChangeAllowed` rule
accepts nothing else while the editor is read-only or half mounted, so widgets
that dispatch directly cannot edit those states. Selections are clamped to the inserted CodeMirror text, which keeps
one character per line break whatever the source used.

A revision preview (`showEditorPreview` / `closeEditorPreview`) displaces the
owning tab's text without becoming it. The adapter keeps the displaced text,
selection and serialized undo field, removes history, and makes the editor
read-only; closing follows the pure `core/editorPreviewModel.js` plan and
restores all three synchronously, mounts a restored revision with fresh
history, or only releases the read-only state when another document has
replaced the preview. Persistence never reads the visible document directly:
`getEditorBufferContent` returns the displaced text while a preview is shown
and the mounted source otherwise. `saveContentSource` in `core/saveModel.js`
decides which text a save may write: the editor's buffer for the tab that owns
it, a tab's cached buffer otherwise, and nothing — never an empty file — for a
tab with neither.

Edits publish dirty state, generation and an immutable lazy content handle in one
transition. `usecases/tabContent.js` resolves either that handle or a saved string
at save, switch, preview and planning read boundaries. The frame-coalesced
`file-content-changed` detail carries document identity, generation and a shared
`readContent()` accessor (with a compatible lazy `content` getter); stale saved or
closed generations are discarded before notification. Paused statistics share
the same materialization cache. A clean-to-dirty event includes the previous tab
for Calendar's saved-date baseline. Hidden Kanban does not request a buffer
projection on typing; warm activation projects current dirty buffers before paint.

## Editor text scale ownership

`core/editorTextScaleModel.js` owns the pure 70–150% bounds, ten-percent wheel
steps, high-resolution delta accumulation, fallback rules, and accessible
status presentation. `editorTextScale.js` adapts those decisions to the
webview-local Settings value, root typography tokens, CodeMirror measurements,
source-footprint remeasurement, and the existing status button. The permanent
default alone is written to `localStorage`.

Each open file-tab object may carry an in-memory `_editorTextScale` override.
Tab activation reapplies it to the one shared CodeMirror view; non-file views
restore the configured baseline. `core/sessionModel.js` selects portable tab
fields explicitly, so temporary scale cannot enter vault sessions or recovery
state, and closing the tab naturally destroys it. A permanent Settings change
clears all open overrides before applying the new baseline. Pointer-triggered
reflow uses CodeMirror read/write correction passes to retain the source point
beneath the wheel; the unitless line-height ratio remains constant so font and
row height are not scaled twice. The status row remains visible outside Pure
mode, so scale changes are immediately observable without a temporary reveal. The existing
three-second
scale-gesture marker is informational and no longer changes footer opacity.

## UI continuity surfaces

Kanban density and column flow are webview-local presentation preferences, not
vault settings. A stacked board uses one vertical board scroll surface; the
default arrangement retains the horizontal column row.
Refreshing a board snapshots its horizontal position and each mounted column's
scroll position before replacing cards, then restores them after render. The
file tree applies the same continuity principle to structural refreshes by
retaining its scroll position and focused row; `selectedTreePath` remains the
state-owned source of truth for roving focus, `selectedTreePaths` is the
internal file/folder operation selection that exclusively owns `aria-selected`
and the shared selected surface, and `selectedFilePath` is the active
file, Draw.io, or Excalidraw tab retained as non-visual `aria-current` state. Unsupported files
remain in the same operable internal-entry domain as editable files, use normal
row opacity, and expose their managed-only capability without changing the
active buffer. Ordinary activation remains selection-only; double-click and the
contextual **Open** action converge on `OpenWithDefaultApplication`, whose
root-scoped desktop adapter validates an existing regular file, rejects every
symlinked component, and only then delegates the exact vault path to
`xdg-open`, macOS `open`, or Windows `ShellExecute`. The pure
`core/fileTreeModel.js` also maps file paths to semantic
default icon names independently from editor capability, clamps tooltip
coordinates to the viewport, flattens only expanded rows, and plans Up/Down,
Home/End, parent/child, expand/collapse, activation, and Space selection
commands. `core/fileTreeTransferModel.js` normalizes mixed selections, removes
redundant descendants, resolves paste targets, and rejects recursive batches
without effects. The `fileTree.js` DOM adapter owns ARIA tree semantics,
independent roving focus, operation selection, current-document markers,
semantic icon rendering, themed managed-only tooltip content and lifecycle on
the shared tooltip surface,
derived Cut markers, scrolling, rendering, and activation effects. The injected
`usecases/fileTreeTransfer.js` sequences dirty-source preparation, one-path
copy effects, partial-failure refreshes, and stable remaining-source results;
the adapter supplies the filesystem and tab-manager ports. F2 enters the same
rename use case as the context menu, so it does not duplicate path validation,
dirty-tab persistence, or link rewriting. The stable context-menu policy enables
**Merge Notes** only when the contextual Markdown row belongs to an operation
selection containing at least two distinct Markdown paths; active-buffer state
cannot substitute for a second selected note.

Editable file-tree activation has a single-read handoff. `app.js` uses the
native `ReadFile` result to reject a structured file issue, then passes a safe prepared
snapshot into `tabManager.js`; tab mounting configures the editor mode and
installs the supplied content without another filesystem call. The transient
snapshot is never persisted in tab/session state. Generation, active-tab, and
dirty-buffer guards remain at the mount boundary, so a superseded activation
cannot overtake a newer one and an existing dirty buffer cannot be replaced by
the prepared disk copy.

File-confidence policy is split at the I/O seam. The native adapter inspects
metadata before allocating content, caps editor admission at 50 MB, classifies
NUL data, invalid UTF-8, and read failures, and stores current path-owned
findings independently from the file-tree and Markdown-index projections. The
cold index uses the metadata-first root-scoped walker, skips only the affected
file, and continues publishing healthy notes. A targeted recheck reads only
current findings and restores recovered Markdown to the warm index. Startup
settings recovery preserves malformed JSON under a timestamped name before
writing defaults; Git initialization failure contributes a degraded-history
finding rather than disabling note writes.
Rejected process-local external notes retain their launch capability ID in the
frontend diagnosis. Open/reveal actions send that opaque ID to dedicated native
methods; they never turn the displayed absolute path into arbitrary filesystem
authority.

`core/fileIssueModel.js` owns normalization, semantic snapshot equality,
severity ordering, disk-full grouping, distinct descendant counts, status
summaries, and tree descriptions without DOM or backend access. `fileIssues.js`
coordinates the Wails findings with runtime save/session/history incidents and
renders through approved status, tooltip, notice, button, and modal primitives.
An equivalent background snapshot is inert, preserving mounted tree rows and
their active interactions. The tree adapter retains its stable container for
deferred context-menu focus restoration, and recognizes a managed-file second
click even if a legitimate intervening render replaced the row. Startup
refreshes are passive: only activation of the status action or an affected tree
row opens diagnostics. Runtime incidents clear only after the corresponding
write succeeds, whereas native findings clear through a real targeted recheck.
This keeps presentation noise policy separate from filesystem, Git, and save
effects.

File-tree mutation feedback is one reference-counted frontend activity scope.
It marks the tree busy immediately around copy/import, move/merge, rename, and
delete effects, while the application-status adapter delays the approved indeterminate
spinner for one second. Each activity owns an idempotent completion callback;
fast work cannot flash, one completion cannot hide overlapping work, and modal
decision time is outside the active effect boundary. The live status text owns
the accessible announcement, while the spinner is decorative and becomes
static under reduced motion.

Vault-scoped path presentation records keep
custom icons, colors, and an optional explicit pin preference together so
rename, move, copy, merge, and delete remap one path-owned record. The pure
tree model resolves an absent top-level `Inbox` preference to pinned, preserves
an explicit false override, and stably promotes pinned siblings before the
backend's ordinary ordering. External launch projections are appended from
separate process state and are never eligible for those persistent path
preferences.

## Editor update dependencies

The [editor update contract](docs/EDITOR_UPDATES.md) owns the hot-path dependency
map and diagnostics workflow. Immutable tab records own presentation and buffer
revisions; the pure `core/workspaceCursorModel.js` store owns live cursors by ID.
`state.js` classifies tab publications using `core/workspaceTabChanges.js`, while
`setTabCursorState` publishes one cursor change directly without copying tabs.
`getTabCursorState` reads that live value; a tab record's cursor is only a seed.
Explicit session snapshots enumerate the store. Structural publications reconcile
lifetimes and the ID-to-position index, including transfer before an ID-changing
rename. Known edit/content transitions carry their source array and changed index;
state classifies that record alone and preserves cursor lifetimes when ID/type/seed
are unchanged. Buffer publication still copies the immutable tab array.
`tabPresentation` wakes shell consumers only for structural or displayed changes;
`tabCursors` and `tabBuffers` identify frequent document-state updates separately.
Raw `openTabs` subscriptions are rejected. Session snapshots still read the
latest cursor directly, and move/rename planning preserves old records while
transferring parked editor Undo history to their replacements.

`core/editorUpdateContract.js` declares external editor observers and their
change dependencies/scheduling. `editorUpdates.js` delivers only matching
updates, isolates observer errors, and cancels disposed microtasks. CodeMirror
continues to own its state-field/plugin lifecycle and geometry. The architecture
suite rejects the former broad editor DOM event and raw tab subscriptions.

Opt-in `editorDiagnostics.js` adapts DOM input and a clock to the injected,
bounded `usecases/interactionTrace.js` collector. Input, transaction, consumer
and deferred-work records contain reasons, timings and operation counters, never
source or document identities. The real assembled editor regression checks
reads/effects independently of counters. Tests use the production vendored
Markdown implementation so these contracts apply to the shipped editor.

## Editor decoration updates

### Projection mapping and viewport-scoped decorations

The checked-in live-Markdown adapter follows the same work contract as first-party
plugins. Inline formatting/style descriptors are viewport-scoped, with pure
`formattingMarkerVisibility` selecting the revealed markers. Ordinary movement
retains decoration identity. Code blocks retain complete descriptors for document
geometry and use `core/selectionRangeIndex.js` for reveal changes. A pure plan
patches only changed blocks' owned decorations. `canMapMarkdownProseEdit` checks
completed paragraph boundaries within equally advanced parser trees, unchanged
paragraph/list/quote ancestry and nonstructural
changed text before mapping code, image, table and guide descriptors with
`core/markdownProjectionModel.js`. It accepts prose in formatted paragraphs and
rejects newlines, changed delimiters and image-bearing paragraphs. The separate
`markdownProjectionEdit` plan accepts local heading, code, table and safe soft-line
edits only when parsed block and ancestor bounds survive. Code/image/table/diagram
adapters replace affected payloads and retain unrelated decorations. Guides update
changed heading titles and fence labels locally; image-line changes and uncertain
syntax retain their fallback. Source payloads
and decoration values survive those edits; unchanged descriptor arrays retain
their reveal indexes. Code/table pointer handlers resolve current positions from
the mounted decoration, including a remount after scrolling. Structural/uncertain edits and parser
changes invalidate
caches; folding, reveal-policy changes and drag settlement refresh projections.
Unrelated reconfiguration retains descriptors and decorations in these fields.
`markdownWorkFacet` injects diagnostic counts at editor composition; the vendor
adapter imports only pure application transformations. Architecture checks follow
the actual editor-to-vendor import edges for live Markdown and conventional-code
indentation markers and enforce their pure application dependencies.
The list-widget visitor
filters syntax types before reading text, so a Document/container node cannot
materialize unrelated source during a local update. See the
[installed extension audit](docs/EDITOR_UPDATES.md#installed-extension-audit).

List/extras projections distinguish a viewport moved by the user from one mapped
through an edit. Proven prose edits outside their owned lines map cached ranges
and source-reveal variants; task clicks resolve the mounted widget position.
Proven inline edits inside a list/quote line reread and patch only that line.
Callouts, changed block/inline structure, parser, viewport and configuration
changes retain the full visible projection fallback. Plain prose with no indented blocks reads no
computed
indentation style; mapped edits retain existing metrics, while later geometry
or configuration changes recheck typography.

Shell adapters compare their derived presentation before writing attributes or
calling the native window-title bridge. Breadcrumb DOM survives cursor/content
publications; preview refresh microtasks coalesce and stop on disposal. Pane
inert/ARIA state still follows open and Pure transitions immediately.

Outline consumes the editor's previous immutable document and combined change
set. Pure `outlineEditNeedsParse` conservatively rejects structural, multiline,
and Setext-adjacent edits; ordinary single-line prose maps heading positions
through `mapOutlineHeadings`. Parser fallbacks preserve frontmatter/fence rules.
Rows with unchanged labels/levels retain identity and focus, and their click
handler resolves its stable heading index in the current model. Position-only
edits skip row-label comparisons and position attributes, including sticky rows. Document/owner
changes always
refresh. `outlineHeadingStructure` builds parent and next-section indexes in
one pass; sticky ancestry follows at most six parents after binary search,
and guide folding uses the indexed next boundary. Active-row references are
owned by the mounted panel: selection within
the same section does no row mutation, crossing a section changes only the
old/new rows, and rebuilding or closing the panel resets those references.

Images, tables, diagrams, and math retain parsed source descriptors separately
from reveal state. The pure `core/selectionRangeIndex.js` builds an immutable
interval tree over those descriptors. `sourceReveal.js` translates old/new
CodeMirror selections into overlap queries and checks only candidate blocks,
recording visited nodes and visibility checks in diagnostics. Index ownership
follows the descriptor array, including positions mapped through edits. Inclusive
boundaries and multiple selections preserve each plugin's reveal policy; math
continues to use only the primary selection head. Long selections can touch many
blocks. Ordinary cursor motion does not scan unrelated blocks or rebuild image
decorations. Folding, parser progress, drag settlement and reveal configuration
retain their invalidation paths.
Selection within the same source range leaves decorations intact; entry/exit
patches only that block using cached descriptors. Structural table edits/parser
progress and math delimiter/range edits reparse; newline edits also reparse math
because they can join an inline expression. `core/mathPreviewModel.js` owns the existing math
recognition.
Block guides cache label width per guide array, use an interval index for widget
overlap and binary lookup for visible guide lines. They cache their structural
model by immutable document and syntax-tree identity and map through proven prose edits;
viewport/fold changes only rebuild
visible markers from that model. Find's accessibility announcement caches native
query matches by immutable document/query/word-character context and uses a pure
binary search for the current selection. Changed text/query/context invalidates
the cache; custom state-dependent queries re-enumerate on state changes.

Wrapped-source rulers mount together, read together, and are removed before
footprint writes. Overflow reads follow all height writes. Empty editors and
authored chart heights skip wrapping metrics; unchanged source/metrics reuse
cached heights across replacement mounts. Each editor retains at most 256
source/metrics entries and 1 MiB estimated key/value data through the pure
`core/previewCache.js` policy. Width and typography participate in the key;
explicit typography refresh and font completion clear the cache, and loading
fonts bypass retention. Disposal clears the editor's entries. Measurements
remain before paint to preserve source/replacement height equivalence.

### Preview caches and cursor-only invalidation

Prepared code, math, table and image content uses `domPreviewCache.js`, a
CodeMirror/DOM adapter around the same pure bounded-retention policy. Each
editor and feature configuration owns its session; removing the extension
clears it and prevents later widget destruction from publishing stale entries.
Code, math and tables each retain at most 32 detached subtrees and 4 MiB of
estimated source/markup/node data. Images retain at most 16 elements and 32 MiB,
including a width × height × 4 decoded-pixel estimate. These are retention
estimates, not browser heap limits; mounted content is outside these caches.

Source identities transfer each subtree to one mount. Source/render signatures
reject changed content; code also checks highlighter registration generation,
math checks its KaTeX render function, and tables check their math renderer.
Highlighter exceptions remain retryable. Table subtrees containing images or failed math remain on
the fresh rendering
path. CSS continues to apply current fonts/themes; source footprints and math
fitting recompute for the connected wrapper. Code retains only its highlighted
`pre`, tables their semantic `table`, math its rendered content, and images the
loaded `img`. Controls, position mapping and fitting observers belong to the new
wrapper. The vendored code adapter receives the narrow preview-reuse port from
editor composition, retaining its pure-only first-party imports.

Image signatures include source URL, base path and the field's activation
generation. Editable diagram images keep their fresh URL on file activation; source changes and
deletion-triggered reconfiguration cannot return an old node. Cached images
attach in a microtask after the wrapper connects so width clamping is current.
Cancelled mounts return transferred content to the cache, while late loading
or inspection results stop before changing detached DOM. Failed and oversized
images remain retryable through the existing loader. These content caches do
not change the diagram quiet scheduler or preload the entire document.

Cursor-only invalidation follows each consumer's actual dependencies.
`core/fileTreeModel.js` compares dirty path sets before the presentation subscriber
patches mounted file-tree markers; active-tab and structural changes still run
their own synchronization. Outline keys its heading cache by tab ownership and
the immutable CodeMirror document, so selection/viewport changes need no full
source string. Heading highlights remain immediate, and a new document identity
still refreshes headings even when its path is unchanged.

Pure writing updates geometry on settings/refresh/geometry changes separately
from the first-line caret class. Its focus adapter resolves the current syntax
block, normalizes phrase segmentation once per document and block range, and
passes the prepared ranges and document length to the pure range policy. Ordered
phrases use binary lookup with the original inclusive boundary behavior; unusual
unordered/overlapping injected ranges retain first-match semantics. It reuses decorations while the
focus
range and visible document are unchanged. Edits, viewport changes, Find,
selection, pointer drag, nested blocks, and settings changes retain their
invalidation paths; widget focus synchronization is coalesced per microtask.

The formatting adapter indexes inline marker spans and whole block-marker lines;
selection updates inspect current overlaps plus previously visible markers and
patch only changed ranges. The pure `indentationMarkerModel.js` selects active
code scopes from cached entries without walking absent document lines.
Pointer footnote classification reads the clicked line before materializing the
note for a recognized reference/definition journey. Automatic heading/hashtag
triggers retain a pure streaming line summary; appends consume inserted text,
while replacements or cursor relocation rebuild context once. Empty-link
autofill gates wider reads on its local closing suffix and checks document
identity before applying a queued replacement.

### Selective preview state

CodeMirror preview state is intentionally selective. Math and diagram
`StateField`s retain the source ranges that produced their replacement
decorations, so a selection move or edit outside those ranges maps or preserves
the existing state instead of reparsing the whole note. Diagram fields also retain parsed fences
when entering/leaving source or
folding, and reuse the complete decoration state for motion within the same
revealed fence. Content edits invalidate or map those records as before.
Frontmatter reparses only header/delimiter changes and retains metadata through body edits.
`core/markdownLineModel.js` owns pure list/task, quote, callout, rule and inline-mark
plans. `markdownLineDecorations.js` reads visible source and retains active/passive
line decorations; the shared reveal index patches only changed line states.
`markdownIndentation.js` owns font reads and prefix measurements, cached per view
and font. Source/parser/viewport/configuration changes refresh descriptors;
geometry refreshes indentation only when the measured font changes.
The bundled link provider and `referenceLinks.js` retain visible descriptors and
use the same interval index to patch changed link reveal states. Reference
definitions keep their separate document/edit invalidation. Drag start/settlement
preserves each provider’s existing source policy. Hashtags and color swatches
still read only visible source on their own invalidation boundaries.
This keeps the source-first editing contract while avoiding whole-document
syntax walks and string copies on every arrow key or ordinary keystroke.
The adjacent relative-number gutter follows the same bounded rule:
`core/relativeLineNumberModel.js` owns distance labels and stable spacer width,
while `relativeLineNumbers.js` caches the primary cursor line for each state and
asks CodeMirror to redraw rendered rows only after the primary logical line or
document changes. Fold-gutter accessibility work is coalesced on structural,
viewport, geometry or configuration changes, and gutter attributes are written
only when their value changes.
Stable block sizing uses the same dependency direction. The pure
`core/sourceFootprintModel.js` module owns the approved block-kind allowlist,
source-line counting, and downscale-only graphic plan. The DOM adapter in
`sourceFootprint.js` writes the already-computed line height to CodeMirror's
measured root, uses one view-level extension to measure wrapped raw rows at the
active content width, and observes rendered graphics. Measurements are cached
per mounted root; ordinary cursor transactions do no work, while document,
viewport, font, width, or footprint-root changes invalidate only the relevant
view pass. Diagram and display-math
widgets use that adapter directly; the vendored code and table integrations
attach equivalent metadata at widget construction without scanning the
document. Successfully loaded images, Properties, links, checkboxes, and inline
math never enter the policy. Rendered task checkboxes instead derive their
source replacement and action-oriented accessible name in the pure
`core/taskCheckboxModel.js`; the CodeMirror widget adapter owns the 24px DOM
target, one source transaction, and keyboard-focus handoff after remounting.
The same syntax-backed task line may contribute a separate helper-rail marker:
`core/taskItemActionModel.js` owns unfinished-task recognition and the
single-tag replacement or append-with-multiple-tags policy, while
`taskItemActionCompletions.js` requests CodeMirror's already-mounted completion
surface for an exact line. The gutter adapter owns only the two approved small
icon buttons; `editor.js` injects the saved-column source and shared date-picker
effect. Dates use the same preferred-style link plan and metadata command as
`@date`; a sole date on the current line is replaced, while multiple dates are
preserved and the selection is added. Clearing a deadline preserves source links.
Successful images instead keep a source-keyed geometry cache inside their
mounted CodeMirror field. The pure `core/markdownImageModel.js` supplies their
authored/intrinsic fit and resize limits; the DOM adapter measures the writing
surface's right edge and editor bottom, applies the frame, and gives revealed
source a geometry-matched placeholder so only a real size edit moves following
text. The image adapter gives only loading,
error, and missing-diagram Create/Open placeholders a fixed one-source-line measured
root, using semantic theme tokens and the approved accent button. Its diagram
action consumes only its own activation; ordinary failed-image pointer
placement still reveals source. This keeps local reflow stable without
admitting images to the general footprint allowlist. The independent printable
renderer uses the same pure hint parser to strip the suffix from alt text and
emit standard image width/height attributes plus exact inline pixel geometry;
other printable images retain natural sizing.
Conventional-link and standalone-hashtag click precedence is decided in the
pure `core/noteLinks.js` model before the CodeMirror adapter runs effects. The
adapter supplies the decorated tag actually under the pointer, and the pure
decision requires it to match the source token; CodeMirror's line-end coordinate
clamping therefore cannot make adjacent empty space navigate. A
complete `[label](#fragment)` therefore remains one link whether it is rendered
or revealed source; its stable heading slug resolves to an editor offset and
dispatches an ordinary selection, while only a standalone whitespace-delimited
hashtag may open Kanban. Missing fragments are consumed locally and cannot fall
through to vault reads or note creation. The same pure core validates that only
a Ctrl/Cmd-modified left click on an HTTP or HTTPS target selects the external-
browser action; vault paths and non-web schemes remain in their existing editor
flows. A rendered external-link widget supplies that validated destination
directly before the adapter requests any CodeMirror source coordinate, because
native webviews need not expose replacement-widget geometry. The adapter then
delegates the URL to Wails' system-browser bridge, with `window.open` retained
only as the browser-debug fallback.
Footnote interaction has the same pure-decision/effect split. `footnotes.js`
classifies source tokens, resolves definitions and exact per-tab return
positions, and plans a missing definition after the reference's complete
blank-delimited paragraph. Its insertion plan minimally supplies the two line
breaks needed on each side and places the post-change selection after the
definition marker. The editor adapter owns the single CodeMirror transaction,
focus, scrolling, and history effect; no filesystem or note-navigation effect
participates.
Markdown block folding follows the same source-first boundary.
`core/markdownBlockGuideModel.js` classifies deterministic syntax descriptors
as `h1`–`h6`, fenced-code language names with an untyped `code` fallback, or
`table`; every other Markdown block is deliberately omitted. The pure model
bounds and normalizes the first fence-info token before it becomes a label.
The separate pure `core/blockControlVisibilityModel.js` joins a rendered block
to its left control with one activation rectangle, narrows heading sections to
the approach lane, and gives folded, caret, and keyboard-focus states explicit
precedence. The `blockControlVisibility.js` ViewPlugin measures source,
control, and content coordinates, tracks pointer/focus input, and writes only a
`data-block-control-relevant` attribute on the gutter owner. CodeMirror
replaces that owner's classes when edits remap source offsets, so an attribute
preserves reveal state until the next geometry measurement without a flash.
The approved primitive owns opacity, hit testing, and reduced-motion behavior. A control's visual
relevance range is distinct from
its fold range, so a heading-line caret reveals the guide without changing the
folded source.
`markdownBlockGuides.js` is the CodeMirror adapter: it reads Lezer's top-level
blocks, maps a heading through its descendants until the next peer or ancestor,
maps fenced code and tables to their own block, and dispatches standard fold
effects. CodeMirror owns the folded decoration and announcements; saves, Raw
Text Preview, and PDF rendering never observe fold state. The compact
typed guide and source-code chevron are approved design-system primitives,
while the gutter retains only CodeMirror layout and event ownership. Ordinary
line markers cover revealed source, and CodeMirror's widget-marker hook keeps
fence and table guides aligned with their live-rendered block replacements.
`core/markdownFoldAnchorModel.js` independently plans the scroll offset and
minimum trailing reserve needed to preserve a clicked guide's viewport
coordinate. The adapter measures before and after the fold, applies that plan
through CodeMirror's measure phases, and performs one correction pass; it does
not put DOM or scroll policy into the syntax classifier.
The fenced-code and interactive-table decoration providers observe
`foldedRanges`: an exact guide-owned fold causes them to omit their replacement
widget and rebuild, leaving CodeMirror's native fold as the sole visual owner
of that source range. Unfolding rebuilds the original widget.
Rendered fenced code keeps the vendored provider's source-range replacement but
uses Figaro-owned presentation to hide inactive fence rows and number only the
code body. The pure `core/codeBlockInteractionModel.js` classifies vertical and
horizontal scrollbar hit regions, including overlay-scrollbar edge geometry;
`codeBlockInteraction.js` adapts that decision through a narrow DOM bridge so
the original root selection is retained. The reviewed vendored widget emits a
cancelable pointer-intent event before its source handler; the adapter cancels
only that intent for a scrollbar hit and restores any browser-projected caret
after mouseup, leaving the native pointer event untouched for scrolling.
The scrollable footprint uses native `overscroll-behavior: auto`: vertical
wheel/touch input is owned by the preview only while that axis can move, then
the browser chains it to CodeMirror at either boundary. No wheel listener,
synthetic delta forwarding, or selection transaction participates.
`core/editorBlockActionLayoutModel.js` separately turns the measured writing
edges and untransformed helper-rail edges into a bounded rail offset, width,
and missing writing-margin inset. The DOM adapter subtracts the previously
applied inset before remeasurement so the reservation cannot oscillate. When a
gutter's width changes, the adapter publishes its negative-margin reservation
before remeasuring the centered writing edge and calculating final positions.
Unchanged widths need only the ordinary measurement. Line-number and block-guide
setters remeasure after their gutter DOM changes; plugin constructors run before
new gutters are installed, and reconfiguration need not emit a CodeMirror
`geometryChanged` event. The block-guide plugin coalesces layout work in a
microtask after CodeMirror installs the gutter DOM, including document/parser
updates and mount. Reading inside `ViewPlugin.update` sees the previous spacer;
waiting for the next animation-frame measurement can paint its stale negative
margin. Removing the plugin cancels its pending layout publication. Activity-date toggles use the
same before-paint
timing. Activity and Pure layout classes are registered with CodeMirror
`editorAttributes`, so focus-driven root-attribute updates cannot hide the date
rail or drop Pure/typewriter styling until a background plugin update repairs it.
CSS reserves missing space as left content padding, including compact PDF splits;
removing block guides clears their reservation while retaining space for enabled
activity dates. The left rail's hidden spacer uses the longest
label needed by the parsed document and its enabled actions, not a hypothetical
maximum-length fence. An equal negative flex margin makes that stable width an overlay;
folding a parent can therefore remove a wider child guide without recentering
the document. Document edits and newly parsed blocks can update the reservation.
The ordinary centered layout stays unchanged when its margin
holds the rail; narrow windows or larger text reserve only the missing space
before prose, without hover- or focus-triggered reflow.
The table provider remains first-party and eager. `markdownBlockGuides.js`
stacks fold, editor, chart, and delete controls for the same source range;
`liveMarkdownTablePlugin.js` owns only the measured read-only replacement and
rendered-cell-to-source pointer adaptation. The guide-launched
`markdownTableEditor.js` is an isolated modal adapter over the pure
`core/markdownTableEditorModel.js` draft model. Its row/column/span decisions,
source serialization, merge-coordinate shifting, and disabled reasons do not
read CodeMirror or the DOM. The modal owns temporary Undo/Redo and performs no
root change until Apply revalidates the original source and dispatches one
replacement transaction. The discard notice remembers its initiating control
and native selection; Keep editing or Escape restores that editing context. Its shell and pane
frames consume the borderless
modal-surface contract, while ordinary toolbar actions reuse the approved
outlined compact button and one feature-owned divider separates Rows from
Columns. The internal cell grid, danger actions, focus, and forced-colors
boundaries remain structural. Its modal composes the shared resize adapter and
responds to modal-container width without moving geometry policy into the table
draft model. Direct guide deletion removes that same table range,
including adjacent merge metadata, as one history action.
The Properties field uses the same source-first transition: its disclosure
generates missing default frontmatter directly into structured-panel mode,
while `core/frontmatterPresentationModel.js` permits automatic raw-YAML entry
only for the explicit upward-motion event emitted by Arrow Up / Vim `k`.
Its collapsed and expanded DOM adapters deliberately share one `--hover-bg`,
8px-rounded, borderless, unelevated outer surface; individual fields, the
header divider, and focus states retain structural boundaries. Boolean fields
bind the shared `.ui-checkbox` primitive without changing their source-update
transactions.
The pure `initialFrontmatterBodySelection()` parser policy separately plans a
new Markdown buffer's body-first selection. The tab coordinator applies that
plan only when no session cursor or explicit result-line target exists, then
hands the resolved selection to the shared document-session controller; source
code modes bypass the policy.
Home/document-start commands, Vim `gg`, programmatic jumps, and pointer
selections may place the logical selection at that replacement without
changing its presentation; an explicit **Edit YAML** action still enters
source mode. That action composes the canonical `.ui-button--quiet` primitive
with a `FileCode2` glyph, leaving only compact header geometry to the feature
hook. A selection leaving source restores the compact card.
Expanded and collapsed states share one disclosure control. A stable
CodeMirror scrollbar gutter prevents
the control's viewport position from shifting when the taller panel introduces
vertical overflow. The measured expanded-widget root establishes a paint layer
above later positioned editor lines; transient panel transforms can therefore
animate without trapping a picker beneath the note content that follows it,
because open property menus share the body-level floating-menu lifecycle.

### Vertical motion, folds and keyboard input

Vertical document navigation has a separate deterministic boundary policy in
`frontend/js/core/verticalCursorModel.js`. It consumes movement at the absolute
first and last positions and rejects a browser or height-map result that moves
in the opposite direction. It also plans an adjacent-source-line fallback when
the engine returns the same position or skips more than one line. The
CodeMirror Arrow adapter and Figaro's Vim display-row motion supply line facts
and apply any correction, keeping the policy independent from CodeMirror, the
DOM, and viewport effects. Vim source-line motion is stopped before its native
geometry adapter at the first or last line, while visual-row motion validates
the returned candidate so healthy movement within a wrapped edge line remains
available. The same model projects wheel deltas against the
scroll extent; its CodeMirror adapter cancels a gesture that would cross an
edge and pins the scroller to that boundary before WebKitGTK can reinterpret
the overscroll. These guards are unconditional and do not create a wraparound
preference.

The adapter also classifies keyboard vertical motions through the pure
`isVerticalMotionKey` rule. It requests a keyed CodeMirror measurement, then
compares the selected cursor's measured rectangle with the physical scroller
after the browser paints; if they diverge, it corrects `scrollTop` and requests
one final normal measure. This keeps the primary virtual viewport synchronized
after a down/up/down reversal across rendered blocks in a long note, for normal
Arrow Up/Down, Page Up/Page Down, and Vim `j`/`k`. The classification and pixel
delta stay independent from DOM and timer effects; the adapter owns those
effects and does not alter source text or pointer/wheel scrolling.

The vertical-motion adapter coalesces requests within one animation frame. It
retains the keyed coordinate check and the post-paint physical-scroll repair,
then requests ordinary CodeMirror reconciliation without a third identical
coordinate read. Native scrolling recovery remains enabled in every engine.

Windows keyboard layouts remain owned by the native WebView2 and CodeMirror
input stack. The editor does not map physical key codes to assumed Spanish
characters, prevent dead-key events, synthesize accent output, or reconcile
composition with timers. This rule applies in regular editing and Vim Insert
mode. Wails v3's Windows accelerator callback consumes only accelerators bound
to a menu item or key binding, plus Alt+F4; Figaro registers neither, so AltGr
chords stay with WebView2 and upstream Wails needs no fork. Component coverage
proves Figaro does not consume representative key events, a repository check
keeps `go.mod` on unreplaced upstream Wails, browser coverage proves literal and already-composed text reaches the document
once, and the packaged Windows check owns actual layout composition.

The CodeMirror adapter recognizes one deliberate exception to the generic
multi-source-line fallback: a collapsed range is one visual row. It preserves
a valid forward jump over exactly that fold and, before dispatching an upward
selection, maps a hidden fold endpoint back to the visible heading. The same
normalization is used by ordinary Arrow motion and Vim display-row motion, so
entering hidden source cannot accidentally expand a section.

Figaro's high-priority ordinary vertical-arrow keymap explicitly defers while
Vim is outside Insert mode, leaving the adapter's Left/Down/Up/Right mappings
equivalent to `h`/`j`/`k`/`l`. When the opt-in Vim rendered-block motion is
active, the root editor recognizes both physical Up/Down events and their
`k`/`j` counterparts, then uses those retained source ranges to stop Normal
motion at the adjacent block. Visual vertical motion independently preserves its anchor and extends
the selection
into adjacent fenced source, so source-first decoration rebuilding reveals the
block without exiting Visual mode. Frontmatter is the deliberate boundary
exception: `gg` keeps Properties rendered and a following `k` or Up reveals its
portable source even when the broader rendered-block preference is off.
Fenced blocks expose their portable source; rendered GFM tables reveal their
portable Markdown source when entered. The root Vim Normal cursor is drawn
by the adapter's separate fat-cursor layer, so a root-scoped override maps
that layer to the active theme's cursor background and text tokens instead
of inheriting the adapter's fixed red. Table previews have no nested editor,
so root history, search, Vim prompts, Arrow Up/Down, mouse placement, and drag
selection remain ordinary CodeMirror behavior. The optional table modal is a
separate focus-trapped draft surface, not a replacement-widget editor. The table widget adapter
separates scrolling from source entry before events reach that root: wheel and
touch gestures over an overflowing grid, its background, and computed native
scrollbar hit strips remain owned by the single `.cm-live-table` overflow
surface. A fitting table lets wheel input continue through the document, while
a pointer press on
actual cell content continues through CodeMirror's normal source-reveal path.
The pure `core/tablePreviewInteractionModel.js` decides that ownership from
plain target/geometry inputs; the widget adapter supplies DOM measurements and
stops owned events. Native overflow geometry and retained selection are
asserted in the focused browser contract.

### Structural editing, paste and editor preferences

Table structural editing keeps the same dependency direction.
`core/markdownTableEditing.js` parses exact row/cell boundaries and maps a
rendered row/column pair to the first authored content offset.
`core/markdownTableEditorModel.js` builds the modal draft, preserves untouched
cell bytes, guards the header/final column, disables operations that cut a
merged span, shifts coordinates for changes outside spans, and serializes
rectangular merges as adjacent `<!-- figaro:table-merge A2:C3 -->` metadata.
The DOM modal renders native textareas, starts range selection only for
Shift-click, Shift-drag, or Alt+Shift+Arrow, and explains model-provided
disabled reasons through shared tooltips. Its two-row icon toolbar reuses the
approved button and danger-ghost primitives; the drag adapter translates only
Shift-held cell traversal into the model's rectangular selection while leaving
unmodified textarea selection native. `markdownTableRenderer.js` annotates live cells before
applying vertical or rectangular spans; `liveMarkdownTablePlugin.js` records
the extended source range and adapts CodeMirror's mouse-selection facet so
ordinary click and drag begin at the pure source offset. The ordinary editor
context menu therefore remains free of table-specific commands.

Conventional inline formatting follows the same source-first split.
`core/markdownInlineFormatting.js` plans marker toggles, portable backtick
delimiters, link insertion, and the post-edit selection from plain source
ranges. The Markdown-only keymap in `editor.js` applies each plan as one
CodeMirror transaction. `core/globalShortcutModel.js` keeps the application
sidebar on Ctrl/Cmd+Shift+B so the global adapter cannot intercept the
Markdown Bold chord. The same case-normalized resolver distinguishes
Ctrl/Cmd+F document Find, Ctrl/Cmd+Shift+F global search, Ctrl/Cmd+N Quick
Note, and Ctrl/Cmd+Shift+N daily note. `app.js` consumes those application
commands in the capture phase before a focused CodeMirror control can perform
a competing default action.

Global search keeps its query/result policy in `workspaceSearch.js`, its state
coordination in `searchController.js`, and its DOM lifecycle in `searchView.js`.
The view adapter treats the compact count badge as part of the open-result
presentation rather than permanent input chrome: loading, empty, cleared,
dismissed, and result-open transitions hide it, while a rendered non-empty
result list publishes and reveals the exact note count.

Vim clipboard integration separates policy from browser effects. The pure
`frontend/js/core/vimClipboardModel.js` chooses OS text versus the unnamed
register, preserves linewise/blockwise shape when both contain the same text,
and plans the replay keys for `p`/`P` counts and placement. The editor adapter
reads and writes `navigator.clipboard`, updates the register only when external
text differs, and replays the vendored Vim paste action. Clipboard denial or an
empty system value therefore falls back to Vim state without bypassing the
adapter's normal Visual, linewise, blockwise, or repeat behavior.

Native URL paste uses CodeMirror Markdown's eager `pasteURLAsLink` extension.
`frontend/js/core/markdownLinkPasteModel.js` owns the equivalent deterministic
URL/selection transformation for clipboard paths without a native paste event;
the editor syntax adapter first proves the selection is plain Markdown prose.
Vim Visual `p`/`P` places that planned source in the unnamed register before
replaying the normal Vim action, while the Async Clipboard menu path inserts it
as one paste transaction. Named registers and protected link/code selections
retain ordinary Vim/plain paste behavior. The Markdown Enter keymap asks the
pure `core/markdownStructuralEditing.js` plan to remove one otherwise-empty
blockquote marker, then falls through to the library's configurable
continuation command with non-tight-list retention disabled. This changes only
the deterministic empty-structure exit rules while leaving CodeMirror's parser,
history, and cursor geometry in control.
Ordered-list deletion follows the same split. `orderedListRenumber.js` uses the
incremental syntax tree to identify a deleted numeric marker and the direct
siblings at that list level. `core/orderedListRenumberModel.js` returns only the
number replacements needed from the original starting value; the adapter adds
them sequentially to the deletion transaction so cursor mapping and Undo remain
CodeMirror-owned. Text-only edits do not invoke the plan.

Smart rich paste keeps deterministic policy separate from clipboard and DOM
effects. `frontend/js/core/richPasteModel.js` owns priority, size limits, block
boundaries, safe code fences, and narrowly scoped AI math/fence repairs.
`frontend/js/richPaste.js` is the inert-DOM/Turndown adapter: it sanitizes the
clipboard document, recognizes semantic evidence, repairs positively identified
AI code shapes, and emits Markdown without reading the vault or loading remote
resources. `frontend/js/clipboardPaste.js` coordinates native events, internal
source provenance, table/image precedence, exact plain fallback, and the single
CodeMirror transaction. Its pure preflight lets a validated table outrank an
accompanying clipboard image (matching Windows Excel) while ordinary images
still outrank general rich conversion; it also resolves internal, plain,
non-Markdown, and protected cases before the adapter parses rich HTML. The root
Markdown editor injects that coordinator; the editor context menu adapts Async
Clipboard items to the same payload.
Syntax-tree/frontmatter inspection stays in the editor adapter because it
depends on the live CodeMirror state.

List-marker lines carry an inline hanging-indent decoration that aligns wrapped
display rows with the visible item body. Active/passive variants retain their
measured prefixes across cursor movement and refresh with source, typography
or tab-size changes. Revealed markers inherit the measured body font, including
numbered markers; quote measurements use the rendered italic style. The decoration never adds block
height or changes Markdown source.

Tab width is one portable editor preference rather than a file-mode default.
The pure `frontend/js/core/tabSizeModel.js` owns the four-space default,
2–8 bounds, stepping, spaces-only indent unit, and literal-tab expansion.
`internal/settings` owns the equivalent persisted schema validation, while
`TabSizeLoad`/`TabSizeSave` are the vault-settings adapter. Startup loads that
preference before restored tabs can construct CodeMirror. The editor
composition root installs one compartment containing both `EditorState.tabSize`
and `indentUnit`; Markdown/code reconfiguration leaves it intact. A live change
reconfigures the root and refreshes source-footprint measurement. The Mermaid
dialog copies those
facets from its root view, and `--editor-tab-size` aligns rendered code and Raw
Text Preview without entering the isolated printable document.

### Diagnostics, proofreading and document observers

Markdown diagnostics are an intentionally separate idle-time extension rather
than a live-preview widget. They scan only the active Markdown document after
a short pause and add inline marks plus CodeMirror's native hover/F8 surface;
the persistent, on-by-default `markdown_lint` setting can reconfigure that
extension without replacing source, altering block height, or asking the vault
backend to validate cross-file links. That keeps editing feedback immediate
while the read-only Vault Health workflow remains responsible for vault-wide
checks. The pure `core/mermaidLintModel.js` scanner identifies complete Mermaid
fence bodies and maps fence-local parser ranges into document offsets.
`usecases/markdownDocumentLint.js` combines that policy with the existing pure
Markdown checks through an injected validator, while the editor composition
root supplies the same eagerly loaded Mermaid parser adapter used by preview
and export. CodeMirror's async linter discards a completed result if its source
document has since changed.

Mermaid validation uses the injected `mermaidValidationReuse.js` coordinator:
exact source and the initialized renderer identity own successful, failed and
pending results, bounded to 128 entries and 2,000,000 retained source characters.
Renderer initialization owns the fixed parser configuration. A changed renderer
invalidates reuse; safety/availability checks precede it. Lint maps cached errors
onto current fence offsets and abandons obsolete documents before the next
parser call. A parser call already running cannot be interrupted.

Proofreading owns local spelling checks through its dedicated spelling worker and
shared inline findings. Its English US/UK and Spanish Hunspell assets are bundled
and cached locally. The document’s lens combination and analysis language are
authoritative for spelling enablement and language; Settings manages accepted personal words and
frontmatter no longer configures spelling. The composition root also injects a
read/subscribe port over the file tree and saved tag vocabulary; the writing-lens
adapter derives in-memory vault words from note titles and tags with pure
`vaultSpellingWords` and adds them to the job's accepted words without
persisting them. Legacy
settings/YAML are preserved without effect. A hyphenated prose compound
is accepted when every component is recognized by the same active dictionary,
so terms such as `faster-than-usual` remain unmarked despite dictionary
compound gaps. A right-click resolves
replacement suggestions from those same cached dictionaries only for the
diagnostic word under the pointer. `spellingWordAt` finds that word by parsing
only the paragraph around the pointer, which `spellingWordScope` bounds; one
block-structure pass over the preceding text runs only when a code or HTML
block may still be open there, and only a reference label or a possibly
defined acronym falls back to the whole-note ranges. That is all the UI thread
does: `spellingSuggestionRequest` describes the word, and the editor sends it
through the injected `spelling.suggest` port (`writingAdapters.js`) to the
spelling worker, whose `spellingWordSuggestions` loads the dictionary there
and answers from the suggestion cache the review has filled when it can. The
worker client's `lookup` runs beside the analysis queue without cancelling it.
Without that port the menu shows no spelling items. Candidates must pass
the active dictionary again and a conservative prose/edit-distance filter; ambiguous short typos
produce no replacement rather than a menu of obscure entries. A chosen
candidate dispatches one normal undoable editor change. Its inline marks use
the theme link accent and never add block height or change cursor geometry.

Document observers follow the same rule. A changed editor document is kept as
CodeMirror's immutable text snapshot until the next animation frame, when the
latest dirty snapshot is published to Kanban and PDF-preview consumers. Tab
switches await their scheduled live-document replacement, while saves
materialize the buffer the editor holds for its tab synchronously, so
coalescing cannot lose a buffer. Word/character statistics are intentionally
settled after a short typing pause and reuse that latest materialized snapshot
where possible, avoiding a whole-document tokenization per keypress.

## Session state is not settings

`settings.json` stores durable preferences such as theme, fonts, tab size, Vim visual-row
and rendered-block motions and the Markdown-lint toggle. Per-note writing
lenses and language live in `.config/writing-lenses.json`. Open tabs, their ordering, current
per-file cursor
selections, and the active workspace state live in the dedicated session record.
The pure `sessionTabStorageUpdate` comparison prevents cursor/buffer-only tab
updates from issuing synchronous local tab-storage writes; the active-tab key
has its own subscriber. `createSessionPersistence` allows one running write and
one replaceable pending snapshot, sharing the pending completion promise across
coalesced callers and continuing after a reported write failure. This coalesces
workspace metadata only; it does not coalesce note-content saves.
Cursor updates stay in memory and are installed before the restored active file
is mounted; the session is written on tab switch, window blur or hiding, and quit
(bounded to 1.5 s), and the use case skips a snapshot identical to the last
successful write. Keeping them separate makes startup recovery
predictable: malformed, missing, or old session data can be discarded without
damaging user preferences. Compatibility cleanup removes legacy tab keys from
`settings.json` rather than trying to merge two competing sources of truth.

## Machine-local application state

Machine-local records contain facts about one computer, never portable vault
preferences. Figaro currently keeps window geometry in `window-state.json`, the
selected PDF-browser executable in `machine-settings.json`, and each vault's
workspace session in `sessions/<first 16 bytes of SHA-256 of the vault path, hex>.json`.
Sessions describe this computer's open tabs and cursors, so they stay out of a
vault that may be cloud-synchronized; writing them there made every cursor
pause an fsync, rename and upload. Session records are replaced by temporary
file and rename without fsync because a lost or truncated record only resets
the workspace. When no record exists, the legacy `.config/session.json` in the
vault is read once and left untouched. Both use the
same cross-platform application-data root, but separate schemas allow a broken
optional browser preference to be repaired without discarding safe window
restore bounds.

### Window state

Window geometry belongs to the host, not the vault. A vault may be synced or
opened on machines whose monitors, scaling, and window-manager conventions are
unrelated, so `window-state.json` is a separate machine-local record with only
four fields: schema `version` (currently `1`), normal `width`, normal `height`,
and `maximized`. Coordinates and a minimized flag are intentionally absent.

The platform locations are:

| Platform | State record |
| --- | --- |
| Linux | `$XDG_CONFIG_HOME/figaro/window-state.json`, falling back to `$HOME/.config/figaro/window-state.json` |
| macOS | `$HOME/Library/Application Support/figaro/window-state.json` |
| Windows | `%LocalAppData%\figaro\window-state.json` |

Linux and macOS use Go's `os.UserConfigDir`. Windows deliberately uses
`os.UserCacheDir`, whose Windows implementation resolves to `LocalAppData`;
`os.UserConfigDir` would select roaming AppData and could transfer display
state to a different computer. The directory and file are requested with
`0700` and `0600` permissions respectively on systems that implement Unix
permission bits.

The state machine preserves the last useful desktop presentation:

- A normal observation replaces width and height and clears `maximized`.
- A maximized observation sets `maximized` but retains the previous normal
  dimensions, giving the native backend usable restore bounds.
- A minimized, fullscreen, or transitional observation is ignored. Figaro's
  own minimize action captures the preceding normal/maximized state first.
- The frontend never captures native window state eagerly: GTK can still be
  unrealised at DOM readiness. Native browser resize events are debounced by
  250 ms before capture so
  edge resizing, snapping, and window-manager shortcuts are covered even when
  they bypass the custom controls. Shutdown performs a final capture, and the
  custom maximize action captures normal bounds before toggling.

`App` consumes native window operations through a narrow `windowRuntime` port.
The production adapter delegates directly to Wails, while backend tests inject
a recording fake for geometry, lifecycle, and snapshot assertions. Runtime
panics are not converted into silent success; tests never pass a generic Go
context to Wails merely to have that failure recovered and discarded. Keyboard
resize directions are reduced to a pure geometry plan before the adapter moves
or resizes the native window.

At startup, the stored normal dimensions configure the native Wails window,
the backend centers it without restoring coordinates, and only then is the
saved maximized state applied. The normal default is `1280 × 800`; dimensions
below `800 × 500` are clamped to that minimum. A missing record uses the
default without error. Malformed JSON, an unsupported schema version,
non-positive dimensions, or a dimension above the `32768` corruption guard is
rejected and also falls back to the default. A later valid capture rewrites the
record. A path lookup failure disables persistence for that launch; a write
failure is logged and may be retried by a later capture. Neither prevents
startup or normal application use.

### PDF-browser preference

The PDF browser selected in Settings describes software installed on this
computer, so it is stored in the versioned `machine-settings.json` record,
never `vault/.config/settings.json`. Its platform locations are:

| Platform | Machine settings record |
| --- | --- |
| Linux | `$XDG_CONFIG_HOME/figaro/machine-settings.json`, falling back to `$HOME/.config/figaro/machine-settings.json` |
| macOS | `$HOME/Library/Application Support/figaro/machine-settings.json` |
| Windows | `%LocalAppData%\figaro\machine-settings.json` |

Schema version `1` has an optional `pdf_browser_path` field beside the
`check_for_updates` opt-in. Choosing a browser
does not trust the filename or a `--version` subprocess: Figaro launches the
selected executable with the same isolated profile and Chrome DevTools
Protocol path used by export, calls `Browser.getVersion`, and persists the path
only when that succeeds. Clearing the setting removes the field and restores
automatic discovery. An old vault-scoped `pdf_browser_path` is never adopted.
A vault travels, and export starts the configured browser, so a shared or
downloaded vault could otherwise name any executable. At startup
`discardLegacyPDFBrowserPreference` removes the key from the vault's
`.config/settings.json` and leaves the machine record untouched; the
preference is only ever set on this machine, through the validated Settings
choice.

## Theme identity and generated assets

The built-in default theme ID remains `default` even though its user-facing
name is **Figaro Dark**. Saved preferences therefore continue to work after the
name change; the temporary `figaro-dark` ID is canonicalized back to `default`.
The Figaro Dark/Light pair deliberately shares semantic token roles: restrained
collar red is the interactive accent, brass is metadata/highlight color, and
fur/paper neutrals establish flat navigation and reading planes. Their source
CSS remains the single place that defines those visual identities, including
the matched titlebar/file-tree/application-status surface, matched
active-tab/gutter/editor/buffer-status surface, Figaro Dark's brighter reading
plane, quiet structural seams, and tactile but borderless Settings cards and
controls.

Browser modules, KaTeX assets, icon derivatives, and Wails bindings are
generated assets. The source material and generator scripts are tracked, while
the generated output is recreated before development and package builds. This
keeps the repository small while ensuring packaged applications are
self-contained.

The printable Markdown bundle aliases its selected `@mdit` plugins to Figaro's
separately vendored Markdown-It core. Its seven direct plugins and three
transitive implementation packages share the `markdown-it ^15.0.0` peer
boundary, so a core major upgrade must update and verify both sides of that
generated seam; changing only the root npm resolution would leave the packaged
runtime unchanged. Because Markdown-It 15 no longer distributes a browser UMD
file, the vendor adapter bundles its locked ESM default export into the
`globalThis.markdownit` compatibility boundary used by both the classic page
script and print worker. The canonical renderer also owns the print-only
horizontal-rule policy: a parsed body `---` token receives the authored
page-break hooks, while frontmatter stripping and Markdown-It's Setext parsing
keep metadata delimiters and heading underlines out of that rule. The repository's Babel 8 transform
configuration is a
development-only boundary; the generated desktop browser assets do not ship
Babel, and Jest's isolated internal Babel 7 copy is not part of that runtime.
Jest 30's current-Node syntax preset comes from the reviewed compatibility copy
under `tools/`, which preserves the upstream behavior while anchoring its Babel
7-only plugin peers to an exact nested core. The tracked npm configuration packs
that local source into the install graph instead of linking it, so npm 9 and
newer validate the same lockfile layout. This keeps the root Babel 8 graph valid
without disabling npm peer enforcement globally. Dependency-policy validation
resolves this boundary through the installed package name; it deliberately does
not import the `tools/` source path, where ignored developer dependencies could
mask a clean-install failure.

Generated CodeMirror color support has a similarly explicit dependency seam.
The upstream ESM entry imports one undeclared Babel object-rest helper, so the
vendor adapter applies a guarded, exact-match source transformation and bundles
the equivalent local pure function. The adapter fails on an unfamiliar
upstream shape; production therefore carries neither an unresolved import nor
the otherwise-unused Babel runtime.

## Raw text preview: exact Markdown source

`rawTextPreview.js` owns the non-print **Raw Text Preview** right-pane mode. It
places the current active/dirty Markdown snapshot into a selectable `pre` with
`textContent`, preserving frontmatter, HTML, fences, and every delimiter
exactly. It does not invoke Markdown-It or the print worker and cannot apply
print CSS, page geometry, cover pages, or a generated table of contents. Its
scrolling stage holds the pane's open width as a minimum, so the sliding pane
clips one layout of the text instead of reflowing it on every animation frame.

The module listens for active document changes, saves, and matching tab
switches so it keeps the current note snapshot without competing with the
editor's source of truth. It shares the sidebar ownership protocol with
History, Outline, and PDF Preview; the central right-pane coordinator releases
the current owner before another view takes the pane.

`editorPreviewLaunchers.js` is the eager DOM adapter for the compact Raw
Markdown and PDF icon buttons beneath the Outline launcher. Injected active-tab,
document-ownership, and preview ports keep it independent of either preview
implementation; it exposes open state, hides outside an owned Markdown buffer,
and asks the same coordinator to release an already-active preview rather than
creating a second preview state machine or a peer-specific close event.

For scroll following, `core/rawTextPreviewModel.js` purely clamps a measured
source anchor or source-progress fallback to the raw pane's scroll range.
`rawTextPreview.js` owns the DOM effects: it samples the source position at the
same viewport marker used by the main editor, measures that exact character in
the raw `pre`, and applies only the latest coalesced editor-scroll update. The
mapping is one-way, is detached when the pane or source loses ownership, and is
remeasured after content or sidebar geometry changes. The toolbar's approved
primary button copies the module's current in-memory snapshot through the
existing clipboard adapter and reports success or failure through the pane's
live status.

## PDF preview: isolated frame and message bridge

The PDF preview must accept note-local CSS that can style `html` and `body`
without allowing that CSS to affect Figaro's interface. A normal application
`div` or shadow root is not sufficient: shadow DOM changes the styling contract
and selector behavior, while an unscoped `div` leaks user CSS into the app.

The preview therefore uses the fixed local frame at
`frontend/pdf/preview-frame.html`. It is sandboxed with `allow-scripts` only:

- It does **not** receive `allow-same-origin`, popup, form, or top-navigation
  permissions.
- It has a restrictive CSP and runs only Figaro's nonce-protected bridge
  script. Markdown source HTML is disabled, the generated body is sanitized,
  and user CSS is inserted as stylesheet text inside the frame.
- The frame applies print CSS to its actual `html` and `body`, preserving the
  documented PDF stylesheet behavior, including page and background rules.

The parent application never accesses `iframe.contentDocument` or a frame DOM.
That is essential: an iframe can become opaque or cross-origin in WebKitGTK,
and touching it after a navigation causes sandbox violations and can leave the
preview unusable.

That opaque origin also means the preview must not depend on browser base-URL
resolution for Markdown images. The effect-free
`core/pdfPreviewImageModel.js` classifies each source and resolves safe
note-relative or vault-root paths without depending on the DOM or browser URL
state. While building the printable snapshot, the parent converts that plan to
an explicit encoded `/vault/…` URL; remote, data, and blob sources pass through
unchanged. The fixed frame then receives only the resolved HTML, and authored
image dimensions remain ordinary printable attributes/styles.

Instead, the two contexts use a narrow `postMessage` protocol. Each load of
the fixed frame receives an unguessable bootstrap token in its URL fragment;
each render then receives its own token. The parent validates the frame
`WindowProxy`, bootstrap token, and render token, while the frame validates
that messages came from its parent. The bootstrap token matters after a bad
navigation: a foreign page retains the iframe's `WindowProxy`, but cannot
forge `ready` and receive the printable document snapshot.

| Direction | Messages | Purpose |
| --- | --- | --- |
| Parent → frame | `render`, `set-source-position`, `set-content-progress`, `set-document-progress`, `set-scroll-sync-paused`, `scroll-fragment`, `ping` | Supply the printable snapshot, synchronize a source anchor (with percentage fallback), and suspend synchronization during splitter resizing. |
| Frame → parent | `ready`, `rendered`, `render-error`, `scroll`, `link`, `reference-missing` | Report lifecycle, navigation requests, and scrolling. |

The frame captures anchor activation itself, before browser navigation:

- `#fragment`, table-of-contents, footnote, and return links scroll within the
  frame.
- `http(s)`, `mailto`, and `tel` URLs are sent to the parent, which uses the
  native Wails browser opener.
- Vault-local links are sent to the parent and opened through Figaro.
- Unsupported schemes stay in the frame and produce an explanatory status.

Scroll synchronization is deliberately lower-frequency than native scrolling.
Markdown-It block maps become `data-figaro-source-start`/`-end` attributes, and
diagram replacement transfers the fence range to its generated figure. The
frame and CodeMirror exchange a continuous source position (line plus fraction)
crossing the same 30% viewport marker. CodeMirror measures from its document
top, excluding content padding, and a rendered multi-line block widget spans
its whole line range by pixel fraction, so neither direction jumps at a
widget's midpoint or sawtooths through it. The frame keeps a breakpoint list of
leaf anchors (`start`→top, `end`→bottom), built once per layout and invalidated
on render, resize, image `load` and font readiness; blocks rendered out of
source order (footnotes) are dropped to keep it monotonic. Each lookup is a
binary search with linear interpolation inside and between blocks. KaTeX
display math receives its block's anchor, and table-merge metadata lines render
as blank lines so later anchors keep the editor's numbering. Generated
cover/contents gaps and any unmapped region retain the percentage fallback.
A re-render restores the editor's source position rather than a percentage.

A single-driver lease prevents feedback: for 300 ms after one pane moves the
other, the follower's own scroll events (CodeMirror measurement corrections,
late image loads, scroll clamping) are treated as programmatic unless the
reader used wheel, touch, pointer or keyboard input in that pane. The frame
skips the source lookup for programmatic reports because the parent ignores
them.

Both panes still scroll locally at the display's normal cadence; only the
latest source position crosses the bridge, at most about 30 times per second.
Bursts are coalesced and a trailing update preserves the final position.
Programmatic frame reports are explicitly marked; unmarked reader movement
always takes precedence, even if an earlier editor update is still settling.
Do not make scroll events a one-for-one bridge protocol: that makes WebKitGTK
pay a cross-frame message and a CodeMirror position update for every visual
frame.

Dragging the PDF splitter temporarily pauses both synchronization directions
and disables pointer interaction with the frame. This prevents reflow-driven
frame scroll events from fighting the user's resize gesture. On release, the
parent waits 80 ms for resize events to settle, resumes the bridge, and sends
one authoritative editor-to-preview position. Any queued frame scroll report
is cancelled when the pause message arrives.

Every docked right-pane mode shares a 220 px minimum width and no arbitrary maximum. While
space is available, the splitter preserves a 400 px editor floor. If the
workspace cannot fit both minima, the pure presentation plan moves that same
pane into bounded trailing-overlay placement; CodeMirror retains its full
layout width, a normal compact window exposes at least 180 px of it, and the
launcher rail moves into that exposed strip so the pane remains reversible.
Closing keeps the overlay placement while the pane collapses, so it never
docks beside the editor and reflows it; the next open replans placement.
When PDF Preview leaves the docked editor narrower than 560 px, CodeMirror's
horizontal content padding contracts from 24 px to 12 px; it returns to the
normal padding when space is restored. Pointer capture keeps the gesture alive
outside the narrow splitter, and sidebar transitions are disabled only for the
active drag.

As defence in depth, the frame gives copied document links a blocked popup
fallback and the parent reloads the fixed bridge document if it stops reporting
ready. `postMessage('*')` is intentional here because a sandbox without
`allow-same-origin` has an opaque origin; the source/window and token checks
are the authentication boundary. No external document is allowed to become the
permanent preview.

When changing this code, do not reintroduce parent-side frame DOM access just
to simplify scrolling or link handling. Extend the protocol instead. The
browser-level tests must cover external links, fragments, footnote return
links, a vault-local link, closing the preview, and generating a PDF after a
link interaction.

## PDF rendering and export snapshots

`pdfExport.js` builds one semantic printable HTML contract used by both the
preview and the final browser export. It owns generated cover pages, tables of
contents, callouts, footnotes, task lists, code highlighting, and diagram
replacement. The canonical Markdown-It configuration marks only a parsed body
`---` horizontal-rule token with the invisible authored page-break hooks;
frontmatter stripping and Setext parsing occur before that renderer rule, and
the other thematic-rule spellings remain ordinary `hr` elements.
`core/printableCodeHighlight.js` makes the effect-free decision
about an explicit fence language versus automatic detection through an injected
highlighter; the printable DOM adapter applies the returned escaped token markup
after either worker or in-thread Markdown parsing. It reuses the eagerly loaded
editor highlighter, then emits `.figaro-print-code`, `data-highlight-language`,
and highlight.js-compatible token classes before diagram fences are replaced.
`core/printableTableModel.js` separately plans the deterministic anchored `^`
vertical-merge convention. `core/markdownTableEditorModel.js` parses and strips
Figaro's adjacent rectangular-merge comments before visible Markdown rendering.
The DOM adapter in `markdownTableRenderer.js` applies both plans to the live
semantic table and converts portable `<br>` cell markers into real break
elements while skipping code spans. `pdfExport.js` uses the same adapter and
merge plan, so PDF Preview and generated PDFs preserve modal-authored spans
without displaying private metadata.
The preview adds only screen geometry and a selected stylesheet; the final
export uses the same body and default print CSS.

`page-numbers: true` adds CSS page-margin counters and numbered-contents cells
to that shared contract. Chromium 131 is the minimum engine with the required
margin-box support; Safari and older Chromium fail explicitly instead of
silently omitting numbers. With no generated contents, the export stays one
pass. With contents, the desktop use case renders a provisional PDF, resolves
the first generated internal-link destinations through the pdfcpu adapter
(with pdfcpu's built-in configuration, so it never reads or creates a pdfcpu
folder in the user's configuration directory),
injects their physical pages into reserved fixed-width cells, and renders the
final PDF through the same `ChromiumPDFSession`. It resolves the final
destinations again and publishes only when they match. The pass coordinator is
tested through narrow render/resolve/inject/write ports; CDP owns browser I/O,
and the root-scoped desktop adapter owns stylesheet migration and publication.

The starter migration is also additive: a root-scoped adapter creates
a distinct target, writes the current starter first, and appends the selected
stylesheet as later overrides. It never rewrites either source or an occupied
target. The bundled starter's leading comment declares
`figaro-pdf-starter-version: N` (currently 3); `GetPrintStylesheetStatus`
parses only the selected file's leading comment, so the Properties panel can
disable **Upgrade copy** for a current copy, and the adapter refuses to append a
current starter to itself.

Before **Generate PDF**, Figaro saves the exact in-memory Markdown and selected
stylesheet snapshots used by the preview. This avoids a race where an edit is
visible in the pane but an older on-disk version is exported.

A Chromium export is confined at the browser boundary, not in markup: the
printable HTML carries authored paths, and a `file:` URL or enough `../`
reaches any file the user can read. `ChromiumPDFSession.RestrictResources`
installs a `ResourcePolicy`; `restrictPageResources` enables DevTools request
interception before the first navigation and answers every paused request,
the document itself included, from that policy. The desktop adapter supplies
`pdfResourceGuard`, built over the vault and the export workspace with both
folders resolved once. The pure `pdfResourceDecision` permits inline `data:`
and `about:blank`, permits a `file:` URL only when its real location, after
symbolic links are followed, lies in one of those folders, and refuses the
rest, including network URLs and files on another host. Existing files outside
both folders, and `file:` URLs naming another host, are remembered, and
`pdfBlockedResourceWarning` turns them into the export result's `warning`, which `pdfExport.js` shows as **Some
files were left out of the PDF**. A browser that cannot intercept requests
fails the render instead of printing unconfined. The Safari path is unchanged:
it keeps WebKit's own read access to the vault folder and reports no warning.

Chromium-family discovery validates capability through the same startup path
as export: an isolated temporary profile, remote debugging endpoint, WebSocket
connection, and `Browser.getVersion` request. A separate `--headless --version`
probe is intentionally absent because launcher and Windows process behavior do
not prove that the PDF engine is usable. Figaro also avoids forcing
`--disable-extensions`, which managed Chrome installations may reject; the
temporary profile already isolates user extensions. A configured executable
that has moved or no longer starts is logged and automatic discovery continues.
Startup diagnostics retain the failing executable, launch stage, timeout, and
captured browser output so chooser errors are actionable.

Linux discovery also reads `/snap/bin`, classifies only conservatively named
Chrome, Chromium, Edge, and Brave commands, preserves the normal engine
priority, and subjects every candidate to that same DevTools startup. The pure
candidate and workspace policies remain separate from directory reads and
process launch. A `/snap/bin/<snap>[.<app>]` executable uses an ephemeral leaf
below `$HOME/snap/<snap>/common/figaro` for validation and export, keeping the
profile, printable HTML, local assets, and output inside a path visible through
Snap confinement; the effect coordinator removes that leaf afterward.

## Diagram rendering and editors

### Diagram rendering and caching

Markdown-to-print rendering can include asynchronous diagram work. The parent
therefore allows only one preview render at a time: each input event invalidates
the active request immediately, preserves the ordinary trailing debounce, and
queues one latest snapshot. Completed stale work is never sent through the
bridge, so expensive bursts cannot race a later edit or paint an older preview.
The initial render exposes the existing preparation state; after a printable
snapshot exists, later renders leave that page and its settled status visually
undisturbed until the replacement is ready. Refresh failures still replace the
settled status with the error instead of being hidden.
The pure Markdown-It parsing phase runs in a module worker when the webview
supports it; callout/TOC decoration, fenced-code highlighting, and DOM-dependent
Mermaid/Vega conversion remain on the document side. A worker failure or unsupported WebKit build
falls
back to the established in-thread renderer, preserving preview correctness.
The shared diagram renderer consults a pure Mermaid source policy before the
vendored parser is initialized: it applies the parser's 50,000-character limit
before YAML frontmatter work and rejects YAML ordered-map tags. Live preview,
PDF preview, and export therefore share one effect-free security decision and
the existing failed-source recovery behavior. The live-diagram CodeMirror
adapter also observes native folded ranges: an exact fence-body fold suppresses
its replacement decoration so the fold placeholder owns the block, and an
unfold transaction rebuilds the live decoration under the ordinary
cursor-reveal rule.

For Mermaid source without an authored theme or custom variables,
`core/mermaidStyleEditorModel.js` produces an ephemeral application-only source
variant from colors read by the renderer adapter from Figaro theme tokens. The
live widget and Mermaid Editor request that appearance; printable consumers do
not. Explicit Mermaid styling bypasses the transformation. Because the
transformed source is the cache input, application and printable SVGs cannot
alias even though they retain one shared render engine.

Diagram render identity and reusable-input policy live in pure
`core/diagramRenderCacheModel.js`. Mermaid retains its 64-entry SVG LRU and
in-flight coalescing, keyed by effective source, engine generation and font
identity. Vega/Vega-Lite use `usecases/diagramOutputReuse.js`, with an
injected renderer, a 64-entry LRU and a budget of 4,194,304 UTF-16 code units for retained
keys and SVGs (about 8 MiB of UTF-16 payload). Pending-key retention is also bounded.
Vega keys include effective source/configuration, normalized container dimensions,
and font identity/loading generation. Specs with `url` or `href` entries and expressions reading
time, randomness or window/screen
state bypass reuse; failures and empty output are retryable. Font completion
or a replaced engine clears entries and prevents earlier work from repopulating
them. The DOM adapter rewrites generated SVG IDs and local references per mount,
without replacing label text or external links. Printable and live callers share
this renderer, with separate effective appearance/geometry inputs.

Opening a note must not contact the network or read the disk through a
diagram. `core/diagramSecurityModel.js` holds both pure policies. For Vega and
Vega-Lite, every render receives the loader built by `createVegaResourceGuard`
in `diagramRenderer.js`, the only way a chart reaches data, images and links;
embed options merged from the spec cannot replace its two functions.
`planVegaResourceAccess` lets data and image marks name only a file under
`VEGA_VAULT_ROUTE` (`/vault/…`) on the application's own origin, plus an
inline `data:image/…`, and keeps a link only as an absolute `http(s)` or
`mailto:` address. A refused source is never requested; because Vega only logs
a failed load, the guard remembers the refusal and fails the render with
`vegaResourceRefusalMessage`, so the chart shows its error state. Mermaid
stays at `securityLevel: 'loose'`, because `strict` removes every `<use>`
element that draws the file and folder icons of tree-view diagrams. Instead
`safeMermaidSvg` applies `mermaidSvgAttributeIsUnsafe` to the rendered SVG
before it is cached or inserted, removing script elements, event-handler
attributes, and `javascript:`, `vbscript:` or non-image `data:` addresses.
Mermaid also loads images by the Vega rule, and that has to hold while it
draws into the live page, so `renderMermaidWithinVault` checks in four places,
each deciding through a pure function of `core/diagramSecurityModel.js`:
style statements in the source (`mermaidSourceResourceRefusal`), the parsed
diagram's configuration and flowchart image shapes
(`mermaidConfigResourceRefusal`, `mermaidResourceRefusal`) before drawing; each
label as DOMPurify sanitizes it, through the Trusted Types policy passed in
Mermaid's `dompurifyConfig` (`mermaidMarkupResourceRefusal`, `mermaidCssRefusal`),
which a diagram's config cannot replace because it is in `secure`; and the
finished SVG. A refusal fails the render with `mermaidResourceRefusalMessage`.

The live adapter injects `usecases/diagramRenderQueue.js` and
`usecases/diagramQuietScheduler.js`. The scheduler waits 120 ms after key/input,
composition, wheel or scroll activity, then requests idle execution. New input
revokes an already queued idle slot; composition also blocks timeout execution.
Timer, idle, activity-observation and composition ports are injected. A running
DOM renderer is still main-thread work and cannot be preempted. Source changes,
widget disposal, container resizing and appearance/font changes reject stale
results immediately; new or invalidated output uses the same quiet queue.
Completed live SVG subtrees are detached into an editor-owned cache when their
widgets leave the viewport or reveal source. `core/previewCache.js` bounds this
cache to 32 entries and 4 MiB estimated SVG/key/node data; this is an estimate,
not a browser heap measurement. Reuse transfers a subtree to exactly one mount
and preserves its unique IDs. Wrappers, controls and observers belong to each
mount and are recreated. `diagramRenderIdentity` uses the renderer's own
source/appearance/font/engine/width and volatile-input policy to validate a
retained subtree after its new wrapper connects. Valid previews return in a
microtask before paint, bypassing generation and SVG reparsing. Source changes,
failed/missing output, font loading and file-loading or ambient Vega data cannot
return a stale preview. A capture-phase key listener detects active repeat bursts;
prepared Mermaid restoration waits through those bursts, while Vega restores
immediately. Active composition routes both through the quiet slot. This keeps
Mermaid attachment/layout out of continuous keyboard input. Removing the
extension clears retained nodes and its listener. Graphic fitting coalesces resize
notifications into the next animation frame, outside observer delivery, and
cancels measurements on disposal. Source-height rulers defer resize-originated requests outside
observer delivery;
source/mount changes still measure before paint to preserve replacement height.
Source-footprint geometry and the inline SVG
representation remain unchanged.

Measured tab, inline-SVG and native workload results are recorded in
[Editor performance verification](docs/EDITOR_PERFORMANCE.md).

### Mermaid and chart editors

The focused Mermaid Editor reuses that adapter without adding another rendering
path. The configured Markdown-guide extension adds an **editor** action beneath
the left-side **mermaid** fold guide; the application composition root resolves
that guide against the current diagram scan before opening the modal. The modal
keeps edits in a temporary CodeMirror state. Pure
catalogue normalization, parser-error mapping, adaptive-delay policy, and
fence-body replacement planning live in `core/mermaidEditorModel.js`.
`core/mermaidStyleEditorModel.js` separately owns the 32-type styling
capability table, readable color derivation, conservative YAML scalar merge,
exact theme preset reconstruction, parsed-node projection, palette cardinality,
and reversible native
Mermaid node-style/direction transforms. It cannot parse, render, touch the DOM,
or dispatch an editor transaction; unsafe compact YAML produces a refusal plan
instead of an overwrite. `diagramRenderer.js` is the concrete inspection adapter:
it snapshots Mermaid's original vertices/classes, plot identities, authored
configuration, and effective colors. A shared engine queue prevents inspection,
lint validation, and rendering from interleaving mutable Mermaid config. The
injected `usecases/mermaidPreviewSession.js` coordinates timers, parsing, and a
single latest-only render queue. `mermaidEditor.js` alone owns dialog DOM,
temporary CodeMirror effects, and the final atomic dispatch to the root editor.
Its template-state policy distinguishes protected user source from live
template browsing before the dialog performs any CodeMirror transaction. The
dialog receives the already-configured Vim extension and global visual-row
mapping as an input profile, and copies the root tab-size and indent-unit facets
into its temporary state. Vim cursor-mode classes are owned by a CodeMirror
editor-attribute compartment rather than an ad-hoc DOM mutation, so diagnostics
transactions cannot discard them; cleanup restores root-editor Ex commands and
status ownership. Dynamic Diagram-to-Template option changes reuse the shared
select-combobox adapter's refresh boundary rather than rebuilding modal UI.
The DOM adapter builds applicable Style controls only for inspected current
source and delegates color menus to the existing Kanban palette adapter.
Phase-only status updates retain the controls and palette anchor; effective
color refreshes update swatches in place. Source/selection rebuilds restore a
stable semantic focus key. For flowcharts it keeps the selected-node editor
first, ahead of the full-height chooser and diagram defaults, implements roving
listbox focus locally, and asks the preview adapter only for the selected
authored id. The Style panel owns scrolling and preserves its offset across
DOM refreshes; the chooser has no height cap or nested overflow container. It
uses the approved menu-item row so pointer-down paint cannot translate its
geometry. Both the active editor and chooser use
feature-owned identity/shape/color grid layout without owning control states.
The modal also reuses the approved quiet picker and segmented-choice variants;
feature CSS removes redundant shell, pane, heading, and node-list frames while
retaining the CodeMirror gutter, focus, diagnostic, and forced-colors boundaries.
Those presentation decisions never enter the
source transform. Whitespace classification, rendered flowchart-id matching, and preview
transform decisions remain in pure Mermaid models. `mermaidPreviewNavigation.js` alone translates
wheel,
pointer, and keyboard events into those transforms, publishes explicit SVG
dimensions plus pan offsets, distinguishes a node click from a pan, publishes
the selected node id, and tears down its listeners with the dialog; it
has no reference to the root document or Apply transaction.

Table-backed Vega-Lite authoring uses a parallel pure/effect split without a
second rendering pipeline. `core/vegaLiteChartEditorModel.js` owns table
validation and type inference, normalized editor state, canonical Vega-Lite
generation, fixed first-column Cartesian category ownership, Pie/Waterfall
category selection and calculations, dual-axis grouping, non-owning
threshold overlays and stack
policy, collision-safe hidden row-order predictors for nominal-category
regression and the shared Pie arc/label stacking order, explicit no-sort nominal category encodings, complete visible-series legend domains and
placement, exact embedded
table restoration, foreign-JSON detection, and height
clamping. Its compatibility reader accepts the exact prior managed-legend and
axis-suppressing threshold shapes plus earlier category-predictor trendlines
and unordered Pie stacks, but still rejects any
other JSON drift; the next Apply writes the current
canonical form. It has no DOM or CodeMirror dependency. `vegaLiteChartEditor.js` owns
the approved borderless modal composition, quiet field/picker/stepper/segmented
variants, and shared
Kanban color-palette adapter, keeps the fixed first Cartesian category visible
without a redundant control, makes disabled trendline policy discoverable through the
complete label's shared tooltip above modal surfaces, represents column visibility with approved
icon
buttons, and represents fixed series/threshold axis pairs plus the four legend
positions with the approved segmented control rather than invoking the
variable-list combobox adapter. It performs live calls to the existing shared diagram renderer and
owns one guarded root transaction. `usecases/latestPreviewSession.js` keeps that
expensive renderer strictly serialized: a change during an active render
replaces the one pending request, stale success/error results are suppressed,
and modal disposal invalidates every completion. The guide composition root re-scans
the table or fence before opening; confirmed chart-to-table conversion re-scans
again after its asynchronous dialog. The live-diagram adapter alone owns pointer
capture and temporary DOM geometry for the lower-edge resize handle, then asks the
pure model for one replacement on release. Managed source lines use an authored
height placeholder and no wrapping, so CodeMirror measures the same document
geometry in rendered and source states. PDF Preview and export continue through
the existing shared Vega-Lite-to-SVG adapter and do not know about the editor.
For interactive managed charts, that adapter reads the current semantic theme
tokens and merges them into Vega's presentation defaults without changing the
portable authored specification. Its container-width measurement target is
temporarily attached off screen—detached targets collapse to zero in
WebKitGTK—and is finalized and removed in the same adapter call. The modal
stays non-destructive while rendering: configuration validation and SVG
geometry checks gate its one Apply transaction, and visible live-alert state
belongs to the UI adapter rather than the pure chart model.

### Live diagram geometry

Mermaid height follows the same seam. `core/mermaidDiagramModel.js` reads,
clamps, and replaces the portable `%% figaro:height N` directive and derives
the drawing size from a natural size and optional authored height, without DOM
or CodeMirror dependencies. `core/diagramSizeModel.js` parses viewBoxes, hashes
source keys, and bounds the remembered-size map; `adapters/diagramSizeMemory.js`
owns webview storage, the delayed write, and the session's measured box
heights, which it keys by the current layout (column width and line height).
`editor.js` creates that memory once and injects it into `createDiagramField`;
without one, a field keeps a session-only memory, so tests stay isolated.
`diagramPresentation.js` holds one geometry adapter per kind (Mermaid, managed
chart, fitted) so the shared widget has no per-language branches: Mermaid sizes
its canvas from the model and records the measured box so revealed source
reserves the same height. `liveDiagramPlugin.js` owns the bottom-center pointer
gesture and a per-view layout tracker whose content observer is created before
any widget observer, so a width change is published before widgets record their
new heights. `sourceFootprint.js` gives Mermaid only a non-wrapping line-count floor, and
`pdfExport.js` applies the same display size to the printable figure through
the existing shared Mermaid renderer.

The editor preview and managed live widget deliberately share the same
`--editor-surface` backing canvas, while ordinary portable diagrams retain the
generic white diagram canvas. Configuration-pane container rules own only
control reflow; they do not alter the pure chart mapping state.

## Dialog system and focus boundary

All application-owned dialogs are created by `frontend/js/dialogs.js`; feature
modules must not call the browser's `alert`, `confirm`, or `prompt` functions or
append an independent modal overlay. The shared shell supplies the semantic
`role="dialog"`/`aria-modal` relationship, labelled headings, tone and icon
language, responsive sizing, reduced-motion behavior, and one action footer.
It also makes the application inert, traps Tab within the dialog, handles
Escape as cancellation, and restores the element that previously held focus.
Opening a second dialog cancels and resolves the first instead of leaving a
detached promise or key listener behind.

Resizable geometry is an opt-in editor composition, not part of the generic
dialog lifecycle. The Table, Mermaid, and Chart editors attach the shared
resize adapter after creating the shell and dispose it with their temporary
draft. During pointer resizing its capture-phase Escape handler restores the
gesture's starting geometry; once the gesture ends, the dialog handler again
owns Escape and therefore preserves each editor's pending-change confirmation.

Backdrop dismissal is allowed for acknowledgement and confirmation dialogs,
where it is equivalent to cancel. Text-entry and merge dialogs require an
explicit Cancel or Escape so an accidental click cannot discard typed input or
checkbox choices. Destructive confirmations initially focus Cancel and use a
red, consequence-specific action label; ordinary confirmations initially focus
their primary action. Validation belongs beside the relevant input and keeps
the dialog open.

Rename, new-file, merge-notes, and PDF-browser recovery are purpose-built
compositions on the same lifecycle. Rename shows the parent folder, selects a
file's stem without hiding its editable extension, disables an unchanged
submission, validates unsafe names inline, and explains the later reference
review. After dirty buffers are saved, a referenced-file rename reuses the
approved three-action confirmation for update, keep unchanged, or cancellation.
Merge identifies the destination, preserves visible source order,
requires at least one checked source, and labels the final action as deleting
those sources. Backend failures use the shared error dialog rather than an OS
or webview alert.

## Rename and link rewriting

Editor linked-note navigation separates deterministic destination/date and
creation planning in `core/linkedNoteNavigationModel.js` from read, review,
creation, and tab sequencing in `usecases/linkedNoteNavigation.js`. The editor
composition injects live tab/tree getters, backend operations, dialogs, target
replacement, heading navigation, file-tree refresh, and clock/log adapters.
Getters preserve current tab ownership after awaited reads. Successful creation opens the note and
then
refreshes the tree through the injected adapter. An assembled editor regression
protects that wiring. The use case reuses the existing similar-note
review and never turns a rejected read or create collision into an overwrite.
Mouse/source mapping and CodeMirror selection remain in `editor.js`. Both new
modules are statically imported and included in the existing eager bundle.

The pure `vaultPathForNoteLink` in that model is the frontend's copy of the
destination rule the Go rewriter and Vault Health apply
(`resolveMarkdownLinkTarget`): a leading `/` is the vault root, `./` and `../`
are relative to the linking note, and anything else is a vault path. The use
case reads the linking note through its `getSourcePath` port and takes the
link `kind`, because a Wikilink always names a vault path; the hover preview
calls the same rule. `internal/links` decides what is not a vault path at all
with `isExternalMarkdownDestination`: `#`, `//`, a scheme followed by `//`, or
a known opaque scheme such as `mailto:`. A colon alone is an ordinary filename
character, so links to `Re: plan.md` are rewritten, resolved and converted.
`core/linkDestinationModel.js` applies the same rule in the PDF preview, the
print renderer and the preview's image planner; a unit test keeps its scheme
list equal to the Go one. Link-style conversion (`collectVaultLinkStyleRewrites`)
admits notes by the index's rules and passes over one that is oversized,
binary, not UTF-8 or unreadable, and `vault.WalkMarkdown` leaves out a note
whose read fails with a permission or not-found error, so one such note does
not fail the operation for the rest of the vault.

File-tree rename is more than a filesystem move. For files, the frontend first
saves dirty buffers, then asks the vault layer for a read-only preview of the
exact Markdown rewrites already planned by `internal/links`. The pure
`core/pathRenameReferenceModel.js` turns the returned source paths into the
three user outcomes: update every reference, keep source unchanged, or cancel.
The selected boolean is sent back with the rename, so the vault layer remains
the sole owner of both the filesystem move and optional atomic rewrite/rollback
sequence. Only after success does the frontend remap open-tab paths and refresh
affected notes and backlinks. Folder renames and move/merge workflows retain
their automatic link-preserving path because their broader target projections
are not the single-file review requested here. Treat every rename as a
workspace-wide operation; a frontend-only move path would bypass containment,
index validation, and backlink consistency.
The frontend reports each pending phase through the existing status bar: dirty
buffer saves, reference preview, writing-data barrier, native mutation, and open
file refresh. Reporting a phase does not cancel or time out the native mutation;
completion still depends on its authoritative result. CSS assets follow the
same preview contract and skip the choice dialog when no incoming links exist.

Folder moves and merges keep the plan/adapter split. `mutations.PlanMove`
reports a folder moved onto the place it already occupies as `SameFolderError`
instead of proposing a merge. `mutations.PlanDirectoryMerge` decides a merge
from `DirectoryMergeFacts`, which the `planDirectoryMerge` adapter in
`app_vault_mutations.go` observes on disk because names alone do not settle
the question on a case-insensitive volume. It refuses a folder merged with
itself, into its own subtree, and into an ancestor when the source holds a
folder at the path that would land on the source (`X/X/X` when `X/X` merges
into `X`); flattening `X/X` into `X` otherwise proceeds.

## Linux desktop integration

Linux desktop shells cache icon bitmaps aggressively. On startup, Figaro writes
a content-hashed icon filename, removes only older Figaro-owned icon resources,
refreshes icon and desktop caches, and points the launcher at the new path.
This is why the code looks more involved than a one-time `.desktop` install:
the goal is reliable upgrades on GNOME and Fedora, not merely a correct first
launch.

## Testing layers

The detailed test pyramid and end-to-end exception budget live in
[`docs/TESTING.md`](docs/TESTING.md). Pure rules are tested with plain values;
use cases use narrow injected fakes; adapters and components exercise one real
effect boundary. Playwright is reserved for behavior lower layers cannot
represent, and packaged-native checks cover differences among WebKitGTK,
WebView2, and WKWebView.

Before Jest, `scripts/test-integrity.mjs` rejects self-authored subjects and
oracles, tautologies, copied CSS formulas, and vacuous conditional samples. The
shared jsdom shell is cloned from `frontend/index.html`, and write-like native
mocks must be explicitly configured before use. These checks prevent a green
suite from being produced by a parallel test implementation, stale shell copy,
or permissive success default.

Hosted browser checks keep their diagnostic effect at the workflow boundary.
Under `CI`, Playwright emits an HTML report and retains traces and screenshots
only for failures; the ordinary and release workflows then upload the report
and `test-results` for 14 days. Local browser runs keep Playwright's normal
lightweight reporter and do not incur failure-capture overhead unless the
caller explicitly sets `CI`.

For example, jsdom does not enforce real iframe sandbox origins, so it cannot
be the only test for the PDF preview. Before releasing changes to the preview
bridge, run the focused browser/PDF integration contract and the real
WebKitGTK/Wails path on Linux. That boundary check proves that no user click can
navigate the preview frame away from Figaro's local bridge; parsing, bridge
message validation, and failure matrices remain below the browser layer.

The pure right-sidebar presentation plan receives only available workspace,
preferred pane width, and preview kind. It docks a clamped pane while both
minimums fit; otherwise the DOM adapter positions that same pane over the
trailing editor edge so CodeMirror retains its layout width and a bounded
visible strip. Window and splitter effects merely re-run that plan. The
frontend unit suite covers this opening/resizing policy, compact padding state,
synchronization pause, and single post-resize alignment, while one focused
browser case owns actual narrow-window geometry and the return to docking. Go
tests inject browser validation for deterministic discovery-order checks; the
opt-in system-browser test exercises the real isolated CDP validation on a
developer machine.

The opt-in huge-vault profile follows the same layering. A pure CommonJS plan
defines the deterministic 10,000-document hierarchy and the two filesystem
source templates; a thin Node adapter materializes those sources and copies.
The browser adapter adds same-scale in-memory Markdown variants containing
diagrams, tables, inline math, or images so document switching can distinguish
source size from presentation density. The Go profile exercises real
root-scoped vault and Git adapters, while focused Playwright profiles measure
only irreducible DOM, layout, CodeMirror-viewport, and keyboard-update costs
with equivalent planned payloads. General browser and document-switch metrics
use separate reports. Absolute timings remain reports rather than test assertions. See
[`docs/HUGE_VAULT_STRESS.md`](docs/HUGE_VAULT_STRESS.md) for the measured
boundaries and [`docs/TESTING.md`](docs/TESTING.md) for the repeatable command.

Correctness comparisons remain independent from those measurements. A warm
application snapshot is differentially checked against a fresh rebuild after
incremental mutations, file-tree results are checked against a direct disk
walk, sparse move candidates are checked among unrelated files, and
path-scoped Git status is checked against the complete go-git worktree oracle.
The browser contract navigates logical collections beyond a prospective render
window and never equates mounted-node count with result count. This lets future
adapters change storage and rendering strategies without weakening the stable
observable contract.


## Document load and save revisions

`core/workspaceTabModel.js` owns immutable load tickets and disk-version
acknowledgements. `tabManager.js` applies accepted reads to the current tab,
so cursor snapshots cannot strand metadata on a replaced object. Ownership,
load, edit, and save generations reject stale completions without discarding
new typing. `usecases/documentSave.js` serializes writes through an injected
persistence port. `SaveFileToDisk` is the editor's durability boundary: atomic
replacement, disk-version acknowledgement, and a small pending-change record.
Each acknowledged write releases the next disk write and clears dirty state
only for the matching latest edit. Git work follows independently, then
`RefreshSavedFile` updates task metadata and the index. Secondary failures are
reported separately without changing the successful disk result. The existing
`SaveFile` command retains its synchronous projection contract for other native
clients. Later failed or cancelled writes retain the queue's latest disk
version, and actual disk conflicts still require explicit overwrite permission.
`usecases/editorSaveProtection.js` installs close and unload handlers before
editor reveal; save-and-exit waits for durability rather than optional Git.

The initial Markdown scan builds a private snapshot without `vaultMu`. Saves,
creates, and removals record changes under that lock; pure reconciliation and
index construction run outside it, and publication occurs only after the change
journal is drained. Unknown subtree changes restart discovery. Index-dependent
queries return a loading error while the initial snapshot is pending, and the
completion event refreshes consumers. The file tree remains independent.

### Editing responsiveness

Reference-link definitions are cached by immutable editor document identity.
Cursor and viewport updates reuse the table; ordinary prose edits inspect only
the affected old/new lines. Definition and fence/frontmatter boundary edits
invalidate the complete table conservatively. The activity gutter does not
rebuild hidden markers or measure rails on each edit/scroll. Width observation,
visibility changes and relevant geometry changes still refresh its layout; CSS
variables are written only when their values change. Temporary authored dates
use local calendar fields without constructing Intl formatters on every key.

Block-control visibility coalesces pointer/viewport work at 32 ms and waits for
100 ms of quiet after text/selection changes. Focus requests take the next task;
existing hovered state and current action ranges remain usable during the delay.
Empty rails do not read content geometry. All pending work is disposed with the
editor. Lens snapshots and decision bookkeeping similarly wait 100 ms; the
analysis coordinator then retains its 500 ms debounce. Empty decision stores
materialize only the latest queued source, while saved/pending anchors retain
ordered edits. Closed suggestion panes do not build cards, and stale completions
cannot serialize the new buffer or publish actionable old findings.
Editing immediately disables old card actions while preserving visible text;
fresh results restore interaction after replacement engines settle.
Status-only analysis updates do not republish unchanged inline decorations.
Each edit advances the source revision even when Undo restores the same immutable
document object before the deferred snapshot runs.

### Typing invalidation boundaries

`frontmatterPresentationModel.frontmatterEditNeedsParse` decides whether changed
header/delimiter lines can affect Properties; its adapter owns document reads
and parsing. An unfinished header scans once at creation and again only when
changed delimiter lines warrant it. `markdownInlineStructuresMatch` compares
parsed inline boundaries through an injected position mapper; the vendored
adapter shares that proof across markers, styles, links and line projections.
Diagram/math edits map retained decorations and query old/new source visibility.
Pure typography refreshes on settings, appearance or actual geometry changes;
source-footprint inputs distinguish changed source from unrelated typing before
reading geometry. The [full typing inventory](docs/benchmarks/editor-typing-inventory-2026-09-20.md)
records necessary remaining whole-document and descriptor work.

### Optional editor wheel smoothing

`core/wheelScrollModel.js` owns platform/gesture eligibility, bounded target
accumulation and elapsed-time easing. `usecases/wheelScroll.js` coordinates one
animation through injected clock, frame and scroll ports, preserving fractional
progress even when native offsets round. `editorWheelScroll.js` adapts CodeMirror,
DOM cancellation, reduced-motion/resize observation and the existing Settings
toggle. Composition injects reactive preference access; code loads eagerly.
`smoothWheelScrolling` defaults false and uses existing local webview state
storage rather than portable vault settings. Apple platforms bypass smoothing
regardless of stored preference. Browser wheel events do not reliably identify
the device: the conservative gate accepts line/page steps or integral vertical
pixel deltas of at least 50, and passes fine/fractional/horizontal input through.
No global scroll style or document source is changed.


## Note opening and recovery ownership

Home and the global daily-note shortcut call the same single-flight
`openTodayNote` action over the injected `createOpenTodayNote` ports. Ordinary
clean tabs without prepared snapshots use `fileTabNeedsActivationRead` and the
tab activation generation guard to validate reads before changing ownership.
Missing/rejected reads preserve the previous document and save target. Linked
navigation routes read errors through its injected error port.

Global search tracks pending activation independently of rendered filter rows;
changing the query invalidates old row actions before debounce. The use case
clears current results on failure and the view offers the approved danger notice
and Retry button. Dismissal invalidates outstanding work.

Status actions own their visible lifetime and deletion record ID. Normal status
messages cannot erase Undo; expiry checks action identity. Successful recovery
emits `vault-recovery-changed`; mounted Settings subscribes to that and path
deletion, with request-generation and disposal guards for list refreshes.

`links.MarkdownLinkOccurrences` retains normalized destinations and source lines
from the shared link parser. `indexedLinkProjection` derives sorted move-candidate
targets and backlink records in one parse and reprojects path-dependent relative
links when a file moves. Alias labels and heading fragments no longer limit
backlink discovery. Existing vault-index publication owns save invalidation.
