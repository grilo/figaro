import {
    directoryPathsForReveal,
    dirtyFilePaths,
    dragAutoScrollStep,
    fileTreeTabMarkersChanged,
    fileTreeActionPaths,
    fileTreeFilePresentation,
    fileTreeKeyCommand,
    fileTreeKeyboardPlan,
    fileTreeTooltipPosition,
    fileTreeWindow,
    isFileTreeEntryPinned,
    mergeNoteCandidates,
    normalizeFileTreeStyles,
    reconcileSelectedTreePaths,
    remapExpandedDirectories,
    selectedMergeNotePaths,
    sortFileTreeItems,
    toggleExpandedDirectory,
    toggleSelectedPath,
    vaultItemNameError,
    visibleFileTreeRows,
} from '../frontend/js/core/fileTreeModel.js';
import {
    moveConflictPrompt,
    normalizeTransferEntries,
    planFileTreeTransfer,
    transferTargetDirectory,
} from '../frontend/js/core/fileTreeTransferModel.js';

describe('file tree model', () => {
    test('refuses names Figaro would hide or cannot use, with a specific reason', () => {
        expect(vaultItemNameError('Meeting notes.md')).toBe('');
        expect(vaultItemNameError('v1.2 plan')).toBe('');
        expect(vaultItemNameError('  ')).toBe('Enter a name.');
        expect(vaultItemNameError('', 'Enter a name for the folder.')).toBe('Enter a name for the folder.');
        expect(vaultItemNameError('a/b')).toMatch(/name, not a path/);
        expect(vaultItemNameError('..')).toMatch(/other than dots/);
        // A dot-prefixed entry is hidden from the tree and could not be renamed back.
        expect(vaultItemNameError('.Projects')).toMatch(/start with a dot are hidden/);
        expect(vaultItemNameError(' .todo.md')).toMatch(/start with a dot are hidden/);
        expect(vaultItemNameError('line\nbreak')).toMatch(/control character/);
    });

    test('keeps a renamed or moved folder and its children expanded under the new path', () => {
        const expanded = new Set(['Projects', 'Projects/2026', 'Projects/2026/Q1', 'Projects-old', 'Notes']);

        const renamed = remapExpandedDirectories(expanded, 'Projects', 'Work');
        expect([...renamed].sort()).toEqual(['Notes', 'Projects-old', 'Work', 'Work/2026', 'Work/2026/Q1']);
        // The input set is not mutated, and an unaffected set is returned as is.
        expect(expanded.has('Projects')).toBe(true);
        expect(remapExpandedDirectories(expanded, 'Archive', 'Old')).toBe(expanded);
        expect(remapExpandedDirectories(expanded, 'Projects', 'Projects')).toBe(expanded);
        expect([...remapExpandedDirectories(['A', 'A/B'], 'A', 'C/A')].sort()).toEqual(['C/A', 'C/A/B']);
    });

    test('plans note merges from the open note and only the checked sources', () => {
        const candidates = mergeNoteCandidates(
            'a.md',
            ['b.md', 'c.md', 'a.md', 'image.png'],
            'context.md',
        );

        expect(candidates).toEqual(['context.md', 'a.md', 'b.md', 'c.md']);
        expect(selectedMergeNotePaths(candidates, [1, 2]))
            .toEqual(['context.md', 'b.md', 'c.md']);
        expect(selectedMergeNotePaths(candidates, [])).toEqual([]);
        expect(selectedMergeNotePaths(candidates, [99])).toEqual([]);
    });

    test('bounds a large visible-row window around scroll and keyboard anchors', () => {
        expect(fileTreeWindow(20_000)).toEqual({ start: 0, end: 160 });
        expect(fileTreeWindow(20_000, { selectedIndex: 10_000 }))
            .toEqual({ start: 9_920, end: 10_080 });
        expect(fileTreeWindow(20_000, { anchorIndex: 19_999 }))
            .toEqual({ start: 19_840, end: 20_000 });
        expect(fileTreeWindow(0)).toEqual({ start: 0, end: 0 });
    });
    test('normalizes appearance data without retaining unbounded recent icons', () => {
        const styles = normalizeFileTreeStyles({
            version: '2',
            entries: { Notes: { icon: 'folder' } },
            recent_icons: Array.from({ length: 12 }, (_, index) => String(index)),
        });
        expect(styles).toEqual({
            version: 2,
            entries: { Notes: { icon: 'folder' } },
            recent_icons: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
        });
    });

    test('returns new directory and multi-selection collections', () => {
        const expanded = new Set(['Notes']);
        expect([...toggleExpandedDirectory(expanded, 'Notes')]).toEqual([]);
        expect([...expanded]).toEqual(['Notes']);
        expect(toggleSelectedPath(['a.md'], 'b.md')).toEqual(['a.md', 'b.md']);
        expect(toggleSelectedPath(['a.md', 'b.md'], 'a.md')).toEqual(['b.md']);
        expect(fileTreeActionPaths('b.md', ['a.md', 'b.md'])).toEqual(['a.md', 'b.md']);
        expect(fileTreeActionPaths('report.pdf', ['a.md', 'b.md'])).toEqual(['report.pdf']);
    });

    test('maps common vault file types to semantic icons with a generic fallback', () => {
        expect(fileTreeFilePresentation('notes/plan.md')).toEqual({ icon: 'FileText', label: 'Markdown document' });
        expect(fileTreeFilePresentation('exports/report.pdf')).toEqual({ icon: 'FileText', label: 'PDF document' });
        expect(fileTreeFilePresentation('assets/logo.svg')).toEqual({ icon: 'FileImage', label: 'Image file' });
        expect(fileTreeFilePresentation('data/index.json')).toEqual({ icon: 'FileJson', label: 'JSON file' });
        expect(fileTreeFilePresentation('data/items.csv')).toEqual({ icon: 'FileSpreadsheet', label: 'Spreadsheet file' });
        expect(fileTreeFilePresentation('scripts/build.sh')).toEqual({ icon: 'FileTerminal', label: 'Script file' });
        expect(fileTreeFilePresentation('diagrams/system.drawio.svg')).toEqual({ icon: 'Workflow', label: 'Draw.io diagram' });
        expect(fileTreeFilePresentation('sketches/board.excalidraw.svg')).toEqual({ icon: 'PenTool', label: 'Excalidraw drawing' });
        expect(fileTreeFilePresentation('attachments/blob.unknown')).toEqual({ icon: 'File', label: 'UNKNOWN file' });
    });

    test('places file-tree tooltips beside rows and clamps them to the viewport', () => {
        expect(fileTreeTooltipPosition(
            { left: 20, right: 220, top: 100, height: 24 },
            { width: 240, height: 60 },
            { width: 1000, height: 700 },
        )).toEqual({ left: 226, top: 82 });
        expect(fileTreeTooltipPosition(
            { left: 760, right: 980, top: 670, height: 24 },
            { width: 240, height: 80 },
            { width: 1000, height: 700 },
        )).toEqual({ left: 514, top: 612 });
        expect(fileTreeTooltipPosition(
            { left: 2, right: 12, top: 2, height: 20 },
            { width: 1200, height: 900 },
            { width: 1000, height: 700 },
        )).toEqual({ left: 8, top: 8 });
    });

    test('plans mixed file-tree transfers without redundant descendants', () => {
        const entries = normalizeTransferEntries([
            { path: 'Docs/plan.md', type: 'file' },
            { path: 'Docs', type: 'directory' },
            { path: 'report.pdf', type: 'file' },
            { path: 'report.pdf', type: 'file' },
        ]);

        expect(entries).toEqual([
            { path: 'Docs', type: 'directory' },
            { path: 'report.pdf', type: 'file' },
        ]);
        expect(transferTargetDirectory('Archive/report.pdf', 'file')).toBe('Archive');
        expect(transferTargetDirectory('Archive', 'directory')).toBe('Archive');
        expect(planFileTreeTransfer(entries, 'Archive', 'cut')).toMatchObject({
            valid: true,
            pending: entries,
            skipped: [],
        });
        expect(planFileTreeTransfer([{ path: 'Docs', type: 'directory' }], 'Docs/archive', 'cut').reason)
            .toBe('recursive-move');
        expect(planFileTreeTransfer([{ path: 'Docs', type: 'directory' }], 'Docs/archive', 'copy').reason)
            .toBe('recursive-copy');
        expect(planFileTreeTransfer([{ path: 'report.pdf', type: 'file' }], '', 'cut').skipped)
            .toEqual([{ path: 'report.pdf', type: 'file' }]);
        expect(planFileTreeTransfer([{ path: 'report.pdf', type: 'file' }], '', 'cut').pending)
            .toEqual([]);
    });

    test('reconciles operation selection after a tree refresh', () => {
        expect(reconcileSelectedTreePaths(
            ['report.pdf', 'gone.bin', 'Archive'],
            [{ path: 'Archive', type: 'directory', children: [{ path: 'report.pdf', type: 'file' }] }],
        )).toEqual(['report.pdf', 'Archive']);
    });

    test('marks dirty file buffers without treating clean open files as a state', () => {
        expect([...dirtyFilePaths([
            { type: 'file', path: 'active.md', dirty: true },
            { type: 'file', path: 'clean.md', dirty: false },
            { type: 'file', path: 'draft.md', dirty: true },
            { type: 'drawio', path: 'diagram.drawio.svg', dirty: true },
            { type: 'excalidraw', path: 'board.excalidraw.svg', dirty: true },
            { type: 'settings', path: 'ignored.md', dirty: true },
        ])]).toEqual(['active.md', 'draft.md', 'diagram.drawio.svg', 'board.excalidraw.svg']);
    });

    test('plans every ancestor needed to reveal a nested folder', () => {
        expect(directoryPathsForReveal('Projects/Active/Design')).toEqual([
            'Projects',
            'Projects/Active',
            'Projects/Active/Design',
        ]);
        expect(directoryPathsForReveal('')).toEqual([]);
    });

    test('pins Inbox by default while preserving an explicit unpin', () => {
        const inbox = { path: 'Inbox', type: 'directory' };
        expect(isFileTreeEntryPinned(inbox, {})).toBe(true);
        expect(isFileTreeEntryPinned(inbox, { Inbox: { pinned: false } })).toBe(false);
        expect(isFileTreeEntryPinned({ path: 'Notes', type: 'directory' }, {})).toBe(false);
    });

    test('stably puts pinned siblings first without reordering either group', () => {
        const items = [
            { path: 'Archive', type: 'directory' },
            { path: 'Inbox', type: 'directory' },
            { path: 'draft.md', type: 'file' },
            { path: 'reference.md', type: 'file' },
        ];
        expect(sortFileTreeItems(items, {
            'draft.md': { pinned: true },
            Inbox: { pinned: false },
        }).map(item => item.path)).toEqual([
            'draft.md',
            'Archive',
            'Inbox',
            'reference.md',
        ]);
        expect(items.map(item => item.path)).toEqual(['Archive', 'Inbox', 'draft.md', 'reference.md']);
    });

    test('flattens only visible rows with stable parent and depth metadata', () => {
        const tree = [{
            path: 'Projects', type: 'directory', children: [
                { path: 'Projects/plan.md', type: 'file' },
                { path: 'Projects/Design', type: 'directory', children: [
                    { path: 'Projects/Design/spec.md', type: 'file' },
                ] },
            ],
        }, { path: 'Archive.md', type: 'file' }];

        expect(visibleFileTreeRows(tree, new Set(['Projects']))).toEqual([
            expect.objectContaining({ path: 'Projects', depth: 1, parentPath: null, expanded: true }),
            expect.objectContaining({ path: 'Projects/plan.md', depth: 2, parentPath: 'Projects' }),
            expect.objectContaining({ path: 'Projects/Design', depth: 2, parentPath: 'Projects', expanded: false }),
            expect.objectContaining({ path: 'Archive.md', depth: 1, parentPath: null }),
        ]);
    });

    test('plans standard roving tree focus, expansion, collapse, and activation', () => {
        const rows = visibleFileTreeRows([{
            path: 'Projects', type: 'directory', children: [
                { path: 'Projects/plan.md', type: 'file' },
                { path: 'Projects/spec.md', type: 'file' },
            ],
        }, { path: 'Archive.md', type: 'file' }], new Set(['Projects']));

        expect(fileTreeKeyboardPlan('ArrowDown', rows, 'Projects')).toEqual({ action: 'focus', path: 'Projects/plan.md' });
        expect(fileTreeKeyboardPlan('ArrowUp', rows, 'Projects/spec.md')).toEqual({ action: 'focus', path: 'Projects/plan.md' });
        expect(fileTreeKeyboardPlan('Home', rows, 'Archive.md')).toEqual({ action: 'focus', path: 'Projects' });
        expect(fileTreeKeyboardPlan('End', rows, 'Projects')).toEqual({ action: 'focus', path: 'Archive.md' });
        expect(fileTreeKeyboardPlan('ArrowRight', rows, 'Projects')).toEqual({ action: 'focus', path: 'Projects/plan.md' });
        expect(fileTreeKeyboardPlan('ArrowLeft', rows, 'Projects/plan.md')).toEqual({ action: 'focus', path: 'Projects' });
        expect(fileTreeKeyboardPlan('ArrowLeft', rows, 'Projects')).toEqual({ action: 'collapse', path: 'Projects' });
        expect(fileTreeKeyboardPlan('Enter', rows, 'Projects/plan.md')).toEqual({ action: 'activate', path: 'Projects/plan.md' });
        expect(fileTreeKeyboardPlan(' ', rows, 'Projects/plan.md')).toEqual({ action: 'toggle-selection', path: 'Projects/plan.md' });

        const collapsed = visibleFileTreeRows([{
            path: 'Projects', type: 'directory', children: [{ path: 'Projects/plan.md', type: 'file' }],
        }], new Set());
        expect(fileTreeKeyboardPlan('ArrowRight', collapsed, 'Projects')).toEqual({ action: 'expand', path: 'Projects' });
        expect(fileTreeKeyboardPlan('ArrowLeft', collapsed, 'Projects')).toEqual({ action: 'none' });
        expect(fileTreeKeyboardPlan('Tab', collapsed, 'Projects')).toBeNull();
    });

    test('prioritizes context, safe mutations, navigation, and clipboard keyboard commands', () => {
        expect(fileTreeKeyCommand({ key: 'F10', shiftKey: true, contextMenuRequested: true }))
            .toEqual({ action: 'context-menu' });
        expect(fileTreeKeyCommand({ key: 'Escape', cutActive: true }))
            .toEqual({ action: 'cancel-cut' });
        expect(fileTreeKeyCommand({ key: 'F2', itemActionable: true }))
            .toEqual({ action: 'rename' });
        expect(fileTreeKeyCommand({ key: 'Delete', itemActionable: true }))
            .toEqual({ action: 'delete' });
        expect(fileTreeKeyCommand({
            key: 'ArrowDown',
            navigationPlan: { action: 'focus', path: 'next.md' },
        })).toEqual({ action: 'focus', path: 'next.md' });
        expect(fileTreeKeyCommand({ key: 'x', ctrlKey: true, selectedEntryCount: 2 }))
            .toEqual({ action: 'cut' });
        expect(fileTreeKeyCommand({ key: 'c', metaKey: true, selectedEntryCount: 1 }))
            .toEqual({ action: 'copy' });
        expect(fileTreeKeyCommand({
            key: 'v', ctrlKey: true, clipboardAvailable: true, pasteAllowed: true,
        })).toEqual({ action: 'paste' });
        expect(fileTreeKeyCommand({
            key: 'v', ctrlKey: true, clipboardAvailable: true, pasteAllowed: false,
        })).toBeNull();
        expect(fileTreeKeyCommand({ key: 'F2', shiftKey: true, itemActionable: true }))
            .toBeNull();
    });
});


