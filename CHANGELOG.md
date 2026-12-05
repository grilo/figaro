# Changelog

All notable user-facing changes are recorded here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and Figaro adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Version headings
and comparison links use that format from 1.14.0 onward; historical entries
remain as originally published.

## [Unreleased]

_No changes yet._

## [1.50.0] - 2026-12-05

### Added

- Proofreading now corrects a singular noun after a word for more than one:
  “two brother”, “many car in the street”, “these book are”, “a lot of
  friend”. Descriptions such as “a two bedroom house” and “ten minute walk”
  are left alone.

### Changed

- Grammar & punctuation now checks a paragraph that contains inline code, a
  quotation, a link or a technical name. Only the clause that touches quoted
  text or a technical name is left alone, so a sentence next to `npm test` is
  checked like any other. Before, one code span switched these checks off
  for the whole paragraph.
- Proofreading's missing-article check recognises many more everyday nouns
  and sentence shapes, and where either “a” or “the” could be right it offers
  both, so you choose the one you mean.
- The first writing review of a very long note finishes sooner, about a sixth
  faster on a 51,000-word document, with the same suggestions.

### Fixed

- Proofreading no longer reports these correct sentences: “You can stop
  wherever you want and rest”, “She went to visit her cousin”, “That decision
  must have been difficult”, “She intended to finish early”, “He fed the
  cat”, “They said that women should apply”, “You're storing strings”, “It's
  widely used so nobody minds”, “There's data in the buffer”, “for you and
  your family”, “as fast as he can to catch the bus” and “going too far”.
- Proofreading again flags a word spelled two ways (such as colour and color)
  anywhere in a long note, not only when both spellings are close together.
- Figaro now quits when the session, a service manager or `kill` asks it to
  while the window is still loading. Such a request used to wait for an
  answer the page could not give yet, and later requests were ignored, so
  only a forced kill ended the process. A repeated request now also gets
  through when the page has stopped responding.

## [1.49.0] - 2026-12-04

### Added

- Proofreading now checks the tense, article and word-order errors that
  writers carry over from other languages, each with a correction:
  “Yesterday I go”, “I have seen him yesterday”, “I live here since 2010”,
  “When I will arrive”, “She is teacher”, “It is good idea”, “one of best
  movies”, “a good news”, “I don't know what is it”, “What you are doing?”,
  “I like very much pizza”, “enough big”, “I not understand”, “She very
  happy” and “My brother go to school”. A check runs only where the sentence
  leaves one reading, so note-style lines such as “Call doctor” and “Fix bug
  in parser” are left alone.
- Proofreading catches many more everyday grammar errors, each with a
  correction: “he don't”, “we was”, “I seen”, “people is”, “each of the
  students have”, “me and him went”, “who's book” and “whose going”, “the
  report's are”, “loose your keys”, “a strange affect on”, “he past the exam”
  and “walked passed”, “should has”, “more easy”, “every students”, “better
  then nothing”, “this is to much”, “I use to work there”, “I am agree”,
  “depends of”, “interesting in”, “explained me”, “borrow me” and “bare with
  me”. Correct look-alikes such as “walked past the shop” and “who's next” are
  left alone.
- Spelling recognises the other English variety. In a note checked as American
  English, “grey”, “centre” and “organised” each get one suggestion (“gray”,
  “center”, “organized”), and the reverse in British English, with a note
  saying which spelling it is and **Apply to all occurrences**.
- Spelling now flags an “s” added to a plural or uncountable noun, such as
  “childrens” and “informations”, and suggests the noun or its possessive.
- Clarity offers Apply for more wordy phrases whose replacement is always safe,
  such as “prior to” → “before” and “in the near future” → “soon”. For other
  phrases it now names the alternatives it knows (“Consider ‘many’ or
  ‘some’”) instead of saying only that no replacement is offered.
- Inclusive language reviews every gendered occupation alike, so “fisherman”,
  “businessman”, “waitress” and “the policeman's” are covered as “fireman”
  was, along with “sanity check”, “handicapped”, “freshman” and the computing
  pair “master” and “slave”. Each suggestion names an alternative such as
  “firefighter” or “police officer”.

### Changed

- Spelling no longer marks what a dictionary cannot know: acronyms in capitals
  (DOM, SQS, APIs), unit symbols after a number (240 ms, 16 px), handles such
  as @marco, and everyday words such as rollout, onboarding, standup and wifi.
  Clarity still asks you to explain an acronym the note never defines.
- An unfamiliar word that a note keeps using, usually a name or a term, is
  marked once at its first occurrence instead of everywhere: a capitalised word
  used twice, or any word used three times. Add it to the dictionary there, or
  ignore that occurrence to silence it for the note.
- Directness reviews modifiers such as “quickly”, “usually” and “several” only
  where they cluster, two in one sentence or three in one paragraph. A single
  one is left alone. Intensifiers such as “very”, “really” and “honestly” are
  still reviewed wherever they appear, and “several” and “various” now ask how
  many instead of being called filler.
- Directness reviews “of course” only in a sentence addressed to the reader, so
  a concession such as “it could of course be argued” is left alone.
- Clarity shows one suggestion for a wordy phrase instead of separate ones for
  the shorter phrases inside it, such as “point in time” within “at this point
  in time”.

### Fixed

- Writing lenses now review list items and paragraphs whose text wraps onto an
  indented line. Their prose was skipped by every lens except Spelling, and a
  balanced pair of brackets in them could be reported as unmatched.
- Spelling and other suggestions are listed most likely first instead of
  alphabetically, so “dont” offers “don't” before “cont”. Apply all uses that
  first suggestion.
- Grammar & punctuation no longer suggests adding “-s” to an adverb or
  preposition after “he”, “she” or “it”: “It still works” and “He better go”
  are left alone, and “He past the exam” is corrected to “passed”.
- Grammar & punctuation no longer changes “are” to “is” after an elliptical
  possessive such as “My brother's are older.”
- Grammar & punctuation no longer changes a correct plural verb to singular
  after plurals such as “definitions”, “findings” and “attachments” (“His
  definitions are clear”), after a number (“The first two are done”), or after
  a relative clause (“The people who came yesterday were helpful”).
- Grammar & punctuation no longer asks for “pieces of” in “both information
  and advice” or before a hyphenated modifier such as “software-rendered”.
- Very long notes (about 50,000 words and more) no longer lose their grammar,
  passive-voice and plain-language results with “Some checks are unavailable”.
  Editing a long note also rechecks only the part that changed, and a long
  note that uses many acronyms is reviewed several times faster. The parts are
  small enough to stay within the time limits on slower computers.

## [1.48.0] - 2026-11-28

### Added

- Moving a file or folder into a folder that already has an item of the same
  name now asks what to do: keep both, which renames the moved item to
  “name (copy)”, merge the contents, or cancel. Two notes merge by appending
  the moved note to the existing one; the moved note can be restored from
  Recently deleted. Two folders merge as before.

### Fixed

- Dragging a file or folder in the file tree now scrolls the tree when you hold
  it near the top or bottom edge, so you can drop it on a folder that was out
  of view.

## [1.47.1] - 2026-11-19

### Changed

- Figaro no longer loads anything from the internet on its own. An image in
  a note that points at the web, such as `![](https://example.com/logo.png)`,
  shows a notice with its address instead of the picture; save the image into
  the vault to show it. Draw.io editing and update checks you turn on are the
  only exceptions.
- **Relationships** shows unlinked mentions 100 at a time. **Show 100 more**
  reveals the next page in place, and linking a mention no longer sends you
  back to the top of the list.
- Searching for a short or common word is faster in large vaults: choosing
  each result's excerpt no longer re-reads every line of every matching note
  from scratch.
- Deleting a note or folder is faster in large vaults. Figaro no longer scans
  the whole vault's Git status twice or rebuilds its index for a delete.
- Spelling results appear at once in notes with many unfamiliar words or
  names. Suggested corrections for the remaining words follow shortly after,
  instead of the whole check timing out.
- A large outside change, such as a `git pull` that rewrites hundreds of
  notes, now refreshes Figaro's index once instead of note by note, and a tool
  that writes into the vault continuously no longer holds back every update.
- Closing Figaro from the operating system — **Alt+F4**, the taskbar or window
  manager, the macOS close button or **Quit** — now asks about unsaved notes,
  as the window's own close button does. **Restart now** after an update asks
  too.
- **Merge Notes** saves unsaved edits in the notes before merging and reloads
  the merged note. The notes merged away go to **Recently deleted**, where
  they can be restored, instead of being deleted for good.
- Updates download on slow connections. The 30-second limit for the whole
  download is gone; only a connection that stops making progress is given up
  on.
- A PDF export that leaves out an image, font or stylesheet stored outside the
  vault now says which files were left out.
- The version count in the status bar no longer re-reads the vault's whole
  history after every save, and right-clicking a word in a long note opens the
  spelling menu without re-reading the whole note.
- The first spelling right-click in each language no longer pauses the
  editor while the dictionary loads: suggestions are looked up in the
  background, usually from what the writing review has already checked.
- **History** opens without re-reading the vault's whole history each time.

### Fixed

- Figaro is now built with Go 1.26.11, which fixes a crash in the Go
  standard library's HTTP server. Building from source now requires Go
  1.26.11 or newer.
- On Windows, letting go after dragging the bottom-right resize corner now
  ends the resize. Before, the window kept resizing as the mouse moved until
  you clicked again.
- Renaming or moving the note you are editing no longer detaches it from its
  tab. Text typed afterwards is saved again, and **Ctrl/Cmd+S** can no longer
  replace the note with an empty or outdated file.
- Viewing an older version in **History** can no longer overwrite the note.
  Your text, including unsaved edits, stays the note's content while a version
  is shown: Auto-Save, **Ctrl/Cmd+S**, **Save to history**, switching tabs and
  exiting all save it. A shown version cannot be changed through checkboxes or
  other rendered controls, and closing History brings your text back with its
  cursor and undo history.
- **Delete column** on the Kanban board no longer joins each tagged line with
  the line below it.
- The desktop app reports failures again. Since 1.47.0 a save that did not
  reach the disk, a note that could not be opened and similar errors could
  pass without any message, and the workspace session could stop being saved.
- Opening a note with Windows (CRLF) line endings that has Properties and
  little or no body no longer leaves the previous note on screen, where typing
  could overwrite the note you opened.
- Opening a very large Markdown note can no longer lose its second half when
  you type or save straight away.
- **Open in New Tab** on a note that is already open switches to its tab
  instead of opening a second copy whose edits were not saved.
- Pressing **Ctrl/Cmd+S** while a note is still loading no longer saves an
  empty file over it.
- Moving or renaming files no longer rewrites image embeds in unrelated notes
  or the first word of a footnote. An image embedded by a bare path, such as a
  pasted `image1.png`, now follows that image when it is renamed or moved and
  stays correct when its note moves.
- A note that another program saves by replacing the file, such as Vim or
  `git checkout`, no longer disappears from search, backlinks and Kanban until
  restart. A folder renamed, moved in or removed outside Figaro now carries
  its notes with it.
- Kanban cards whose tag is written in another letter case, such as `#TODO`,
  can be moved, and renaming or deleting a column covers every spelling of its
  tag. A column can no longer be renamed to a name Figaro reads as a color
  code, such as `bad` or `decade`, which hid all of its cards.
- Merging a folder into another keeps its tasks' manual card order and dates.
- Notes whose names contain a colon, such as `Meeting: Q3.md`, can be renamed
  and moved, and on Linux and macOS names like `1:1 Alice.md` open normally.
- A name can be changed in letter case only (`todo.md` to `Todo.md`) on macOS
  and Windows.
- **Vault Health** no longer reports valid links from notes in folders as
  broken, or their attachments as unused.
- One folder Figaro may not read no longer empties the file tree, search and
  Kanban for the whole vault.
- Exporting a PDF from a note whose title contains letters such as `İ` no
  longer produces a blank document.
- Saving a note keeps its file permissions, including group write access.
- `Welcome.md` is no longer recreated at each start in a vault whose notes all
  live in folders.
- Clicking text such as `[^a-z]` in code no longer inserts a footnote
  definition, and typing `name[key]()` in code is no longer rewritten into a
  link. Reopening a note no longer completes an empty link by itself.
- A table cell containing `||` keeps its columns in the Table Editor and when
  pasted from a web page.
- Charts made from a table whose headers contain a dot or brackets, such as
  `Rev. 2024`, are no longer empty. Existing charts are corrected the next
  time you apply them in the Chart Editor.
- Choosing **Keep editing** when a file changed on disk is no longer asked
  again at every Auto-Save or tab switch. **Ctrl/Cmd+S** asks again.
- **Ctrl/Cmd+S**, **Ctrl/Cmd+W** and Figaro's other letter shortcuts work with
  Caps Lock on and on keyboard layouts that do not type Latin letters.
- A file or folder can no longer be given a name starting with a dot, which
  hid it from Figaro with no way to rename it back. A new folder's name no
  longer keeps accidental leading or trailing spaces.
- A renamed or moved folder stays expanded in the file tree.
- **Ignore** on a writing suggestion that lists several reasons now ignores
  all of them instead of the first one only.
- Writing lenses no longer stop working on a note with one extremely long
  paragraph, and a very long run of letters no longer freezes spelling.
- A note that contains only Properties can be typed in straight away. Typed
  characters used to disappear until you pressed **Enter**.
- A file or folder whose name contains a quotation mark can be selected,
  opened, renamed and deleted like any other. Deleting `"Draft".md` could
  previously act on the folder it was in.
- Clicking a link written relative to its note (`./sibling.md`,
  `../other.md`) or from the vault root (`/Archive/x.md`) opens that note
  instead of looking for it at the vault root or offering to create it.
- Vim `:e name` works: it opens the note of that name beside the current one,
  or starts a new note when there is none.
- Dropping a folder onto the folder it is already in no longer offers to merge
  it with itself, and merging a folder into a parent of the same name can no
  longer delete an inner folder with that name.
- **Merge Notes** refuses a note chosen twice instead of merging it into
  itself.
- Links to a note with a colon in its name, such as `Re: plan.md`, are updated
  when that note is renamed or moved.
- Changing the link style no longer fails because of one note Figaro cannot
  read as text.
- A Draw.io diagram renamed or moved while it is open saves to its new name
  instead of recreating the old file.
- A Kanban column named like a built-in word, such as `#constructor`, no
  longer shows a broken badge.
- **History** lists every saved version of a note again when the vault has
  another Git branch with newer commits. Some autosaved versions were left
  out.
- A Draw.io diagram renamed or moved while it is still opening now opens
  under its new name instead of staying on "Opening diagram…".
- Links in **PDF Preview** open the note the editor opens: a name with a colon,
  such as `Re: plan.md`, is a note rather than a web address, and a path such
  as `projects/plan.md` starts at the vault root. Wikilinks to such notes print
  as links.
- A PDF export finds an image written from the vault root, such as
  `/attachments/chart.png`, instead of leaving it out.
- Renaming or deleting a Kanban column no longer reads notes over the 50 MB
  editor limit or rewrites notes Figaro cannot open as text.
- On macOS and Windows, a folder can no longer be moved or copied into itself
  through a differently capitalized spelling of its own name.

### Security

- The main window now has a content security policy: images, fonts, styles,
  scripts and requests can come only from Figaro itself, so nothing in a note
  or a bug can make Figaro contact another site.
- Text from your vault is always shown as text. A link destination, a file or
  folder name, or a Kanban column name or color containing HTML could
  previously run script inside Figaro when hovered or listed.
- Charts load data and images only from the open vault. A chart that names a
  web address or a file elsewhere on disk shows an error instead of fetching
  it.
- A Mermaid `click` link with a `javascript:` address is removed from the
  rendered diagram.
- Opening a note no longer lets its Mermaid diagrams contact the network.
  Images and stylesheet references in labels, image shapes, theme CSS and
  style statements load only from the open vault or inline data, and a
  diagram that asks for anything else shows an error instead.
- PDF export loads images, fonts and stylesheets only from the vault.
- A PDF browser path left in a vault's settings by an old version is no longer
  adopted, because Figaro would run it at the next export. If export cannot
  find a browser, choose one again in Settings.
- Figaro copies into the vault only files and folders that were dropped on its
  window or opened with it.
- An update is installed only when the release's checksums vouch for it. A
  release without them is reported but not installed.

## [1.47.0] - 2026-11-05

### Added

- In-app updates: turn on **Settings → Updates → Check for updates** and Figaro
  looks for a new GitHub release when it starts, or whenever you choose
  **Check now**. It asks before downloading, verifies the download against the
  release checksums, and asks again before restarting into the new version.
  Checks stay off until you turn them on.

### Changed

- Figaro now runs on Wails v3. On Linux it needs GTK 4 and WebKitGTK 6.0, so
  distributions that only ship GTK 3 and WebKitGTK 4.x can no longer run it.
- Windows AltGr shortcuts and dead keys now work without a patched copy of the
  desktop framework.

### Fixed

- **Settings → PDF Export** no longer shows **Use automatic** while Figaro is
  already detecting the browser automatically.
- On Linux and Windows, dragging the window's right or bottom edge resizes it
  again where the editor or another scrolling pane reaches that edge.
