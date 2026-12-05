# figaro — Product & Behavior Specification

## Overview

![A library project in Figaro Dark with linked research notes and a comparison
table](images/figaro-editor.png)

*The native Linux app in September 2026. The [README](../README.md) introduces
Figaro; the [user guides](README.md) cover setup, writing, planning, and export.*

This document is the product and behaviour contract for figaro. It describes the user-facing
experience and the rules that preserve the local-first, file-portable model.

Keep the README a short pitch within its tested word budget: benefits, short
workflow introductions, platforms, and limitations. Put
step-by-step instructions in the user guides, detailed behavior in this
specification, and implementation or verification details in their technical
references. Screenshots use authored demonstration notes in an isolated native
app session; they show actual product behavior.

figaro is a desktop Markdown workspace with vault-based file management, quick-note capture, a
hashtag-driven Kanban board, a date-aware calendar, backlinks, sticky heading hierarchy and a
contextual document Outline, session-persistent tabs, local Git history, eighteen themes, sixteen
bundled fonts, optional Vim mode, KaTeX math, live diagrams, editable Draw.io and Excalidraw SVGs, and interactive
browser-backed PDF export. All content lives in a folder chosen by the user: no accounts, cloud
service, sync engine, or proprietary note database.

Tech stack: Go backend (Wails v3, using GTK 4 and WebKitGTK 6.0 on Linux), vanilla JavaScript frontend (CodeMirror
6, codemirror-live-markdown, KaTeX, markdown-it, Mermaid, Vega, and Vega-Lite), with browser
dependencies vendored in the frontend bundle.

Markdown renderer compatibility: the printable renderer uses Markdown-It 15.0.3, and all ten bundled
`@mdit` packages declare `markdown-it ^15.0.0` as their peer contract. Those packages comprise the
directly selected anchor, footnote, KaTeX, mark, subscript, superscript, and task-list plugins plus
their helper, inline-rule, and TeX implementation dependencies. Upgrade Markdown-It only after all
ten packages support the new major and the separately vendored core runtime is regenerated and
verified.

---

## 1. UI Layout

### 1.1 Shell
- Three horizontal zones: **left sidebar**, **workspace**, and an on-demand **right sidebar**. Both
  sidebars have independent resize handles. Each handle is a labelled vertical separator in the
  keyboard order while its pane is exposed: Left/Right moves the physical separator by 8px, Shift
  accelerates that movement to 32px, and Home/End chooses the pane's minimum/maximum width. Keyboard
  focus adds only a short centered marker rather than painting the complete divider.
- **Top bar**: a panel-shaped sidebar toggle and app title/Home control on the left; a clear
  draggable center region; a `?` Figaro-help button immediately before Settings, followed by
  native-style minimize/maximize/close controls on the right. Icon-only sidebar, window, and
  details-pane controls expose explicit action names to assistive technology. The help button and
  other action buttons deliberately retain the link-style pointer cursor.
- **Pure mode** applies to an active file editor whenever the left sidebar is collapsed; there is no
  second command or opt-out from that relationship. The workspace then starts at the physical top
  and reaches the physical bottom of the window; the 44px left rail and its continuously visible
  sidebar toggle remain. A saved collapsed session paints that final rail width from the first
  startup frame, without exposing or animating through the expanded sidebar. An already-open right
  details pane keeps its exact mode and mounted contents but becomes zero-width, inert,
  pointer-transparent, and absent from the accessibility tree until the sidebar expands; Pure mode
  never destroys or silently closes that work. A transparent 28px top-edge approach/drag strip above
  the document retains the native Wails drag region while tabs, help, Settings, dirty state, and
  window controls recede, leaving the document directly operable below it. Entering that upper band
  or moving keyboard focus into its tab/window controls expands and fades the existing 44px title
  bar back as an overlay without changing editor geometry. Breadcrumbs, sticky headings and their
  scroll margin, and the Document outline launcher are omitted for the complete Pure session,
  including during that reveal. Empty **Add properties** keeps its measured top slot but fades until
  the pointer enters that slot, the caret is on the first source line, or keyboard focus reaches it;
  populated Properties remains document content. Pointer or keyboard focus on the persistent sidebar
  toggle does not hold the unrelated tab rail open. The rail's secondary Quick note, Calendar,
  Kanban, and Graph controls similarly fade until the rail is hovered or contains focus. Expanding
  the sidebar restores the normal shell and any suppressed details pane; activating Home, Settings,
  Calendar, Kanban, Graph, Backlinks, or any other non-file workspace also leaves Pure mode. Reduced
  motion makes every reveal immediate.
- **Pure writing behavior** remains deliberately confined to Pure mode so the expanded editor
  behaves conventionally. Enabled-by-default typewriter scrolling gives the first and final lines
  enough measured canvas to share the same anchor as the middle of a long note, and retargets each
  authored typing, deletion, completion, or paste transaction toward 42% of the physical editor
  viewport with a cancellable 120–220ms ease. It never reacts to pointer placement or drag
  selection, Find, a non-empty selection, task-checkbox/widget actions, tab restoration, link or
  result navigation, or programmatic document replacement; a new input retargets the in-flight
  motion instead of queuing it, pointer/wheel input cancels it, and reduced motion writes the final
  offset immediately. **Settings → Appearance → Pure mode** can disable Typewriter scrolling; choose
  a **Focus scope** of **Off**, **Phrase**, or **Paragraph**; and opt into **Adapt text to window
  size**. Phrase uses the browser's locale-aware sentence-like segments inside the nearest Markdown
  paragraph/list item/quote/heading/code/table block and falls back to that block; Paragraph keeps
  that complete structural block present. Either focus scope suspends for selection, pointer
  dragging, and Find, and dims only visible surrounding source/widgets without changing Markdown or
  geometry. Adaptive typography is disabled by default and couples font size with writing-column
  width across compact 94%, regular 100%, and spacious 108% bands, with hysteresis so a resize
  boundary cannot flutter. The permanent text size, temporary per-buffer scale, and configured text
  width remain the base values.
- Calendar, Kanban, and Graph live in a fixed footer below the file tree as browser-style tabs
  attached to the workspace's left edge. Each is flat while inactive, then becomes borderless, opens
  on its right edge, and masks the theme rail and idle resize tint along its row so it blends into
  the central workspace when selected. Every border channel stays transparent during pointer press
  and selection; this side-connected variant transitions only its surface and text color, so no
  light border frame can flash between states. The upper and lower junctions at that open workspace
  edge use radius-matched concave corners, avoiding square notches without turning the connected tab
  into a pill. Hover, keyboard focus, or dragging may still reveal the resize separator. Reselecting
  the active control returns to its previous view while keeping its workspace mounted; all three
  remain absent from the title-bar tab rail. Graph retains one all-notes canvas session. Settings
  retains its title-bar workspace tab and active-click exit transition. Clicking the Figaro name
  opens the un-tabbed workspace overview.
- **Status bar** fixed at the bottom as two aligned regions. The application-status region follows
  the file-tree boundary through its 225–500px expanded width and 44px collapsed rail; it shows live
  status text ("Ready"), startup progress, the delayed activity spinner, an optional adjacent action
  such as deletion **Undo**, and a persistent file-attention action only while diagnostics exist. In
  the collapsed rail, full live text remains available to assistive technology and through the
  shared tooltip, a compact activity mark replaces the visible sentence, startup retains a 20px
  progress track, and **Undo** remains operable. The buffer-status region ends at the visible
  right-pane edge, following its shared width through opening, closing, switching, resizing, and
  compact overlay placement. The window resize grip remains at the physical bottom-right corner. The
  buffer-status region has two anchored groups: committed **Changes**, the contextual **Save to
  history** action, backlinks, Markdown/source-language or Vim mode, the active file buffer's
  **Scale**, and UTF-8 encoding are left-justified; cursor position, word count, character count,
  and reading time (words ÷ 200 wpm, minimum 1 min) are right-justified in that order. **Scale**
  resets temporary buffer scaling to the permanent Settings default. Backlink and Changes counts are
  native buttons: unavailable zero states are disabled, while actionable counts open with
  Enter/Space. **Save to history** appears only while the active file has a version waiting to be
  recorded; it safely saves pending text and records only that file, then hides again. Outside Pure
  mode, the status bar stays visible while the editor owns focus, including idle **Ready** text,
  available buffer metrics, and the resize grip. Hover, keyboard focus, and editor-margin pointer
  movement do not change its visibility or fixed 24px layout footprint. Ctrl/Cmd+mouse-wheel scaling
  updates the visible **Scale** value immediately. In Pure mode, ordinary footer content is
  permanently transparent and noninteractive: its application live region remains assistive-only,
  hidden actions cannot receive focus, and every buffer item is absent except the actual word count
  at the bottom-right. The sole visible exception is an active warning/danger file-attention button
  at bottom-left, because suppressing a work-at-risk condition would undermine data confidence.
  Reduced motion therefore has no footer transition to remove in Pure mode. The footer keeps its
  fixed single-row contract at narrow widths, removing extended buffer metadata and then
  lower-priority reading/word details instead of wrapping. Only the application text and the
  dedicated file-attention announcer are `aria-live`; changing buffer telemetry is not announced.

- **Calendar status exception**: while Calendar is selected, the shared footer retains its fixed
  24px row so switching to Kanban, Graph, or a document cannot resize the workspace. The
  file-tree-aligned application-status region remains visible and live; only the meaningless
  main-pane buffer-status region is hidden and non-interactive.

### 1.2 Left Sidebar

Collapsed sidebar contents are inert and hidden from assistive technology;
collapsing with focus inside moves focus to the visible toggle. Global search
expands the sidebar before focusing its input. Changing the query invalidates
old result activation immediately, including before debounce and during filter
refreshes. Current failures clear pending state and show a styled Retry action;
stale replies and replies after dismissal cannot replace or reopen the popup.
- The top of the sidebar is the **global note search** combobox; its filled field has no resting or
  hover border, while keyboard focus retains the shared accent halo and validation retains its
  semantic boundary. The compact count circle is absent initially, during loading, and for zero
  matches; it appears only when one or more matching results are open, then hides again when the
  search is cleared, dismissed, or used to open a note. Its keyboard-navigable result list opens
  below the field, exposes the selected option through `aria-activedescendant`, and keeps focus in
  the field when Escape clears the popup. Above 120 matches it mounts a moving 96-row window while
  retaining the complete logical list, scrollbar range, accessible position/set size, and keyboard
  reachability.
- A compact, borderless **Quick note** action directly below search, and the application-wide
  **Ctrl/Cmd+N** shortcut, create and open a collision-safe timestamped Markdown file in the real
  `Inbox` folder. Its accent icon, tonal rest/hover surfaces, keyboard focus halo, and
  collapsed-rail action remain available.
- The remaining space is the **Vault** file tree. It is one page-level Tab stop whose roving focus
  belongs to the last focused row (falling back to the active document or first visible row), rather
  than to a generic container. Once inside, Up/Down traverse visible rows without opening them,
  Home/End jump to the boundaries, Right expands a folder or enters its first child, Left collapses
  a folder or returns to its parent, Enter activates the focused row, and Space toggles its
  operation selection without opening it. Every selected row uses the same accent-tinted surface and
  heavier label without a leading stripe, outline, or shadow; `aria-selected` and the independent
  keyboard-focus outline preserve the state contract. The active document retains
  `aria-current="page"` but no separate tree background because the active tab identifies the open
  buffer. Markdown and files recognised by CodeMirror's language registry open normally.
  Unsupported/binary assets use normal-opacity semantic or generic file icons, remain
  keyboard-navigable and selectable, expose Cut, Copy, Rename, Appearance, Pin, Reveal, and Delete,
  and advertise through the row tooltip that they can be double-clicked into the operating system's
  default application without replacing the current buffer. Above 400 visible logical rows the tree
  mounts a moving 160-row window; hierarchy levels, focus, current-document state, selection,
  context-menu focus restoration, drag behavior, scrollbar range, and distant keyboard activation
  remain path-based rather than DOM-position-based.
- A file that Figaro deliberately excluded from editing or indexing retains that same
  semantic/custom icon and row height, then adds an approved warning or danger tint and trailing
  alert glyph. Hover and keyboard focus expose the exact diagnosis and recovery guidance through the
  shared viewport-clamped tooltip; Enter/click selects the file and opens the shared diagnostic
  dialog instead of mounting an empty or stale editor. A collapsed ancestor shows the number of
  distinct affected files and the highest descendant severity. Warning means the file was safely
  skipped or a secondary capability is degraded; danger means the file is unreadable or current work
  may not persist. Color is never the only signal.
- A fixed tool footer keeps Calendar, Kanban, and Graph reachable beneath the tree. Each owns one
  de-duplicated, session-only, left-connected central workspace whose selected surface masks
  theme-specific rail and idle-resizer paint across its row; title-bar, overflow-menu, drag, and
  keyboard tab projections exclude all three sidebar-owned destinations. Calendar defaults to
  **Month** and retains a session-only **Month / Timeline** segmented choice. At normal desktop
  widths Month divides the central workspace into equal halves, centers the month horizontally and
  vertically in the left half, and scrolls selected-day results independently in the right half
  without a middle separator; it stacks those regions at narrow widths. Timeline uses the full
  Calendar surface for a horizontally scrollable centered 42-day run, stacking note pills beneath
  their dates and silently refreshing its outer two-week buffers. Calendar keeps the fixed
  status-bar row in either presentation, hides only its main-pane buffer telemetry, and releases
  Timeline DOM/cache state when another workspace takes over. Vertical wheel input over the month
  grid browses one month backward or forward, accumulating small trackpad deltas into a deliberate
  step; wheel input over the selected-day details retains native result scrolling, while vertical
  wheel input over Timeline maps to its horizontal track. Kanban retains its populated Board/Gantt
  session while another workspace is selected and reactivates it without a second entrance or
  loading paint; Graph keeps its canvas session and deferred refresh policy.
- The sidebar can be resized from **225px to 500px**. Collapsing it leaves a **44px tool rail**
  rather than removing navigation; Quick note and all three workspace tabs remain directly usable
  there without changing the selected central workspace. Its expanded/collapsed state and expanded
  width, expanded folders, the active document and last focused tree row, recent files, and search
  filters are stored for the current webview profile. The collapse state is mirrored before the
  first shell paint so a restored rail never flashes at expanded width.

### 1.3 Right Sidebar
- The right sidebar is closed by default and is reserved for **History**, **Document Outline**,
  **Raw Text Preview**, **PDF Preview**, and **Writing lenses**. Opening one replaces the others.
  Graph keeps its controls and interaction on the canvas rather than adding a right-pane mode. While
  closed, the mounted zero-width pane is `aria-hidden` and inert, so its Close control and
  descendants cannot remain in sequential keyboard focus.
- Clicking or pressing Enter/Space on an actionable committed-history button opens the History view
  for the active file.
- A compact nested-list launcher near the editor's top-right appears for every Markdown note while
  Document outline is enabled. A note without headings keeps it in place as a guarded, focusable
  `aria-disabled` approved icon button whose hover/focus tooltip and accessible description explain
  that the note has no headings; Enter and Space do nothing until adding the first heading enables
  it. Its heading-tree glyph is deliberately distinct from the top bar's workspace-panel toggle. It
  sits below every visible sticky-heading row rather than covering that hierarchy. It opens
  **Document outline**, which lists typed nested H1–H6 headings, ignores frontmatter and fenced-code
  examples, highlights the current cursor/reading section, and focuses the editor at the selected
  heading. Keyboard launcher activation focuses the current/first heading; a mouse click while
  typing keeps editor focus. The launcher remains visible and highlighted while this pane is open;
  closing from inside the pane restores launcher focus. Refresh retains a focused heading without
  taking outside focus, and pane replacement/tab switching never restores stale launcher focus.
- Every mode shares one requested session width, starting at 320px and resizable from 220px up to
  the space left beside a 400px editor. Switching modes never imposes a different minimum or
  maximum. The selected launcher uses the approved pressed button state; other launchers remain
  visible. Each tab remembers its open pane (or closed state), restores it after Settings, planning,
  or document switches only once its owned buffer is mounted, and rebuilds previews from that
  buffer. Stale activations cannot restore a pane.

### 1.4 Workspace
- On the first shell frame, the workspace reuses webview-local mirrors of the last confirmed bundled
  theme, fonts, and normalized sidebar width while vault settings remain authoritative; its
  application status says **Starting Figaro…**, never the premature **Ready**. After the native
  bridge connects, the portable session and saved tab size, link style, automation, Vim,
  line-number, sticky-heading, block-guide, outline, diagnostic and editor-navigation preferences
  hydrate concurrently behind one barrier. Figaro then restores inactive tabs as metadata and reads
  and mounts only the selected file. That activation awaits the scheduled CodeMirror document
  replacement; only then does the editor remain concealed for two more layout frames while
  CodeMirror settles its real line-number gutter, focus decoration, and restored geometry. It
  becomes visible and interactive with the saved source and one authoritative preference profile
  before `StartVaultLoad()` begins. The initial file tree, full-vault search/planning index, and
  language parsers may continue warming after that reveal. The frontend subscribes before the start
  request and immediately reconciles `GetVaultLoadStatus()`, so every phase is observable without a
  subscribe/start race. A compact accessible indicator in the file-tree-aligned application-status
  region progresses from **Discovering notes…** through the exact `loaded / total` Markdown-note
  count and finalization; it hides on success and remains visible on an index error.
  `window._appReady` is set only after the eager work has settled.
- File-tree note activation reads one snapshot, validates that it is editable, and hands that same
  content and modification time to tab mounting. The tab never performs a duplicate read for that
  activation; a dirty existing buffer remains authoritative over the prepared disk snapshot.
- A connected rounded **tab rail** occupies the title bar between the left application controls and
  right window controls. Its leading edge follows the live sidebar boundary at the expanded
  225–500px width or collapsed 44px rail, with the leftmost tab flush to the buffer, while each
  tab's lower edge meets the workspace below. Themes with a visible file-tree rail paint that 1px
  rule outward on the shared buffer boundary, coincident with the leading tab outline rather than on
  the adjacent file-tree pixel; borderless themes remain transparent there. Divider ownership stays
  on the title bar in every empty or populated state; themes that expose the divider keep one
  continuous line and let the active tab cover only its own segment, while Figaro Dark and Figaro
  Light make that seam transparent. Compact tabs use a responsive 104–200px width, preserve both
  ends of long filenames, show a muted parent path for nested notes, keep their close controls
  accessible, and connect the active document to the editor surface with 8px convex top corners,
  inverse 8px lower junctions, and no bottom border. In the native pair, that shared editor color is
  the active-tab indication and inactive tabs inherit the titlebar/file-tree color without an
  outline. The full filename and vault path form each tab's accessible name and tooltip.
  Left/Right/Home/End switch tabs while retaining focus on the newly mounted active tab, so multiple
  arrow presses continue through the rail. Vertical mouse-wheel input over the rail and the
  application-wide Ctrl+PageUp/PageDown shortcuts move one buffer in either direction and stop at
  the first or last tab; small high-resolution wheel deltas accumulate before one switch, while
  horizontal or modifier-assisted wheel gestures retain native scrolling/zoom behavior. The visual
  scrollbar is hidden, the active tab is always scrolled fully into view, and subtle themed edge
  fades indicate additional tabs. Measuring the overflow-only all-tabs control preserves the current
  horizontal offset, so an active tab revealed at the leading edge remains flush just like a tab in
  a short rail. The keyboard-accessible all-tabs menu appears only while the rail genuinely
  overflows and lists each complete title plus parent path. Tabs and their controls are native
  no-drag targets; unused title-bar space remains draggable and double-clickable for native window
  movement/maximization. A dirty tab uses a compact warning dot. In the file tree, tab switches
  update only the non-visual `aria-current` marker; the selected surface belongs to tree-operation
  selection, while every unsaved file buffer gets a warning dot and an assistive “Unsaved changes”
  status. These mounted states update without rebuilding the tree. An optional, disabled-by-default
  breadcrumb can show the active note's vault-relative path between the title-bar rail and editor.
- The main pane's upper-left corner uses the shared 8px tab radius whenever the active title-bar tab
  is not the first displayed tab. Every mounted editor/panel surface inherits that curve, visible
  theme divider and sidebar-rail segments pause around it, and the main-layout underlay matches the
  sidebar surface so neither a square rule nor a differently colored square canvas remains
  underneath. Hovering the inactive first tab carries its hover surface through the cutout and
  stacks that tab above the 1px divider mask so no contrasting wedge or double-painted line appears.
  Selecting the first tab removes that host radius and restores the complete rules so its lower edge
  remains one uninterrupted surface with the editor.
- Browser and native window titles use the active document first, for example
  `Project brief.md — Figaro`; the un-tabbed workspace uses `Figaro`.
- Below it, **view containers** — only one is visible at a time:
  - **Editor view** — for Markdown and CodeMirror-supported code files. Shows file content
    immediately once loaded.
  - **Calendar workspace and Calendar/Relationships results views** — for the central month planner,
    date searches, and note relationships.
  - **Kanban board view** — the full kanban board.
  - **Graph view** — an interactive projection of saved Markdown notes and
    their vault-local links. One stable full-vault layout anchors filtered
    nodes; large canvases paint interruptible latest-only frames so search,
    trace selection, pan, and zoom never expose a partial replacement. Its
    compact filter uses the same approved borderless field as Search notes.
  - **Today dashboard** — a centered, un-tabbed daily launchpad with today's note, Quick note,
    Inbox, unfinished tasks, pinned items, recent notes, and rediscovery.
  - **Settings view** — typography, editor, automation preferences, and
    packaged application information.
  - **Draw.io view** — the embedded diagrams.net editor for `.drawio.svg` files.
  - **Excalidraw view** — the bundled, offline Excalidraw editor for `.excalidraw.svg` files.

### 1.5 Theming
- **Theme engine**: 18 built-in themes selectable from the Settings tab (Figaro Dark, Figaro Light,
  Figaro CRT Phosphor, GitHub Light/Dark, Catppuccin Mocha/Macchiato, Zenburn, Gruvbox Dark/Light,
  Nord, One Dark/Vivid, Night Owl, Cobalt2, Ayu Dark/Mirage/Light). All colors are defined as CSS
  custom properties on `:root`.
- **Figaro theme philosophy**: Figaro Dark and Figaro Light are a matched, dog-inspired pair. Each
  uses one quiet midnight-fur or ivory-paper navigation surface across the titlebar, file tree, and
  application-status region, plus one uninterrupted reading surface across the active tab,
  CodeMirror disclosure gutter, editor, and buffer-status region. Figaro Dark makes that reading
  plane subtly brighter than its navigation plane so the active buffer remains immediately
  distinguishable without a structural border. A writing-surface border budget removes decorative
  outlines from inactive rendered code, both collapsed and expanded Properties, its metadata, unused
  stable-footprint space, rendered-table outer surfaces, Settings groups and controls, Kanban
  columns/cards, sidebar search/capture surfaces, selected file rows, and the outer/pane/group
  chrome of the Table, Mermaid, and Chart editor dialogs. Physical boundaries remain for semantic
  structure such as internal table grids, code gutters, keyboard focus, validation/errors,
  destructive states, and forced-colors operation; selection keeps independent tonal, typographic,
  and accessible cues. Structural borders and alternate-color strips at the tab/editor and
  file-tree/editor seams are removed; the sidebar-tools divider and buffer-status separators remain
  deliberately faint. Collar red is reserved for intentional actions and focus, brass for tags and
  highlights, and both palettes share semantic success, information, warning, and error roles.
- **Figaro CRT Phosphor**: adapts the MIT-licensed Phosphor Design System's deep green, luminous
  phosphor, amber, cyan, and red roles using the locally bundled JetBrains Mono stack, with an
  optical treatment adapted from MIT-licensed afterglow-crt. It removes the luminous
  frameless-window outline and internal shell seams in favor of 3px dark overscan, 80px/140px inset
  glass falloff, a smoother radial vignette, 35%-strength 2px horizontal scanlines, and a 6px
  phosphor text bloom. A seamless 128px multi-level high-pass dither tile adds at most 3/255
  luminance variation, breaking up dark-gradient contours without changing geometry or requiring a
  display-sized map. The glass flicker, sub-pixel overlay warp, and brightness breathing run
  independently over 12, 18, and 24 seconds without transforming application content. A softened
  140px beam appears once in each 60-second cycle. Reduced-motion preferences suppress all four
  animations while retaining the vignette, dither, scanline texture, overscan, and text bloom.
- Home's small eyebrow, card kicker, metadata, source, loading, empty, and notice copy uses the
  semantic muted-text token rather than the lower-contrast dim token; all three Figaro themes keep
  that small text at or above 4.5:1 against its rendered surface.
- Built-in theme CSS is bundled under `frontend/themes/`. Every theme is a token-only `:root`
  override: required palette tokens plus optional semantic, art-direction, vignette, texture,
  dither, glass-animation, and beam values are declared by
  `frontend/design-system/theme-contract.json`, while stable selectors consume them in
  `theme-surfaces.css`. Palette-only themes inherit inert screen-effect defaults. The selected theme
  remains authoritative in `vault/.config/settings.json`; after a successful load, its exact bundled
  identifier and resolved font properties are mirrored locally only to paint the next launch's first
  frame, then replaced by the vault-backed values.
- Switching themes applies instantly without page reload — the theme CSS is injected into
  `<style id="theme-style">` via the Go backend API.
- **Style architecture**: both entry points eagerly load the order in
  `frontend/design-system/style-manifest.json`: `tokens.css`, responsibility-based modules under
  `frontend/styles/`, `primitives.css`, then `theme-surfaces.css`. `frontend/styles.css` is a
  synchronized compatibility aggregate only; normal startup uses explicit links and performs no
  interaction-time style loading.
- **Design-system catalogue**: `frontend/design-system/index.html` is a searchable inventory of the
  shared production primitives, intentional feature variants, states, selectors, and computed
  tokens. The application and catalogue both load the complete canonical style manifest;
  `approved-components.json` records the twenty-one explicitly approved families and variants,
  including animated disclosures, segmented choices, the connected title-bar and borderless
  side-connected document-tab variants, graph canvas, and rounded borderless writing suggestions.
  Pickers, steppers, compact, segmented, and icon actions, badges, menu presentation, tooltips,
  fields, checkboxes, date pickers, notices, document tabs, source-code fold arrows, typed Markdown
  block guides, graph canvases, indeterminate activity, skeleton loading, and determinate progress
  use those common `.ui-*` foundations; feature classes retain behavior and deliberate host layout,
  while card layouts and switch-versus-checkbox semantics remain distinct. A fixed set of one to
  four short, known choices uses the segmented-choice primitive; comboboxes are reserved for
  variable, extensible, or longer option lists. A new component family, primitive, or visual variant
  requires explicit approval before implementation. The catalogue works both from the local
  development server and when opened directly from a file explorer: relative CSS, theme, font, and
  icon paths remain inside `frontend/`, while an eagerly generated classic-script bundle avoids
  `file://` module and JSON-fetch restrictions. The bundle imports `frontend/themes/manifest.json`
  at build time, so the selector still has one canonical theme list and applies each existing theme
  CSS file. `catalog.css` styles only the review shell and contains otherwise positioned overlays.
  Select-only Settings specimens eagerly reuse the production combobox enhancer, so their
  button/listbox popup follows the active theme instead of exposing a host-painted native menu. Pure
  manifest/path/filter rules are separate from fetch and DOM effects.
- **Tooltip convention**: concise hints use the canonical `.ui-tooltip` surface derived entirely
  from active-theme tokens. The eager controller adopts static and dynamically mounted `title` hints
  into `data-ui-tooltip`, delays pointer hover briefly, opens immediately on keyboard focus, adds a
  non-destructive `aria-describedby` association, clamps or flips within the viewport, and dismisses
  on Escape, ordinary activation, scrolling, resizing, or window blur. Escape suppresses the current
  hint only until pointer or keyboard focus leaves its owner; a later return can expose the hint
  again even when focus passed through a control without its own hint. Disabled controls instead
  show their explanation when pressed or clicked; disabled hidden switch inputs use their visible
  label as the hover, activation, and geometry surface. Iframe titles remain native accessible
  names. Calendar activity, managed-file guidance, and Markdown link previews reuse the same surface
  with feature-owned rich content; CodeMirror autocomplete and diagnostic lists remain separate
  interactive popovers.
- **Fonts**: 16 locally bundled choices, including Inter, Figtree, Atkinson Hyperlegible, IBM Plex
  Sans, Fira Sans, EB Garamond, Crimson Pro, JetBrains Mono, and Work Sans. Font selection is
  persisted and never requires a runtime network request.

### 1.6 CSS Custom Properties (Theme Variables)
Each theme defines these properties (with theme-specific colors):

| Category | Variables |
|----------|-----------|
| **Core colors** | `--bg-color`, `--sidebar-bg`, `--panel-bg`, `--text-color`, `--text-muted`, `--text-dim` |
| **Accent** | `--accent-color`, `--accent-hover` |
| **State backgrounds** | `--active-bg`, `--hover-bg` |
| **Borders** | `--border-color`, `--border-light` |
| **Semantic** | `--danger-color`, `--danger-hover`, `--success-color`, `--warning-color` |
| **Scrollbar** | `--scrollbar-track`, `--scrollbar-thumb`, `--scrollbar-thumb-hover` |
| **Selection/Focus** | `--selection-bg`, `--focus-ring` |
| **Shadows** | `--shadow-sm`, `--shadow-md`, `--shadow-lg` |
| **Typography** | `--font-sans`, `--font-mono`, `--font-size`, `--font-size-sm`, `--line-height` |
| **Cursor** | `--cursor-color`, `--cursor-bg`, `--cursor-text` |
| **Markdown syntax** | `--heading-color`, `--bold-color`, `--italic-color`, `--link-color`, `--link-hover-color`, `--url-color`, `--hashtag-color`, `--code-bg`, `--quote-color`, `--quote-border`, `--highlight-bg` |
| **Callouts** | `--callout-note-color`, `--callout-warning-color`, `--callout-info-color`, `--callout-tip-color`, `--callout-danger-color`, `--callout-example-color` |
| **Code highlighting** | `--code-keyword-color`, `--code-string-color`, `--code-number-color`, `--code-function-color`, `--code-comment-color`, `--code-type-color`, `--code-variable-color`, `--code-operator-color`, `--code-builtin-color` |
| **Layout** | `--sidebar-width`, `--top-bar-height`, `--status-bar-height`, `--tab-height` |
| **Transitions** | `--transition-fast` (shared 140 ms timing) |
| **Shared controls** | `--ui-control-height`, `--ui-control-radius`, `--ui-control-padding-x`, `--ui-compact-height`, `--ui-menu-radius`, `--ui-item-radius`, `--ui-badge-height` |

---

## 2. Tab System

Hidden editor buffers retain their last measured gutter widths and writing inset.
Zero-width measurements must not erase that reservation: returning from Settings
or another workspace panel must keep the writing edge stable from the first frame.

### 2.1 Tab Types

| Type | ID pattern | Purpose |
|------|-----------|---------|
| **File** | `path/to/note.md` | Opens a Markdown or CodeMirror-supported source file for editing |
| **Draw.io** | `path/to/diagram.drawio.svg` | Opens an editable Draw.io SVG diagram |
| **Excalidraw** | `path/to/drawing.excalidraw.svg` | Opens an editable Excalidraw SVG drawing; dirty state, saving, autosave, and session restore match a file tab |
| **Calendar date results** | `calendar-YYYY-MM-DD` | Shows Markdown notes that mention a specific date |
| **Calendar workspace** | `calendar-workspace` | One sidebar-owned central Month/Timeline workspace; the persistent control reuses it without adding a title-bar tab |
| **Relationships** | `backlinks-path/to/note.md` | Shows contextual backlinks and unlinked plain-text mentions for a note |
| **Kanban** | `kanban` | One sidebar-owned Board/Gantt workspace; persistent control, hashtag, and dashboard entry points reuse it and may update its focused column without adding a title-bar tab |
| **Graph** | `graph` | One sidebar-owned session-only all-notes workspace for exploring saved note links without adding a title-bar tab |
| **Today dashboard** | No tab ID | Daily note, capture, review, tasks, pins, recent notes, and rediscovery |
| **Settings** | `settings` | Application settings for theme, fonts, editor layout, automation, and the packaged version |
| **Vault health** | `vault-health` | Read-only vault-maintenance findings opened from Settings |

### 2.2 Tab Behavior
- **Deduplication**: Opening a resource that already has a tab simply switches to it.
- **Dirty indicator**: A compact accent dot appears on unsaved file tabs as soon as any edit is
  made.
- **Auto-save on switch**: When the user switches away from a dirty file tab, Figaro caches its
  current content and queues a save. An already reported save-failure episode does not trigger an
  immediate second attempt through navigation; Auto-Save and explicit Retry remain available. The
  destination can open immediately; a failed save leaves the source tab recoverable from its cache.
- **External activation**: An external tab keeps its opaque source capability and is not selected
  until that capability read succeeds. A failed or superseded read leaves the previous tab and
  editor buffer active, so the visible title and document owner cannot diverge.
- **Save conflict**: If a file's modification timestamp changed externally, Figaro asks whether to
  overwrite it with the local version. Cancelling preserves the dirty tab and its in-memory
  snapshot; Figaro never silently discards the local edit.
- **Save failure**: A native write error keeps the latest in-memory buffer dirty and presents a
  blocking danger dialog even in Pure mode. It names the file and concrete cause, states that the
  open buffer is preserved, and offers **Retry** using the latest text, **Copy unsaved text**, or
  **Keep editing**. Disk-capacity errors use the dedicated **Disk full — saving is blocked** title,
  warn that workspace-state and Git writes may also fail, and persist as one grouped danger incident
  until affected writes succeed. Auto-Save reports once per continuous failure episode; a successful
  save clears the episode, while an explicit save can surface it again. A failure waits for an
  already-open application modal instead of replacing it.
- **Startup file confidence**: Normal background indexing checks Markdown metadata before
  allocation, rejects files above 50 MB without reading them, and isolates NUL-containing binary
  data, invalid UTF-8, and read errors without aborting healthy-note indexing. Startup findings
  update the tree/status state but never open a modal. Semantically unchanged snapshots publish no
  state change, preserving mounted tree rows, open context menus, keyboard focus, and managed-file
  double-clicks while background checks repeat. Malformed `settings.json` is first renamed to a
  timestamped `settings.invalid-*.json` backup, then safe defaults are written and a warning
  explains the recovery. A Git repository that cannot be opened reports degraded local history while
  leaving note editing and saving available. Deeper history failures surface when the relevant
  history operation runs rather than through an expensive startup `fsck`.
- **Cursor memory**: Each file tab continuously remembers its latest cursor/selection. It is
  restored after switching back or closing a workspace view such as Settings, and is included in the
  workspace session for restart recovery. Cursor movement only updates memory; the session is
  written on tab switch, window blur or hiding, and quit (waiting at most 1.5 s so a slow disk
  cannot hold the window open). Losing the latest cursor after a crash is acceptable; note content
  never depends on it.
- **Undo ownership**: Each open file buffer owns independent Undo and Redo state. Activating another
  file swaps the shared CodeMirror view to that buffer's history—even when both files contain
  identical text—and the incoming document load is not undoable. Returning to an unchanged open
  buffer restores its earlier operations; if its source changed externally while inactive, Figaro
  discards the stale history instead of mapping old edits onto new text. No operation from another
  tab can replace its contents.
- **Close button (✕)**: Every tab has a close button, always visible even when tabs are narrow.
  Closing a dirty file tab prompts for confirmation.
- **Activation after close or deletion**: Closing the active tab or deleting its file from the tree
  activates the most recently used surviving tab. Without a surviving history entry, prefer the
  first remaining file tab, then the first remaining workspace tab; with no tabs, show Home.
  Deleting a folder applies the same rule after removing all affected file-backed tabs. The selected
  tab and editor document must move together so saving and closing act on the surviving file, with
  no editable orphan of the deleted note.
- **Middle-click**: Releasing the middle button over a tab closes it through the
  normal unsaved-change guard. A middle-button press on the tab, its label, or
  its close button prevents the webview's default autoscroll/paste action;
  pressing alone does not close or activate the tab. Other mouse buttons and
  middle-button presses outside tabs retain their existing behavior.
- **Pin tab**: Right-click a tab and choose "Pin Tab" to pin it. Pinned tabs stay at the leftmost
  position and use an accented file icon plus stronger title. Pinning persists across restarts.
- **Drag reorder**: Tabs follow primary-pointer movement directly after a small drag threshold
  instead of relying on native HTML drag-and-drop. Dragging anywhere except the close control
  reorders the tab, suppresses native text selection across the complete application while the
  gesture is active, and shows a precise before/after marker. The selection guard begins only after
  the threshold and is removed on drop or cancellation, so normal selection elsewhere is unaffected.
  Pinned and unpinned tabs remain separate groups so a drag cannot accidentally unpin or pin a tab.
  Cancellation leaves the order unchanged, and the resulting order persists with the session.
- **Safe empty state**: Closing the final tab keeps the centered workspace overview visible instead
  of leaving the workspace blank or creating a synthetic tab.
- **Session persistence**: Open tabs, active tab, cursor positions, expanded directories, pinned
  tabs, active document, and last focused tree row are persisted to a machine-local session record
  per vault (`<app data>/figaro/sessions/<hash of the vault path>.json`), written by temporary file
  and rename without a forced flush. A legacy `vault/.config/session.json` is read when this machine
  has no record yet and is otherwise left untouched. An identical snapshot is never rewritten. The
  webview also keeps UI-only preferences such as recent files, search filters, Kanban density and
  flow, the editor-breadcrumb toggle, and a local tab snapshot in `localStorage`; the session record
  is the authoritative workspace record. Cursor-only and buffer-only tab changes do not rewrite that
  local tab snapshot. Portable session persistence permits one active write and one replaceable
  pending snapshot; pending callers settle after the latest snapshot is attempted, including failure
  reporting.
- **Graph workspace**: The fixed **Graph** side tab selects one deduplicated, session-only,
  all-notes central workspace; pressing the selected control returns to the previous view while
  retaining the Graph session. The native projection reads the already-built saved-note index rather
  than walking the vault again. Nodes carry their vault path, display name, first-folder group,
  daily-note state, and incoming/outgoing degree. Directed edges include exact Markdown and Wikilink
  targets, case-insensitive exact paths, and only unambiguous basename targets; missing, ambiguous,
  duplicate, and self links are omitted. A borderless 224px maximum name/path search matching Search
  notes, borderless zoom group, and **Orphans** `aria-pressed` choice float together at the canvas
  top-left; there is no toolbar row, graph filter launcher, group legend, or Graph right-pane mode.
  Daily notes remain ordinary graph members. Directed arrows are always clear, while deterministic
  layout uses fixed 45/45 spacing and link pull without exposing tuning controls. A direct note
  color overrides inheritance; otherwise the closest colored ancestor directory supplies the base,
  with deeper descendants receiving progressively brighter tints. Unstyled top-level groups consume
  the same accent palette used by **Customize appearance** before deterministic generated hues
  extend it. A note-specific valid Lucide icon replaces its generic circle. The canvas surface does
  not change on hover: hover traces direct links temporarily, plain click pins the same trace until
  another node or empty canvas is clicked, and double-click or Ctrl/Cmd-click opens that note.
  Dragging pans; the wheel and `+`/`-` controls zoom; `0` fits; arrow keys pan; `[`/`]` pin a trace;
  and Enter opens the keyboard-selected note. The existing status bar says **Hover or click to trace
  links, double-click or ctrl+click node to open the file** and replaces irrelevant buffer telemetry
  rather than drawing a second footer. An inactive Graph workspace defers graph and appearance
  refresh work until it is activated. Unsaved editor text does not enter this saved-note projection
  until the normal save/index update succeeds, and Graph is intentionally not restored across
  launches.
- **Exit protection**: Leaving Figaro with unsaved notes or drawings asks first; §2.4 owns that
  flow.
- **Overflow**: Tabs keep their compact responsive width and a hidden visual scrollbar. Opening,
  selecting, restoring, pinning, or choosing a tab from the overflow menu minimally scrolls the rail
  until that active tab is fully visible. Themed fades mark whichever edges contain more tabs, and
  the all-tabs button is present only while the full-width rail cannot fit every tab.

### 2.3 Opening and Switching

Clean file tabs without a prepared snapshot validate their disk read before
becoming active. Missing, rejected, or inadmissible reads leave the previous
buffer, active tab, and save target intact and show a retryable error. A superseded
read cannot change the new active tab or show a stale error. Prepared snapshots
and owned dirty buffers retain their existing activation path.
- Opening a tab checks if it already exists; if so, it switches to it. A file is never open in two
  tabs: **Open in New Tab** on a note that is already open activates its tab.
- File clicks from the sidebar or links open in the "main" file slot (replacing the current file tab
  rather than stacking).
- Switching tabs hides the previous view, shows the appropriate view for the new tab, and restores
  state (editor cursor, scroll position, etc.).

### 2.4 Exit Protection

- Every way of leaving runs one flow: the window's own close button, a close the operating system
  asks for (**Alt+F4**, the window manager or taskbar, the macOS close button, **Quit** from
  the menu, dock, or session, and a termination signal such as `SIGTERM` or **Ctrl+C**), and the
  restart that installs an update (§21).
- With unsaved notes or Excalidraw drawings the flow offers **Save and exit**, **Keep editing**, or
  **Exit without saving**. Without unsaved work it leaves at once.
- **Save and exit** leaves only after every requested write succeeds and no newer edit remains
  dirty; a failed or conflicted save returns to the blocking save-failure flow with the window and
  buffers intact.
- **Keep editing** leaves Figaro open, and a later close asks again.
- The host holds an operating-system close until the page answers it. A close that arrives before
  the page has said it listens for one proceeds: the window is still loading and nothing can be
  unsaved. So does a repeated close once the page has left an earlier one unacknowledged for three
  seconds, so an unresponsive page cannot make the window impossible to close. Every termination
  signal counts as a close of its own, so a second one is such a repeat.

---

## 3. File Operations

### 3.1 Vault
- A single root folder (created on first run if missing).
- All file paths are normalized to forward slashes and validated to prevent escaping the vault root.
- **Dot-files hidden**: Files and directories starting with `.` (such as `.config/`) are excluded
  from the file tree UI and from kanban/calendar scans.
- **Vault configuration**: Portable, vault-specific state that requires persistence (e.g., kanban
  column colors, theme selection, and vim mode) is stored in `vault/.config/` as JSON files. The
  workspace session, host-specific window state, and the selected PDF-browser executable are
  exceptions: the session uses the machine-local record described under Session persistence, and the
  others follow the machine-local contract in section 24.
- A new empty vault receives a welcome note; existing vault contents are never replaced.

### 3.1a External Markdown Launches

- Figaro keeps one desktop process. A later operating-system launch forwards its `.md` arguments,
  resolved against that launch's working directory, to the existing process and brings the existing
  window forward instead of opening another window.
- A `.md` document passed by the operating system at the initial or a forwarded launch asks whether
  to import when it is outside the selected vault. Forwarded requests use the same serialized choice
  flow as startup; a startup snapshot and a simultaneous runtime event claim each opaque document
  capability only once.
- **Import note** immediately copies the source through the normal non-overwriting path, refreshes
  the vault tree, and opens the returned vault destination. **Keep outside vault** opens an editable
  external tab and adds a process-local shortcut at the file-tree root with a distinct `FileSymlink`
  default icon.
- Saving an external tab writes to the exact original document with optimistic modification-time
  conflict detection. Its temporary root shortcut never enters the workspace session, recent-notes
  list, vault index, Kanban, Calendar, or Git history.
- The existing final **Delete** context-menu action is relabelled **Remove from file tree** for an
  external shortcut rather than adding a second action. Confirmation explicitly states that the
  original will not be deleted or modified; removal closes its external tab after normal dirty-tab
  protection and performs no backend filesystem mutation.
- Dropping native files or folders onto a file-tree folder or the empty vault-root target asks
  whether to import into that exact destination before any copy begins. The dialog explains that
  import copies into the vault while leaving every original untouched; cancelling performs no
  backend copy.
- Dropping only `.md` or `.markdown` files anywhere except the file tree opens them without a
  question. A file inside the vault opens as its vault note; any other regular file opens as an
  editable external tab with the same root shortcut, save and exclusion rules as a kept launch
  document. Dropping the same file again reuses its tab and shortcut. Symbolic links and other
  non-regular files do not open, and the status bar says so.
- Dropping other files or folders, or a batch that mixes them with Markdown, on an editor buffer asks
  once whether to insert their filesystem paths into the document or import the full batch. A
  successful file import opens its new active editor tab; folder imports are recursive, preserve
  their structure, and retain the current buffer. Collisions receive the normal non-overwriting copy
  names, while cancelling changes nothing. Such drops anywhere other than the editor or file tree do
  nothing.
- Importing and opening act only on paths that were dropped onto the window in this run (the most
  recent 4,096, with the newest drop always kept whole) or that are already registered as external
  documents, such as a file the operating system opened with Figaro. An import that names any other
  path is refused with a message asking to drop the item again, and copies nothing; such a path
  among dropped Markdown files is skipped. See `ARCHITECTURE.md` for why this narrows the import
  bindings without being a security boundary.
- While an external tab is active, an info notice between the breadcrumb and the editor reads
  “Outside the vault. Edits save to the original file and are not kept in history.” with an
  **Import to vault** action. Importing first saves pending edits to the original, then copies it
  through the non-overwriting path (“name (copy).md” when the name is taken), opens the copy, and
  closes the external tab and its shortcut. Pure mode hides the notice. External tabs show no
  history count or **Save to history** action.

### 3.2 Supported Operations

Deletion Undo owns its ten-second status lifetime: routine Ready/tree messages
cannot replace it. Consumption, matching restoration, explicit replacement, or
expiry clears the action; an older timer cannot clear a newer deletion action.
The mounted Recently deleted list refreshes after deletion or restoration and
ignores superseded list reads and reads completing after unmount.

| Operation | Behavior |
|-----------|----------|
| **Read file** | Returns file content and last-modified timestamp. |
| **Save file** | Writes content to disk. Accepts expected last-modified timestamp for conflict detection, incrementally replaces only that note's search, Kanban, tag, and Calendar contributions, and projects its final Kanban cards locally instead of reloading the complete board when the native watcher acknowledges the same save. |
| **Create file** | Creates a `.md` file with a `# Title` header and incrementally adds it to discovery data. Before writing, a same-folder Markdown name that differs only by spacing, punctuation, or capitalization offers **Open existing**, **Create anyway**, or cancellation. An exact case-insensitive name offers no overwrite path. |
| **Create directory** | Creates a new folder. |
| **Delete** | After confirmation, saves dirty open files under the target, captures the exact current path in local Git history, durably registers it in `.config/recently-deleted.json`, then removes the target recursively without moving it to the system Trash. A dirty Draw.io editor or Excalidraw drawing that cannot be saved, failed archive, or failed recovery-record write leaves the target untouched. Successful deletion refreshes discovery data without stale cards, search results, backlinks, or dates and shows **Deleted “name” · Undo** for ten seconds. Restore publishes a complete staged reconstruction atomically, refuses to replace an occupied path, and removes only the restored recovery record. |
| **Move** | Moves a file or folder to a target directory. The live status bar immediately names the item being moved, the file tree is marked busy, and another drag cannot start the same operation until it settles. It prevents moving a folder into itself, judged by the folders themselves so a differently capitalized spelling of the same folder on macOS or Windows counts, rewrites affected Markdown and wiki links across the vault, refreshes affected open tabs, and rolls the move back if its link rewrite cannot complete. A validated warm index limits rewrite planning and moved projections to affected paths; any stale snapshot selects the complete root-scoped scan/rebuild before correctness can be traded for speed. If the destination name is taken, it changes nothing and asks how to resolve the collision. **Keep both** (the primary action) moves the item under the first free `name (copy).ext`, `name (copy 2).ext`, … name, with the usual link rewrites. **Merge contents** is offered for two folders and for two Markdown notes: folders get a non-destructive recursive merge that keeps existing files and names collisions `name (copy).ext`, `name (copy 2).ext`, and so on; a note is appended to the same-named note through the Merge Notes rule (§3.4), so the moved note is archived to **Recently deleted** first. Other files, and a file and folder sharing a name, offer only **Keep both**. **Cancel** writes nothing. A file or folder moved onto the folder it is already in reports **The file is already in this location** or **The folder is already in this location** and offers no choice; a tree drop beside itself does nothing. A folder may be merged into an ancestor of the same name (`X/X` into `X`), except when it holds a folder that would land on the folder being merged (`X/X/X`); that merge is refused with a request to rename or move the inner folder first. |
| **Copy** | Saves dirty open source tabs, then copies a file or complete folder tree to an existing vault directory without changing the source. Existing entries are never overwritten: collisions become `Folder copy`, `Folder copy 2`, or `note copy.md`. Relative, root-relative, and wiki links inside copied Markdown are rewritten to preserve their resolved targets; incoming links elsewhere remain attached to the original. A current warm index and file-tree projection retain unrelated entries and add only the copied subtree, while exact watcher acknowledgements prevent a second refresh; unobserved external Markdown changes select the complete rebuild fallback. Copying a folder into itself or one of its descendants is refused because it would recurse. |
| **Rename** | Opens a contextual rename dialog showing the current folder. For files it initially selects the stem but leaves the extension editable; it validates unsafe names inline and disables an unchanged rename. Create and rename refuse a name that starts with a dot, because Figaro hides dot-prefixed entries and the item could not be renamed back. A rename that changes only letter case (`todo.md` to `Todo.md`) succeeds on case-insensitive volumes, where both names are one entry. Recording Activity continuity never blocks a rename: a path the history format cannot hold (one containing `:`), or a full move history, is renamed without that record. After dirty source buffers are safely saved, Figaro previews exact incoming Markdown references. If any other notes reference the file, a second dialog reports their count and offers **Update references**, **Keep references unchanged**, or **Cancel rename**; no incoming references means no second question. The selected policy and filesystem rename are executed together before open-tab paths and affected notes refresh. A same-folder Markdown name variant still offers **Open existing**, **Rename anyway**, or cancellation before any open tab is saved or path is moved. Folder renames retain automatic link preservation. |

Markdown name comparison removes the `.md` suffix, applies Unicode compatibility
normalization and lowercasing, then ignores characters other than letters and
numbers. Identities shorter than four characters are not compared, preserving
short names such as `C++.md` and `C#.md`. Creation and rename prompts inspect
only direct siblings; a matching name elsewhere in the vault never interrupts
those workflows, and Figaro never merges notes automatically.

### 3.3 File Tree (Sidebar)
- Pinned siblings display first; within the pinned and unpinned groups, the backend's
  folder-before-file alphabetical order is preserved.
- Folders expand/collapse on click; the icon toggles between open/closed states.
- The tree uses `tree`/`treeitem`/`group` semantics, row levels, expanded state, multi-selection
  state, and roving focus. Tab enters only the current focus row; Up/Down, Home/End, and Left/Right
  move or reshape focus, Enter activates, and Space toggles operation selection. `aria-selected` and
  the single accent-tinted row surface belong only to that selection; the active editor/Draw.io tab
  retains `aria-current="page"` without another tree background. Structural refreshes preserve the
  focused row and scroll position, and the accent outline appears only for keyboard focus.
- **F2** on a focused vault file or folder opens the same validated rename dialog as the
  context-menu action. External shortcuts and the vault root are not renamed.
- After a rename name is submitted, status messages distinguish saving open files, checking incoming
  references, waiting for writing data, executing the rename, and refreshing open files. CSS and
  other non-Markdown files still receive a reference check; an empty result skips the reference
  dialog. Refused saves, failed reference previews, and refused native renames clear busy state and
  report **Rename failed** before showing the error.
- **Delete** on a focused vault file or folder opens the same confirmation and Git-backed recovery
  workflow as the context-menu action.
- Copy/import, move/merge, rename, and delete mark the tree `aria-busy` while backend and refresh
  work is active. Their live status text appears immediately; the shared indeterminate spinner
  appears only after one second and clears on success, cancellation, or failure. Concurrent activity
  is reference-counted so one completed operation cannot hide another, and reduced-motion mode keeps
  a static indicator.
- Clicking an editable file focuses/selects its row and opens it in the editor. Clicking an
  unsupported file focuses/selects it without opening it or replacing the current buffer; the shared
  themed tooltip appears on hover or keyboard focus, and its persistent assistive description
  explains that it is not editable in Figaro and can be double-clicked into the operating system's
  default application. Clicking a folder focuses/selects and expands/collapses it.
- CodeMirror-supported source files (for example CSS, HTML, JavaScript/TypeScript, JSON, Go, Python,
  Rust, SQL, YAML, Dockerfiles, and maintained legacy modes) open in the same editor. Figaro starts
  warming all bundled language parsers immediately without holding the restored Markdown buffer
  behind that work, and waits for the warm-up before `window._appReady`, so the first post-ready
  switch to a source file does not trigger feature-code loading.
- Editable Draw.io diagrams use the .drawio.svg suffix and Excalidraw drawings use
  .excalidraw.svg. They open in their editors while remaining normal SVG assets when embedded in
  Markdown. A move or rename saves a dirty open drawing first. Renaming a referenced diagram uses the same
  update/keep/cancel reference review as every other referenced file.
- **Ctrl/Cmd+Click** or keyboard **Space** adds/removes any internal vault file or folder from the
  operation selection. Every member uses the same accent-tinted background and heavier label without
  an inset edge, regardless of selection count. External root shortcuts do not join this selection.
  Right-clicking inside the selection preserves the group; right-clicking another row makes it the
  sole target.
- **Ctrl/Cmd+X** cuts the selected tree file/folder set; every pending top-level source receives a
  scissors marker and assistive “Cut; ready to paste” status. The next **Ctrl/Cmd+V** moves the
  complete set into the focused folder or beside the focused file through the same safe move/merge
  and link-rewrite workflow as drag/drop. A successful paste clears the marker, partial failure
  retains it only for unresolved sources, **Escape** cancels Cut while the tree is focused, and Copy
  replaces it. **Ctrl/Cmd+C** copies the set instead, and copied items remain available for repeated
  pastes during the current application session. The context menu presents **Cut, Copy, Paste** in
  that order and shows faded platform shortcut hints, plus **F2** for Rename and **Delete** for
  Delete. Open, Rename, Appearance, Pin, Reveal, and Delete remain single-target actions when a
  group is selected. Raw Text/PDF preview commands remain in the editor context menu and Properties
  rather than the file-tree menu. A copy paste first saves dirty open files inside each source so
  every duplicate matches the visible editor content; a dirty Draw.io SVG must finish its
  independent explicit save first.
- Pasting into the source's parent creates a sibling copy. Names use a descriptive suffix before a
  file extension: `Archive` becomes `Archive copy`, then `Archive copy 2`; `report.md` becomes
  `report copy.md`. Draw.io and Excalidraw copies retain the complete `.drawio.svg` or
  `.excalidraw.svg` suffix.
- Links are rewritten only within copied Markdown. A link to another copied item follows that new
  counterpart; a relative link leaving the copied tree is recalculated so it still reaches the
  original external vault item. Root-relative Markdown links and wiki links receive the copied path
  when their target is inside the copied tree. External URLs, fragments, fenced code, source files,
  and incoming links elsewhere in the vault remain unchanged.
- Pasting a copied folder onto itself or any descendant shows an **Operation refused** dialog
  explaining that the user should select its parent folder to create a sibling copy. No filesystem
  write occurs.
- Folder expansion is explicit user-owned state. The exact expanded-directory set is stored in the
  vault session and restored on startup; restoring or switching tabs never opens additional
  ancestors. Active-tab changes update `aria-current` without changing selection, focus, or the
  folder configuration.
- Collapsed folders do not mount their descendant rows. Expanding a folder renders its existing tree
  data on demand, preserving the same sorting, styling, keyboard, and context-menu behavior.
- Any vault file or directory can be pinned or unpinned from the context menu. Pinned entries retain
  their original parent, sort ahead of unpinned siblings, and show a themed Pin marker at the row's
  right edge. The top-level `Inbox` is effectively pinned when no explicit preference exists, while
  an explicit unpin overrides that default.
- Any internal file or directory can be right-clicked and assigned a searchable Lucide icon plus a
  shared Kanban-palette color, including managed-only assets. The picker shows up to ten recently
  used icons and a **Reset** action. Without an override, common Markdown/text, PDF, image,
  code/config, JSON, spreadsheet, archive, audio, video, shell, Draw.io, and Excalidraw types receive semantic
  Lucide glyphs; unrecognized extensions use the generic File icon. The top-level `Inbox` has a
  default Mail icon. An explicit custom icon always wins. Appearance is persisted in the vault and
  follows rename, move, copy, merge, and delete operations.
- Pin and appearance preferences share the vault-scoped path presentation record and follow rename,
  move, copy, merge, and delete operations without one setting resetting the other.

### 3.4 Multi-Select and Merge
- Any internal vault files and folders can be selected with Ctrl/Cmd+Click or keyboard Space;
  external shortcuts remain single-target items. A selection may contain managed-only assets, which
  ordinary click/Enter activation never opens and which are never offered as merge sources;
  double-click or their single-target **Open** action delegates the exact regular vault file to the
  operating system's default application.
- **Right-click** a Markdown file builds merge candidates from the context file, active note, and
  the Markdown subset of the operation selection. The option is disabled unless at least two
  candidates are available.
- **Merge behavior**: The active note is normally the master (destination); if the context-clicked
  note is not already among the active or selected notes, it becomes the master. The remaining
  candidates appear as source checkboxes. Checked sources are appended in that candidate order, with
  `---` between non-empty notes.
- A styled confirmation dialog shows the destination note, a checkbox list of source notes, and a
  warning that the selected sources are removed and can be restored from **Settings → Vault care →
  Recently deleted** (§21).
- Before merging, unsaved edits in any of the chosen notes are saved; a note that cannot be saved
  stops the merge before anything changes. Each source is then archived in local history and
  registered in **Recently deleted** before the destination is rewritten, so a merged-away note can
  be restored exactly as it was. If local history or the recovery list is unavailable, nothing is
  merged. A note chosen more than once, including the destination among its own sources, is
  refused.
- After merging, source files are removed (with a fade-out animation), their open tabs are closed,
  the destination's open tab is reloaded from disk, and the file tree refreshes.

### 3.5 Drag & Drop (File Tree)
- Any file or folder label can be dragged.
- Drop targets are folder labels or the empty area of the tree (which means vault root).
- Visual feedback: the dragged item fades, the drop target highlights.
- Holding a drag within about 36 px of the tree's top or bottom edge scrolls the tree, faster
  nearer the edge; it stops when the pointer moves away, leaves the tree, or the drag ends. The
  dragged row keeps its mark when scrolling re-renders a long tree.
- On an internal drop, the status bar announces the pending move immediately and the tree exposes
  `aria-busy="true"`; further internal drags are ignored until that operation completes. The item is
  moved and the tree refreshes. If any open tab referenced the moved path, its ID is updated. A
  same-named existing destination is never silently replaced: Figaro asks to keep both, merge
  contents, or cancel, as the Move row in §3.2 specifies, including the drops that offer no choice
  and the one refused merge. A native filesystem drop first asks to import into the targeted folder or
  vault root; only confirmation starts a copy. Native directory conflicts then use the same warning
  and merge rule while every external source remains intact.

### 3.6 File-Tree Context Menu
| Menu item | Available on | Behavior |
|-----------|-------------|----------|
| Open | Managed-only internal file | Opens the exact regular vault file in the operating system's default application, matching double-click. Directories, missing paths, traversal, and symbolic links are refused. |
| Open in New Tab | Markdown or CodeMirror-supported source file | Opens file in a new tab (doesn't replace current file tab); a file that is already open is activated instead |
| Merge Notes | Selected Markdown file (2+ selected notes) | Appends checked source notes to the active/context-selected master with an interactive checkbox list. Disabled unless the operation selection contains at least two Markdown notes; an unselected open note does not satisfy that menu requirement. |
| Cut | File or Directory | Marks the selected internal set for one deferred move; the next Paste uses the safe link-aware move/merge workflow and retains unresolved entries after a partial failure. Shortcut hint: Ctrl/Cmd+X. |
| Copy | File or Directory | Places the selected internal set on Figaro's repeatable copy clipboard without changing the sources. Shortcut hint: Ctrl/Cmd+C. |
| Paste | File, Directory, or vault root (after Cut/Copy) | Moves a cut set or copies a copied set into a focused directory, beside a focused file, or into the vault root. Copy collisions receive a `copy` suffix and never overwrite existing content; moved/copied Markdown links preserve their resolved targets. Shortcut hint: Ctrl/Cmd+V. |
| New Draw.io Diagram | File, folder, or vault root | Creates an editable .drawio.svg diagram in the selected location. |
| New Excalidraw Drawing | File, folder, or vault root | Creates an editable .excalidraw.svg drawing in the selected location and opens it. |
| Reveal in File Explorer | File or Directory | Opens the containing folder with the native Linux, macOS, or Windows file manager |
| New Note | File or Directory | Prompts for name, creates `.md` file in that directory, opens it |
| New Folder | File or Directory | Prompts for name, creates folder |
| Rename | File or Directory | Opens the validated contextual rename workflow. Shortcut hint: F2. |
| Customize appearance… | File or Directory | Opens the Lucide icon and color picker, including for managed-only files; Reset restores the semantic default icon and text color. |
| Pin / Unpin | File or Directory | Changes sibling priority and the persistent right-edge Pin marker. |
| Delete / Remove from file tree | File, Directory, or external root shortcut (not root) | Uses one final menu entry. A vault target opens **Delete from vault?**, explains that removal bypasses Trash, saves its dirty open files, records its exact current contents in local Git history and the durable recovery list, then deletes only that right-clicked item. Cancellation writes nothing; a save, archive, or registry failure leaves the item intact. Shortcut hint: Delete. An external shortcut relabels the entry, warns that the original file will not be deleted or modified, and removes only the process-local shortcut after dirty-tab protection. There is no bulk-delete dialog. |

- Context menus are clamped to the visible viewport so all actions remain reachable near the bottom
  or edge of the file tree.
- Preview Raw Text and Preview PDF remain available from the Markdown editor's compact launcher rail
  and context menu; PDF Preview also remains in Properties. They are deliberately absent from this
  file-operation menu.
- File-tree, document-tab, and editor context menus expose `menu`/`menuitem` semantics. Right-click
  retains pointer operation; Shift+F10 or the Menu key opens the menu for the current keyboard
  target, Up/Down wrap through enabled commands, Home/End jump to the first/last command, and Escape
  closes the menu and restores focus to its invoker.

---

## 4. Markdown Editor

### 4.1 Capabilities

#### 4.1.1 Editing foundations, code files, and block folding

Bold, italic, and strikethrough trim leading/trailing selection whitespace before
wrapping or toggling markers, preserve selection direction, and leave a
whitespace-only selection unchanged. Empty cursors still insert paired markers.
- Syntax-highlighted Markdown editing powered by CodeMirror 6 with `codemirror-live-markdown`.
- Standard editing uses a thin `--cursor-color` insertion caret. Vim Insert mode uses its wider line
  caret, and the contrasting theme-derived block cursor is reserved for Vim Normal mode.
- The main CodeMirror textbox has a dynamic accessible name such as
  `Markdown editor — Project brief.md` (or the active code-language equivalent). Independently, the
  browser and native window use the active document-first title `Project brief.md — Figaro`.
- CodeMirror's official language registry is vendored locally. Recognised code files use their
  syntax parser, a monospace unwrapped layout, normal CodeMirror completion/folding behavior,
  theme-aware indentation guides, and no Markdown live-preview widgets. The vault-persistent global
  **Tab Size** setting defaults to four spaces and accepts whole values from 2 through 8. The root
  Markdown and code editor, Tab/Shift+Tab, Vim `>`, indentation guides, revealed and rendered fenced
  code, the focused Mermaid source editor, rendered GFM table source, and Raw Text Preview all
  consume that same value. Changing it reconfigures live editors without rewriting existing
  whitespace; PDF Preview and generated PDFs remain document/style controlled. Vim mode, tabs,
  cursor restoration, autosave, conflict handling, and history otherwise work the same way as for
  notes.
- **Typed block guides and folding**: gutter labels use the editor's normal monospace text size and
  identify only top-level headings, fenced code blocks, tables, and standalone image lines,
  including an image line within a multi-line Markdown Paragraph node. Headings use `h1`–`h6`; a
  fence uses its bounded, normalized first language token such as `yaml`, or `code` when it has no
  type; tables use `table`; ordinary images use `image`; editable images use `drawio` or `excalidraw`. Hovered
  guides and their secondary actions stay continuously visible while typing elsewhere in the note,
  including edits that shift their source positions. Leaving the block and its approach lane
  restores the quiet state unless the caret, keyboard focus, or a fold still requires the controls.
  Expanded guides are transparent and non-hit-testable at rest. A quick theme-token fade reveals a
  complete non-heading stack when the pointer is anywhere over its rendered block or uninterrupted
  approach corridor to the 42px left rail, when the caret is in that source range, or when keyboard
  focus reaches the control. Heading guides use only caret, focus, or narrow rail proximity so a
  long section does not keep its label visible. A folded guide remains visible and operable until
  expanded. The left rail is right-aligned just outside the centered writing column. When edits or
  background parsing change its label width, the gutter reservation must match the installed labels
  before the next paint; the centered text must not jump and then recover on refocus or a later
  measurement. Focus changes must also preserve Activity dates and Pure/typewriter layout classes.
  Mermaid, Draw.io, and Excalidraw use a fold/`editor` stack, sized images use `image`/`original size`, tables
  use `table`/`editor`/`chart`/`delete`, and managed Vega-Lite charts use
  `vega-lite`/`editor`/`table`; each secondary action sits beneath its fold control with the same
  shared typography and remains outside the writing surface. **original size** is disabled when no
  authored image size exists and otherwise removes only the trailing hint. A diagram `editor` resolves
  the current note's safe destination, opens the existing editable SVG without file-tree navigation,
  and uses the normal create/open workflow if the target is absent. Table `chart` opens the
  reversible Chart Editor; Vega-Lite `editor` reopens a managed chart and `table` restores its
  embedded original table after confirmation. A hidden spacer reserves the longest label needed by
  the parsed document, including image actions and labels inside folded headings, rather than always
  reserving a hypothetical 16-character fence. Folding or scrolling cannot shrink that reservation;
  document edits and newly parsed blocks may update it. If the ordinary margin cannot hold it, the
  pure layout plan reserves the missing space as left content padding: complete controls stay inside
  the editor and outside text at narrow widths and increased scale. Hover/focus never resize that
  lane; disabling guides clears it. Every guide aligns with the top of its source line or rendered
  block. Frontmatter, prose, lists, quotes, math, HTML, rules, and indented code have no guide.
  Clicking a fence, table, or image guide makes its rendered preview yield to a native CodeMirror
  fold row; expanding restores the code, diagram, table, or image preview according to the cursor's
  normal source-reveal state. Clicking a heading guide folds everything after it through the last
  block before the next peer or ancestor, so descendants stay inside their parent. Each pointer
  activation preserves the guide's exact viewport position; when collapsing content near the
  document end would clamp scrolling, Figaro adds only enough temporary trailing space to keep the
  same guide under the pointer for an immediate reverse click. Fold state changes only the editor
  view: saved Markdown, Raw Text Preview, and PDFs are unchanged, and heading-shaped fenced content
  is never promoted to a heading guide.

#### 4.1.2 Keyboard input, diagnostics, and offline spelling

- **Document boundaries**: vertical movement and viewport scrolling clamp at the first and last
  document edges. Arrow Up/Down, Vim `j`/`k` (including visual-row mode), and wheel or trackpad
  input never wrap to the opposite end, and there is no setting that enables wraparound. Home, End,
  `gg`, and `G` remain explicit navigation commands. Home/document-start and Vim `gg` keep a leading
  Properties replacement rendered; a following Arrow Up / Vim `k` is the deliberate request to
  reveal its raw YAML.
- **Windows keyboard layouts**: Figaro delegates printable text and dead-key composition to WebView2
  and CodeMirror in regular editing and Vim Insert mode. It does not infer characters from Spanish
  physical key codes, prevent native dead-key events, synthesize fallback accents, or rewrite
  composition transactions. Figaro registers no native key bindings, so the Wails v3 Windows host
  leaves AltGr's Ctrl+Right-Alt chords with WebView2. An ordinary backtick therefore inserts one character without a Space sequence, three
  ordinary backticks create a Markdown fence, and the native `AltGr+4` sequence can remain pending
  for a following character such as `a` → `ã`.
- **Markdown diagnostics**: after a short typing pause, Markdown notes locally mark unclosed leading
  frontmatter and fenced code, skipped heading levels, trailing whitespace other than the
  intentional two-space hard break, and Mermaid parser failures inside complete `mermaid` fences.
  Mermaid locations map back to the exact raw Markdown range and become visible when that source is
  revealed; an empty invalid body falls back to its `mermaid` language label. The persistent
  **Settings → Markdown diagnostics → Show Markdown lint** preference is enabled by default and
  removes or restores all of these local marks; it never changes source. Hovering a marker shows a
  themed, actionable explanation; F8 moves to the next diagnostic. Diagnostics never rewrite source,
  lint ordinary code-fence/frontmatter contents as prose, or replace the separate vault-wide health
  scan.
- **Offline spelling**: the spelling checks in per-document **Proofreading** and **Analysis
  language** are the controls for enabling spellchecking and choosing its language. Settings manages
  the vault’s personal dictionary; Properties exposes no spelling controls. English US, English UK,
  and Spanish use bundled Hunspell dictionaries plus this vault’s accepted personal words. Words from
  the vault’s Markdown note titles and saved tags are also accepted in memory (at most 5,000; chunks
  with digits, words under three letters and reviewed typos are skipped) and never written to the
  personal dictionary. English recognition adds regular plurals, un-/re-/multi-/-able derivations of
  known words and accent folding. Suggestions offer only the capitalised form for a dictionary proper
  noun (“friday” → “Friday”), reviewed splits for missing spaces (“alot” → “a lot”), and no
  different-word guess for a capitalised word that does not start a sentence (a likely name). Legacy
  `spellcheck` and `writing-language` YAML and old global settings remain untouched but have no
  effect. Unknown-word findings use the shared writing marks (the continuous correction line), hover Apply/Ignore/Add to
  dictionary, and the same keyboard/mouse/drag contract as other lenses. Frontmatter (including
  unfinished YAML), fenced/inline/indented code, URLs, email, explicit link-reference
  identifiers/definitions, footnote markers (including unresolved ones), and link destinations are
  excluded using the bundled Markdown parser. Explicit reference labels remain eligible. Defined
  shortcut/collapsed link and image labels receive advisory hints without Apply because their text
  also identifies the reference; the resolver protects those keys from all prose fixes. English
  US/UK accept valid terminal-apostrophe possessives and preserve the exact apostrophe/suffix when
  correcting a misspelled stem; this English policy is not applied to Spanish. A hyphenated compound
  is accepted when every component is recognized by the active dictionary. A word of two to five
  capitals is an acronym and not a spelling finding; longer all-caps prose is checked. Ordinary capitalized words get case-matched
  alternatives, while uncertain mixed-case and name-only guesses remain conservative. Equivalent
  Unicode accents use NFC lookup keys without rewriting source. Shared technical masking protects
  explicit paths, recognized filename extensions, identifiers, URLs and email; ambiguous
  slash/dot-separated prose remains eligible. Right-click offers at most five local
  dictionary-validated alternatives; dictionary membership alone does not establish the intended
  meaning; ambiguous short typos can have no safe replacement. Applying changes one word with Undo.
  Disabling Proofreading disables its spelling marks and right-click spelling actions without
  changing source.

#### 4.1.3 Frontmatter and Properties

- **Frontmatter / Properties**: a complete leading YAML frontmatter block is rendered as a compact
  Properties row on the same borderless `--hover-bg` tonal surface, 8px corners, and zero elevation
  used by rendered code; its metadata has no separate pill surfaces, and keyboard focus restores an
  explicit accent halo. Its left-edge disclosure arrow rotates 90° when expanded, remains in the
  same viewport position by reserving a stable editor scrollbar gutter, and collapses the panel from
  that same control; there is no separate close button. The expanded structured panel persists that
  same surface, radius, and borderless treatment while individual fields and internal section
  dividers retain their structural boundaries. Independent boolean fields use the approved
  theme-aware checkbox with deliberate rest, checked, hover, focus, and disabled states. It offers
  PDF-layout controls for cover page, contents depth, physical page numbers, and a vault-relative
  print stylesheet; Raw Text/PDF preview commands remain in the editor context menu, with PDF
  Preview also available from Properties, and are deliberately absent from the file-tree menu.
  Picker listboxes may extend beyond the card, but their full visible surface remains above the
  following editor lines: hovering an exposed option keeps the picker focused and expanded, and
  clicking it updates the property without moving the document selection. Enabling a cover also
  exposes title, subtitle, author, and date fields. Other YAML remains visible as quiet inline
  metadata and **Add property** opens the source editor with completion; **Edit YAML** always
  exposes the original portable frontmatter. Notes without frontmatter get a subtle **Add
  properties** affordance above the editor; expanding it inserts the YAML skeleton with the first H1
  as `title`, the OS username as `author`, today's local date, an empty-string `subtitle`, and the
  PDF defaults `cover-page: false`, `toc-depth: 0`, and `page-numbers: false`, then immediately
  shows the structured panel without moving the cursor into raw YAML. Home/document-start
  navigation, Vim `gg`, programmatic selection, mouse placement, and drag selection keep Properties
  rendered; only deliberate upward entry with Arrow Up or Vim `k` reveals raw source automatically,
  and moving out collapses it again. Custom PDF CSS is opt-in: **Create starter** proposes `pdf.css`
  beside the active note, copies the bundled comprehensive example only after confirmation, selects
  it, refreshes the tree, and opens it. Once a stylesheet is selected, **Upgrade copy** proposes a
  separate `-v2.css` path, copies the current starter, appends every original rule as a final
  override, selects the new path, and leaves both the source and any existing target untouched. The
  bundled starter declares `figaro-pdf-starter-version: N` in its leading comment; when the selected
  stylesheet's leading comment already declares the current version, **Upgrade copy** stays visible
  but disabled with an explanation, and the backend also refuses the upgrade. Files without that
  marker, or with an older version, remain upgradable. Startup and export never create stylesheets.
  The panel makes targeted scalar edits only, preserving unrelated YAML and comments. Completion in
  YAML suggests `title`, `subtitle`, `author`, `date`, `aliases`, `tags`, `description`, `created`,
  `updated`, `status`, `cover-page`, `toc-depth`, `page-numbers`, and `print-stylesheet`; it also
  offers status and vault-relative CSS-path values.
- **Frontmatter source action**: expanded Properties renders **Edit YAML** with the approved quiet
  button variant and a 14px `FileCode2` glyph. Its resting border and surface are transparent and
  its label uses `--text-muted`; hover or keyboard focus uses `--active-bg`, restores normal text
  color, and retains the shared focus halo. Activating either the icon or label exposes the same
  original portable frontmatter.
- **Properties-only notes**: a note that contains only Properties keeps a body line to type on.
  Text typed or pasted at its end starts the body on a new line and never extends the closing
  `---`. [The live-preview contract](LIVEPREVIEW.md#vertical-motion-carets-and-properties) owns the
  mechanics.

#### 4.1.4 Raw text and PDF preview

- **Raw text preview**: **Preview Raw Text** opens the exact Markdown source from the editor context
  menu in the right pane. It refreshes from the active/dirty note snapshot and saved source updates,
  preserves frontmatter, HTML, fences, whitespace, and delimiters, and uses `textContent` rather
  than rendering source as markup. While its source note remains active, the raw pane follows the
  main editor's matching source offset at a shared viewport marker; scroll events are coalesced to a
  short bounded interval so rendered blocks and differing line wrapping do not produce jitter.
  Scrolling the raw pane itself does not move the editor, and the next main-editor scroll resumes
  following. **Copy to Clipboard** copies the complete current in-memory Markdown snapshot—not a DOM
  selection—and announces success or failure without moving focus. Empty documents disable the
  action. Closing it or opening History, Document outline, PDF Preview, or Writing lenses releases
  the same right pane and its editor scroll listener.
- **PDF preview and export**: **Preview PDF** opens an isolated live preview in the right pane. It
  uses the same printable document structure as the export, waits briefly after Markdown or selected
  CSS edits to avoid flicker, and refreshes external saved CSS when the file tree updates. Each
  newer input invalidates active diagram/print work immediately; Figaro keeps only the latest queued
  snapshot and never sends a stale result into the preview bridge. Fenced code is passed through the
  bundled local highlighter after Markdown parsing: supported typed fences retain their
  language-aware token colors, untyped fences may use automatic detection, and unsupported languages
  remain escaped source. The resulting `.figaro-print-code` and highlight.js-compatible token
  classes are shared by PDF Preview and final export and remain overrideable by later custom print
  CSS. A code-icon helper opens **Figaro PDF style reference**, which derives the exact classes and
  IDs from the current preview, displays its generated body HTML, and can copy that HTML. Its
  splitter has the shared 220 px pane minimum and otherwise grows dynamically while preserving a 400
  px editor floor. If the current workspace cannot fit both minima, the same right pane overlays the
  trailing editor edge at a bounded width: the editor keeps its complete layout width, also while
  the pane opens or closes, at least 180 px remains visibly exposed at normal compact-window sizes,
  and widening the window docks the pane again. The pane may keep growing, but the centered paper surface is capped to the last supported
  `@page size` declaration. Preview geometry supports named A3/A4/A5, B5, Letter, Legal,
  Ledger/Tabloid, and Executive paper, portrait/landscape orientation, and one- or two-length
  explicit sizes, with A4 as fallback. A final preview-only geometry rule prevents user `body` width
  overrides from stretching the paper while leaving print colors and typography in the normal
  cascade. Below 560 px of remaining editor width, CodeMirror content padding contracts from 24 px
  to 12 px. Its **Generate PDF** action saves dirty preview buffers, then renders Markdown into an
  interactive PDF with a detected local browser engine. Figaro tries Chrome/Chromium-family engines
  before Edge, and uses Safari/WebKit on macOS if needed; Chromium candidates must complete a real
  isolated CDP startup and `Browser.getVersion` request. It aborts with an installable-browser error
  if no viable engine is present instead of generating a PDF with dead links. Export writes
  `<note>.pdf` beside the Markdown file, safely replacing a previous export, and opens it in the
  default PDF viewer. A Chromium-family export loads images, fonts, and stylesheets only from the
  vault and its own export workspace, judged by each file's real location after symbolic links are
  followed; nothing is loaded from the network. An image whose path starts with `/` is read from
  the vault root, as in the editor. A file elsewhere on disk is left out, the PDF is
  still written, and a **Some files were left out of the PDF** message names the first few. A
  browser that cannot enforce this fails the export instead of printing unconfined. The Safari
  path is unchanged: it keeps WebKit's own read access to the vault folder and reports no left-out
  files. A scalar frontmatter property, `print-stylesheet: path/to/print.css`, selects
  a vault-local CSS file relative to the note and takes precedence over a sibling `_print.css`;
  omitting it keeps the built-in style. `cover-page: true` generates a title page using `title`,
  `subtitle`/`description`, `author`, and `date`/`created`; `toc-depth: 0` disables the table of
  contents, while 1–6 includes headings through that Markdown level. `page-numbers: true` requires
  Chromium 131 or newer, prints the physical page counter in the bottom-center margin, hides the
  counter on an optional cover while still counting that cover as page 1, and adds matching physical
  destination pages to every generated contents entry. A numbered contents export renders
  provisionally and finally through one already-running browser session, verifies that the inserted
  values did not change pagination, and replaces the prior PDF only with the verified result; a
  numbered document without contents and every legacy document stay single-pass. Safari and older
  Chromium return an explicit unsupported-engine error. Generated cover and table-of-contents
  sections automatically end with a page break. A body thematic-break token written specifically as
  a standalone `---` also gains the invisible authored-page-break class in PDF Preview and export;
  leading frontmatter delimiters are stripped first, Setext underlines remain headings, and `***` /
  `___` remain ordinary visible thematic rules. The editor continues to render all three
  thematic-break spellings as normal horizontal separators. The print DOM has stable cover,
  table-of-contents, numbered-contents, document-body, code-token, task, diagram, and footnote
  classes documented in `docs/PDF_STYLING.md`; body headings are separate from the cover and
  table-of-contents titles. Repeated running page headers and arbitrary footers are not supported
  beyond the opt-in page counter. Footnote references render as numbered internal links to a final
  Footnotes section, with return links for repeated references. Frontmatter itself is not printed.
- **PDF preview performance**: Printable Markdown parsing runs in a module worker when supported,
  leaving CodeMirror's input/layout path free while a preview is open. Callout/TOC decoration,
  fenced-code highlighting, and DOM-dependent Mermaid/Vega conversion remain in the document
  pipeline; webviews without module-worker support safely use the established in-thread renderer.
- **PDF preview isolation**: The right-pane preview is a fixed sandboxed frame with a validated
  message bridge, not a parent-controlled `srcdoc` document. The frame owns anchor interception and
  reports web, vault, fragment, and scroll actions to the application; the application never reads
  the sandboxed frame DOM. Printable block elements (including display math) carry body-relative
  source-line ranges, and both panes exchange a continuous source position crossing a shared 30%
  viewport marker; whole-document progress remains only the fallback for an unmapped region. The
  editor measures from CodeMirror's document top (excluding content padding) and spreads a
  multi-line rendered block (table, diagram, math) across its whole line range by pixel fraction.
  The frame builds a monotonic source-to-pixel breakpoint map from leaf anchors once per layout
  (render, resize, image or font load), interpolates between and inside blocks, excludes blocks
  rendered out of source order such as footnotes, and answers each scroll by binary search.
  Table-merge metadata lines render as blank lines so anchors keep the editor's line numbers. Only
  the pane the reader is scrolling drives: for 300 ms after one pane moves the other, the follower's
  own scroll events (CodeMirror height corrections, late image loads) are not sent back unless the
  reader touches that pane. Programmatic frame reports are explicitly marked and skip the source
  lookup, so a real reader scroll always wins. A re-render restores the editor's source position
  rather than a whole-document percentage. During splitter resizing the parent sends
  `set-scroll-sync-paused`, both scroll directions and frame pointer interaction remain quiet, and
  80 ms after release one editor-to-preview alignment restores source-level synchronization. This
  preserves user `html`/`body` print styling while preventing a clicked link from replacing the
  preview with an external or filesystem document. See `ARCHITECTURE.md` for the protocol and
  security rationale.

#### 4.1.5 Live preview and rendered-block stability

- **Live preview**: Block formatting markers (`#`, list and quote markers) reveal on selected lines.
  Inline emphasis, strikethrough and code delimiters reveal when the selection overlaps the
  delimiter, including its boundary. Links and block previews use their own source ranges to reveal
  editable Markdown. Bullet points render as styled bullets. Task checkboxes (`- [ ]` / `- [x]`)
  render as interactive HTML checkboxes that toggle on click. Links render as clickable widgets.
  Unaffected preview state is retained during ordinary cursor movement, and interactive decorations
  are limited to the visible editor region so large notes remain responsive. Lists, tasks,
  blockquotes, ordinary links and reference links cache visible source descriptors; selection
  changes patch only lines or links whose source visibility changes. List/quote indentation reuses
  measured prefixes until typography, source or tab-size changes require a refresh. Revealed list
  and quote markers use the body font measured for their hanging indent; quotes are measured in
  italic. Writing hints index findings by source range and retain unchanged mounted label plans;
  cursor movement does not scan offscreen findings. A tab switch removes Markdown presentation
  before replacing the source, never reconfigures or rescans the outgoing note, and restores only
  the incoming feature stages its source can use before attaching dormant authoring helpers. With
  the opt-in Vim rendered-block motion, Normal `j`/Down and `k`/Up deliberately place the cursor
  inside an adjacent block to reveal its source; the same vertical pairs always extend a Visual
  selection into adjacent fenced source. GFM tables use the same source-range reveal as
  Mermaid-style block previews, with no nested cell editor. Live content observers receive the
  latest typing frame, while word statistics settle after a short typing pause; save and tab-switch
  snapshots stay immediate.
- **Stable rendered-block footprints**: in the editor only, Vega and ordinary Vega-Lite fences,
  ordinary fenced code, multi-line display math, and GFM tables reserve the visual height of their
  Markdown source, including wrapped rows at the current editor width. A Mermaid fence reserves at
  least its source lines and grows to fit its drawing, which appears at its printable size; revealed
  Mermaid source keeps that box's height. Entering or leaving source therefore keeps following text
  fixed. A Figaro-managed table-backed Vega-Lite chart instead reserves its authored chart height
  plus chrome: its compact JSON lines stay unwrapped while revealed and the opener receives the
  remaining placeholder height, so following text stays fixed without allowing JSON wrapping to
  enlarge the chart. Vega SVGs and KaTeX display output scale down—but never up—to fit; managed
  charts fill the available width and remain vertically centered. Code retains normal readable text
  and scrolls within the reserved height when taller. Native code/table scrollbar presses stay
  inside their preview and do not move the root caret. Vertical wheel/touch scrolling is
  preview-first while that preview can move, then chains normally to CodeMirror at its top or
  bottom; a horizontal-only preview passes vertical input directly to the document. Rendered code
  uses a tonal, borderless surface with 8px rounded corners and line numbers without a vertical
  separator; its copy control fades in only while the block is hovered or keyboard-focused. Rendered
  tables retain their grid because it communicates row/column structure, use a slightly smaller 90%
  font, a compact 1.4 line height, and reduced surface/cell padding while retaining the full
  writing-column width; grids that remain larger than the slot scroll inside their single visual
  surface. Loading and recoverable diagram errors stay inside the same slot. Unchanged
  wrapped-source measurements survive replacement mounts under a bounded per-editor cache. Prepared
  diagrams retain their SVG nodes and unique local references, returning before paint when render
  inputs still match. Prepared Mermaid waits through held-key bursts; active composition defers both
  renderers. New or invalidated renders wait for typing, text composition, and scrolling to become
  quiet and an idle slot. Inline math, frontmatter/Properties, links, tasks/checkboxes, and all
  other inline replacements deliberately retain their existing intrinsic behavior. Successfully
  loaded images use the separate authored-geometry and source-placeholder contract below rather than
  joining this generalized policy. A loading image, missing image, or missing-diagram Create/Open
  action is the narrow exception: its themed placeholder stays at one source-line height so
  revealing the raw image syntax does not move following content. Raw Text Preview keeps its own
  natural source layout and aligns through source offsets rather than inheriting footprint geometry;
  PDF Preview and generated PDFs retain their independent layout, with authored image and chart
  geometry carried through their printable representations.
- **Prepared preview content**: code, math, and table previews retain completed rendered content
  across source reveal and viewport removal, each with at most 32 entries and 4 MiB estimated
  source/DOM data per editor. Loaded images retain at most 16 elements and 32 MiB including an
  estimated four bytes per decoded pixel. New wrappers keep copy, cell selection, image resize, and
  source positions current. Source/render changes invalidate reuse; tables with embedded images or
  math errors stay on the fresh path. Image activation generations preserve Draw.io updates and file
  deletion. Cancelled image mounts return transferred content but discard late loader/inspection
  output. Content reattachment preserves first-paint geometry; it does not preload the entire
  document or change diagram scheduling.

- **Hex colors**: standalone CSS hex tokens in the 3-, 4-, 6-, or 8-digit forms render with a
  theme-aware inline swatch and native color picker in Markdown and supported source files. Picker
  changes replace only the token, preserving an existing alpha channel. The raw token remains plain
  text in Markdown, PDF preview, and export.
- **Printable diagrams**: Mermaid, Vega, and Vega-Lite fences are rendered to inline SVG before the
  print document reaches the native dialog. If a renderer is unavailable, a diagram is invalid,
  Mermaid source exceeds 50,000 characters, or Mermaid YAML frontmatter uses an ordered-map tag, the
  source fence stays visible rather than being dropped. The Mermaid size and ordered-map checks run
  before the vendored YAML parser for both live and printable rendering.

#### 4.1.6 Editor gutters, sticky headings, and outline

- **Editor gutters**: a persistent Settings toggle adds cursor-relative CodeMirror line numbers and
  active-line gutter highlighting to Markdown and source files. The primary cursor line has no
  label; each other logical line shows its distance above or below that line (`1`, `2`, and so on).
  Primary logical-line changes or document edits redraw CodeMirror's rendered relative-number rows;
  horizontal motion on the same logical line leaves their labels intact. Gutter accessibility
  attributes are synchronized on relevant structural changes and written only when different. The
  setting is disabled by default. Independently, the enabled-by-default **Block guides and folding**
  setting controls Markdown's typed helper rail—including unfinished-task Kanban/Calendar
  actions—and unfolds every folded Markdown range when disabled; source-code regions keep their
  normal chevron folding. Turning block guides back on immediately restores their lane beside the
  text. Installed gutter widths are reserved before calculating positions, so adding or removing a
  gutter does not leave controls misaligned with the centered writing column. Bracket matching,
  undo/redo history, and autocompletion remain always available.
- Opening or closing Document Outline continuously remeasures CodeMirror only
  for the right pane's bounded width transition. The left block-control rail
  follows the centered writing-column edge throughout the animation, then
  measurement stops after three stable frames. Mermaid's `mermaid`/`editor`
  and table's `table`/`delete` stacks remain in that rail while its measured
  margin can contain them. If the text action would enter the sidebar, the
  table's `delete` control moves above its grid until the margin returns.
- **Sticky headings and Document outline**: the enabled-by-default sticky hierarchy shows every
  scrolled-out active ancestor in a flat strip spanning the full editor width and reserves exactly
  its height as CodeMirror scroll margin. Sticky heading titles use the same active editor size as
  normal text, while their compact `h1`–`h6` marker remains secondary metadata. Each ancestor enters
  separately when its source row crosses beneath the currently visible stack; scroll timing follows
  the visible editor edge rather than CodeMirror's batched virtual-viewport boundary. The passive
  scroll observer schedules one keyed CodeMirror read/write measurement at a time, reuses the cached
  heading model, and changes the sticky DOM only when the hierarchy changes. The strip is flush with
  the editor edges rather than a floating card; each full-width typed row navigates to its source
  heading. A separate enabled-by-default nested-list launcher remains near the editor's top-right
  beneath the complete visible hierarchy, opens the source-position-based right-pane outline,
  remains visible and highlighted while that pane is open. On a Markdown note with no headings it
  retains that position in the approved disabled icon-button state using guarded `aria-disabled`;
  Tab exposes the same explanation as hover, and the first heading enables it without a tab reload.
  Keyboard activation focuses the current/first heading; mouse activation while typing preserves
  editor focus; close from the pane restores its launcher. Background refresh and pane replacement
  do not steal outside focus. Pure mode omits the launcher, breadcrumb, sticky stack, and its
  effective scroll margin for its complete lifetime; an outline pane that was already open is
  suppressed intact with the rest of the right pane and returns on exit. Both navigation surfaces
  otherwise support nested H1–H6 levels, ignore frontmatter and fenced-code lookalikes, and dispatch
  a normal CodeMirror selection when activated. The four Navigation settings—sticky headings, block
  guides and folding, document outline, and activity dates—persist in the vault settings
  independently. Activity dates start disabled; the other three start enabled.

#### 4.1.7 Rendered Markdown elements

- **Rendered GFM tables**: tables expose fold, editor, chart, and delete actions in a left-side
  helper stack. The delete action stays visually quiet until hover or keyboard focus applies the
  theme's destructive treatment. When the measured left margin cannot contain the stack, the writing
  area reserves the missing horizontal space, including compact PDF split views, instead of letting
  actions enter the sidebar or cover cells. Delete removes the complete table source in one normal
  history transaction, returns focus to the document editor, and is fully reversible with Undo. The
  table's measured root uses its source line count and the shared wrapped-source ruler. The denser
  full-width grid owns the only preview scrollbar: wheel/touch gestures over an overflowing grid
  move it until its boundary and then chain to the document, while presses in either scrollbar strip
  stop at the widget, preserve the root selection, and keep the preview mounted; a table without
  overflow lets wheel scrolling continue through the document immediately. Clicking actual header or
  data-cell content retains the normal source-reveal path.
- Inline rendering of hashtags and Markdown links with distinct styling.
- **Fenced code blocks**: triple-backtick blocks with an optional language tag render as monospace,
  syntax-highlighted numbered code on a borderless tonal surface with 8px rounded corners. Line
  numbers have no separator rule, and the borderless copy control fades in on block hover or
  keyboard focus. The inactive preview hides its opening/closing backticks and language tag; placing
  the cursor inside restores the complete editable Markdown source. The opening fence, body, and
  closing fence still determine a fixed editor footprint, and excess preview content scrolls rather
  than shrinking text. Native scrollbar presses are captured before the source-reveal handler
  without cancelling the browser's scroll action. Normal overscroll chaining lets continued vertical
  wheel input resume document scrolling at the preview boundary.
- **Blockquotes**: `>` lines render with a themed left border and italic styling. Wrapped
  continuation rows align beneath the first quoted body character in both active raw-marker and
  passive live-preview states without changing source. Pressing Enter at the end of an otherwise
  empty quote removes one `>` level immediately; a nested quote steps outward one level and an outer
  quote becomes an ordinary blank line.
- **Lists**: wrapped bullet and ordered-list rows use a hanging indent so every continuation row
  begins beneath the item body, in both raw editing and rendered-marker states. Pressing Enter on an
  empty second item exits the list in one press; normal nested-list continuation and Tab/Shift+Tab
  indentation remain intact.
- **Horizontal rules**: `---`, `***`, or `___` render as a full-width separator line via
  `Decoration.line` with active-line cursor reveal. This is the editor contract; only PDF
  Preview/export reinterpret a standalone `---` thematic-break token as a page break.
- **Strikethrough**: `~~text~~` renders with a line-through style.
- **Conventional inline formatting**: Ctrl/Cmd+B toggles `**bold**`,
  Ctrl/Cmd+I toggles `*italic*`, Ctrl/Cmd+K wraps selected prose as a Markdown
  link and places the caret in its destination, Ctrl/Cmd+Shift+X toggles
  `~~strikethrough~~`, and Ctrl/Cmd plus backtick toggles portable inline code.
  Empty selections insert matching source delimiters, selected text remains
  selected after marker formats, an already surrounded selection unwraps, and
  each command is one undoable CodeMirror transaction. The application-level
  sidebar toggle is Ctrl/Cmd+Shift+B so it cannot intercept Bold.
- **Highlight**: `==text==` renders with a warm amber background highlight.
- **Footnotes**: `[^1]` references render as superscript accent-colored links. Clicking a reference
  selects its matching definition; clicking the definition returns to the exact initiating
  reference, falling back to the first matching reference when there is no recorded journey.
  Clicking an unresolved reference inserts `[^1]: ` immediately after the complete source paragraph
  as one undoable edit, preserves at least one blank line on each side, focuses the editor after the
  trailing space, and keeps all navigation inside the active note. A later click finds that new
  definition rather than inserting a duplicate. A `[^…]` that is literal text — inside code, raw
  HTML, a URL, or Properties, such as a regular expression's negated class — is not a footnote and
  a click on it changes nothing.
- **Callouts**: `> [!note]`, `> [!warning]`, `> [!info]`, `> [!tip]`, `> [!danger]`, `> [!example]`
  blocks render with colored left borders and tinted backgrounds matching the callout type (via
  `--callout-*-color` variables).

#### 4.1.8 Images and smart paste

- **Resizable images**: the Obsidian-style trailing alt-text hint in
  `![Portrait|320x180](portrait.jpg)` is an intentional Figaro extension—not CommonMark or GFM—and
  authors exact rendered pixel geometry while keeping `Portrait` as the HTML alt text. Figaro hides
  the hint with the rest of the image source until the cursor enters it, and translates the hint to
  standard `<img width="320" height="180" style="width:320px;height:180px">` geometry in PDF Preview
  and generated PDFs. Hover or keyboard focus exposes three themed dot controls with 28px hit areas
  and shared tooltips: the right control changes only width, the bottom control changes only height,
  and the bottom-right control preserves the current aspect ratio. Pointer capture keeps the image
  rendered throughout the drag; all dot tooltips stay suppressed after release until the pointer
  leaves and enters a control again; and a centered `W × H` readout is visible only during the
  gesture. Pointer moves update the mounted frame and readout without changing Markdown. Pointer
  release writes changed final geometry once as one `image.resize` transaction and therefore one
  Undo/Redo item; release without movement writes nothing; pointer cancellation restores the
  starting frame geometry without a transaction; a later completed drag creates a separate item.
  Width and proportional gestures stop at the writing surface's right edge, proportional also stops
  at the editor's bottom edge, and height-only resizing stops at ten times intrinsic height.
  Clicking the image body retains source reveal while clicking a handle never reveals it. Revealed
  source receives a themed placeholder matching the current rendered width and height, so following
  text repositions only when image geometry changes. A standalone image has an `image` fold guide
  and an **original size** secondary action that removes the hint and restores intrinsic geometry
  without revealing the source. Folding suppresses both the rendered widget and source-height
  placeholder so only the compact native fold row remains; expansion restores the authored geometry.
- **Images**: `![alt](src)` renders inline images via Figaro's source-preserving image field.
  Loading and missing-image feedback uses the current theme's panel, muted-text, border, and danger
  tokens rather than library palette literals, disables its spinner under reduced motion, and
  occupies exactly one source-line footprint. PDF Preview resolves every safe note-relative or
  vault-root local source to an explicit encoded `/vault/…` URL before sending the printable
  document into its opaque-origin sandbox; remote, data, and blob sources remain unchanged, and
  authored dimensions remain intact. When a local `.drawio.svg` or `.excalidraw.svg` fails to
  render, Figaro reads the
  exact vault target: valid saved SVG becomes a direct data-backed image preview so an earlier
  blank-file or cached failed request cannot suppress it; an absent file uses the approved accent
  **Create Draw.io diagram** or **Create Excalidraw drawing** action; and an existing empty or
  otherwise non-renderable file uses **Open Draw.io diagram** or **Open Excalidraw drawing**.
  Activation resolves relative destinations from the note and
  leading-slash destinations from the vault root, rejects remote, fragmented, malformed, or
  vault-escaping targets, creates an empty file without changing the Markdown, immediately activates
  the normal Draw.io or Excalidraw tab, and refreshes the tree in the background so vault discovery cannot gate
  editing. A successful mounted Create action always becomes Open; closing a blank unchanged diagram
  therefore restores a ready action rather than **Creating diagram…**, while returning after a save
  restores the preview. Each file activation creates a new local preview URL; ordinary
  source/preview returns reuse the loaded image while its activation remains current. Successful
  file-tree deletion announces the removed path before discovery refresh, immediately remounting the
  active note's images so a deleted diagram SVG becomes Create instead of surviving from cache.
  Creation failure restores Create and shows a themed error dialog; an inspection failure shows a
  themed error; ordinary missing images retain their source-reveal behavior. `@drawio` prompts with
  `diagram1`, normalizes a stem or `.svg`/`.drawio` suffix to `.drawio.svg`, creates that asset
  beside the active Markdown note, inserts an explicit same-directory image reference, and opens the
  Draw.io tab; `@excalidraw` does the same with `drawing1`, `.excalidraw.svg`, and the Excalidraw
  tab. Cancelling or creation failure leaves the token untouched; a stale token leaves the
  successfully created asset in the vault without inserting a reference or opening it. Pasting a
  raster image from the system clipboard into an open Markdown note writes `image1.<ext>`,
  `image2.<ext>`, and so on beside that note, inserts note-relative Markdown such as
  `![Image1](image1.png)`, refreshes the file tree, and displays the new asset immediately. The
  backend detects the actual PNG, JPEG, GIF, WebP, BMP, or ICO bytes, limits clipboard images to 25
  MB, and never overwrites an existing numbered image. A failed write leaves the editor selection
  and document unchanged.
- **Smart URL paste**: pasting a URL over selected plain Markdown prose creates
  `[selected prose](URL)` rather than replacing the label. The same behavior applies to native
  keyboard paste, Vim Visual `p`/`P`, and the editor's mouse/keyboard Paste menu; existing link/code
  selections and named Vim registers keep their normal paste paths.
- **Smart rich paste**: ordinary paste converts demonstrably semantic external HTML into portable
  Markdown for headings, emphasis, strikethrough, highlights, links, lists, blockquotes, tasks,
  fenced code, horizontal rules, and rectangular tables. Presentation-only wrappers and existing
  Figaro source stay exact. Ctrl/Cmd+Shift+V always inserts the clipboard's plain-text
  representation. Frontmatter, code, Mermaid/source, HTML, links, URLs, images, escapes, and
  entities remain literal; revealed table source accepts inline rich content but rejects block
  conversion. A validated spreadsheet table takes precedence over the image representation that
  Excel may advertise for the same cells; an ordinary clipboard image and URL-over-selection still
  take precedence over general rich conversion. Table conversion orders Excel/LibreOffice-style HTML
  tables before explicit TSV and explicit CSV; CSV dialect detection considers comma and semicolon
  delimiters only outside quoted cells. Untyped text must form at least three rows with the same
  two-or-more-column rectangular shape before it is claimed as tab, pipe, comma, or semicolon data.
  Keyboard paste, Vim Visual replacement, and the editor Paste menu share the same policy and one
  undo transaction.

#### 4.1.9 Tables, structured editors, ordered lists, and math

- **Tables**: CodeMirror's Markdown language parser provides GFM table syntax awareness. When the
  cursor is outside a table, `liveMarkdownTablePlugin.js` replaces its source range with a read-only
  semantic `.cm-live-table` rendered by the canonical Markdown-It adapter; when the cursor enters,
  the exact rectangular Markdown source is revealed for ordinary CodeMirror editing. Its rounded
  tonal surface has no outer stroke, while the cell grid retains the table's structural boundaries.
  A primary click in a rendered header or data cell maps its recorded source row/column through the
  byte-preserving table parser, reveals the source, and places the caret at the first authored
  content position after that cell's leading whitespace; a drag starting there extends the normal
  root-editor selection. Scrollbar presses and scroll gestures remain owned by the preview while it
  can move, then overscroll chains to the document at its boundary. The ordinary editor right-click
  menu has no table-specific structural section. The table guide instead stacks **table**,
  **editor**, **chart**, and **delete**: fold/expand, open the focused grid editor, open the
  reversible Vega-Lite Chart Editor, or remove the complete table and adjacent Figaro merge metadata
  as one root transaction. In the modal, a normal cell click or unmodified drag retains native
  textarea caret/text-selection behavior and never announces a cell selection. Holding Shift while
  clicking or dragging across cells, or pressing Alt+Shift+Arrow, creates a contiguous rectangular
  range; Shift-click extends the current anchor, while Shift-drag starts at the cell under the
  initial press. Only a body range containing at least two unmerged cells enables **Merge**, and
  **Split** enables only when the focus/selection stays in one merged cell. Merging combines
  non-empty cell content in reading order with `<br>` markers. An in-memory cache restores exact
  pre-merge cell values if Split occurs before the modal closes; after reopening, Split retains the
  combined anchor text and clears covered cells. Header cells use a theme-derived tint. Labelled
  icons divide the toolbar into an editing row for History, Cells, Align, and View and a structural
  row for Rows, Columns, and the adjacent theme-tinted Delete Row/Delete Column actions. Each group is
  a labelled `role="group"`, and each structural button has a complete accessible name (**Insert row
  above**, **Delete column**) while keeping its short visible label. The grid shows each column's
  Markdown alignment; the approved segmented **Align** control (Default, Left, Center, Right) marks
  the focused column's alignment and rewrites only the delimiter cells of the focused column or
  selected columns, keeping their spacing and dash count, as one local Undo step. Add/delete row and
  column commands are contextual: the header and final column stay protected, insertion before/after
  a span shifts its coordinates, and an operation that cuts through or deletes part of a span is
  disabled until the span is split, with the reason exposed through the shared tooltip system.
  Wrapped cell editors auto-grow before using contained scrolling. Modal Undo/Redo owns only the
  temporary draft, **Show Markdown** exposes a hidden-by-default read-only source snapshot,
  **Apply** revalidates the original range and writes the entire session as one undoable CodeMirror
  transaction, then focuses the main editor for immediate Ctrl/Cmd+Z, and **Cancel** writes nothing;
  Escape is Cancel and asks for confirmation when the draft is dirty. Ctrl/Cmd+Enter applies from
  anywhere in the dialog, as in the Mermaid and Chart editors, and the footer shows that shortcut. Rectangular spans serialize as
  immediately adjacent `<!-- figaro:table-merge A2:C3 -->` metadata using visible-grid coordinates
  (header row 1), and the live/PDF renderers consume that comment without displaying it. Selecting
  delimited source and choosing **Convert selection to table…** still opens a preview for comma- or
  semicolon-separated CSV, TSV, or pipe-delimited rows and offers Auto, Tab, Comma, Semicolon, and
  Pipe choices; invalid input keeps **Convert** disabled. The shared renderer preserves inline GFM
  formatting and alignment, converts bare `<br>`/`<br/>` cell markers to real line breaks, preserves
  the existing anchored bare `^` vertical-rowspan convention, and applies editor-authored
  rectangular `rowspan`/`colspan` in live preview, PDF Preview, and generated PDFs.
- **Structured editor surfaces**: the Table, Mermaid, and Chart editor modal shells use shadow and
  layered theme surfaces rather than decorative outer borders. These three editors, and no generic
  application dialogs, compose the approved lower-right resize-handle variant; their pane layouts
  use the modal as a container so deliberate resizing triggers the same compact reflow as a narrow
  window. Pane frames, pane-heading rules, node-list frames, and redundant table-toolbar group
  dividers are likewise omitted where spacing and background already establish hierarchy. Mermaid
  and Chart fields, pickers, steppers, segmented choices, and low-emphasis contextual actions reuse
  Settings' approved quiet primitives. The standalone **Replace with template** and **JSON** actions
  and the Table toolbar instead reuse Settings' outlined compact button, with one vertical divider
  between Rows and Columns. Table cell grids, the Mermaid source gutter, focus indication,
  validation/errors, destructive states, and forced-colors boundaries remain explicit.
- **Ordered lists**: deleting a numeric list item's marker renumbers the surviving siblings in that
  ordered-list level, preserving the original first number and `.`/`)` delimiter. Nested ordered
  lists are independent. Text-only deletion never normalizes custom numbering, and marker deletion
  plus renumbering is one CodeMirror transaction and one Undo step.
- **Math**: `$inline$` and `$$block$$` LaTeX math renders via KaTeX (StateField-based plugin). Only
  multi-line display math participates in the stable source-footprint policy; inline math keeps its
  normal line metrics.

#### 4.1.10 Typing continuity, performance, search, and saving

- **Typing continuity**: ordinary prose edits map unchanged heading/list/blockquote positions
  without refreshing their presentation. Outline and task actions resolve current positions after
  edits. Buffer revisions capture immutable source immediately and convert to text only for a
  reader, including saves, open previews, paused word-count updates, and planning views. A hidden
  Kanban does no typing-triggered buffer scan; warm activation synchronously projects the latest
  unsaved tasks before displaying the existing board. Structural edits, parser progress, actual
  viewport movement, and typography/configuration changes retain conservative refreshes.
- **Editor update ownership**: remembered cursors remain synchronous in a store keyed by tab ID;
  buffer revisions remain in immutable tab records. Cursor updates publish one record without
  copying open tabs, and explicit session snapshots read the live store. Both have separate
  notifications from tab presentation. Cursor changes do not wake window-title, breadcrumb,
  navigation, metadata-storage or tab-rendering observers. Document observers declare their
  dependencies; writing and activity do not receive selection-only updates. Cursor restoration and
  delayed portable-session persistence remain unchanged.
- **Navigation work reuse**: image, table, math, diagram and code fields reuse parsed source during
  selection-only motion and patch only blocks whose reveal state changes. Proven prose edits inside
  unchanged parsed paragraphs, including formatted text, lists and blockquotes, map cached code,
  image, table and guide positions and existing decorations. Completed paragraphs can reuse previews
  within equally advanced partial trees. A separate parsed-block check scopes heading/code/table
  edits and safe soft Enter/Backspace to affected blocks. Uncertain syntax, changed surrounding
  structure and parser progress use normal invalidation. Unrelated settings preserve cached block
  projections; reveal-policy, fold and drag changes refresh them. Code/table clicks resolve the
  mounted decoration's current source position even after scrolling remounts a preview. Unmoved
  descriptors keep their reveal index. Helper-rail widths are cached per guide set, with indexed
  widget/viewport lookup. Pure phrase ranges normalize once per document/block and use binary lookup
  for ordered segments. Known single-tab buffer transitions classify only that record and preserve
  cursor lifetimes; structural tab publications still reconcile them. Block-guide boundaries and
  sticky-heading ancestry share a linear-time heading structure index independently of viewport
  markers. Ordinary single-line prose edits map Outline heading positions and retain unchanged rows;
  structural, multiline, and Setext-adjacent edits use the full heading parser. Breadcrumbs, pane
  controls, Pure accessibility state, and the native window title change only with their displayed
  state. Wrapping rulers batch mounting and height reads before footprint writes, skip plain prose
  and authored chart heights, and remain before paint; explicit typography changes invalidate cached
  wrapped heights.
- **Find and Replace**: Ctrl/Cmd+F opens CodeMirror's native search workflow in a fixed 104px
  three-band panel. The first band holds the query plus Previous, Next, and All; the second holds
  Match case, Regexp, and By word; the third holds the replacement plus Replace and Replace all. The
  controls use theme tokens, preserve their native labels and keyboard behavior, remain
  non-overlapping at narrow widths, and close with Escape. Its accessible match announcement reuses
  native query matches for the same document, query and word-character context and locates the
  active result by binary search; edits, query changes and state-dependent custom predicates retain
  invalidation.
- **Auto-save**: the active dirty file tab is saved on the configured interval (5 seconds, 10
  seconds, 30 seconds, 1 minute, 5 minutes, or Off), when switching away, and when choosing **Save
  and exit**. Content is always written first; when the Auto-Commit toggle is on, that successful
  save then commits only the saved file.
- **PDF source**: exporting the active dirty Markdown tab uses its current editor content without
  requiring a save first. A file-tree export otherwise reads the version on disk.
- All CodeMirror 6 modules and `codemirror-live-markdown` are vendored locally.

Ordinary pointer placement checks only the clicked source line for footnotes;
a recognized token retains the existing definition/create/return journey.
Formatting source reveal queries selected and previously visible markers, and
source-code active indentation visits cached lines rather than absent document
lines. Edits strictly after all formulas retain their ranges and reveal index;
formula, delimiter and newline edits preserve conservative parsing. Heading and
hashtag completion triggers retain context across appended characters and
rebuild it after other edits; empty-link autofill reads wider source only after
its `]()` suffix and applies only while that source revision is current.
Mermaid diagnostics reuse exact-source successes and failures per initialized
renderer, with at most 128 entries and 2,000,000 source characters retained.
Cached failures are relocated to current fence positions. Superseded lint passes
stop before submitting another fence; already running parser work may finish.

### 4.2 Hashtags in the Editor
- Hashtags follow the rule: must start with a letter, can contain letters, digits, underscores, and
  hyphens. They must be preceded by a non-word, non-hash character and end at a word boundary.
- A standalone token that is also a valid CSS hex color is treated as a color, not a hashtag. For
  example, `#bad` opens a color picker; use a non-hex-shaped name when the intent is a Kanban tag.
- Typing a whitespace-delimited hashtag opens completion from the three system columns plus custom
  columns present in the saved Kanban vocabulary. This works at the end of ordinary prose, while a
  line-leading `#` remains Markdown heading syntax. Frontmatter, inline/fenced code, links, URLs,
  and HTML do not offer hashtag completion. Unsaved tags still update the live board, but a
  partially typed new tag is not echoed back as a completion candidate before it has been saved.
- Space after a hashtag is ordinary typing; it does not offer legacy due-link actions. Type `@date`
  in ordinary Markdown to open the shared themed Calendar picker. Its locale, weekends, activity
  fills, due outlines, and accessible hover/focus details match the Calendar workspace. Prose
  receives an ordinary date link; a tagged line or unfinished checklist item additionally receives
  metadata scheduling.
- Every syntax-backed unfinished `- [ ]`/`* [ ]`/`+ [ ]` task shows two approved small icon buttons
  in the left helper rail. Kanban moves the editor selection to that task's insertion point and
  opens CodeMirror's existing completion list with the three system columns plus saved custom
  columns; choosing one adds its standalone tag. Calendar opens the shared picker on the icon,
  preselects an existing valid due date, and supports selecting or clearing it. Both actions finish
  with the editor cursor at the end of the rewritten line. Checked tasks, frontmatter examples, and
  fenced task syntax receive no buttons.
- Task-action column insertion preserves other Markdown verbatim. Due-date actions store private
  metadata; they never insert, interpret, reorder, or strip due-looking links. An untagged checklist
  item is assigned `#todo` when first scheduled.
- Styled distinctly (accent color, pointer cursor on hover, subtle background highlight on hover).
- **Clicking the rendered hashtag glyph** opens or reuses the sidebar-owned Kanban workspace
  scrolled to the column matching that tag, with a brief highlight animation. Empty line space after
  an end-of-line tag remains ordinary editor space and places the caret instead of navigating.

### 4.3 Markdown Links
In **live preview** mode (cursor not on the link line), links render as styled widgets:
- `[` — hidden (inline formatting mark)
- `text` — visible, styled with dotted accent underline and pointer cursor
- `](url)` — hidden (inline formatting mark)

In **edit mode** (cursor on the link line or intersecting the link's range), raw Markdown is
revealed.

Revealing exact source can make a long destination wrap and temporarily reflow
the paragraph. This is an accepted source-first tradeoff: Figaro preserves the
real Markdown and stable typography instead of reserving speculative space or
displaying a shortened, non-source representation.

**Click behavior**:
- Clicking the **visible link text** navigates to the link target
- For a same-document fragment such as `[Jump](#section)`, clicking the rendered label or either the
  label or `#section` while raw source is visible moves the editor selection to that heading.
  Fragment destinations take precedence over hashtag routing, never open Kanban, and never enter
  missing-note creation; an unknown fragment reports that its heading was not found.
- A shortcut reference such as `[policy]` is clickable only when the document contains a matching
  definition such as `[policy]: notes/Policy.md`. Without that definition it retains ordinary prose
  color with no underline and a text cursor rather than presenting a false link affordance.
- Date links (`YYYY-MM-DD.md`) open the calendar search tab
- Broken conventional Markdown links first check for a same-folder note whose name differs only by
  spacing, punctuation, or capitalization. **Use existing note** verifies that note still exists,
  updates only the clicked destination while preserving its label, and follows it; **Create anyway**
  retains the typed destination and creates the variant; cancellation changes nothing. With no
  match, the normal create-note prompt appears.
- Ctrl/Cmd-clicking an `http(s)://` link opens it in the operating system's
  default browser from either its rendered label or revealed source, including
  when the rendered label is itself the complete URL. Rendered external-link
  activation does not depend on mapping the replacement widget back to a
  CodeMirror source coordinate. The same gesture on a vault Markdown link stays
  inside Figaro.

**Vault-wide link style**: Settings offers a themed **Links style** combobox with Markdown (the
default) and Wikilinks. Conventional Wikilinks are target-first:
`[[path/to/note.md|Readable label]]`. Changing the preference always opens a confirmation with
**Rewrite vault links**, **Keep existing links**, and **Cancel**. Rewriting first saves dirty
Markdown tabs, converts only destinations that resolve to existing vault Markdown files, and reloads
affected open buffers. External URLs, `mailto:` links, images, code, malformed links, and unresolved
targets remain byte-for-byte unchanged. Alias-free Wikilinks gain the filename without its extension
as their alias. A note Figaro cannot read as text (oversized, binary, not UTF-8, or unreadable) is
left unchanged instead of failing the conversion; links that point at it are still converted.

**Link autocomplete**: Typing `[` or `[[` followed by text triggers a dropdown of matching `.md`
files. A typed query uses the native search index's link profile, ranking title and path most
strongly while retaining heading/body concepts, final-term prefixes, accent folding, and
conservative typo matches; an empty query remains newest-first. Accepting a suggestion inserts
either `[filename](encoded/path.md)` or `[[path.md|filename]]` according to the saved preference.
When the typed label has no exact same-folder note, a final **Create “label”** choice creates
`label.md` beside the current note and inserts the configured portable syntax while leaving the
current note active. Invalid filenames are not offered. Same-folder spacing, punctuation, or
capitalization variants still pass through the normal open-existing/create-anyway review;
cancellation and creation failure leave the typed source unchanged. Typing `#` in a Markdown-link
destination, for example `[Jump](#point`, opens a separate current-note heading list. It matches
heading labels and stable slugs, excludes frontmatter and fenced-code lookalikes, and gives
duplicate headings the same `-2`, `-3`, and later suffixes used by printable anchors; accepting a
suggestion completes the fragment and closing `)`. A path or alias that conventional Wikilinks
cannot represent safely falls back to Markdown syntax rather than creating a broken link.

### 4.4 Empty-Link Autofill
- Typing `[link text]()` and pressing `)` automatically fills the URL with `(link text.md)`, using
  the current file's directory as the parent path.
- Spaces in the generated filename are encoded as `%20`.
- Only typed Markdown is completed. Code such as `handlers[name]()`, raw HTML, URLs, Properties and
  non-Markdown files are left as typed, and text that arrives by opening a note, Undo or another
  programmatic change is never rewritten.

### 4.5 Link Click Behavior

A rejected linked-note read shows a styled error naming the destination and
inviting another attempt; it neither creates a note nor changes the current tab.

Creating a missing linked note opens it and refreshes the file tree after successful
creation. Cancellation and failed creation leave the existing files and tabs intact.

A clicked Markdown destination is resolved by the rule in §13.1 before it is read, so
`./sibling.md` and `../other.md` open relative to the linking note and `/Archive/x.md` opens from
the vault root. A relative destination that climbs out of the vault keeps its spelling, so reading
it fails visibly instead of opening some other note. A Wikilink target is always a path from the
vault root.

| Click | Tab exists? | Action |
|-------|------------|--------|
| **Left** | Yes | Switch to it |
| **Left** | No | Save the current dirty file if necessary, then replace its tab; if that save cannot complete, preserve it and open the destination in a new tab |
| **Middle** | Yes | Switch to it |
| **Middle** | No | Open in new tab alongside |
| **Ctrl/Cmd+Left on HTTP(S)** | — | Open the URL in the operating system's default browser |

For a missing conventional Markdown target, similarity review uses the same
direct-sibling canonical rule as file creation. The rendered widget is mapped
back to its exact destination range. After the dialog, Figaro re-reads the
selected existing note and revalidates that source range before dispatching a
normal undoable editor change. A stale link or disappeared note produces an
error without rewriting source or creating a file. On a left click, the updated
dirty source is saved through the normal tab-replacement guard before the
existing note replaces it; a failed save keeps the source tab recoverable and
opens the destination alongside it. This review does not apply to a different
folder based on name alone and never merges note content.

### 4.6 Authoring Macros
Typing a whitespace-delimited `@` token in ordinary Markdown opens Figaro's authoring macros;
frontmatter, code, links, URLs, and HTML stay literal. `@today`, `@tomorrow`, and `@yesterday`
insert `[YYYY-MM-DD](YYYY-MM-DD.md)` Calendar links; because prefix results are combined, `@to`
lists **today**, **tomorrow**, then **todo**. `@date` opens the shared localized Calendar picker at
the caret. Selection inserts a plain date link in the configured Markdown/Wikilink style. A sole
existing date on the current line is replaced; zero or multiple dates mean adding the selected date
instead. A link counts once despite repeating its date in Markdown source; code, images and other
links are protected. Plain prose receives only the link. Tasks additionally save the note through
normal conflict protection and attach the deadline in private metadata; failed saves or a changed
buffer attach nothing. Untagged checklist items join TODO. The source transaction is one undo step;
undoing Markdown does not undo separately saved metadata. `@todo` inserts `- [ ] ` as a block with
the caret immediately after its trailing space. `@table` inserts a two-column GFM table with one
empty body row, adds blank-line boundaries when surrounding content requires them, and immediately
opens that exact block in the Table Editor. `@mermaid` does the same for an empty `mermaid` fence
and the Mermaid Editor; the existing template browser supplies its normal starting diagram inside
the modal. `@drawio` leaves its token intact while a name prompt defaults to `diagram1`;
confirmation creates `name.drawio.svg` beside the active note, replaces the unchanged token with
`![Diagram](./name.drawio.svg)`, and opens the Draw.io Editor. It accepts a stem or `.svg`/`.drawio`
suffix and normalizes the result to `.drawio.svg`. `@excalidraw` works the same way with
`drawing1`, `![Drawing](./name.excalidraw.svg)`, and the Excalidraw editor. Accept a completion with Enter, Tab, or Space.
Cancelling the calendar or diagram-name prompt leaves the typed token intact, while cancelling either
structured editor leaves its newly inserted portable Markdown block intact and unapplied modal edits
discarded. If diagram creation fails, the token remains; if the token changes before creation
completes, the created asset remains in the vault but Figaro neither links nor opens it.

The generic `@date` picker is announced as **Choose date**, its shortcut group
as **Date shortcuts**, and its clearing action as **Clear date**. Due-date
wording is reserved for task scheduling surfaces that actually attach deadline
metadata.

---

## 5. CodeMirror 6 Extensions

### 5.1 Core Extensions
`history()`, `bracketMatching()`, and `autocompletion()` are always installed.
`relativeLineNumbers()` plus `highlightActiveLineGutter()` live in a compartment controlled by the
persistent, off-by-default **Show line numbers** setting. The relative-number gutter caches the
primary cursor's logical line for each editor state and asks CodeMirror to repaint rendered gutter
rows only after the primary logical line or document changes. The local Markdown linter uses its own
persistent, on-by-default compartment and coordinates conservative synchronous Markdown checks with
the shared asynchronous Mermaid parser; spelling runs through the selected document lens and shares
the eagerly registered inline writing extension. Deselecting Spelling removes its findings without
changing source or other lenses. `lineWrapping` and live-preview extensions are installed only for
Markdown. The root editor's vertical-motion adapter classifies keyboard vertical motions without
intercepting them, requests a keyed CodeMirror measure, then corrects the physical scroller from the
selected cursor rectangle after paint and requests a final measure. This keeps long notes with
rendered blocks synchronized during reversed Arrow Up/Down, Page Up/Page Down, and Vim `j`/`k`
motion. Repeated requests share one frame; the final reconciliation does not repeat the same
explicit coordinate read. Cursor-only tab updates do not notify file-tree presentation observers;
dirty-path changes still refresh markers. Outline reuses headings for the same immutable document.
Within a section it performs no heading-row updates; crossing sections changes only the old and new
active rows. Images, tables, diagrams, and math use indexed old/new selection overlaps to check
reveal changes, keeping unchanged decorations in place. Inclusive range boundaries and multiple
selections retain existing reveal behavior; math follows the primary selection head. Pure focus
reuses decorations inside an unchanged focus range and segments only the current block; geometry
reacts separately to resize/settings changes. Diagram navigation reuses parsed fences and keeps
source placeholders mounted while the reveal state is unchanged. Edits, folding, Find, pointer/range
selection, and document changes retain their normal invalidation. The file-mode folding compartment
installs `markdownBlockGuidesExtension` for Markdown when its enabled-by-default preference is on,
installs CodeMirror's normal `foldGutter()` and keymap for recognised source files, and stays empty
for plain text.

### 5.2 codemirror-live-markdown Extensions

Formatting markers and Markdown styles project only visible syntax. Cursor motion
inside the same reveal region keeps their decoration set; crossing a marker or
active line refreshes visibility from retained descriptors. Ordinary fenced code
retains parsed text, line starts and source geometry between cursor transactions,
using indexed old/new selection overlaps to choose preview versus source.
Document edits, parser progress, folding, drag settlement and configuration still
refresh their owned state. Nested/disjoint visible ranges, multi-selection,
copying, Undo/Redo and skipped diagram languages preserve existing behavior.

| Extension | Purpose |
|-----------|---------|
| `livePreviewPlugin` | Projects visible formatting markers and patches indexed selection visibility |
| `markdownStylePlugin` | Applies Markdown syntax styling classes |
| `editorTheme` | Base editor theme (overridden by custom CSS variables) |
| `linkPlugin()` | Renders `[text](url)` as clickable link widgets |
| `referenceLinkPlugin()` | Keeps unresolved `[label]` text neutral and renders defined full, collapsed, or shortcut references as clickable widgets |
| `codeBlockField({ lineNumbers: true })` | Fenced code blocks with syntax highlighting, line numbers, copy button, and fold-aware preview yielding |
| `imageField({})` | Renders `![alt](src)` as inline images |
| `liveMarkdownTablePlugin.js` | Source-preserving GFM table block previews backed by CodeMirror's `Table` syntax nodes; selecting a range reveals raw Markdown while the shared renderer supplies live/PDF parity |
| `collapseOnSelectionFacet` | Collapses live-preview widgets when cursor enters the line |
| `mouseSelectingField` | Tracks mouse-drag state so live preview doesn't collapse during selection |
| `createMarkdownBlockGuidesExtension()` | Maps pure typed block-guide plans onto source-preserving CodeMirror fold effects and an injected Mermaid Editor action; source-code modes retain the native fold gutter |

### 5.3 Custom Extensions
| Extension | Type | Purpose |
|-----------|------|---------|
| `hexColorExtension` | ViewPlugin | Adds strict standalone CSS-hex swatches and native pickers, using `@uiw/codemirror-extensions-color` theming |
| `hashtagPlugin` | ViewPlugin | Decorates standalone whitespace-delimited `#tag` tokens, excluding Markdown anchors |
| `widgetPlugin` | ViewPlugin | Bullet list markers → Unicode glyphs; `[ ]`/`[x]` → interactive checkboxes |
| `extrasPlugin` | ViewPlugin | `==highlight==`, `[^footnote]`, HRs (`cm-hr-passive`/`cm-hr-active`), callouts |
| `dateShortcutCompletions` | Completion source | `@today`/`@tomorrow`/`@yesterday` date-link suggestions |
| `authoringMacroCompletions` | Completion source | Pure-plan-backed `@date`, `@table`, `@todo`, `@mermaid`, `@drawio`, and `@excalidraw` insertion plus handoff to existing pickers, creators, and editors |
| `taskDueDateCompletions` + `hashtagCompletionActivator` | Completion source + ViewPlugin | Suggests saved Kanban hashtags while typing; Space after a completed hashtag remains ordinary text input |
| `taskItemActionModel` + `taskItemActionCompletions` | Pure transformation + completion adapter | Plans canonical unfinished-task tag/due writes and opens the existing column suggestions from the left action |
| `headingLinkCompletions` + `headingLinkCompletionActivator` | Completion source + ViewPlugin | Starts and supplies current-note heading targets after `](#`, including stable duplicate slugs |
| `emptyLinkAutofillPlugin` | ViewPlugin | Fills `[]()` links from their visible text |
| `hrPlugin` | ViewPlugin (extrasPlugin) | Horizontal rules with active-line toggle via `Decoration.line` |
| `mathField` | StateField | `$inline$` and `$$block$$` LaTeX rendering via KaTeX |
| `vimCompartment` | Compartment | Dynamic vim mode (on/off via `reconfigure`) |
| `@codemirror/lint` | CodeMirror extension | Persistent, on-by-default idle Markdown diagnostics with themed hover explanations and F8 navigation |
| `writingInlineExtension` | State field, viewport marks, hover tooltip | Writing and spelling findings controlled by this document’s lenses and language |
| `@codemirror/search` | CodeMirror extension | Native in-document find panel, match navigation, and match decorations |

### 5.4 Custom EditorView.theme() Overrides
The custom `EditorView.theme()` block overrides the library's hardcoded colors with theme CSS
variables for: cursor, headings, bold, italic, strikethrough, links (source + widgets), code,
horizontal rules, quotes, highlights, footnotes, callouts (6 types), code block syntax highlighting
(hljs classes), rendered table previews, codeblock widgets, formatting marks.

---

## 6. Kanban Board

### 6.1 Column System
- Three **system columns** always present and shown last: `todo`, `wip`, `done`.
- Custom columns discovered from standalone whitespace-delimited `#tag` tokens in vault files,
  sorted alphabetically. Markdown anchors such as `[guide](#section)` are ignored.
- Saved note, create, and per-card tag changes update the shared vault index incrementally;
  vault-wide tag rewrite, move, merge, and delete operations rebuild one coherent snapshot.
- The Kanban board reads its current columns and cards from that shared index when it is rendered.
- The Today dashboard reads a bounded six-card unfinished projection from the same index instead of
  loading the complete board, after applying the same persisted per-column card order.
- A custom column emptied while the board is open (by moving, completing or untagging its last card)
  stays visible and usable in its position until the board is left; the next opening shows only
  columns whose hashtag is in use. A column emptied while the board is closed is not shown. The
  three system columns always remain.
- Hashtag completion reads the stable saved-column vocabulary, while the board separately includes
  columns projected from unsaved dirty buffers. This prevents a partial new tag from suggesting
  itself without delaying live board updates.

### 6.2 Task Discovery
- The initial shared vault index normally reads each `.md` file once, deriving tags, cards, dates,
  and backlinks in one line-oriented walk; known concurrent edits are reconciled before publication,
  while unknown subtree changes restart discovery. Board reads use its precomputed cards.
- **Any line** that contains a standalone hashtag matching a known column name has its task placed
  in that column.
- Display text: line with checkbox markers, list markers, and matching tag stripped in order.
- Task deadlines are resolved from vault-local `.config/task-schedules.json` metadata. **End** in
  Gantt is the due date used by Board, Calendar, Today, and reminders. Old due-looking Markdown
  links have no scheduling semantics and are not automatically migrated. Explicit date-picker
  replacement follows the same single-date rule for ordinary date links.
- Card text is limited to 120 characters and ends in an ellipsis when more source text exists;
  hovering exposes the complete text.
- The same line can appear in multiple columns if it contains multiple known hashtags.
- The active Markdown editor contributes its in-memory buffer on the next animation frame, so typing
  or removing a hashtag updates an open Kanban board before the file is saved without a backend
  request. A Figaro save folds that same final buffer into the local board snapshot; only external
  Markdown changes request a complete board refresh.

### 6.3 Board Layout
- **Header**: A left-aligned **Board / Gantt** segmented choice and Board keyboard instructions on
  its right, without a redundant workspace title. Board density and flow stay in Settings. The view
  choice is remembered for this application session and creates no document-title tab.
- **Board area**: a horizontally scrollable row of borderless, tonal columns by default; Settings
  can switch it to a vertically scrolling stacked flow. Cards use a second tonal layer, lift on
  pointer hover, and reserve outlines for keyboard focus, transient navigation/drag targets, and
  forced-colors mode. Active scrolling temporarily suspends hover elevation and its transition while
  preserving keyboard-focus paint, so cards passing beneath a stationary pointer do not leave
  trails.
- Each column has a header showing `#column-name`, color picker, and (for non-system) rename/delete
  buttons. The picker control uses the neutral palette icon when no color is selected and replaces
  it with a small swatch of the persisted color after selection; its accessible label exposes the
  same state.
- Each card is one labelled keyboard stop. Its header shows cleaned task text and a top-right
  theme-accented ellipsis; it does not repeat the source filename. Its footer always shows two
  clickable calendar pills: **Start …** or **Not started** at the left and **Due …** or **No due
  date** at the right. Due today uses the warning treatment, overdue uses danger, and later dates
  stay quiet. The ellipsis menu can clear both dates or remove the card's tag. Card-level S/D/Delete
  and Shift+F10/Menu expose those actions without inserting nested controls between cards in the Tab
  sequence.
- The themed date picker offers Today, Tomorrow, Next week, month navigation, direct date selection,
  and Clear. Its month grid mirrors the Calendar workspace's locale, current-day selection, theme
  coloring, note activity, due outlines, and tooltips; adding a date starts on Today, while editing
  an existing date selects that date. Escape closes it, Arrow keys move by day/week, focus returns
  to the invoking control, and no host-painted date input is exposed.
- The first board request synchronously shows a theme-aware three-column shimmer skeleton before
  awaiting indexed cards. Its shared skeleton surface becomes static when reduced motion is
  requested; feature-owned column and card dimensions preserve the expected board geometry. A loaded
  workspace remains mounted while inactive, so returning exposes the existing populated surface on
  its first frame instead of replaying the skeleton or panel entrance. Reprojection keeps the
  board's horizontal position and each mounted column's vertical reading position.
- A column above 120 cards mounts a moving 96-card window. Its complete logical order remains
  available to Tab/Shift+Tab, arrows, reordering, cross-column moves, drag/drop, counts, scrollbar
  navigation, and focus restoration. The DOM adapter measures rendered card strides, maps scroll
  offsets through the pure height index, and patches only entering/leaving edges; overlapping cards
  retain identity and the logical viewport coordinate remains stable in every intermediate frame.
- **Focus highlight**: when board is opened by clicking a hashtag in the editor, the matching column
  gets a brief highlight animation (~2.5s) and is scrolled into view.

### 6.4 Drag & Drop (Kanban)
- Cards are draggable between columns.
- Dropping onto a different column triggers tag replacement in the source file.
- The board re-renders immediately; the editor reloads if the modified file is currently open.
- Tab and Shift+Tab traverse cards in DOM/column order, moving directly from the final card in one
  column to the first card in the next. At the board boundaries, normal Tab navigation may leave the
  board.
- On a focused card, Up/Down moves it one vertical position and persists the resulting column order
  in `vault/.config/kanban-order.json`. Reconciliation uses file, line, and text, falls back to
  file/text after line shifts, and always appends newly discovered cards rather than hiding them.
- Left/Right replaces the task's hashtag with the immediately adjacent column and restores focus to
  the moved card. Boundary arrows are non-destructive.

### 6.5 Column Management
- **Add column**: Not available via UI (columns auto-discovered from hashtags).
- **Set color**: 12-color palette picker + "no color" option; persisted to
  `vault/.config/kanban-colors.json` by hashtag. A color outlives its column: emptying a column or
  restarting keeps it, so reusing the hashtag later brings the color back. Only choosing "no color",
  renaming (which moves it) or deleting the column removes it; an emptied, still-visible column can
  also be colored, renamed or deleted. Choosing a color replaces the header's neutral palette icon
  with that color's swatch, while choosing "no color" restores the neutral icon. A stored color is
  a six-digit hex value (`#rrggbb`), as the palette writes it: any other value in the file,
  including three-digit `#rgb`, is ignored when it is loaded, and setting one is refused.
- **Rename column**: Prompts for new name; all occurrences of old `#tag` replaced across vault.
  A name of three or six hexadecimal digits (`bad`, `decade`) is refused with an explanation:
  Figaro reads such a hashtag as a color code, so the column's cards would disappear.
- **Delete column**: Confirms, then removes `#tag` from every line in vault, together with the
  spaces that follow it on that line. Line breaks are kept, so each tagged line stays its own line.
  System columns protected.
- Rename and delete rewrite only notes Figaro opens as text: a note over the 50 MB editor limit is
  not read, and a binary or non-UTF-8 note keeps its bytes.

### 6.6 Task Actions
- **Click a card**: opens the source file in the editor, scrolled to the line containing the tag.
- **Click either date pill** to open its shared calendar picker. Changing Start preserves Due;
  changing Due preserves Start. **Click the top-right theme-accented ellipsis**, or press
  **Shift+F10/Menu** on a focused card, to open one menu containing **Clear start and due dates**
  and **Remove from board**. The former clears only private schedule metadata; the latter strips
  that specific `#tag` from the line. Pressing **S**, **D**, and **Delete** invokes start-date,
  due-date, and remove-tag actions directly. Escape returns focus to the card without a write.
  Repeated date shortcuts and modified shortcuts do not mutate tasks; only Delete removes a tag.
  Dirty board sources must be saved before scheduling.
- Unfinished tasks due today recolor the persistent sidebar Kanban icon and label and add a warning
  count. The state is recomputed from the in-memory board on changes and at the next local midnight;
  Figaro does not use operating-system or background notifications.

### 6.7 Gantt Presentation
- **Board / Gantt** projects the same discovered task lines. A multi-tag line appears once; `done`
  wins its column/color and completion presentation. Bars reuse configured column colors (theme
  accent when unset), with a softer tint for done tasks and readable labels.
- Gantt and Calendar Timeline consume the same range/viewport widget: a centered window of at least
  42 days, with two-week side buffers, three-day minimum wheel movement, pointer panning, keyboard
  horizontal navigation, and position-preserving automatic week paging. Gantt widens the buffered
  date count for its narrower day cells on large viewports. Week arrows browse seven days, Today
  recenters the track, task names stay sticky, and locale weekends share Calendar's `Intl.Locale`
  week information. Wheel input over task names retains vertical row scrolling; its row-window
  projection coalesces to one update per animation frame. Empty-track dragging pans without
  selecting text; Escape cancels. Up/Down and Home/End navigate task rows synchronously, including
  the bounded 80-row moving window.
- An empty Board uses its instruction area to explain column-tag task creation with a
  `Plan trip #todo` example; populated boards show card shortcuts instead, including after live
  updates. Loading does not claim there are no tasks, and Gantt hides the Board instruction.
- A Gantt board with no tasks keeps its timeline geometry and shows a centered,
  noninteractive **No tasks yet** status with guidance for adding a column tag.
  The status sits outside the horizontally translated track, so scrolling
  cannot move it off screen. Drag/resize guidance stays hidden until a task is
  present.
- Clicking a task name or bar opens a themed schedule editor, not the note. Choosing or clearing
  Start/End in the shared date picker persists immediately, with no Save/Cancel buttons. The editor
  stays open for the other date. Clicking outside the editor and its nested calendar closes both
  without swallowing the clicked action or taking its focus. Escape closes the nested calendar first
  and returns focus to its date button; a second Escape closes the editor and returns focus to the
  task. Editor dismissal also works if a pending write has blurred its disabled controls. Closing
  never cancels submitted writes, undoes earlier choices, or lets completion revive the prompt or
  steal outside-click focus. Failed edits keep the last saved fields and allow a picker retry. Open
  note reuses a document tab at its source line. Start without End shows ongoing work through today;
  End without Start is a one-day bar. A deadline earlier than the actual start remains valid overdue
  work. Unscheduled clears both dates immediately and is disabled when neither is set. Reconnecting
  ambiguous metadata remains a separate explicit Reconnect action, not an implicit attachment to a
  default task.
- Bar-body dragging shifts both endpoints; either edge exposes a visible theme-accented dot centered
  exactly on the bar boundary, half inside and half outside, while its generous invisible resize
  target remains inside the bar and changes that endpoint without crossing the other. The dot reuses
  the image-resize primitive, while a one-day bar proportionally narrows its targets to reserve a
  distinct center drag region. Gesture ownership follows the pointer's measured bar position even
  when a webview retargets an edge press to the bar button. Pointer moves change only the preview;
  release writes once. Escape, lost capture, cancellation, or a refreshed task snapshot cancels
  without writing. Dates can also be edited entirely by keyboard through the pickers.
- Gantt replaces main-pane buffer telemetry inside the existing application status bar with
  scheduled, unscheduled, done, and unresolved counts. It never adds a footer. Application activity
  stays in its original region; Board/documents/Graph restore their own status content and workspace
  geometry stays fixed.
- Versioned `.config/task-schedules.json` contains IDs and date ranges separate from the Markdown.
  The file is eligible for explicit Git tracking; automatic note history does not commit
  configuration. Board/Gantt scheduling refuses dirty/stale tasks, performs a root-scoped atomic
  private write, and never inserts dates or IDs into notes. Editor `@date` and checklist Calendar
  actions explicitly author ordinary date links before scheduling. Malformed metadata or failed
  writes remain intact and surface an error; the Board still works.
- Exact unique task text (ignoring checkbox and column tags only) follows line shifts and column
  changes. Duplicates match only while their source task sequence and positions are unchanged.
  Ambiguous edits retain dates for explicit **Reconnect**; existing target schedules cannot be
  overwritten. Figaro renames and folder merges remap metadata paths. Known saves refresh metadata references and
  persistent reminder badges without refetching the board. Uniquely matched date-only source edits
  rebind the existing schedule without resetting its start/end; collisions are refused and a failed
  note write restores the original metadata.
- No legacy due-link fallback or migration exists. Clearing End clears the deadline everywhere,
  while keeping Start unless explicitly cleared. Board cards always show separate Start and Due
  pills; their combined action menu clears both dates or removes the board tag. The Gantt DOM,
  picker, pointer state, and task projection are released when another workspace opens.
- A first actual move into any non-TODO column records an unset start date using the local day, both
  through Board moves and saved source-tag changes. Initial indexing does not start tasks.
  Subsequent moves and returns to TODO preserve an existing start. Overdue deadlines are never
  postponed automatically; a due date may precede the actual start.
- Calendar Month/Timeline and Kanban Board/Gantt choices share a 24px left and 14px top inset with
  Graph's floating controls. They use the same canonical segmented-choice primitive as Settings and
  every other fixed short choice: a pill-shaped track derived from the former Settings control
  surface, with one separately layered theme-accented pill that slides beneath the selected option.
  One through four choices share equal-width hit targets; forced-colors mode paints the selected
  button directly, reduced motion moves the highlight immediately, and keyboard focus retains an
  explicit outline. Figaro Dark keeps its red selected treatment and Figaro Light keeps its stronger
  warm control layer.
- Gantt paints the current day once as a continuous one-pixel line from the day heading through the
  full viewport-height track, including rows and empty space below the last task; day headings and
  rows do not add duplicate marker edges.
- Both timelines commit buffered content and the latest visible-date offset synchronously before
  paint. Overlapping days, pills, task names, and bars keep their DOM identity across paging; the
  shared widget suppresses browser scroll anchoring, carries unfinished wheel travel into the
  rebased coordinates, and honors reduced motion. Silent Calendar prefetch permits further
  scrolling, never restores a stale pre-request position, and cannot repaint after disposal.

---


## 7. Discovery Views

### 7.1 Relationships Panel

Backlinks use the shared Markdown destination parser: ordinary Markdown links,
reference destinations, and conventional wiki links contribute regardless of
label or alias. Heading fragments are removed for note matching; percent-encoded,
angle-bracketed, and explicit relative destinations normalize to vault paths.
Fenced-code examples and external URLs do not contribute. Each source appears
once at its earliest matching line, and save/move projections refresh targets.
- Reads incrementally maintained reverse Markdown links for a given note (by path or basename),
  case-insensitive, without rescanning unrelated note text.
- Returns each backlink with source file path, line number, nearby context, and modification time,
  sorted newest first.
- The same tab separately finds plain-text uses of the target note's filename title from cached
  Markdown source. It ignores fenced code and already-linked text.
- Each unlinked result has **Link this mention**. The frontend saves dirty Markdown tabs first; the
  backend revalidates the exact source line and writes only one unambiguous mention as the active
  Markdown or conventional Wikilink preference. A stale, fenced, or already-linked occurrence is
  refused without changing the source note. Both note paths are validated and normalized to portable
  vault-index keys, so nested targets resolve on Windows as well as macOS and Linux; traversal,
  non-Markdown targets and self-links are refused before writes.
- Status bar shows backlink count as a native button; the zero state is disabled,
  while a nonzero link-styled button keeps the pointer cursor and opens
  Relationships with click, Enter, or Space.
- A backlink set above 120 results mounts a moving 96-card window with logical accessible
  position/set size and complete Tab reachability. Unlinked mentions keep each result's source and
  **Link this mention** controls in their established two-stop order and are revealed 100 at a
  time: **Show 100 more** appends the next page in place, states how many remain, and moves focus
  to the first new result. Linking a mention refreshes the list without returning to its top or
  collapsing revealed pages.

### 7.2 Vault Health
- **Settings → Vault care → Review…** opens a user-triggered, read-only health tab.
- The scan reports missing vault-local Markdown/attachment links, unreferenced common
  image/media/PDF attachments, repeated filenames, possible duplicate notes, and Markdown
  frontmatter that opens with `---` without a closing `---` or `...` delimiter.
- **Repeated filenames** is a neutral, muted inventory of exact case-insensitive basenames in
  different locations. It is excluded from the maintenance-finding count, so ordinary structures
  such as `monday/shopping-list.md` and `tuesday/shopping-list.md` are not treated as merge
  suggestions. **Possible duplicate notes** includes punctuation/spacing/case variants in one
  folder; variants in different folders appear only when their meaningful vocabulary is sufficiently
  large and overlaps by at least 80 percent.
- External URLs, `mailto:` links, fenced code, dot-directories, and symlinks are excluded. The scan
  never edits, moves, or deletes files.
- A link is resolved as the editor opens it: a note link or Wikilink by the rule in §13.1, and an
  image embed by §26.2, where a bare path names a file beside its note. There is no fallback to a
  same-named sibling.
- Each finding carries a vault-relative source path and, where applicable, line number. Selecting a
  normal finding opens that source note at the finding; selecting a possible duplicate opens both
  notes for manual comparison. The existing merge command remains separate and retains its explicit
  warning that the merged-away notes are removed (§3.4).

### 7.3 Global Search
- The left-sidebar search field searches Markdown note titles, headings, tags, paths, and bodies. It
  waits briefly while the user types, treats whitespace as natural query-term boundaries, and
  ignores stale responses from earlier queries.
- Case-insensitive search folds accents without changing the saved Markdown. Exact terms lead prefix
  matches on the final in-progress term; conservative edit-distance matches are added for misspelled
  terms, while short ambiguous terms do not receive typo expansion. Case-sensitive search filters
  the original spelling at query time. A low-result query with a confident vocabulary correction
  shows a keyboard-focusable **Did you mean…?** action that replaces and reruns the query.
- The native index ranks candidates with BM25F: titles receive the strongest field weight, followed
  by headings, tags, paths, and bodies, with exact matches weighted above prefix and fuzzy variants.
  Complete multi-term matches receive a coverage advantage while useful partial matches remain
  available below them. Results show a filename, the parent vault path on its own line, the
  strongest matching source line, its line number, and the exact number of matching lines. Shallow
  parent paths remain complete; deep paths preserve the root and final three folders around an
  ellipsis so their distinguishing tail remains visible. The complete path remains in the row's
  accessible name and tooltip. The compact summary remains muted, while every result-row filename,
  path, excerpt, and line/count detail keeps the normal text color at its smaller size. Match marks
  use a restrained opaque accent/panel tint so their foreground remains at least 4.5:1 across every
  bundled theme. The backend transfers only that compact best-match preview and count rather than
  every matching source line.
- **Titles** limits results to filenames, **Recent** limits them to the eight recently opened notes,
  and **Aa** enables case-sensitive matching. Activating any filter keeps the popup and its current
  list mounted while the query reruns, then resizes that list in place for the new result count; the
  activated filter retains focus, and a click outside still dismisses the popup. Filters persist
  locally in the webview.
- Use ↑/↓ to select a result, Enter to open the selected result, or Escape to clear and close search
  without moving focus out of the search field. The combobox retains DOM focus while
  `aria-activedescendant` and the matching option's `aria-selected` state expose each keyboard
  selection. Opening a result positions the editor at its displayed best-match line.
- Broad results retain the complete logical collection but mount at most the active 96-row window.
  Arrow selection patches mounted option state, reveals a new window only when necessary, and
  preserves mouse/scrollbar access to the final logical result.
- Markdown/Wikilink autocomplete reuses the same native index and scorer with a link-specific
  profile that emphasizes target titles and paths. An empty completion remains ordered by recency; a
  typed prefix, typo, heading, or body concept receives the backend's bounded relevance order before
  the existing same-folder **Create note** action.

### 7.4 Calendar and Daily Notes
- The Calendar control in the fixed left-sidebar footer selects a central monthly workspace with
  month navigation, due-task results, and linked-note results; reselecting it returns to the
  previously active view without discarding the Calendar session. The main surface is a borderless
  50/50 split: the complete month unit is centered on both axes in the left pane, while the
  independently scrolling selected-day results occupy the right pane. Calendar preserves the shared
  footer's 24px layout row and file-tree-aligned application status, but hides the main-pane buffer
  telemetry as non-applicable. Its month label, weekday labels, first weekday, and weekend set
  follow the operating-system locale through `Intl`; both the current `getWeekInfo()` method and
  older `weekInfo` property are supported, with the CLDR world convention of Monday-first and
  Saturday/Sunday weekends as the safe fallback. Figaro does not infer, download, or request access
  to public holidays.
- **Timeline** is an alternative presentation inside that same workspace, not another tab. Month
  remains the launch default; the choice lasts only for the current app session. Timeline
  materializes 42 consecutive local dates in a centered six-week window while the backend returns
  only populated dates from the shared Calendar index. The initial anchor is the selected Calendar
  date or Today. The ordinary outlined **Today** action resets it and Earlier/Later page it by 14
  days. Either wheel axis maps onto the horizontal track and advances by at least three measured
  day-column widths per event; larger deltas retain their magnitude. A focused track supports
  Left/Right by one measured day plus Home/End. Pressing the primary pointer on empty Timeline space
  enters a grab state, captures movement into a bounded horizontal pan, suppresses native text
  selection, and returns to rest on release/cancel; note pills remain ordinary click targets and
  never arm panning. When the viewport enters the outer 14 loaded day-columns on either side,
  Timeline silently shifts the anchor by seven days without replacing the current track with a
  loading surface, then restores the first visible shared date to the same viewport coordinate. Each
  day follows the operating-system locale for weekday, day, and month labels; Today retains the
  accent selection treatment. Ordinary columns and the track share the main workspace surface.
  Timeline reserves its former subtle track color for the same locale-defined weekend set supplied
  through `Intl.Locale.getWeekInfo()` or its legacy `weekInfo` property, including Friday/Saturday
  regions and non-contiguous weekend sets. `Intl` does not expose public-holiday dates, so Timeline
  does not label or guess national or religious holidays.
- Every Timeline date stacks its distinct linked/daily notes vertically as 8px-radius buttons. A
  direct note color from **Customize appearance** supplies the pill's tonal surface/text, and a
  direct valid Lucide icon appears before the name; unstyled notes retain the neutral accent
  treatment, and folder appearance is not substituted for a missing note-specific choice. Clicking a
  pill opens a new file tab or activates the existing one, then scrolls the editor to the indexed
  first occurrence of that exact date (daily notes use line 1). Dirty open buffers replace that
  file's saved Timeline associations immediately, matching Month and selected-day results. Initial
  loading and failure remain inside the Timeline surface; range/appearance responses stay cached
  while Calendar owns the workspace, and switching to another workspace disposes the controller,
  rendered dates, pending range state, and those caches.
- The editor and Kanban due-date picker consume this same month presentation and visible month data
  rather than maintaining a second calendar style. They share weekday order, weekend detection,
  selected/current-day treatment, note-density levels, due outlines, accessible labels, and activity
  tooltips; only the picker's shortcut/footer controls and all-day date-selection behavior differ.
- An uncached month request synchronously replaces the grid with a theme-aware shimmer skeleton
  shaped to that locale's seven weekday headings and the month's five or six week rows. The grid
  remains labelled and `aria-busy` until the latest response replaces it; reduced motion leaves a
  static placeholder. Same-month date selection reuses the cached month without flashing the
  skeleton.
- Ordinary weekdays remain fully legible. Weekend days without notes use a muted neutral surface. A
  daily note named `YYYY-MM-DD.md` and each distinct Markdown file with a Markdown link or wikilink
  to that date contribute once to the day's note count; repeated links in one file do not inflate
  it; metadata deadlines remain a separate task signal. Counts map to five contribution-style
  levels—1, 2–3, 4–6, 7–9, and 10+—whose full rounded background is mixed from the active theme's
  success color. That note surface overrides weekend muting.
- One full rounded surface derived from the active theme's accent color represents the effective
  selection. The first Calendar selection of each app session selects Today and its local month. It
  then moves to a selected note/link/due day; switching away and reselecting Calendar in the same
  session restores that day and month, while a new app launch starts from the new local Today rather
  than a persisted selection. The day it leaves immediately recovers its underlying weekend or
  note-intensity surface; selecting Today moves the same treatment back. Selection has no persistent
  accent border, while the standard focus ring appears only for keyboard focus. A due outline
  remains visible over the selected surface.
- An unfinished Kanban task due that day adds an independent one-pixel outline derived from the
  active theme's danger color. Hovering or keyboard-focusing the day opens a themed tooltip with the
  note count and every due-task title; the accessible day label carries the same information. Due
  tasks appear before linked notes when the day is selected, and the same due source line is not
  duplicated in both lists.
- In Month, Today and days with notes, ordinary date links, or due items are selectable; other empty
  days remain non-interactive. The Calendar workspace keeps its centered grid position while the
  equal-width selected-day pane scrolls independently beside it; the shared surface has no middle
  rule. At narrow widths the details stack below without moving the month when a selection changes.
  The file tree keeps its own scrollbar and no longer competes with either Calendar presentation for
  vertical space.
- A selected date with no due tasks or linked notes shows compact muted guidance below the grid,
  using the same UI font and scale as the Calendar.
- The index groups marked days by `YYYY-MM` and maintains distinct note-path reference counts plus
  due tasks incrementally. Moving between months reads only the selected month's compact day
  summaries, including note counts and due titles; it never scans the vault or requests each day's
  details separately.
- Collapsing the sidebar keeps the selected Calendar workspace open and leaves its connected control
  in the 44px rail. History, Document outline, Raw Text Preview, PDF Preview, and Writing lenses
  share the right pane.
- Selecting a day lists the daily note itself plus every distinct Markdown note with an ordinary
  link to that date, exactly matching the files counted by its activity level; selecting a listed
  note opens it in a file tab. Due-only source lines stay in the task list rather than appearing as
  notes.
- `@today`, `@tomorrow`, and `@yesterday` offer date-link completions. `@date` opens the shared
  Calendar picker and inserts a date link in the configured style, also storing a deadline in
  metadata when used on a task. Once accepted into an ordinary Markdown date link or wikilink, the
  current unsaved editor buffer immediately replaces that file's saved Calendar associations:
  adding, changing, or removing a link updates the open month and selected-day list on the next
  display frame without waiting for autosave or rescanning the vault. Clicking
  `[YYYY-MM-DD](YYYY-MM-DD.md)` or a date-form empty link opens a workspace results tab listing
  every Markdown note that mentions that date.
- The selected date remains only in frontend memory for the current app session; Calendar reads the
  shared Markdown index, which ignores dot-directories and symlinks like the rest of the vault
  scanner.

### 7.5 Today Dashboard
- The un-tabbed workspace overview is headed **Today** and uses the operating system's local
  calendar date. **Open/Create today’s note** and Ctrl/Cmd+Shift+N share one in-flight operation
  that prefers an existing `Inbox/YYYY-MM-DD.md`, then an existing legacy root `YYYY-MM-DD.md`;
  otherwise it creates the real `Inbox` directory when needed, creates the dated note there once
  with a date heading, refreshes the tree, and opens it. A concurrent same-name file is treated as
  the existing daily note and is never overwritten. Directory or note creation errors remain inline
  on Home with focus returned to the action.
- **Quick note** reuses the normal guarded Inbox capture workflow. **Inbox** lists up to five newest
  Markdown captures and can reveal the real folder in the file tree.
- **Open tasks** is a bounded six-card projection outside the `done` column, deduplicated by source
  line and ordered overdue, due today, upcoming, then undated. Due-state chips stay visible, and a
  warning notice summarizes all due-today and overdue tasks. Clicking a task returns to its source
  note and line; **Open board** opens or reuses the left-connected Kanban workspace.
- **Pinned** lists up to five files or folders using the same vault appearance preferences and
  default/explicit Inbox pin semantics as the tree. Selecting a pinned folder expands its ancestors
  and focuses the real tree entry. **Recent notes** remains the last eight locally recorded file
  tabs.
- **Rediscover** chooses one Markdown note outside Today and Inbox. The choice is stable for the
  local date, avoids recent notes when alternatives exist, and never changes vault data.

### 7.6 Quick Note and Inbox
- **Quick note** creates an empty `Inbox/YYYY-MM-DD-HHMMSS.md` and opens it with editor focus. If
  that timestamp already exists, `-2`, `-3`, and later suffixes are tried without overwriting
  anything.
- `Inbox` is an ordinary vault folder: its notes participate in links, search, Kanban, Git history,
  file-tree styling, pinning, and external editing. Quick Note's borderless rest surface mixes 3% of
  the theme's primary text into its sidebar, while hover and keyboard focus use the theme's standard
  hover surface instead of a red accent wash. Its accent action icon, muted `INBOX` destination
  label, and Inbox's ordinary Mail icon retain their established colors. The folder's built-in icon
  and initial pinned position remain overridable defaults; an explicit custom icon or unpin
  persists.
- Both the full-width action above the tree and the collapsed-rail icon share one guarded workflow.
  While creation is running they are disabled and busy; an error opens a styled dialog and never
  creates a phantom tab.

### 7.7a Writing lenses and local review

#### 7.7a.1 Prose eligibility, spelling vocabulary, and lens selection

- Footnote markers (`[^identifier]`) are excluded from all prose and spelling checks whether defined
  or unresolved. Definition bodies and inline footnote text (`^[prose]`) remain eligible under the
  normal writing rules. Escaped literal brackets remain prose. This protection does not add
  missing-definition diagnostics or change source, rendering, or export.
- **Corpus safety policy:** Spelling recognizes a reviewed English technical vocabulary and acronym
  plurals. Parsed emphasis delimiters are excluded before identifier masking; closing single quotes
  and numeric compounds never become partial correction ranges. Valid possessives retain their
  authored suffixes. Dictionary alternatives cannot invent possessive apostrophes; separately
  reviewed contraction shapes remain available. A finding lists its replacements in the order its
  check ranked them, most likely first, never alphabetically. Spelling bulk actions require an explicit
  reviewed-correction or regional-variant flag in addition to one candidate and existing
  snapshot/source guards.
  Contextual wordiness guards preserve established technical nouns and postal addresses while
  retaining useful verb/phrase advice. Directness reader-assumption checks distinguish instructions
  from easy-read terminology, negation, limiting phrases, titles and descriptive clarity. Acronym
  recognition supports expansion-before/after-acronym, plural forms, soft wraps and a limited
  noun-of-noun reorder, without inferring meanings or crossing protected regions. URLs keep balanced
  internal parentheses and leave surrounding punctuation visible. These pure policies execute in
  existing background workers and do not add input-handler scans. The detailed regression contract
  and evaluation limits are in [WRITING_CORPUS_FIXES.md](WRITING_CORPUS_FIXES.md).
- **Quality context:** Recognition-only English vocabulary includes async, dotfiles, etags,
  fallbacks, middleware, npm, backpressure, fallthrough and pathnames. Lower-camel-case identifiers
  stay protected. Generated English candidates cannot simply drop a terminal plural `s`. Shared advice guards
  preserve technical options/limits/forwarding and web addresses, “look forward to,” adjectival
  “unexpected,” agentless “disappointed,” and literal end-of-day instructions. A visible nesting
  pass verifies balanced opening marks within one block, never across protected text or paragraph
  boundaries. Equivalent “there is/are” wordiness and indirect-opening observations share one
  canonical finding with both sources and independently selectable lenses; old occurrence Ignore
  kinds remain effective, including partial-provider results. Grammar policy 7 broadens 29 existing
  families through bounded complements, intervening modifiers, noun-subject questions, and
  software/info countability; it retains literal, dialect and compound-noun guards. The [quality
  report](benchmarks/writing-quality-2026-09-20.md) separates development regressions from a sample
  frozen before tuning.
- **Spelling noise policy:** A word of two to five capitals, with an optional plural “s” or
  possessive, is an acronym and never a spelling finding in any language, defined in the note or
  not; a reviewed correction typed in capitals (“TEH”) and longer shouted words stay checked. A
  reviewed unit symbol directly after a digit, with at most one space (“240 ms”, “16 px”,
  “50 MiB”), and a handle (`@name`) are not spelling targets; the handle stays prose for the other
  lenses, which keep the grammar context of its paragraph.
  Recognition-only vocabulary version 7 adds everyday workplace and technology words (rollout,
  runbook, onboarding, standup, signup, chatbot, hostname, wifi, Covid, Wi-Fi). An unfamiliar word
  without a reviewed or regional correction that the note uses repeatedly (case-insensitive,
  possessives counted with their stem) is one finding at its first occurrence, titled **Unfamiliar
  word**, with a message giving the count: every occurrence capitalised needs two, any other word
  three. Later occurrences are suppressed, so an occurrence Ignore on the first silences the word
  for the note, and applying a correction there moves the finding to the next occurrence.
- **Regional and plural policy:** With exactly one English variety active, an unknown word that is
  the other variety’s spelling of a dictionary word gets that word as its only replacement, a
  message naming both varieties, and bulk eligibility. The pairs come from a reviewed word list
  (grey/gray, tyre/tire, centre/center, defence/defense) and ending patterns (-our/-or, -ise/-ize,
  -yse/-yze, doubled l, -ogue/-og) that the active dictionary must confirm; patterns that could
  turn a typo into a word are listed word by word instead. An “s” added to an irregular plural
  (children, women, any “-men” whose “-man” is a word) or a reviewed uncountable noun
  (information, equipment, software) is no longer derived as a plural; its replacements are the
  possessive and the noun, or the noun alone.
- A fourth compact launcher beneath Outline, Raw Markdown, and PDF toggles the shared right pane.
  **Ctrl/Cmd+Shift+L** opens the same surface for an owned Markdown buffer. Opening replaces the
  current pane; closing preserves choices. Non-Markdown/stale buffers cannot open it.
- **Lenses** offers five equal checkboxes: **Proofreading** (Spelling, Repetition, Consistency,
  Grammar & punctuation), **Clarity** (Plain language, Readability), **Directness**, **Inclusive
  language**, and **Formulaic writing**. Any combination, including none, is valid. Configured
  documents initially collapse these controls behind the shared **Lenses** disclosure with a
  trailing selected count, while unconfigured notes and the Pure picker expose setup. The count
  represents active groups, including partial groups. Each selected group also shows a muted
  `.ui-badge` with its current number of visible findings, counted once under the lens that displays
  each finding; the number is `aria-hidden` and the checkbox description announces “N suggestions.”
  so the checkbox name stays the lens label. Counts keep their previous value while retained results
  refresh and clear when analysis is unavailable. Group IDs (`proofreading`, `clarity`,
  `directness`, `inclusive-language`, `formulaic-writing`) are distinct from saved check IDs. The
  approved `.ui-disclosure` keeps a visible neutral resting surface, left chevron and 180 ms in-flow
  grid reveal; hover/pressed/focus states remain theme-relative in Dark, CRT and other themes.
  Enter/Space activate its native button. Closed content becomes inert and hidden from assistive
  technology immediately while its visual collapse finishes; no hidden choices enter Tab navigation.
  Reduced motion removes both the reveal and chevron transitions. Opening retains focus on the
  header; a programmatic collapse returns descendant focus to the header before hiding content.
  Rapid reversals do not use timers. Background preference updates keep the arrow DOM and current
  expansion, and a different document applies its configured/unconfigured default without animation.
  Each lens shows one short sentence and an independent, labelled info button beside its name,
  outside the checkbox label. Clicking the info button opens persistent nonmodal help using the
  existing menu and icon-button primitives; hovering it shows only “About [lens]”. The help explains
  coverage and limitations and shows three or four illustrative Before/After examples for supported
  checks, with no editing actions. Partial groups identify which checks are enabled and label
  examples as full-lens illustrations. Spanish Proofreading shows only Spanish spelling examples;
  unsupported lenses omit examples and explain why they cannot be activated. Info remains usable
  while checkboxes are disabled. The help portals outside clipped ancestors, prefers the editor side
  when it fits, and falls back above/below with bounded scrolling. Repeated scrolling inside help
  preserves its outer size; repositioning from content, ancestor scrolling, or window changes uses
  border-box dimensions including borders and scrollbar chrome, never shrinking cumulatively.
  Opening focuses Close; Escape or Close returns focus to the invoker, Tab/Shift+Tab resumes the
  row’s native focus order, and outside pointer/focus dismisses without stealing focus. Help
  consumes the first Escape in Pure without closing its parent picker. Only one lens help is open
  per view; document switches, owner closure, disclosure collapse and entering Pure release outgoing
  help. Live preference updates refresh content while preserving its Close button and focus.
  Existing subsets keep their exact saved check IDs: a mixed checkbox and visible **Partial** badge
  identify a partially enabled group, and its help and accessible checkbox description list enabled
  checks. Selecting a partial group enables all supported members; unchecking a fully selected group
  clears all its members. No rule, saved Ignore, dictionary word, or analyzer identity is removed by
  consolidation. There is no primary lens, redundant note-name heading, or writing profile.
  Selecting Directness enables advisory passive-construction checks directly, with bounded guards
  for reviewed technical process descriptions and meaningful modifiers. A passive that names its
  actor (“by X” in the same sentence) is always shown. Other passives are shown only when they
  cluster: at least two in one sentence or three in one paragraph region. A lone actorless passive
  is suppressed as “Single passive without a named actor”. Modifier advice has two concerns. Filler
  words are **Review filler word**. Vague degree, rate, frequency, amount and generalisation words
  (“generally”, “usually”, “slowly”, “several”, “various”) become **Be specific**
  (`style.vague-quantity`, legacy kind `style.modifier`), which asks for a number, date or source,
  whether they describe a change or an action. A reviewed list of intensifiers and sentence
  adverbs (“very”, “really”, “completely”, “honestly”) is shown wherever it appears. Every other
  modifier is shown only in a cluster of modifier findings, at least two in one sentence or three
  in one paragraph region, and is otherwise suppressed as “Single modifier; reviewed where several
  cluster”.

#### 7.7a.2 Proofreading, clarity, and inclusive checks

- **Proofreading — consistency** checks mixed `email/e-mail`, `website/web site`, `online/on-line`,
  `offline/off-line`, and `ebook/e-book` forms, ignoring ordinary sentence capitalization. It also
  checks exact mixed `PDF/pdf` and `HTML/html` capitalization. Both authored forms receive a finding
  with the alternative already used in the document; there is no imposed preferred spelling or bulk
  replacement. Identical term forms, quoted wording, code, destinations, and recognized identifiers
  do not create a term-consistency finding. Quotation punctuation belongs to **Formulaic writing**:
  `retext-quotes` 6.0.2 follows the prevailing straight/curly style of balanced outer quotations,
  with first occurrence breaking ties and the first quote of that style determining outer
  single/double nesting. Apostrophes independently follow the prevailing authored prose style,
  falling back to the quote convention. A single guarded edit changes only validated paired/nested
  delimiters and preserves the exact enclosed Markdown. Encoded/escaped delimiters remain advisory.
- **Proofreading — consistency** additionally uses `retext-sentence-spacing` 6.0.0 to suggest one
  space between same-line sentences and `retext-diacritics` 5.0.0 for optional accents in selected
  names and borrowed words. Spacing observations expand to adjacent words so the underline is
  usable; examples explicitly state the space counts. No gap crosses masked text or prose regions,
  and authored soft/hard line breaks remain unchanged. Both packages require safe contiguous
  mappings for Apply; encoded or discontinuous source remains advisory. Accented alternatives are
  contextual, preserve capitalization, and never apply automatically.
- Long-note analysis memoizes unchanged Slopless tokenization through a bounded per-analysis cache
  (4,096 entries, 2 MiB estimated weight), returning independent token copies and clearing on
  completion/failure. The pinned punctuation rule receives paragraph-local coordinates and reports
  against the original paragraph, avoiding document-prefix padding while retaining its exact
  relative findings. All 30 Slopless rules and other package coverage remain available. Exact
  paragraph-local retext/textlint results are reused across edits in worker caches capped at 8,192
  entries and 4 MiB each. The worker retains one note’s unchanged Markdown block maps, reparses safe
  paragraph/heading edits locally, and rebases UTF-16 positions. Structural changes parse the
  complete note; reference-context changes invalidate retained maps. Document-wide policy is
  recomputed from the complete current projection. Full-scan equivalence tests cover edits,
  paragraph moves/splits, protected Markdown and changing punctuation conventions.
- **Proofreading — grammar and punctuation** uses pinned `retext-indefinite-article` 5.0.0 for
  “a/an,” `retext-contractions` 6.0.0 for missing/misplaced apostrophes, plus local checks for
  spaces before `, ; : ! ?` and consecutive commas. Contraction fixes retain an existing apostrophe
  style or follow the prevailing prose style; correct contractions never become grammar warnings
  just for using straight/curly punctuation. Article context must include an adjacent prose word
  without crossing hidden quotes, code, or block separators. Ellipses and expressive `?!`/`!!`
  punctuation are not errors under this lens. It is a limited reviewed rule set: the UI explains
  that agreement checks cover selected pronoun patterns and selected contextual homophones; complex
  subjects and ambiguous meanings still need review. Article policy preserves reviewed
  consonant-sounding vowels (“a unicorn,” “a European”) and silent consonants (“an hour”), and
  withholds uncertain pronunciation/dialect families rather than guessing.
- **Clarity — readability** uses the existing parser’s sentence boundaries for paragraph
  sentence-length advice above 30 words and pinned `retext-readability` 8.0.0 for complex prose.
  Formula options are `age: 16`, `minWords: 25`, and `threshold: 5/7`; at least five formulas must
  agree before advising on a sentence of at least 25 words. Both checks omit headings, table cells,
  and sentences spanning excluded content. Length and formula estimates are separate concerns even
  on the same sentence; equivalent length observations merge with their sources retained. The pinned
  Microsoft sentence-length rule uses the same threshold; its anchor expands only to an eligible
  mapped sentence whose own verified word count exceeds 30. The local check retains coverage when
  the native tokenizer crosses a Markdown block boundary. Explanations distinguish measured length
  from formula estimates, which do not measure writing quality. Labelled general examples suggest
  splitting or simpler wording, with no Apply action, generated rewrite, or reading-grade score.
  Markdown formatting may split the projected text from the exact source; underline freshness uses
  the captured source slice while analysis retains the prose text.
- **Clarity — plain language** reviews native simplification matches as contextual advice. A
  reviewed table of phrases whose replacement is safe in any sentence offers Apply with its own
  replacements, whichever package reports the phrase: “in order to”, “due to the fact that”
  (“because”, “since”), “at this point in time”, “prior to”, “in the event that”, “in the near
  future”, “whilst”, “numerous”, and the forms of “utilize” and “commence”. Other matches are
  shown only for multi-word phrases (except bare “it is/was”) and a reviewed list of formal single
  words (“facilitate”, “subsequently”); everyday single words are suppressed as “Already plain
  wording”. Their message names up to three alternatives gathered from every package that
  reported the phrase, including a native substitution’s replacement, and the examples show each
  as **Possible wording**; a match the package would simply delete says so. A phrase finding
  strictly inside a wider visible phrase finding (“point in time” within “at this point in time”)
  is suppressed as “Covered by advice on the surrounding phrase”; findings on exactly the same text
  remain separate reasons in one entry. It also uses
  redundant-acronym fixes and broader cliché, jargon, archaic-wording, ambiguity, and word-choice
  advice. **Directness** adds optional opening, modifier, qualifying-phrase, and reader-assumption
  review. Difficulty words (easy/easily/simple/simply/just/basically/straightforward) are reviewed
  only in sentences that address the reader (you/your/let’s) or begin with a reviewed instruction
  verb, as is the concessive “of course”; knowledge words (obvious/obviously/clearly/everyone
  knows) are reviewed in any sentence; capitalized tone words inside titles are not. Reader-assumption findings use kind
  `style.reader-assumption` and still honor Ignore decisions saved under `language.inclusive`.
  Emphatic punctuation (“!!”) is **Formulaic writing** advice. Seven write-good, fourteen proselint,
  and six Microsoft rules are bundled; their complete included/excluded inventory and contextual
  guidance contract are in [WRITING_PACKAGE_REVIEW.md](WRITING_PACKAGE_REVIEW.md). These style rules
  never expose native replacement actions directly; the separate grammar allowlist validates its
  reviewed literal replacements.
- **Inclusive language** (`inclusive`) is independently selectable and English-only, using
  `retext-equality` 7.1.0. Only reviewed generic roles/expressions offer Apply: chair titles,
  mankind, manpower, man-made, blacklist, and whitelist. Every gendered occupation the package
  pairs (“-man/-woman”, “-men/-women”) is advice, except folklore, history and idiom (caveman,
  nobleman, henchman, statesman); so are the marked feminine roles (waitress, stewardess, authoress,
  poetess) but not their neutral partners, “freshman”, “sanity check” and “handicapped”. “Master”
  and “slave” are advice only when both occur in one paragraph region. A local check reports the
  possessive of a reviewed role (“the policeman’s union”), which the package tokenizer misses.
  Advice names up to three alternatives in its message and as **Possible wording** examples, never
  as an edit. Reader-assumption tone words belong to Directness. Personal pronouns, neutral identity labels, diagnoses, and other unreviewed
  upstream equality suggestions are withheld. An exact safe source mapping is necessary but not
  sufficient for Apply. No inclusive checks are selected automatically, and there is no bulk
  replacement or global style-rule ignore.

#### 7.7a.3 Analysis language, lens configuration, and formulaic writing

- **Analysis language** is the first control, using the existing Settings-style select-only
  combobox, and belongs to this document: **None** disables checking, **English US** (`en-US`) and
  **English UK** (`en-GB`) support all selected checks, and **Spanish** (`es`) supports only the
  spelling checks in Proofreading. Selecting a language clears unsupported check IDs. A group with
  no supported checks is unchecked and disabled; Proofreading stays available for Spanish and its
  description explicitly says only spelling is available. Hovering a disabled checkbox or its label
  shows the shared themed tooltip with its specific reason: choose an analysis language, use a
  supported English variant, wait for preferences to load or apply, or retry a failed load. The
  input exposes the same accessible description. Reasons update with the current state and disappear
  when the lens becomes available; clicking never enables an unavailable lens. Switching back leaves
  cleared checks off until explicitly selected again; Proofreading becomes Partial when only its
  spelling checks remain selected in English. None unchecks and disables all lens checkboxes. Older
  saved unsupported choices are likewise shown unchecked on load, without writing preferences until
  an explicit change. Only the existing None, English US/UK, and Spanish options are offered. Legacy
  frontmatter no longer overrides language or enables/disables spelling. New notes start with no
  lenses and language None.
- Version 3 `.config/writing-lenses.json` retains the nine internal check IDs for lossless
  document/default compatibility; the five UI groups expand to supported IDs only on explicit
  selection. It stores document choices by path:
  `{"version":3,"preferences":{"lenses":[],"language":"none"},"documents":{"Memo.md":{"preferences":{"lenses":["spelling","direct"],"language":"en-US"}}}}`.
  Root preferences are fallback defaults for unsaved document choices. The **Apply to all
  documents** button immediately follows **Choices saved for this document.** and atomically copies
  the combination and language to defaults and every saved document entry, retaining extension
  metadata. The controller disables changes while applying, drains earlier per-document saves before
  the bulk write, updates cached notes after success, and offers retry on failure. No Markdown is
  changed. Versions 1/2 migrate primary plus overlays to equal lenses and retire the profile only on
  explicit save; read never writes. Rooted atomic writes preserve unknown fields and other
  documents, reject corrupt/newer schemas, and never commit. Saves are serialized/coalesced per
  document; switching notes does not move pending loads/saves to another note. Save errors keep
  choices and offer **Retry**, including after returning to that note. Load errors disable its
  controls until retry succeeds. Explicitly unchecking all lenses saves an empty combination rather
  than inheriting defaults.
- Inclusive language additionally admits 43 reviewed native pattern IDs as advisory-only
  occupational, expression, and accessibility checks. Existing safe alternatives remain individually
  applicable; personal pronouns, neutral identity descriptions, and diagnoses are not inferred or
  rewritten.
- **Formulaic writing** is an opt-in English lens using Slopless 0.2.38 with 30 explicitly selected
  rules plus five Figaro-local frames; the [complete inventory](WRITING_SLOPLESS.md) records all 47
  exclusions. It reviews stock rhetoric, clichés, clustered promotional vocabulary (at least four
  different listed words close together, never a single word), contracted “isn’t just … it’s” and
  “not about … about” reframes, journey/marathon aphorisms, “In today’s fast-paced …” openers,
  rhetorical fragment questions (“The result?”), wordiness, complex-word density, redundancy, repeated
  openings/transitions/words, layered qualifications, exclamation density, em dashes with no
  whitespace on either side, emphatic punctuation from proselint, and `retext-quotes` quotation
  marks and apostrophes that differ from the note’s prevailing straight or curly style. Consistent
  authored punctuation is preserved; quote and apostrophe conventions are inferred independently and
  recomputed from the current note after incremental edits. A paragraph whose only exclamation marks
  form one run (“!!”) receives emphatic-punctuation advice without a second exclamation-density
  finding. Slopless `smart-quotes` is excluded because it duplicated the same marks; Ignore
  decisions saved for a curly apostrophe under it still apply to the apostrophe-style finding.
  Findings are advisory with contextual examples and persistent reversible Ignore, with no
  Slopless-generated Apply/Fix all or AI-authorship score. Shared concerns retain their contributing
  lenses; only an enabled lens may supply a reviewed Apply action. Different concerns on the same
  span stay separate; identical occurrences share a card. Slopless rules use protected prose; quote
  style uses the typography projection and its mark-only fix. All rule code initializes eagerly and
  executes in the background prose worker after debounce; stale results never reappear after typing.
- Long-note analysis memoizes unchanged Slopless tokenization through a bounded per-analysis cache
  (4,096 entries, 2 MiB estimated weight), returning independent token copies and clearing on
  completion/failure. The pinned punctuation rule receives paragraph-local coordinates and reports
  against the original paragraph, avoiding document-prefix padding while retaining its exact
  relative findings. All 30 Slopless rules and other package coverage remain available. Exact
  paragraph-local retext/textlint results are reused across edits in worker caches capped at 8,192
  entries and 4 MiB each. The worker retains one note’s unchanged Markdown block maps, reparses safe
  paragraph/heading edits locally, and rebases UTF-16 positions. Structural changes parse the
  complete note; reference-context changes invalidate retained maps. Document-wide policy is
  recomputed from the complete current projection. Full-scan equivalence tests cover edits,
  paragraph moves/splits, protected Markdown and changing punctuation conventions.

#### 7.7a.4 Punctuation checks, Vale engine, and local workers

- **Proofreading — grammar and punctuation** uses `@textlint-rule/textlint-rule-no-unmatched-pair`
  2.0.4 to flag unmatched opening marks with advisory examples, without guessing where to insert a
  closer. This is not a complete nesting, lone-closing-mark, or curly-English-quote validator.
  **Proofreading — consistency** uses `textlint-rule-terminology` 5.2.16 with 29 reviewed technical
  names defined in `core/writingTextlintModel.js`, including JavaScript, GitHub, MongoDB,
  PowerShell, and WordPress; its default terms and external file configuration are disabled. Exact
  safe fixes preserve each name's canonical capitalization. **Clarity — plain language** uses the
  pinned `Microsoft.Acronyms` Vale rule for unexplained three-to-five-letter uppercase acronyms,
  retaining its familiar exceptions plus ATM/PIN. Definitions anywhere in eligible prose count,
  including before or after first use; matching lowercase expansions such as “service level
  objective (SLO)” also work across soft wraps within one projection region. Words that spell out an
  acronym in a forward or reverse definition receive no wordiness advice. Definitions cannot bridge
  protected content. Ordinary lowercase headwords from the bundled English dictionary also suppress
  capital-word false alarms such as KEEP/SHORT. Hyphenated expansions contribute separate initials,
  including conventional eX initials such as user-experience design (UXD). Reverse definitions such
  as “SLO (service level objective)” and plural forms such as “Digital Object Identifiers (DOIs)”
  also count. A limited noun-of-noun reorder recognizes “automatic insertion of semicolons (ASI)”.
  Recognition is syntactic and does not validate an expansion’s meaning. Acronym advice includes a
  labelled general example and Ignore, never a guessed expansion or automatic replacement. No
  number/unit spacing rule is bundled; `8.1Mib`, `10MB`, and `20ms` remain untouched.
- Vale is compiled from adapted, pinned source into the Go backend. Its 42 bundled YAML rules,
  pinned grammar dictionary, 214 pure Go grammar checks, part-of-speech tagger, and local sentence model initialize eagerly
  in memory; no executable extraction, helper process, host configuration, or vault text file is
  needed. Initialization never gates typing or shutdown.
- Eager local workers run the pinned retext/textlint checks and existing conservative nspell logic;
  the embedded Go Vale engine runs the selected write-good/proselint/Microsoft/Harper rules and
  Figaro grammar checks. The Plain language, Directness, Repetition, Consistency, Readability,
  Grammar & punctuation, and Formulaic writing check families independently request Vale through
  their UI groups, including when enabling a lens after cached results that lacked native evidence.
  The textlint kernel and plain-text parser initialize before worker readiness; an initialization
  failure is retryable. No engine download or remote analysis occurs at runtime. The application
  controls Vale configuration and does not load vault/host styles. Dependency pins and the reviewed
  phrase set are recorded in [WRITING_ENGINE.md](WRITING_ENGINE.md).
- Shared wording policy suppresses isolated synonym-list matches for reviewed familiar vocabulary
  while preserving useful phrase shortening and complex-word advice. Meaningful
  manner/frequency/degree and passive contexts are bounded pure decisions. Passive guards cover
  reviewed technical subjects, elliptical API descriptions, timed maintenance, physical/location
  states and possessive-gerund reactions; explicit actors remain reviewable, including after a time
  or location. Meaningful “there is/are” quantity/location, availability and no-reason/no-need
  statements stay unmarked; weak introductions such as “there is a need to” remain reviewable.
  Hidden prose, sentence breaks and paragraph breaks cannot supply the missing context. Independent
  grammar findings retain their corrections at overlapping positions.

#### 7.7a.5 Configuration signature and prose projection

- The mapping/configuration signature is version 29 and includes package pins, editorial policy
  version 11, spelling vocabulary version 7, reviewed terminology/acronym exceptions, and readability
  thresholds. The signature also pins curated Harper 0.1.0 and Figaro grammar policy 13. Fifteen
  reviewed Vale-port rules and 214 conservative Go checks are enabled under Proofreading; original
  Harper Rust/Wasm is not bundled. The [grammar contract](WRITING_HARPER.md) defines the selected
  inventory, adapted participle, suppose, and modal rules, morphology, exact-span actions, per-rule
  Ignore identity, duplicate-article suppression, and clause-level withholding around hidden
  contextual text. The first 28 added Figaro checks cover reviewed verb constructions, number/mass
  nouns, its/their/your contractions, then/than and to/too, contextual word choice, verb
  complements, and possessive/plural forms. Replacements preserve capitalization and authored
  apostrophe style. Cross-line or noncontiguous edits remain advisory, and conflicting modals never
  receive a guessed replacement. Five further checks cover compound subject pronouns, initial
  have/am questions, and advisory adjacent-pronoun conflicts. Broader noun/verb and homophone
  contexts preserve object pronouns, possessive gerunds, proper-name modifiers, psychological
  affect, weighting samples, and dialect variants. Reviewed contraction corrections suppress
  overlapping generic determiner advice at the same position. A further 60 checks cover reviewed
  idioms, prepositions and gerunds, double-degree adjectives, split words, ordinal suffixes,
  personal-pronoun capitalization, comma spacing, and number-day compounds. Conditional
  counterfactuals receive advice only. Literal phrase meanings, mathematical variables, numeric
  separators, and uncertain lexical contexts are withheld. Split-word corrections suppress competing
  agreement only at the same occurrence. A further 60 contextual usage checks cover selected
  prepositions, common expressions, word choice, word boundaries and possessive/verb constructions.
  A separate noun-subject rule checks determiner/common-noun phrases and follows their head across
  one bounded prepositional modifier; collective, nominalized-adjective, invariant, coordinated,
  relative and mandative readings remain withheld. Countability now covers fewer → less for reviewed
  mass heads, preserving countable compounds such as fewer traffic jams. Accepted variants such as
  suffice to say, none the less, and intransitive crave for remain unchanged. Full native Harper
  parity remains out of scope.
- The prose worker retains the complete projection and raw observations; only Vale’s prose input and
  resolved review data cross into the UI. Resolution, suppression matching, display continuity, and
  card grouping run in that worker. A separate eager decision worker tracks saved and pending
  anchors and computes inactive IDs; the view never scans source to determine activity. Typing
  handlers only capture immutable document references and numeric changed ranges, with coalesced
  task scheduling rather than input-task or microtask scans. Worker failures never fall back to
  UI-thread analysis. Resolution explicitly states whether completed prose evidence is required; a
  replacement worker rebuilds a missing source cache before claiming completion. A failed rebuild
  keeps independent spelling results and reports partial failure with Retry analysis, excluding
  unmappable Vale results. Later engine success cannot silently hide that unresolved failure. Each
  run owns an immutable buffer ID, revision, exact source, effective configuration/version
  signature, and generation. Snapshot and decision bookkeeping waits for 100 ms of quiet; the
  analysis coordinator then applies its 500 ms debounce to one active/latest request. Explicit
  configuration changes start promptly; unchanged-input presentation changes reuse evidence.
  JavaScript worker initialization retains a five-second deadline; eager native rule initialization
  remains independent of editor readiness. Analysis receives a source-size budget: two seconds per
  started 64 Ki units, with a five-second minimum and thirty-second maximum (UTF-16 units in
  workers, UTF-8 bytes in Vale). Resolve/recovery jobs use their nested document source for the same
  budget. Cancellation returns to the caller immediately and discards obsolete results. Prose and
  spelling workers cancel cooperatively without reloading packages or dictionaries; the next job
  waits for cancellation acknowledgement, and timeout/error still terminates the worker. Native Vale
  reaches cooperative checkpoints on its one worker, with at most one queued replacement and bounded
  intermediate work. Saving and shutdown never wait for that worker. Successful current results
  survive another engine's failure and are labelled partial while remaining checks run or fail.
  Disabled, unsupported, analyzing, complete, failure/retry, and no-selected-lens states remain
  distinct.
- A mapped Markdown prose projection excludes frontmatter, code, diagrams, math, blockquotes, link
  destinations, URLs, explicit paths, recognized filenames/identifiers, and balanced straight/curly
  single or double quotations within a prose block. Escaped quotes and in-word apostrophes are not
  delimiters; unmatched quotes remain prose. Wiki targets, fragments, and complete embeds are
  protected by the shared target-first syntax parser, including hidden destinations behind aliases.
  Safe explicit aliases remain prose. Spelling applies the same wiki protection alongside its
  independent exclusions. Source ranges are half-open UTF-16 offsets; Vale's one-based inclusive
  code-point spans are converted explicitly. CRLF, entities, escapes, and markup keep source
  mappings. Markdown drops the indentation of a wrapped line, such as a list item's continuation,
  and spaces before a line ending from the text; those characters map to no prose, the wrapped
  prose is reviewed like any other, and a finding that spans them is advice without Apply. Text
  that GFM splits after parsing, such as a bare URL in square brackets, has its
  source positions recovered from the surrounding source; text that cannot be recovered is left
  out of review rather than guessed. Discontinuous or ambiguous phrase mappings never offer edits.
  A separate typography projection exposes quotation delimiters only to quote-style review; its
  special fix validates every changed delimiter and leaves enclosed source bytes untouched.
- Exact equivalent observations merge while retaining provenance. Native and local comma-spacing
  observations with the same minimal source edit share the local occurrence identity and one Apply
  action even when their surrounding text ranges differ; distinct replacements or intentions remain
  separate. A narrow passive participle may merge with its uniquely anchored auxiliary phrase;
  overlap alone never merges findings. Unknown rules or invalid ranges are rejected with retained
  reasons and partial status. Unreviewed simplifications stay visible as contextual advice without
  unsafe actions; persisted review suppressions remain in bounded run evidence. Conflicting
  editorial goals withhold actions; safe alternatives for one goal remain separate choices. There is
  no confidence score or whole-passage rewrite.

#### 7.7a.6 Editor underlines and ignore or accept decisions

- Current eligible words/phrases receive editor underlines in two tiers. Proofreading findings
  (spelling, repetition, consistency, grammar) are corrections and use a continuous
  `--warning-color` line; findings from the other lenses are suggestions and keep the dotted
  link-color treatment, so the tiers differ by pattern as well as color. A range covering a
  correction is a correction. Findings on exactly the same text become one mark and one entry that
  lists each reason (title and message) with one example per concern; each **Apply** routes to the
  finding that offered it, **Ignore this occurrence** records every covered finding, and such an
  entry never offers **Apply to all**. Per-lens counts still count each underlying finding. Hover opens the approved menu surface with an explanation, readable before/after
  wording for available fixes, verified **Apply** choices, and **Ignore this occurrence** saved for
  this document. Actions precede one before/after comparison. The first two replacement choices are
  visible; **More alternatives** reveals the rest and focuses the first newly exposed choice. Hidden
  choices do not participate in Tab navigation. Overlapping findings share the popup. Put the caret
  in a marked range and press **Ctrl/Cmd+.** to open and focus its first action; Tab/Shift+Tab
  traverse actions, leaving at either end returns to the editor, and Escape closes it. The shortcut
  is consumed even while no current suggestion is ready, avoiding a native emoji-picker fallback.
  Writing popups remain inside the visible editor/viewport intersection, clear of the sidebar. Hover
  does not move the caret. Source edits close popups synchronously and invalidate edited-paragraph
  and document-dependent marks. Unchanged-paragraph underlines map through edits and remain
  display-only, with disabled popup actions until fresh checks arrive. Structural Markdown changes
  (including fences and reference definitions) invalidate all underlines. All actions also
  revalidate their displayed snapshot. Results remain available inline while the pane is closed or
  suppressed in Pure mode. Decorations mark existing text and introduce no replacement widgets or
  saved syntax. Existing ordinary-link, explicit wiki-alias, and reference-link widgets receive
  label-only dotted marks and the same hover actions; hints crossing a label retain their original
  finding identity. The popup retains link destination/title information. Normal link activation and
  source/cursor transitions stay intact; destinations and reference definitions remain protected.
- **Ignore this occurrence** and **Accept “ACRONYM” in this document** persist in version 1
  `.config/writing-decisions.json`, keyed by note path and analysis language. Acceptance suppresses
  all current/future undefined-acronym occurrences in that document, while other advice stays
  active. Occurrence records contain the canonical kind, exact source text, and up to 64 UTF-16
  units of surrounding context on each side (surrogate boundaries stay intact). The initial
  immutable source snapshot reaches the note’s review controller before the first edit is tracked,
  even when the editor mount event precedes controller selection. Known source edits outside the
  target refresh its context and queue a debounced reanchor save. Reload requires one full-context
  match or exactly one candidate supported by an unchanged side of at least 12 trimmed characters
  and two words that itself appears only once in the source. Actual CodeMirror changed ranges govern
  remapping; touching/deleting the target stores `exactOnly: true`, which disables fallback but
  allows original-context Undo to reactivate it. Ambiguous full contexts never fall back to a
  guessed offset; changed targets and unidentifiable occurrences stay visible. Ambiguous identical
  contexts are refused when creating a decision. A stale action cannot create a decision for a
  different source or document. Renames and moves performed inside Figaro transfer both document
  lens preferences and review decisions to the new path, including descendant notes and merge
  collision names. Stable decision IDs, language, anchors, exact-only status and unknown fields
  survive, with Restore still available after restart. A storage barrier drains active writes before
  the native mutation and routes queued writes through the retained controller's updated path. The
  rooted adapter validates both records before moving, serializes with ordinary writing-state
  writes, and restores prior metadata on write/path/link-rewrite failure. Existing destination
  writing entries are never overwritten; conflicting or malformed records stop the operation.
  External filesystem renames are not inferred.

#### 7.7a.7 Grammar-gap policy, saved decisions, and dictionary

- **Masked-text policy:** A grammar finding is withheld only when its clause (the words between
  two punctuation marks) holds a hidden quotation, technical name, link target or hard line
  break, because the native engine sees those as spaces. Inline code, mathematics and images end
  a clause without withholding it, so “Run `npm test` first. She go home.” and “Less queries hit
  the `db` table” are reviewed. A code span that opens a sentence stands for its first word:
  “`git` lets go of the lock” is not an invitation. MissingBe, MissingArticle,
  NounSubjectAgreement and PastTimeTense read part-of-speech tags and also need their sentence
  free of hidden words. Other clauses and sentences of the same paragraph stay eligible.
- **Quantity policy:** QuantityPlural, new in grammar policy 13, changes a singular everyday noun
  to its plural after “many”, “several”, “various”, “numerous”, “these”, “those”, “a few”, “a lot
  of”, “lots of”, “a couple of”, “a number of” and the numbers two to twelve (“two brother” →
  “brothers”, “many car in the street”, “these book are”). The noun must end its phrase: “a two
  bedroom house”, “ten minute walk”, “many student loans”, “many bus and metro passes”, “a lot of
  building has been done” and invariant or unit nouns (“many fish”, “these kind of”) remain.
- **Narrowed checks:** Policy 13 stops these correct sentences from being reported: “wherever you
  want and rest” (MissingTo), “visit her cousin”, “going to dress”, “make conversation”
  (MissingArticle), “That decision must have been difficult”, “The one she likes is…”, “The rest
  of the players are…” (NounSubjectAgreement), “She intended to…”, “He fed the cat”
  (PronounVerbAgreement), “They said that women should…” (AWomen), “You're storing strings”
  (PossessiveYour), “It's widely used so nobody minds”, “it's something everybody wants”
  (ItsPossessive), “for you and your family” (YourPredicateAdjective), “There's data in the
  buffer” (ThereIsAgreement), “as fast as he can to catch the bus” (ModalVerbForm), “I am writing
  about my stay last week” (PastTimeTense) and “going too far” (ToTwoToo).
- **Article-choice policy:** Grammar policy 13 also lets a MissingArticle finding offer
  “the” alone where the sentence decides it (a superlative, “same”, an ordinal after “be”, a
  definite adjective, a thing there is one of here such as “open window”, a country name),
  “a”/“an” alone where it decides that (a profession or description after “be”, “there is”), and
  otherwise both as separate Apply actions, the more likely first (“I bought car” → “a car” or
  “the car”). The reviewed countable nouns grow from 222 to 570, and those that may follow any
  verb from 152 to 511; mass and dual nouns, nouns used bare in idioms, titles, body parts and
  names that technical prose uses bare stay out. The check also reads a short noun subject (“My father bought new car”), “there is” and
  “is there”, a verb whose preposition takes a place (“looking for apartment”, “stayed at hotel”),
  a clause without “that” (“pen I can borrow”) and a comparative (“bigger table”). Note-style lines
  without a subject remain unreviewed.

- **Learner-error policy:** Grammar policy 12 adds 29 independently authored checks for tense
  choice, articles and word order. Each needs a marker that leaves one reading: a finished time
  (PastTimeTense “Yesterday I go” → “went”; PerfectWithPastTime “have seen him yesterday” →
  “saw”), “since” with a starting point (SincePresentTense “live here since 2010” → “have
  lived”), a time or condition clause (FutureInTimeClause, ConditionalWould), a subject and verb
  around a bare countable noun from a reviewed list (MissingArticle “She is teacher”, “It is good
  idea”, “one of best movies”, “in morning”), a question mark (QuestionWordOrder “What you are
  doing?”), or a verb that governs an indirect question (EmbeddedQuestionOrder “I don't know what
  is it”). The others are StativeProgressive, BeBaseVerb (advice only), BornPast,
  GerundAfterVerb, AgeHave, MakeToDo, TellSay, WantThat, ThereHave, UnneededArticle,
  AdverbBeforeObject, EnoughOrder, TooMuchAdjective, FrequencyAdverbOrder, VeryWithVerb,
  MissingSubjectIt, NegationWithoutDo, ForToInfinitive, SameAs, OthersBeforeNoun and MissingBe.
  MissingBe (“She very happy”), MissingArticle after any verb (“Can you open window?”) and
  noun-subject verb forms (“My brother go”, “The students goes”, “Yesterday my brother go”) use
  the part-of-speech tagger and also require the dictionary to allow the reading it chose. A line
  with no subject (“Call doctor”, “Fix bug in parser”) is a note, not an error. The policy widens
  DidPast (“Does she likes”), MassNouns (“a good news” → “good news”), SubjectPronoun (“I and my
  friend”), ModalVerbForm (“can't to come”), BeAgree (“am not agree”) and NounSubjectAgreement.
  It also reads as plural the regular plurals that the dictionary labels singular
  (“definitions”), and NounSubjectAgreement no longer takes a number or a word inside a relative
  clause as the head noun. Minimal pairs are recorded in `docs/WRITING_HARPER.md`.

- **Everyday-error policy:** Grammar policy 11 adds seventeen independently authored checks:
  WhoseWhos, BareParticiple (“I seen” → “saw”), ReasonIsBecause, PluralApostrophe (“the report’s
  are” → “reports”), PastPassed, WhomWho, ModalVerbForm (“should has” → “have”), BeAgree,
  DependOn, InterestingInterested, ExplainTo, BorrowLend, ThankGod, AWomen, BearWith,
  MoreComparative (“more easy to use” → “easier”) and EveryPlural. It widens the reviewed cues of
  ToLoseTooLoose, NounVerbConfusion (“a strange affect on”, “will not effect our plans”),
  PossessiveYour, YourPredicateAdjective, PronounVerbAgreement (“he don’t”), PronounInflectionBe
  (“we was”), NounSubjectAgreement (“people is”, “each of the students have”), SubjectPronoun (“me
  and him went”), ThenThan, ToTwoToo, WereWhere, LessFewer, MissingTo and UseToUsedTo, and a
  possessive is no longer the head noun for NounSubjectAgreement. Each needs a reviewed cue on
  both sides and keeps the minimal pairs recorded in `docs/WRITING_HARPER.md`.

- **Common-error policy:** Grammar policy 9 adds independently authored WeatherWhether,
  CompoundObjectMe (“to Ana and I” → “and me”), LessFewer (plural count nouns only; mass nouns,
  measures and “less” meaning minus stay unchanged), TimePossessive (“last years prices” →
  “year’s”, following the note’s apostrophe style) and advisory-only CouldCareLess. It broadens
  ItsContraction (clausal “Its not clear/obvious/worth”), TheirToThere (“their is/are” opening a
  clause after a comma, including list items), NounVerbConfusion (finite “effects/effected” with a
  person or performance object) and CommaSplice (regular past verbs followed by an adverb or
  object). Each keeps the minimal-pair guards recorded in `docs/WRITING_HARPER.md`. Policy 10 adds
  no check: PronounVerbAgreement leaves a reviewed adverb or preposition after “he”, “she” or “it”
  alone (“It still works”, “He better go”, “He past the exam”) and inflects a word that is usually
  an adjective or particle, or “like”, only before an object (“She clean the house”).

- **Document-gap policy:** Grammar policy 8 adds independently authored CountableAmount and
  advisory-only CommaSplice checks. CountableAmount spans the complete visible “amount of
  times/requests/errors” phrase, including “an” when it needs to become “a”; measured amounts and
  noun compounds remain unchanged. CommaSplice establishes bounded finite-clause context, permits an
  opaque technical subject, and preserves conditional/relative clauses, short rhetorical lists,
  parenthetical remarks and serial coordination. These two checks explicitly use local source
  eligibility; every other grammar rule needs its own clause free of hidden text. No punctuation rewrite is
  guessed. Perfect “had saw” becomes “had seen” only with an explicit object and bounded reviewed
  adverbs; tool nouns remain intact. Technical spelling recognizes args, backoff, Ctrl, debounce,
  fn, lifecycle, SIGINT, unref and WHATWG, including regular reviewed compounds. PascalCase and
  dotted members with an internal-capital identifier segment stay opaque, while ordinary
  “Hello.World” and slash/dot spelling errors stay eligible. Literal temporal “just,” bird-food
  phrases, exposed weather conditions, tired states and observed past scenes do not receive
  mismatched tone/cliché/actor/generalization advice. Other meaningful review remains selected by
  its existing lens.
- **Saved review decisions** appears in both the pane and Pure picker. Its disclosure lists 25
  records at a time, with **Show more saved decisions**, and per-record **Restore suggestion** or
  **Review acronym again** buttons. Occurrence rows show context and mark unidentifiable targets
  **Inactive**. Records remain removable even when their source text no longer matches or their lens
  is disabled. New decisions take effect only after successful persistence; known source edits
  asynchronously update existing and pending anchors and queue metadata-only saves. New Ignore
  actions reconcile edits made during storage and persist their safe anchor before finishing.
  Pending storage commands remain immutable for idempotent retry. Background tracking errors keep
  review unavailable and offer Retry review decisions; source edits remain queued for safe recovery.
  Loading/saving and errors are visible. **Retry review decisions** retries a load or the same
  uncertain pending mutation; **Reload saved decisions** reconciles an uncertain result and releases
  it. Repeated reload requests share one operation. Reload waits for the active tracking job before
  installing the loaded decision set, matches tracked records by ID, and drains subsequent edits
  against that set without rewinding the source. Failed tracking leaves its edit queued for
  recovery; removed records cannot reappear from an older response. A concurrent load failure always
  exits Loading into a retryable load state, independently of tracking errors. Retry reloads the
  authoritative decisions before draining queued edits or retrying an uncertain command; a failed
  load never resumes tracking against the old set. Definite record/file-capacity rejections explain
  how to make room, release the rejected command, and permit Restore without restarting. Decisions
  are not copied by **Apply to all documents**. Per-document use cases isolate delayed responses and
  reject overlapping mutations; rooted read/modify/write preserves other documents and unknown
  fields, refuses corrupt/newer data or colliding IDs, and atomically writes private permissions
  without changing notes or Git refs. Identical commands are idempotent. Limit 1,000 decisions per
  note and 16 MiB per file; oversized records are refused.
- Spelling findings also offer **Add to dictionary**. Version 1 `.config/spelling-dictionary.json`
  stores `{"version":1,"words":[]}`. Matching is case-insensitive, normalizes curly apostrophes and
  canonically equivalent Unicode accents to NFC, and applies across notes in this vault and across
  restarts. English US/UK also accept each saved base word’s regular noun plural (`-s`, `-es`,
  consonant-`y` to `-ies`) and singular/plural possessives, including terminal straight/curly
  apostrophes after an accepted s-ending base or plural. This also applies to existing dictionaries
  without rewriting them. Adding a singular possessive also accepts its base and regular plural
  family. Adding an s-ending terminal possessive also accepts the unpossessed spelling without
  guessing a singular. Other internal-apostrophe entries remain exact; irregular plurals, verb
  endings, and prefixes are not inferred. Spanish keeps exact-word matching. Lookup normalization
  preserves original note text and UTF-16 offsets. The pure plan accepts s-ending terminal
  apostrophes and validates one NFC-normalized word (at most 256 UTF-8 bytes) and at most 10,000
  accepted words, deduplicates additions, and preserves unknown fields. The rooted adapter
  serializes read/modify/write under the settings lock and atomically saves with private
  permissions. Missing dictionaries read as empty without a write; malformed/newer files and outside
  symlinks are preserved and rejected. A save failure leaves existing effective words and the marked
  suggestion intact, displays a retryable error, and never rewrites note text. Proofreading owns all
  spelling marks and right-click spelling actions. Both honor accepted words; deselecting the lens
  stops spelling review.
- Contraction checks distinguish “their/your/its going to be” from possessive gerund subjects with a
  later finite verb. “Their going to be late” can become “They're going to be late”; “Their going to
  be late worried us” stays unchanged. The bounded context includes infinitive passive/perfect
  auxiliaries and negation/modifiers; it is not a full clause parser.

#### 7.7a.8 Findings pane, apply actions, and Pure mode

- Findings group by sentence within a prose block, falling back to the block. Groups follow source
  order; findings are advisory and ordered by position, kind, and deterministic occurrence key.
  Cards list corrections before suggestions under quiet **Corrections (N)** and **Suggestions (N)**
  headings, each tier in document order.
  Counts include unique eligible findings, independent of evidence count. Each suggestion uses the
  approved rounded, borderless `.ui-suggestion` background, with shared standard buttons for its
  actions. The presentation combines identical kind/intent/text/message/replacement sets into one
  card, retaining every occurrence. Previous/Next cycles the card’s selected source occurrence. The
  pane mounts four distinct cards initially and adds four with **Show more suggestions**,
  independent of passage size; counts distinguish suggestions from occurrences. **Details** explains
  why the rule fired, its limits, and reasons to retain wording. Raw evidence is built only on
  opening **Technical diagnostics**. Automatic results never move the editor selection.
- Selecting a finding focuses its exact source range in CodeMirror. **Apply** synchronously checks
  owner, revision, configuration, source text, range, and mapping; mismatch changes nothing,
  announces a refresh, and reruns analysis. A verified contiguous phrase edit is one isolated normal
  undo transaction. Passive advice includes a labelled general before/after example but has no
  automatic edit. **Apply “…” to all N occurrences** is available for identical single-choice
  terminology, explicitly reviewed spelling corrections, reviewed complex-word/wordiness,
  punctuation-spacing, repeated-comma, or sentence-spacing suggestions after all running checks
  finish. It validates every range against the same source/snapshot, rejects stale or overlapping
  plans without any edit, and dispatches one isolated Undo/Redo transaction. Contextual advice,
  article/quote edits, ambiguous alternatives, and mixed-form consistency remain individual.
  **Ignore this occurrence** changes no source and follows the durable language/path-scoped decision
  contract above. Display identity follows unchanged occurrences independently from edit authority.
  Row removal moves focus to an available finding or the results container.
- Pure suppresses the existing pane intact. Its transient title-bar lens button or the same shortcut
  opens a temporary picker using the same controls and saved choices. Escape closes the picker,
  restoring its trigger; outside pointer input closes without stealing focus. Leaving Pure restores
  the mounted pane. Compact normal windows reuse the right-pane overlay so the editor retains usable
  width.

The pane omits passage excerpts and the repeated hover/shortcut hint. Each suggestion title includes
an accessible source-link icon; activating it selects that occurrence in the editor. Apply, Ignore,
and Details use the approved standard button surface. Repeating the selected Calendar Timeline
control returns to Month; repeating Gantt returns to Board.

### 7.7 Document Outline
- The compact top-right Outline launcher is hidden for non-Markdown files, and remains visible and
  highlighted while Document outline owns the right pane. A Markdown note without headings keeps it
  visible but disabled with an explanatory tooltip and accessible description. While sticky headings
  are visible, its grid row follows the complete hierarchy so the control never overlaps a heading.
- Every mounted Markdown buffer also shows compact **Raw Markdown**, **PDF**, and **Writing lenses**
  icon launchers, in that order directly beneath Outline. They reuse the approved icon button,
  remain available when a note has no headings, toggle their shared right-pane mode, expose
  `aria-expanded`, and disappear with the complete launcher rail in Pure mode or when the shared
  editor does not own the active tab.
- Clicking an Outline, Writing lenses, Raw, PDF, or History launcher while the editor is focused
  preserves typing focus and the cursor when opening, switching, or closing the pane.
  Keyboard/assistive activation retains normal entry behavior, including focusing the current/first
  Outline heading or Writing lenses controls. Explicit clicks inside the sidebar take focus
  normally; deferred pane updates must not refocus the editor over those clicks.
- Its nested-list glyph communicates heading hierarchy and remains visually distinct from the
  panel-shaped workspace-sidebar toggle.
- Opening it renders typed heading buttons indented relative to the shallowest heading. The active
  button has `aria-current="location"`.
- Heading navigation observes actual changes to sticky-strip height so late layout cannot cover the
  target. It does no frame polling, makes at most six height-triggered corrections, and releases the
  observer on the next user input or source/tab change. Pending corrections also reject a changed
  cursor or editor owner.
- Clicking or pressing Enter on an outline or sticky-hierarchy heading moves focus and the normal
  CodeMirror cursor to that source heading and aligns it at the top of the available editor
  viewport, below any sticky headings. Navigation respects the document's scroll limits and leaves
  source unchanged. A later tab switch, History opening, Raw Text Preview opening, PDF Preview
  opening, Writing lenses opening, or × close releases the pane without changing note content.

---

## 8. Vim Mode

### 8.1 Activation
- Toggle via the Settings tab's **Enable Vim** checkbox.
- Uses `@replit/codemirror-vim` and its engine `@replit/codemirror-vim-core`
  (vendored under `frontend/vendored/@replit/`).
- Enabled or disabled at runtime through a preloaded CodeMirror `Compartment`
  — no module loading or page reload is required.
- Preference persisted to `vault/.config/settings.json` (`"vim": true/false`).
- The persisted preference is loaded once inside the pre-editor startup
  hydration barrier and is the single source of truth for both the Settings
  switch and live editor. A restored buffer's first visible and interactive
  frame therefore already has its requested Vim mode; no Standard-mode
  keystroke window precedes it. If
  startup opens on the workspace overview before an editor exists, the requested mode is applied
  when the first file creates the editor. Reopening Settings never re-applies
  a stale value. A persistence failure restores the last confirmed setting in
  both the switch and editor.
- Standard mode keeps the normal thin theme-colour insertion caret. Vim Insert
  mode uses a 4 px accent-colour line caret so the character at the
  insertion point remains visible. Normal mode uses the active theme's
  `--cursor-bg` and `--cursor-text` values for its contrasting block cursor
  rather than the Vim adapter's fixed fallback red. Rendered table previews
  reveal their source before receiving text input, so no nested Vim cursor is
  required.
- The custom `:w`, `:q`, `:wq`, and `:x` commands are registered before the
  newly enabled Vim editor can receive input.
- Outside Vim Insert mode, Left/Down/Up/Right use the same adapter motions as
  `h`/`j`/`k`/`l` in Normal and Visual modes. Figaro's ordinary Arrow Up/Down
  safety keymap defers to Vim in those modes, so physical arrows retain Vim
  selection, operator, document-edge, Properties, and rendered-block behavior.

### 8.2 Visual-row motions
- **Move by visual rows** is a portable `settings.json` preference
  (`"vim_visual_rows": true/false`), disabled by default and unavailable while
  Vim itself is off.
- When enabled, Vim Normal and Visual mode use guarded equivalents of the
  wrapped-display motions `gj` and `gk` for `j`, `k`, Up, and Down. A stale
  desktop height map that returns the same position or skips source lines falls
  back to the adjacent source line without changing healthy wrapped-row motion;
  a result that points backwards from the first or last visual row is rejected
  without moving the cursor. Operator-pending mappings are not changed, so
  `dj`, `yj`, and similar commands retain their source-line behavior. Both the
  default source-line and optional display-row motions stop at the exact first
  and last document positions.
- Normal Arrow Up/Down, Page Up/Page Down, and Vim `j`/`k` share a
  viewport-reconciliation pass after keyboard motion. In long wrapped notes,
  including notes with rendered blocks, moving down, reversing upward, and
  moving down again keeps the selected line visible and mounted in CodeMirror;
  this does not change source text or pointer/wheel scrolling.

### 8.3 Rendered GFM tables
- CodeMirror parses GFM tables as `Table` syntax nodes and Figaro renders an
  unfocused range as a read-only semantic preview. Selecting or moving the
  cursor into that range reveals the exact rectangular Markdown source.
- The preview has no nested editor, table-specific keymap, automatic
  reformatting, or cell-local Vim state. Normal and Visual motions, `:`, `/`,
  `?`, history, Arrow Up/Down, mouse placement, and drag selection remain
  owned by the root CodeMirror editor. The guide-launched grid is a separate
  modal draft, not a focus bridge inside the preview.
- The preview uses compact theme-aware typography and cell spacing at the full
  editor width. Its surface alone owns overflow: wheel/touch gestures and
  native scrollbar presses or drags scroll without moving the CodeMirror
  selection or revealing source, while a deliberate cell click still enters
  the raw table.
- The table guide stacks fold, editor, chart conversion, and one-step undoable
  delete actions.
  The modal owns guarded row/column editing and rectangular Merge/Split; the
  ordinary right-click menu stays editor-wide. Applying the draft is one root
  source transaction. Preview rendering, folding, Vim motions, and PDF
  generation never change the saved source themselves.

### 8.4 Rendered-block motions
- **Enter rendered blocks** is a portable `settings.json` preference
  (`"vim_reveal_blocks": true/false`), disabled by default and unavailable
  while Vim itself is off.
- Vim `gg` leaves a leading Properties card rendered, while `k` or Up at that top
  boundary deliberately reveals its raw frontmatter even when **Enter rendered
  blocks** is off.
- When enabled, Vim Normal `j`/Down and `k`/Up additionally stop at adjacent rendered
  fences and reveal their raw Markdown source. Tables use the same source-range
  reveal instead of receiving a nested cell focus. Operator-pending motions
  are unchanged.
- Visual `j`/Down and `k`/Up always preserve and extend the current selection through an
  adjacent rendered fenced block, revealing its source even when **Enter
  rendered blocks** is off. The preference therefore controls deliberate
  Normal-mode entry; it never makes a Visual selection terminate at a preview.

### 8.5 Custom Ex Commands
| Command | Action |
|---------|--------|
| `:w` / `:write` | Save current file |
| `:e <file>` / `:edit` | Open the note of that name beside the active note, read from disk; `.md` is appended when missing. A name with no file behind it opens a new unsaved buffer |
| `:q` / `:quit` | Close current tab |
| `:wq` | Save the current buffer, wait for confirmed success, then close |
| `:x` / `:xit` | Save the current buffer, wait for confirmed success, then close |

`:wq` and `:x` never close ahead of their asynchronous save. If the save fails,
or if the buffer changes while that save is in flight, the file tab remains
open so newer or unsaved text cannot be discarded. A failed save also keeps the
tab dirty, publishes `Save failed — <cause>` through the polite, atomic live
status text, and opens the shared blocking recovery dialog; the complete status
message remains available as its tooltip when narrow layout truncation is
necessary.

### 8.6 Built-in Vim Features
- `/pattern` — open the Vim search prompt and search forward from the cursor
- `?pattern` — search backward
- `:s/old/new/g` — substitute
- `n` / `N` — next/previous match after a search
- `p` / `P` — paste OS-clipboard text after/before the cursor, preserving Vim
  linewise/blockwise metadata when it matches the unnamed register and falling
  back to that register if system clipboard access fails or is empty; in Visual
  mode, an OS URL over plain Markdown prose uses Smart URL paste
- All standard vim motions, operators, and visual mode
- `gcc` and `gc{motion}` toggle line comments in code files whose language
  defines them (`//` in JavaScript, `#` in YAML). Markdown has only block
  comments, so they leave notes unchanged.

Ordinary unnamed-register yanks, deletes, and changes are also written to the
OS clipboard. Named and numbered Vim registers remain available normally.

---

## 9. Math Plugin (KaTeX)

### 9.1 Architecture
- `StateField`-based plugin at `frontend/js/mathPlugin.js` (safe for block decorations).
- KaTeX v0.18.4 is generated as a slim browser runtime at `frontend/vendored/katex/` by the
  `make bootstrap` / `make vendor` workflow; `index.html` loads its global minified script and CSS.
  The generated directory contains only the license, manifest, minified JS/CSS, and their required
  fonts—no KaTeX source, CLI, tests, or Python build helpers.

### 9.2 Syntax
| Type | Syntax | Rendering |
|------|--------|-----------|
| Inline | `$x^2$` | Renders inline via KaTeX |
| Block | `$$...$$` | Renders as display math via KaTeX |

### 9.3 Behavior
- Cursor on math = raw LaTeX shown for editing.
- Falls back to raw text if KaTeX unavailable.
- `block: true` decoration for multi-line block math.
- Cursor moves and edits outside known math ranges preserve or map the existing
  field state instead of rescanning the complete note.

---

## 10. Markdown, Macros & Shortcuts Help

- Click or keyboard-activate the `?` button immediately left of Settings, or press unmodified F1
  anywhere, to open **Figaro help**. F1 toggles the same surface without invoking browser help. The
  closed popup is `hidden` and contributes no controls to the Tab order; opening focuses its
  labelled search field. Escape clears a non-empty query first; Escape with an empty query, Close,
  or a second F1 restores focus to the control or editor that invoked it.
- Search indexes the static Markdown, Macros, and Shortcuts reference plus curated Settings
  destinations. Matching is local and does not execute application commands. Arrow Up/Down changes
  the active result and Enter activates it. Pointer presses retain DOM focus on the search field
  until activation, and removing the chosen result must not let the resulting transient focus loss
  dismiss the popup. A Help result keeps Help open, selects its topic, scrolls to and briefly
  highlights the exact row; a Settings result deliberately closes Help, opens or de-duplicates the
  Settings tab, scrolls to the exact section, and moves a quiet focus/highlight to the target
  control. Results show their Help or Settings breadcrumb so syntax and configuration remain
  distinguishable.
- The popup uses a spacious 620 × 540 px target size, bounded by the available application viewport.
  Its outer geometry is independent of the selected topic; only the fixed topic viewport scrolls,
  with a stable scrollbar gutter so Markdown, Macros, and Shortcuts never resize or shift the help
  surface when switched.
- The sticky header contains an accessible three-topic tablist. **Markdown** is selected initially;
  **Macros** or **Shortcuts** becomes the sole selected and tabbable topic when activated. Click,
  Left/Right, and Home/End switch the visible labelled tabpanel, with arrow-key activation moving
  focus to the new topic. Closing and reopening preserves the last selected topic for that
  application session.
- **Markdown** contains only supported Markdown and Markdown-extension syntax: headings, emphasis,
  strikethrough/highlight, Markdown links, conventional `[[wikilink.md|wikilink]]` syntax
  immediately afterward, images, lists, tasks, blockquotes, the complete quoted syntax for all six
  admonitions/callouts, code blocks, Mermaid, Vega/Vega-Lite, Draw.io SVGs, math, horizontal rules,
  footnotes, and tables. It contains no Calendar, Kanban, or due-date semantic rows.
- **Macros** inventories every Figaro-specific authoring macro currently supported: `@today`,
  `@tomorrow`, and `@yesterday`; `@date`, `@table`, `@todo`, `@mermaid`, `@drawio`, and `@excalidraw` with their
  picker/editor/caret/create outcomes; preferred-style `[YYYY-MM-DD](YYYY-MM-DD.md)` /
  `[[YYYY-MM-DD]]` Calendar-link output; the `#todo`, `#wip`, `#done`, and `#custom-column` Kanban
  forms; the `Task #todo @date` date-link-plus-deadline command; the unfinished-task left
  Kanban/Calendar actions; and the **D** due-date shortcut on a focused board card.
- **Shortcuts** inventories the supported application and editor keys for help, daily notes, global
  search, sidebar visibility, buffer switching/closing, saving, Find and Replace navigation, exact
  plain paste, diagnostics, context menus, file-tree rename/delete, block folding, and the
  sequential Escape-then-Tab/Shift+Tab route that temporarily yields Tab indentation so keyboard
  focus can leave the editor.
- PDF-specific controls remain discoverable in the frontmatter Properties panel rather than crowding
  the authoring-help topics.
- Close button (✕) at top-right; closes on outside click.

---

## 11. Dialogs

### 11.1 Shared Modal Contract
- Every application-owned modal is created by `frontend/js/dialogs.js`; feature modules do not use
  browser `alert`, `confirm`, or `prompt` boxes and do not create independent overlays.
- The shared responsive card provides a labelled `role="dialog"`, `aria-modal="true"`, consistent
  icon/tone variants, a content region, and one action footer. It is visually checked in both Figaro
  Light and Figaro Dark and disables animation under `prefers-reduced-motion`.
- While open, the application surface is inert, Tab and Shift+Tab remain inside the modal, and a
  visible **ESC to close** cue identifies the keyboard dismissal. Escape follows the dialog's cancel
  path regardless of which field or embedded editor owns focus, and closing restores focus to the
  invoking control. An open nested picker consumes the first Escape. Transactional Table, Chart, and
  Mermaid editors instead expose the shared inline **Keep editing / Discard** confirmation when
  their temporary draft differs from its opening state; that inline prompt uses the dialog's body
  text size. The Table Editor's Keep editing action and Escape-from-confirmation restore the
  initiating cell/control and text selection, not the Cancel button. Dialogs given an apply action
  also accept Ctrl/Cmd+Enter from inside the dialog and add it to `aria-keyshortcuts`. Opening another modal cleanly cancels the previous one.
- Only the Table, Mermaid, and Chart editor compositions add the approved lower-right resize handle.
  Primary-pointer dragging changes width and height together; a focused handle uses Arrow keys in 24
  px steps, Shift+Arrow in 8 px steps, and Home to restore the CSS-managed default. The pure
  geometry policy enforces a 480 × 360 px minimum while space permits, yields to smaller windows,
  and keeps 24 px viewport margins. Sizes are temporary for that modal session. Escape during an
  active pointer gesture restores its starting geometry without closing the dialog; the next Escape
  follows the ordinary nested-picker and dirty-draft rules.
- Acknowledgement and confirmation dialogs may treat backdrop activation as dismiss/cancel.
  Text-entry and merge dialogs do not close on backdrop activation, preventing accidental loss of
  input or selection.

### 11.2 Confirm Dialog
- Shows a concise consequence and action-specific labels rather than generic OK text. Ordinary
  confirmations focus the primary action; destructive confirmations use the danger treatment and
  focus Cancel first.
- Supports a third action for the application-exit flow: **Save and exit**, **Keep editing**, or the
  danger-styled **Exit without saving**.
- The save-failure specialization uses the same modal shell and danger tone with **Retry**, **Keep
  editing**, and **Copy unsaved text**. It cannot be visually suppressed by Pure mode and explicitly
  distinguishes a failed disk write from loss of the still-open buffer.
- Delete, overwrite, merge, unsaved-tab, and replace-existing flows explicitly state what data will
  be removed or overwritten. File-tree deletion distinguishes direct removal from the system Trash
  from both the immediate status-bar Undo and durable Git-backed **Recently deleted** recovery
  route.
- File diagnostics use the same modal shell but never appear unsolicited during startup. The dialog
  groups repeated disk-full paths into one root incident, states which files Figaro left unchanged,
  gives exact per-item recovery guidance, and offers only applicable actions: **Show in file tree**
  for visible paths, **Open externally** for rejected text/binary files, **Reveal in folder**, and
  **Check again** for native findings. Per-file recovery actions use the ordinary outlined button
  rather than the low-emphasis quiet variant. Runtime save/history incidents remain until a real
  successful write clears them; the recheck action never pretends to retry an editor save.

### 11.3 Text Entry and Rename
- Generic prompts use a real labelled form, optional location context and helper text, inline
  validation, Cancel, and a purpose-specific submit label. Enter submits and Escape cancels.
- File/folder rename uses its own composition: current parent folder, new-name label,
  reference-review guidance, and inline errors for empty names, paths, dots, or control characters.
  An unchanged value cannot be submitted. A file opens with its stem selected while its extension
  remains visible and editable. After a referenced file name is accepted, a backdrop-stable
  three-action confirmation reports how many other Markdown notes contain exact links that would
  change and offers update, keep unchanged, or cancel.
- New-file, new-folder, Draw.io, Excalidraw, PDF-stylesheet, and Kanban-column prompts use the same field and
  validation language.

### 11.4 Message, Error, Merge, and Recovery Dialogs
- Informational and warning messages have one acknowledgement action. Operational failures use the
  danger-styled in-app error dialog; no native browser alerts remain.
- Closing a dialog returns focus to its invoker unless the user has already moved into a newer menu
  or dialog; a deferred restoration never steals focus from that newer interaction.
- Merge Notes identifies the destination, lists ordered checkbox sources, disables submission when
  none are selected, and uses **Merge and delete sources** as its final action. Its warning reads
  “Selected source notes are removed after their content is appended. You can restore them from
  Settings → Vault care → Recently deleted.”
- PDF export recovery distinguishes a successfully saved PDF from export failure. Missing-browser
  recovery makes **Choose browser…** the primary action and **Not now** the cancel action, retaining
  inline chooser errors without closing the dialog.

---

## 12. State & Data Flow

### 12.1 Reactive State
The frontend holds a shared state object that tracks:
- The active file path.
- The calendar's current month, selected date, and session-only Month/Timeline presentation.
- All open tabs and which one is active.
- Context menu target (type, path, and an opaque external-file ID only for a process-local external
  shortcut).
- Kanban board data and columns.
- Theme state, pinned tabs, recent files, and the local editor-breadcrumb preference.
- Search query, filters, ranked result set, and optional low-result correction.
- The exact set of expanded file-tree directories.
- Process-local external launch shortcuts; these are deliberately excluded from both persistence
  layers.
- Left and right sidebar width plus collapsed/open state.

The application uses two persistence layers deliberately:
- The machine-local session record (legacy fallback `vault/.config/session.json`) carries the
  workspace session (tabs, active tab/document, current per-file cursor selections, expanded
  folders, pinned tabs, and last focused tree row). Cursor updates stay in memory until a tab
  switch, window blur or quit, and are installed before the restored active file is mounted.
- Browser `localStorage` keeps webview-local presentation state (sidebar widths, recent files,
  search filters, the permanent default editor text size, text width, the disabled-by-default
  editor-breadcrumb preference, the Pure Typewriter/focus/adaptive preferences, and a recovery copy
  of tabs). The normalized 225–500px left-sidebar width joins the theme/font appearance mirror in
  the first shell frame, preventing a startup resize animation; vault-backed settings remain
  authoritative for portable preferences. Calendar selection and its Month/Timeline choice remain
  memory-only for the current app session. Temporary editor scale belongs only to the corresponding
  in-memory open file buffer: it survives tab switches, is excluded from both persistence layers,
  and disappears when that buffer closes. A missing or malformed session is ignored safely.

Async file-tree, search, calendar, backlink, history, and diagram requests carry request IDs or
connected-DOM checks so an older response cannot overwrite a newer view.

The backend publishes two independent vault projections under the vault lock.
The initial Markdown scan reads and builds a private snapshot outside that lock,
so an unrelated slow read cannot hold up a disk save. It reconciles concurrent
writes and removals before publication, and restarts after unknown subtree
changes. Queries that require the full index report loading until it is ready.
The Markdown index uses compact sorted search postings and shares immutable
folded/trigram representations for byte-identical content during a cold build;
bulk rebuilds append postings in deterministic path order, while known saves
replace one file contribution. The file tree publishes an immutable
hierarchy plus flat path metadata, reuses it across no-change refreshes, updates
known files, adds known copied subtrees, and remaps known moves in memory.
Internal copies use the active native watcher as the authority for intervening
external changes, parse only the new subtree when its warm index is current,
and acknowledge the exact created paths so the watcher does not request the
same refresh. Watcher-less adapters retain exact pre-existing metadata
validation and the complete fallback. Known moves remap path-derived records
without reparsing unchanged note bodies. Revision-keyed schedule and Vault
Health caches invalidate on their respective source changes, and unlinked
mentions use trigram candidates before exact source matching. Broad or ambiguous filesystem
changes invalidate the relevant projection and retain a complete root-scoped
rebuild. The active-note Git-status query compares only that path across HEAD,
the Git index, and the confined worktree; unmerged entries remain dirty and
submodules retain the complete-status fallback.

### 12.2 Initialization Sequence

Desktop packages contain the generated application entry point and all four
writing/activity workers. Production compilation rejects missing generated
entries, so an unprepared checkout cannot ship a visible shell with no working
application controls. Release asset preparation completes in Bash on every
platform before compilation.

1. Paint the shell with the last confirmed local theme/font mirror, the normalized saved sidebar
   width, and **Starting Figaro…** status; begin bundled language-parser warming, restore other
   webview-local UI state, and initialize backend-independent navigation and window controls.
2. Wait for the native `window.go.desktop.App` binding to answer, then read and apply the
   authoritative vault-backed theme/font appearance and subscribe to vault notifications.
3. Start the portable session, tab-size, link-style, automation, and complete interaction/layout
   preference reads together. Do not initialize or expose CodeMirror until this hydration barrier
   settles.
4. Initialize CodeMirror and the tab manager, install native close/unload protection and restore
   Auto-Save, then initialize the breadcrumb coordinator and file-tree handlers; recreate inactive
   tabs as metadata only, then read and mount the one selected file with its saved cursor state.
   Await the scheduled document replacement before considering that restored activation complete. A
   very large Markdown source is installed in two line-boundary chunks without entering Undo
   history. Until the second chunk lands the note cannot be edited and every save or snapshot reads
   the complete source, so half a note is never written. Its leading frontmatter and only the
   image, diagram, table, or math stages indicated by the source are prioritized across guarded
   animation frames; dormant authoring fields attach afterward without rescanning the outgoing
   document. Switching files cancels unfinished presentation stages, never the source itself.
   Resolve operating-system launch documents through the import/keep-outside choice before starting
   full-vault work.
5. Eagerly initialize Calendar, Kanban, Graph, global search, backlinks, History, Activity, Document
   outline, PDF preview, Raw Text Preview, and writing lenses. Begin worker, Vale, dictionary, and
   writing-preference restoration without awaiting them before editor reveal. After the selected
   document mount settles, keep the editor concealed through two animation frames so CodeMirror can
   settle its document-dependent measurements, then reveal the authoritative buffer and call
   `StartVaultLoad()`.
6. Start the initial file-tree read and any remaining language warm-up concurrently with the index.
   Native debounced vault notifications replace polling; content-only changes do not reload the
   tree, and Figaro's own saved snapshots do not request an already-known Kanban board again.
   A note that another tool saves by replacing the file (an editor's safe write, `git checkout`)
   stays in search, backlinks and Kanban, and a folder renamed, moved in or removed outside
   Figaro carries its notes with it. A burst that touches more than 256 notes, or one in which
   the system dropped events, refreshes everything once.
7. Show the un-tabbed workspace overview only when no session or launch document restored a tab.
   Hide successful index progress once the index and tree settle; the status bar can still indicate
   writing preparation. Publish `window._appReady` after the remaining eager startup promises
   settle. Feature failures leave the editor available.
8. Editor saves atomically write to disk and acknowledge that version before optional Git history,
   followed by task-metadata and index updates. Subsequent disk writes and save-and-exit do not wait
   for Git. Follow-up failures cannot roll back or reclassify a successful disk save; genuine write
   failures and external conflicts retain the draft and normal recovery choices. The Auto-Commit
   toggle remains event-driven and records only a successfully saved file. Single-file history
   captures the target through the vault root, then writes Git objects outside the content lock
   without walking unrelated working files. A newer edit can save during those Git writes and
   remains eligible for its own revision. Rename, move, merge, delete, and recovery coordinate
   through a separate path lock before the content lock. Unrelated staged changes, including
   deletions, are refused; Git failures preserve the saved note and restore staging after a failed
   commit. A changed Git index or HEAD detected after snapshot storage aborts history rather than
   overwriting that observed staging state.

Startup timing logs begin before vault preparation and include Git opening,
native settings, WebView launch/DOM readiness, editor restoration/reveal, save
protection, dictionary/writing readiness, embedded Vale rule preparation, and
vault indexing. Fixed stage names and numeric timings are recorded without
paths, note contents, or raw errors. `RecordStartupTiming(timing)` accepts only
allowlisted frontend stages with bounded finite durations. Logging is optional,
nonblocking, capped at 128 events per launch, and stops normal collection at
readiness. The log sink opens/writes off the startup thread and gets no more
than 100 ms to drain at exit. JSONL logs live in the standard local cache's
`Figaro/logs` folder and retain ten launches when cleanup succeeds, preserving
unrelated files and symlinks. Existing settings and WebView directories stay in
place. `OpenStartupLogs()` opens only this diagnostics directory and returns a
save-style success/error result; it does not accept arbitrary paths.

`dom-ready` records native DOM readiness, not completion of JavaScript startup.
Frontend timings reach the log only after the application connects to the
backend. If controls are inert and that is the final event, investigate the
frontend entry and bridge as well as native work; the event alone does not
establish slow indexing, antivirus scanning, or OneDrive synchronization.

Frontend code accesses Go only through `frontend/js/backend.js`. It calls the
native `window.go.desktop.App` methods with their Go PascalCase names. In the desktop
webview, `wailsRuntime.js` installs that object over the Wails v3 runtime before startup;
outside it, the browser debugging fallback is installed explicitly with the same method shape.

---

## 13. Data Formats & Conventions

### 13.1 Markdown Links
- Standard: `[Display Text](relative/path/to/file.md)`
- Conventional Wikilink: `[[relative/path/to/file.md|Display Text]]` (target first, alias second).
- Date links: `[YYYY-MM-DD](YYYY-MM-DD.md)` — treated specially by the calendar system.
- A Markdown link destination names a vault path: a leading `/` starts at the vault root, `./` and
  `../` are relative to the linking note, and anything else is a path from the vault root. A
  Wikilink target always names a path from the vault root. Clicking a link, its hover preview,
  rename and move rewriting, link-style conversion, and Vault Health resolve by this one rule.
- When Figaro rewrites, converts, indexes, or checks links, a destination is external, and never
  read as a vault path, only when it starts with `#`, `//`, a scheme followed by `//`
  (`https://…`, `obsidian://…`), or a scheme that is written without `//`, such as `mailto:`,
  `tel:`, `sms:`, `data:`, `javascript:`, `file:`, or `urn:`. A colon alone does not make a URL:
  `Re: plan.md` is a note, and links to it are resolved, converted, and rewritten on rename or
  move like any other. PDF Preview, its links and images, and the print renderer follow the same
  rules.
- Moving or renaming a file rewrites the links and image embeds that resolve to it. An image embed
  follows the image path rules in §26.2, so a bare `![…](photo.png)` names the file beside its note
  and is rewritten as a note-relative path; the same bare path in a note link names a vault path.
  A footnote definition (`[^1]: Text…`) is prose and is never rewritten.
- The selected Links style governs new autocomplete insertions, not which syntax can be opened or
  rendered; both remain supported throughout the vault.

### 13.2 Hashtags
- Format: `#tagname` (letters + optional digits/underscores/hyphens).
- Placement: anywhere in a line (end of a task, inline in prose, etc.).
- Case-insensitive: normalized to lowercase.
- Kanban mapping: each `#tagname` found in vault files becomes a kanban column.
- Completion: after a whitespace boundary, suggest system and saved custom columns in normal
  Markdown prose; keep heading markers and masked syntax contexts quiet.

### 13.3 Tasks
- Common format: `- [ ] Task description #tag` (incomplete) or `- [x] Task description #tag`
  (complete).
- Any line with a recognized `#tag` becomes a kanban card, even without a checkbox.
- A single line can carry multiple tags and will appear in multiple kanban columns.
- Optional deadline: type `@date` on `Follow up #todo` and choose a date. The token becomes an
  ordinary preferred-style date link; the note is safely saved and its deadline is attached to
  private metadata. The checklist Calendar action uses the same rule. Exactly one existing date on
  the current line is replaced; zero or multiple dates mean adding the selection. Clearing a
  deadline leaves authored links intact.
- Hashtag completion suggests column names; Space is ordinary text. Due-date entry uses `@date`, the
  task rail Calendar action, or the Board picker. The task rail Kanban choice replaces a sole
  existing hashtag, or adds its tag when there are zero or multiple hashtags, without duplicating an
  existing tag.

---

## 14. Keyboard & Mouse Shortcuts

| Input | Context | Action |
|-------|---------|--------|
| `@today` / `@tomorrow` / `@yesterday` | Editor | Show date-link completions |
| `@date` | Markdown editor | Insert a preferred-style date link; on tasks, also set a private metadata deadline |
| `@todo` | Markdown editor | Insert the first unchecked task-list item and place the caret after its marker |
| `@table` / `@mermaid` | Markdown editor | Insert the portable block and open its focused editor |
| `@drawio` | Markdown editor | Name, create, link, and open a Draw.io diagram beside the active note |
| `@excalidraw` | Markdown editor | Name, create, link, and open an Excalidraw drawing beside the active note |
| `#` + text after whitespace | Markdown editor | Suggest saved Kanban columns while typing |
| `[` + text | Editor | Suggest existing notes and, without an exact same-folder target, an explicit new-note action |
| `](#` + text | Markdown-link destination | Suggest current-note heading fragments |
| ↑ / ↓ / Tab | Autocomplete | Navigate suggestions |
| Enter | Autocomplete | Accept suggestion |
| Escape | Autocomplete / Search / Dialog | Close / guarded cancel |
| Enter / Shift+Enter | In-note search | Next / Previous match |
| F1 | App | Toggle Figaro help, focus its Help/Settings search, and restore focus to its invoker when closed |
| Click hashtag glyph | Editor | Open kanban board, focus column; adjacent line space keeps editing |
| Click `[label](#fragment)` label or raw fragment | Markdown editor | Move to the matching heading in the current note |
| Click `[^label]` | Markdown editor | Jump to its definition and back, or create a spaced definition after the paragraph when missing |
| Left-click link | Editor | Switch to existing tab or replace current file tab |
| Middle-click link | Editor | Open in new tab |
| Ctrl/Cmd+click HTTP(S) link | Markdown editor | Open in the operating system's default browser |
| Click broken conventional Markdown link | Editor | Offer a verified same-folder name variant when available; otherwise prompt to create the missing note |
| Type `[text]()` | Editor | Auto-fill URL with `text.md` in current directory |
| Drag card | Kanban | Move task to another column (rewrites tag) |
| Tab / Shift+Tab | Kanban card | Move to the next / previous card across column boundaries |
| ↑ / ↓ | Focused Kanban card | Persistently move the card one position within its column |
| ← / → | Focused Kanban card | Move the task to the adjacent hashtag column |
| Enter / Space | Focused Kanban card | Open the source file at the task line |
| S / D / Delete | Focused Kanban card | Change start date / change due date / remove that column tag |
| Shift+F10 / Menu | Focused Kanban card | Open the clear-dates/remove action menu |
| Click card | Kanban | Open source file at task line |
| Click Start/Due pill | Kanban card | Open the corresponding calendar picker |
| Click … on card | Kanban | Open the clear-dates/remove action menu |
| Drag file/folder | File tree | Move to target directory |
| Tab / Shift+Tab | File tree | Enter or leave the tree through its current row |
| ↑ / ↓ / Home / End | Focused file-tree row | Traverse visible rows or jump to the first/last row |
| ← / → | Focused file-tree row | Collapse/return to parent or expand/enter first child |
| Enter | Focused file-tree row | Toggle a folder or open an editable file; a managed-only file remains selected without replacing the current buffer |
| Space | Focused file-tree row | Add/remove an internal entry from the operation selection without opening it |
| Right-click or Shift+F10/Menu | File tree, document tab, or editor | Open the contextual menu for the pointer or keyboard target |
| Pin / Unpin | File-tree context menu | Prioritize or restore one vault file/folder among its siblings |
| Ctrl/Cmd+Click file/folder | File tree | Add/remove an internal entry from the operation selection |
| F2 | Focused vault file-tree row | Open the validated Rename dialog |
| Delete | Focused vault file-tree row | Confirm deletion with Git-backed Undo/recovery |
| Ctrl/Cmd+X | Focused file tree | Cut the selected file/folder set for the next internal Paste move |
| Ctrl/Cmd+C | Focused file tree | Copy the selected file/folder set to the internal clipboard |
| Ctrl/Cmd+V | Focused file tree | Move a cut set or duplicate a copied set into the focused folder, beside the focused file, or at vault root |
| Ctrl/Cmd+V | Markdown editor | Convert semantic rich text to Markdown, retain specialized URL/table/image handling, or paste plain content unchanged |
| Ctrl/Cmd+Shift+V | Markdown editor | Paste the exact plain-text clipboard representation without rich conversion |
| Click Quick note | Sidebar or collapsed rail | Create and focus a collision-safe timestamped note in `Inbox` |
| Ctrl/Cmd+N | App | Create and focus a Quick Note in `Inbox` |
| Middle-click tab | Tab bar | Close tab |
| Right-click tab | Tab bar | Open tab context menu, including Pin/Unpin |
| Right-click editor | Editor | Context menu (Cut, Copy, Paste, Select All, Preview Raw Text, Preview PDF); table structure stays in the table guide's dedicated editor |
| Tab / Shift-Tab | Editor source or list | Indent / dedent by the global Tab Size; rendered tables reveal source for ordinary editing |
| Escape, then Tab / Shift+Tab | Editor | Temporarily yield Tab indentation and move keyboard focus to the next / previous application control |
| Ctrl/Cmd+B | Markdown editor | Toggle bold source markers around selected text, leaving edge whitespace outside the markers |
| Ctrl/Cmd+I | Markdown editor | Toggle italic source markers around the selection |
| Ctrl/Cmd+K | Markdown editor | Create a Markdown link from the selection and place the caret in its destination |
| Ctrl/Cmd+Shift+X | Markdown editor | Toggle strikethrough source markers around the selection |
| Ctrl/Cmd+backtick | Markdown editor | Toggle portable inline-code markers around the selection |
| Ctrl+Shift+[ / Ctrl+Shift+] | Editor heading or code region | Collapse / expand the current foldable section (Cmd+Alt+[ / Cmd+Alt+] on macOS) |
| Ctrl+Alt+[ / Ctrl+Alt+] | Editor | Collapse / expand all foldable sections |
| Ctrl+S / Cmd+S | Editor | Save file |
| Ctrl+F / Cmd+F | Editor / active file | Open and focus in-document find |
| F3 / Ctrl+G / Cmd+G | In-document find | Next match |
| Shift+F3 / Shift+Ctrl+G / Shift+Cmd+G | In-document find | Previous match |
| Ctrl/Cmd+Shift+N | App | Open or create today’s note, preferring Inbox |
| Ctrl/Cmd+Shift+B | App | Toggle sidebar |
| Ctrl/Cmd+Shift+L | Markdown editor | Toggle Writing lenses pane / Pure picker |
| Ctrl/Cmd+. | Marked Markdown phrase | Open and focus inline writing suggestions |
| Ctrl/Cmd+Shift+F | App | Expand the sidebar if collapsed and focus global search (distinct from in-document Find) |
| Ctrl+PageUp / Ctrl+PageDown | App | Switch to the previous / next open buffer, stopping at the first / last tab |
| Ctrl+W / Cmd+W | App | Close current tab |
| Drag resizer | Sidebar edge | Resize sidebar width |

Letter shortcuts handled by the app (Save, Close tab, Find, Search, Quick Note, daily note, sidebar
and Writing lenses) follow the letter the key types and ignore Caps Lock. On a layout whose keys
type another script, such as Cyrillic or Greek, the physical key position stands in for the Latin
letter. AltGr combinations always type their character.

---

## 15. Known Limitations

1. No plugin system.
2. Desktop-only (no mobile/responsive layout).
3. No real-time multi-user collaboration.
4. No encryption or password protection.
5. No sync or cloud backup.
6. Single vault only.
7. PDF export requires a supported browser engine already installed on the machine. Chrome/Chromium
   discovery includes Ungoogled Chromium, Flatpak launchers, and supported Linux Snap commands
   exported under `/snap/bin`; a specific executable can be selected in Settings and is stored
   machine-locally. Chromium candidates must successfully start an isolated headless DevTools
   session rather than merely answer a version probe. Snap validation and export workspaces live
   under that browser's user-common directory so confinement can access the profile, printable HTML,
   assets, and generated PDF. This is intentional: annotated links and footnote destinations are
   more valuable than a degraded native-print fallback.
8. Clipboard image paste supports raster images up to 25 MB; there is no separate image-upload UI.
9. No formatting toolbar (keyboard-only).
10. No split editor / multiple panes.
11. No vim/emacs keybindings (except optional vim mode).
13. Session persistence uses a machine-local record per vault, falling back to a legacy
    `vault/.config/session.json`.
14. Frameless/custom window decorations use Wails native `--wails-draggable` CSS regions and custom
    titlebar controls (minimize/maximize/close).
15. Block math (`$$...$$`) may cause cursor navigation issues within the containing document.
16. Draw.io editing uses the hosted diagrams.net editor, so opening an editable diagram requires
    network access; saved .drawio.svg files still render offline.
17. The Excalidraw editor omits collaboration, the shared library, web embeds, text-to-diagram, and
    Mermaid conversion, and does not bundle CJK handwriting fonts.

---

## 16. Behavioral Contract (Cross-Cutting Rules)

### 16.1 Data Integrity
- File saves carry an expected last-modified version. If the file changed externally between read
  and save, the save is rejected; the user may overwrite explicitly or cancel while retaining the
  dirty in-memory copy.
- All file paths are validated to stay within the vault root. Path traversal and symlink escapes are
  rejected, and vault walks omit symlinks.
- Text that comes from the vault is displayed as text. File and folder names, link destinations,
  and Kanban column names are escaped wherever Figaro writes them into its interface, and a stored
  column color is used only as `#rrggbb`. A name containing quotation marks or markup can therefore
  be selected, opened, renamed, and deleted like any other, and cannot run as script.
- Writes use root-scoped, atomic file helpers. Saving over an existing file keeps exactly its
  permission bits. On Linux and macOS a colon is an ordinary filename character (`1:1 Alice.md`);
  only a drive form such as `C:` or `C:/…` is refused there, while Windows refuses every
  second-character colon. A folder Figaro may not read is left out of the tree, index, link
  rewrites and watch set instead of failing them for the rest of the vault. A move and a file
  rename with **Update references**
  collect link rewrites before changing paths, apply them after the move, and attempt rollback if
  the rewrite phase fails. File rename preview uses the same exact collector without writing; **Keep
  references unchanged** performs only the validated path move.

### 16.2 Kanban Column Consistency
- Columns are always derived from actual hashtags in vault files. No separate column registry.
- When a column is renamed, every file in the vault that uses the old tag is rewritten.
- When a column is deleted, every occurrence of that tag is stripped from every file.
- Moving a card between columns rewrites the tag in the source file.
- Custom columns are derived from hashtags in use; an emptied column stays on the open board until
  it is left, and its color is kept for later reuse. `todo`, `wip`, and `done` remain available.

### 16.3 Tag Rewrite on Drag
- Dragging a card from column A to column B causes the underlying file to be modified: `#A` on that
  line is replaced with `#B`.
- The editor showing that file reloads to reflect the change.

### 16.4 Editor-Kanban Bidirectional Sync
- Editor → Kanban: typing a new `#tag` updates the open board immediately from the unsaved active
  buffer without a backend request; saving persists it for later indexed reads. Clicking a `#tag`
  opens kanban focused on that column.
- Each changed dirty buffer is parsed once for its cards and columns. Unchanged task projections
  retain the board and card DOM through prose edits; source-line shifts, task text, tags, and
  completion changes still refresh it. Saved or closed buffers leave the projection cache.
- Kanban → Editor: moving a card rewrites the tag in the file; the editor reloads from disk.
- **Important tradeoff**: Editor reloads after kanban mutations replace the active source from disk,
  so any unsaved local edits can be lost.

---

## 17. Sidebar Resizer

### 17.1 Implementation
- A **6px-wide pointer/keyboard separator** is nested inside `<aside id="sidebar">` as its last
  child (`#sidebar-resizer`).
- The handle uses `position: absolute; right: -3px` to project past the right edge of the sidebar.
- WebKitGTK hit-test fix: `background-color: rgba(0,0,0,0.01)` — invisible to the eye but registers
  mouse events.
- `cursor: col-resize` and `z-index: 999999` to outrank CodeMirror's stacking context.
- `-webkit-app-region: no-drag` prevents the Wails window drag region from swallowing the cursor.

### 17.2 Drag Behavior
- **mousedown** on the handle starts the drag.
- **mousemove** uses `clientX` directly as the sidebar width (sidebar is flush-left, so
  `clientX == width`).
- **mouseup** cleans up the drag listeners and restores normal cursor/text-selection behavior.
- Drag range: **225px minimum**, **500px maximum**.
- During drag: `document.body.style.cursor = 'col-resize'` and `userSelect = 'none'`.
- `--sidebar-width` CSS variable is updated live on `documentElement`.
- The exposed separator is tabbable and reports its orientation, 225–500px range, current width, and
  human-readable pixel value. Left/Right moves the physical edge by 8px, Shift+Left/Right by 32px,
  and Home/End selects the minimum/maximum pane width. A short centered marker is the only
  keyboard-focus paint.

### 17.3 Collapse Handling
- The toggle-sidebar button adds `.collapsed` to the sidebar and sets its width and minimum width to
  `--sidebar-rail-width` (**44px**).
- `.sidebar-content` becomes visually hidden and non-interactive, while `.sidebar-tools` remains
  visible outside that wrapper as a compact icon rail. Quick note remains actionable in the rail,
  and Kanban count badges reduce to colored status dots at rail width.
- Collapsing preserves the active Calendar, Kanban, or Graph workspace and keeps its borderless
  connected tab selected in the compact rail.
- The resizer becomes transparent, non-interactive, and untabbable while collapsed, then returns to
  the keyboard order when the sidebar expands.
- The sidebar contains a `.sidebar-content` wrapper that clips internal overflow; the file tree
  scrolls there independently from the central Calendar workspace.
- `.sidebar` itself uses `overflow: visible` to allow the resizer to project past the edge.

### 17.4 Sidebar Content Scrolling
- `.sidebar-content` is an internal content wrapper that clips overflow locally.
- The global search remains at the top while the file tree consumes the remaining vertical space.
- The file tree scrolls independently enough to keep its lower items reachable without clipping.
  Calendar no longer consumes that sidebar height: `.calendar-workspace-view` uses a separator-free
  50/50 central workspace, centers the month in `.calendar-main-pane`, and gives longer
  `.cal-linked-notes` results their own scroll region.

---

## 18. Window Appearance

### 18.1 Rounded Corners
- `html, body` have `background: transparent !important` — the webview itself is transparent.
- `#app` carries the visual surface:
  `border-radius: 10px; overflow: hidden; background: var(--bg-color)`.
- The native window canvas (Wails `BackgroundColour`) is set to `RGB(21,21,21,255)` — matches
  `--sidebar-bg` (#151515).
- Corner bleed artifacts are eliminated because the native canvas color matches the webview
  background, and `#app` clips all content to rounded corners.

### 18.2 Frameless Window Edge
- `#app::after` draws a pointer-transparent one-pixel outline inside all four rounded edges. The top
  color uses `--window-border-highlight`; the quieter sides and bottom use `--window-border-color`.
- The top edge has slightly more contrast plus a restrained inset highlight, matching the way
  overhead light catches a physical window frame. It is not a top-only border.
- The outline lives in the eager `styles/base.css` module, rather than Wails-only injected CSS, so
  debug Chromium and packaged webviews share the same testable rendering.

### 18.3 Anti-Flash Layers
Multiple layers prevent a white flash before CSS loads:
1. **Native canvas**: `BackgroundColour: RGB(21,21,21,255)` in `internal/desktop/run.go`
2. **Inline `<style>`**: `html, body { background: #151515 !important }` in `index.html`
3. **Go domReady CSS**: injects only `html, body { background: #151515 }` via
   the window's `ExecJS`; it does not add a second window border
4. **External base module**: `styles/base.css` overrides with `transparent !important` for the
   rounded corner effect

---

## 19. Typography & Editor Layout

### 19.1 Font Variables
- `--font-size: 16px` — sidebar and UI element base (120% scaled from original 13px).
- `--font-size-editor: 16.2px` — the editor's displayed 100% baseline after the ten-percent
  reduction from the former 18px value.
- `--line-height-editor: 1.65` — comfortable reading line height.

### 19.2 Editor Column Constraints
- Content is centered with `max-width: 700px` via standard block `margin: 0 auto` on `.cm-content`
  and `.cm-line`.
- `.cm-scroller` lets CodeMirror handle scrolling natively — no flexbox interference.
- `.cm-content` has `padding: 1em 24px 40px 24px` for comfortable vertical breathing room.
- Flexbox is used for the container chain (not the scroller): `flex: 1; min-height: 0` throughout.

### 19.3 Header Styling
- Headers use **asymmetric margins**: larger top, tighter bottom — headers visually belong to the
  content below.
- H1: `1.85em`, `margin-top: 36px`, `margin-bottom: 14px`
- H2: `1.45em`, `margin-top: 28px`, `margin-bottom: 12px`
- H3: `1.25em`, `margin-top: 22px`, `margin-bottom: 10px`
- H4: `1.1em`, `margin-top: 18px`, `margin-bottom: 8px`

### 19.4 Code Blocks
- Fenced code blocks: source-footprint-sized padding, no border, an 8px corner radius,
  `font-size: 13.5px`, and `line-height: 1.5`; the copy control is quiet until hover or keyboard
  focus.
- Inline code: `padding: 0.15em 0.4em`, `border-radius: 4px`, `background: var(--hover-bg)`.
- Tables: `margin: 20px 0`.

---

## 20. Tab Bar & Tabs

### 20.1 Tab Bar
- The rail occupies the 44px title-bar center rather than adding a second header. Its lower edge
  aligns with the top of the sidebar/file-tree workspace, and its leading boundary shares the
  sidebar's pure width plan so 225–500px resize and the 44px collapsed rail remain geometrically
  synchronized.
- `.tab-strip` bottom-aligns its 38px tabs, begins flush with the buffer edge, hides its visual
  scrollbar while retaining horizontal overflow, and leaves narrow title-bar gaps between tabs. The
  active tab and both of its inverse lower junctions are minimally scrolled into view after every
  render or resize; temporary full-width overflow measurement restores the prior offset before that
  reveal, so the leading alignment does not change when the all-tabs control appears. Theme-token
  fades appear only on edges with hidden tabs. The compact all-tabs control reserves space at the
  right edge only while the rail overflows.
- The rail itself owns no baseline. Divider ownership stays with the title bar at startup, while
  tabs are open, and after the final tab closes. Themes that expose it therefore keep one full-width
  line, while a selected connected tab is opaque, bottom-aligned, and stacked above it to remove
  only its own segment. Figaro Dark and Figaro Light set the divider transparent and use the active
  tab's editor-matched fill alone, so no tab/editor border appears in the native pair.
- The title bar remains the native drag surface outside controls and tabs. Every tab, close action,
  and all-tabs action is explicitly `--wails-draggable: no-drag`, and double-clicking a tab does not
  maximize the window.

### 20.2 Tab Styling
- Width: `clamp(104px, 18vw, 200px)` and height: `38px`; connected tabs use the approved theme-token
  `8px 8px 0 0` top-corner radius.
- Inactive tabs are intentionally quiet. Hover and active states use theme variables; the active tab
  uses the editor surface, inverse radius-matched radial junctions beside its square lower corners,
  and no bottom border so it visibly connects to the workspace without becoming a pill. Figaro Dark
  and Figaro Light also remove its side/top outline and let inactive tabs inherit the
  titlebar/file-tree surface; other themes may retain a theme-derived outline.
- The workspace below retains an 8px top-left corner when a later tab is active, and removes that
  corner only while the first displayed tab is active and connected there.
- Long titles use a middle ellipsis so both their opening and differentiating filename ending remain
  visible. Nested files also show a muted, end-preserving parent path; under width pressure that
  path shrinks before the filename does. The icon and close target remain fixed-width, and every
  close control stays visible at a quiet opacity before hover or focus.
- Dirty tabs display a warning-colored dot. Keyboard focus has a visible focus ring.
- During a drag, the source tab fades and the destination displays a precise before/after accent
  indicator. After the movement threshold, native selection is disabled across the complete
  application until drop or cancellation, preventing a pointer beyond the rail from selecting
  file-tree or document text.

### 20.3 Tab Behavior
- Deduplication: opening an existing resource switches to its tab.
- Auto-save on switch, continuously updated cursor memory (including Settings detours and restart
  recovery), bounded vertical-wheel and Ctrl+PageUp/PageDown tab switching, middle-click close,
  right-click or Shift+F10 context menu, and selection-safe pointer-driven drag reorder that does
  not depend on native HTML drag events. A newly opened Markdown buffer with complete leading
  Properties and no saved or requested position places its initial selection at the start of the
  first line after frontmatter; remembered selections and explicit search, task, calendar, or
  health-result line targets retain priority. Wheel and Page shortcuts stop at the first and last
  buffers. Left/Right navigation retains focus on the logical tab even if a concurrent dirty/save
  transition repaints its DOM node. Context-menu Up/Down navigation wraps, Home/End jump to the
  boundary, and Escape returns focus to the tab.
- Pin tab: right-click → "Pin Tab". Pinned tabs stay leftmost with an accented icon and stronger
  title.
- Reordering persists with the session and is restricted to the current pin group.
- Opening, selecting, restoring, or pinning a tab keeps the active tab fully visible without
  reordering it.
- Closing the final tab returns the user to the un-tabbed workspace overview.
- Session persistence: tabs, cursor positions, expanded dirs saved to a machine-local record per
  vault (legacy `vault/.config/session.json` is read once).

### 20.4 All-Tabs Dropdown
- Compact chevron button (`#all-tabs-btn`) at the right edge of the title-bar rail, hidden whenever
  every tab fits.
- Clicking opens a responsive scrollable dropdown (up to `360px` wide and `320px` tall) listing
  every open tab with its complete title and parent vault path.
- Active tab highlighted with accent color, dirty tabs marked with a warning dot.
- Menu items are native buttons using the approved menu primitive. Click or keyboard activation
  calls `switchTab()`, closes the dropdown, and scrolls that tab into view; Arrow Up/Down and
  Home/End move within the menu, while Escape closes it and restores focus to the chevron.
- Outside click dismisses the dropdown and keeps its expanded state synchronized.
- Live-updates if the dropdown is open and tabs change.

---

## 21. Settings Tab

- Multi-option Pure mode, Navigation, and Vim mode sections are named inset
  groups, with headings above their left-aligned option labels. Their background
  uses the exact workspace surface beneath Settings, without a border or shadow.

- **Editor → Smooth mouse-wheel scrolling** is an opt-in, local webview
  preference, off by default. It eases coarse vertical wheel steps in Markdown
  and code editors, with bounded accumulation and immediate reversal. macOS and
  Apple touch platforms always use native scrolling; their toggle is disabled.
  Reduced motion, small/fractional pixel movement, horizontal gestures, modified
  wheel input and nested scrollable controls keep native handling. Keyboard,
  pointer/touch input, selection/document changes, resizing, preference changes,
  lost focus and page visibility changes cancel pending motion. Programmatic
  navigation and Pure typewriter scrolling retain their independent behavior.

- **Editor → Personal dictionary** manages accepted words for every note in this
  vault. Settings shows only the accepted-word count and **Manage…**. That button
  and **Manage dictionary…** under Proofreading in both Writing lenses views
  open the shared resizable dictionary dialog and focus Search words. Search,
  Add, status and Done remain outside its bounded scrolling list. The alphabetical list supports
  case/accent/apostrophe-normalized search, total/matching counts, Add word, and
  Remove. It mounts 100 matches at a time with Show more. Empty/loading states
  and retryable errors are explicit. Writes save immediately and pessimistically;
  failed writes retain effective words. Undo restores the last removed entry
  using Add, preserving any intervening additions. Successful changes refresh
  inline and context-menu spelling without rewriting notes. Undo is local to the
  open Settings panel, including across dialog closes. Search and unfinished Add
  text also survive reopening. Done/Escape return focus to Manage; closing during
  a save does not cancel persistence or let completion steal focus. A later error
  appears on the Settings summary and remains retryable in the dialog. Disposing
  the Settings panel closes its dialog and releases its dictionary subscription.

- **Vault care**: a themed **Review…** action opens the read-only Vault-health
  report. It is a deliberate maintenance surface rather than an automatic
  startup check, so large vault walks occur only when the user asks for them.
  **Startup logs → Open startup logs** opens the local diagnostics folder in the
  file manager. Its approved button disables with “Opening…” while pending;
  an accessible themed notice reports success or failure and allows retry.
  Help search can navigate to this action using startup/slow-launch keywords.
  The adjacent durable **Recently deleted** list reads the vault-local,
  Git-backed recovery registry and offers a themed **Restore** button per item;
  an occupied original path is reported without replacement or record loss.
- **Updates**: **Check for updates** is off by default and stored per machine, never in the vault.
  While it is off Figaro makes no update request; **Check now** still checks on demand. When on,
  Figaro checks the latest GitHub release once per launch, after startup finishes, and, if a newer
  release is available, asks before downloading (**Download and install** / **Not now**). The native updater
  downloads only the platform's single-entry `figaro-<tag>-<platform>-update` archive, verifies it
  against the release's `SHA256SUMS`, stages it, and then asks before restarting (**Restart now** /
  **Later**). The card shows the current state (latest, available, ready, or the error) with one
  matching action button. A release without an update archive for the platform reports an error
  instead of offering another download; platforms without published builds show the setting
  disabled.
  - **Checksums are required.** A release with no `SHA256SUMS`, no line for the archive, or a value
    that is not a SHA-256 digest is still reported as available, but its install is refused, with
    the reason, before anything is downloaded. Releases are not signature-verified.
  - **Slow downloads finish.** There is no limit on the whole download. Figaro gives up only on a
    connection that stops: 15 seconds to connect, 15 seconds for the TLS handshake, 30 seconds for
    response headers, and 60 seconds without receiving any of the body, which reports that the
    download stalled. One install is bounded at six hours.
  - **Restarting is leaving.** **Restart now** in the notice and **Restart to update** on the card
    run the exit protection of §2.4 first. **Keep editing** leaves the update staged and **Restart
    to update** still offered.
- **About**: a read-only, themed value shows the exact packaged Figaro version
  from the embedded Wails product metadata. It displays **Unavailable** if that
  metadata cannot be supplied and never adds static information to the
  document-focused status bar.

### 21.1 Layout
- Wide Settings views use two independent intrinsic-height card stacks:
  Appearance and Editor form the writing stack, while Kanban, Automation, PDF
  Export, Updates, Vault care, and About form the workspace stack. Cards never stretch
  to match an unrelated neighbor; below 960px the groups become one logical
  column in the same keyboard order, with no accordion or hidden category.
- Activating Settings moves focus to its semantic **Settings** heading without
  scrolling the view. Closing Settings restores the remembered editor
  selection when returning to a file.
- Compact steppers, toggles, and selects expose explicit labels or labelled groups rather than
  relying on nearby visual text. Specialized Pure, navigation, Vim, diagnostics, link-style,
  Auto-Save, and PDF-browser options also use the shared hover/focus tooltip for concise behavioral
  explanations; the tooltip supplements rather than replaces each control's accessible name. A
  visible tooltip is dismissed as soon as its owner is removed or a layout change moves that owner
  away from the stationary pointer, so detached or reflowed controls cannot leave stale hints
  behind.
- Section headers with **icons** and descriptive text.
- **Theme picker**: a select-only combo box showing the current theme, with a scrollable menu of all
  18 themes.
- **Font picker**: select-only combo box with 16 available fonts (Inter, Figtree, Atkinson
  Hyperlegible, IBM Plex Sans, Fira Sans, EB Garamond, Crimson Pro, Exo 2, Dancing Script, Overpass,
  Alegreya, Alegreya Sans, JetBrains Mono, Work Sans, ETbb, Reforma 1918). Font files are vendored
  locally as woff2. The prose font is persisted to `settings.json` and applied in real time.
- **Code Font**: a separate font-family preference for supported source-code files. It is stored as
  `code_font`; Markdown prose and rendered Markdown code blocks retain their normal typography.
- **Pure mode**: one compact Appearance section owns enabled-by-default **Typewriter scrolling**,
  **Focus scope** (`Off`, `Phrase`, or `Paragraph`, default `Off`), and disabled-by-default **Adapt
  text to window size**. Focus scope and other select-only listboxes use a body-level overlay whose
  pure placement plan keeps the popup aligned with its trigger, flips it above when necessary, and
  clamps it inside the viewport rather than inheriting transformed or clipped panels. Inline Help
  and sidebar-search results remain deliberately contained in their own surfaces. A profile without
  a stored Typewriter value uses Typewriter scrolling; focus and adaptive behavior remain explicit
  opt-ins. With an active file and collapsed sidebar Figaro always applies the edge-to-edge shell
  and writing contract from §1.1 regardless of an open details pane. These behavior preferences and
  the expanded/collapsed sidebar state persist independently, while the vault session remembers the
  active buffer; when they restore, Figaro reveals that buffer directly in Pure mode without an
  intermediate expanded-shell frame.
- The Theme, Font, and Code Font controls keep focus on their labelled combo-box
  trigger, expose the active/selected option, use arrows and Home/End to
  browse, Enter/Space to open or choose, Escape to close, and Tab to close
  before advancing normally. Their quiet variant uses a tonal surface without
  a resting border; pointer-open state changes the surface and chevron without
  showing a focus halo, while keyboard focus shows the halo.
- **Default Text Size**: −/+ buttons adjusting the permanent editor baseline from 70% to 150% in 10%
  steps. The displayed 100% baseline is 16.2px, the buttons and value share one continuous themed
  background, and changing it clears temporary scale overrides from currently open buffers.
  Ctrl/Cmd+mouse-wheel over the main editor changes only its active open buffer, updates its visible
  status-bar Scale value, and the status-bar **Scale** button returns it to this Settings value.
- **Tab Size**: an approved stepper with a decrement button, editable number box, and increment
  button controls one whole-space indentation width from 2 through 8, defaulting to 4. Native number
  spinners are suppressed; the buttons disable at their bounds, keyboard entry remains available,
  and a failed vault-settings write restores the last confirmed value in both the control and every
  live editor surface.
- **Text Width**: −/+ buttons adjusting editor max-width from 50% (350px) to 200% (1400px) in 10%
  steps. Base is 700px and persisted to localStorage; the buttons and value share the same
  continuous themed background as the font-size stepper.
- **Show document path**: disabled-by-default toggle for a compact breadcrumb between the tab rail
  and editor. When enabled it shows the active file or Draw.io document's vault-relative folders and
  filename, updates after tab switches and moves, and stays hidden for workspace views and external
  launch documents.
- **Auto-Save**: content-only save interval for the active dirty file (Off / 5s / 10s / 30s / 1min /
  5min). Persisted as `auto_save_seconds` and styled as a themed keyboard-accessible combobox.
- **Show line numbers**: persistent iOS-style toggle for the cursor-relative CodeMirror gutter,
  disabled by default and applied live to the current editor. The cursor line is blank and
  surrounding logical lines show their distance from it. Number rows share CodeMirror’s vertical
  coordinates with activity dates and block guides; current-line gutter shading applies only to the
  number column. Toggling line numbers immediately repositions activity dates and block guides
  outside the writing column without needing a resize or another edit.
- **Show Markdown lint**: persistent, enabled-by-default toggle for local Markdown diagnostics. It
  applies live, removes or restores only lint markers, and never changes note text.

- **Move by visual rows**: Vim-only persistent toggle. It remains disabled until Vim mode is
  enabled; when active, `j`, `k`, and Up/Down traverse wrapped display rows with a one-source-line
  fallback for stalled or skipped engine results and an exact-position clamp for backwards edge
  results, while operator-pending motions stay source-line based.
- **Enter rendered blocks**: Vim-only persistent toggle. It remains disabled until Vim mode is
  enabled; when active, Normal `j`/Down and `k`/Up enter adjacent rendered fences or reveal an
  adjacent table's raw source instead of skipping the block. Leading frontmatter has a narrower
  invariant independent of this setting: `gg` preserves Properties and `k`/Up deliberately reveals
  its raw YAML. Visual selection through fenced blocks and tables reveals their source regardless of
  this toggle so Visual mode cannot collapse at a preview boundary.
- **Links style**: themed, keyboard-accessible combobox for Markdown or conventional target-first
  Wikilinks. A change always requires a rewrite/keep/cancel decision.
- **Auto-Commit**: themed on/off toggle, persisted as `auto_commit_enabled` and enabled by default.
  When on, each successful save records only that file; it has no interval or whole-vault commit
  mode. Legacy `auto_commit_seconds` values migrate once: zero becomes off and every enabled legacy
  value becomes on.
- **Vim toggle**: an iOS-style toggle switch with smooth sliding animation and a linked,
  keyboard-accessible visual-row motion toggle.
- **Figaro version**: read-only value in the About card, announced after its
  embedded product metadata is loaded.
- Settings cards and their sections are grouped by spacing and layered theme
  surfaces without decorative outer borders or dividers. Pickers, steppers,
  and selects use the same borderless control layer. Short segmented choices
  provide the canonical pill track and sliding selection used throughout Figaro.
  Figaro Light uses a visibly distinct warm control surface; selected choices
  use each theme's accent surface and foreground instead of a fixed color;
  validation/error state and Windows forced-colors mode restore an explicit
  boundary when color layers alone are insufficient.

### 21.2 Theme Engine
- 18 built-in themes bundled in `frontend/themes/` as CSS files.
- The native Figaro pair keeps the same semantic roles and accessible text/link contrast in both
  light and dark modes. Titlebar, file tree, and the file-tree-width application-status region form
  one solid navigation plane; active tab, CodeMirror disclosure gutter, editor, and the remaining
  buffer-status region form one solid reading plane. In Figaro Dark the reading plane is subtly
  brighter than the navigation plane, and even its dim secondary text retains at least 4.5:1
  contrast on the darker interactive surface. The seam between those planes, the tab outline, and
  the status-bar rule are absent, while the sidebar-tools rule and buffer-status separators remain
  subtle but visible. Selected tree entries and Settings cards keep their purposeful component
  states without reintroducing structural gradients or borders.
- Selected theme persisted to `vault/.config/settings.json`; a local mirror
  paints the next shell frame immediately, then the authoritative setting is
  applied before the selected buffer is read or vault indexing starts.
- Themes apply instantly via injected `<style id="theme-style">` without page reload.
- Theme list fetched via backend API, dropdown populated dynamically.

### 21.3 Vim Mode
- Toggle via the Settings tab switch.
- Uses `@replit/codemirror-vim` (vendored).
- Enabled or disabled at runtime through a preloaded CodeMirror `Compartment`
  — no module loading or page reload is required.
- Custom Ex commands: `:w`, `:e`, `:q`, `:wq`, `:x`.

---

## 22. File Tree Density
- Row height: `24px` for a compact, VS Code/Obsidian-like density.
- Node padding: `padding: 0 9px; margin: 1px 6px`.
- Node name: `font-size: 13px; line-height: 1.25` — text stays centered with its 16px icon, without
  clipping.
- Folders before files, both sorted alphabetically.
- Dot-files remain hidden. Unsupported/binary files use normal row opacity plus a semantic or
  generic file icon, remain selectable and operable, and expose the viewport-clamped shared tooltip
  on hover or keyboard focus without opening or replacing the CodeMirror buffer.
- Files excluded by the 50 MB editor admission limit, binary/NUL detection, invalid UTF-8, or a read
  failure preserve that normal icon and 24px geometry while adding the approved
  `file-issue--warning` or `file-issue--danger` tint and alert marker. Collapsed folders count
  distinct affected descendants. Activating an affected row opens diagnostics instead of the editor;
  hover/focus announces the diagnosis, recovery, unchanged-file guarantee, and Enter action.
- Every operation-selected row uses one accent-tinted background and heavier label without an inset
  edge or shadow. The active document has only a non-visual `aria-current` marker in the tree; any
  unsaved file buffer uses a warning dot with assistive “Unsaved changes” text. Keyboard focus
  remains a separate outline, and Cut adds a compact scissors marker rather than another background.
- Custom entry colors apply to both the icon and name through `--file-tree-entry-color`; a custom
  Lucide icon replaces the semantic default glyph without changing row geometry.

---

## 23. Dev / Debug Mode

### 23.1 Browser DevTools
- Run `./scripts/debug.sh` to start the Go file server (`cmd/devserver`) on `:34115` and a
  development build of Figaro that loads its frontend from that server.
- Open `http://localhost:34115` in a regular browser for full DevTools (Elements, Console, Styles,
  Computed).
- When no Wails backend is detected (after ~2 seconds), the UI boots in debug mode with **mock API
  responses**:
  - Returns a sample `Welcome.md` file and empty planning data, while loading
    the actual bundled theme manifest and requested theme CSS so visual and
    accessibility inspection uses the production palette.
  - All API methods return sensible defaults so the full UI renders for CSS inspection.
- `go run ./cmd/devserver` starts a Go `http.FileServer` from the project root.
- `debug.sh` sets `FRONTEND_DEVSERVER_URL=http://localhost:34115`; the native bridge also trusts
  that origin.

### 23.2 WebKit Inspector
- Disabled by default in normal builds. Set `FIGARO_WEBKIT_INSPECTOR=1` before launch to opt into
  the loopback-only inspector at `http://127.0.0.1:29222`.
- `./scripts/debug.sh` enables that development-only flag automatically.
- Note: WebKitGTK 2.52 may use WebSocket protocol — browser DevTools via `./scripts/debug.sh` is
  more reliable.
- Set `window.__figaroDrawioDebug = true` in the development console before a
  diagram Save to emit a metadata-only Draw.io message trace. It records event
  names, actions, byte counts, timeout, and persistence outcome, but never
  XML or SVG contents. Read `window.__figaroDrawioProtocolTrace` to copy the
  last 100 entries. `localStorage.setItem('figaro.drawio.debug', 'true')`
  retains the opt-in across reloads; remove the key to disable it.

---

## 24. Window and Machine-Local State Management
- Frameless window with native `--wails-draggable` CSS on the top bar for OS-level drag.
- Window controls (minimize, maximize, close) in the top bar, routed through the native Wails `App`
  binding.
- Resize grip at the physical window bottom-right, independent of the buffer-status width: drag to
  resize. On Windows and Linux the first move of a held press hands the gesture to the operating
  system's frameless resize, the same one the Wails border zone starts, so releasing the button
  always ends it. Elsewhere the page resizes through `WindowSetSize`, starting from the real window
  size, and any move without the primary button down ends the resize. It stays visible outside Pure
  mode and is hidden in Pure mode.
- `WindowStartResize(direction)` for programmatic edge resizing (N/S/E/W/NE/NW/SE/SW).
- On Linux and Windows the Wails runtime resizes a frameless window when a press lands within 5px
  of its border. In the desktop webview, invisible strips cover the right and bottom 5px above every
  pane, so a scroller that reaches the border (the editor, Settings, boards) cannot take that press
  for its scrollbar.

### 24.1 Persisted State Contract
- Persist only schema version `1`, the last normal width, the last normal height, and whether the
  window was maximized.
- Never persist `x`/`y` coordinates. The native Wails backend centers the window on every launch so
  a disconnected or rearranged monitor cannot strand the frameless title bar off-screen.
- Never persist or restore minimized state. A minimize action first captures the preceding normal or
  maximized presentation; shutdown while minimized therefore reuses that last meaningful state.
- Ignore fullscreen and incomplete/transitional observations rather than treating their dimensions
  as normal restore geometry.
- A normal observation updates width/height and clears the maximized flag. A maximized observation
  changes only the flag, preserving the normal dimensions as native restore bounds.
- Do not query native window state eagerly during startup: Linux GTK may not have realised the
  window yet. Capture before Figaro's minimize/maximize controls act, during shutdown, and 250 ms
  after native browser resize events settle. The debounced resize path covers native edge resizing,
  snapping, and window-manager shortcuts that bypass custom controls.

### 24.2 Startup and Recovery
- Default normal dimensions are `1280 × 800`; minimum dimensions are `800 × 500`.
- Load normal dimensions into the Wails application options, allow Wails to center the initial
  window, then apply the saved maximized start state when present.
- Clamp saved dimensions below the minimum. Treat malformed JSON, unsupported schema versions,
  non-positive dimensions, and either dimension above `32768` as invalid and use the safe default.
- A missing record is a normal first-launch condition and uses the default. A valid later capture
  creates or repairs the record.
- Failure to locate the platform directory is logged and disables persistence for that launch. A
  write failure is logged and may be retried by a later capture. Neither failure prevents the
  application from starting or operating.

### 24.3 Machine-Local Storage
- Window state and installed browser paths are host-specific and must never be stored in
  `vault/.config/settings.json` or the session record.
- Linux: `$XDG_CONFIG_HOME/figaro/window-state.json`, or `$HOME/.config/figaro/window-state.json`
  when `XDG_CONFIG_HOME` is unset.
- macOS: `$HOME/Library/Application Support/figaro/window-state.json`.
- Windows: `%LocalAppData%\figaro\window-state.json`; do not use roaming `%AppData%` for
  display-dependent state.
- Request `0700` for the application directory and `0600` for the record where the platform supports
  Unix permission bits.

### 24.4 PDF Browser Preference
- Store schema version `1` and optional `pdf_browser_path` in `machine-settings.json`, beside
  `window-state.json` in each platform directory above. Clearing the preference omits the path and
  restores automatic discovery.
- A manual selection is persisted only after Figaro launches it with an isolated temporary profile,
  discovers its DevTools endpoint, connects over WebSocket, and completes `Browser.getVersion`. Do
  not restore a separate `--headless --version` probe or force `--disable-extensions`.
- At export time, validate the configured executable again. If it has moved or fails startup, log
  the exact rejection and continue with automatic Chrome/Chromium, Brave, Edge, and supported
  platform fallback discovery. On Linux, scan `/snap/bin` for conservatively named Chromium-family
  commands and subject every result to the same DevTools validation. A selected or discovered
  `/snap/bin/<snap>[.<app>]` command must use `$HOME/snap/<snap>/common/figaro` for its ephemeral
  validation and export workspaces; remove each leaf workspace after the operation.
- Never adopt a `pdf_browser_path` found in a vault's `.config/settings.json`. A vault travels, and
  export would start whatever executable that key names, so startup removes the legacy key and
  leaves the machine-local preference as it is. If export then finds no browser, the user chooses
  one again in Settings, where the selection is validated.

---

## 25. Git-Based File History

### 25.1 Overview
Figaro initializes a local Git repository in the vault. **Auto-Save** writes the active dirty file;
the enabled **Auto-Commit** toggle then records that same file after each successful save. There is
no background interval or whole-vault auto-commit path, preserving note-local history with no
network service. File-tree deletion is an explicit safety operation independent of the Auto-Commit
toggle: it records the current target contents before direct filesystem removal.

### 25.2 Repository
- Initialized automatically on first launch in the vault root directory.
- Vault configuration is eligible for Git tracking. Startup removes the exact legacy `.config/`
  ignore line previously inserted by Figaro, preserving other rules and line endings. It does not
  create an otherwise absent `.gitignore`, stage files, or create commits. Preference writes do not
  broaden the per-note automatic history contract.
- All commits use author "figaro <figaro@local>".
- `auto_commit_enabled` defaults to `true`. Legacy `auto_commit_seconds` settings migrate once: `0`
  becomes off, while every previously enabled interval or **On Save** setting becomes the safe
  per-save mode.

### 25.3 Commit Sources
| Source | Trigger | Behavior |
|--------|---------|----------|
| **Explicit save** | Ctrl+S / Cmd+S | Writes the active file after its optimistic timestamp check; when Auto-Commit is enabled, that successful write then commits only that file. |
| **Auto-Save timer** | Configurable interval (default 5 min, 5s–5min, or Off) | Writes the active dirty file; when Auto-Commit is enabled, that successful write then commits only that file. |
| **Save to history** | Click the status-bar action shown only for a file with unrecorded changes | Saves pending active-editor text and commits only that file, preserving unrelated staged changes; the action hides again after success and returns with the next edit. |
| **History restore** | Click **Revert to this version** beside a selected history entry, then confirm | Saves and commits the current file version first, restores and commits the selected contents, then reloads History with the restored snapshot as latest. |
| **Pre-delete archive** | Confirm **Delete from vault?** in the file tree | Saves affected open file tabs, then stages the exact target state: current regular files/symlinks plus removal of previously tracked children no longer present. When current content differs from history, one `archive before delete` commit records it; already recorded unchanged content reuses the existing commit, and empty folders need no content object. Before removal, Figaro atomically adds an opaque record to the vault-local recovery registry. Unrelated staged changes, save/archive failure, or registry-write failure leaves the target on disk. |
| **Deletion Undo / recovery** | Activate status-bar **Undo** within ten seconds, or **Settings → Vault care → Recently deleted → Restore** later | Reads the exact recorded commit, reconstructs the complete path under a root-scoped sibling staging name, refuses an occupied destination or missing parent, publishes with one rename, then removes that record. The Git archive remains local history. |
| **Backend commit API** | `CommitCurrentFile` | Powers enabled per-save history, the status action, and history restore through the native Wails `App` binding. |

### 25.4 API Methods (Go Backend → Frontend)
| Method | Returns | Purpose |
|--------|---------|---------|
| `SpellingDictionaryLoad()` | accepted words | Read this vault’s personal spelling words without writing |
| `SpellingDictionaryAdd(word)` | accepted words | Validate, merge, and atomically persist one accepted word |
| `SpellingDictionaryRemove(word)` | accepted words | Normalize and atomically remove one stored entry, preserving other words and metadata |
| `WritingLensesLoad(document)` | normalized preferences | Read version 1/2/3 document choices and legacy defaults without writing |
| `WritingLensesSave(document, preferences)` | — | Validate and atomically persist version 3 document choices |
| `WritingLensesApplyAll(preferences)` | — | Atomically update all saved document choices and future defaults, preserving metadata |
| `WritingInitialize()` | — | Initialize the embedded Vale rules and sentence model in the background |
| `WritingAnalyze(id, source)` | Vale JSON string | Analyze the current mapped prose snapshot with fixed local rules |
| `WritingCancel(id)` | — | Cancel or prevent a superseded embedded analysis request |
| `GetFileHistory(path)` | `[{hash, timestamp, message}]` | List all commits touching a file |
| `GetFileVersion(path, hash)` | file content as string | Retrieve file content at a specific commit |
| `GetRecentlyDeleted()` | `[{id, path, kind, snapshot, deleted_at}]` | List durable recovery records newest first |
| `RestoreRecentlyDeleted(id)` | `{success, path, error}` | Collision-safe atomic restore of one archived path |
| `GetCommitCount(path)` | `int` | Number of commits for a file |
| `GetVaultHealth()` | grouped issue arrays | Read-only local-link, attachment, filename, and frontmatter findings |
| `GetVaultFileIssues()` | file issue array | Return current bounded-read, configuration, and history findings without starting another scan |
| `RecheckVaultFileIssues()` | file issue array | Reinspect only current native findings and restore recovered Markdown to the warm index |
| `AutoSaveLoad()` | `int` (seconds) | Read auto-save interval from `settings.json` |
| `AutoSaveSave(seconds)` | — | Persist auto-save interval to `settings.json` |
| `AutoCommitLoad()` | `bool` | Read the enabled per-save, single-file history toggle from `settings.json` |
| `AutoCommitSave(enabled)` | — | Persist the per-save, single-file history toggle |
| `VimVisualRowsLoad()` | `{enabled: bool}` | Read the Vim wrapped-display-row motion preference from `settings.json` |
| `VimVisualRowsSave(enabled)` | — | Persist the Vim wrapped-display-row motion preference |
| `VimRevealBlocksLoad()` | `{enabled: bool}` | Read the Vim rendered-block entry preference from `settings.json` |
| `VimRevealBlocksSave(enabled)` | — | Persist the Vim rendered-block entry preference |
| `FileHasUncommittedChanges(path)` | `bool` | Report the active file's working-tree state without including unrelated paths |
| `SaveFileToDisk(path, content, expectedMtime)` | Saved disk version or conflict | Atomically save editor text before optional services |
| `RefreshSavedFile(path)` | — | Update task metadata and the index after the Git attempt; saved text survives failure |
| `CommitCurrentFile(path)` | — | Commit one file while preserving unrelated staged changes |

### 25.5 Status Bar
- The active-buffer region anchors history, relationships, and editor state to the left in this
  order: committed **Changes**, contextual **Save to history** when present, backlinks,
  Markdown/source-language or Vim mode, **Scale**, and UTF-8. It anchors document metrics to the
  right in this order: line/column, words, characters, and reading time.
- Shows the committed-history count for the active file as a native button: "0 changes" is
  dimmed/disabled, while "12 changes" is bright, uses the link cursor, and is keyboard-operable.
  Unsaved and uncommitted disk changes are not counted.
- Click, Enter, or Space opens the right sidebar History panel.
- The status bar does not show a clean Git state. **Save to history** appears only for an active
  file with unrecorded changes; activation saves pending editor content, commits only that file, and
  exposes saving/error states without losing the buffer. The action reappears on the next dirty
  transition.
- `#status-text` is a polite, atomic live status. Save failures include the native error cause,
  retain dirty in-memory content, and also invoke the blocking save-failure dialog described in
  §2.2/§11.2 so Pure mode cannot conceal them. An optional adjacent native action button supports
  messages such as `Deleted “Draft.md” · Undo` without putting the action inside the live region. At
  window widths up to 720px the bar removes extended character/encoding/type details; at 520px it
  also removes reading time and word count. Independently, a buffer-status width at or below 520px
  hides its left group and extended details; 360px also hides reading time and 220px hides word
  count. The 24px bar itself never wraps or grows, including beside an open right pane.
- `#status-file-issues` is a separate persistent semantic button and polite announcer. It stays
  absent when no attention is needed, with `display: none` and zero geometry so the fixed 24px row
  cannot grow, uses warning for safely isolated/degraded behavior and danger for unreadable or
  persistence-risk conditions, prefers concrete summaries such as **Disk full — saving blocked**,
  and opens the complete diagnostic list on click, Enter, or Space. Repeated identical failures
  neither republish state nor repeat the same live announcement. The button becomes icon-only with
  an accessible name in the collapsed rail and remains reachable as Pure mode's only bottom-left
  data-confidence exception.

### 25.6 Right Sidebar — History Panel
- Toggleable panel on the right side of the workspace (resizable via pointer or the same
  physical-direction separator keys, a shared 220px minimum with the maximum set by the remaining
  workspace and editor floor).
- Header: "History" title + × close button, with **Activity / Versions** below. Existing history
  entry points open Versions; clicking an activity date opens Activity.
- Lists commits for the active file by date/time, with a **Latest committed** marker for the current
  version. Commit hashes remain an internal lookup detail and are not displayed.
- The version container is a labelled selection list. Its native option buttons use roving focus:
  Arrow Up/Down selects and previews an adjacent version, Home/End jumps to a boundary, and
  Enter/Space activates the focused version.
- Sorted by commit time, most recent first. A version is listed when the note differs from the
  previous revision, across every branch in the vault's history, so autosaved versions stay listed
  when another branch has newer commits.
- **Click a version** → loads historical content into the editor in **read-only mode**:
  - Editor gets amber tint (`.history-mode` CSS class).
  - Banner at top identifies the read-only historical version; the selected entry in the right pane
    exposes **Compare to current** and **Revert to this version**.
  - **Compare to current** opens a full-width, in-place source diff below the controls. It shows
    only added/removed heading/list/code/frontmatter lines plus two surrounding context lines; long
    unchanged stretches collapse to one separator so History remains responsive.
  - Clipboard works (text can be selected and copied).
- **Revert to this version** opens a styled warning dialog focused on preserving the current file.
  Confirming saves and commits the live version, restores and commits the selected contents, then
  refreshes the panel with a notice and a **Latest committed** marker. Cancellation changes nothing,
  and a preservation failure leaves the historical view open with the current version intact.
- **Click the latest version** (top entry) → exits history mode (no need for read-only on current
  version).
- A shown version is never the note. While it is on screen the note's own text, including unsaved
  edits, stays its content: Auto-Save, Ctrl/Cmd+S, **Save to history**, switching tabs, and exit
  protection all write that text. The version cannot be changed, including through rendered
  controls such as task checkboxes, and writing lenses do not review it.
- Closing the panel (× button, History count click, or tab switch) restores the live editor content
  instantly, with its selection and undo history.
- Switching tabs closes the current pane; returning restores that tab’s selected History view and
  Activity scope for the session when its source still matches. Switching from a historical version
  to Activity first restores the owned live buffer.

### 25.6.1 Passage Activity

- **Settings → Editor → Navigation → Activity dates** is a vault-persistent,
  disabled-by-default toggle. It controls only the margin. No new lens or
  right-edge launcher is added; History's Activity tab works with dates hidden.
- The outer rail shows the latest recorded change among a passage's source
  lines. Top-level Markdown blocks are passages; frontmatter and separator
  rules have no marker. The existing heading/block controls remain inside it.
- Adjacent passages with the same local calendar day share one marker, in
  document order. Different days and undated unknown/unrecorded passages break a group.
  Nonadjacent dates may repeat; the first visible passage supplies context when
  scrolling into a group. Margin labels always use day, three-letter English
  month, and two-digit year, such as **7 Sep 26**, including the current year.
  The full ISO date remains accessible on hover/focus. Pure mode suppresses the rail and open pane
  without changing choices.
- A click selects the consecutive group in Activity without moving the caret
  or modifying Markdown. Changes are grouped by day, with time, an excerpt,
  **View changes**, and a link button that selects the corresponding current
  passage and unfolds it if needed. A subtle source highlight identifies the
  selected group. Activity never replaces the editable buffer with a snapshot.
- Exact unchanged lines retain attribution across prepends and unique moves.
  Renames/folder moves made in Figaro record path boundaries transactionally in
  `.config/activity-paths.json`, including collision copies during merges.
  Recorded Git renames outside Figaro use similarity detection where possible.
  Notes inside folders support activity on Linux, Windows, and macOS; native
  path separators do not change their Git identity or recorded dates.
- Edits observed in the live editor immediately receive the local edit day as
  an ephemeral display date, while retaining their unrecorded status. Same-day
  recorded and temporary passages share one marker; its tooltip identifies
  pending history. Background projection and ordinary saves retain observed
  dates; confirmed Git attribution replaces them, including after an overnight
  commit. Further edits use their actual new local day.
- Temporary dates live only in the mounted editor state. They are discarded on
  document reset/reopen or application close and are never written to Markdown
  or settings. Programmatic document loads do not count as edits. Existing
  unrecorded/unknown passages without an observed edit stay undated. Auto-Save
  alone supplies no Git date; Auto-Commit and manual history scheduling remain
  unchanged. Native read/worker errors expose Retry without blocking edits.
- Git committer timestamps on the current branch's first-parent history supply
  dates, displayed in the user's local timezone. They are not meeting dates or
  proof of every keystroke's time. Authored `@today`, `@tomorrow`, and date links
  retain their existing Calendar meaning. Activity adds no exported content.
- History reads are bounded to 2 MiB per snapshot, 32 MiB of revision sources,
  256 changed revisions, 20,000 visited commits, and a five-second traversal.
  A bounded walk leaves the oldest baseline unknown; at most 2,048 events are
  retained, with 4,000-character before/after excerpts. The pane shows at most
  100 recent changes for the selected passages and labels excerpts/limits.
- Application code and the activity worker initialize eagerly. Draft comparison
  and Markdown parsing run in the worker after a 180 ms quiet period. Typing
  maps existing ranges immediately, cancels obsolete work, and never rereads
  Git. Native loading is serialized/coalesced independently of save locks;
  stale results cannot annotate another note or overwrite newer draft ranges.

### 25.7 Conflict Detection
- Each save carries the version acknowledged by the latest successful read or write. Async loads
  update the current tab through an immutable transition; cursor/layout updates cannot strand the
  version on an old tab object, and stale loads cannot replace later edits or save acknowledgements.
- A successful write acknowledges its version before optional Git history finishes, even if a newer
  save is queued. The queue retains that version across failed writes; only the matching saved edit
  clears the dirty state.
- If the file changed externally before the write, the backend rejects the compare-and-swap save and
  returns the current version.
- **File changed on disk** offers **Overwrite file** or **Keep editing** without assuming who
  changed the file. Cancelling leaves the tab dirty and preserves its in-memory snapshot; it does
  not reload or discard content automatically. An approved overwrite supplies the version for
  subsequent saves. **Keep editing** stays answered for that note's background saves: Auto-Save
  and tab switches do not ask again, while **Ctrl/Cmd+S** and exit protection do.
- The backend keeps a monotonic per-file version when filesystem timestamps are too coarse to
  distinguish rapid successive writes.

---

## 26. Image Serving

### 26.1 Vault Image Serving
- Images referenced in Markdown (`![alt](path)`) are served from the vault directory by asset
  middleware that answers `/vault/` ahead of the bundled frontend.
- `imageField` plugin is configured with `basePath: '/vault/'` — all local image paths are prefixed
  with `/vault/`.
- The Go `vaultFileHandler` opens the vault with `os.OpenRoot` and serves its scoped filesystem
  through `http.FileServerFS`, behind `http.StripPrefix("/vault/", ...)`.
- The open root keeps served paths contained within the vault; path traversal and symlink escapes
  are not exposed through the handler.

### 26.2 Image Path Resolution
- **Relative paths** (`../attachments/photo.png`) — combined with basePath, browser normalizes `..`.
- **Absolute paths** (`/attachments/photo.png`) — served from vault root via
  `/vault/attachments/photo.png`.
- **Same-directory** (`photo.png`) — resolved relative to the current note's directory via
  CodeMirror `Compartment` that dynamically reconfigures `imageField`'s `basePath` when switching
  files.
- Inline `data:image/…` and page-made `blob:` sources pass through unchanged.
- **No external content.** An image addressed outside the vault — `http(s)://`, `//host`, `file:`,
  or another URL scheme by the link rule of §13.1 (a colon alone, as in `Re: chart.png`, is a file
  name) — is never requested. Its widget shows the image error state with "Image not shown: Figaro
  only shows images stored in your vault and never loads content from the internet." and the
  address as its tooltip (`markdownImageSourceIsOutsideVault`). The main window's content security
  policy enforces the same rule for everything else: scripts, styles, images, fonts, media,
  workers, and requests come only from the application (`'self'`, `wails:`,
  `http://wails.localhost`) or inline `data:`/`blob:`, and the only outside frame is
  `https://embed.diagrams.net` for Draw.io editing. Update checks stay native, opt-in requests;
  links open in the system browser only when clicked.
- PDF Preview applies the same containment rules before sandboxing, replacing
  local image sources with explicit encoded `/vault/…` URLs instead of relying
  on the opaque-origin frame to resolve a relative base URL.

### 26.3 Image Autocomplete
- Typing `![` triggers a completion dropdown listing all image files in the vault.
- Filtered by extension: png, jpg, jpeg, gif, svg, webp, bmp, ico.
- Sorted by modification time, most recent first.
- **Path resolution** on apply:
  - If typed prefix starts with `/` → absolute path from vault root: `![name](/path/to/photo.png)`
  - Otherwise → relative path from current note's directory: `![name](../../attachments/photo.png)`
- The `[` completion is for `.md` files; `](#` separately completes headings in the current Markdown
  note.

### 26.4 Clipboard Image Paste
- A native image paste is intercepted before the webview can insert an object-replacement character
  or local filesystem URL.
- The image is base64-encoded and passed through the native Wails binding to `SaveClipboardImage`;
  the backend validates the detected raster format and writes it through the root-scoped vault
  filesystem.
- Names are allocated across supported raster extensions as `image1`, `image2`, and so on, so an
  existing image is never replaced. The returned Markdown uses the matching capitalized alt text
  (`Image1`, `Image2`) and a same-directory filename.
- The link replaces the current selection only after persistence succeeds. If the user changes notes
  while the asynchronous write is running, the asset remains safely saved but is not inserted into
  the wrong document.
- Keyboard paste events and the editor context-menu Paste action share this behavior. Plain-text
  clipboard content continues through the normal CodeMirror paste path.

### 26.5 Smart Rich Paste
- Rich conversion is automatic only when inertly parsed clipboard HTML contains semantic elements or
  whitelisted inline emphasis styles. A presentation-only `<div>`/`<span>` wrapper falls through to
  its exact `text/plain` representation.
- The converter emits ordinary Markdown for headings, bold/italic/strikethrough, highlight, links,
  lists, blockquotes, task checkboxes, fenced code, rules, and rectangular tables. Link destinations
  containing spaces or parentheses use portable angle-bracket destinations. Remote HTML images
  reduce to their alt text and are never loaded; executable elements, event attributes, and unsafe
  link schemes are discarded.
- Structure-preserving AI compatibility recognizes shape-based code wrappers and language headers,
  restores `<br>` line breaks within code, removes only positively identified duplicate language
  labels, expands collapsed one-line fences, and translates `\(...\)` / `\[...\]` math delimiters
  outside inline and fenced code. It does not remove emoji, mutate URLs, downgrade headings, infer
  structure from plain text, or broadly reformat prose.
- Paste priority is internal Figaro Markdown, explicit plain-text bypass, a validated
  high-confidence table, image, URL-over-selection, protected source context, semantic rich HTML,
  then native/plain fallback. A spreadsheet table therefore wins when the clipboard also advertises
  the selected cells as an image; an ordinary image still wins over general rich HTML. Native paste
  uses CodeMirror's Markdown extension; the pure URL plan and editor syntax adapter provide the
  identical one-transaction result for Vim `p`/`P` and Async Clipboard menu paste. Block conversion
  adds safe blank-line boundaries; inline paste into revealed table source never injects a block.
- HTML is capped at 1,000,000 characters and 20,000 parsed elements. Parsing and conversion failures
  always fall back to clipboard plain text without a partial edit. A handled paste dispatches one
  `input.paste` transaction, so one Undo restores the exact prior source.
- The editor copy handler writes exact selected source plus a best-effort
  `application/x-figaro-markdown` marker. Both keyboard and Async Clipboard context-menu paths honor
  that provenance when the webview exposes it.

---

## 27. Editor Width & Text Scaling

### 27.1 Text Width
- CSS variable `--editor-width` (default 700px) supplies the configured base for `.cm-content` and
  `.cm-line`; `--editor-active-width` normally aliases it and may carry the coupled 94/100/108% Pure
  adaptive band.
- Settings tab buttons adjust from 50% (350px) to 200% (1400px) in 10% steps.
- Persisted to `localStorage` key `editor-text-width`.
- CodeMirror `requestMeasure()` called on change for live reflow.
- Pure **Adapt text to window size** uses the available editor viewport rather than outer-window
  width, applies three hysteretic bands instead of continuous resizing, and scales
  `--editor-active-width` with `--editor-active-font-size` so the authored line measure remains
  stable. It is omitted from normal mode and printable output.

### 27.2 Default and Temporary Text Scale
- CSS variable `--font-size-editor` (default 16.2px at the displayed 100% setting).
- Settings **Default Text Size** buttons adjust the permanent baseline from 70% to 150% in 10% steps
  and persist it to `localStorage` key `editor-font-size`.
- Ctrl/Cmd+mouse-wheel uses the same range and steps but stores the result only on the active open
  file buffer. Every handled gesture updates the Scale value in the persistently visible normal-mode
  status row. Tab switches restore each buffer's value; closing it discards the override; neither
  portable sessions nor recovery snapshots serialize it.
- The active file's status-bar **Scale** button exposes the effective percentage and resets it to
  the current Settings default. Calendar keeps the complete status-bar row but hides its main-pane
  buffer region; Settings, Kanban, and other non-file views keep the shared bar while hiding only
  file-specific actions as applicable.
- `--line-height-editor` remains the unitless `1.65` ratio at every scale; the changed font size
  supplies the proportional physical line height without double scaling.
- Each reflow remeasures CodeMirror, stable source footprints, and sticky headings while retaining
  the source position beneath the wheel. Text width remains an independent maximum capped by the
  available editor viewport.
- The UI and printable/PDF surfaces do not inherit temporary editor scaling.
- All 18 theme CSS files share the UI base sizes (`--font-size: 16px`, `--font-size-sm: 14px`).

### 27.3 Tab Size
- `tab_size` in vault `.config/settings.json` is a whole number from 2 through 8 and defaults to 4;
  invalid legacy or hand-edited values normalize back to 4.
- One root CodeMirror compartment supplies both `EditorState.tabSize` and an equal spaces-only
  `indentUnit`. Markdown/code file-mode switches do not replace it.
- Mermaid copies the root state into its temporary CodeMirror editor; rendered table previews keep
  source editing in the root editor and therefore require no nested profile.
- `--editor-tab-size` keeps literal-tab display in rendered code, source-code CSS, and Raw Text
  Preview aligned with the editing commands. The setting is visual/editorial and does not alter
  printable output.

---

## 28. Link Hover Preview

### 28.1 Overview
Hovering over a Markdown link shows link information on the shared themed tooltip surface: external
links show the URL plus **Ctrl/Cmd-click to open in your browser**, while internal file links show
the file path and an existence check (✓ Exists / ✗ Not found).

### 28.2 Implementation
- Custom `ViewPlugin` with `mouseover`/`mouseout` on `view.contentDOM` — bypasses
  `Decoration.replace` widget conflicts from `codemirror-live-markdown`'s `linkPlugin`.
- Uses `view.posAtCoords` → `syntaxTree.resolveInner` → parent walk to find the link node.
- Supports standard `[text](url)`, `URL` autolinks, `Image` links, `Autolink` nodes, and
  `[[WikiLink]]` patterns.
- Tooltip DOM combines `.ui-tooltip` with the `.link-hover-preview` content hook, is appended to
  `document.body`, and uses fixed positioning near the mouse cursor.
- File links call the native Wails `ReadFile` binding to check existence.
- The destination is resolved by the Markdown link rule in §13.1, exactly as a click resolves it,
  before the backend lookup.
- Percent-encoded URLs (`%20`) are decoded before display and backend calls.
- The tooltip writes the type label, destination, and status as text nodes. A destination that
  contains markup is shown as text and is never parsed as HTML.

### 28.3 CSS Classes
- `.ui-tooltip` — the canonical tooltip surface
- `.link-hover-preview` — structured link-preview content hook
- `.lh-type` — "External link" or "File link" label
- `.lh-url`, `.lh-path` — the URL/path display
- `.lh-hint` — the external browser modifier-click hint
- `.lh-status` — existence indicator: `.lh-checking` (…), `.lh-exists` (✓), `.lh-missing` (✗)

---

## 29. Content Preservation (In-Memory Cache)

### 29.1 Problem
The editor uses a single shared CodeMirror instance for all file tabs. When switching tabs, content
was auto-saved to disk — but if the save failed (permission error, network issue), the unsaved
content was permanently lost.

### 29.2 Fix
- **Cache on switch-away**: Before switching tabs, the buffer the editor holds for the tab is
  cached as `tab._content`. That is the tab's own text, never a History version on screen or the
  first half of a staged mount.
- **Restore from cache**: When switching back to a dirty tab, cached content is restored directly to
  the editor — no disk read needed.
- **Isolate undo on switch**: Mounting a different file serializes the outgoing open buffer's
  CodeMirror history, removes that field while installing the target source, then restores only the
  target buffer's matching snapshot. A first mount or externally changed source receives empty
  history, so no target can undo or redo another buffer's document replacement.
- **Avoid outgoing presentation work**: Markdown presentation and history are removed together
  before the source replacement. The target's pure stage plan prioritizes only syntax present in its
  source; helpers for syntax typed later attach after the ready boundary.
- **Refresh panel-edited images**: Returning from a Draw.io or Excalidraw panel to the same
  editor-owned Markdown document remounts its image presentation after the
  note is current, so a saved SVG replaces the prior Create/Open state without
  triggering an outgoing-document scan.
- **Cache cleared on save**: `tab._content` is set to `null` when `save_file` succeeds.
- Both `tabManager.js` (auto-save on switch) and `app.js` (Ctrl+S save) clear the cache on success.
- **Failure feedback**: The dirty cache remains intact and the live status bar
  announces the concrete native cause as `Save failed — <cause>`.

### 29.3 Data Flow
```
User types in file A → tab.dirty=true
User switches to file B → cache A's content → auto-save A to disk
  (if save fails, cache survives in memory)
User switches back to A → check tab._content
  (if dirty && cached → restore from cache, skip disk read)
```

---

## 30. Diagram Support (Mermaid, Vega, and Vega-Lite)

### 30.1 Overview
Fenced code blocks tagged `mermaid`, `vega`, or `vega-lite` are automatically rendered as live
diagrams in the editor.

### 30.2 Libraries
- **Mermaid.js** v11 — `frontend/vendored/mermaid/mermaid.min.js` (3.4MB)
- **Mermaid examples** v1.3.0 — `frontend/vendored/mermaid-examples/index.js`
  (the versioned Mermaid Live Editor chart/template catalogue)
- **Vega** v5 — `frontend/vendored/vega/vega.min.js` (504KB)
- **Vega-Lite** v5 — `frontend/vendored/vega/vega-lite.min.js` (247KB)
- **Vega-Embed** v6 — `frontend/vendored/vega/vega-embed.min.js` (60KB)

### 30.3 Implementation

#### 30.3.1 Live widgets and rendering

- A `StateField` scans diagram fences directly from the document. Block replacement decorations come
  from the field so CodeMirror can safely include their height in layout.
- Each diagram widget carries the fence's logical line count into the measured
  editor root. SVG output is centered and fitted down within that fixed source
  slot; loading, underflow outline, and error states cannot change its height.
- Language tag extracted from the info string (e.g., `mermaid`, `vega`, `vega-lite`).
- Code block replaced with a `DiagramWidget` — renders SVG via `mermaid.render()` or `vegaEmbed()`.
  Mermaid reuses a bounded source cache. Vega/Vega-Lite retain at most 64 outputs and 4,194,304
  UTF-16 code units of keys/SVG, keyed by effective appearance/data, container geometry and font
  generation; specs that load a file by URL and expressions reading time, randomness or
  window/screen state bypass reuse. Concurrent identical requests coalesce; failures remain
  retryable. Each mount has unique
  SVG IDs and preserved local references. Prepared live SVG subtrees survive source reveal and
  viewport removal in a per-editor cache capped at 32 previews and 4 MiB estimated SVG/key/node
  data. Their renderer identity, source, appearance, fonts and responsive width must still match;
  volatile and file-loading charts bypass retention. Returning to a valid prepared preview
  reattaches it before paint without SVG reparsing or the generation delay; controls and
  observers belong to the new wrapper. Held-key bursts defer prepared Mermaid attachment until
  quiet; Vega restores immediately. Active composition defers both, protecting its input region from SVG layout work.
  Source-height measurements separately retain up to 256 exact source/width/typography entries under
  a 1 MiB estimated-data cap, clearing on explicit typography or completed fonts. The live queue for
  new or invalidated output waits 120 ms after typing, composition or scrolling, then an idle
  opportunity; further input cancels the pending slot. Running DOM render work cannot be preempted.
  Source edits, appearance/font changes, resized containers and disposed widgets invalidate outdated
  results. Unstyled Mermaid live/editor previews retain the temporary application palette and
  editor-surface canvas; explicit Mermaid styling remains authoritative, and printable HTML/PDF use
  the unchanged authored source.
- Mermaid widgets draw the diagram at the size PDF Preview/export use: the SVG's
  natural viewBox size, or an authored `%% figaro:height N` with proportional
  width, capped at the column width. The widget box is the taller of the source
  lines and the drawing, with the drawing centered, and revealed source keeps
  that measured box height so following text does not move. Natural sizes are
  remembered per diagram in webview storage (hashed keys, no source text), so
  reopening a note reserves each box before rendering; only a new or changed
  diagram may grow once on its first render. A bottom-center vertical handle,
  the same 28px primitive as managed Vega-Lite charts, sits directly on the
  drawing's lower edge. Dragging clamps between 60px and 900px and stops where
  the column width would cap the drawing, shows only the live height, and
  writes one portable directive plus one undo item on release.
- The regular fenced-code renderer skips these three languages, so it cannot compete with the
  diagram replacement decoration.
- Mermaid is initialized during application startup with
  `securityLevel: 'loose'`; Vega and Vega-Lite availability is registered at
  the same boundary. The level stays `loose` because `strict` removes every
  `<use>` element, which draws the file and folder icons of tree-view diagrams.
  Before a rendered Mermaid SVG is cached or inserted, Figaro removes what the
  source could turn into script: script elements, event-handler attributes, and
  link addresses using `javascript:`, `vbscript:`, or `data:` outside an image.
  Fragment, relative, web, and mail addresses stay.
- A Mermaid diagram loads images only from the open vault, addressed as
  `/vault/…` on the application's own origin, or from an inline
  `data:image/…`, and this holds while Mermaid draws, not only in the finished
  SVG. Label HTML (`<img>`, `srcset`, SVG `<image>`, media posters and sources,
  `background`, and `url()` in a `style` attribute), image shapes
  (`A@{ img: … }`), the diagram's own `themeCSS`, font and theme settings, and
  `classDef` or `style` statements are all covered. A web, `file:` or
  protocol-relative address, another application path, or any `@import` is
  never requested; the diagram shows its error state, and the log names the
  refused source. Links are not loads and keep the rule above.
- A Vega or Vega-Lite chart loads data and images only from the open vault,
  addressed as `/vault/…` on the application's own origin, or from an inline
  `data:image/…`. A web address, a `file:` or protocol-relative address,
  another application path, and a bare relative URL such as `data.csv` are
  never requested; the chart shows its error state naming the refused source.
  Chart links survive only as absolute `http(s)` or `mailto:` addresses.
- The shared renderer applies Mermaid's 50,000-character ceiling before any
  frontmatter parsing and refuses `!!omap` or the equivalent full YAML tag.
  Rejected live diagrams show the existing recoverable error state and reveal
  their source when entered; preview and PDF output keep the source fence.
- Vega specs parsed as JSON, rendered via `vegaEmbed`, SVG extracted via `view.toSVG()`.
- A diagram-only recovery path tolerates an accidental longer opening fence followed by a normal
  closing fence, so one malformed diagram cannot swallow later diagrams.
- The editor and PDF pipeline share the same SVG renderer. Exports use the rendered SVG while
  preserving a failed source fence for recovery.
- Diagram source ranges are retained between transactions; edits and cursor
  movement outside them map or preserve existing decorations rather than
  rescanning every fence.

#### 30.3.2 Diagram actions and the Chart Editor

- Each Mermaid fence exposes a keyboard-operable `editor` control directly
  beneath its left-side `mermaid` fold guide in source and rendered-widget
  states. Both buttons inherit the same monospace helper primitive capped at 12px,
  are right-aligned toward the centered writing column, and remain outside the
  writing surface. The action follows the optional Markdown block-guide
  preference with the stack and never reserves space inside the diagram. A
  folded fence shows only its one-row expand control; expanding restores the
  `editor` action with the block.
- A rendered Markdown table adds a `chart` action after its grid editor. The
  Chart Editor derives typed state from the exact portable table, rejects
  merged or nonnumeric inputs without changing source, and emits a compact
  `vega-lite` fence only on **Create chart**. Cartesian mode has one chart-wide
  vertical/horizontal orientation plus per-number-column visibility,
  Bar/Stacked Bar/Line/Area/Points marks, primary/opposite axis placement,
  automatic theme-palette or explicit colors, and linear regression for every
  non-stacked numeric series with at least two rows. Regression uses a
  collision-safe hidden authored-row index as its predictor and looks the
  generated endpoints back up against the first-column labels; the visible
  category axis and tooltips therefore keep the original text.
  Every nominal category encoding explicitly disables Vega-Lite sorting, so
  Cartesian axes, regression lookups, and Pie legends preserve the
  table's authored row order rather than silently switching to lexical order.
  Pie arcs and their percentage labels both stack by the same hidden
  authored-row index, so slices follow row order and each label sits on its own
  slice; Pie charts saved before that index remain reversible and acquire it on
  their next Apply.
  The first table column always owns the Cartesian category axis and is excluded
  from the visible series, so Cartesian mode does not show a redundant Category
  selector. Pie and Waterfall retain independent table-column category pickers.
  Eye/eye-off icon buttons expose each column's visibility without clearing its
  retained mark, axis, color, or trendline mapping. Every visible Cartesian
  series participates in one color legend, including series drawn with different
  marks or axes; one Top/Right/Bottom/Left segmented choice positions that legend
  for the complete chart. Pie uses the same shared legend-position choice, while
  Waterfall hides the inapplicable control. Managed charts authored before the
  complete-legend field remain reversible and acquire the new canonical legend
  on their next Apply.
  Category rows replace inapplicable mark/axis/color controls with one explicit
  labels-on-bottom/left-axis description. Numeric rows use a wide, non-wrapping
  mark combobox and a square color button that opens the same theme-aware palette
  as Kanban; automatic color remains an explicit palette choice. A disabled
  linear-trendline checkbox label remains focusable and exposes its actionable
  two-row or non-stacked-mark requirement through the shared
  tooltip. Hovering, focusing, or clicking anywhere on that complete disabled
  label opens the explanation above the modal surface; no dotted underline or
  separate help icon is shown. Hidden columns
  retain those choices. All stacked columns share the primary stack. X/Y
  gridlines and a labelled colorable threshold are chart-wide; the threshold
  visibility, value, segmented axis, and square color control occupy one row;
  the value uses the approved editable minus/value/plus stepper, the label input
  spans the available row, and thresholds share the selected axis scale without
  defining or suppressing its visible axis. Mode
  and Orientation share one compact row. Each numeric series uses segmented
  Left/Right or Bottom/Top axis choices, while threshold axis placement uses
  segmented Primary/Opposite choices; these fixed pairs are not comboboxes.
  Series color and trendline controls share the second mapping row, the compact
  threshold stepper matches Settings' width, only individual column mappings
  retain separator rules, and the configuration pane never scrolls horizontally.
  Redundant mode/orientation, configuration, and Apply hints are omitted. Pie
  mode can use any table column as its category, independently selects any
  numeric values column, and uses
  Vega-Lite normalization with optional percentage labels. Waterfall mode can
  likewise use any table column as its category and independently derives
  running totals from any numeric changes column, a starting value,
  positive/negative colors, and an optional final total. Both mappings persist
  in the reversible metadata.
- The Chart Editor gives its borderless live preview the larger side of the modal and
  centers the fitted SVG vertically. Its surface and runtime Vega axis, label,
  legend, title, and text defaults use the current Figaro tokens; every select
  uses the approved select-only combobox rather than a host-native popup.
  The applied managed chart uses the identical themed backing surface, so
  transparent and opaque data paints preserve their preview appearance.
  The preview draws at its measured width; when the dialog or window changes
  that width by 24 px or more, it draws again rather than letting CSS shrink
  the chart text. Ctrl/Cmd+Enter creates or applies the chart when its primary
  action is enabled, and the footer shows that shortcut.
  Configuration-pane container rules stack mode controls and split dense
  column mappings into multiple rows before they can overlap. Combobox menus
  use measured fixed positioning, flip above their trigger when needed, and
  clamp their width and height to the visible viewport rather than being
  clipped by the scrolling configuration pane.
  Resizing the editor modal uses the same container-driven reflow for the
  configuration/preview split, independently of the application window width.
  The standalone **JSON** disclosure uses the ordinary outlined button while
  retaining its pressed/open state.
  Vega renders on a temporarily connected, off-screen measured target so
  WebKitGTK cannot collapse `width: "container"` to zero; the adapter removes
  that target after SVG extraction and rejects zero-geometry SVGs. Invalid
  mappings, JSON, engine errors, and empty output replace the loading state
  with a themed `role="alert"`, update the modal status, and keep Create/Apply
  disabled until a later render succeeds. Preview calls are strictly
  serialized; while one is active, repeated changes replace the single pending
  specification, and only that newest result may update the dialog. Escape closes an open combobox
  or palette before it can close the modal; otherwise it works from every focused
  control and asks before discarding an unapplied chart configuration. The generated chart uses the
  full writing
  width and a single themed vertical handle centered on the lower canvas edge,
  clamped from 180 to 900 pixels. Pointer movement changes only the displayed height; release
  writes the top-level and embedded managed height together as one
  `chart.resize` transaction, while cancellation or a press without movement
  writes nothing. Compact source stays unwrapped and retains an equal-height
  placeholder while revealed, preserving Arrow Up/Down, mouse placement, and
  drag selection.
- Figaro embeds the exact original table and normalized editor configuration in
  `usermeta.figaro`. Managed Vega-Lite blocks expose `editor` and `table` guide
  actions. Reopening regenerates the canonical spec and permits editing or exact
  table restoration only when it still matches; JSON changes outside this
  reversible subset produce a warning and remain untouched. Create, Apply, and
  confirmed table restoration each recheck the source and use one undoable root
  transaction. Cancel never dispatches and shares Escape's dirty-draft guard.

#### 30.3.3 Mermaid Editor

- The Mermaid Editor uses a temporary CodeMirror document. Side-by-side,
  keyboard-operable **Diagram** and **Template** comboboxes cover all 32 types
  and 76 examples from the bundled, version-matched Live Editor catalogue;
  choosing a diagram selects its first template. Empty or template-backed
  buffers—and fences containing only whitespace—replace their temporary source
  and preview immediately as either chooser changes. The two compact choosers
  are 4 px apart and left-aligned except at the narrow stacked breakpoint. A
  meaningful nonempty block is protected when opened, and any manual source
  edit restores that protection; only the explicit outlined **Replace with
  template** action discards protected temporary source. Its ordinary disabled state uses
  a default cursor rather than the loading cursor. The left pane switches
  between **Source** and **Style** without destroying the temporary CodeMirror
  state. Style waits for a successful inspection of the current source: every type receives
  Document, Neutral, and Accent theme choices, and a per-type descriptor exposes
  only supported color targets. Sequence participant/message/note/activation,
  Class, State, ER, Requirement, Gantt, Architecture, Event Modeling, quadrant,
  series/section/branch palettes, and element/connection families map to the
  variables consumed by the bundled renderer. Class/ER relationships use
  `lineColor`, Requirement boxes use `mainBkg`, Architecture exposes group
  outlines and edges (not service fills), and Railroad distinguishes terminal
  and nonterminal fills. Wardley links and Cynefin transitions use their nested
  theme variables. Unsupported C4, Kanban, Tree View, Sankey, and Packet
  element-color controls are omitted; the panel explains that source styling
  and theme support vary by renderer. Palette slots follow actual parsed
  sections/groups/branches/series up to eight, with Mindmap slots assigned to
  branches rather than depth. XY instead exposes each parsed bar/line plot,
  edits `xyChart.plotColorPalette`, expands repeating palettes without changing
  other plots, and offers a clearly named whole-palette reset.
  Color and curve changes do not switch the theme to Base. Dark/custom source
  themes are identified; Accent is selected only for the exact preset settings.
- Flowcharts additionally expose TB/LR/BT/RL direction, straight/smooth/stepped
  curves, authoritative parsed nodes, and per-node color and original/rounded/pill
  shape. A node may be selected from the accessible list or by clicking its
  rendered SVG group; movement beyond the click tolerance remains preview pan.
  The panel calls the global colors **Default node color** and **Connection
  color**, keeps the connection curve in that same defaults section, and places
  the current node's fill/shape editor first, before the node chooser and all
  diagram-wide defaults. The active editor arranges its ellipsized identity,
  centered shape control, and trailing color action in one adaptive row. The chooser is
  full-height and expands to fit every element. Only the Style panel scrolls;
  the chooser has no inner scrollbar, and diagram-wide controls follow its last
  row. Each stable summary row uses an ellipsized identity,
  centered shape summary, and trailing solid color swatch. Pointer activation
  does not translate the row, and list selection preserves the Style panel's scroll
  offset across refreshes. Keyboard navigation scrolls that panel when needed
  to reveal the focused row. The editor reuses the approved quiet
  Settings pickers, segmented choices, icon color actions, and menu-item rows
  rather than introducing feature-owned control states. Solid circular swatches
  communicate color rather than checkbox state. Arrow Up/Down and Home/End select and focus nodes,
  while list selection names the node being edited and preview selection
  reveals its active editor above the list.
  Individual colors use the shared Kanban palette and derive a readable text
  color plus border. The pure transform writes ordinary Mermaid frontmatter,
  `style ID ...`, and `ID@{ shape: ... }` statements inside one replaceable
  Figaro-commented section. Only exact parsed node ids can be written: chained
  and standalone nodes are included, while icon/label text never creates a node.
  Inspection reads original native `style` and `classDef` fills as well as the
  managed override; resetting removes only the override. `TD` is displayed as
  the equivalent `TB` direction. Reopening reconstructs controls from source.
  Style edits preserve the focused control; phase-only preview updates retain
  controls and open palettes, with color swatches synchronized in place after
  inspection. Palette Escape restores its anchor without closing the editor.
  Tab indents inside Source, so the first Escape there instead hands Tab back
  to focus movement for two seconds (the root editor's Escape-then-Tab rule)
  and the footer says “Press Tab to leave the source, or Esc again to close.”
  Any other key or leaving Source disarms it. Otherwise Escape is owned by the
  modal from every focused Source or Style control and asks before discarding
  an unapplied Mermaid source draft. Ctrl/Cmd+Enter applies from anywhere in the
  dialog, and the footer names both shortcuts. Source is a code editor
  (`cm-code-file`): it uses the chosen code font with ligatures disabled, so
  `-->`, `-.->` and `==>` stay distinct. Editor closure cleans up the palette.
  Unrelated frontmatter is retained; compact or advanced YAML mappings that
  cannot be merged safely, and init directives that override frontmatter,
  are not changed and announce that Source mode is
  required. Parser errors keep the last valid preview but replace Style controls
  with an instruction to fix the source.
- On wider windows the controls and preview grow until the dialog reaches its
  1260 × 780 px cap; the preview receives the larger share. Below 820 px of
  modal width—whether caused by the window or its resize handle—they stack
  vertically in available-height tracks; neither pane may extend behind the
  footer, and an empty diagnostic strip consumes no space.
  Each generated SVG initially
  fits within both preview dimensions. Wheel input zooms around the pointer
  between 25% and 400%, primary-pointer drag pans, `+`/`-` zoom around the pane
  center, arrows pan by 24 pixels, and `0` restores the fitted state. Zoom
  updates explicit SVG width and height so the browser repaints vector content
  instead of magnifying a cached layer; pan uses translation only. The initial
  “valid diagram” notice is removed on the first successful render. Preview
  navigation never edits source. Vim Normal, Insert, Visual, and Replace modes
  plus the visual-row preference match the root editor and survive asynchronous
  lint/preview state updates. The modal-level Escape shortcut remains
  authoritative while `:w`, `:wq`, and `:x` apply and `:q` follows the guarded
  cancel path.
- Source validation starts 400 ms after the most recent edit and uses
  `mermaid.parse()` through the shared source-security adapter. The editor also
  snapshots Mermaid's parsed node/class/plot data and effective theme; inspection,
  ordinary validation, and rendering serialize around the engine's mutable
  configuration. Parser
  locations become CodeMirror error ranges with hover tooltips plus a live text
  summary. A valid result enters one serialized render queue; stale parse and
  SVG results cannot publish. Renders that previously took over 150 ms wait one
  second before the next render, and renders over 750 ms wait two seconds.
- An invalid edit never erases the preview's last valid SVG. The preview is
  visibly marked stale, Apply remains available for users who intentionally
  want to keep incomplete Markdown, and Cancel is always non-destructive.
  Apply replaces only the original fence body in one root-editor transaction,
  making the complete change undoable; every exit returns focus to the note.

### 30.4 CSS
- `.cm-live-diagram` — bordered container with rounded corners and a portable
  white diagram canvas; managed table-backed Vega-Lite charts override that
  canvas with `--editor-surface` to match their Chart Editor preview
- `.cm-live-diagram-label` — subtle uppercase language tag header
- `.cm-live-diagram-view` — centered, source-height-constrained SVG container
- `.cm-editor-block-guide-stack` — left-side Mermaid fold/editor control stack
- `.mermaid-editor-modal` — responsive source/style-and-preview dialog using the
  shared Figaro modal, button, segmented-control, field, palette, notice,
  spinner, and focus-state primitives
- `.vega-lite-chart-editor-modal` — reversible chart configuration plus a
  larger vertically centered preview, built from the same approved primitives
- `.cm-vega-lite-chart-resize-handle` — lower-canvas-edge, bottom-center
  vertical-only chart handle
- `.cm-mermaid-diagram-resize-handle` — the same approved lower-edge,
  vertical-only handle for Mermaid diagrams

### 30.5 Example Usage
````markdown
```mermaid
graph TD
    A[Start] --> B{Decision}
    B -->|Yes| C[Do it]
```

```vega-lite
{"data": {"values": [{"x":1,"y":3}]}, "mark": "line", "encoding":
{"x":{"field":"x"},"y":{"field":"y"}}}
```
````

---

### 30.6 Draw.io SVG diagrams and Excalidraw drawings

- A File Tree context action creates an editable .drawio.svg diagram.
- `@drawio` creates the normalized `.drawio.svg` target beside the active Markdown note, inserts an
  explicit `./` image reference only after creation succeeds, and opens that same Draw.io tab. The
  prompt defaults to `diagram1`; cancellation and creation failure do not mutate the source.
- A failed local `.drawio.svg` Markdown image is resolved against its exact vault target. Valid
  saved SVG is rendered directly, restoring the normal preview even after an earlier blank-file
  image request failed; an absent target offers **Create Draw.io diagram**; and an existing empty or
  otherwise non-renderable file offers **Open Draw.io diagram**. Create resolves the vault-contained
  destination from the current note, activates the new blank diagram before a background tree
  refresh, changes the still-mounted action to Open, and leaves the authored image reference
  unchanged. A standalone image line has a `drawio` fold control and an `editor` action that opens
  or safely creates that exact target. Closing without changing or saving the diagram therefore
  returns to a ready Open action, while returning after save shows the rendered diagram. Deleting
  the target in the file tree immediately invalidates the active buffer's versioned preview and
  returns it to Create. Ordinary missing images remain errors, and unsafe or remote destinations
  never become diagram actions.
- Selecting the file opens the lightweight embedded diagrams.net editor and saves its exported,
  self-contained SVG back into the vault. A Figaro-themed, accessible indeterminate loading panel
  remains above the cross-origin canvas until diagrams.net confirms that it has loaded, so opening
  never flashes a white buffer.
- The double extension keeps editable Draw.io files distinct from ordinary SVG assets while allowing
  normal Markdown image rendering.
- Editing requires the hosted diagrams.net editor; already-saved SVG diagrams remain renderable
  offline. Figaro derives diagrams.net's editing appearance from the current rendered surface,
  enabling its dark editor on dark themes, but always requests Draw.io's light SVG export theme on
  save so normal Markdown and PDF output remain portable and predictable.
- Saving asks the hosted editor to export its current SVG state, then waits up to 30 seconds for the
  result. An export error or timeout clears its spinner, keeps the editor open, explains the
  failure, and leaves **Save** available for a retry; no partial file is written.
- A Draw.io diagram renamed or moved while its editor is open saves to its new path. The open
  editor resolves its tab at each save instead of keeping the path it was opened with, so the old
  file is not recreated.
- Excalidraw drawings use the `.excalidraw.svg` suffix, the `@excalidraw` macro (default name
  `drawing1`, alt text `Drawing`), the **New Excalidraw Drawing** File Tree action, and the same
  missing-image Create/Open actions and `excalidraw`/`editor` guide as Draw.io.
- The Excalidraw editor is bundled and runs offline; its fonts load from Figaro, and it makes no
  network requests. File open/save, export, canvas background, theme toggle, the shared library,
  and web embeds are removed so the vault file stays the only document.
- Opening reads the scene embedded in the SVG. An empty file opens a blank drawing; an SVG without
  an embedded Excalidraw scene shows an error notice and is never overwritten.
- Drawings follow the note save contract: an edit marks the tab dirty, `Ctrl/Cmd+S`, autosave,
  window close, and tab close save or prompt as for notes, and each save writes through the same
  conflict check and auto-commit. A save exports the scene into a light, transparent SVG; an edit
  made while it exports keeps the tab dirty. A clean drawing changed on disk reloads and clears its
  undo history; a dirty or saving drawing is never replaced.
- The editor theme follows Figaro's light or dark surface, and its toolbar, panels, buttons,
  accent, and borders use the active theme's colors. The drawing palette stays Excalidraw's. In a
  dark theme, an embedded drawing image is inverted to match Excalidraw's dark canvas.

### 30.7 Print output

- PDF Preview exposes preparation feedback only until its first printable
  snapshot is visible. Later Markdown or stylesheet edits retain the settled
  page and status without showing the loading badge or transient updating copy;
  a refresh failure still replaces the status with its error message.
- Mermaid, Vega, and Vega-Lite blocks are rendered as inline SVG in printable HTML. An authored
  Mermaid `%% figaro:height N` directive draws the printable diagram at that height (width from its
  viewBox proportions, capped at the page width) without exposing editor controls or reserving empty
  space.
- The printable document keeps a source fence when a diagram renderer is unavailable, the diagram
  source is invalid, or Mermaid's pre-parse security policy rejects it.
- The browser integration suite exercises actual vendored Mermaid, Vega, and Vega-Lite libraries
  before Chromium generates a PDF with link annotations.
- Frontend unit tests cover the PDF splitter's dynamic width, compact editor padding state,
  source-anchor mapping, synchronization pause, suppressed resize-originated frame reports, and one
  post-resize alignment. Go tests cover the injected one-/two-pass pagination coordinator,
  non-destructive stylesheet migration, PDF destination resolution, browser validators, and an
  opt-in real Chromium PDF with a visually unnumbered cover, numbered following pages, and
  internal-link annotations.

## 31. Cross-Platform Build System

### 31.1 Makefile Targets

| Target | Output | Requirements |
|--------|--------|-------------|
| `make bootstrap` | Prepared checkout | Go modules, locked npm dependencies, vendored browser assets, icons |
| `make doctor` | Prerequisite report | Prints package-manager install hints |
| `make linux` | `build/bin/figaro` (amd64) | Linux host, GCC, pkg-config, GTK 4, WebKitGTK 6.0 |
| `make windows` | `build/bin/figaro.exe` (amd64) | Go |
| `make darwin` | `build/bin/figaro.app` (amd64+arm64) | macOS host |
| `make dev` | Dev server | — |
| `make icons` | Regenerate application icon assets | ImageMagick 7 |
| `make clean` | Remove artifacts | — |

### 31.2 Windows Cross-Compilation from Linux
- `scripts/package-desktop.sh windows` runs `go build` with `GOOS=windows` and Wails' pure-Go
  WebView2 path; the current project does not require MinGW-w64.
- The `wails3` tool pinned by `go.mod` generates a `.syso` resource from `build/windows/icon.ico`
  and the product metadata, which the build embeds as the `.exe` icon and version information.
- The build produces a native Windows `.exe` with embedded WebView2 loader — no Edge installation
  required.
- Output includes `build/bin/figaro.exe` (single binary, ~30MB).

### 31.3 Application Icon
- Source artwork: `figaro.appicon.png`. Run `make icons` to derive the square 1024px master at
  `appicon.png`, `build/appicon.png`, and `assets/branding/figaro.fullsize.png`.
- Generated sizes: `frontend/icon-{16,22,24,32,48,64,128,256}.png`, `frontend/favicon.ico`
  (multi-res), and `build/windows/icon.ico` (multi-res).
- `scripts/package-desktop.sh` reads `build/windows/icon.ico` and `build/appicon.png` for platform
  packaging.
- Linux desktop integration refreshes XDG launcher metadata and hicolor icons on startup via direct
  FS copy + `gtk-update-icon-cache`.
- Windows/macOS: the packaging script embeds the `.ico` resource and generates `.icns` from
  `build/appicon.png`.

---

## 32. Desktop Integration (Linux)

### 32.1 Startup Setup
`ensureDesktopIntegration()` runs in a goroutine on startup:
1. Refreshes `~/.local/share/applications/io.github.figaro.Figaro.desktop` so upgrades correct
   stale launcher metadata. The file is named after the GTK application ID because GNOME on
   Wayland finds a window's launcher, and so its Dash icon, by that ID. A `figaro.desktop` that an
   earlier Figaro wrote is removed; a same-named file from anything else is left alone.
2. Copies icon PNGs to `~/.local/share/icons/hicolor/{size}x{size}/apps/io.github.figaro.Figaro.png`
   for sizes 16–256.
3. Copies a scalable icon to `hicolor/scalable/apps/io.github.figaro.Figaro.png`.
4. Runs `gtk-update-icon-cache -f -t` on the hicolor directory.
5. Writes `.desktop` file with absolute executable path, `StartupWMClass=figaro`, and proper
   categories.
6. Runs `update-desktop-database`.

### 32.2 .desktop File
```ini
[Desktop Entry]
Type=Application
Name=figaro
Exec=/absolute/path/to/figaro %U
Icon=io.github.figaro.Figaro
Terminal=false
Categories=Office;TextEditor;Utility;
StartupWMClass=figaro
```

### 32.3 Platform Notes
- **Linux**: `.desktop` + hicolor icons required for GNOME dash/dock visibility.
- **Windows**: Icon embedded from a generated `.syso` resource during build.
- **macOS**: Icon embedded via `wails3 generate icons` `.icns` generation in the `.app` bundle.

---

## 33. Welcome Note (Auto-Creation)

### 33.1 Behavior
If the vault directory contains no `.md` files on startup, `ensureWelcomeNote()` creates
`Welcome.md` with:
- A short introduction to Figaro's local-first, portable vault model
- Repository link: `github.com/grilo/figaro`
- Feature showcase: headings, formatting, links, wikilinks, code blocks, a Mermaid flowchart,
  tables, lists, blockquotes, callouts, horizontal rules, math (KaTeX), footnotes, hashtags
- "Getting Started" quickstart guide with the current Quick Note, sidebar, and PDF-export workflows

### 33.2 Implementation
- `NewApp()` builds only in-memory collaborators. `OpenApp()` prepares the
  vault and Git-backed services; `ensureWelcomeNote()` remains in `startup()` so
  construction and opening do not create user content.
- Reads vault directory, checks for any `*.md` files, creates only if empty.
- Content stored as a Go `const welcomeContent` compiled into the binary.

---

## 34. Embedded Filesystem (go:embed)

### 34.1 Assets Embedded at Build Time
All frontend assets present at package time are embedded into the Go binary via `//go:embed`:
```
all:frontend
```

Generated browser modules and icon derivatives are intentionally absent from a
clean checkout. `make dev` and package targets regenerate them before Wails
builds the embedded filesystem. Under Wails' `production` tag,
`assets_production.go` also names the application bundle and each of the four
workers explicitly. Missing generated entries fail compilation; the broad
directory embed alone cannot establish that the frontend was prepared.

### 34.2 Embedded FS vs Disk Reads
- **Asset server**: Serves embedded files via the Wails v3 asset handler — all CSS/JS/images loaded by the
  frontend come from the embedded FS.
- **Backend methods**: `GetThemes()` and `GetThemeCSS()` read from the immutable
  asset filesystem injected into that application instance first, falling back
  to the project filesystem for dev mode.
- **Dev mode**: `go run ./cmd/devserver` serves from `frontend/` directory on disk for browser
  DevTools access and sends `Cache-Control: no-store`, so a normal reload cannot retain stale
  catalogue or application assets.
- **UI inventory**: the same dev server exposes `/design-system/` for reviewing shared primitives
  and intentional feature variants across every manifest theme.

---

## 35. Development, Testing, and Releases

Contributor navigation is recorded in [FEATURE_INDEX.md](FEATURE_INDEX.md), generated
from `docs/feature-map.json`. Structural/ownership changes update that map in the
same change. `npm run context` lists feature routes; `npm run context -- <feature>`
prints only the selected source paths/symbols, documentation sections, and tests.
The full index remains a browsable reference. Stale symbol names fail validation, and
`npm run test:focus -- <feature>` runs focused frontend checks with complete logs
and a concise result. These development-only commands do not change application
startup, loading, performance, or the required verification/approval contracts.
See [Testing](TESTING.md#focused-iteration) for limits and additional boundaries.

Development setup, supported build targets, generated-asset maintenance, and
the complete versioned release process—including Keep a Changelog categories
and their exact GitHub release-note publication—are maintained in
[CONTRIBUTING.md](../CONTRIBUTING.md). The test-layer contract and focused
verification commands are maintained in [docs/TESTING.md](TESTING.md).

Repository release preparation produces a reviewable proposal, evidence-based
major/minor/patch recommendation, exact candidate versions, curated notes, and
verification results before asking the user to choose a version and approve an
action. Checking a provisional candidate does not change repository release
metadata or Git refs. Version selection alone does not authorize commit/tag
creation or publication; existing explicit approval remains valid for the same
version, action, and scope. The contributor guide owns the command details.

Editor UX audits support full, focused, and source-only scopes. Mutating tasks
use an owned disposable vault, evidence identifies the browser or native engine,
and reports distinguish passed, failed, not tested, blocked, and unsupported
workflows. Findings require evidence; incomplete coverage does not receive an
overall usability score. An audit does not authorize product changes.

### Editor responsiveness contract

- Reference-link tables survive viewport/cursor changes and ordinary prose
  edits; affected definition or Markdown boundary lines trigger a fresh scan.
- Hidden activity dates do no marker rebuild or rail measurement during typing
  or scrolling. Width/visibility changes still place the rail correctly, and
  temporary dates follow the local calendar without a formatter per keystroke.
- Block controls may refresh 100 ms after typing stops; pointer and viewport
  updates coalesce at 32 ms. Keyboard focus requests a prompt next-task refresh.
  Existing hovered controls remain visible and action offsets stay current.
- Writing paragraph caches reuse exact inputs, with current source mapping and
  complete-note convention, consistency, acronym and native Vale checks.
  Spelling keeps at most 4,096 language/word lookups across scans. These caches
  are memory-only and bounded; no analysis cache is written into the vault.
- Closed writing panes do not build suggestion cards. Stale-result actions keep
  their existing owner/revision/configuration and exact-source guards. Old cards
  stay mounted and visible with disabled actions and a refreshing status until
  replacement engines settle, then regain interaction with fresh results;
  immediate Undo restores suggestions even before the deferred snapshot runs.
  Status-only updates do not rebuild inline decorations. All optimizations leave
  saving, undo and note text unchanged.

### Editing responsiveness and tab state

Text and caret updates publish current document/session state without rebuilding
the title-bar tab strip or measuring its overflow. Dirty/save indicators, titles,
paths, ordering, pins and the active tab still update immediately; actual rail
resizing retains overflow and active-tab visibility behavior.

### Retained writing review and adjacent-block navigation

Vim visual-row `j`/`k` and Arrow Up/Down traverse the current wrapped paragraph
before optional source reveal enters a directly adjacent rendered block. Source-line
mode and operator-pending commands retain their existing semantics. Entering Vim
Insert with `i` alone does not change the note or schedule writing analysis;
`o`/`O` insert a line and follow ordinary edit invalidation.

Retained writing results are presentation only. Paragraph-local marks shift through
actual edits outside their paragraphs; consistency, capitalization, quotation,
apostrophe and undefined-acronym findings wait for fresh document context.
Structural Markdown edits conservatively clear all retained marks. Cards retain
their original snapshot and stay disabled through debounce, cancellation and the
replacement engine work. No retained Apply, bulk Apply, Ignore or navigation may
act on stale positions. Switching notes, lenses, languages or dictionaries clears
retained results. This does not change engine scopes or the existing 100 ms plus
500 ms debounce; whole-document Markdown projection and global checks remain.

### Typing continuity

Ordinary text edits retain Properties metadata, unchanged formatting/link
previews, and diagram widgets. Proven edits inside a list or quote refresh its
affected line. Changing delimiters, link payloads, callouts, parser state or
configuration still refreshes the relevant preview. Unfinished Properties headers
recognize newly completed closing delimiters without rescanning the note for each
body character. Writing underlines outside edited paragraphs map through changes
as read-only marks until fresh analysis arrives. Pure typography and unchanged
preview source heights do not remeasure solely because text elsewhere changed;
font, viewport, source and appearance changes retain their normal refreshes.