test('tree marker invalidation ignores cursor/order metadata and follows dirty paths', () => {
    const a = { id: 'a', type: 'file', path: 'a.md', dirty: true };
    const b = { id: 'b', type: 'drawio', path: 'b.drawio.svg', dirty: false };
    expect(fileTreeTabMarkersChanged([a, b], [b, { ...a, cursorState: { head: 4 }, title: 'A' }])).toBe(false);
    expect(fileTreeTabMarkersChanged([a, b], [{ ...a, dirty: false }, b])).toBe(true);
    expect(fileTreeTabMarkersChanged([a, b], [a, { ...b, dirty: true }])).toBe(true);
    expect(fileTreeTabMarkersChanged([a], [{ ...a, path: 'renamed.md' }])).toBe(true);
    expect(fileTreeTabMarkersChanged([a], [])).toBe(true);
    expect(fileTreeTabMarkersChanged([], [b])).toBe(false);
});

describe('move conflict prompt', () => {
    test('offers keep both, merge contents, or cancel for a same-named note', () => {
        const prompt = moveConflictPrompt({
            success: false,
            path: 'Archive/Plan.md',
            keep_both_available: true,
            keep_both_path: 'Archive/Plan (copy).md',
            note_merge_available: true,
        }, 'Inbox/Plan.md', 'Archive');

        expect(prompt.merge).toBe('note');
        expect(prompt.title).toBe('“Plan.md” is already in “Archive”');
        expect(prompt.message).toContain('renames the moved note to “Plan (copy).md”');
        expect(prompt.message).toContain('Recently deleted');
        expect(prompt.options).toEqual(expect.objectContaining({ confirmLabel: 'Keep both', extraLabel: 'Merge contents' }));
    });

    test('offers a folder merge for same-named folders and only keep both otherwise', () => {
        const folder = moveConflictPrompt({ keep_both_available: true, merge_available: true, keep_both_path: 'Drafts (copy)' }, 'Projects/Drafts', '');
        expect(folder.merge).toBe('directory');
        expect(folder.title).toBe('“Drafts” is already in the vault root');
        expect(folder.message).toContain('renames the moved folder to “Drafts (copy)”');
        expect(folder.message).toContain('“name (copy).ext”');

        const image = moveConflictPrompt({ keep_both_available: true }, 'Inbox/photo.png', 'Archive');
        expect(image.merge).toBeNull();
        expect(image.message).toContain('renames the moved item to “photo.png (copy)”');
        expect(image.options.extraLabel).toBe('');
    });

    test('offers nothing for a completed move or a refusal without choices', () => {
        expect(moveConflictPrompt({ success: true }, 'a.md', 'Archive')).toBeNull();
        expect(moveConflictPrompt({ success: false, error: 'The file is already in this location' }, 'a.md', '')).toBeNull();
        expect(moveConflictPrompt(null, 'a.md', '')).toBeNull();
    });
});

describe('drag auto-scroll step', () => {
    test('scrolls up near the top edge and down near the bottom, faster closer to the edge', () => {
        expect(dragAutoScrollStep(300, 100, 500)).toBe(0);
        expect(dragAutoScrollStep(100, 100, 500)).toBe(-16);
        expect(dragAutoScrollStep(118, 100, 500)).toBe(-8);
        expect(dragAutoScrollStep(499, 100, 500)).toBeGreaterThan(14);
        expect(dragAutoScrollStep(482, 100, 500)).toBe(8);
        expect(dragAutoScrollStep(520, 100, 500)).toBe(16);
    });

    test('narrows the edge band for a short list and ignores unusable geometry', () => {
        expect(dragAutoScrollStep(130, 100, 160)).toBe(0);
        expect(dragAutoScrollStep(105, 100, 160)).toBeLessThan(0);
        expect(dragAutoScrollStep(Number.NaN, 100, 500)).toBe(0);
        expect(dragAutoScrollStep(100, 100, 100)).toBe(0);
    });
});