- Pie charts made with the Chart Editor put each percentage label on its own
  slice, and slices follow the table's row order. Existing pie charts get the
  fix the next time you apply them in the Chart Editor.
- With **Activity dates** on, switching tabs no longer nudges the note's text
  sideways.
- On Linux, the dock and app grid show Figaro's icon for its window again
  instead of a generic one.
- **Raw Text Preview** opens promptly for long notes; on Linux it could take
  several seconds.
- In a narrow window, closing Outline or another pane that covers the edge of
  the note no longer squeezes the note's text for a moment before it closes.

## [1.46.3] - 2026-10-31

### Added

- Vim mode supports `gcc` (and `gc` with a motion) to toggle line comments in
  code files whose language has them, such as JavaScript or YAML.

### Fixed

- Vim mode is updated to the latest upstream release, fixing `,` in Visual
  mode, `:sort` with a pattern and the `r` flag, and Ex ranges such as
  `:'a,.y`.
- Switching from a note to a code file no longer logs a "Field is not present"
  editor error when writing link hints were about to refresh.
- PDF export with a page-numbered table of contents no longer creates a
  `pdfcpu` settings folder in your user configuration directory, and can no
  longer fail when that directory is not writable.

### Security

- Updated the PDF library Figaro uses to read back page-numbered exports to
  pdfcpu 0.16.4, which fixes its published crafted-PDF crash and
  resource-exhaustion advisories. Git, system and text libraries are updated
  to their latest patch releases too.

## [1.46.2] - 2026-10-31

### Fixed

- Figaro is now built with Go 1.26.10, which fixes security advisories in the
  Go standard library's certificate checking, HTTP and file handling. Building
  from source now requires Go 1.26.10 or newer.

## [1.46.1] - 2026-10-30

### Fixed

- Updated Markdown-It to 15.0.3, so printable previews and PDF export are no
  longer exposed to its published slow-parsing (denial-of-service) advisories.
  Other dependencies with published security advisories are updated too (Zod,
  the MCP server SDK, fast-uri, brace-expansion, KaTeX, js-yaml and
  source-map-js).

## [1.46.0] - 2026-10-30

### Added

- Excalidraw drawings: type `@excalidraw` in a note, or choose **New Excalidraw
  Drawing** in a folder menu, to sketch a hand-drawn `.excalidraw.svg` image in
  a built-in editor that works offline. The editor follows your theme, drawings
  save and autosave like notes, and the saved file is an ordinary SVG that any
  app can display and Figaro can reopen for editing.

### Fixed

- Building Figaro from source works again with the latest CodeMirror release,
  which moved part of its language support into a new package.

## [1.45.0] - 2026-09-26

### Added

- Spelling recognizes common software, keyboard and note-taking terms (Cmd,
  macOS, Kanban, Gantt, backlinks, frontmatter, tooltip) and accepts words from
  your note titles and tags without adding them to your personal dictionary.
- Formulaic writing points out clusters of promotional vocabulary (such as
  "seamless", "unlock", "empower"), stock openings like "In today's fast-paced
  world", rhetorical fragments like "The result?", and more "isn't just X —
  it's Y" and "it's not about X; it's about Y" contrasts. Single words and
  ordinary contrasts are not flagged.

### Changed

- Writing review separates likely corrections from suggestions: Proofreading
  findings get a solid amber underline and are listed first under
  **Corrections**; the other lenses keep the dotted underline under
  **Suggestions**.
- When several checks flag the same words, they share one entry that lists
  every reason, instead of one card per check. Ignore covers them all.
- Directness and Clarity flag less: a single passive is shown only when it
  names its actor or several passives cluster together, everyday words such as
  "previous" or "delete" no longer get plain-language advice, and
  complex-sentence estimates start at 25 words.
- Vague words such as "generally", "usually", or "slowly" now ask
  you to **Be specific** with a number, date, or source; filler words such as
  "very" keep their own advice.

### Fixed

- Writing review no longer fails on notes that contain a bare web address in
  square brackets, such as `[https://example.com]`. Previously the whole note
  showed "Some checks are unavailable" and Retry could not recover.
- Proofreading now catches more common errors: "weather" for "whether", "Its
  not clear", "to Ana and I", "less" with countable nouns, "last years prices",
  "effects" used as a verb, and a comma joining two full sentences. It explains
  "could care less" without rewriting it, and corrects "their is" after a comma,
  as in list items.
- Spelling suggestions are more accurate: "friday" → "Friday", "alot" →
  "a lot", and a capitalized name inside a sentence (such as "Postgres") is no
  longer "corrected" to a different word.
- Spelling no longer flags regular English forms missing from the bundled
  dictionary, such as "durations", "clichés", "resizable", "untagged" and
  "rescan".

## [1.44.0] - 2026-09-26

### Added

- The Table Editor shows each column's alignment and can change it with a new
  **Align** control (Default, Left, Center, Right).
- Ctrl/Cmd+Enter applies the Table, Mermaid and Chart editors, and each shows
  the shortcut in its footer.
- Drop a Markdown file on the editor or tab bar to open it where it is, without
  importing it. A notice above the editor shows that the file is outside the
  vault, and its **Import to vault** button copies it in when you want to keep
  it. Dropping onto the file tree still imports into that folder.

### Fixed

- Keyboard users can leave the Mermaid Editor's source: press Escape, then Tab.
  A second Escape closes the editor.
- The Mermaid Editor's source uses the code font, so arrows such as `-->`,
  `-.->` and `==>` are no longer drawn as look-alike symbols.
- Screen readers announce the Table Editor's toolbar buttons in full, such as
  "Delete row" instead of "Row".
- Chart Editor previews redraw when the dialog or window is resized, so their
  labels stay readable instead of shrinking.
- The "Discard the unapplied changes?" prompt in these editors uses normal text
  size.
- The Chart Editor no longer shows the Orientation control for pie and
  waterfall charts, or Legend position for waterfall charts, where they have
  no effect.
- Importing a note opened from outside the vault no longer fails when the vault
  already has a note with the same name; the copy gets a new name instead.
- Notes opened from outside the vault no longer show a **Save to history**
  button or a history warning, since their edits are never kept in history.

## [1.43.0] - 2026-09-25

### Changed

- Mermaid diagrams in the editor now appear at the size the PDF will print
  them, centered in a box that fits the diagram or its source, whichever is
  taller. Moving the cursor into or out of a diagram no longer shifts the text
  below it, and Figaro remembers each diagram's size so reopened notes do not
  jump as diagrams appear. Dragging a diagram's lower edge resizes only the
  drawing, keeps its proportions, and can now make small diagrams smaller.

### Fixed

- A Mermaid diagram resized in the editor now appears at that size in the PDF
  preview and exported PDF, instead of staying small inside a block of empty
  space.

## [1.42.1] - 2026-09-25

### Fixed

- In narrow windows with a details pane open, long helper labels and Activity
  dates become compact so the note keeps a readable column of text; full labels
  and dates remain in their tooltips. The Activity date margin is also slightly
  narrower everywhere.
- Release verification no longer fails on Windows because of a Unix-only
  file-permission check, and the editor checks wait for a note to finish
  opening before inspecting it.

## [1.42.0] - 2026-09-25

### Added

- Each selected writing lens shows how many suggestions it currently has, so
  you can see which lens most affects a note.

### Changed

- Directness now reviews wording such as “simply,” “just,” or “obviously” that
  assumes a task is easy or already known, and flags difficulty words only in
  instructions or sentences addressed to the reader. Inclusive language focuses
  on roles, exclusionary expressions, and accessibility wording.
- Formulaic writing now covers quotation, apostrophe, em-dash, and emphatic
  punctuation style, with one suggestion per mark; quote fixes change only the
  marks. Earlier Ignore choices still apply.
- Holding an arrow key scrolls smoothly on slower machines: each keypress no
  longer restyles the whole window, cutting style work by about 90%.
- Moving the cursor no longer writes to disk, so keyboard scrolling stays
  smooth on slow or cloud-synced drives. Open tabs and cursor positions are
  saved when you switch tabs, leave the window, or quit, in local app data
  instead of the vault; your previous workspace is carried over.
- Changes from sync tools that don't touch images no longer reload image
  previews, and a note's history status is re-read only when that note changes.
- The PDF preview and editor scroll together more precisely: tables, diagrams,
  and math move through their full height, positions between blocks no longer
  jump, and only the pane you scroll moves the other.

### Fixed

- Today’s note uses the same Inbox-first destination from Home and the keyboard
  shortcut; failed note loads preserve the previous buffer and save target.
- Global search reveals a collapsed sidebar, prevents opening stale results,
  and offers Retry when a search fails. Failed linked-note reads show an error.
- Deletion Undo survives routine status updates, and Recently deleted refreshes
  after deletion and restoration without reopening Settings.
- Narrow windows preserve more writing space beside details panes, with helper
  labels that stay compact when document text is enlarged.
- Bold, italic, and strikethrough keep surrounding selection whitespace outside
  the markers. Applying table edits returns focus for immediate keyboard Undo.
- Backlinks include wiki links, aliases, heading fragments, and encoded or
  explicit relative Markdown destinations.
- Applying a writing suggestion such as allowlist, blocklist, ebook, or a
  product name like GraphQL no longer marks the new word as a spelling error.
- Clarity no longer suggests simpler wording for the words that define an
  acronym, such as “service level objective (SLO).”
- A Kanban column emptied by moving or completing its last card stays on the
  board until you leave it, instead of disappearing immediately.
- Kanban column colors are kept when a column empties or Figaro restarts, so
  reusing a hashtag such as #urgent brings back its color.
- **Upgrade copy** in Properties is disabled when the selected PDF stylesheet
  already uses the current starter, instead of duplicating its rules.
- The PDF preview keeps its place after an edit re-renders it.
- Editor verification no longer fails intermittently when parsing or cursor
  persistence runs at different speeds on CI.
- Chart resize verification tolerates an in-progress preview replacement while
  still requiring the rendered chart to fit its container.

## [1.41.1] - 2026-09-21

### Fixed

- Returning to code, math, tables, and images reuses their prepared content,
  avoiding repeated rendering while preserving current editing and resize controls.
- Keyboard navigation reuses prepared diagrams and measured block heights,
  while keeping costly Mermaid preview updates out of held-key bursts.
- The editor keeps text steady through focus and background updates, preserving
  Activity dates and Pure mode layout when gutter labels or focus change.
- Proofreading shows one comma-spacing suggestion and one Apply action when
  multiple grammar checks propose the same correction.
- Release verification now checks combined JavaScript and native grammar results,
  catching writing-profile failures before a release is committed or published.

## [1.41.0] - 2026-09-20

### Added

- Personal dictionary management is available from Settings and Proofreading.
  Search, Add, Remove, and Undo share a resizable dialog with a bounded word list,
  keeping Settings compact as the dictionary grows.
- Optional smooth mouse-wheel scrolling in Settings → Editor starts off,
  respects reduced motion, and leaves native macOS scrolling unchanged.
- Local English proofreading covers more agreement, infinitive, auxiliary,
  possessive, quantity, homophone, preposition, expression, capitalization,
  punctuation, and word-boundary errors. Uncertain corrections remain advisory,
  and individual findings can be ignored.

### Changed

- Settings groups Navigation, Vim, and Pure mode options into clear inset
  sections matching the workspace background.
- Rename progress identifies saving files, checking references, waiting for
  writing data, renaming, and refreshing open files to make stalls easier to diagnose.
- Contributors can use the maintained feature index to find source owners,
  documentation, and focused checks, with concise results and complete saved logs.

### Fixed

- Typing and navigation in long notes reuse unchanged Markdown previews,
  Properties, Outline rows, writing marks, and diagram, table, image, and math
  widgets. Local edits refresh affected regions, including safe heading,
  code-block, and line-break changes in partially parsed notes.
- Cursor movement avoids redundant formatting scans, whole-note reads, gutter,
  toolbar, file-tree, and storage updates. Source reveal, selection, folding,
  copying, and widget actions continue to use current note content.
- Writing review reuses unchanged Markdown mappings, paragraphs, and dense-line
  context checks. Unchanged-paragraph underlines follow edits; previous sidebar
  results remain visible with actions disabled until fresh checks finish.
- List and blockquote source aligns with its first body character. Pure mode
  avoids unnecessary typography and focus work, rendered blocks reuse size
  measurements, and Settings detours preserve the editor’s writing margin.
- Unsaved task changes appear when returning to Kanban. Buffer snapshots,
  Outline navigation, previews, saves, and exports retain the latest text.
  Slow session saves keep only the latest waiting snapshot; single-file history
  avoids whole-vault scans and lets newer text save while Git records a revision.
- Code indentation and completion triggers do less work. Markdown diagnostics
  reuse unchanged Mermaid validation and abandon outdated review passes.
- Writing suggestions preserve more technical terms, defined acronyms, factual
  descriptions, meaningful modifiers, valid literal phrases, and the note’s
  punctuation style. Duplicate advice and competing corrections are reduced.
- Proofreading handles more noun-subject, question, contraction, split-word,
  affect/effect, and comma-splice contexts while preserving valid possessive
  gerunds, compound nouns, and ambiguous meanings.
- Accepted personal words also cover regular English plurals and possessives,
  including previously saved entries. Adding a possessive accepts its base;
  equivalent Unicode accents match consistently, capitalized misspellings get
  useful suggestions, and all-caps or slash-separated prose remains checked.
- Writing lenses exclude footnote identifiers from spelling and prose advice
  while retaining checks on footnote text. Creating a missing linked note
  refreshes the file tree after opening it.
- Clicking Outline, Writing lenses, Raw, PDF, or History launchers while typing
  retains editor focus. Vim visual-row navigation finishes wrapped paragraphs
  before entering adjacent diagrams or rendered source blocks.

## [1.40.0] - 2026-09-10

### Fixed

- Deleting the active note switches to the most recently used remaining tab,
  keeping editing, saving, and closing attached to the correct file instead of
  leaving an editable deleted note on screen.

- Typing and moving the caret no longer rebuild the tab strip or force its layout,
  improving editing responsiveness in long notes with diagrams and charts.
- Unchanged Vega and Vega-Lite charts reuse bounded preview output when revisited.
  Source edits, appearance changes, and container resizing refresh the chart.
- Diagram rendering waits for a pause in typing or scrolling, including text
  composition, and discards results that became outdated while rendering.
- Restoring scrolled notes and resizing charts defer source-height and graphic
  measurements outside resize-observer delivery, avoiding repeated layout work.

## [1.39.0] - 2026-09-10

### Changed

- The status bar stays visible while writing outside Pure mode. Pure mode keeps
  its minimal word-count footer.

### Fixed

- Selecting a heading in Document outline places it at the top of the editor,
  below any sticky headings, so its section is immediately readable.
- Editing and scrolling avoid repeated reference-link scans and inactive activity
  gutter measurements. Block controls wait briefly during typing before updating.
- Writing lenses reuse unchanged paragraph checks and spelling lookups, retain
  initialized workers across edits, and defer review bookkeeping during typing.
  Document-wide context and source-safe suggestion checks are preserved.

## [1.38.3] - 2026-09-09

### Fixed

- Middle-clicking a tab closes it without activating the Windows autoscroll
  cursor. Unsaved changes still receive the usual close protection.

## [1.38.2] - 2026-09-09

### Fixed

- Windows releases include the generated application code and writing/activity
  workers, fixing startup that stopped at an empty file tree with unresponsive
  controls. Production builds now fail if those assets are missing.

## [1.38.1] - 2026-09-09

### Changed

- Writing lenses now run Vale directly inside Figaro, reusing in-memory rules
  without extracting Vale files or launching a separate executable. Cancellation,
  shutdown, and saving stay independent of pending analysis; unusually expensive
  scans stop with a recoverable error rather than returning incomplete findings.

## [1.38.0] - 2026-09-08

### Added

- Local startup timing logs help identify slow launch stages. Open their folder
  from **Settings → Vault care → Open startup logs**; logs contain no note text
  or vault paths and keep up to ten launches.

### Fixed

- Restored notes are editable while writing lenses and vault indexing prepare in
  the background; Auto-Save and the close guard are active before editing begins.
- Saving writes the note to disk first. Slow Git history work cannot delay the
  next disk save, and task-metadata or index failures leave saved text intact.
- Initial indexing no longer holds up saves on slow or synced storage, and its
  completed results preserve notes edited, created, or removed during the scan.
- Vale reuses a verified local cache of its executable and rules instead of
  extracting a new copy each launch. Damaged or outdated cache files are rebuilt,
  and engine preparation cannot block application shutdown.

## [1.37.3] - 2026-09-07

### Fixed

- Activity dates and recorded changes now load for notes inside folders on Windows,
  including after renames, folder moves, and merges.
- Windows and macOS backend tests must pass before release downloads can be
  published, preventing a successful build from masking a platform failure.

## [1.37.2] - 2026-09-07

### Added

