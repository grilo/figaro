/**
 * Unit tests for fileTree.js
 * Run with: npx jest js/fileTree.test.js
 */

import { testUtils } from './test_setup.js';
import { initFileTree, renderFileTree, buildTreeHTML, buildFileTreeContextMenuHTML, toggleDirectory, findTreeItem, refreshFileTree, scheduleFileTreeRefresh, getContextMenuPosition, isInvalidMoveDestination, moveInternalPath, externalDropTargetDirectory, copyExternalDrop, initNativeFileDrops, clearFileTreeClipboard, configureFileTreeWorkspace, copyInternalPath, cutInternalPath, cutInternalPaths, internalPasteTargetDirectory, isInvalidCopyDestination, pasteInternalClipboard, customizeTreePath, loadFileTreeStyles, createInboxNote, syncFileTreeTabMarkers, addExternalFileTreeEntry, removeExternalFileTreeEntry, toggleTreePin, deletePath } from '../frontend/js/fileTree.js';

// Mock state store (module-level, 'mock' prefix required by jest, var for hoisting)
var mockState = {
    fileTreeData: null,
    expandedDirs: new Set(),
    selectedFilePath: null,
    selectedTreePath: null,
    selectedTreePaths: [],
    openTabs: [],
    activeTabId: null,
    externalFileTreeEntries: [],
    fileIssues: [],
};

jest.mock('../frontend/js/state.js', () => ({
    get state() { return mockState; },
    setState: jest.fn((key, value) => { mockState[key] = value; }),
    getState: jest.fn((key) => mockState[key]),
    subscribe: jest.fn()
}));

jest.mock('../frontend/js/app.js', () => ({
    handleFileOpen: jest.fn()
}));

jest.mock('../frontend/js/statusBar.js', () => ({
    statusBar: {
        set: jest.fn(),
        setWithAction: jest.fn(),
        clearAfter: jest.fn(),
        beginDelayedActivity: jest.fn(() => jest.fn()),
    }
}));

jest.mock('../frontend/js/dialogs.js', () => ({
    confirmDialog: jest.fn().mockResolvedValue(true),
    errorDialog: jest.fn().mockResolvedValue(undefined),
    fileTreeStyleDialog: jest.fn().mockResolvedValue(null),
    mergeNotesDialog: jest.fn().mockResolvedValue([0]),
    messageDialog: jest.fn().mockResolvedValue(undefined),
    promptDialog: jest.fn().mockResolvedValue('test.md'),
    renamePathDialog: jest.fn().mockResolvedValue('test.md'),
    newNoteDialog: jest.fn().mockResolvedValue('test.md'),
    pdfExportErrorDialog: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../frontend/js/session.js', () => ({
    saveSession: jest.fn(),
    scheduleSessionSave: jest.fn(),
}));

jest.mock('../frontend/js/tabManager.js', () => ({
    openTab: jest.fn(),
    closeTab: jest.fn().mockResolvedValue(true),
    closeTabsForDeletedPath: jest.fn(),
    prepareTabsForNoteMerge: jest.fn().mockResolvedValue({ success: true }),
    prepareTabsForPathCopy: jest.fn().mockResolvedValue({ success: true }),
    prepareTabsForPathDelete: jest.fn().mockResolvedValue({ success: true }),
    prepareTabsForPathMove: jest.fn().mockResolvedValue({ success: true }),
    refreshTabsForUpdatedLinks: jest.fn().mockResolvedValue(false),
    updateTabsForMovedPath: jest.fn(),
}));

jest.mock('../frontend/js/editor.js', () => ({
    focusEditor: jest.fn(),
}));

import { state, setState, getState, subscribe } from '../frontend/js/state.js';
import { handleFileOpen } from '../frontend/js/app.js';
import { statusBar } from '../frontend/js/statusBar.js';
import { confirmDialog, errorDialog, fileTreeStyleDialog, messageDialog, newNoteDialog, promptDialog, renamePathDialog } from '../frontend/js/dialogs.js';
import { closeTab, closeTabsForDeletedPath, openTab, prepareTabsForNoteMerge, prepareTabsForPathCopy, prepareTabsForPathDelete, prepareTabsForPathMove, refreshTabsForUpdatedLinks, updateTabsForMovedPath } from '../frontend/js/tabManager.js';
import { saveSession } from '../frontend/js/session.js';
import { focusEditor } from '../frontend/js/editor.js';

function deferred() {
    let resolve;
    const promise = new Promise((finish) => {
        resolve = finish;
    });
    return { promise, resolve };
}

const moveWritingPaths = jest.fn(operation => operation());

describe('File Tree', () => {
    let timerSpy;
    let scheduledTimers;
    beforeEach(() => {
        scheduledTimers = new Set();
        const schedule = globalThis.setTimeout;
        timerSpy = jest.spyOn(globalThis, 'setTimeout').mockImplementation((...args) => {
            const timer = schedule(...args);
            scheduledTimers.add(timer);
            return timer;
        });
    });
    afterEach(() => {
        // Transient Ready messages belong to their scenario, not the next one.
        // Real-clock status timers otherwise race the staged rename assertions.
        for (const timer of scheduledTimers) clearTimeout(timer);
        timerSpy.mockRestore();
    });

    beforeEach(() => {
        configureFileTreeWorkspace({
            closeTab,
            closeTabsForDeletedPath,
            openFile: handleFileOpen,
            openTab,
            prepareTabsForNoteMerge,
            prepareTabsForPathCopy,
            prepareTabsForPathDelete,
            prepareTabsForPathMove,
            moveWritingPaths,
            refreshTabsForUpdatedLinks,
            updateTabsForMovedPath,
        });
        testUtils.createMockDOM();
        jest.clearAllMocks();
        fileTreeStyleDialog.mockReset().mockResolvedValue(null);
        
        // Reset state
        state.fileTreeData = null;
        state.expandedDirs = new Set();
        state.selectedFilePath = null;
        state.selectedTreePath = null;
        state.selectedTreePaths = [];
        state.openTabs = [];
        state.activeTabId = null;
        state.externalFileTreeEntries = [];
        state.fileIssues = [];
        clearFileTreeClipboard();
        delete window.lucide;
    });

    describe('buildTreeHTML', () => {
        test('should render empty tree', () => {
            const html = buildTreeHTML([], new Set(), null);
            expect(html).toBe('<ul class="file-tree-list" role="group"></ul>');
        });

        test('should render files and directories', () => {
            const items = [
                { name: 'note.md', path: 'note.md', type: 'file', mtime: 1000 },
                { name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'inner.md', path: 'folder/inner.md', type: 'file', mtime: 2000 }
                ]}
            ];
            
            const html = buildTreeHTML(items, new Set(['folder']), null);
            
            expect(html).toContain('note.md');
            expect(html).toContain('folder');
            expect(html).toContain('inner.md');
            expect(html).toContain('<svg');
            expect(html).toContain('file-tree-item');
        });

        test('does not mount descendants of collapsed directories', () => {
            const items = [{
                name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'nested.md', path: 'folder/nested.md', type: 'file', mtime: 1 },
                ],
            }];

            const collapsed = buildTreeHTML(items, new Set(), null);
            const expanded = buildTreeHTML(items, new Set(['folder']), null);

            expect(collapsed).not.toContain('nested.md');
            expect(collapsed).not.toContain('file-tree-children');
            expect(expanded).toContain('nested.md');
        });

        test('should mark expanded directories', () => {
            const items = [
                { name: 'folder', path: 'folder', type: 'directory', children: [] }
            ];
            const expanded = new Set(['folder']);
            
            const html = buildTreeHTML(items, expanded, null);
            
            expect(html).toContain('expanded');
            expect(html).toContain('<svg');
        });

        test('keeps a file name with quotes inside its row attributes', () => {
            const path = 'Projects/"Draft" onmouseover="alert(1)".md';
            const items = [{ name: '"Draft" onmouseover="alert(1)".md', path, type: 'file', mtime: 1000 }];

            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), null, [], 0, null);

            const row = surface.querySelector('.file-tree-item');
            expect(row.dataset.path).toBe(path);
            expect(surface.querySelector('[onmouseover]')).toBeNull();
            expect(row.querySelector('.node-name').textContent).toBe('"Draft" onmouseover="alert(1)".md');
        });

        test('marks the active file current without turning it into tree selection', () => {
            const items = [
                { name: 'note.md', path: 'note.md', type: 'file', mtime: 1000 },
                { name: 'focus.md', path: 'focus.md', type: 'file', mtime: 1001 },
            ];

            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), 'focus.md', ['focus.md'], 0, 'note.md');

            const active = surface.querySelector('[data-path="note.md"] > .file-tree-node');
            const focused = surface.querySelector('[data-path="focus.md"] > .file-tree-node');
            expect(active.classList.contains('selected')).toBe(false);
            expect(active.getAttribute('aria-current')).toBe('page');
            expect(active.getAttribute('aria-selected')).toBe('false');
            expect(active.tabIndex).toBe(-1);
            expect(focused.classList.contains('selected')).toBe(true);
            expect(focused.getAttribute('aria-selected')).toBe('true');
            expect(focused.tabIndex).toBe(0);
        });

        test('gives a selected folder the sole selected surface while retaining the current document semantics', () => {
            const items = [{
                name: 'Projects', path: 'Projects', type: 'directory', children: [
                    { name: 'plan.md', path: 'Projects/plan.md', type: 'file', mtime: 1000 }
                ]
            }];
            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(['Projects']), 'Projects', ['Projects'], 0, 'Projects/plan.md');

            const folder = surface.querySelector('.file-tree-item[data-path="Projects"] > .file-tree-node');
            const active = surface.querySelector('.file-tree-item[data-path="Projects/plan.md"] > .file-tree-node');
            expect(folder.classList.contains('selected')).toBe(true);
            expect(folder.tabIndex).toBe(0);
            expect(folder.getAttribute('aria-selected')).toBe('true');
            expect(active.classList.contains('selected')).toBe(false);
            expect(active.getAttribute('aria-selected')).toBe('false');
            expect(active.getAttribute('aria-current')).toBe('page');
        });

        test('marks only dirty background buffers, not clean open files', () => {
            const items = [
                { name: 'active.md', path: 'active.md', type: 'file', mtime: 1 },
                { name: 'background.md', path: 'background.md', type: 'file', mtime: 2 },
                { name: 'closed.md', path: 'closed.md', type: 'file', mtime: 3 },
            ];
            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), null, [], 0, 'active.md', {}, new Set(['background.md']));

            expect(surface.querySelector('[data-path="active.md"] > .file-tree-node').classList.contains('selected')).toBe(false);
            expect(surface.querySelector('[data-path="active.md"] > .file-tree-node').classList.contains('dirty-buffer')).toBe(false);
            expect(surface.querySelector('[data-path="background.md"] > .file-tree-node').classList.contains('dirty-buffer')).toBe(true);
            expect(surface.querySelector('[data-path="background.md"] .node-dirty-status').textContent).toBe('Unsaved changes');
            expect(surface.querySelector('[data-path="closed.md"] > .file-tree-node').classList.contains('dirty-buffer')).toBe(false);
        });

        test('renders semantic default file icons without automatic type colors', () => {
            window.lucide = { icons: {
                FileText: [['path', { d: 'text-icon' }]],
                FileImage: [['path', { d: 'image-icon' }]],
                File: [['path', { d: 'generic-icon' }]],
                Workflow: [['path', { d: 'workflow-icon' }]],
            } };
            const items = [
                { name: 'note.md', path: 'note.md', type: 'file', mtime: 1 },
                { name: 'logo.svg', path: 'logo.svg', type: 'file', mtime: 2 },
                { name: 'report.pdf', path: 'report.pdf', type: 'file', mtime: 3 },
                { name: 'diagram.drawio.svg', path: 'diagram.drawio.svg', type: 'file', mtime: 4 },
                { name: 'blob.unknown', path: 'blob.unknown', type: 'file', mtime: 5 },
            ];
            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), null);

            expect(surface.querySelector('[data-path="note.md"] .default-file-icon path').getAttribute('d')).toBe('text-icon');
            expect(surface.querySelector('[data-path="logo.svg"] .default-file-icon path').getAttribute('d')).toBe('image-icon');
            expect(surface.querySelector('[data-path="report.pdf"] .default-file-icon path').getAttribute('d')).toBe('text-icon');
            expect(surface.querySelector('[data-path="diagram.drawio.svg"] .default-file-icon path').getAttribute('d')).toBe('workflow-icon');
            expect(surface.querySelector('[data-path="blob.unknown"] .default-file-icon path').getAttribute('d')).toBe('generic-icon');
            expect(surface.querySelectorAll('.non-md, .drawio-diagram')).toHaveLength(0);
        });

        test('should render items in given order', () => {
            const items = [
                { name: 'alpha', path: 'alpha', type: 'directory', children: [] },
                { name: 'zebra.md', path: 'zebra.md', type: 'file', mtime: 1000 }
            ];
            
            const html = buildTreeHTML(items, new Set(), null);
            
            const alphaPos = html.indexOf('alpha');
            const zebraPos = html.indexOf('zebra.md');
            expect(alphaPos).toBeLessThan(zebraPos);
        });

        test('renders a persisted Lucide icon and Kanban palette color for a specific path', () => {
            window.lucide = { icons: { Star: [['path', { d: 'M12 2 15 9 22 9 17 14 19 22 12 18 5 22 7 14 2 9 9 9Z' }]] } };
            const items = [{ name: 'priority.md', path: 'priority.md', type: 'file', mtime: 1000 }];
            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), null, [], 0, null, {
                'priority.md': { icon: 'Star', color: '#f59e0b' },
            });

            const node = surface.querySelector('.file-tree-node');
            expect(node.classList.contains('custom-icon')).toBe(true);
            expect(node.classList.contains('custom-color')).toBe(true);
            expect(node.style.getPropertyValue('--file-tree-entry-color')).toBe('#f59e0b');
            expect(node.querySelector('.node-icon path').getAttribute('d')).toContain('M12 2');
        });

        test('gives the top-level Inbox a Mail icon by default while allowing a custom override', () => {
            window.lucide = { icons: {
                Mail: [['path', { d: 'M4 4h16v16H4z' }]],
                Star: [['path', { d: 'M12 2 15 9 22 9Z' }]],
            } };
            const items = [{ name: 'Inbox', path: 'Inbox', type: 'directory', children: [] }];
            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), null);
            expect(surface.querySelector('.default-inbox-icon path').getAttribute('d')).toBe('M4 4h16v16H4z');
            expect(surface.querySelector('.node-pin-indicator')).not.toBeNull();

            surface.innerHTML = buildTreeHTML(items, new Set(), null, [], 0, null, {
                Inbox: { icon: 'Star', pinned: false },
            });
            expect(surface.querySelector('.default-inbox-icon')).toBeNull();
            expect(surface.querySelector('.node-icon path').getAttribute('d')).toBe('M12 2 15 9 22 9Z');
            expect(surface.querySelector('.node-pin-indicator')).toBeNull();
        });

        test('puts pinned siblings first and renders their pin at the right edge', () => {
            const items = [
                { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
                { name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 },
                { name: 'reference.md', path: 'reference.md', type: 'file', mtime: 2 },
            ];
            const surface = document.createElement('div');
            surface.innerHTML = buildTreeHTML(items, new Set(), null, [], 0, null, {
                'draft.md': { pinned: true },
            });

            expect([...surface.querySelectorAll(':scope > .file-tree-list > .file-tree-item')]
                .map(item => item.dataset.path)).toEqual(['draft.md', 'Archive', 'reference.md']);
            const pinnedNode = surface.querySelector('[data-path="draft.md"] > .file-tree-node');
            expect(pinnedNode.classList.contains('pinned')).toBe(true);
            expect(pinnedNode.lastElementChild.classList.contains('node-pin-indicator')).toBe(true);
        });
    });

    test('reveals a pinned folder requested from Home and expands every ancestor', () => {
        state.fileTreeData = [{
            name: 'Projects', path: 'Projects', type: 'directory', children: [{
                name: 'Active', path: 'Projects/Active', type: 'directory', children: [],
            }],
        }];
        initFileTree();

        document.dispatchEvent(new CustomEvent('vault-directory-reveal-requested', {
            detail: { path: 'Projects/Active' },
        }));

        expect([...state.expandedDirs]).toEqual(['Projects', 'Projects/Active']);
        expect(state.selectedTreePath).toBe('Projects/Active');
        expect(document.querySelector('[data-path="Projects/Active"]')).not.toBeNull();
        expect(saveSession).toHaveBeenCalled();
    });

    test('Quick note makes and opens a real Inbox note, then focuses the editor', async () => {
        window.go.desktop.App.CreateInboxNote.mockResolvedValueOnce({
            success: true,
            path: 'Inbox/2026-07-17-143522.md',
            mtime: 42,
        });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce([]);

        await createInboxNote();

        expect(window.go.desktop.App.CreateInboxNote).toHaveBeenCalledTimes(1);
        expect(handleFileOpen).toHaveBeenCalledWith('Inbox/2026-07-17-143522.md');
        expect(focusEditor).toHaveBeenCalled();
        expect(document.getElementById('create-inbox-note').disabled).toBe(false);
        expect(document.getElementById('sidebar-quick-note').disabled).toBe(false);
    });

    test('Quick note reports backend failure without opening a phantom Inbox tab', async () => {
        window.go.desktop.App.CreateInboxNote.mockResolvedValueOnce({
            success: false,
            error: 'Inbox is read-only',
        });

        await createInboxNote();

        expect(errorDialog).toHaveBeenCalledWith(
            'Couldn’t create Inbox note',
            'Inbox is read-only',
            'No existing note was changed.',
        );
        expect(handleFileOpen).not.toHaveBeenCalled();
        expect(focusEditor).not.toHaveBeenCalled();
        expect(document.getElementById('create-inbox-note').disabled).toBe(false);
        expect(document.getElementById('sidebar-quick-note').disabled).toBe(false);
    });

    describe('path appearance', () => {
        beforeEach(() => {
            state.fileTreeData = [{ name: 'note.md', path: 'note.md', type: 'file', mtime: 1000 }];
            fileTreeStyleDialog.mockReset().mockResolvedValue({ icon: 'Star', color: '#3b82f6' });
            window.go.desktop.App.SetFileTreeStyle.mockResolvedValue({
                version: 1,
                entries: { 'note.md': { icon: 'Star', color: '#3b82f6' } },
                recent_icons: ['Star'],
            });
        });

        test('saves a right-click appearance choice and redraws the entry', async () => {
            const appearanceChanged = jest.fn();
            document.addEventListener('file-tree-appearance-changed', appearanceChanged, { once: true });
            const changed = await customizeTreePath('note.md', 'file');

            expect(changed).toBe(true);
            expect(fileTreeStyleDialog).toHaveBeenCalledWith(expect.objectContaining({
                name: 'note.md',
                type: 'file',
            }));
            expect(window.go.desktop.App.SetFileTreeStyle).toHaveBeenCalledWith('note.md', 'Star', '#3b82f6');
            expect(appearanceChanged).toHaveBeenCalledWith(expect.objectContaining({
                detail: { path: 'note.md' },
            }));
        });

        test('allows a faded unsupported file to receive a tree appearance', async () => {
            state.fileTreeData = [{ name: 'report.pdf', path: 'report.pdf', type: 'file', mtime: 1000 }];
            fileTreeStyleDialog.mockResolvedValueOnce({ icon: 'Star', color: '#3b82f6' });
            window.go.desktop.App.SetFileTreeStyle.mockResolvedValueOnce({
                version: 1,
                entries: { 'report.pdf': { icon: 'Star', color: '#3b82f6' } },
                recent_icons: ['Star'],
            });

            await expect(customizeTreePath('report.pdf', 'file')).resolves.toBe(true);

            expect(window.go.desktop.App.SetFileTreeStyle).toHaveBeenCalledWith('report.pdf', 'Star', '#3b82f6');
        });

        test('does not write when the appearance dialog is cancelled', async () => {
            fileTreeStyleDialog.mockResolvedValueOnce(null);

            await expect(customizeTreePath('note.md', 'file')).resolves.toBe(false);
            expect(window.go.desktop.App.SetFileTreeStyle).not.toHaveBeenCalled();
        });

        test('reset removes both overrides', async () => {
            fileTreeStyleDialog.mockResolvedValueOnce({ icon: '', color: '' });

            await expect(customizeTreePath('note.md', 'file')).resolves.toBe(true);
            expect(window.go.desktop.App.SetFileTreeStyle).toHaveBeenCalledWith('note.md', '', '');
        });

        test('reports a persistence error without replacing the current appearance', async () => {
            window.go.desktop.App.GetFileTreeStyles.mockResolvedValueOnce({
                version: 1,
                entries: { 'note.md': { color: '#ef4444' } },
                recent_icons: [],
            });
            await loadFileTreeStyles();
            window.go.desktop.App.SetFileTreeStyle.mockRejectedValueOnce(new Error('Disk is full'));

            await expect(customizeTreePath('note.md', 'file')).resolves.toBe(false);
            expect(errorDialog).toHaveBeenCalledWith(
                'Couldn’t style entry',
                expect.objectContaining({ message: 'Disk is full' }),
                'The file-tree appearance could not be saved.'
            );
            expect(document.querySelector('.file-tree-node').style.getPropertyValue('--file-tree-entry-color'))
                .toBe('#ef4444');
        });

        test('persists the opposite of the effective pin state, including Inbox default', async () => {
            state.fileTreeData = [{ name: 'Inbox', path: 'Inbox', type: 'directory', children: [] }];
            window.go.desktop.App.SetFileTreePinned.mockResolvedValueOnce({
                version: 1,
                entries: { Inbox: { pinned: false } },
                recent_icons: [],
            });

            await expect(toggleTreePin('Inbox', 'directory')).resolves.toBe(true);

            expect(window.go.desktop.App.SetFileTreePinned).toHaveBeenCalledWith('Inbox', false);
            expect(document.querySelector('[data-path="Inbox"] .node-pin-indicator')).toBeNull();
        });

        test('reports a pin persistence failure without changing the visible state', async () => {
            state.fileTreeData = [{ name: 'note.md', path: 'note.md', type: 'file' }];
            window.go.desktop.App.SetFileTreePinned.mockRejectedValueOnce(new Error('Vault is read-only'));

            await expect(toggleTreePin('note.md', 'file')).resolves.toBe(false);

            expect(errorDialog).toHaveBeenCalledWith(
                'Couldn’t update pin',
                expect.objectContaining({ message: 'Vault is read-only' }),
                'The file-tree pin could not be saved.',
            );
            expect(document.querySelector('[data-path="note.md"] .node-pin-indicator')).toBeNull();
        });
    });

    test('keeps a declined external note at the root and removes only its tree shortcut', async () => {
        state.fileTreeData = [{ name: 'Inbox', path: 'Inbox', type: 'directory', children: [] }];
        window.lucide = { icons: {
            FileSymlink: [
                ['path', { d: 'M14 2H6a2 2 0 0 0-2 2v12' }],
                ['path', { d: 'm10 18 3-3-3-3' }],
            ],
        } };
        initFileTree();
        addExternalFileTreeEntry({
            id: 'launch-1',
            name: 'outside.md',
            path: '/home/writer/outside.md',
            mtime: 12,
        });

        const item = document.querySelector('.file-tree-item[data-external-file-id="launch-1"]');
        expect(item.parentElement.parentElement.id).toBe('file-tree');
        expect(item.querySelector('.node-icon .default-external-icon')).not.toBeNull();
        expect(item.querySelector('.node-icon path').getAttribute('d')).toContain('M14 2H6');
        expect(item.querySelector('.node-external-indicator')).not.toBeNull();
        item.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            ctrlKey: true,
        }));
        expect(state.selectedTreePaths).toEqual([]);
        expect(openTab).not.toHaveBeenCalled();
        item.querySelector('.file-tree-node').click();
        expect(openTab).toHaveBeenCalledWith('external:launch-1', 'outside.md', 'file', {
            path: '/home/writer/outside.md',
            mtime: 12,
            externalFileId: 'launch-1',
        });

        const confirm = jest.fn().mockResolvedValue(true);
        state.openTabs = [{ id: 'external:launch-1', externalFileId: 'launch-1', type: 'file' }];
        await expect(removeExternalFileTreeEntry('launch-1', { confirm, close: closeTab })).resolves.toBe(true);

        expect(confirm).toHaveBeenCalledWith(
            'Remove external note from the file tree?',
            expect.stringContaining('will NOT delete or modify the original file'),
            false,
            false,
            { confirmLabel: 'Remove from file tree', cancelLabel: 'Keep in file tree' },
        );
        expect(closeTab).toHaveBeenCalledWith('external:launch-1');
        expect(window.go.desktop.App.DeletePath).not.toHaveBeenCalled();
        expect(state.externalFileTreeEntries).toEqual([]);
        expect(document.querySelector('[data-external-file-id="launch-1"]')).toBeNull();
    });

    test('keeps an external shortcut when removal is cancelled or its dirty tab stays open', async () => {
        state.externalFileTreeEntries = [{
            externalFileId: 'launch-1',
            name: 'outside.md',
            path: '/home/writer/outside.md',
            type: 'file',
        }];
        state.openTabs = [{ id: 'external:launch-1', externalFileId: 'launch-1', type: 'file', dirty: true }];

        await expect(removeExternalFileTreeEntry('launch-1', {
            confirm: jest.fn().mockResolvedValue(false),
            close: closeTab,
        })).resolves.toBe(false);
        expect(closeTab).not.toHaveBeenCalled();
        expect(state.externalFileTreeEntries).toHaveLength(1);

        await expect(removeExternalFileTreeEntry('launch-1', {
            confirm: jest.fn().mockResolvedValue(true),
            close: jest.fn().mockResolvedValue(false),
        })).resolves.toBe(false);
        expect(window.go.desktop.App.DeletePath).not.toHaveBeenCalled();
        expect(state.externalFileTreeEntries).toHaveLength(1);
    });

    test('explains recoverable vault deletion and saves open changes before the backend archive', async () => {
        const deleted = jest.fn();
        document.addEventListener('vault-path-deleted', deleted, { once: true });
        window.go.desktop.App.DeletePath.mockResolvedValueOnce({ success: true, deleted_id: 'deleted-1' });
        await deletePath('Projects/plan.md', 'file');

        expect(confirmDialog).toHaveBeenCalledWith(
            'Delete from vault?',
            expect.stringContaining('without moving it to Trash'),
            true,
            false,
            { confirmLabel: 'Delete', cancelLabel: 'Keep' },
        );
        expect(confirmDialog.mock.calls[0][1]).toContain('record the current contents in local Git history');
        expect(prepareTabsForPathDelete).toHaveBeenCalledWith('Projects/plan.md');
        expect(window.go.desktop.App.DeletePath).toHaveBeenCalledWith('Projects/plan.md');
        expect(deleted).toHaveBeenCalledWith(expect.objectContaining({
            detail: { path: 'Projects/plan.md', type: 'file' },
        }));
        expect(statusBar.beginDelayedActivity).toHaveBeenCalledWith(1000);
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
        expect(prepareTabsForPathDelete.mock.invocationCallOrder[0])
            .toBeLessThan(window.go.desktop.App.DeletePath.mock.invocationCallOrder[0]);
        expect(statusBar.setWithAction).toHaveBeenCalledWith(
            'Deleted “plan.md” ·',
            'Undo',
            expect.any(Function),
            { ariaLabel: 'Undo deletion of plan.md', actionId: 'deleted-1' },
        );
        expect(statusBar.clearAfter).toHaveBeenCalledWith(10000, 'Deleted “plan.md” ·');
    });

    test('cancels vault deletion before saving or archiving anything', async () => {
        confirmDialog.mockResolvedValueOnce(false);

        await deletePath('Projects/plan.md', 'file');

        expect(prepareTabsForPathDelete).not.toHaveBeenCalled();
        expect(window.go.desktop.App.DeletePath).not.toHaveBeenCalled();
    });

    test('leaves a vault item untouched when its open changes cannot be saved for archival', async () => {
        prepareTabsForPathDelete.mockResolvedValueOnce({ success: false, error: 'Save "Plan" before deleting it' });

        await deletePath('Projects', 'directory');

        expect(window.go.desktop.App.DeletePath).not.toHaveBeenCalled();
        expect(errorDialog).toHaveBeenCalledWith(
            'Couldn’t delete folder',
            'Save "Plan" before deleting it',
            'Save open files before deleting this folder.',
        );
    });

    describe('toggleDirectory', () => {
        test('should add directory to expanded set', () => {
            state.expandedDirs = new Set();
            toggleDirectory('folder');
            expect(getState('expandedDirs')).toContain('folder');
        });

        test('should remove directory from expanded set', () => {
            state.expandedDirs = new Set(['folder']);
            toggleDirectory('folder');
            expect(getState('expandedDirs')).not.toContain('folder');
        });
    });

    test('opens a canonical draw.io SVG in its diagram tab', () => {
        state.fileTreeData = [{
            name: 'architecture.drawio.svg',
            path: 'Diagrams/architecture.drawio.svg',
            type: 'file',
            mtime: 100,
        }];
        initFileTree();
        renderFileTree();

        const node = document.querySelector('.file-tree-node');
        expect(node.classList.contains('non-md')).toBe(false);
        node.click();

        expect(openTab).toHaveBeenCalledWith(
            'Diagrams/architecture.drawio.svg',
            'architecture.drawio.svg',
            'drawio',
            { path: 'Diagrams/architecture.drawio.svg' }
        );
    });

    test('opens an Excalidraw SVG in its own drawing tab', () => {
        state.fileTreeData = [{
            name: 'board.excalidraw.svg',
            path: 'Sketches/board.excalidraw.svg',
            type: 'file',
            mtime: 100,
        }];
        initFileTree();
        renderFileTree();

        const node = document.querySelector('.file-tree-node');
        expect(node.classList.contains('non-md')).toBe(false);
        node.click();

        expect(openTab).toHaveBeenCalledWith(
            'Sketches/board.excalidraw.svg',
            'board.excalidraw.svg',
            'excalidraw',
            { path: 'Sketches/board.excalidraw.svg' }
        );
    });

    test('selects a clicked directory without replacing the active document buffer', () => {
        state.fileTreeData = [{
            name: 'Projects', path: 'Projects', type: 'directory', children: [
                { name: 'plan.md', path: 'Projects/plan.md', type: 'file', mtime: 100 }
            ]
        }];
        state.selectedFilePath = 'Projects/plan.md';
        initFileTree();

        document.querySelector('.file-tree-item[data-path="Projects"] > .file-tree-node').click();

        expect(state.selectedTreePath).toBe('Projects');
        expect(state.selectedFilePath).toBe('Projects/plan.md');
        expect(document.querySelector('.file-tree-item[data-path="Projects"] > .file-tree-node').classList.contains('selected')).toBe(true);
        expect(document.querySelector('.file-tree-item[data-path="Projects/plan.md"] > .file-tree-node').classList.contains('selected')).toBe(false);
        expect(document.querySelector('.file-tree-item[data-path="Projects/plan.md"] > .file-tree-node').getAttribute('aria-current')).toBe('page');
        expect(saveSession).toHaveBeenCalled();
    });

    test('restoring nested file tabs does not overwrite the exact expanded-folder set', () => {
        state.fileTreeData = [
            {
                name: 'Projects', path: 'Projects', type: 'directory', children: [{
                    name: 'Alpha', path: 'Projects/Alpha', type: 'directory', children: [
                        { name: 'active.md', path: 'Projects/Alpha/active.md', type: 'file', mtime: 1 },
                    ],
                }],
            },
            {
                name: 'Archive', path: 'Archive', type: 'directory', children: [{
                    name: 'Old', path: 'Archive/Old', type: 'directory', children: [
                        { name: 'closed.md', path: 'Archive/Old/closed.md', type: 'file', mtime: 1 },
                    ],
                }],
            },
            {
                name: 'Manual', path: 'Manual', type: 'directory', children: [{
                    name: 'Kept', path: 'Manual/Kept', type: 'directory', children: [
                        { name: 'note.md', path: 'Manual/Kept/note.md', type: 'file', mtime: 1 },
                    ],
                }],
            },
        ];
        const restoredExpansion = new Set(['Manual', 'Manual/Kept']);
        state.expandedDirs = new Set(restoredExpansion);
        state.openTabs = [
            { id: 'Projects/Alpha/active.md', type: 'file', path: 'Projects/Alpha/active.md' },
            { id: 'Archive/Old/closed.md', type: 'file', path: 'Archive/Old/closed.md' },
        ];
        initFileTree();

        const activeTabListener = subscribe.mock.calls
            .find(([key]) => key === 'activeTabId')?.[1];
        expect(activeTabListener).toEqual(expect.any(Function));

        // restoreOpenTabs activates every restored tab before selecting the
        // persisted active one. None of those activations may rewrite the
        // user's folder configuration.
        for (const tabId of [
            'Projects/Alpha/active.md',
            'Archive/Old/closed.md',
            'Projects/Alpha/active.md',
        ]) {
            state.activeTabId = tabId;
            activeTabListener();
        }

        expect(state.expandedDirs).toEqual(restoredExpansion);
        expect(state.selectedFilePath).toBe('Projects/Alpha/active.md');
        expect(document.querySelector('.file-tree-item[data-path="Manual"]').classList.contains('expanded')).toBe(true);
        expect(document.querySelector('.file-tree-item[data-path="Manual/Kept"]').classList.contains('expanded')).toBe(true);
        expect(document.querySelector('.file-tree-item[data-path="Projects"]').classList.contains('expanded')).toBe(false);
        expect(document.querySelector('.file-tree-item[data-path="Archive"]').classList.contains('expanded')).toBe(false);
    });

    test('coalesces filesystem-triggered tree refreshes instead of polling continuously', async () => {
        jest.useFakeTimers();
        try {
            scheduleFileTreeRefresh(180);
            scheduleFileTreeRefresh(180);
            jest.advanceTimersByTime(179);
            expect(window.go.desktop.App.GetFileTree).not.toHaveBeenCalled();

            jest.advanceTimersByTime(1);
            await Promise.resolve();
            expect(window.go.desktop.App.GetFileTree).toHaveBeenCalledTimes(1);
        } finally {
            jest.useRealTimers();
        }
    });

    test('coalesced watcher refreshes publish the merged change scope; direct refreshes stay unscoped', async () => {
        const published = [];
        const listener = event => published.push(event.detail.changedPaths);
        document.addEventListener('vault-file-tree-refreshed', listener);
        jest.useFakeTimers();
        try {
            scheduleFileTreeRefresh(180, ['notes/a.md']);
            scheduleFileTreeRefresh(180, ['notes/a.md', 'img/b.png']);
            await jest.advanceTimersByTimeAsync(180);
            scheduleFileTreeRefresh(180, ['notes/c.md']);
            scheduleFileTreeRefresh(180, null);
            await jest.advanceTimersByTimeAsync(180);
        } finally {
            jest.useRealTimers();
        }
        await refreshFileTree();
        document.removeEventListener('vault-file-tree-refreshed', listener);
        expect(published).toEqual([['notes/a.md', 'img/b.png'], null, null]);
    });

    test('maps native file-manager drops to the containing vault folder', () => {
        state.fileTreeData = [{
            name: 'Projects', path: 'Projects', type: 'directory', children: [
                { name: 'plan.md', path: 'Projects/plan.md', type: 'file', mtime: 1 },
            ],
        }];
        state.expandedDirs = new Set(['Projects']);
        initFileTree();
        renderFileTree();

        const folder = document.querySelector('.file-tree-item[data-path="Projects"] > .file-tree-node');
        const file = document.querySelector('.file-tree-item[data-path="Projects/plan.md"] > .file-tree-node');
        const root = document.querySelector('.file-tree-root-dropzone');
        expect(externalDropTargetDirectory(folder)).toBe('Projects');
        expect(externalDropTargetDirectory(file)).toBe('Projects');
        expect(externalDropTargetDirectory(root)).toBe('');
        expect(externalDropTargetDirectory(document.body)).toBeNull();
    });

    test('copies native paths instead of moving them and expands the destination', async () => {
        state.fileTreeData = [{ name: 'Imported', path: 'Imported', type: 'directory', children: [] }];
        state.expandedDirs = new Set();
        window.go.desktop.App.CopyExternalPaths.mockResolvedValueOnce({
            success: true,
            paths: ['Imported/report.md', 'Imported/Assets'],
        });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce(state.fileTreeData);

        await expect(copyExternalDrop([
            'C:\\Users\\Writer\\report.md',
            'C:\\Users\\Writer\\Assets',
        ], 'Imported')).resolves.toBe(true);

        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenCalledWith([
            'C:\\Users\\Writer\\report.md',
            'C:\\Users\\Writer\\Assets',
        ], 'Imported', false);
        expect(window.go.desktop.App.MovePath).not.toHaveBeenCalled();
        expect(state.expandedDirs).toContain('Imported');
        expect(saveSession).toHaveBeenCalled();
        expect(statusBar.beginDelayedActivity).toHaveBeenCalledWith(1000);
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
    });

    test('registers the Wails native file drop callback for the file tree', async () => {
        state.fileTreeData = [{ name: 'Inbox', path: 'Inbox', type: 'directory', children: [] }];
        initFileTree();
        renderFileTree();
        let callback;
        const runtime = {
            OnFileDrop: jest.fn((handler) => { callback = handler; }),
        };
        const folder = document.querySelector('.file-tree-item[data-path="Inbox"] > .file-tree-node');
        const originalElementFromPoint = document.elementFromPoint;
        document.elementFromPoint = jest.fn().mockReturnValue(folder);
        window.go.desktop.App.CopyExternalPaths.mockResolvedValueOnce({ success: true, paths: ['Inbox/note.md'] });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce(state.fileTreeData);

        expect(initNativeFileDrops(runtime)).toBe(true);
        expect(runtime.OnFileDrop).toHaveBeenCalledWith(expect.any(Function), false);
        await callback(42, 84, ['/home/writer/note.md']);

        expect(confirmDialog).toHaveBeenCalledWith(
            'Import “note.md” into “Inbox”?',
            expect.stringContaining('will not be modified or removed'),
            false,
            false,
            {
                confirmLabel: 'Import to vault',
                cancelLabel: 'Cancel',
                icon: 'file-add',
            },
        );
        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenCalledWith(['/home/writer/note.md'], 'Inbox', false);

        // Markdown dropped anywhere outside the tree opens in place without a
        // question: vault notes by path, other files as external documents.
        const editor = document.createElement('div');
        editor.id = 'editor-container';
        document.body.append(editor);
        confirmDialog.mockClear();
        window.go.desktop.App.OpenDroppedMarkdownFiles.mockResolvedValueOnce({
            vaultPaths: ['Inbox/kept.md'],
            external: [{ id: 'external-7', name: 'README.md', path: '/home/writer/README.md', mtime: 7 }],
            skipped: [],
        });
        document.elementFromPoint = jest.fn().mockReturnValue(editor);
        await callback(10, 20, ['/vault/Inbox/kept.md', '/home/writer/README.md']);
        expect(confirmDialog).not.toHaveBeenCalled();
        expect(window.go.desktop.App.OpenDroppedMarkdownFiles)
            .toHaveBeenCalledWith(['/vault/Inbox/kept.md', '/home/writer/README.md']);
        expect(openTab).toHaveBeenCalledWith('Inbox/kept.md', 'kept.md', 'file', { path: 'Inbox/kept.md' });
        expect(openTab).toHaveBeenCalledWith('external:external-7', 'README.md', 'file', {
            path: '/home/writer/README.md', mtime: 7, externalFileId: 'external-7',
        });
        expect(state.externalFileTreeEntries.map(entry => entry.externalFileId)).toContain('external-7');

        // Other files dropped on the editor still ask; elsewhere they are ignored.
        confirmDialog.mockResolvedValueOnce(false);
        await callback(10, 20, ['/home/writer/photo.png']);
        expect(confirmDialog).toHaveBeenCalledWith('How should Figaro handle this drop?',
            expect.any(String), false, false, expect.objectContaining({ extraLabel: 'Insert path' }));
        confirmDialog.mockClear();
        document.elementFromPoint = jest.fn().mockReturnValue(document.body);
        await callback(10, 20, ['/home/writer/photo.png']);
        expect(confirmDialog).not.toHaveBeenCalled();
        editor.remove();
        document.elementFromPoint = originalElementFromPoint;
    });

    test('does not copy a native file-tree drop when import is cancelled', async () => {
        confirmDialog.mockResolvedValueOnce(false);

        await expect(copyExternalDrop(
            ['/home/writer/note.md'],
            'Inbox',
            { confirmTreeImport: true },
        )).resolves.toBe(false);

        expect(confirmDialog).toHaveBeenCalled();
        expect(window.go.desktop.App.CopyExternalPaths).not.toHaveBeenCalled();
        expect(statusBar.set).toHaveBeenCalledWith('Import cancelled');
    });

    test('asks before replacing a conflicting external drop', async () => {
        state.fileTreeData = [{ name: 'Imported', path: 'Imported', type: 'directory', children: [] }];
        window.go.desktop.App.CopyExternalPaths
            .mockResolvedValueOnce({
                success: false,
                conflicts: ['Imported/report.md'],
                error: 'One or more items already exist in the destination',
            })
            .mockResolvedValueOnce({ success: true, paths: ['Imported/report.md'] });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce(state.fileTreeData);
        confirmDialog.mockResolvedValueOnce('confirm');

        await expect(copyExternalDrop(['/home/writer/report.md'], 'Imported')).resolves.toBe(true);

        expect(confirmDialog).toHaveBeenCalledWith(
            'Replace existing item?',
            expect.stringContaining('“report.md”'),
            true,
            false,
            { confirmLabel: 'Replace' }
        );
        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenNthCalledWith(
            1, ['/home/writer/report.md'], 'Imported', false
        );
        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenNthCalledWith(
            2, ['/home/writer/report.md'], 'Imported', true
        );
    });

    test('warns and merges a dropped directory without replacing filename collisions', async () => {
        state.fileTreeData = [{ name: 'Imported', path: 'Imported', type: 'directory', children: [] }];
        window.go.desktop.App.CopyExternalPaths.mockResolvedValueOnce({
            success: false,
            conflicts: ['Imported/Assets'],
            directory_conflicts: ['Imported/Assets'],
            error: 'One or more items already exist in the destination',
        });
        window.go.desktop.App.MergeExternalPaths.mockResolvedValueOnce({
            success: true,
            paths: ['Imported/Assets'],
        });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce(state.fileTreeData);

        await expect(copyExternalDrop(['/home/writer/Assets'], 'Imported')).resolves.toBe(true);

        expect(confirmDialog).toHaveBeenCalledWith(
            'Destination directory already exists',
            expect.stringContaining('Merge the directory contents instead?'),
            false,
            false,
            expect.objectContaining({ confirmLabel: 'Merge contents', tone: 'warning' })
        );
        expect(window.go.desktop.App.MergeExternalPaths).toHaveBeenCalledWith(
            ['/home/writer/Assets'],
            'Imported'
        );
        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenCalledTimes(1);
    });

    test('leaves the destination unchanged when replacement is cancelled', async () => {
        window.go.desktop.App.CopyExternalPaths.mockResolvedValueOnce({
            success: false,
            conflicts: ['report.md'],
            error: 'One or more items already exist in the destination',
        });
        confirmDialog.mockResolvedValueOnce(false);

        await expect(copyExternalDrop(['/home/writer/report.md'], '')).resolves.toBe(false);

        expect(confirmDialog).toHaveBeenCalled();
        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenCalledTimes(1);
        expect(window.go.desktop.App.CopyExternalPaths).toHaveBeenCalledWith(
            ['/home/writer/report.md'], '', false
        );
    });

    test('opens CodeMirror-supported source files from the tree', async () => {
        state.fileTreeData = [{
            name: '_print.css',
            path: 'themes/_print.css',
            type: 'file',
            mtime: 100,
        }];
        initFileTree();
        renderFileTree();

        const node = document.querySelector('.file-tree-node');
        expect(node.classList.contains('non-md')).toBe(false);
        node.click();
        await testUtils.waitFor(0);

        expect(handleFileOpen).toHaveBeenCalledWith('themes/_print.css');
    });

    test('selects managed-only vault assets and opens them only on double-click or Open', async () => {
        window.go.desktop.App.OpenWithDefaultApplication.mockResolvedValue({ success: true });
        state.fileTreeData = [
            { name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 },
            { name: 'report.pdf', path: 'report.pdf', type: 'file', mtime: 2 },
        ];
        state.selectedFilePath = 'draft.md';
        initFileTree();
        renderFileTree();

        const pdf = document.querySelector('[data-path="report.pdf"] > .file-tree-node');
        expect(pdf.classList.contains('non-md')).toBe(false);
        expect(pdf.getAttribute('aria-disabled')).toBeNull();
        expect(pdf.getAttribute('title')).toBeNull();
        expect(pdf.getAttribute('aria-label')).toBe('report.pdf');
        const capabilityStatus = document.getElementById(pdf.getAttribute('aria-describedby'));
        expect(capabilityStatus.getAttribute('role')).toBe('tooltip');
        expect(capabilityStatus.textContent)
            .toBe('PDF document. Not editable in Figaro. Double-click to open with the default application.');
        pdf.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
        const tooltip = document.querySelector('.file-tree-capability-tooltip');
        expect(tooltip.classList.contains('ui-tooltip')).toBe(true);
        expect(tooltip.getAttribute('aria-hidden')).toBe('true');
        expect(tooltip.textContent)
            .toBe('PDF document. Not editable in Figaro. Double-click to open with the default application.');
        pdf.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
        expect(document.querySelector('.file-tree-capability-tooltip')).toBeNull();
        pdf.focus();
        expect(document.querySelector('.file-tree-capability-tooltip')?.textContent)
            .toBe('PDF document. Not editable in Figaro. Double-click to open with the default application.');
        pdf.blur();
        expect(document.querySelector('.file-tree-capability-tooltip')).toBeNull();
        pdf.click();

        expect(state.selectedTreePaths).toEqual(['report.pdf']);
        expect(state.selectedFilePath).toBe('draft.md');
        expect(document.querySelector('[data-path="report.pdf"] > .file-tree-node').classList.contains('selected')).toBe(true);
        expect(document.querySelector('[data-path="draft.md"] > .file-tree-node').classList.contains('selected')).toBe(false);
        expect(document.querySelector('[data-path="draft.md"] > .file-tree-node').getAttribute('aria-current')).toBe('page');
        expect(handleFileOpen).not.toHaveBeenCalled();
        expect(window.go.desktop.App.OpenWithDefaultApplication).not.toHaveBeenCalled();

        // A diagnostics/style refresh may replace the row between the two
        // physical clicks. The delegated second-click detail must still own
        // the managed-file activation without a stable native dblclick target.
        renderFileTree();
        document.querySelector('[data-path="report.pdf"] > .file-tree-node')
            .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 }));
        await testUtils.waitFor(0);
        expect(window.go.desktop.App.OpenWithDefaultApplication).toHaveBeenCalledTimes(1);
        expect(window.go.desktop.App.OpenWithDefaultApplication).toHaveBeenLastCalledWith('report.pdf');
        expect(statusBar.set).toHaveBeenCalledWith('Opened “report.pdf” with the default application');

        document.querySelector('[data-path="report.pdf"] > .file-tree-node').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
        const menu = document.querySelector('.context-menu');
        for (const action of ['cut', 'copy', 'rename', 'customize-style', 'reveal', 'delete']) {
            expect(menu.querySelector(`[data-action="${action}"]`).classList.contains('disabled')).toBe(false);
        }
        const open = menu.querySelector('[data-action="open-new-tab"]');
        expect(open.classList.contains('disabled')).toBe(false);
        expect(open.querySelector('.context-menu-item-label').textContent).toBe('Open');
        open.click();
        await testUtils.waitFor(0);
        expect(window.go.desktop.App.OpenWithDefaultApplication).toHaveBeenCalledTimes(2);
        expect(window.go.desktop.App.OpenWithDefaultApplication).toHaveBeenLastCalledWith('report.pdf');
    });

    test('marks file problems without replacing identity and routes activation to shared diagnostics', async () => {
        state.fileTreeData = [{
            name: 'Archive',
            path: 'Archive',
            type: 'directory',
            children: [{ name: 'large.md', path: 'Archive/large.md', type: 'file', mtime: 2 }],
        }];
        state.fileIssues = [{
            path: 'Archive/large.md',
            code: 'too_large',
            severity: 'warning',
            title: 'Too large for Figaro',
            detail: 'This file is 1.0 GB; Figaro did not read or index it.',
            guidance: 'Open it externally or reduce its size.',
            source: 'vault',
        }];
        initFileTree();
        renderFileTree();

        const collapsedFolder = document.querySelector('[data-path="Archive"] > .file-tree-node');
        expect(collapsedFolder.dataset.fileIssueCount).toBe('1');
        expect(collapsedFolder.querySelector('.node-issue-indicator')).toBeTruthy();

        state.expandedDirs = new Set(['Archive']);
        renderFileTree();
        const file = document.querySelector('[data-path="Archive/large.md"] > .file-tree-node');
        expect(file.classList).toContain('file-issue--warning');
        expect(file.querySelector('.node-icon')).toBeTruthy();
        expect(file.querySelector('.node-issue-indicator')).toBeTruthy();
        expect(document.getElementById(file.getAttribute('aria-describedby')).textContent)
            .toContain('The file was not changed. Press Enter for diagnostics.');
        file.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
        expect(document.querySelector('.file-tree-capability-tooltip')?.textContent)
            .toContain('This file is 1.0 GB; Figaro did not read or index it.');
        file.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));

        const openDiagnostics = jest.fn();
        document.addEventListener('vault-file-issues-open-requested', openDiagnostics, { once: true });
        file.click();
        await testUtils.waitFor(0);

        expect(handleFileOpen).not.toHaveBeenCalled();
        expect(openDiagnostics).toHaveBeenCalledWith(expect.objectContaining({
            detail: { path: 'Archive/large.md' },
        }));
    });

    test('reports a default-application failure without changing the current buffer', async () => {
        state.fileTreeData = [
            { name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 },
            { name: 'image.png', path: 'image.png', type: 'file', mtime: 2 },
        ];
        state.selectedFilePath = 'draft.md';
        window.go.desktop.App.OpenWithDefaultApplication.mockResolvedValueOnce({
            success: false,
            error: 'No associated application',
        });
        initFileTree();
        renderFileTree();

        document.querySelector('[data-path="image.png"] > .file-tree-node')
            .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 }));
        await testUtils.waitFor(0);

        expect(errorDialog).toHaveBeenCalledWith(
            'Couldn’t open file',
            'No associated application',
            'The file was not changed.',
        );
        expect(state.selectedFilePath).toBe('draft.md');
        expect(handleFileOpen).not.toHaveBeenCalled();
    });

    test('multi-selects mixed file types and cuts the complete selection to a folder', async () => {
        state.fileTreeData = [
            { name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 },
            { name: 'report.pdf', path: 'report.pdf', type: 'file', mtime: 2 },
            { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
        ];
        window.go.desktop.App.GetFileTree.mockResolvedValue(state.fileTreeData);
        window.go.desktop.App.MovePath
            .mockResolvedValueOnce({ success: true, old_path: 'draft.md', path: 'Archive/draft.md', updated_links: [] })
            .mockResolvedValueOnce({ success: true, old_path: 'report.pdf', path: 'Archive/report.pdf', updated_links: [] });
        initFileTree();
        renderFileTree();

        document.querySelector('[data-path="draft.md"] > .file-tree-node').click();
        document.querySelector('[data-path="report.pdf"] > .file-tree-node').dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            ctrlKey: true,
        }));
        expect(state.selectedTreePaths).toEqual(['draft.md', 'report.pdf']);
        expect(document.querySelector('[data-path="draft.md"] > .file-tree-node').classList.contains('selected')).toBe(true);
        expect(document.querySelector('[data-path="report.pdf"] > .file-tree-node').classList.contains('selected')).toBe(true);

        document.querySelector('[data-path="report.pdf"] > .file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));
        const menu = document.querySelector('.context-menu');
        expect(menu.querySelector('[data-action="cut"]').classList.contains('disabled')).toBe(false);
        expect(menu.querySelector('[data-action="copy"]').classList.contains('disabled')).toBe(false);
        expect(menu.querySelector('[data-action="rename"]').classList.contains('disabled')).toBe(true);
        expect(menu.querySelector('[data-action="delete"]').classList.contains('disabled')).toBe(true);
        menu.querySelector('[data-action="cut"]').click();
        for (const path of ['draft.md', 'report.pdf']) {
            const node = document.querySelector(`[data-path="${path}"] > .file-tree-node`);
            expect(node.classList.contains('cut-marked')).toBe(true);
            expect(node.querySelector('.node-cut-indicator')).not.toBeNull();
            expect(node.querySelector('.node-cut-status').textContent).toBe('Cut; ready to paste');
        }
        await expect(pasteInternalClipboard('Archive', 'directory')).resolves.toBe(true);

        expect(window.go.desktop.App.MovePath).toHaveBeenNthCalledWith(1, 'draft.md', 'Archive');
        expect(window.go.desktop.App.MovePath).toHaveBeenNthCalledWith(2, 'report.pdf', 'Archive');
        expect(window.go.desktop.App.CopyPath).not.toHaveBeenCalled();
        expect(document.querySelectorAll('.file-tree-node.cut-marked')).toHaveLength(0);
        await expect(pasteInternalClipboard('', 'root')).resolves.toBe(false);
    });

    test('retains only unresolved entries when a multi-cut partially fails', async () => {
        state.fileTreeData = [
            { name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 },
            { name: 'report.pdf', path: 'report.pdf', type: 'file', mtime: 2 },
            { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
        ];
        window.go.desktop.App.GetFileTree.mockResolvedValue(state.fileTreeData);
        window.go.desktop.App.MovePath
            .mockResolvedValueOnce({ success: true, old_path: 'draft.md', path: 'Archive/draft.md', updated_links: [] })
            .mockResolvedValueOnce({ success: false, error: 'Destination unavailable' })
            .mockResolvedValueOnce({ success: true, old_path: 'report.pdf', path: 'Archive/report.pdf', updated_links: [] });
        initFileTree();
        renderFileTree();

        expect(cutInternalPaths([
            { path: 'draft.md', type: 'file' },
            { path: 'report.pdf', type: 'file' },
        ])).toBe(true);
        await expect(pasteInternalClipboard('Archive', 'directory')).resolves.toBe(false);
        expect(document.querySelector('[data-path="draft.md"] > .file-tree-node').classList.contains('cut-marked')).toBe(false);
        expect(document.querySelector('[data-path="report.pdf"] > .file-tree-node').classList.contains('cut-marked')).toBe(true);
        await expect(pasteInternalClipboard('Archive', 'directory')).resolves.toBe(true);
        expect(document.querySelectorAll('.file-tree-node.cut-marked')).toHaveLength(0);

        expect(window.go.desktop.App.MovePath).toHaveBeenNthCalledWith(1, 'draft.md', 'Archive');
        expect(window.go.desktop.App.MovePath).toHaveBeenNthCalledWith(2, 'report.pdf', 'Archive');
        expect(window.go.desktop.App.MovePath).toHaveBeenNthCalledWith(3, 'report.pdf', 'Archive');
    });

    test('cancels the visible cut clipboard with Escape while the tree is focused', async () => {
        state.fileTreeData = [{ name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 }];
        initFileTree();
        renderFileTree();
        const node = document.querySelector('[data-path="draft.md"] > .file-tree-node');
        node.focus();

        expect(cutInternalPath('draft.md', 'file')).toBe(true);
        expect(node.classList.contains('cut-marked')).toBe(true);
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        node.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        expect(node.classList.contains('cut-marked')).toBe(false);
        expect(statusBar.set).toHaveBeenCalledWith('Cut cancelled');
        await expect(pasteInternalClipboard('', 'root')).resolves.toBe(false);
    });

    test('replacing Cut with Copy removes every cut marker', () => {
        state.fileTreeData = [
            { name: 'draft.md', path: 'draft.md', type: 'file', mtime: 1 },
            { name: 'report.pdf', path: 'report.pdf', type: 'file', mtime: 2 },
        ];
        initFileTree();
        renderFileTree();

        cutInternalPath('draft.md', 'file');
        expect(document.querySelector('[data-path="draft.md"] > .file-tree-node').classList.contains('cut-marked')).toBe(true);
        copyInternalPath('report.pdf', 'file');
        expect(document.querySelectorAll('.file-tree-node.cut-marked')).toHaveLength(0);
    });

    test('opens a root context menu when right-clicking empty file-tree space', () => {
        state.fileTreeData = [];
        initFileTree();

        const tree = document.getElementById('file-tree');
        tree.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            clientX: 32,
            clientY: 48,
        }));

        const menu = document.querySelector('.context-menu');
        expect(menu).not.toBeNull();
        expect(menu.getAttribute('role')).toBe('menu');
        expect(menu.getAttribute('aria-label')).toBe('File actions for vault root');
        expect([...menu.querySelectorAll('[data-action]')].map(item => item.dataset.action)).toEqual([
            'open-new-tab', 'merge-notes',
            'cut', 'copy', 'paste',
            'new-file', 'new-drawio', 'new-excalidraw', 'new-folder', 'rename', 'customize-style', 'toggle-pin', 'reveal', 'delete',
        ]);
        expect(menu.querySelector('[data-action="new-file"]').classList.contains('disabled')).toBe(false);
        for (const action of ['open-new-tab', 'merge-notes', 'cut', 'copy', 'paste', 'rename', 'customize-style', 'toggle-pin', 'reveal', 'delete']) {
            expect(menu.querySelector(`[data-action="${action}"]`).classList.contains('disabled')).toBe(true);
            expect(menu.querySelector(`[data-action="${action}"]`).getAttribute('role')).toBe('menuitem');
        }
        expect(document.activeElement).toBe(menu.querySelector('[data-action="new-file"]'));
        expect(state.contextTargetType).toBe('root');
        expect(state.contextTargetPath).toBe('');
    });

    test('restores context-menu focus after a diagnostics refresh remounts its tree row', async () => {
        state.fileTreeData = [{ name: 'Projects', path: 'Projects', type: 'directory', children: [] }];
        initFileTree();
        renderFileTree();

        document.querySelector('[data-path="Projects"] > .file-tree-node').dispatchEvent(
            new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
        );
        renderFileTree();
        document.querySelector('.context-menu [data-action="customize-style"]').click();
        await testUtils.waitFor(0);

        expect(fileTreeStyleDialog).toHaveBeenCalledWith(expect.objectContaining({
            name: 'Projects',
            type: 'directory',
        }));
        expect(document.activeElement).toBe(
            document.querySelector('[data-path="Projects"] > .file-tree-node'),
        );
    });

    test('opens the selected file actions with Shift+F10 and navigates them by keyboard', () => {
        state.fileTreeData = [{ name: 'Welcome.md', path: 'Welcome.md', type: 'file', mtime: 1 }];
        state.selectedTreePath = 'Welcome.md';
        initFileTree();
        renderFileTree();

        const selectedNode = document.querySelector('[data-path="Welcome.md"] > .file-tree-node');
        selectedNode.focus();
        selectedNode.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'F10',
            shiftKey: true,
            bubbles: true,
            cancelable: true,
        }));

        const menu = document.querySelector('.context-menu');
        expect(menu.getAttribute('role')).toBe('menu');
        expect(menu.getAttribute('aria-label')).toBe('File actions for Welcome.md');
        expect(document.activeElement).toBe(menu.querySelector('[data-action="open-new-tab"]'));

        menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
        expect(document.activeElement).toBe(menu.querySelector('[data-action="delete"]'));
        menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

        expect(document.querySelector('.context-menu')).toBeNull();
        expect(document.activeElement).toBe(selectedNode);
    });

    test('opens rename for the focused file-tree row with F2', async () => {
        state.fileTreeData = [{ name: 'draft.md', path: 'notes/draft.md', type: 'file', mtime: 1 }];
        state.selectedTreePath = 'notes/draft.md';
        renamePathDialog.mockResolvedValueOnce('final.md');
        window.go.desktop.App.RenamePathWithLinkUpdates.mockResolvedValueOnce({
            success: true,
            old_path: 'notes/draft.md',
            path: 'notes/final.md',
            updated_links: [],
        });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce([
            { name: 'final.md', path: 'notes/final.md', type: 'file', mtime: 2 },
        ]);
        initFileTree();
        renderFileTree();

        const node = document.querySelector('[data-path="notes/draft.md"] > .file-tree-node');
        cutInternalPath('notes/draft.md', 'file');
        expect(node.classList.contains('cut-marked')).toBe(true);
        node.focus();
        const event = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true });
        node.dispatchEvent(event);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(event.defaultPrevented).toBe(true);
        expect(renamePathDialog).toHaveBeenCalledWith('notes/draft.md', 'file');
        expect(window.go.desktop.App.PreviewRenamePath).toHaveBeenCalledWith('notes/draft.md', 'notes/final.md');
        expect(moveWritingPaths).toHaveBeenCalledTimes(1);
        expect(window.go.desktop.App.RenamePathWithLinkUpdates)
            .toHaveBeenCalledWith('notes/draft.md', 'notes/final.md', false);
        expect(statusBar.beginDelayedActivity).toHaveBeenCalledWith(1000);
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
        expect(document.querySelector('[data-path="notes/final.md"] > .file-tree-node').classList.contains('cut-marked')).toBe(true);
    });

    test('runs the confirmed recovery-aware delete workflow from the Delete key', async () => {
        window.go.desktop.App.DeletePath.mockResolvedValue({ success: true });
        state.fileTreeData = [{ name: 'draft.md', path: 'notes/draft.md', type: 'file', mtime: 1 }];
        state.selectedTreePath = 'notes/draft.md';
        initFileTree();
        renderFileTree();

        const node = document.querySelector('[data-path="notes/draft.md"] > .file-tree-node');
        node.focus();
        const event = new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true });
        node.dispatchEvent(event);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(event.defaultPrevented).toBe(true);
        expect(confirmDialog).toHaveBeenCalledWith(
            'Delete from vault?', expect.stringContaining('local Git history'), true, false,
            { confirmLabel: 'Delete', cancelLabel: 'Keep' },
        );
        expect(window.go.desktop.App.DeletePath).toHaveBeenCalledWith('notes/draft.md');
    });

    test('uses one roving treeitem and standard arrows across visible folders and files', () => {
        state.fileTreeData = [{
            name: 'Projects', path: 'Projects', type: 'directory', children: [
                { name: 'plan.md', path: 'Projects/plan.md', type: 'file', mtime: 1 },
                { name: 'spec.md', path: 'Projects/spec.md', type: 'file', mtime: 2 },
            ],
        }, { name: 'Archive.md', path: 'Archive.md', type: 'file', mtime: 3 }];
        initFileTree();
        renderFileTree();

        const tree = document.getElementById('file-tree');
        const node = path => tree.querySelector(`[data-path="${path}"] > .file-tree-node`);
        const press = key => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
            key, bubbles: true, cancelable: true,
        }));

        expect(tree.getAttribute('role')).toBe('tree');
        expect(tree.getAttribute('aria-multiselectable')).toBe('true');
        expect(tree.tabIndex).toBe(-1);
        expect(node('Projects').getAttribute('role')).toBe('treeitem');
        expect(node('Projects').getAttribute('aria-level')).toBe('1');
        expect(node('Projects').getAttribute('aria-expanded')).toBe('false');
        expect(node('Projects').tabIndex).toBe(0);
        expect([...tree.querySelectorAll('[role="treeitem"][tabindex="0"]')]).toHaveLength(1);

        node('Projects').focus();
        press('ArrowRight');
        expect(node('Projects').getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).toBe(node('Projects'));
        expect(node('Projects/plan.md').getAttribute('aria-level')).toBe('2');

        press('ArrowRight');
        expect(document.activeElement).toBe(node('Projects/plan.md'));
        press('ArrowDown');
        expect(document.activeElement).toBe(node('Projects/spec.md'));
        expect(state.selectedTreePath).toBe('Projects/spec.md');
        expect(node('Projects/spec.md').getAttribute('aria-selected')).toBe('false');
        press(' ');
        expect(state.selectedTreePaths).toEqual(['Projects/spec.md']);
        expect(node('Projects/spec.md').getAttribute('aria-selected')).toBe('true');
        expect(node('Projects/spec.md').classList.contains('selected')).toBe(true);
        expect(handleFileOpen).not.toHaveBeenCalledWith('Projects/spec.md');

        press('ArrowLeft');
        expect(document.activeElement).toBe(node('Projects'));
        press('End');
        expect(document.activeElement).toBe(node('Archive.md'));
        press('Home');
        expect(document.activeElement).toBe(node('Projects'));
        press('Enter');
        expect(node('Projects').getAttribute('aria-expanded')).toBe('false');
        expect(node('Projects/plan.md')).toBeNull();
        expect(document.activeElement).toBe(node('Projects'));

        press('End');
        press('Enter');
        expect(handleFileOpen).toHaveBeenCalledWith('Archive.md');
    });

    test('cursor-only tab publications leave mounted tree DOM alone while dirty markers still update', () => {
        state.fileTreeData = [{ name: 'note.md', path: 'note.md', type: 'file', mtime: 1 }];
        const original = [{ id: 'note.md', path: 'note.md', type: 'file', dirty: false }];
        state.openTabs = original;
        initFileTree();
        renderFileTree();
        const notify = subscribe.mock.calls.find(([key]) => key === 'tabPresentation')[1];
        const tree = document.getElementById('file-tree');
        const query = jest.spyOn(tree, 'querySelectorAll');
        try {
            for (let head = 1; head <= 100; head++) {
                const previous = state.openTabs;
                state.openTabs = [{ ...original[0], cursorState: { anchor: head, head } }];
                notify(state.openTabs, previous);
            }
            expect(query).not.toHaveBeenCalled();
            const previous = state.openTabs;
            state.openTabs = [{ ...previous[0], dirty: true }];
            notify(state.openTabs, previous);
            const node = tree.querySelector('.file-tree-node');
            expect(node.classList.contains('dirty-buffer')).toBe(true);
            expect(node.querySelector('.node-dirty-status').textContent).toBe('Unsaved changes');
            state.openTabs = original;
            notify(original, [{ ...original[0], dirty: true }]);
            expect(node.classList.contains('dirty-buffer')).toBe(false);
            expect(node.querySelector('.node-dirty-status')).toBeNull();
        } finally { query.mockRestore(); }
    });

    test('keeps every row reachable while bounding a large mounted tree window', async () => {
        state.fileTreeData = Array.from({ length: 600 }, (_, index) => ({
            name: `note-${String(index).padStart(3, '0')}.md`,
            path: `note-${String(index).padStart(3, '0')}.md`,
            type: 'file',
            mtime: index,
        }));
        initFileTree();
        renderFileTree();

        const tree = document.getElementById('file-tree');
        expect(tree.querySelectorAll('.file-tree-node')).toHaveLength(160);
        tree.scrollTop = 599 * 26;
        tree.dispatchEvent(new Event('scroll'));
        await testUtils.waitFor(20);
        expect(tree.querySelector('[data-path="note-599.md"] > .file-tree-node')).not.toBeNull();

        tree.querySelector('.file-tree-node').focus();
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'End', bubbles: true, cancelable: true,
        }));
        expect(document.activeElement.closest('.file-tree-item').dataset.path).toBe('note-599.md');
        expect(document.activeElement.getAttribute('aria-level')).toBe('1');
        expect(tree.querySelectorAll('.file-tree-node')).toHaveLength(160);
    });

    test('retains a tab switch and dirty state when a virtualized row mounts later', async () => {
        state.fileTreeData = Array.from({ length: 600 }, (_, index) => ({
            name: `note-${String(index).padStart(3, '0')}.md`,
            path: `note-${String(index).padStart(3, '0')}.md`,
            type: 'file',
            mtime: index,
        }));
        state.selectedFilePath = 'note-000.md';
        state.openTabs = [
            { id: 'note-000.md', type: 'file', path: 'note-000.md', dirty: false },
            { id: 'note-599.md', type: 'file', path: 'note-599.md', dirty: true },
        ];
        initFileTree();
        renderFileTree();

        const tree = document.getElementById('file-tree');
        state.selectedFilePath = 'note-599.md';
        syncFileTreeTabMarkers();
        cutInternalPath('note-599.md', 'file');
        tree.scrollTop = 599 * 26;
        tree.dispatchEvent(new Event('scroll'));
        await testUtils.waitFor(20);

        const current = tree.querySelector('[data-path="note-599.md"] > .file-tree-node');
        expect(current).not.toBeNull();
        expect(current.classList.contains('selected')).toBe(false);
        expect(current.classList.contains('dirty-buffer')).toBe(true);
        expect(current.classList.contains('cut-marked')).toBe(true);
        expect(current.getAttribute('aria-current')).toBe('page');
        expect(current.getAttribute('aria-selected')).toBe('false');
        expect(current.querySelector('.node-dirty-status').textContent).toBe('Unsaved changes');
        expect(current.querySelector('.node-cut-status').textContent).toBe('Cut; ready to paste');
    });

    test('keeps the same action order for files, folders, and the vault root', () => {
        const actionsFor = options => {
            const surface = document.createElement('div');
            surface.innerHTML = buildFileTreeContextMenuHTML(options);
            return [...surface.querySelectorAll('[data-action]')].map(item => item.dataset.action);
        };
        const expectedActions = [
            'open-new-tab', 'merge-notes',
            'cut', 'copy', 'paste',
            'new-file', 'new-drawio', 'new-excalidraw', 'new-folder', 'rename', 'customize-style', 'toggle-pin', 'reveal', 'delete',
        ];

        expect(actionsFor({ type: 'root' })).toEqual(expectedActions);
        expect(actionsFor({ type: 'directory', path: 'notes' })).toEqual(expectedActions);
        expect(actionsFor({ type: 'file', path: 'notes/report.md', selectedPaths: ['notes/other.md'] })).toEqual(expectedActions);
    });

    test('enables Merge Notes only when at least two Markdown notes are selected', () => {
        const mergeAction = options => {
            const surface = document.createElement('div');
            surface.innerHTML = buildFileTreeContextMenuHTML(options);
            return surface.querySelector('[data-action="merge-notes"]');
        };

        const oneSelected = mergeAction({
            type: 'file',
            path: 'notes/report.md',
            selectedPaths: ['notes/report.md'],
            openPath: 'notes/other.md',
        });
        expect(oneSelected.disabled).toBe(true);
        expect(oneSelected.getAttribute('aria-disabled')).toBe('true');

        const twoSelected = mergeAction({
            type: 'file',
            path: 'notes/report.md',
            selectedPaths: ['notes/report.md', 'notes/other.md'],
        });
        expect(twoSelected.disabled).toBe(false);
        expect(twoSelected.hasAttribute('aria-disabled')).toBe(false);

        const noteAndFolder = mergeAction({
            type: 'file',
            path: 'notes/report.md',
            selectedPaths: ['notes/report.md', 'notes/archive'],
        });
        expect(noteAndFolder.disabled).toBe(true);
    });

    test('names external removal honestly and disables vault-only mutations', () => {
        const surface = document.createElement('div');
        surface.innerHTML = buildFileTreeContextMenuHTML({
            type: 'file',
            path: '/home/writer/outside.md',
            external: true,
        });

        expect(surface.querySelector('[data-action="delete"]').textContent).toContain('Remove from file tree');
        expect(surface.querySelector('[data-action="delete"]').classList.contains('danger')).toBe(false);
        expect(surface.querySelectorAll('[data-action="delete"]')).toHaveLength(1);
        for (const action of ['cut', 'copy', 'rename', 'customize-style', 'toggle-pin', 'reveal']) {
            expect(surface.querySelector(`[data-action="${action}"]`).classList.contains('disabled')).toBe(true);
        }
    });

    test('copies an internal folder to its original parent and selects the uniquely named copy', async () => {
        state.fileTreeData = [{
            name: 'Projects', path: 'Projects', type: 'directory', children: [
                { name: 'plan.md', path: 'Projects/plan.md', type: 'file', mtime: 1 },
            ],
        }];
        window.go.desktop.App.CopyPath.mockResolvedValueOnce({ success: true, path: 'Projects copy' });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce([
            ...state.fileTreeData,
            { name: 'Projects copy', path: 'Projects copy', type: 'directory', children: [] },
        ]);

        expect(copyInternalPath('Projects', 'directory')).toBe(true);
        await expect(pasteInternalClipboard('', 'root')).resolves.toBe(true);

        expect(prepareTabsForPathCopy).toHaveBeenCalledWith('Projects');
        expect(window.go.desktop.App.CopyPath).toHaveBeenCalledWith('Projects', '');
        expect(window.go.desktop.App.GetFileTree).toHaveBeenCalledTimes(1);
        expect(prepareTabsForPathCopy.mock.invocationCallOrder[0]).toBeLessThan(
            window.go.desktop.App.CopyPath.mock.invocationCallOrder[0]
        );
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
        expect(state.selectedTreePath).toBe('Projects copy');
        expect(messageDialog).not.toHaveBeenCalled();
    });

    test('cuts and pastes through the existing safe move workflow, then clears the clipboard', async () => {
        state.fileTreeData = [
            { name: 'Draft.md', path: 'Draft.md', type: 'file', mtime: 1 },
            { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
        ];
        window.go.desktop.App.MovePath.mockResolvedValueOnce({
            success: true,
            old_path: 'Draft.md',
            path: 'Archive/Draft.md',
            updated_links: [],
        });

        expect(cutInternalPath('Draft.md', 'file')).toBe(true);
        await expect(pasteInternalClipboard('Archive', 'directory')).resolves.toBe(true);

        expect(prepareTabsForPathMove).toHaveBeenCalledWith('Draft.md');
        expect(window.go.desktop.App.MovePath).toHaveBeenCalledWith('Draft.md', 'Archive');
        expect(window.go.desktop.App.CopyPath).not.toHaveBeenCalled();
        expect(state.expandedDirs).toContain('Archive');
        await expect(pasteInternalClipboard('', 'root')).resolves.toBe(false);
    });

    test('retains a cut item after a failed move so Paste can be retried', async () => {
        state.fileTreeData = [
            { name: 'Draft.md', path: 'Draft.md', type: 'file', mtime: 1 },
            { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
        ];
        window.go.desktop.App.MovePath
            .mockResolvedValueOnce({ success: false, error: 'Destination unavailable' })
            .mockResolvedValueOnce({ success: true, old_path: 'Draft.md', path: 'Archive/Draft.md', updated_links: [] });

        cutInternalPath('Draft.md', 'file');
        await expect(pasteInternalClipboard('Archive', 'directory')).resolves.toBe(false);
        await expect(pasteInternalClipboard('Archive', 'directory')).resolves.toBe(true);

        expect(window.go.desktop.App.MovePath).toHaveBeenCalledTimes(2);
        expect(errorDialog).toHaveBeenCalledWith(
            'Couldn’t move item', 'Destination unavailable', 'The item could not be moved.',
        );
    });

    test('marks a pending internal copy busy and schedules its spinner for one second', async () => {
        const copying = deferred();
        const finishActivity = jest.fn();
        state.fileTreeData = [{ name: 'note.md', path: 'note.md', type: 'file', mtime: 1 }];
        window.go.desktop.App.CopyPath.mockReturnValueOnce(copying.promise);
        statusBar.beginDelayedActivity.mockReturnValueOnce(finishActivity);

        copyInternalPath('note.md', 'file');
        const pending = pasteInternalClipboard('', 'root');
        await Promise.resolve();

        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('true');
        expect(statusBar.beginDelayedActivity).toHaveBeenCalledWith(1000);

        window.go.desktop.App.GetFileTree.mockResolvedValueOnce(state.fileTreeData);
        copying.resolve({ success: true, path: 'note copy.md' });
        await expect(pending).resolves.toBe(true);

        expect(finishActivity).toHaveBeenCalledTimes(1);
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
    });

    test('refuses to paste a folder into itself or a descendant before calling the backend', async () => {
        copyInternalPath('Projects', 'directory');

        await expect(pasteInternalClipboard('Projects/Archive', 'directory')).resolves.toBe(false);

        expect(window.go.desktop.App.CopyPath).not.toHaveBeenCalled();
        expect(messageDialog).toHaveBeenCalledWith(
            'Operation refused',
            'A folder cannot be copied into itself or one of its descendants because that would cause a recursive copy. Select its parent folder to create a sibling copy instead.',
            { icon: 'warning', tone: 'warning' }
        );
        expect(isInvalidCopyDestination('Projects', 'Projects')).toBe(true);
        expect(isInvalidCopyDestination('Projects', 'Projects/Archive')).toBe(true);
        expect(isInvalidCopyDestination('Projects', '')).toBe(false);
    });

    test('does not copy stale disk content when a dirty source cannot be saved', async () => {
        copyInternalPath('Projects', 'directory');
        prepareTabsForPathCopy.mockResolvedValueOnce({
            success: false,
            error: 'Could not save "plan.md" before copying it',
        });

        await expect(pasteInternalClipboard('', 'root')).resolves.toBe(false);

        expect(window.go.desktop.App.CopyPath).not.toHaveBeenCalled();
        expect(errorDialog).toHaveBeenCalledWith(
            'Couldn’t copy item',
            'Could not save "plan.md" before copying it',
            'The source could not be saved before copying.'
        );
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
    });

    test('uses a folder as the paste destination and a file parent as the paste destination', () => {
        expect(internalPasteTargetDirectory('Archive', 'directory')).toBe('Archive');
        expect(internalPasteTargetDirectory('Archive/readme.md', 'file')).toBe('Archive');
        expect(internalPasteTargetDirectory('readme.md', 'file')).toBe('');
        expect(internalPasteTargetDirectory('', 'root')).toBe('');
    });

    test('supports Ctrl/Cmd+C and Ctrl/Cmd+V while the file tree is focused', async () => {
        state.fileTreeData = [
            { name: 'note.md', path: 'note.md', type: 'file', mtime: 1 },
            { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
        ];
        state.selectedTreePath = 'note.md';
        window.go.desktop.App.CopyPath.mockResolvedValueOnce({ success: true, path: 'Archive/note.md' });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce(state.fileTreeData);
        initFileTree();

        const tree = document.getElementById('file-tree');
        tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true, cancelable: true }));
        state.selectedTreePath = 'Archive';
        tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', ctrlKey: true, bubbles: true, cancelable: true }));
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(window.go.desktop.App.CopyPath).toHaveBeenCalledWith('note.md', 'Archive');
    });

    test('supports Ctrl/Cmd+X then Ctrl/Cmd+V as a keyboard move', async () => {
        state.fileTreeData = [
            { name: 'note.md', path: 'note.md', type: 'file', mtime: 1 },
            { name: 'Archive', path: 'Archive', type: 'directory', children: [] },
        ];
        state.selectedTreePath = 'note.md';
        window.go.desktop.App.MovePath.mockResolvedValueOnce({
            success: true, old_path: 'note.md', path: 'Archive/note.md', updated_links: [],
        });
        initFileTree();

        const tree = document.getElementById('file-tree');
        tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', ctrlKey: true, bubbles: true, cancelable: true }));
        state.selectedTreePath = 'Archive';
        tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', ctrlKey: true, bubbles: true, cancelable: true }));
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(window.go.desktop.App.MovePath).toHaveBeenCalledWith('note.md', 'Archive');
        expect(window.go.desktop.App.CopyPath).not.toHaveBeenCalled();
    });

    test('keeps a root action surface below a short file list', () => {
        state.fileTreeData = [{ name: 'only-note.md', path: 'only-note.md', type: 'file', mtime: 1 }];
        initFileTree();
        renderFileTree();

        const rootSurface = document.querySelector('.file-tree-root-dropzone');
        expect(rootSurface).not.toBeNull();
        rootSurface.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            clientX: 28,
            clientY: 180,
        }));

        expect(document.querySelector('.context-menu').textContent).toContain('New File');
        expect(state.contextTargetType).toBe('root');
    });

    test('selects the vault root surface for keyboard paste', () => {
        state.fileTreeData = [{ name: 'Folder', path: 'Folder', type: 'directory', children: [] }];
        state.selectedTreePath = 'Folder';
        initFileTree();

        document.querySelector('.file-tree-root-dropzone').click();

        expect(state.selectedTreePath).toBeNull();
        expect(document.activeElement).toBe(document.getElementById('file-tree'));
        expect(saveSession).toHaveBeenCalled();
    });

    test('keeps preview commands out of the compact file-tree menu and shows keyboard hints', () => {
        state.fileTreeData = [{ name: 'report.md', path: 'notes/report.md', type: 'file', mtime: 100 }];
        initFileTree();
        renderFileTree();

        document.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));

        const menu = document.querySelector('.context-menu');
        expect(menu.textContent).not.toContain('Preview Raw Text');
        expect(menu.textContent).not.toContain('Preview PDF');
        expect(menu.querySelector('[data-action="cut"] .context-menu-item-shortcut').textContent).toMatch(/X$/);
        expect(menu.querySelector('[data-action="copy"] .context-menu-item-shortcut').textContent).toMatch(/C$/);
        expect(menu.querySelector('[data-action="paste"] .context-menu-item-shortcut').textContent).toMatch(/V$/);
        expect(menu.querySelector('[data-action="rename"] .context-menu-item-shortcut').textContent).toBe('F2');
        expect(menu.querySelector('[data-action="delete"] .context-menu-item-shortcut').textContent).toBe('Delete');
    });

    test('creates a non-Markdown file without appending .md or Markdown starter content', async () => {
        state.fileTreeData = [];
        newNoteDialog.mockResolvedValueOnce('print.css');
        window.go.desktop.App.CreateFile.mockResolvedValueOnce({ success: true, path: 'print.css' });
        initFileTree();

        const tree = document.getElementById('file-tree');
        tree.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
        document.querySelector('.context-menu [data-action="new-file"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(window.go.desktop.App.CreateFile).toHaveBeenCalledWith('print.css', '');
        expect(handleFileOpen).toHaveBeenCalledWith('print.css');
    });

    test('creates a named Excalidraw drawing from the context menu and opens it', async () => {
        state.fileTreeData = [];
        promptDialog.mockResolvedValueOnce('whiteboard');
        window.go.desktop.App.CreateFile.mockResolvedValueOnce({ success: true, path: 'whiteboard.excalidraw.svg', mtime: 7 });
        initFileTree();

        const tree = document.getElementById('file-tree');
        tree.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
        document.querySelector('.context-menu [data-action="new-excalidraw"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(promptDialog).toHaveBeenCalledWith(
            'New Excalidraw drawing',
            expect.any(String),
            'Untitled.excalidraw.svg',
            expect.objectContaining({ confirmLabel: 'Create drawing' }),
        );
        expect(window.go.desktop.App.CreateFile).toHaveBeenCalledWith('whiteboard.excalidraw.svg', '');
        expect(openTab).toHaveBeenCalledWith(
            'whiteboard.excalidraw.svg',
            'whiteboard.excalidraw.svg',
            'excalidraw',
            { path: 'whiteboard.excalidraw.svg', mtime: 7 },
        );
    });

    test('opens a same-folder punctuation variant instead of creating it by default', async () => {
        state.fileTreeData = [{
            name: 'notes', path: 'notes', type: 'directory', children: [
                { name: 'InnerSource.md', path: 'notes/InnerSource.md', type: 'file', mtime: 1 },
            ],
        }];
        newNoteDialog.mockResolvedValueOnce('Inner Source.md');
        confirmDialog.mockResolvedValueOnce('confirm');
        initFileTree();
        renderFileTree();

        document.querySelector('.file-tree-item[data-path="notes"] .file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));
        document.querySelector('.context-menu [data-action="new-file"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(confirmDialog).toHaveBeenCalledWith(
            'Similar note name',
            expect.stringContaining('notes/InnerSource.md'),
            false,
            false,
            expect.objectContaining({ confirmLabel: 'Open existing', extraLabel: 'Create anyway' })
        );
        expect(handleFileOpen).toHaveBeenCalledWith('notes/InnerSource.md');
        expect(window.go.desktop.App.CreateFile).not.toHaveBeenCalled();
    });

    test('renames a tree item and refreshes tabs whose backlinks were rewritten', async () => {
        state.fileTreeData = [{ name: 'draft.md', path: 'notes/draft.md', type: 'file', mtime: 100 }];
        state.selectedFilePath = 'notes/draft.md';
        state.selectedTreePaths = ['notes/draft.md'];
        renamePathDialog.mockResolvedValueOnce('final.md');
        window.go.desktop.App.PreviewRenamePath.mockResolvedValueOnce({
            success: true,
            updated_links: ['notes/references.md'],
        });
        confirmDialog.mockImplementationOnce(async () => {
            expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
            return 'confirm';
        });
        window.go.desktop.App.RenamePathWithLinkUpdates.mockResolvedValueOnce({
            success: true,
            old_path: 'notes/draft.md',
            path: 'notes/final.md',
            updated_links: ['notes/references.md'],
        });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce([{
            name: 'final.md', path: 'notes/final.md', type: 'file', mtime: 100,
        }]);
        initFileTree();
        renderFileTree();

        document.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));
        document.querySelector('.context-menu [data-action="rename"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(renamePathDialog).toHaveBeenCalledWith('notes/draft.md', 'file');
        expect(prepareTabsForPathMove).toHaveBeenCalledWith('notes/draft.md');
        expect(confirmDialog).toHaveBeenCalledWith(
            'Update Markdown references?',
            expect.stringMatching(/1 Markdown note references.*draft\.md.*final\.md/),
            false,
            false,
            expect.objectContaining({
                confirmLabel: 'Update references',
                extraLabel: 'Keep references unchanged',
                cancelLabel: 'Cancel rename',
            }),
        );
        expect(window.go.desktop.App.RenamePathWithLinkUpdates)
            .toHaveBeenCalledWith('notes/draft.md', 'notes/final.md', true);
        expect(updateTabsForMovedPath).toHaveBeenCalledWith('notes/draft.md', 'notes/final.md');
        expect(refreshTabsForUpdatedLinks).toHaveBeenCalledWith(['notes/references.md']);
        expect(state.selectedFilePath).toBe('notes/final.md');
        expect(state.selectedTreePaths).toEqual(['notes/final.md']);
    });

    test('reports each pending stage of a CSS rename without an incoming-reference dialog', async () => {
        const saves = deferred(), preview = deferred(), writing = deferred(), rename = deferred(), refresh = deferred();
        state.fileTreeData = [{ name: 'print.css', path: 'styles/print.css', type: 'file' }];
        renamePathDialog.mockResolvedValueOnce('report.css');
        prepareTabsForPathMove.mockReturnValueOnce(saves.promise);
        window.go.desktop.App.PreviewRenamePath.mockReturnValueOnce(preview.promise);
        moveWritingPaths.mockImplementationOnce(async operation => { await writing.promise; return operation(); });
        window.go.desktop.App.RenamePathWithLinkUpdates.mockReturnValueOnce(rename.promise);
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce([
            { name: 'report.css', path: 'styles/report.css', type: 'file' },
        ]);
        refreshTabsForUpdatedLinks.mockReturnValueOnce(refresh.promise);
        initFileTree();
        renderFileTree();
        document.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
        document.querySelector('.context-menu [data-action="rename"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(statusBar.set).toHaveBeenLastCalledWith('Saving open files before renaming “print.css”…');
        expect(window.go.desktop.App.PreviewRenamePath).not.toHaveBeenCalled();
        saves.resolve({ success: true });
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(statusBar.set).toHaveBeenLastCalledWith('Checking references to “print.css”…');
        expect(window.go.desktop.App.PreviewRenamePath).toHaveBeenCalledWith('styles/print.css', 'styles/report.css');
        expect(moveWritingPaths).not.toHaveBeenCalled();
        preview.resolve({ success: true, updated_links: [] });
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(statusBar.set).toHaveBeenLastCalledWith('Waiting for writing data before renaming “print.css”…');
        expect(window.go.desktop.App.RenamePathWithLinkUpdates).not.toHaveBeenCalled();
        writing.resolve();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(statusBar.set).toHaveBeenLastCalledWith('Renaming “print.css”…');
        expect(window.go.desktop.App.RenamePathWithLinkUpdates).toHaveBeenCalledWith('styles/print.css', 'styles/report.css', false);
        expect(updateTabsForMovedPath).not.toHaveBeenCalled();
        rename.resolve({ success: true, old_path: 'styles/print.css', path: 'styles/report.css', updated_links: [] });
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(statusBar.set).toHaveBeenLastCalledWith('Refreshing open files after renaming “print.css”…');
        expect(updateTabsForMovedPath).toHaveBeenCalledWith('styles/print.css', 'styles/report.css');
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('true');
        refresh.resolve();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(statusBar.set).toHaveBeenLastCalledWith('Renamed “print.css” to “report.css”');
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
        expect(confirmDialog).not.toHaveBeenCalled();
    });

    test('clears CSS rename progress when reference inspection fails before any path mutation', async () => {
        state.fileTreeData = [{ name: 'print.css', path: 'print.css', type: 'file' }];
        renamePathDialog.mockResolvedValueOnce('report.css');
        window.go.desktop.App.PreviewRenamePath.mockResolvedValueOnce({ success: false, error: 'Cannot read references' });
        initFileTree();
        renderFileTree();
        document.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
        document.querySelector('.context-menu [data-action="rename"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(statusBar.set).toHaveBeenLastCalledWith('Rename failed');
        expect(errorDialog).toHaveBeenCalledWith('Couldn’t inspect file references', 'Cannot read references', expect.any(String));
        expect(window.go.desktop.App.RenamePathWithLinkUpdates).not.toHaveBeenCalled();
        expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
    });

    test('can rename a referenced file while deliberately keeping Markdown references unchanged', async () => {
        state.fileTreeData = [{
            name: 'diagram1.drawio.svg', path: 'notes/diagram1.drawio.svg', type: 'file', mtime: 100,
        }];
        renamePathDialog.mockResolvedValueOnce('system.drawio.svg');
        window.go.desktop.App.PreviewRenamePath.mockResolvedValueOnce({
            success: true,
            updated_links: ['notes/plan.md'],
        });
        confirmDialog.mockResolvedValueOnce('extra');
        window.go.desktop.App.RenamePathWithLinkUpdates.mockResolvedValueOnce({
            success: true,
            old_path: 'notes/diagram1.drawio.svg',
            path: 'notes/system.drawio.svg',
            updated_links: [],
        });
        window.go.desktop.App.GetFileTree.mockResolvedValueOnce([{
            name: 'system.drawio.svg', path: 'notes/system.drawio.svg', type: 'file', mtime: 101,
        }]);
        initFileTree();
        renderFileTree();

        document.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));
        document.querySelector('.context-menu [data-action="rename"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(window.go.desktop.App.RenamePathWithLinkUpdates).toHaveBeenCalledWith(
            'notes/diagram1.drawio.svg',
            'notes/system.drawio.svg',
            false,
        );
        expect(refreshTabsForUpdatedLinks).toHaveBeenCalledWith([]);
    });

    test('cancels a referenced-file rename without moving the path', async () => {
        state.fileTreeData = [{ name: 'draft.md', path: 'notes/draft.md', type: 'file', mtime: 100 }];
        renamePathDialog.mockResolvedValueOnce('final.md');
        window.go.desktop.App.PreviewRenamePath.mockResolvedValueOnce({
            success: true,
            updated_links: ['notes/reference.md'],
        });
        confirmDialog.mockResolvedValueOnce(false);
        initFileTree();
        renderFileTree();

        document.querySelector('.file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));
        document.querySelector('.context-menu [data-action="rename"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(window.go.desktop.App.RenamePathWithLinkUpdates).not.toHaveBeenCalled();
        expect(updateTabsForMovedPath).not.toHaveBeenCalled();
        expect(statusBar.set).toHaveBeenCalledWith('Rename cancelled');
    });

    test('requires an explicit choice before renaming to a same-folder punctuation variant', async () => {
        state.fileTreeData = [{
            name: 'notes', path: 'notes', type: 'directory', children: [
                { name: 'draft.md', path: 'notes/draft.md', type: 'file', mtime: 1 },
                { name: 'InnerSource.md', path: 'notes/InnerSource.md', type: 'file', mtime: 1 },
            ],
        }];
        state.expandedDirs = new Set(['notes']);
        renamePathDialog.mockResolvedValueOnce('Inner Source.md');
        confirmDialog.mockResolvedValueOnce('extra');
        window.go.desktop.App.RenamePathWithLinkUpdates.mockResolvedValueOnce({
            success: true,
            old_path: 'notes/draft.md',
            path: 'notes/Inner Source.md',
            updated_links: [],
        });
        initFileTree();
        renderFileTree();

        document.querySelector('.file-tree-item[data-path="notes/draft.md"] .file-tree-node').dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
        }));
        document.querySelector('.context-menu [data-action="rename"]').click();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(confirmDialog.mock.calls[0][4]).toEqual(expect.objectContaining({
            confirmLabel: 'Open existing',
            extraLabel: 'Rename anyway',
        }));
        expect(window.go.desktop.App.RenamePathWithLinkUpdates)
            .toHaveBeenCalledWith('notes/draft.md', 'notes/Inner Source.md', false);
    });

    describe('findTreeItem', () => {
        test('should find item at root level', () => {
            const items = [
                { name: 'note.md', path: 'note.md', type: 'file' },
                { name: 'folder', path: 'folder', type: 'directory', children: [] }
            ];
            
            const found = findTreeItem(items, 'note.md');
            expect(found).toEqual(items[0]);
        });

        test('should find item in nested directory', () => {
            const items = [
                { name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'inner.md', path: 'folder/inner.md', type: 'file' }
                ]}
            ];
            
            const found = findTreeItem(items, 'folder/inner.md');
            expect(found).toEqual(items[0].children[0]);
        });

        test('should return null for non-existent path', () => {
            const items = [
                { name: 'note.md', path: 'note.md', type: 'file' }
            ];
            
            const found = findTreeItem(items, 'nonexistent.md');
            expect(found).toBeNull();
        });
    });

    describe('dragging tree items', () => {
        let frames;
        beforeEach(() => {
            frames = [];
            jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback));
            jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { frames = []; });
        });
        afterEach(() => {
            window.requestAnimationFrame.mockRestore();
            window.cancelAnimationFrame.mockRestore();
        });
        const runFrames = count => {
            for (let index = 0; index < count && frames.length; index += 1) frames.shift()();
        };
        const dragEvent = (type, target, init = {}) => {
            const event = new Event(type, { bubbles: true, cancelable: true });
            Object.assign(event, { clientX: init.clientX ?? 50, clientY: init.clientY ?? 0 });
            Object.defineProperty(event, 'dataTransfer', {
                value: { types: [], dropEffect: '', effectAllowed: '', setData: jest.fn() },
            });
            target.dispatchEvent(event);
            return event;
        };
        const mountTree = () => {
            state.fileTreeData = [
                { name: 'Archive', path: 'Archive', type: 'directory', children: [
                    { name: 'Plan.md', path: 'Archive/Plan.md', type: 'file', mtime: 1 },
                    { name: 'todo.md', path: 'Archive/todo.md', type: 'file', mtime: 1 },
                ] },
            ];
            state.expandedDirs = new Set(['Archive']);
            initFileTree();
            renderFileTree();
            const tree = document.getElementById('file-tree');
            tree.getBoundingClientRect = () => ({ top: 100, bottom: 500, left: 0, right: 200, width: 200, height: 400 });
            return tree;
        };

        test('scrolls the tree while a dragged item hovers near its bottom or top edge', () => {
            const tree = mountTree();
            const source = document.querySelector('[data-path="Archive/Plan.md"] > .file-tree-node');
            dragEvent('dragstart', source);

            dragEvent('dragover', source, { clientY: 495 });
            runFrames(3);
            expect(tree.scrollTop).toBeGreaterThan(0);
            const scrolledDown = tree.scrollTop;

            dragEvent('dragover', source, { clientY: 300 });
            runFrames(3);
            expect(tree.scrollTop).toBe(scrolledDown);
            expect(frames).toHaveLength(0);

            dragEvent('dragover', source, { clientY: 101 });
            runFrames(1);
            expect(tree.scrollTop).toBeLessThan(scrolledDown);

            dragEvent('dragend', source);
            expect(frames).toHaveLength(0);
        });

        test('stops scrolling when the dragged row was re-rendered away before the drag ended', () => {
            const tree = mountTree();
            const source = document.querySelector('[data-path="Archive/Plan.md"]');
            dragEvent('dragstart', source.querySelector('.file-tree-node'));
            dragEvent('dragover', tree, { clientY: 495 });
            expect(frames).toHaveLength(1);

            renderFileTree();
            expect(source.isConnected).toBe(false);
            dragEvent('dragend', source);

            expect(frames).toHaveLength(0);
            expect(document.querySelectorAll('.file-tree-item.dragging')).toHaveLength(0);
        });

        test('leaves an item dropped beside itself where it is', async () => {
            mountTree();
            const source = document.querySelector('[data-path="Archive/Plan.md"] > .file-tree-node');
            dragEvent('dragstart', source);
            dragEvent('drop', document.querySelector('[data-path="Archive/todo.md"] > .file-tree-node'));
            await Promise.resolve();

            expect(window.go.desktop.App.MovePath).not.toHaveBeenCalled();
            expect(errorDialog).not.toHaveBeenCalled();
        });
    });

    describe('move validation', () => {
        test('rejects moving a directory into itself or a descendant', () => {
            expect(isInvalidMoveDestination('projects', 'projects')).toBe(true);
            expect(isInvalidMoveDestination('projects', 'projects/archive')).toBe(true);
            expect(isInvalidMoveDestination('projects', 'projects-archive')).toBe(false);
        });

        test('allows moving a file into its current parent and normalizes separators', () => {
            expect(isInvalidMoveDestination('projects/note.md', 'projects')).toBe(false);
            expect(isInvalidMoveDestination('projects\\note.md', 'archive')).toBe(false);
        });

        test('offers to merge an existing destination directory and remaps collision copies', async () => {
            window.go.desktop.App.MovePath.mockResolvedValueOnce({
                success: false,
                error: 'Destination directory already exists',
                merge_available: true,
                keep_both_available: true,
                keep_both_path: 'Archive/Drafts (copy)',
                old_path: 'Drafts',
                path: 'Archive/Drafts',
            });
            window.go.desktop.App.MergeDirectory.mockResolvedValueOnce({
                success: true,
                old_path: 'Drafts',
                path: 'Archive/Drafts',
                moved_paths: {
                    'Drafts/report.md': 'Archive/Drafts/report (copy).md',
                },
                updated_links: ['index.md'],
            });
            confirmDialog.mockResolvedValueOnce('extra');

            await expect(moveInternalPath('Drafts', 'Archive')).resolves.toBe(true);
            expect(moveWritingPaths).toHaveBeenCalledTimes(2);

            expect(confirmDialog).toHaveBeenCalledWith(
                '“Drafts” is already in “Archive”',
                expect.stringContaining('Merge contents combines the folders'),
                false,
                false,
                expect.objectContaining({ confirmLabel: 'Keep both', extraLabel: 'Merge contents', tone: 'warning' })
            );
            expect(window.go.desktop.App.MergeDirectory).toHaveBeenCalledWith('Drafts', 'Archive');
            expect(window.go.desktop.App.MovePathKeepingBoth).not.toHaveBeenCalled();
            expect(updateTabsForMovedPath).toHaveBeenNthCalledWith(
                1,
                'Drafts/report.md',
                'Archive/Drafts/report (copy).md'
            );
            expect(updateTabsForMovedPath).toHaveBeenNthCalledWith(2, 'Drafts', 'Archive/Drafts');
            expect(refreshTabsForUpdatedLinks).toHaveBeenCalledWith(['index.md']);
        });

        test('keeps both items by moving a same-named note under its copy name', async () => {
            window.go.desktop.App.MovePath.mockResolvedValueOnce({
                success: false,
                error: 'Destination exists',
                note_merge_available: true,
                keep_both_available: true,
                keep_both_path: 'Archive/Plan (copy).md',
                old_path: 'Inbox/Plan.md',
                path: 'Archive/Plan.md',
            });
            window.go.desktop.App.MovePathKeepingBoth.mockResolvedValueOnce({
                success: true,
                old_path: 'Inbox/Plan.md',
                path: 'Archive/Plan (copy).md',
                updated_links: [],
            });
            confirmDialog.mockResolvedValueOnce('confirm');

            await expect(moveInternalPath('Inbox/Plan.md', 'Archive')).resolves.toBe(true);

            expect(confirmDialog.mock.calls[0][4]).toEqual(expect.objectContaining({ confirmLabel: 'Keep both', extraLabel: 'Merge contents' }));
            expect(window.go.desktop.App.MovePathKeepingBoth).toHaveBeenCalledWith('Inbox/Plan.md', 'Archive');
            expect(window.go.desktop.App.MergeNotes).not.toHaveBeenCalled();
            expect(updateTabsForMovedPath).toHaveBeenCalledWith('Inbox/Plan.md', 'Archive/Plan (copy).md');
            expect(statusBar.set).toHaveBeenCalledWith('Moved “Plan (copy).md”');
        });

        test('merges a moved note into the same-named note and closes its tab', async () => {
            window.go.desktop.App.MovePath.mockResolvedValueOnce({
                success: false,
                note_merge_available: true,
                keep_both_available: true,
                keep_both_path: 'Archive/Plan (copy).md',
                path: 'Archive/Plan.md',
            });
            window.go.desktop.App.MergeNotes.mockResolvedValueOnce({ success: true, master: 'Archive/Plan.md', deleted: ['Inbox/Plan.md'] });
            confirmDialog.mockResolvedValueOnce('extra');

            await expect(moveInternalPath('Inbox/Plan.md', 'Archive')).resolves.toBe(true);

            expect(prepareTabsForNoteMerge).toHaveBeenCalledWith(['Archive/Plan.md', 'Inbox/Plan.md']);
            expect(window.go.desktop.App.MergeNotes).toHaveBeenCalledWith(['Archive/Plan.md', 'Inbox/Plan.md']);
            expect(closeTabsForDeletedPath).toHaveBeenCalledWith('Inbox/Plan.md');
            expect(refreshTabsForUpdatedLinks).toHaveBeenCalledWith(['Archive/Plan.md']);
            expect(window.go.desktop.App.MovePathKeepingBoth).not.toHaveBeenCalled();
            expect(state.selectedTreePath).toBe('Archive/Plan.md');
            expect(statusBar.set).toHaveBeenCalledWith('Merged into “Plan.md”');
            expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
        });

        test('offers only keep both for a same-named file that is not a note', async () => {
            window.go.desktop.App.MovePath.mockResolvedValueOnce({
                success: false,
                keep_both_available: true,
                keep_both_path: 'Archive/photo (copy).png',
            });
            confirmDialog.mockResolvedValueOnce(false);

            await expect(moveInternalPath('Inbox/photo.png', 'Archive')).resolves.toBe(false);

            expect(confirmDialog.mock.calls[0][4]).toEqual(expect.objectContaining({ confirmLabel: 'Keep both', extraLabel: '' }));
            expect(statusBar.set).toHaveBeenCalledWith('Move cancelled');
        });

        test('leaves both items untouched when the collision prompt is cancelled', async () => {
            window.go.desktop.App.MovePath.mockResolvedValueOnce({
                success: false,
                merge_available: true,
                keep_both_available: true,
            });
            confirmDialog.mockResolvedValueOnce(false);

            await expect(moveInternalPath('Drafts', 'Archive')).resolves.toBe(false);

            expect(window.go.desktop.App.MergeDirectory).not.toHaveBeenCalled();
            expect(window.go.desktop.App.MovePathKeepingBoth).not.toHaveBeenCalled();
            expect(window.go.desktop.App.MergeNotes).not.toHaveBeenCalled();
            expect(updateTabsForMovedPath).not.toHaveBeenCalled();
        });

        test('announces a long move and suppresses a duplicate while it is in flight', async () => {
            const moving = deferred();
            window.go.desktop.App.MovePath.mockReturnValueOnce(moving.promise);

            const firstMove = moveInternalPath('Projects/Archive', 'Storage');
            await Promise.resolve();
            const duplicateMove = moveInternalPath('Projects/Archive', 'Storage');

            await expect(duplicateMove).resolves.toBe(false);
            expect(window.go.desktop.App.MovePath).toHaveBeenCalledTimes(1);
            expect(statusBar.set).toHaveBeenCalledWith('Moving “Archive”…');
            expect(statusBar.beginDelayedActivity).toHaveBeenCalledWith(1000);
            expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('true');

            window.go.desktop.App.GetFileTree.mockResolvedValueOnce([]);
            moving.resolve({
                success: true,
                old_path: 'Projects/Archive',
                path: 'Storage/Archive',
                updated_links: [],
            });
            await expect(firstMove).resolves.toBe(true);

            expect(document.getElementById('file-tree').getAttribute('aria-busy')).toBe('false');
            expect(statusBar.set).toHaveBeenCalledWith('Moved “Archive”');
        });
    });

    describe('context menu placement', () => {
        test('opens upward when a lower file would clip the menu', () => {
            expect(getContextMenuPosition(
                420,
                580,
                { width: 200, height: 280 },
                { innerWidth: 900, innerHeight: 720 }
            )).toEqual({ left: 420, top: 432 });
        });

        test('keeps the menu inside the left and top viewport margins', () => {
            expect(getContextMenuPosition(
                -20,
                -12,
                { width: 200, height: 120 },
                { innerWidth: 900, innerHeight: 720 }
            )).toEqual({ left: 8, top: 8 });
        });
    });

    describe('toggleDirectory DOM', () => {
        test('should toggle expanded class on DOM element', () => {
            state.fileTreeData = [
                { name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'inner.md', path: 'folder/inner.md', type: 'file', mtime: 2000 }
                ]}
            ];
            state.expandedDirs = new Set();
            renderFileTree();
            
            const item = document.querySelector('.file-tree-item[data-path="folder"]');
            expect(item).not.toBeNull();
            expect(item.classList.contains('expanded')).toBe(false);
            
            // Expand
            toggleDirectory('folder');
            expect(item.classList.contains('expanded')).toBe(true);
            
            // Collapse
            toggleDirectory('folder');
            expect(item.classList.contains('expanded')).toBe(false);
        });

        test('should toggle multiple directories independently', () => {
            state.fileTreeData = [
                { name: 'dirA', path: 'dirA', type: 'directory', children: [
                    { name: 'a.md', path: 'dirA/a.md', type: 'file', mtime: 1000 }
                ]},
                { name: 'dirB', path: 'dirB', type: 'directory', children: [
                    { name: 'b.md', path: 'dirB/b.md', type: 'file', mtime: 2000 }
                ]}
            ];
            state.expandedDirs = new Set();
            renderFileTree();
            
            const itemA = document.querySelector('.file-tree-item[data-path="dirA"]');
            const itemB = document.querySelector('.file-tree-item[data-path="dirB"]');
            
            toggleDirectory('dirA');
            expect(itemA.classList.contains('expanded')).toBe(true);
            expect(itemB.classList.contains('expanded')).toBe(false);
            
            toggleDirectory('dirB');
            expect(itemA.classList.contains('expanded')).toBe(true);
            expect(itemB.classList.contains('expanded')).toBe(true);
        });
    });

    describe('renderFileTree', () => {
        test('should show empty message for empty vault', () => {
            state.fileTreeData = [];
            renderFileTree();
            
            const container = document.getElementById('file-tree');
            expect(container.innerHTML).toContain('No files in vault');
        });

        test('should render file tree from state data', () => {
            state.fileTreeData = [
                { name: 'note.md', path: 'note.md', type: 'file', mtime: 1000 }
            ];
            
            renderFileTree();
            
            const container = document.getElementById('file-tree');
            expect(container.innerHTML).toContain('note.md');
        });

        test('preserves tree scroll and focused-row ownership across a structural refresh', () => {
            state.fileTreeData = [
                { name: 'first.md', path: 'first.md', type: 'file', mtime: 1 },
                { name: 'second.md', path: 'second.md', type: 'file', mtime: 2 },
            ];
            state.selectedTreePath = 'second.md';
            const container = document.getElementById('file-tree');
            renderFileTree();
            container.scrollTop = 48;
            container.querySelector('[data-path="second.md"] > .file-tree-node').focus();

            state.fileTreeData = [
                ...state.fileTreeData,
                { name: 'third.md', path: 'third.md', type: 'file', mtime: 3 },
            ];
            renderFileTree();

            expect(container.scrollTop).toBe(48);
            expect(document.activeElement).toBe(container.querySelector('[data-path="second.md"] > .file-tree-node'));
            expect(container.querySelector('[data-path="second.md"] > .file-tree-node').classList.contains('selected')).toBe(false);
            expect(container.querySelector('[data-path="second.md"] > .file-tree-node').matches(':focus')).toBe(true);
            expect(container.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1);
        });

        test('patches mounted current, operation-selection, and dirty-buffer markers without rebuilding the tree', () => {
            state.fileTreeData = [
                {
                    name: 'Projects', path: 'Projects', type: 'directory', children: [
                        { name: 'active.md', path: 'Projects/active.md', type: 'file', mtime: 1 },
                        { name: 'background.md', path: 'Projects/background.md', type: 'file', mtime: 2 },
                    ],
                },
                {
                    name: 'Archive', path: 'Archive', type: 'directory', children: [
                        { name: 'hidden.md', path: 'Archive/hidden.md', type: 'file', mtime: 3 },
                    ],
                },
            ];
            state.expandedDirs = new Set(['Projects']);
            state.selectedFilePath = 'Projects/active.md';
            state.selectedTreePaths = ['Projects/active.md'];
            state.openTabs = [
                { id: 'Projects/active.md', type: 'file', path: 'Projects/active.md', dirty: false },
                { id: 'Projects/background.md', type: 'file', path: 'Projects/background.md', dirty: false },
            ];
            state.activeTabId = 'Projects/active.md';
            renderFileTree();

            const tree = document.getElementById('file-tree');
            const active = tree.querySelector('[data-path="Projects/active.md"] > .file-tree-node');
            const background = tree.querySelector('[data-path="Projects/background.md"] > .file-tree-node');
            expect(tree.querySelector('[data-path="Archive/hidden.md"]')).toBeNull();
            expect(active.classList.contains('selected')).toBe(true);
            expect(background.classList.contains('dirty-buffer')).toBe(false);

            // markTabDirty publishes a new openTabs array. The tree must keep
            // the existing DOM and folder mounting intact while refreshing its
            // markers, so it cannot interfere with the dirty/Git event path.
            state.openTabs = state.openTabs.map(tab => tab.id === 'Projects/active.md'
                ? { ...tab, dirty: true }
                : { ...tab, dirty: true });
            syncFileTreeTabMarkers();

            expect(tree.querySelector('[data-path="Projects/active.md"] > .file-tree-node')).toBe(active);
            expect(tree.querySelector('[data-path="Projects/background.md"] > .file-tree-node')).toBe(background);
            expect(active.classList.contains('selected')).toBe(true);
            expect(active.classList.contains('dirty-buffer')).toBe(true);
            expect(background.classList.contains('dirty-buffer')).toBe(true);
            expect(tree.querySelector('[data-path="Archive/hidden.md"]')).toBeNull();

            state.selectedFilePath = 'Projects/background.md';
            syncFileTreeTabMarkers();
            expect(active.classList.contains('selected')).toBe(true);
            expect(active.getAttribute('aria-current')).toBeNull();
            expect(active.classList.contains('dirty-buffer')).toBe(true);
            expect(background.classList.contains('selected')).toBe(false);
            expect(background.getAttribute('aria-current')).toBe('page');
            expect(background.classList.contains('dirty-buffer')).toBe(true);

            state.selectedTreePaths = ['Projects/background.md'];
            syncFileTreeTabMarkers();
            expect(active.classList.contains('selected')).toBe(false);
            expect(background.classList.contains('selected')).toBe(true);

            state.openTabs = state.openTabs.map(tab => tab.id === 'Projects/background.md'
                ? { ...tab, dirty: false }
                : tab);
            syncFileTreeTabMarkers();
            expect(background.classList.contains('selected')).toBe(true);
            expect(background.classList.contains('dirty-buffer')).toBe(false);
            expect(background.querySelector('.node-dirty-status')).toBeNull();
        });

        test('moves aria-current with the active tab without changing tree selection or focus', () => {
            state.fileTreeData = [
                { name: 'Welcome.md', path: 'Welcome.md', type: 'file', mtime: 1 },
                { name: 'Notes.md', path: 'Notes.md', type: 'file', mtime: 2 },
            ];
            state.openTabs = [
                { id: 'Welcome.md', type: 'file', path: 'Welcome.md', dirty: false },
                { id: 'Notes.md', type: 'file', path: 'Notes.md', dirty: false },
                { id: 'settings', type: 'settings' },
            ];
            state.activeTabId = 'Welcome.md';
            state.selectedFilePath = 'Welcome.md';
            state.selectedTreePath = 'Welcome.md';
            state.selectedTreePaths = ['Welcome.md'];
            initFileTree();

            const tree = document.getElementById('file-tree');
            const welcome = tree.querySelector('[data-path="Welcome.md"] > .file-tree-node');
            const notes = tree.querySelector('[data-path="Notes.md"] > .file-tree-node');
            welcome.focus();
            const activeTabListener = subscribe.mock.calls
                .find(([key]) => key === 'activeTabId')?.[1];

            state.activeTabId = 'Notes.md';
            activeTabListener();
            expect(state.selectedFilePath).toBe('Notes.md');
            expect(state.selectedTreePath).toBe('Welcome.md');
            expect(document.activeElement).toBe(welcome);
            expect(welcome.classList.contains('selected')).toBe(true);
            expect(welcome.getAttribute('aria-current')).toBeNull();
            expect(notes.classList.contains('selected')).toBe(false);
            expect(notes.getAttribute('aria-current')).toBe('page');
            expect(tree.querySelectorAll('.file-tree-node.selected')).toHaveLength(1);

            state.activeTabId = 'settings';
            activeTabListener();
            expect(state.selectedFilePath).toBeNull();
            expect(tree.querySelectorAll('.file-tree-node.selected')).toHaveLength(1);
            expect(welcome.classList.contains('selected')).toBe(true);
            expect(tree.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
        });

        test('keeps the newest tree when an earlier refresh resolves late', async () => {
            const slow = deferred();
            const fast = deferred();
            window.go.desktop.App.GetFileTree
                .mockImplementationOnce(() => slow.promise)
                .mockImplementationOnce(() => fast.promise);

            const firstRefresh = refreshFileTree();
            const secondRefresh = refreshFileTree();

            fast.resolve([{ name: 'Current.md', path: 'Current.md', type: 'file', mtime: 2 }]);
            await secondRefresh;

            slow.resolve([{ name: 'Stale.md', path: 'Stale.md', type: 'file', mtime: 1 }]);
            await firstRefresh;

            expect(state.fileTreeData).toEqual([
                expect.objectContaining({ path: 'Current.md' })
            ]);
        });
    });


    describe('indent guides (hierarchy depth)', () => {
        /** Count how many .file-tree-children ancestors wrap a given element */
        function countGuideAncestors(el) {
            let count = 0;
            let current = el.closest('.file-tree-children');
            while (current) {
                count++;
                current = current.parentElement?.closest('.file-tree-children') || null;
            }
            return count;
        }

        test('should produce 0 guide lines at depth 0 (root items, no expanded folders)', () => {
            const items = [
                { name: 'note.md', path: 'note.md', type: 'file', mtime: 1000 },
                { name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'inner.md', path: 'folder/inner.md', type: 'file', mtime: 2000 }
                ]}
            ];
            const html = buildTreeHTML(items, new Set(), null);
            const div = document.createElement('div');
            div.innerHTML = html;

            // The root .file-tree-list is directly inside .file-tree-children.
            // Root items are at depth 0 — they are NOT wrapped in any .file-tree-children.
            const rootItems = div.querySelectorAll(':scope > .file-tree-list > .file-tree-item');
            for (const item of rootItems) {
                expect(countGuideAncestors(item)).toBe(0);
            }
        });

        test('should produce 1 guide line per item at depth 1', () => {
            const items = [
                { name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'a.md', path: 'folder/a.md', type: 'file', mtime: 1000 },
                    { name: 'b.md', path: 'folder/b.md', type: 'file', mtime: 2000 }
                ]}
            ];
            // One folder expanded → children visible inside .file-tree-children
            const expanded = new Set(['folder']);
            const html = buildTreeHTML(items, expanded, null);
            const div = document.createElement('div');
            div.innerHTML = html;

            // Children of 'folder' are inside exactly one .file-tree-children
            const children = div.querySelectorAll('.file-tree-children .file-tree-item');
            expect(children.length).toBe(2);
            for (const child of children) {
                expect(countGuideAncestors(child)).toBe(1);
            }
        });

        test('should produce 2 guide lines per item at depth 2', () => {
            const items = [
                { name: 'folder', path: 'folder', type: 'directory', children: [
                    { name: 'sub', path: 'folder/sub', type: 'directory', children: [
                        { name: 'deep.md', path: 'folder/sub/deep.md', type: 'file', mtime: 3000 }
                    ]}
                ]}
            ];
            const expanded = new Set(['folder', 'folder/sub']);
            const html = buildTreeHTML(items, expanded, null);
            const div = document.createElement('div');
            div.innerHTML = html;

            const deepItem = div.querySelector('.file-tree-item[data-path="folder/sub/deep.md"]');
            expect(deepItem).not.toBeNull();
            expect(countGuideAncestors(deepItem)).toBe(2);
        });

        test('should produce 3 guide lines per item at depth 3', () => {
            const items = [
                { name: 'a', path: 'a', type: 'directory', children: [
                    { name: 'b', path: 'a/b', type: 'directory', children: [
                        { name: 'c', path: 'a/b/c', type: 'directory', children: [
                            { name: 'd.md', path: 'a/b/c/d.md', type: 'file', mtime: 4000 }
                        ]}
                    ]}
                ]}
            ];
            const expanded = new Set(['a', 'a/b', 'a/b/c']);
            const html = buildTreeHTML(items, expanded, null);
            const div = document.createElement('div');
            div.innerHTML = html;

            const deepItem = div.querySelector('.file-tree-item[data-path="a/b/c/d.md"]');
            expect(deepItem).not.toBeNull();
            expect(countGuideAncestors(deepItem)).toBe(3);
        });

        test('should produce correct guide count with mixed depths (some folders collapsed)', () => {
            const items = [
                { name: 'a', path: 'a', type: 'directory', children: [
                    { name: 'a1.md', path: 'a/a1.md', type: 'file', mtime: 1000 },
                    { name: 'b', path: 'a/b', type: 'directory', children: [
                        { name: 'c.md', path: 'a/b/c.md', type: 'file', mtime: 2000 }
                    ]}
                ]}
            ];
            // Only 'a' expanded — descendants of a/b are omitted from the DOM
            // until the user expands it.
            const expanded = new Set(['a']);
            const html = buildTreeHTML(items, expanded, null);
            const div = document.createElement('div');
            div.innerHTML = html;

            // a1.md at depth 1: wrapped in one .file-tree-children (from 'a')
            const a1 = div.querySelector('.file-tree-item[data-path="a/a1.md"]');
            expect(a1).not.toBeNull();
            expect(countGuideAncestors(a1)).toBe(1);

            // b directory at depth 1
            const b = div.querySelector('.file-tree-item[data-path="a/b"]');
            expect(b).not.toBeNull();
            expect(countGuideAncestors(b)).toBe(1);

            // c.md is not mounted while its parent remains collapsed.
            const c = div.querySelector('.file-tree-item[data-path="a/b/c.md"]');
            expect(c).toBeNull();
        });
    });

});