- Includes the passage activity feature, gutter and save fixes, and documentation
  improvements from [1.37.0](https://github.com/grilo/figaro/blob/v1.37.0/CHANGELOG.md#1370---2026-09-07)
  and [1.37.1](https://github.com/grilo/figaro/blob/v1.37.1/CHANGELOG.md#1371---2026-09-07),
  whose download releases were blocked during verification.

### Fixed

- Restoring block guides places their controls beside the text immediately;
  hiding them keeps activity dates aligned. Gutter widths are reserved before
  positioning controls, so the centered writing column stays clear.

## [1.37.1] - 2026-09-07

### Added

- Includes the passage activity dates and documentation improvements described in
  [1.37.0](https://github.com/grilo/figaro/blob/v1.37.0/CHANGELOG.md#1370---2026-09-07),
  whose download release was blocked during verification.

### Fixed

- Switching line numbers on or off keeps activity dates and block controls
  outside the writing column, without waiting for a resize or another edit.

## [1.37.0] - 2026-09-07

### Added

- Optional activity dates show when passages were last recorded in Git. Adjacent
  passages from the same day share one margin date; click it to review their
  changes in History without leaving the live editor. Dates survive prepending
  text and note moves, while unrecorded or uncertain changes are labelled clearly.

### Changed

- Activity margin dates always include a two-digit year, using **7 Sep 26** format.
- Fresh edits immediately show today’s date while awaiting Git history. These
  temporary dates group with same-day passages and disappear when the note is
  reopened; recorded dates take over when available.
- Rebuilt the README around everyday workflows, with focused screenshots and
  linked guides for setup, writing, planning, diagrams, and PDF export.
- Reviewed documentation with all five writing lenses, clarified setup and
  technical guidance, and corrected terminology and grammar in current references.

### Fixed

- Line numbers, activity dates, and block controls align with their editor rows;
  current-line shading stays in the line-number column instead of painting
  empty red blocks across the margins.
- File loading and queued saves retain the latest acknowledged disk version,
  preventing false conflict warnings after cursor updates or failed queued saves.
  The warning now describes a disk change without assuming another editor caused it.

## [1.36.1] - 2026-09-07

### Added

- Includes the Writing lenses and workspace improvements documented in
  [1.36.0](https://github.com/grilo/figaro/blob/v1.36.0/CHANGELOG.md#1360---2026-09-07),
  whose download release was blocked during verification.

### Fixed

- Linking an unlinked mention finds nested target notes on Windows.
- Release verification handles platform-specific paths, permissions and temporary
  directory aliases, and starts the trusted PDF fixture browser on restricted
  Ubuntu CI runners. Application PDF export keeps its existing sandbox settings.
- Disclosure animation verification waits for the final painted state on busy
  runners instead of assuming a fixed delay guarantees completion.

## [1.36.0] - 2026-09-07

### Added

- Local writing review with five independently selectable lenses: Proofreading,
  Clarity, Directness, Inclusive language, and Formulaic writing. Checks cover
  spelling, repetition, terminology, selected grammar and punctuation, plain
  language, readability, passive constructions, unexplained acronyms, inclusive
  wording, and 30 optional Slopless patterns, including em dashes and curly quotes.
- Dotted word and phrase underlines with in-place Apply, Ignore, examples, and
  source navigation. Ctrl/Cmd+. opens review at the caret; Pure mode also supports
  writing review and a Ctrl/Cmd+Shift+L configuration picker.
- Identical suggestions share a card with occurrence navigation. Reviewed
  replacements offer a document-scoped Apply-to-all action with one Undo/Redo.
- Per-document language and lens choices, reversible ignored occurrences and
  accepted acronyms, and a vault-wide personal spelling dictionary persist
  across document switches and restarts. Saved decisions can be restored.
- Compact lens help explains coverage, limitations, partial selections and
  examples. Disabled lenses explain why they are unavailable.

### Changed

- README and product documentation show a current native Linux screenshot with
  the Markdown editor, Mermaid preview, and Writing lenses.
- Lens setup uses the shared language combobox and an animated expandable row
  that remains visible in Dark and CRT themes. Unsupported checks clear when
  language changes; Spanish supports spelling only. Existing partial selections
  remain intact, and Apply to all documents copies choices across the vault.
- Spelling is controlled by Proofreading and the document's analysis language.
  Settings and Properties spelling controls are removed; legacy YAML is preserved.
  There is no primary lens or separate writing-profile selector.
- Writing review starts with four distinct suggestion cards. Actions and examples
  precede optional technical details; overlapping lenses share equivalent advice
  while keeping different concerns separate. Analysis and saved-decision matching
  run in background workers with cancellation, partial results and recovery.
- Writing advice remains optional and requires judgment: grammar coverage is
  limited, readability does not measure quality, Formulaic writing does not detect
  AI authorship, and individual spelling alternatives can be incorrect. Spelling
  bulk actions require explicitly reviewed corrections. Number/unit forms such
  as `8.1Mib`, `10MB` and `20ms` are not checked.
- Clicking the active planning workspace returns to the previous view; clicking
  Timeline or Gantt again returns to Month or Board. Right-pane selection and
  width are restored when returning from Settings, planning, or another note.
- Large notes and vaults reuse narrower search, scheduling, health, relationship,
  graph and Kanban results. Document switching avoids repeated presentation scans,
  and eager application bundling reduces startup module requests.
- Vault configuration can be tracked in Git. Startup removes the old blanket
  `.config/` ignore rule while preserving other rules; preference changes do not
  create commits or broaden automatic per-note history.
- Release verification now checks production bundles, real Chromium PDF output,
  coverage floors and platform Go contracts. Repository release and editor-audit
  skills use explicit release approval, disposable fixtures and evidence-backed
  reports; commit-message handoff supports linked worktrees.

### Fixed

- Writing review recognizes common technical spellings and defined acronyms,
  preserves lower-camel-case identifiers, and avoids dropping a plural suffix
  from an unknown word. Balanced multiline parentheses, literal scheduling
  phrases and emotional states receive fewer misleading warnings. Equivalent
  “there is/are” advice is combined while preserving saved Ignore decisions.
- Existing grammar checks recognize more questions with noun subjects,
  intervening modifiers, word-choice contexts and uncountable software/info
  phrases, while preserving literal readings and countable noun compounds.
- Writing spelling preserves quoted words, Markdown emphasis, possessives and
  numeric compounds; reviewed technical vocabulary avoids destructive guesses.
  Dictionary alternatives cannot invent possession, and speculative name
  replacements are restricted.
- Short introductions no longer inherit long-sentence warnings, balanced URL
  parentheses remain paired, and acronym definitions support reverse/plural
  forms and definitions following headings. Context guards reduce misleading
  technical-noun, accessibility, negation and comparison advice.
- Writing edits preserve reference identifiers, wiki targets, fragments, embeds,
  indented code and link destinations. Eligible rendered labels retain inline
  review without changing link activation; implicit reference keys stay advisory.
- Ignored findings follow edits, including the first edit after opening a note.
  Renames, moves and folder merges preserve lens choices and saved decisions;
  collisions and failed writes retain existing data. Worker/reload recovery keeps
  newer source and available suggestions instead of silently dropping checks.
- Right-pane launchers remain visible and highlight the selected pane. Switching
  panes preserves width, status metrics align beneath the editor, and outline
  launchers explain why notes without headings cannot open an outline.
- Lens help no longer shrinks after repeated scrolling, writing popups stay clear
  of the sidebar, and the Mermaid Style panel uses one scroll area. Hovered block
  and diagram controls no longer flash while typing elsewhere.
- Delayed backlink refreshes after renames no longer overwrite newer edits.
  Arrow-key tab focus survives dirty/save updates, outline focus returns
  correctly, and Table Editor discard cancellation restores the prior selection.
- Markdown helper controls remain reachable at narrow widths and larger text
  sizes. Returning from Draw.io refreshes newly created diagrams. Empty Kanban
  boards explain how to create the first task.
- Application instances no longer share mutable runtime, asset or external-file
  capabilities. Tab, save and pane ownership prevents stale workspace state leaks.
- Generated catalogue comments no longer introduce whitespace-check failures;
  source strings retain their exact contents. Pinned writing-rule bytes survive
  platform checkouts. Release checks tolerate nested Make
  directory messages. Browser regressions follow the current lens controls and
  responsive footer, wait for the active document, and account for elapsed frames
  on busy runners.

## [1.35.2] - 2026-09-04

### Fixed

- Restored sessions now keep the editor concealed until the selected note's
  deferred CodeMirror mount has completed, preventing an incomplete first Pure-mode frame.

## [1.35.1] - 2026-09-04

### Fixed

- Release verification no longer fails nondeterministically when a background
  file-tree refresh reports **Ready** after a cancelled rename.

## [1.35.0] - 2026-09-04

### Added

- The Table, Mermaid, and Chart Editor dialogs can now be resized from a themed
  lower-right handle or with Arrow keys. Their panes reflow with the chosen
  viewport-safe size, Home restores the default, and the size resets on close.

### Changed

- Unstyled Mermaid diagrams now use the active Figaro palette and editor surface
  in live preview and the Mermaid Editor, avoiding a bright white canvas in dark
  themes without changing authored themes or printable HTML/PDF output.
- Mermaid Style mode now keeps node rows stationary through pointer selection
  and preserves their scroll position. The active editor and chooser arrange
  the node name, centered shape, and color in compact three-part rows. Its pickers and color actions,
  plus Graph search, now reuse the same borderless shared controls as Settings
  and Search notes.
- Mermaid, Chart, and Table editor dialogs now drop decorative outer, pane,
  heading, and redundant toolbar-group borders. Mermaid and Chart form and
  choice controls use Settings' quiet variants; Table actions use its outlined
  button treatment with one clear divider between Rows and Columns. Table-cell
  grids, code gutters, focus, errors, and forced-colors boundaries remain visible.
- Calendar Timeline's **Today**, Mermaid's **Replace with template**, Chart
  Editor's **JSON**, and file-diagnostic recovery actions now use the same
  outlined action-button treatment as Settings and the Table Editor.
- Settings cards, pickers, steppers, and Kanban columns/cards now use layered
  theme surfaces without decorative outlines. Pointer-open pickers stay quiet,
  while keyboard focus, drag targets, errors, and forced-colors mode retain
  explicit state cues. Figaro Light controls have a stronger resting layer,
  while every segmented choice now uses the former Settings control surface
  as a pill-shaped track with a theme-accented highlight that slides between
  options. Figaro Dark retains its red selected treatment.
- Kanban cards now put their ellipsis at the top right, omit the source filename,
  and keep clickable **Start/Not started** and **Due/No due date** pills at the
  lower left and right. Their menu clears both dates or removes the board tag,
  while S, D, and Delete retain direct keyboard access.
- Gantt task bars now expose wider edge targets with the same theme-accented
  resize dots as images, centered half inside and half outside each bar edge,
  for changing start and end dates. Unscheduled is unavailable when a task has
  no dates to clear.
- Graph nodes now open on double-click as well as Ctrl/Cmd-click and Enter;
  plain click continues to pin the node's link trace.
- Deleting a numbered Markdown list item now rewrites the remaining sibling
  markers in sequence while preserving the list's starting number and nesting.
- Rendered Markdown tables now keep their tonal rounded background and internal
  cell grid without drawing a second border around the complete table.
- Test runs now reject tautological assertions, copied production logic and CSS
  formulas, vacuous conditional samples, duplicated shell fixtures, and native
  write mocks that were not explicitly configured by the test.

### Fixed

- Application modals now show **ESC to close** and honor Escape from focused
  fields and embedded editors. Unapplied Table, Chart, and Mermaid drafts ask
  for confirmation before they are discarded, after closing any nested picker.
- Ctrl/Cmd-clicking a rendered external Markdown link now opens the system
  browser even when a native webview cannot map the replacement widget back to
  source, including links whose visible label is the complete URL.
- One-day Gantt tasks now keep distinct start-resize, center-drag, and
  end-resize regions, including in webviews that report an edge press on the
  task bar itself.
- Folding a sized Markdown image now removes its rendered/source-placeholder
  height and leaves only the compact native fold row; expanding restores the
  rendered image at its authored size.
- Large Kanban columns now scroll without rebuilding overlapping cards, use
  measured card heights to keep virtual positions stable, and temporarily
  suppress hover elevation during active scrolling. Returning to an already
  loaded Kanban workspace reuses its populated surface without replaying a
  loading or entrance frame.
- Select-only popup menus now remain attached to their invoking control, flip
  when needed, and stay inside the viewport across Settings, editors, and
  document properties instead of being displaced or clipped by their panels.
- Gantt paints one continuous current-day marker through the full timeline,
  removing the doubled header edge and filling otherwise empty track space.
- A saved collapsed sidebar now paints at its final 44px width from the first
  startup frame instead of briefly animating down from its expanded width.
- Editor extras, link navigation, image completion, note merging, native window
  commands, and theme behavior are now verified through their production seams
  instead of test-only reimplementations or silently swallowed runtime panics.

## [1.34.0] - 2026-09-03

### Changed

- Optional editor line numbers are now relative to the cursor: its line stays
  blank while surrounding lines count outward in both directions.

### Fixed

- The Pure mode Focus scope list now opens directly below its control instead
  of drifting and stretching with the animated Settings panel.
- Clicking a Help search result now reaches and highlights its reference row
  instead of dismissing the popup during the browser's focus handoff.
- Excel selections that advertise both table data and an image now paste as
  Markdown tables without creating an image asset.

## [1.33.0] - 2026-09-02

### Added

- File problems now appear as persistent, accessible warning or danger markers
  in the file tree and bottom-left status area, with exact diagnostics, recovery
  guidance, reveal/open actions, and an explicit recheck instead of startup
  popups.

### Changed

- Figaro now isolates unreadable, binary, non-UTF-8, and over-50-MB files from
  editing and search without interrupting healthy notes. Invalid settings are
  preserved before safe defaults are restored, unavailable Git history is
  reported without blocking note saves, and disk-full failures use a dedicated
  work-at-risk dialog while keeping unsaved text in memory.

### Fixed

- Background file-diagnostic refreshes no longer interrupt file-tree menus,
  managed-file double-clicks, or keyboard focus, and the hidden diagnostics
  action no longer protrudes beyond the fixed 24px status bar.
- Mermaid and managed Vega-Lite resize dots now sit directly on the diagram's
  lower edge, so they remain visible and clickable while the pointer approaches.
- Frontend build tooling now locks Browserslist to a patched release, removing
  the high-severity audit advisory reported during `npm ci`.
- A tooltip dismissed with Escape can appear again after keyboard focus leaves
  and later returns to its control, including when focus passed through a
  control without its own hint.

## [1.32.1] - 2026-09-01

### Fixed

- Release theme verification now compares rendered color channels instead of
  browser-specific CSS color notation, keeping equivalent `rgb`, `color(srgb)`,
  and `oklab` paint stable across Chromium versions.

## [1.32.0] - 2026-09-01

### Added

- Markdown buffers now expose compact Raw Markdown and PDF preview icons beneath
  Document outline, and in-note Find announces its match count to screen readers.
- Kanban now has a **Board / Gantt** switch with column-colored task bars,
  faded completed tasks, localized weekends, date editing, and drag-to-move
  or resize. Gantt uses the application's existing status bar. Schedules stay
  in ignored vault metadata without adding hidden dates or IDs to Markdown; ambiguous
  task edits preserve their saved dates for explicit reconnection.
  Calendar Timeline and Gantt reuse the same buffered scrolling, panning, and
  date-position preservation rather than maintaining separate timeline widgets.

### Changed

- Mermaid diagrams now render full-width at a useful 300px default and share
  Vega-Lite's bottom-center vertical resize gesture; one portable height hint is
  written on release and honored in PDF Preview and export.
- The date-picker macro is now `@date`; `@due` is no longer offered. It inserts
  a date link in the configured Markdown/Wikilink style in prose and tasks;
  tasks also retain a metadata deadline. The checklist Calendar action does the
  same. Date and column pickers replace a single existing value on the line, or
  preserve multiple values and add the selection.
- Kanban timeline dates apply as soon as they are chosen or cleared, without
  Save/Cancel buttons. Escape closes the prompt; failed edits preserve saved
  dates and remain retryable.
- Calendar, Kanban, and Graph align their controls at the upper left. Choice
  switches across the three Figaro themes use Calendar's borderless styling,
  with visible keyboard focus.
- Task deadlines now live only in private metadata shared by Board, Gantt,
  Calendar, Today, and reminders. `@date` opens the Calendar picker and replaces
  its command with an ordinary date link; old due-looking Markdown links no longer
  schedule tasks. Moving into a non-TODO column records an unset start date
  without resetting existing starts or postponing overdue deadlines.
- Very large Markdown notes now mount their complete source and presentation in
  bounded frame-sized phases, preserving the full editor while avoiding one
  blocking parse/decorations task. Large Graph canvases likewise retain one
  stable layout and paint interruptible batches instead of recomputing every
  filtered view synchronously.

### Fixed

- Raw Markdown and PDF previews now preserve the editor's usable width when the
  navigation pane leaves too little room to dock them, using the same right
  pane as a responsive overlay without horizontal overflow. Empty Gantt boards
  no longer advertise drag gestures until tasks exist.
- Charts preserve authored category order instead of silently sorting labels.
  Empty Gantt boards now show a centered status, generic `@date` controls no
  longer use due-date wording, and shared tooltips disappear when their owner is
  removed or moves away from a stationary pointer.
- Hashtags open Kanban only when the tag itself is clicked; clicking empty
  editor space after an end-of-line tag now places the caret normally.
- Date-link edits preserve existing task schedules and start dates. Wikilink
  dates now contribute to Calendar associations alongside Markdown date links.
- Gantt's Start/End popup closes when clicking elsewhere without swallowing the
  next action. Escape closes nested calendars before the popup and also works
  during saving; dismissed popups never reopen or steal focus when saving finishes.
- Calendar and Kanban timelines no longer flash a different week while paging.
  Buffered updates preserve mounted days/task bars and the latest scroll
  position, including continued wheel movement during loading.
- Kanban's D date picker returns keyboard focus to the card after cancellation
  or selection. Deadline edits no longer rewrite or reload note contents;
  dirty-source and failed-write checks preserve the task.
- Rapid Gantt scrolling now coalesces row-window updates to one per animation
  frame. Graph filter, selection, and zoom remain responsive at 10,000 notes,
  and semantically unchanged filters no longer repaint the canvas.
- The Vega-Lite Chart Editor serializes preview rendering and keeps only the
  newest pending configuration, so rapid control changes cannot run overlapping
  Vega engines or publish a stale preview.
- The huge-vault browser profiler now supplies Graph and schedule fixtures,
  waits for complete canvas/Markdown presentation, records each completed
  scenario immediately, and continues to report later scenarios independently
  after a failure.

## [1.31.0] - 2026-08-31

### Added

- The Mermaid Editor now includes an adaptive **Style** mode. Every detected
  diagram type receives shared document, neutral, and accent themes, while
  supported types expose only their relevant element or series colors.
  Flowcharts additionally support clickable node selection, per-node color and
  shape, direction, and connection curves. All choices remain portable native
  Mermaid frontmatter or statements and render identically in notes and PDFs.
- Markdown tables can now be converted into reversible Vega-Lite charts from
  the left editor rail. The focused Chart Editor supports per-column marks,
  visibility, axes, colors, linear trendlines, shared stacks, gridlines,
  colorable thresholds, Pie and Waterfall modes, exact conversion back to the
  original table, and full-width charts with direct vertical resizing.
- Rendered Markdown images can now be resized directly in the editor with
  themed width, height, and proportional drag handles. Figaro stores the
  result as an Obsidian-style trailing `|WIDTHxHEIGHT` hint, shows live dimensions
  while dragging, preserves the rendered footprint while its source is
  revealed, and offers a left-side **original size** action.
- Markdown authoring now offers `@due`, `@table`, `@todo`, `@mermaid`, and
  `@drawio` macros that reuse Figaro's Calendar picker and focused editors,
  place the caret immediately after a new unchecked task marker, or create and
  link a named editable diagram beside the active note.
- Unfinished Markdown task items now show compact Kanban and Calendar actions
  in the left editor rail. They reuse column autocomplete and the shared date
  picker, and always serialize a selected column before the semantic due link
  regardless of which action was used first.

### Changed

- Pie and Waterfall charts can now use any table column as their category;
  numeric category/value assignments remain independently selectable and
  round-trip through the reversible Chart Editor metadata.
- Frontend workspace features now use explicit application wiring instead of
  circular module imports, and complex editor, file-tree keyboard, and native
  import workflows are split into independently tested responsibilities.
- Image width and proportional resizing stop at the writing surface's right
  edge, proportional resizing also stops at the editor's bottom edge, and
  height-only resizing is capped at ten times the source image height. PDF
  Preview and generated PDFs preserve the same authored dimensions.
- Ctrl/Cmd+mouse-wheel scaling now reveals the otherwise quiet status bar for
  three seconds so the active buffer's resulting **Scale** remains visible.
- Renaming a file referenced by other Markdown notes now reports how many notes
  are affected and asks whether to update every reference, keep the references
  unchanged, or cancel the rename.

### Fixed

- Mermaid styling now uses exact parsed nodes, includes chained and standalone
  nodes, and never mistakes icon labels for extra nodes. Existing native/class
  colors and custom themes are reflected correctly. Color controls use verified
  renderer mappings, XY colors preserve other plots and repeating palettes,
  and unsupported or unused palette controls are omitted. Style edits retain
  keyboard focus, palettes survive preview refreshes, the node editor is visible
  immediately, and compact panes no longer clip behind the footer.
- Flowchart node styling is now visible when it is needed: the selected-node
  color and shape editor appears before a height-bounded node list, selecting a
  preview node reveals that editor, and the list explains its purpose. Node
  color markers no longer resemble unchecked boxes, global controls are labeled
  as defaults, and Arrow keys plus Home/End move through individual nodes.
- Cartesian charts now consistently use the first table column as their
  category axis and no longer show a redundant Category selector. Pie and
  Waterfall retain their independent category controls.
- Linear trendlines can now be enabled for any visible numeric series with at
  least two rows, including charts whose first column contains text labels.
  Vega-Lite regresses against a hidden authored-row index while the chart keeps
  displaying the original category labels.
- Disabled linear-trendline controls now explain the exact blocker when the
  user hovers, focuses, or clicks the complete checkbox label. The redundant
  dotted underline and question-mark target have been removed, and the shared
  tooltip now remains visibly layered above the Chart Editor modal.
- Enabling a Vega-Lite threshold no longer removes the selected value axis.
  Threshold rules and labels now join the existing scale without suppressing
  left/right axes in vertical charts or bottom/top axes in horizontal charts;
  charts created with the earlier threshold shape reopen and upgrade safely.
- The Vega-Lite Chart Editor now uses its configuration width without a
  horizontal scrollbar: Mode and Orientation share one row, series color and
  trendline controls share a compact row, threshold controls share one row,
  and section separators and instructional filler have been removed. Per-series
  Left/Right or Bottom/Top placement and threshold
  Primary/Opposite placement are now direct segmented choices instead of a
  cycling button or combobox. The threshold stepper matches Settings' compact
  width, and the complete disabled trendline control explains why it is
  unavailable. Eye buttons now control column visibility without discarding the
  column's settings. Mixed-mark charts include every visible series in one legend, which
  can be placed on any of the chart's four sides, and the preview is borderless.
  Charts created by the earlier editor reopen safely and adopt the complete
  legend when next applied.
- The Vega-Lite Chart Editor now reflows column, mode, and guide controls before
  they can overlap, keeps mark labels and linear-trendline controls on one line,
  explains unavailable trendlines on hover, and replaces ambiguous category
  axis/color cells with one clear label. Square series and guide color controls
  now reuse the Kanban palette, while threshold values use the same editable
  minus/value/plus stepper as Settings and guide text fields use their available
  width. Combobox menus remain inside the visible viewport, and the preview and
  applied chart retain the same theme surface and data colors.
- The Chart Editor now renders container-width Vega-Lite charts through a
  WebKitGTK-safe measured surface, follows the active Figaro theme, replaces
  native select popups with themed comboboxes, and announces configuration or
  renderer failures instead of leaving a blank preview.
- Editing Markdown while PDF Preview is open no longer flashes transient
  updating text over an already rendered page; background refreshes stay quiet
  until the replacement snapshot is ready, while errors remain visible.
- PDF Preview now resolves note-relative local images through the vault route
  before they enter its sandbox, so images—including authored sizes—no longer
  appear as broken placeholders there.
- Image resizing now changes the Markdown size hint only when the pointer is
  released, producing one Undo/Redo step per completed drag. A cancelled drag
  restores its starting geometry, and a press without movement writes nothing.

## [1.30.0] - 2026-08-30

### Added

- Calendar now offers a **Timeline** presentation: a horizontally scrollable
  run of days stacks 8px note pills on each date, carries each note's custom
  color and Lucide icon, and opens or reuses its document tab at the first
  occurrence of that date. A sparse six-week window keeps more than two weeks
  buffered around the viewport; approaching either edge silently loads the
  adjacent week without moving the visible dates, and leaving Calendar releases
  that Timeline DOM and cache. Locale-defined weekends receive
  the former Timeline-surface tint while ordinary days blend into the main
  pane. Wheel and trackpad input advances by at least three days, and dragging
  empty Timeline space pans without selecting its labels.
- A new **Graph** workspace maps all saved Markdown notes and vault-local links
  with a compact floating search, borderless zoom controls, an **Orphans**
  choice button, clear directed arrows, pan/zoom, and keyboard navigation.
  File-tree folder colors inherit through brighter nested tints, note colors
  and icons override them, click pins link tracing, and Ctrl/Cmd-click opens a
  note while graph counts replace irrelevant buffer status.
- F1 Help now includes a local search for Markdown syntax, Macros, Shortcuts,
  and Settings; results jump to the matching reference row or open and focus
  the exact Settings control without executing commands.
- The left and right pane separators now support Left/Right, Shift+Left/Right,
  and Home/End resizing with labelled separator semantics and a compact focus
  marker.
- Figaro Help now documents pressing Escape followed by Tab or Shift+Tab to
  move keyboard focus out of the editor while retaining Tab indentation.
- Ctrl/Cmd-clicking an external HTTP or HTTPS Markdown link now opens it in
  the operating system's default browser from either rendered preview or
  revealed source, and the external-link tooltip advertises that shortcut.

### Changed

- Calendar, Kanban, and Graph now act as borderless browser-style tabs connected
  to the workspace's left edge across every theme, mask the shell divider along
  the selected row, round both workspace-side junctions, stay open when
  reselected, and never add duplicate tabs to the document title bar; Calendar
  uses an uninterrupted 50/50 central workspace with its month centered in the
  left pane and selected-day notes in the right pane. Calendar retains the
  shared status-bar spacing but hides meaningless buffer telemetry, while hashtag
  and dashboard entry points reuse the same Kanban board.
- The editor's top-left corner now uses the shared tab radius whenever the first
  title-bar tab is not selected, applies it through every inner editor layer to
  prevent a faded square edge, masks theme divider rails around the curve,
  matches its underlay to the sidebar surface, and retains a seamless square
  connection when the first tab is selected; hovering the inactive first tab
  now paints that underlay and stacks above the divider mask instead of exposing
  a wedge or double-painted line.
- Active title-bar tabs now use inverse 8px curves at their lower junctions,
  matching the top-corner roundness without turning the tab into a pill.
- Specialized Settings controls now expose explicit accessible names and use
  the shared hover/focus tooltip for concise explanations of arcane options.
- **Figaro CRT Phosphor** now uses borderless dark overscan, stronger curved
  glass falloff with fine dithering to prevent visible gradient rings, 35%
  horizontal scanlines, soft phosphor bloom, restrained flicker/breathing, and
  one softened beam pulse per minute; reduced-motion preferences retain the
  static glass while suppressing its motion.
- Removed obsolete screen-effect hooks, unconsumed styles and tokens, and
  unused JavaScript module wrapper exports without changing visible behavior.

### Fixed

- Calendar now keeps the shared 24px status-bar footprint while hiding only
  main-pane buffer telemetry, preventing a vertical jump when switching to
  Kanban, Graph, or a document.
- Calendar, Kanban, and Graph no longer flash a light border while their
  connected sidebar tab changes from pressed to selected.
- Save failures now override Pure mode with a blocking Retry/Copy/Keep editing
  dialog, preserve the dirty buffer, avoid repeated Auto-Save popups, and stop
  **Save and exit** from closing the window before every buffer is confirmed
  saved.

## [1.29.0] - 2026-08-28

### Added

- Pure mode now uses enabled-by-default, smoothly retargeted typewriter
  scrolling to keep authored input near 42% of the viewport. Its new Settings
  section can disable that motion, dim everything outside the current phrase
  or paragraph, and optionally **Adapt text to window size** across three stable
  bands.

### Changed

- Collapsing the sidebar now enters Pure mode even when a details pane is open:
  the pane is temporarily hidden and inert, then returns intact on expansion.
  The former Pure-on-collapse opt-out is retired and cleared, so a collapsed
  file editor now has one predictable meaning.
  Pure mode also removes sticky headings and breadcrumbs, while the empty
  **Add properties** action stays quiet until its top slot, first-line caret,
  or keyboard focus makes it relevant.

## [1.28.2] - 2026-08-28

### Fixed

- Release validation now checks keyboard-focused catalogue tooltips from a
  settled viewport, avoiding false failures caused by the separate
  scroll-dismiss behavior on slower runners.

## [1.28.1] - 2026-08-28

### Fixed

- Fresh npm installations now verify the installed Jest syntax-compatibility
  package instead of accidentally relying on ignored dependencies from its
  source directory, keeping local and release validation consistent.

## [1.28.0] - 2026-08-28

### Added

- New vaults now receive a Mermaid flowchart example in `Welcome.md`, alongside
  current Quick Note, sidebar, and PDF-export guidance.
- **Pure editing chrome**, enabled by default with a Settings opt-out, now lets a file editor fill the
  window when the sidebar is collapsed. The left rail remains, while title-bar
  controls return as a non-shifting edge overlay on hover or keyboard focus;
  only the live word count remains at bottom-right, while the rest of the
  status bar and Document outline stay absent. Workspace views and an open
  details pane restore the normal shell.
  Its enabled state, collapsed rail, and active buffer now return together
  across restarts without flashing the expanded sidebar.

### Changed

- **Edit YAML** in expanded Properties is now a quiet, borderless source action
  with a small file-code icon, muted resting text, tonal hover paint, and the
  standard keyboard-focus halo.
- Pure editing chrome now opens its hidden title bar from a 28px top
  approach zone, so the controls appear sooner as the pointer moves upward.
- The editor now follows a writing-surface border budget: rounded rendered code,
  collapsed and expanded Properties, metadata chips, and unused rendered-block
  footprint space are borderless, while tables, fields, focus, errors, and
  internal structure retain purposeful boundaries. Both Properties states now
  keep the same rounded tonal surface.
- Independent-selection checkboxes now use a shared theme-aware control with
  deliberate rest, checked, hover, keyboard-focus, and disabled states instead
  of the browser's native paint.
- The sidebar now drops decorative borders from Search notes and Quick note,
  and selected files no longer show a leading accent stripe or shadow. Filled
  surfaces, hover paint, label weight, keyboard focus, and accessible selection
  state continue to identify each control.
- Quick Note now uses each theme's quiet neutral writing-surface treatment—a
  subtle primary-text wash at rest and the standard hover surface when
  relevant—instead of a red accent wash; its red action icon, muted `INBOX`
  label, and ordinary Inbox Mail icon remain unchanged.
- The top-bar sidebar toggle now uses a panel icon, while Document outline uses
  a distinct nested-list icon for the current note's heading hierarchy.
- Search notes now keeps its count circle hidden until matching results appear,
  then hides it again when the search is empty, dismissed, cleared, or a result
  is opened.
- Expanded block controls now stay quiet until the pointer approaches their
  rendered block or left rail, the caret enters their source, or keyboard focus
  reaches them; the reveal path remains continuous and folded controls stay
  visible.
- During ordinary focused writing, the fixed-height status bar now clears all
  of its content until hover or keyboard focus restores it. In Pure editing
  chrome, the footer never reveals on hover or focus: only the live word count
  remains at bottom-right, even while application status changes.
- The active-buffer status bar now left-aligns changes, backlinks, editing
  mode, scale, and encoding while right-aligning line/column, word and
  character counts, and reading time.
- Rendered fenced code now shows numbered code lines without displaying its
  backtick fence or language tag, and its borderless tonal surface now has 8px
  rounded corners; entering the block still reveals the complete portable
  Markdown source.
- Stable rendered blocks no longer display the **Markdown footprint** label.

### Fixed

- Vim's physical arrow keys now use the same Normal and Visual motions as
  `h`/`j`/`k`/`l`, including Properties and rendered-block boundaries, instead
  of letting Figaro's ordinary Up/Down handler intercept them.
- Pure editing chrome now keeps the floating Document outline launcher hidden
  even while its top chrome is revealed.
- Pure editing chrome no longer leaves the tab rail visible merely because the
  collapsed-sidebar toggle retains pointer or keyboard focus; only the top
  document edge and the tab/window groups reveal that chrome.
- Existing collapsed-sidebar profiles without a saved Pure-chrome preference
  now enter the intended edge-to-edge editor automatically instead of retaining
  the ordinary title-bar row.
- During ordinary writing, the lower-left application-status region now keeps
  the sidebar's solid surface while its **Ready** content recedes, removing
  the editor-colored strip beneath the sidebar.
- Quiet block-control stacks no longer intercept the pointer before their
  controls reveal, and browser workflows now approach receded block and status
  controls through the same hover path as a user.
- Startup now hydrates saved editor interaction and layout preferences before
  the restored buffer becomes visible or interactive, preventing transient
  sticky headings, outline controls, diagnostics, pre-Vim input, and late
  line-number gutter shifts. The first shell frame also uses the saved sidebar
  width and an accurate **Starting Figaro…** status.
- Vertical wheel input over rendered code now scrolls an overflowing preview
  first, then resumes document scrolling when the preview reaches its top or
  bottom; a code block with only a horizontal scrollbar no longer traps the
  vertical gesture.
- Clean frontend dependency installs now use one portable local-package lock
  layout across supported npm versions instead of failing with a misleading
  package/lockfile mismatch.
- Pressing a rendered code block's native scrollbar no longer reveals the raw
  fence or moves the editor caret.

## [1.27.0] - 2026-08-27

### Added

- Ctrl/Cmd+N now creates and focuses a collision-safe Quick Note in Inbox;
  Ctrl/Cmd+Shift+N remains the daily-note command.
- A failed local `.drawio.svg` image in Markdown now offers an accessible
  **Create Draw.io diagram** action when absent and **Open Draw.io diagram**
  when an empty file already exists, without changing the note source.
- Standalone local Draw.io images now use a left-side `drawio` / `editor`
  guide stack for collapsing the preview or opening its editable diagram
  directly from the note.
- Vertical wheel input over the Calendar month grid now browses the previous
  or next month, with deliberate trackpad accumulation and native scrolling
  preserved for the selected-day details.
- Markdown selections now support conventional one-step-undo formatting
  shortcuts for Bold, Italic, Link, Strikethrough, and Inline Code.
- Markdown tables now have a themed grid editor opened from their left-side
  **editor** guide, with editable auto-growing cells, guarded row/column
  controls, local Undo/Redo, read-only Markdown inspection, and one-transaction
  Apply/Cancel behavior.
- Holding Shift while clicking or dragging across cells, or using
  Alt+Shift+Arrow, now selects a rectangular table range for Merge; Split
  restores the original cells while the editor stays open, and merged cells
  render consistently in live preview, PDF Preview, and generated PDFs.
- Spreadsheet paste and **Convert selection to table…** now recognize
  semicolon-separated CSV, including quoted semicolons and European decimal
  commas.

### Changed

- Rendered task checkboxes now expose the task and intended action to assistive
  technology, provide a 24px pointer target, and update Markdown identically
  from click or keyboard Space while retaining keyboard focus.
- Opening Settings now focuses its semantic page heading, and the Theme, Font,
  and Code Font pickers share one arrow/Home/End/Enter/Space/Escape/Tab
  combobox contract with announced selection state.
- Clicking a rendered Markdown table cell now reveals the source with the
  caret at the beginning of that exact cell's content instead of at a generic
  table boundary.
- Table structural commands now live in the dedicated table editor instead of
  changing the ordinary editor right-click menu. A normal cell click edits
  text without entering range-selection mode, while contextual disabled
  controls explain which selection or split is required.
- Table-editor controls now use labelled icons in two task-oriented rows;
  row and column insertion remain grouped by target, while the adjacent
  Delete Row and Delete Column actions use the theme's danger treatment.
- Automatic table paste now prioritizes Excel/LibreOffice HTML, explicit TSV,
  and explicit comma-or-semicolon CSV; untyped delimited text needs at least
  three consistently rectangular rows before Figaro converts it.
- A standalone Markdown `---` in the document body now creates an invisible
  page break in PDF Preview and generated PDFs; frontmatter, Setext headings,
  and the `***` / `___` thematic separators keep their existing meanings.
- Toggle Sidebar now uses Ctrl/Cmd+Shift+B, leaving conventional Ctrl/Cmd+B
  available for Markdown Bold.

### Fixed

- Real shifted key events now route Ctrl/Cmd+Shift+F to global search without
  opening in-document Find; Ctrl/Cmd+F remains local to the active file.
- Figaro Dark's dim secondary text now meets 4.5:1 contrast on its darker
  interactive surfaces, and the browser-development shell loads the real
  bundled theme palette and complete theme list for faithful visual checks.
- Creating a missing Draw.io image now activates its new blank diagram before
  refreshing the file tree, so a slow or stalled vault refresh cannot leave
  the Markdown action stuck on **Creating diagram…**. Closing the unchanged
  blank diagram now restores an **Open Draw.io diagram** action instead of the
  same permanent spinner, and returning after an SVG save restores the rendered
  diagram preview even if the original image request had already failed.
- Deleting a referenced Draw.io file from the file tree now immediately
  invalidates its cached buffer preview and restores the missing-file action.
- Invalid **Convert selection to table** input now leaves **Convert** visibly
  disabled with its validation message instead of showing the operating
  system's busy cursor.
- Closing the sidebar Calendar now mirrors its opening movement with a visible
  downward transition before the panel becomes hidden, while reduced-motion
  preferences retain their near-instant behavior.
- **Merge Notes** in the file-tree context menu is now enabled only when at
  least two Markdown notes are selected; an unrelated open note no longer
  makes the action available for a single selection.

## [1.26.0] - 2026-08-24

### Changed

- Figaro's development and test toolchain now uses Babel 8 and requires Node.js
  22.18+ on the 22.x line or Node.js 24.11+; Jest's internal Babel 7 syntax
  helpers remain isolated behind a clean local compatibility package.
- Live Markdown, print preview, and PDF generation now share a coordinated
  Markdown-It 15 renderer and matching plugin set while preserving the existing
  syntax and output contract.
- Unicode processing and PDF destination resolution now use the current
  `x/text` 0.41 and pdfcpu 0.15 dependency lines.
- The README now features a current Figaro Dark workspace showing connected
  title-bar tabs, the styled vault tree, activity and due-date Calendar states,
  live Markdown, document Outline, and split status bar.

### Fixed

- Calendar details now reserve enough room at normal window heights to show a
  due task and linked note above the fixed workspace tools, while longer result
  lists continue to scroll independently.

## [1.25.2] - 2026-08-24

### Changed

- Figaro Dark now uses a subtly brighter reading surface across the active tab,
  editor, gutter, and buffer status, making it easier to distinguish from the
  titlebar and file tree without adding a border.
- Rendered Markdown tables now use denser typography and spacing, allowing
  common tables to fit their source-height preview without unnecessary
  clipping while retaining full editor width.

### Fixed

- Clicking or dragging a rendered table's scrollbar, or scrolling over its
  cells, now keeps the preview rendered and the editor caret unchanged; cell
  clicks still reveal the table's Markdown source for editing.

## [1.25.1] - 2026-08-24

### Added

- Figaro help now includes a third **Shortcuts** topic covering global and
  editor commands, and unmodified F1 toggles the help surface from anywhere
  while returning focus to its invoker when closed.

### Changed

- Find and Replace now uses three stable compact bands for search/navigation,
  matching options, and replacement actions instead of wrapping controls into
  an unpredictable panel height.
- Standard editing now uses a thin theme-colored insertion caret; the
  contrasting block cursor is reserved for Vim Normal mode.
- Under tab-width pressure, document tabs now preserve the filename before
  yielding space from the muted parent path.

### Fixed

- Empty blockquotes now exit one quote level with a single Enter, matching the
  existing empty-list behavior while preserving nested quote levels.
- Opening a note from the file tree now reuses that activation's file snapshot
  instead of reading the same file twice.
- Missing-image loading and error states now use semantic theme colors and a
  stable one-source-line footprint, so revealing their Markdown does not move
  adjacent content.
- Icon-only shell controls now expose explicit assistive names for sidebar,
  window, and details-pane actions.

## [1.25.0] - 2026-08-23

### Added

- Added the **Figaro CRT Phosphor** theme with an accessible phosphor palette,
  locally bundled monospace typography, a subtle vignette and screen
  perspective, plus one faint scan-line pass about every five minutes that is
  disabled by reduced-motion preferences.

### Changed

- The due-date picker opened after a tagged-line Space now mirrors the sidebar
  Calendar: Today starts selected, the operating-system locale controls weekday
  order and weekends, and the same live note-intensity fills, due outlines,
  theme colors, and activity tooltips appear in both calendars.
- Pressing Space after any valid standalone Kanban hashtag now offers **Add due
  date…**, **Due today**, and **Due tomorrow** for that tagged line, including
  prose and unsaved custom columns; `#done` and already dated lines stay quiet.
- The title-bar `?` help now separates supported **Markdown** syntax from
  Figaro-specific **Macros**. Relative-date shortcuts, Calendar date links,
  Kanban system/custom hashtags, semantic task due dates, and their completion
  actions now live together in the keyboard-accessible Macros topic. The help
  surface is also wider and taller, with stable geometry when switching topics.
- Vertical wheel navigation over document tabs and the new
  Ctrl+PageUp/PageDown buffer shortcuts now stop at the first and last open tab
  instead of wrapping around.
- Document tabs now use the approved connected rounded design-system variant
  inside the title bar, aligned to the live sidebar edge through collapse and
  resize while preserving overflow controls, reordering, and native window
  dragging.
- Figaro Dark and Figaro Light now use flat connected workspace surfaces:
  titlebar and file tree share one color while active tab and editor share
  another; incidental sidebar and tab borders are removed, and the few
  remaining tools/status separators are deliberately subtle.
- The footer now has a file-tree-width application-status region for startup
  progress, activity, messages, and Undo, plus a remaining buffer-status region
  for editor telemetry and file actions. Both follow sidebar resize/collapse;
  every Figaro theme continues its file-tree palette into the application
  region, while Dark and Light continue the editor color into the buffer region.

### Fixed

- Newly opened Markdown buffers with complete Properties now place the cursor
  on the first body line instead of on the frontmatter card; remembered cursor
  selections and explicit line targets still take precedence.
- Overflowing tab rails now preserve their horizontal offset while measuring
  the all-tabs control, keeping short and crowded rails consistently flush with
  the buffer at their leading edge.
- Bordered themes now paint the file-tree rail and leading tab outline on one
  shared boundary pixel instead of adjacent lines; CRT Phosphor also drops its
  redundant inset sidebar rule while retaining the outer glow.
- Title-bar divider ownership now remains stable through startup and final-tab
  closure, eliminating empty-rail and right-controls kinks; themes that expose
  the divider keep it continuous and let the selected tab cover only its own
  segment.
- Figaro Dark and Figaro Light no longer show a differently colored CodeMirror
  gutter strip between the file tree and editor; the gutter now continues the
  native reading surface.
- Calendar now selects Today on its first opening in each app session and
  restores the last day selected when reopened during that session, without
  carrying a stale selection into the next launch.

## [1.24.1] - 2026-08-21

### Changed

- Calendar and Kanban now show immediate theme-aware shimmer skeletons while
  uncached month or board data loads, with stable view-shaped placeholders and
  a static reduced-motion fallback instead of an apparently empty surface.

## [1.24.0] - 2026-08-21

### Added

- Common text, PDF, image, code, data, archive, media, shell, and Draw.io files
  now receive semantic file-tree icons, with a generic fallback and preserved
  custom-icon overrides.
- Cut file-tree entries now show an accessible scissors marker until Paste,
  replacement by Copy, or Escape cancellation; partial failures retain the
  marker only on unresolved sources.

### Changed

- Raw Text Preview now follows the active editor's matching source position
  with lightly coalesced parallel scrolling and provides a **Copy to
  Clipboard** action for the complete current Markdown snapshot.
- Tooltips now use one theme-aware design-system surface throughout Figaro,
  including document-outline hints, dynamically mounted controls, Calendar
  activity, managed-file guidance, and Markdown link previews. They appear on
  hover or keyboard focus, stay inside the viewport, and dismiss with Escape.
- Calendar now follows the operating-system locale's first weekday and weekend
  rules, keeps ordinary weekdays legible, shades distinct-note activity through
  five theme-derived intensity levels, and gives due days a theme-danger outline
  with every due title available on hover or keyboard focus. Public holidays
  are intentionally not guessed or requested.
- Calendar now uses one full theme-accent surface that moves from Today to a
  selected note/link/due day and restores the previous day's activity intensity,
  without a persistent accent border. It keeps the month grid stationary while
  browsing details and reflects accepted date shortcuts from unsaved Markdown
  immediately. Daily-note counts and selected-day rows now agree.
- The file tree now uses one selected surface for both single and multiple
  operation targets. Active buffers retain non-visual current-page semantics
  without a competing background, while managed-only files use normal opacity,
  keep the current buffer open on ordinary selection, and explain through a
  themed hover/focus tooltip that double-click opens them in the operating
  system's default application. Their context-menu action is now **Open** and
  performs the same safe native handoff.
- File-tree Ctrl/Cmd multi-selection now accepts any internal file or folder,
  and Cut/Copy/Paste transfers the complete selected set with safe batch
  validation and retryable partial-failure handling.
- Space now toggles the focused internal file-tree row's operation selection
  without opening it; Enter remains the activation key.

## [1.23.2] - 2026-08-17

### Fixed

- Mermaid live previews now reuse cached SVG output and defer first-time diagram
  renders until scrolling is quiet, reducing pauses when navigating through
  long rendered notes.

## [1.23.1] - 2026-08-17

### Fixed

- Long Markdown documents now keep the selected source line visible when
  keyboard navigation crosses rendered blocks. Normal and Vim vertical motion
  applies a post-paint physical viewport correction plus a CodeMirror
  remeasure, so down/up/down, Page Up, and Page Down no longer leave stale text
  gaps that only mouse scrolling can repair.

## [1.23.0] - 2026-08-17

### Changed

- Markdown tables now use CodeMirror's GFM syntax tree plus a read-only,
  source-preserving preview instead of a nested table editor. Entering a table
  reveals the exact Markdown, while live preview and PDF output share GFM
  formatting and Figaro's `<br>` and `^` table conventions.

### Fixed

- Live table previews, PDF Preview, and generated PDFs now turn portable `<br>`
  cell markers into real line breaks and support anchored `^` data cells as
  vertical row spans without changing the saved Markdown.

## [1.22.0] - 2026-08-16

### Changed

- Startup now restores the last confirmed appearance and active note before
  full-vault indexing begins. Inactive tabs remain metadata-only, the file tree
  loads alongside the index, and compact bottom-left progress stays visible
  while the remaining eager workspace data warms in the background.

### Fixed

- Opening Figaro or an associated Markdown file while Figaro is already
  running now restores and focuses the existing window, forwarding the file to
  its normal Import/Keep outside flow instead of opening another instance.

## [1.21.1] - 2026-08-15

### Fixed

- Undo and redo now stay inside their open file buffer across tab switches,
  instead of allowing Undo to restore another file's complete contents; an
  externally changed buffer safely starts with fresh history.
- Pasting a URL over a Vim Visual selection now creates the expected Markdown
  link through both `p`/`P` and the editor's Paste menu.
- Startup now applies the saved theme before vault discovery begins or its
  loading card appears, and the progress track renders at its full height.

## [1.21.0] - 2026-08-14

### Added

- Smart Paste now converts genuinely rich clipboard content into portable
  Markdown, including conservative repairs for common AI-chat code and math
  structure, while preserving literal, internal, image, URL, and table paste
  behavior; Ctrl/Cmd+Shift+V remains an exact plain-text bypass.

### Changed

- Interactive tables now place a compact **delete** action beneath their
  left-side **table** helper, using destructive color only on hover or focus;
  when that rail cannot fit beside the editor, the same action moves above the
  table instead of overlapping the sidebar or grid.

## [1.20.1] - 2026-08-14

### Fixed

- Release and CI builds now require patched Go 1.26.6 or newer, preventing
  binaries from being built with reachable standard-library vulnerabilities.

## [1.20.0] - 2026-08-14

### Added

- Ctrl/Cmd+mouse-wheel over the editor now changes text scale only for the
  current open buffer. A compact status-bar **Scale** button shows that value
  and resets it to the permanent **Default Text Size** from Settings.
- Large vaults now show an immediate **Loading vault** workspace with live
  indexed-note counts and determinate progress until the initial vault is ready.
- Global note search now supports natural multi-word queries, prefix and
  conservative typo matching, accent-insensitive terms, relevance-ranked
  best-match excerpts, and low-result **Did you mean…?** suggestions.

### Changed

- Editor text scaling now keeps a constant line-height ratio, avoiding the
  previous double increase in vertical spacing above the 100% default.
- A new global **Tab Size** setting uses a `− number +` control from 2–8
  spaces (4 by default) and now keeps Tab/Shift+Tab, Vim indentation, code
  files and fences, Mermaid source, tables, and raw-source display consistent.
- Rendered Mermaid/Vega diagrams, fenced code, display math, and Markdown
  tables now keep their Markdown source height in the editor, preventing the
  surrounding note from jumping when source is revealed. Oversized graphics
  fit down, while code and tables remain readable through contained scrolling.
- Markdown/Wikilink completion now reuses global search relevance with stronger
  title and path weighting, so partial and misspelled targets rank consistently.
- The experimental Projects workspace, its project/task metadata model, and
  its Board, Table, and Gantt surfaces have been removed. Existing Markdown
  files remain ordinary vault content and are not modified or deleted.
- Obsolete frontend helpers and styles, redundant PDF and watcher wrappers,
  stale test bindings, an unused Babel runtime, and a redundant production
  Playwright declaration are no longer carried after their callers were removed.
- Mermaid's **editor** action now sits directly beneath the left-side
  **mermaid** fold helper, keeping both controls outside the centered writing
  column and returning the full block width to the diagram.
- Footnote references now navigate to their definitions and back; clicking an
  unresolved reference creates its definition after the current paragraph and
  places the cursor in its empty body.

### Fixed

- Clicking the global-search **Titles**, **Recent**, or **Aa** filter now reruns
  the query and resizes the existing open result list instead of closing it.
- Global search paths, excerpts, line/count details, and highlighted matches
  now retain readable text contrast across every bundled theme.
- The editor helper rail now keeps one editor-sized monospace control stack
  aligned to the writing column. Folding a heading no longer shifts the note
  when a wider nested guide such as `mermaid` disappears.
- Mermaid controls no longer duplicate when a fence begins beside the
  zero-width **Add properties** widget at the start of a note.
- Home/document-start navigation and Vim `gg` now keep the frontmatter
  Properties card rendered; only deliberate Arrow Up or Vim `k` entry reveals
  its raw YAML automatically.
- Native builds can regenerate the CodeMirror color helper without restoring
  an otherwise-unused production Babel runtime.
- Expanding a folded block at the end of a document now keeps its guide under
  the pointer after the restored preview completes CodeMirror measurement.
- Clicking the left-side `mermaid` helper now collapses an already-rendered
  diagram into a native fold row, and expanding restores its live preview.
- **Delete table** occupies a clear right-side lane when space allows and moves
  above its table at narrow widths.

## [1.19.0] - 2026-08-13

### Added

- Revealed Mermaid fences now show debounced syntax-error squiggles and hover
  explanations directly in the Markdown editor.

## [1.18.1] - 2026-08-13

### Fixed

- Updated the PDF dependency chain to a patched WebP decoder, resolving the
  reachable GO-2026-5061 dependency-audit finding.
- Failed browser checks now retain Playwright reports, traces, screenshots,
  and test attachments in both CI and release verification for 14 days.
- The Mermaid Editor now keeps its inherited Vim mode and cursor styling after
  live syntax diagnostics update the temporary CodeMirror document.

## [1.18.0] - 2026-08-13

### Added

- Mermaid blocks now expose a right-side **Mermaid Editor** with all 32 chart
  types and 76 version-matched Live Editor templates, an editable source pane,
  live SVG preview, inline syntax diagnostics, last-known-good error recovery,
  and atomic, undoable Apply or non-destructive Cancel.
- Mermaid Editor previews now fit oversized diagrams to the available pane and
  support pointer-centered wheel zoom, drag panning, arrow-key panning, and
  keyboard zoom/reset controls while repainting SVGs sharply at each scale.

### Changed

- The Mermaid Editor now uses compact, left-aligned **Diagram** and **Template**
  pickers with a tighter 4 px gap. Empty, whitespace-only, or template-backed
  blocks preview each selection immediately, while existing or manually edited
  source requires an explicit **Replace with template**.

### Fixed

- The Mermaid Editor now inherits Vim and visual-row navigation from the main
  editor, and its right action gutter no longer paints stray full-height bars.
- The disabled **Replace with template** action now uses an ordinary cursor
  instead of incorrectly suggesting that background work is in progress.
- The Mermaid preview's empty-state notice now disappears permanently after
  the first successful SVG render.
- Opening or closing Document Outline at narrow widths now keeps each Mermaid
  Editor action attached to its diagram without covering it throughout the pane
  animation; extremely narrow writing areas reserve a compact action row above
  the diagram until side-by-side space returns.

## [1.17.0] - 2026-08-12

### Added

- PDF Properties now offers opt-in physical page numbers and matching table-of-contents
  destination numbers through `page-numbers: true`; cover pages remain visually
  unnumbered, ordinary exports remain single-pass, and **Upgrade copy** migrates
  existing print CSS into a separate version-2 starter without overwriting it.

### Changed

- Settings now packs its existing cards into two intrinsic-height groups on
  wide windows and one logical stack on narrower windows, eliminating the
  stretched Appearance and PDF boxes while retaining every setting's keyboard
  order and immediate visibility.

### Fixed

- Markdown and PDF Preview scrolling now follows source-line anchors, retaining
  its smooth coalesced updates while avoiding accumulated drift around tall code
  blocks, tables, diagrams, and other differently sized rendered content.

## [1.16.0] - 2026-08-12

### Added

- File-tree **Cut**, **Copy**, and **Paste** now provide a conventional
  keyboard and context-menu move workflow, with subtle shortcut hints and the
  same collision, dirty-tab, link-rewrite, and delayed-activity protections as
  drag/drop.
- Successful file-tree deletion now offers a ten-second status-bar **Undo**;
  **Settings → Vault care → Recently deleted** keeps every recovery record
  available afterward and restores its exact local Git snapshot without
  replacing an occupied path.
- File-tree copy/import, move/merge, rename, and delete operations now mark the
  tree busy immediately and show a status-bar spinner only when work lasts at
  least one second; overlapping operations and reduced-motion preferences are
  handled without flashing or stale activity.
- Pressing **F2** on a focused vault file or folder now opens the existing safe
  rename workflow.

### Changed

- The file tree now uses one selected-document state that follows the active
  tab. Keyboard focus and Ctrl/Cmd multi-selection remain distinct, clean
  background tabs no longer add visual dots, and unsaved buffers use the only
  secondary file marker.
- The file-tree context menu is shorter: Raw Text and PDF preview remain in the
  editor context menu and Properties, while the tree menu prioritizes file
  operations and shows shortcuts for Cut, Copy, Paste, Rename, and Delete.

### Fixed

- Backlink and committed-change counts are now real keyboard-operable buttons
  without changing their link-like appearance or pointer cursor, and History
  versions form an arrow-navigable selection list.
- The Markdown cheatsheet now opens reliably from a `?` help button immediately
  left of Settings; while closed, its controls no longer remain in the Tab
  order.
- Copying a file or folder in a large vault now retains the warm search,
  planning, relationship, and file-tree projections, indexes only the copied
  subtree, and suppresses the duplicate native-watcher refresh. Unobserved
  external Markdown changes still select the complete rebuild fallback.

## [1.15.1] - 2026-08-12

### Changed

- Updated the bundled KaTeX runtime to 0.18.4, the Markdown-It footnote plugin
  to 1.0.2, and the filesystem, Unicode, and platform Go modules to their
  current compatible releases while retaining Markdown-It 14 compatibility.

## [1.15.0] - 2026-08-12

### Added

- Added a deterministic, opt-in 10,000-document stress fixture, backend/browser
  performance profiles, and differential correctness oracles for testing huge
  vault optimizations without committing generated notes or silently losing
  filesystem, index, Git-status, relationship, or keyboard behavior.
- Vertical mouse-wheel input over the document tab rail now cycles through
  open tabs in either direction and wraps at the ends; horizontal and modified
  wheel gestures retain their native behavior.

### Changed

- Large searches now keep only a bounded result window in the DOM, reducing a
  10,000-note search from seconds to about 100 ms in the reference profile
  while preserving mouse, keyboard, and assistive-technology reachability.
- Large Kanban columns now mount bounded card windows and reconcile saved order
  in linear time, reducing the 10,000-card reference render from about two
  seconds to about 120 ms while preserving keyboard moves and drag/drop.
- Large expanded file trees now mount a bounded row window, reducing the
  21,630-row reference render from roughly 2.5 seconds to about 130 ms while
  preserving hierarchy, keyboard navigation, context menus, and activation.
- Large backlink collections now mount a bounded card window, reducing the
  10,000-relationship reference render from over one second to about 100 ms
  while preserving complete counts, keyboard reachability, and source opening.
- Cold vault indexing now uses compact sorted search postings and shares
  immutable text representations for identical notes, cutting the reference
  10,000-note build from roughly two seconds to roughly one second with
  substantially lower retained memory.
- Large file and directory moves now validate and reuse the warm vault index
  for link-rewrite candidates and moved projections, cutting the reference
  subtree move from more than two seconds to well below one second while retaining a
  complete-scan fallback for unobserved external changes.
- Active-note Git status now compares only that path across HEAD, the index,
  and its root-scoped worktree state, reducing the reference 10,000-file check
  from over one second to well below one millisecond without conflating other
  files or changing tracked, staged, ignored, or untracked results.
- File-tree refreshes now reuse an immutable metadata snapshot and remap known
  creates and moves in memory, reducing the warm reference refresh for 10,000
  documents from hundreds of milliseconds to about 16 ms. Generated PDF/CSS
  files and external content timestamps remain coherent, while broad or
  ambiguous changes retain the complete root-scoped scan fallback.

## [1.14.0] - 2026-08-11

### Added

- Interactive Markdown tables now include a direct **Delete table** action
  that removes the complete table as one undoable edit.
- Kanban cards are now keyboard-operable: Tab moves through cards across
  columns, Up/Down persist vertical order, and Left/Right move a task to the
  adjacent hashtag column.

### Changed

- Release preparation now uses Keep a Changelog headings and comparison links,
  validates the exact version section, and publishes its curated categories as
  the GitHub release notes instead of inferring them from commit history.
- Sticky heading titles now use the editor's normal text size instead of a
  smaller fixed UI size.
- Markdown block guides now align with the top of their heading, fenced-code,
  or table element and keep the clicked guide at the same screen position
  while collapsing or expanding, including at the end of a note.
- Long document tabs now preserve both ends of the filename and show their
  parent vault path; the All tabs menu also shows the full path context.
- The active document now leads the browser and native window title, for
  example `Project brief.md — Figaro`; Home uses `Figaro`.

### Fixed

- Sticky heading ancestors now appear separately as their source rows reach
  the visible editor edge instead of arriving late in virtual-viewport batches.
- Search now exposes its active result to assistive technology, keeps focus in
  the field when dismissed, gives metadata accessible contrast, and preserves
  the distinguishing tail of very deep parent paths instead of reducing
  repeated filenames to identical locations.
- File-tree, document-tab, and editor context menus now expose menu semantics
  and support Shift+F10/Menu, Up/Down, Home/End, Escape, and focus restoration.
- The file tree now places keyboard focus on one real row: Tab enters the
  current item, arrows traverse or expand/collapse its hierarchy, Home/End
  reach the boundaries, and Enter/Space activates it.
- Repeated Left/Right arrow presses now continue across document tabs instead
  of moving focus into the editor after the first switch.
- Failed saves now retain the dirty buffer and announce the concrete failure
  cause through the live status bar.
- The status bar now remains one fixed-height row at narrow window widths and
  hides lower-priority details instead of wrapping or overflowing vertically.
- Long-running file-tree moves now announce the item being moved and ignore
  duplicate drag attempts until the first move finishes.
- Dragging a document tab beyond the tab rail no longer selects text in the
  file tree or other workspace regions beneath the pointer.
- Linux PDF export now discovers supported Chromium-family Snap commands under
  `/snap/bin` and uses a Snap-visible workspace so confined browsers can start
  and read the document being exported.
- Fenced code now keeps its language-aware syntax colors in PDF Preview and
  generated PDFs instead of exporting as uniformly colored source text.
- The document-outline launcher now stays beneath the complete sticky-heading
  hierarchy instead of overlapping it.
- Fenced-code and table guides now visibly collapse their live-rendered
  widgets into a single native fold row and restore them without changing the
  Markdown source.
- Same-document Markdown fragment links such as `[Jump](#section)` now move to
  the matching heading from rendered or raw source instead of opening Kanban
  or offering to create a note.
- The main editor now exposes its document name to assistive technology, and a
  closed right pane no longer leaves its invisible Close button in the Tab order.
- Small Home instructions now meet text-contrast requirements in both native
  Figaro themes.
- One Enter now exits an empty second Markdown list item.
- Pasting a URL over selected prose now creates a Markdown link without losing
  the label, including selections made in Vim Visual mode.

## 1.13.1 - 2026-08-11

### Changed

- Markdown block guides now use the editor's normal text size and appear only
  for headings, fenced code blocks, and tables. Typed fences show their
  language, such as `yaml`, while untyped fences use `code`.
- Sticky heading hierarchies now span the full editor width as a flat strip
  instead of appearing as a floating card.

## 1.13.0 - 2026-08-10

### Added

- Markdown notes now keep the complete active heading hierarchy at the top of
  the editor and offer a compact top-right launcher for a typed, nested document
  outline in the right pane.
- Settings now persist independent, enabled-by-default controls for sticky
  headings, Markdown block guides and folding, and the document outline.

### Changed

- Markdown fold arrows are replaced by quiet typed guides such as `h1`,
  `list`, `raw`, and `mermaid`; activating a guide collapses its block or
  complete nested heading section without changing source. Source-code fold
  arrows remain unchanged.
- **Preview Markdown** is now **Preview Raw Text** and shows the exact,
  selectable Markdown source—including frontmatter and unrendered HTML—in the
  right pane.

### Fixed

- Windows keyboard input now uses Wails v2.14 with a pinned native-host fix and
  is left to WebView2 and CodeMirror instead of remapping Spanish physical keys
  or synthesizing dead-key output, so ordinary backticks stay single and
  AltGr+4 can compose tilded characters normally.

## 1.12.2 - 2026-08-10

### Fixed

- Updated vulnerable build/test dependencies and now rejects oversized or
  YAML ordered-map Mermaid input before the vendored parser runs, preventing
  crafted diagrams from exhausting the editor or PDF renderer.
- Windows Vim Insert mode now deduplicates delayed backtick composition at
  CodeMirror's actual DOM-change boundary, including when WebView2 omits the
  `InputEvent` text, so three physical inputs produce one Markdown code fence.

## 1.12.1 - 2026-08-08

### Fixed

- Windows Vim Insert mode now accepts WebView2's native Spanish-layout
  backtick composition, falls back when no text arrives, and repairs delayed
  composition duplicates so each resolved key inserts exactly one backtick.

## 1.12.0 - 2026-08-07

### Added

- Settings now offers an optional editor breadcrumb that shows the active
  note's vault-relative path. It is disabled by default and hides for workspace
  views and files kept outside the vault.
- Markdown `#` headings now have compact fold controls that collapse their
  complete nested section without changing the note's source or rendered
  output.

### Changed

- Document tabs now use a compact, contiguous rail with quiet inactive states,
  always-available close controls, and a clear accent along the active tab's
  top edge.
- The Properties panel now focuses on document metadata and layout settings;
  Markdown and PDF preview commands remain available from context menus.

### Fixed

- Dragging a document tab now reorders it reliably in packaged desktop
  webviews without selecting its title text or depending on inconsistent
  native HTML drag events.
- Windows Vim Insert mode now inserts one backtick from Spanish-layout dead-key
  input instead of duplicating it when WebView2 also sends delayed text.
- Up/Down and Vim visual-row movement now recover when a stale browser height
  map reports no movement, skips lines, or returns a backwards position at a
  document edge, instead of leaving the cursor stuck or wrapping around.
- Vim Visual mode now keeps its selection active and reveals fenced code source
  when `j` or `k` crosses a rendered block, even when normal rendered-block
  entry is disabled.
- Vim `p` and `P` now use text from the operating-system clipboard, synchronize
  ordinary Vim yanks and deletes back to it, and fall back to the unnamed Vim
  register whenever clipboard access is empty or unavailable.

## 1.11.1 - 2026-08-06

### Added

- Link autocomplete now offers to create a valid new note beside the current
  note when no exact same-folder target exists, then inserts the configured
  Markdown-link or Wikilink syntax without interrupting writing.

### Changed

- Spellcheck settings now explain vault-wide and per-note behavior in a compact,
  two-row information panel instead of one long paragraph.

### Fixed

- Calendar now opens to its intended height in large vaults instead of being
  squeezed by a long file tree, while both the tree and date results remain
  independently scrollable.
- Calendar empty-date guidance now uses the same compact, muted typography as
  the rest of the monthly panel.
- Bare bracket labels such as `[a link]` no longer look clickable when they
  have no reference definition; defined Markdown references remain navigable.

## 1.11.0 - 2026-08-05

### Added

- Typing a standalone hashtag now suggests saved Kanban columns in ordinary
  Markdown prose. On an unfinished checkbox task without a due date, an exact
  tag also offers the shared date picker plus Today and Tomorrow shortcuts.
- Creating or renaming a Markdown note now warns when the same folder already
  contains a name that differs only by spacing, punctuation, or capitalization,
  offering to open the existing note before an explicit create/rename-anyway
  choice.
- Vault health now separates ordinary filenames repeated across folders from
  possible duplicate notes. Cross-folder name variants are suggested only when
  their note content also strongly overlaps, and both notes open for comparison.
- Activating a missing Markdown link now offers to use a similarly named note
  from the same folder. That choice updates only the link destination, preserves
  its visible label, verifies the source and target before editing, and opens the
  existing note; creating the variant remains an explicit alternative.

### Changed

- Kanban column color controls now replace their neutral palette icon with a
  small swatch of the selected color, making the current choice visible in the
  board header.
- File-tree deletion now clearly warns that items bypass the system Trash,
  saves affected open files, and records their current contents in local Git
  history before removal; a save or archive failure leaves the item untouched.

## 1.10.2 - 2026-08-04

### Changed

- Reworked the project README into an application-focused overview with a
  current screenshot, moving development, testing, build, and release guidance
  into the contributor guide.

## 1.10.1 - 2026-08-04

### Added

- The Markdown cheatsheet now shows the portable Markdown syntax for assigning
  a due date to a Kanban task.

### Changed

- Spellcheck settings now use one Language picker with a **None** option that
  disables checking across every note, while retaining the last selected
  dictionary for later re-enabling.
- **Create today’s note** now creates the dated note inside the real `Inbox`
  folder, creating that folder when needed while continuing to open existing
  root daily notes.

### Fixed

- Properties picker options that extend beyond the expanded card now remain
  interactive instead of focusing or moving the cursor in the note beneath.

## 1.10.0 - 2026-07-31

### Added

- Kanban tasks can store a due date as a portable Markdown link, set or clear
  it from a themed keyboard-accessible calendar, and surface due work in
  Kanban, Today, and Calendar without a separate task database.

### Changed

- The workspace overview is now a Today dashboard with a safe open-or-create
  daily-note action, quick capture, Inbox items, unfinished tasks, pinned
  files and folders, recent notes, and a stable daily rediscovery suggestion.
- Unfinished tasks due today now give the persistent Kanban control a warning
  treatment and in-app count; Today also calls out due and overdue work, with
  no operating-system or background notifications.

## 1.9.0 - 2026-07-31

### Added

- Files and folders can now be pinned ahead of their unpinned siblings from the
  file-tree context menu, with a right-edge marker; a top-level `Inbox` starts
  pinned when present and can be explicitly unpinned.

### Changed

- Opening an external Markdown document now asks whether to import it before
  opening. Keeping it outside the vault adds a temporary root shortcut with a
  distinct icon; the existing Delete menu position becomes **Remove from file
  tree**, and removal never deletes or modifies the original file. Native
  file-tree drops now confirm the destination before copying, and external tabs
  become active only after their original content has loaded.
- Offline spellcheck is now disabled by default for new and missing settings.
- Notes without frontmatter now create the default properties and immediately
  show the rendered Properties panel. One stable, rotating disclosure arrow
  expands and collapses the panel, while cursor navigation into frontmatter
  still reveals the raw YAML.

### Fixed

- Vertical editor navigation and scrolling now stop symmetrically at the first
  and last document boundaries instead of a further downward move wrapping to
  the top.

## 1.8.1 - 2026-07-28

### Fixed

- Clean source checkouts now include the design-system catalogue's 32px brand
  icon, so its direct-file view and release verification do not depend on a
  previously generated local asset.

## 1.8.0 - 2026-07-28

### Added

- Settings now includes an About card showing the packaged Figaro version.
- Added a searchable design-system catalogue that displays Figaro's shared UI
  primitives, intentional feature variants, states, production selectors, and
  computed tokens across every bundled theme.

### Changed

- The Go desktop application now lives in a capability-oriented
  `internal/desktop` package, leaving the repository root as a small executable
  and embedded-asset boundary without changing Figaro workflows.
- Figaro's former monolithic application stylesheet is now an eagerly loaded,
  responsibility-based CSS stack shared with the design-system catalogue.
  Every bundled theme is a token-only override backed by a tested palette and
  art-direction contract, making theme changes consistent across components.
- Pickers, steppers, compact and icon actions, badges, menu presentation,
  fields, and notices now share tokenized production primitives, giving their
  themed interaction states one consistent implementation while preserving
  feature-specific behavior and layout.
- Figaro and its design-system catalogue now load one canonical approved
  component stylesheet; remaining Home, search, Kanban, Properties, Settings,
  and cheatsheet controls use those shared primitives instead of parallel
  presentation rules.

### Fixed

- Newly opened, selected, restored, and pinned tabs now remain fully visible in
  the horizontal tab rail. The **All tabs** menu appears only for real overflow,
  while themed edge fades show where additional tabs remain.
- Settings pickers now retain their themed focus ring while open, including
  themes that customize the Settings control surface.
- The design-system catalogue's custom-picker specimen now shows its compact
  chevron instead of an oversized black triangle.
- Design-system select-only comboboxes now use Figaro's production themed
  listbox, so their open menus follow the active theme instead of the host
  toolkit's native popup styling.
- Font-size and text-width steppers now use one continuous background across
  their minus button, current value, and plus button.
- The local catalogue and browser-test server now disables asset caching, so a
  normal reload shows current component-style changes during review.
- The design-system catalogue now loads its CSS, themes, fonts, icons, search,
  and interactive controls when `index.html` is opened directly from a file
  explorer, without requiring the local development server.

## 1.7.0 - 2026-07-25

### Changed

- Bundled editor features, language parsers, and diagram engines now initialize
  during application startup, avoiding first-use loading pauses while working.
- The Markdown cheatsheet now shows the full quoted syntax for the supported
  Note, Warning, Info, Tip, Danger, and Example admonitions.

### Fixed

- Wrapped blockquotes now keep continuation rows aligned beneath the quoted
  body in both editing and live-preview states.

## 1.6.5 - 2026-07-25

### Fixed

- Updated development-only lint and test dependencies to remove the
  `brace-expansion` denial-of-service advisory from Figaro's install audit.

## 1.6.4 - 2026-07-25

### Fixed

- Vim Normal mode in the main editor now uses each theme's block-cursor and
  cursor-text colors instead of the Vim adapter's fixed red fallback, including
  after stepping out of an interactive Markdown table.
- Vim Visual mode now remains active while moving between interactive Markdown
  table cells. In both Normal and Visual modes, `:` commands and `/` searches
  open in the document editor, so they cannot add table rows or text; searches
  cover the whole note and cancellation returns to the originating cell,
  including on WebKitGTK's legacy text-input event path.
- In Normal mode, Vim `h` and `l` now move within the active interactive table
  cell and stop at its first or final character. Visual mode retains cell-to-
  cell movement without wrapping or creating rows at table edges.
- Vim Insert mode now keeps its line caret visible at the active editing
  position inside interactive Markdown table cells.
- Interactive Markdown table cells now keep Normal and Replace cursors visible
  and report the focused nested Vim mode in the status bar.
- Vim `?` now searches backward across the whole note from a table cell, with
  the same non-mutating prompt and cancellation behavior as `/`.
- Vim and conventional undo/redo now use the document history inside table
  cells and return to the originating cell and cursor instead of jumping to
  another cell.

## 1.6.3 - 2026-07-24

### Added

- Vim users can opt into **Enter rendered blocks** so `j` and `k` reveal
  rendered Markdown source or enter the first and last table cells instead of
  skipping visual widgets.

### Fixed

- Interactive Markdown tables now show only the active cell's Vim caret rather
  than a second full-height cursor at the start of the cell.
- Vim Normal and Visual mode now use `h`, `j`, `k`, and `l` to move between
  interactive Markdown table cells.
- Vim `j` now leaves the bottom of an interactive table without appending an
  unexpected row.
- Opening and closing Settings now preserves each file's cursor selection, and
  current per-file selections are saved for the next launch.

## 1.6.2 - 2026-07-24

### Fixed

- PDF Preview now keeps a reader's newest scroll position when a preceding
  editor synchronization report is still settling.

## 1.6.1 - 2026-07-24

### Added

- Draw.io diagrams now show a themed, accessible loading indicator while the
  hosted editor opens instead of exposing a blank white buffer.

### Changed

- Draw.io follows Figaro's dark appearance while editing, while saved editable
  SVGs continue to use the light export theme for portable notes and PDFs.

### Fixed

- Windows Spanish dead keys now compose `ñ`, `ü`, and accented letters instead
  of inserting the accent immediately; Space emits the spacing accent and
  Backspace cancels it without deleting note text.

## 1.6.0 - 2026-07-24

### Added

- Added a live, themed **Markdown Preview** in the right pane, available from
  Markdown context menus and the Properties panel.
- Markdown links now suggest current-note heading fragments while typing a
  destination such as `[Jump](#heading)`.

### Fixed

- Vim Normal and Insert modes now work inside interactive Markdown table cells.
- Vim `:w`, `:q`, `:wq`, and `:x` commands are ready as soon as Vim mode is
  enabled.

## 1.5.1 - 2026-07-23

### Fixed

- Spellcheck no longer marks correctly spelled hyphenated compounds such as
  `faster-than-usual` as errors.

## 1.5.0 - 2026-07-23

### Added

- Added an enabled-by-default **Show Markdown lint** setting for turning local
  Markdown diagnostic markers on or off without changing note text.
- Added offline spellchecking with built-in English (US), English (UK), and
  Spanish dictionaries, a persistent global default, and per-note frontmatter
  overrides.
- Added conservative local spelling replacements to an editor right-click menu;
  every candidate is verified against the active dictionary, ambiguous words
  are withheld, and a chosen replacement remains undoable.
- Added a Chromium integration check that uses the real diagrams.net Save
  workflow when its hosted editor is reachable.
- Added an opt-in, metadata-only Draw.io protocol trace for development
  diagnosis; it never logs diagram contents.

### Changed

- Changed the spellcheck default-language selector to Figaro's themed,
  keyboard-accessible combobox.

### Fixed

- Wrapped bullet and numbered list items now keep continuation rows aligned
  beneath the item body in the editor.
- Draw.io saves now recover from an editor export error or a stalled export
  instead of leaving the diagram permanently in its Saving state.

## 1.4.1 - 2026-07-22

### Fixed

- Updated the development-only `brace-expansion` dependency to remove its
  high-severity denial-of-service advisory from Figaro's install audit.

## 1.4.0 - 2026-07-22

### Added

- Markdown notes now flag unclosed frontmatter or fenced code, skipped heading
  levels, and accidental trailing whitespace with local themed hover guidance
  and F8 diagnostic navigation.
- Vim users can enable persistent **Move by visual rows** to make `j`, `k`,
  and the Up/Down arrows follow wrapped display rows while retaining normal
  operator motions such as `dj`.

### Fixed

- Vim Insert mode now shows a high-contrast 4 px line caret instead of an
  opaque block that could hide the character at the insertion point.
- Markdown diagnostic hover cards now use the active Figaro theme surface
  instead of CodeMirror's white default, with readable editor-sized and padded
  diagnostic text and accent-coloured warning markers.

## 1.3.3 - 2026-07-21

### Added

- Opening a Markdown file through the desktop file association now shows an
  editable external tab that saves back to the original file and can be copied
  into the vault without overwriting an existing note.
- Dragging files or folders into an editor now lets you choose between inserting
  their paths or importing them into the vault; imported files open in a new
  active tab, while folder imports preserve their structure and keep the
  current buffer active without overwriting existing files.

## 1.3.2 - 2026-07-21

### Fixed

- Windows AltGr+4 now recognizes WebView2's `AltGraph` modifier and inserts
  `~` instead of the blank/dead character.

## 1.3.1 - 2026-07-21

### Fixed

- Closing Settings or Kanban tabs now returns you to the previously edited file tab
  instead of always jumping back to the first opened file.
- Windows AltGr+4 now inserts `~` in the editor instead of the blank/dead
  character seen on some Windows desktop webviews.

## 1.3.0 - 2026-07-18

### Changed

- Bump version number and generate binaries.
- `make release VERSION=vMAJOR.MINOR.PATCH` now includes current non-ignored
  worktree changes in its release commit instead of requiring manual cleanup,
  and rerunning the same version safely resumes a matching tagged release and
  its pushes without discarding work.
- `make release major`, `minor`, and `patch` now derive and publish the next
  stable version from the latest reachable release tag, with matching local-only
  commands and an explicit-version alternative.
- Release bumps now announce their selected tag and target version. Empty or
  malformed `Unreleased` changelog entries give clear repair steps instead of
  only a metadata error.
- Release verification now downloads Playwright's pinned Chromium without
  attempting to install operating-system dependencies or requesting a password.

## 1.4.0 - 2026-07-18

### Added

- A `make release VERSION=vMAJOR.MINOR.PATCH` command and matching
  `$prepare-figaro-release` Codex skill that verify the complete release suite,
  synchronize version metadata and the changelog, and create a local release
  commit and annotated tag before pushing `main` and that tag in order. A
  `make release-local` variant stops before publication, and the skill chooses
  publication only when explicitly asked.
- Persistent Kanban **Compact** and **Comfortable** card densities, a
  **Side by side / Stacked** column-flow choice in Settings, and a themed
  skeleton while a board is loading.
- A **Relationships** view that groups contextual backlinks with plain-text
  unlinked mentions; each mention can be linked safely in the selected
  Markdown or Wikilink style.
- A source-preserving **Compare to current** view beside each historical
  revision, with readable Markdown additions and removals before a restore.
- A read-only **Vault health** scan under Settings for missing vault-local
  links, orphaned common attachments, duplicate filenames, and unclosed YAML
  frontmatter, with findings that open their source notes.
- A heading-aware **Outline** control for Markdown notes. It opens a nested
  navigator in the right pane, follows the active section, and jumps directly
  to a selected heading.

### Changed

- Closing the final tab now leaves the centered workspace overview visible
  without creating or persisting a fake **Welcome** tab; legacy sessions are
  repaired automatically.
- Refreshed **Figaro Dark** and **Figaro Light** with a calmer fur-and-paper
  palette, framed navigation, raised reading surfaces, a deliberate collar-red
  accent, brass metadata, and matched semantic colors across both themes.
- The title bar no longer contains a workspace launcher, keeping its center
  clear for native window dragging.
- Active, open, and dirty file states now use a stronger marker, a quiet dot,
  and a low-noise local-history action. Clean files no longer expose Git
  status in the status bar; **Save to history** appears only when useful.
- File-tree and Kanban refreshes now preserve their current scroll position
  and the file tree retains keyboard focus during a structural refresh.
- Shared panel, layout, and control transitions now use a consistent 140–180
  ms timing range while retaining the reduced-motion path.
- Historical reverts now live beside the selected revision in the right-pane
  History list, commit the restored snapshot, and immediately show it as the
  latest committed version.
- The workspace overview now requests only its six unfinished Momentum cards, and Calendar reads
  pre-grouped month markers, avoiding full board payloads and all-date filters
  during ordinary navigation.
- Live PDF Preview now invalidates stale diagram and print-document work as
  soon as newer text arrives, then renders only the latest queued snapshot.
- Case-insensitive search and backlink lookups now use incrementally updated
  text and reverse-link projections, so repeated queries avoid rescanning
  unrelated notes while retaining substring, path, basename, and
  case-sensitive matching behavior.
- History now identifies versions by their date and **Latest committed** state
  instead of exposing internal Git commit hashes.
- **Auto-Commit** is now a simple on/off setting. When enabled, every
  successful save records only that file; interval and whole-vault commits are
  removed so one note's history cannot absorb another note's changes.

### Fixed

- History comparisons now span the available right-pane width without
  overlapping their controls, and collapse unchanged source into small context
  hunks around added and removed lines.
- Calendar refreshes now target the visible left-sidebar panel after a vault
  change, so an open Calendar reloads its current month correctly.
- Removed the unused legacy automation harness and its obsolete Welcome-note
  attribution.
- Saving or externally updating one Markdown note now changes only that note's
  Kanban, tag, and Calendar index contributions, keeping unrelated planning
  data in place in large vaults.
- Rapid typing now coalesces live-content notifications to the latest frame and
  updates editor word statistics shortly after typing settles, without risking
  unsaved tab content or delaying visible Kanban changes.
- Search, backlinks, Kanban, and Calendar now share one incremental vault
  index. Normal saves and external one-file edits refresh only that note, so
  navigating and typing in larger vaults stays responsive.
- Typing a Kanban hashtag now reprojects the open board directly from dirty
  editor buffers without backend calls, while collapsed folders mount their
  descendants only when opened.
- Large notes now keep live-preview decorations stable during ordinary cursor
  movement. Math, diagrams, frontmatter, links, and list widgets refresh only
  when their source or the visible/active editor region actually changes.
- Replaced the retired Python-era frontend compatibility layer with direct
  native Wails `App` bindings. Desktop controls, browser debugging, and
  frontend tests now use the same Go method names.
- Active and background file markers now update in place on mounted tree nodes
  during tab switches and dirty transitions, keeping large expanded trees
  responsive without changing collapsed-folder state.
- Figaro now projects its own saved note directly into Kanban and ignores the
  matching native watcher acknowledgement, avoiding a redundant complete-board
  reload while external Markdown edits still refresh normally.
- Vault indexing now derives tags, cards, dates, and backlinks in one document
  walk; broad search results send only a first-line preview plus the exact
  match count instead of every matching source line.
- Live PDF Preview now parses printable Markdown in a module worker before
  applying the latest document, with a safe in-thread fallback for desktop
  webviews that do not support module workers.

## 1.0.0 - 2026-07-17

### Added

- Theme-aware editor swatches and native color pickers for standalone CSS hex
  colors (`#RGB`, `#RGBA`, `#RRGGBB`, and `#RRGGBBAA`). Valid hex-shaped
  tokens take precedence over hashtags, while preview and PDF output preserve
  the original plain text.
- A persistent **Show line numbers** editor setting, disabled by default.
- A compact **Quick note** action above the file tree and in the collapsed
  sidebar rail that creates and opens collision-safe timestamped Markdown
  notes in a real `Inbox` folder, shown with a Mail icon by default.
- An active-file **Git clean / Uncommitted** status beside **Changes**. The
  highlighted state saves pending editor text and commits only that file when
  clicked, while preserving unrelated staged changes.
- An **On Save** auto-commit mode and a one-hour default interval. Manual and
  automatic saves can now immediately add the saved note to Git history.
- A non-destructive **Revert to this version** action in file history, with a
  confirmation that preserves the current contents as another Git revision.
- A PDF style reference from the preview toolbar showing the exact generated
  body HTML and its available classes and IDs for custom stylesheet authors.
- Tag-triggered GitHub releases for stable `vMAJOR.MINOR.PATCH` versions,
  publishing verified Linux amd64, Windows amd64, and universal macOS archives
  with generated release notes and SHA-256 checksums.
- Vault-wide **Links style** settings for conventional target-first Wikilinks
  or Markdown links, including preference-aware note autocomplete, safe
  existing-note conversion, open-buffer reloads, and matching editor, PDF
  preview, and export rendering.
- Interactive GFM Markdown tables powered by `codemirror-markdown-tables`,
  with `|`-triggered size completion, automatic CSV/TSV/spreadsheet paste,
  previewed selection conversion, formatting, row and column controls,
  keyboard cell navigation, cursor-safe movement, and matching rendering in
  PDF preview and export.
- Clipboard image paste for Markdown notes. Pasting a screenshot or supported
  raster image saves a collision-safe `image1`, `image2`, and so on beside the
  note, inserts portable relative Markdown, refreshes the file tree, and
  renders the image immediately in the editor, PDF preview, and export.
- Searchable Lucide icons and shared accent colors for individual files and
  folders. Appearance is stored with the vault, follows rename, move, copy,
  merge, and delete operations, and can be reset from the file-tree menu.
- Non-destructive directory drag/drop merging. When a same-named destination
  folder exists, Figaro now offers to merge recursively while retaining both
  directory trees and naming file collisions `name (copy).ext`,
  `name (copy 2).ext`, and so on.
- Figaro Light and Figaro Dark (the new default), two built-in themes derived
  from Figaro's warm ivory, black fur, and red badge palette.
- Live **PDF Preview** in the right sidebar for Markdown notes. It uses the
  same printable document structure as export, supports the selected
  frontmatter stylesheet, refreshes after Markdown or CSS edits, and exposes a
  **Generate PDF** action in the preview toolbar.
- A comprehensive bundled PDF starter stylesheet and in-app **Create starter**
  flow for note-local or shared print CSS.
- File-tree **Rename** actions for files and folders, including backlink
  rewriting, open-tab path updates, and refreshed rewritten links.
- Internal file-tree **Copy/Paste** for files and complete folders, including
  keyboard shortcuts, dirty-source persistence, link-aware copied Markdown,
  non-overwriting `copy` names, and actionable recursive-folder-copy refusal.
- Regression coverage for PDF styling, live preview, file creation, rename,
  session repair, and Linux desktop integration.
- `ARCHITECTURE.md`, a decision-oriented reference for non-obvious subsystem
  boundaries, including the PDF preview security model and message protocol.
- Machine-local desktop window-state persistence across Linux, macOS, and
  Windows. Figaro restores the last normal size and maximized state while
  deliberately centering every launch and never restoring minimized state or
  screen coordinates.

### Changed

- Figaro is now distributed under the GNU General Public License version 3 or
  later. Release archives include the license and changelog beside the app.
- Auto-save, auto-commit, and table-import dropdowns now use the same themed,
  keyboard-accessible combobox styling as the rest of Figaro.
- The editor's 100% text size is now ten percent smaller, while retaining the
  full Settings adjustment range around the new baseline.
- The file tree now gives background open notes a subtle marker distinct from
  the stronger active-note marker.
- The Markdown cheatsheet places Wikilinks directly after Markdown links and
  documents the complete `[[wikilink.md|wikilink]]` syntax.
- Updated the lint and test toolchain so clean npm installs no longer emit
  deprecated-package warnings, without changing application dependencies.
- The Links style setting now uses a fully themed, keyboard-accessible
  combobox instead of a platform-native dropdown.
- Kanban reflects hashtags from unsaved editor buffers without forcing a save,
  and keeps long cards compact while preserving their full text on hover.
- Calendar and Kanban now live in a fixed footer below the file tree. Calendar
  expands inline, Kanban and the title-bar Settings gear open, focus, or close
  their single workspace tabs with short entrance and exit transitions, and
  collapsing the sidebar leaves a 44px navigation rail.
- Widening PDF Preview now adds space around a centered paper surface instead
  of stretching its contents. The preview caps itself to the stylesheet's
  named, oriented, or explicit `@page size`, with A4 as the fallback.
- The frameless application window now has a theme-aware one-pixel highlight
  around all four rounded edges, with slightly stronger contrast along the top
  to make the custom window boundary feel more native without becoming a
  visible frame.
- All application dialogs now share a polished responsive shell, consistent
  icon and tone language, clearer action hierarchy, focus containment and
  restoration, reduced-motion support, and cross-theme contrast. Browser-style
  alerts have been replaced by in-app error messages.
- File and folder rename now uses a dedicated contextual dialog with the
  current location, file-stem selection, inline name validation, an unchanged
  state guard, and link-update guidance. Merge, overwrite, unsaved-change, PDF
  recovery, creation, and Kanban dialogs received the same UX pass.
- The PDF preview splitter can now use substantially more of the workspace
  while preserving a 320 px editor floor. When the editor becomes narrow its
  decorative horizontal padding contracts, then restores automatically.
- PDF preview/editor scroll synchronization pauses while the splitter moves
  and performs one editor-to-preview alignment after resize events settle,
  eliminating reflow-driven resize jitter without losing line-level sync.
- Manually selected PDF browsers now live in cross-platform machine-local
  settings instead of the vault. Existing vault preferences migrate once, and
  a browser is accepted only after its real isolated headless DevTools engine
  starts successfully.
- Figaro Dark now replaces Default Dark without changing saved `default`
  preferences; both Figaro themes received richer paper, fur, collar, and
  brass-inspired surface treatments.
- Rebuilt all packaged application icons from the cleaned Figaro badge asset,
  including Wails, webview, favicon, Windows, and desktop-shell sizes.
- Markdown context menus now offer **Preview PDF**; PDF generation remains an
  explicit action inside the preview pane.
- PDF preview now applies the selected stylesheet after its screen-only
  geometry, preserves relative scroll position across live refreshes, syncs
  scroll position with the active Markdown note, and keeps in-document
  fragment links inside the preview.
- PDF preview/editor scroll synchronization now coalesces rapid updates at a
  bounded cadence, preserving the final position without making the printable
  frame pay for a cross-frame update on every display refresh.
- Preview/editor scrolling now maps around generated cover and table-of-
  contents sections, keeping Markdown source positions aligned with the
  printable document body.
- Double-clicking the non-interactive area of the custom title bar now toggles
  native maximize/restore, matching normal desktop-window behavior.
- The Properties panel now names the PDF setting **Table of Contents** and
  keeps Properties/frontmatter controls on a stable single-line layout.
- New file creation starts with `Untitled.md` in the input. Names without an
  extension receive `.md`; explicitly entered extensions such as `.css` and
  `.js` are preserved.
- Linux desktop integration refreshes its launcher and icon assets on startup,
  and the native Wails window now uses Figaro's bundled icon.
- Settings now receive recoverable defaults at startup, while workspace state
  is normalized from the dedicated session file.
- PDF preview and export now render the six supported quoted callouts—Note,
  Warning, Info, Tip, Danger, and Example—with stable styling hooks and
  starter-stylesheet color controls.

### Fixed

- The active file's **Uncommitted** action now returns immediately after a new
  edit following an explicit commit, while keeping the tab's dirty marker in
  sync.
- Notes with no backlinks now return and display a normal empty result instead
  of emitting a misleading **Failed to load backlinks** error; genuine lookup
  and response failures remain visible in the logs.
- Linux startup and shutdown no longer query native window state before GTK
  realises the window or after teardown begins, avoiding GTK/GDK critical
  assertions in terminal output.
- Linux desktop launchers now reference a stable icon identity while Figaro
  continues refreshing content-versioned assets, restoring the Dash icon.
- Editor context menus now reposition above and to the left near viewport
  edges instead of being clipped off-screen.
- File and folder appearance dialogs now show the styled entry's name only
  once.
- Packaged desktop startup, including Linux under C/POSIX locales, once again
  connects to the vault and displays the file tree, Welcome workspace, note
  text, and interactive Calendar.
- Wikilink aliases now open their actual vault targets, and link-preview
  tooltips no longer intercept clicks.
- Rapid file-tab switching no longer saves the visible document into the wrong
  tab or lets a delayed document replacement overwrite the tab switched back
  to.
- Linux WebKitGTK screenshot paste now recovers image bytes when paste events
  omit the file or its MIME metadata, while ordinary text paste still falls
  through unchanged.
- Shift+Tab now moves backward through interactive Markdown table cells in
  WebKitGTK instead of moving focus out of the editor.
- The packaged WebKitGTK editor now initializes its lazily loaded indentation
  markers without a shorthand-assignment error that could leave the workspace
  controls visible but prevent notes from opening.
- Destructive confirmations now identify the exact consequence, use explicit
  labels, and focus Cancel first. Text-entry and merge dialogs no longer lose
  work from an accidental backdrop click, and every modal traps focus and
  returns it to the invoking control when closed.
- Chrome, Chromium, Edge, and Brave detection no longer relies on a separate
  `--headless --version` probe, whose launcher behavior could produce opaque
  Windows errors despite a valid executable. Validation now uses the same CDP
  startup as export, reports launch-stage output, and falls back to automatic
  discovery when a saved executable becomes unavailable.
- Chromium startup no longer forces `--disable-extensions`; the isolated
  temporary profile provides separation without conflicting with managed
  browser policy.
- PDF preview no longer couples the application to a sandboxed iframe DOM.
  A fixed local bridge handles links and scrolling by validated messages, so
  external URLs, footnote returns, and vault links cannot replace the preview
  with a cross-origin or filesystem document.
- Active title-bar actions now draw from the current theme's accent color
  instead of a fixed blue, and the reading-time indicator explicitly says
  “min read”.
- Linux startup now removes stale Figaro launcher icons, writes a content-
  versioned icon path, and refreshes the desktop caches so Fedora and GNOME do
  not retain a previous icon after an upgrade.
- Right-clicking empty file-tree space now opens vault-root actions.
- Preview-only white paper styling no longer overrides a user stylesheet's
  `html` background or inherited text color.
- File-tree vault-root actions remain available below short file lists, rather
  than only within the rendered file rows.
- Editor context menus preserve a selection when right-clicking inside it.
- File-tree context menus now retain one consistent action list; actions that
  do not apply to the target are shown disabled.
- Editor context-menu Copy and Cut now copy the explicit CodeMirror selection
  through the Clipboard API, with a legacy webview fallback.
- The bundled PDF stylesheet now ends with a clear personal-overrides section,
  and the styling guide explains that background overrides must follow earlier
  body or cover rules in the CSS cascade.
- The PDF starter now exposes top-level Quick theme variables for page, cover,
  and text colors, avoiding selector-order concerns for normal theming.
- Ctrl/Cmd+F now opens CodeMirror's native in-document find panel, with match
  navigation and case-sensitive, whole-word, and regular-expression options.
- Vim `:wq` and `:x` now wait for the current buffer to save successfully
  before closing its tab; Vim `/`, `n`, and `N` search behavior now has
  regression coverage as well.
- The Vim preference now applies during startup—even when Home opens before
  the editor exists—and the Settings switch, live mode, persisted value, and
  subsequent application runs remain synchronized.
- The in-document find panel now uses Figaro's themed colors throughout, with
  readable option labels, styled checkbox states, and clearer focus feedback.
- The in-document find panel now uses roomier, more readable inputs and
  controls, making better use of its available space without adding clutter.
- PDF generation now captures and saves the exact previewed Markdown and CSS
  snapshot before rendering, including edits made immediately before clicking
  **Generate PDF**.
- Missing, blank, malformed, or stale session data no longer restores phantom
  tabs; Figaro repairs the record and opens Welcome when no valid workspace
  remains.
- Legacy workspace-tab keys are removed from `settings.json`.

[Unreleased]: https://github.com/grilo/figaro/compare/v1.50.0...HEAD
[1.50.0]: https://github.com/grilo/figaro/compare/v1.49.0...v1.50.0
[1.49.0]: https://github.com/grilo/figaro/compare/v1.48.0...v1.49.0
[1.48.0]: https://github.com/grilo/figaro/compare/v1.47.1...v1.48.0
[1.47.1]: https://github.com/grilo/figaro/compare/v1.47.0...v1.47.1
[1.47.0]: https://github.com/grilo/figaro/compare/v1.46.3...v1.47.0
[1.46.3]: https://github.com/grilo/figaro/compare/v1.46.2...v1.46.3
[1.46.2]: https://github.com/grilo/figaro/compare/v1.46.1...v1.46.2
[1.46.1]: https://github.com/grilo/figaro/compare/v1.46.0...v1.46.1
[1.46.0]: https://github.com/grilo/figaro/compare/v1.45.0...v1.46.0
[1.45.0]: https://github.com/grilo/figaro/compare/v1.44.0...v1.45.0
[1.44.0]: https://github.com/grilo/figaro/compare/v1.43.0...v1.44.0
[1.43.0]: https://github.com/grilo/figaro/compare/v1.42.1...v1.43.0
[1.42.1]: https://github.com/grilo/figaro/compare/v1.42.0...v1.42.1
[1.42.0]: https://github.com/grilo/figaro/compare/v1.41.1...v1.42.0
[1.41.1]: https://github.com/grilo/figaro/compare/v1.41.0...v1.41.1
[1.41.0]: https://github.com/grilo/figaro/compare/v1.40.0...v1.41.0
[1.40.0]: https://github.com/grilo/figaro/compare/v1.39.0...v1.40.0
[1.39.0]: https://github.com/grilo/figaro/compare/v1.38.3...v1.39.0
[1.38.3]: https://github.com/grilo/figaro/compare/v1.38.2...v1.38.3
[1.38.2]: https://github.com/grilo/figaro/compare/v1.38.1...v1.38.2
[1.38.1]: https://github.com/grilo/figaro/compare/v1.38.0...v1.38.1
[1.38.0]: https://github.com/grilo/figaro/compare/v1.37.3...v1.38.0
[1.37.3]: https://github.com/grilo/figaro/compare/v1.37.2...v1.37.3
[1.37.2]: https://github.com/grilo/figaro/compare/v1.37.1...v1.37.2
[1.37.1]: https://github.com/grilo/figaro/compare/v1.37.0...v1.37.1
[1.37.0]: https://github.com/grilo/figaro/compare/v1.36.1...v1.37.0
[1.36.1]: https://github.com/grilo/figaro/compare/v1.36.0...v1.36.1
[1.36.0]: https://github.com/grilo/figaro/compare/v1.35.2...v1.36.0
[1.35.2]: https://github.com/grilo/figaro/compare/v1.35.1...v1.35.2
[1.35.1]: https://github.com/grilo/figaro/compare/v1.35.0...v1.35.1
[1.35.0]: https://github.com/grilo/figaro/compare/v1.34.0...v1.35.0
[1.34.0]: https://github.com/grilo/figaro/compare/v1.33.0...v1.34.0
[1.33.0]: https://github.com/grilo/figaro/compare/v1.32.1...v1.33.0
[1.32.1]: https://github.com/grilo/figaro/compare/v1.32.0...v1.32.1
[1.32.0]: https://github.com/grilo/figaro/compare/v1.31.0...v1.32.0
[1.31.0]: https://github.com/grilo/figaro/compare/v1.30.0...v1.31.0
[1.30.0]: https://github.com/grilo/figaro/compare/v1.29.0...v1.30.0
[1.29.0]: https://github.com/grilo/figaro/compare/v1.28.2...v1.29.0
[1.28.2]: https://github.com/grilo/figaro/compare/v1.28.1...v1.28.2
[1.28.1]: https://github.com/grilo/figaro/compare/v1.28.0...v1.28.1
[1.28.0]: https://github.com/grilo/figaro/compare/v1.27.0...v1.28.0
[1.27.0]: https://github.com/grilo/figaro/compare/v1.26.0...v1.27.0
[1.26.0]: https://github.com/grilo/figaro/compare/v1.25.2...v1.26.0
[1.25.2]: https://github.com/grilo/figaro/compare/v1.25.1...v1.25.2
[1.25.1]: https://github.com/grilo/figaro/compare/v1.25.0...v1.25.1
[1.25.0]: https://github.com/grilo/figaro/compare/v1.24.1...v1.25.0
[1.24.1]: https://github.com/grilo/figaro/compare/v1.24.0...v1.24.1
[1.24.0]: https://github.com/grilo/figaro/compare/v1.23.2...v1.24.0
[1.23.2]: https://github.com/grilo/figaro/compare/v1.23.1...v1.23.2
[1.23.1]: https://github.com/grilo/figaro/compare/v1.23.0...v1.23.1
[1.23.0]: https://github.com/grilo/figaro/compare/v1.22.0...v1.23.0
[1.22.0]: https://github.com/grilo/figaro/compare/v1.21.1...v1.22.0
[1.21.1]: https://github.com/grilo/figaro/compare/v1.21.0...v1.21.1
[1.21.0]: https://github.com/grilo/figaro/compare/v1.20.1...v1.21.0
[1.20.1]: https://github.com/grilo/figaro/compare/v1.20.0...v1.20.1
[1.20.0]: https://github.com/grilo/figaro/compare/v1.19.0...v1.20.0
[1.19.0]: https://github.com/grilo/figaro/compare/v1.18.1...v1.19.0
[1.18.1]: https://github.com/grilo/figaro/compare/v1.18.0...v1.18.1
[1.18.0]: https://github.com/grilo/figaro/compare/v1.17.0...v1.18.0
[1.17.0]: https://github.com/grilo/figaro/compare/v1.16.0...v1.17.0
[1.16.0]: https://github.com/grilo/figaro/compare/v1.15.1...v1.16.0
[1.15.1]: https://github.com/grilo/figaro/compare/v1.15.0...v1.15.1
[1.15.0]: https://github.com/grilo/figaro/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/grilo/figaro/compare/v1.13.1...v1.14.0
