import { installWailsRuntime } from './wailsRuntime.js';
import { startupTimings } from './startupDiagnostics.js';
import { hasBackend, installDebugBackend } from './backend.js';
import { initApp } from './app.js';
import { startupBackendDecision } from './core/bootstrapModel.js';
import { initTooltips } from './tooltip.js';
import { createDebugThemeAssets } from './debugThemeAssets.js';
import { createBackendStub } from './backendContract.js';

let bootTries = 0;
let bootStarted = false;

installWailsRuntime();
initTooltips();

function startApp() {
    if (bootStarted) return;
    bootStarted = true;
    window._appBootStarted = true;
    Promise.resolve(initApp()).catch((error) => {
        startupTimings.fail('bootstrap');
        window._appInitError = String(error?.stack || error?.message || error);
        console.error('Figaro startup failed:', error);
        const status = document.getElementById('status-text');
        if (status) status.textContent = `Startup failed: ${error?.message || error}`;
    });
}

function debugAPI() {
    const mock = (value) => () => Promise.resolve(value);
    const themeAssets = createDebugThemeAssets();
    const reviewDecisions = new Map();
    let spellingWords = [];
    return createBackendStub({
        RecordStartupTiming: mock(undefined),
        OpenStartupLogs: mock({ success: false, error: 'Startup logs are available in the desktop application.' }),
        WritingInitialize: async () => { throw new Error('Native writing checks require the desktop application'); },
        WritingAnalyze: async () => { throw new Error('Native writing checks require the desktop application'); },
        WritingCancel: mock(undefined),
        GetFileTree: mock([{ name: 'Welcome.md', path: 'Welcome.md', type: 'file', mtime: 1 }]),
        GetVaultFileIssues: mock([]),
        RecheckVaultFileIssues: mock([]),
        OpenLaunchExternalFile: mock({ success: true }),
        RevealLaunchExternalFile: mock({ success: true }),
        StartVaultLoad: mock(true),
        GetVaultLoadStatus: mock({ generation: 1, phase: 'ready', loaded: 1, total: 1 }),
        GetFileTreeStyles: mock({ version: 1, entries: {}, recent_icons: [] }),
        SetFileTreeStyle: mock({ version: 1, entries: {}, recent_icons: [] }),
        SetFileTreePinned: mock({ version: 1, entries: {}, recent_icons: [] }),
        ReadFile: mock({ content: '# Welcome\n\nStart writing.', path: 'Welcome.md', mtime: 1 }),
        ReadDiagram: mock(null),
        RefreshSavedFile: mock(null),
        SaveFile: mock({ success: true }),
        SaveFileToDisk: mock({ success: true }),
        SaveClipboardImage: mock({ success: true, path: 'image1.png', markdown: '![Image1](image1.png)' }),
        CreateFile: mock({ success: true }),
        CreateInboxNote: mock({ success: true, path: 'Inbox/Quick-note.md', mtime: 1 }),
        CreateDirectory: mock({ success: true }),
        DeletePath: mock({ success: true }),
        GetRecentlyDeleted: mock([]),
        RestoreRecentlyDeleted: mock({ success: true }),
        RenamePath: mock({ success: true }),
        PreviewRenamePath: mock({ success: true, updated_links: [] }),
        RenamePathWithLinkUpdates: mock({ success: true }),
        MovePath: mock({ success: true }),
        MovePathKeepingBoth: mock({ success: true }),
        MergeDirectory: mock({ success: true }),
        MergeExternalPaths: mock({ success: true, paths: [] }),
        SearchFiles: mock([]),
        SearchNotes: mock({ results: [], suggestion: '' }),
        SearchBacklinks: mock([]),
        SearchUnlinkedMentions: mock([]),
        GetVaultGraph: mock({ nodes: [], edges: [] }),
        LinkUnlinkedMention: mock({ success: true }),
        GetVaultHealth: mock({ broken_links: [], orphan_attachments: [], duplicate_names: [], similar_notes: [], invalid_frontmatter: [] }),
        GetKanbanColumns: mock({ columns: ['todo', 'wip', 'done'], colors: {} }),
        GetKanbanBoard: mock({ todo: [], wip: [], done: [] }),
        GetTaskSchedules: mock([]),
        SetTaskSchedule: async () => { throw new Error('Scheduling needs a connected vault'); },
        SetKanbanCardOrder: mock({ success: true }),
        GetHomeTasks: mock([]),
        GetDueTaskSummary: mock({ due_today: 0, overdue: 0 }),
        GetTasksDueOnDate: mock([]),
        SetColumnColor: mock({ success: true }),
        RenameKanbanColumn: mock({ success: true }),
        DeleteKanbanColumn: mock({ success: true }),
        UpdateTaskTag: mock({ success: true }),
        RemoveTagFromTask: mock({ success: true }),
        SetTaskDueDate: mock({ success: true }),
        GetCalendarMonthData: mock({ year: 2026, month: 7, days_with_notes: [], days_with_links: [], days_with_due_tasks: [], day_summaries: [], calendar: [] }),
        GetLinkedNotesForDate: mock([]),
        GetCalendarTimelineData: mock({ start_date: '', end_date: '', days: [] }),
        GetTodayLink: mock('2026-07-09'),
        GetOSUsername: mock('Test User'),
        GetApplicationVersion: mock('Development build'),
        GetTomorrowLink: mock('2026-07-10'),
        GetYesterdayLink: mock('2026-07-08'),
        SaveSession: mock({ success: true }),
        LoadSession: mock({}),
        MergeNotes: mock({ success: true }),
        RevealInExplorer: mock({ success: true }),
        OpenWithDefaultApplication: mock({ success: true }),
        GetThemes: () => themeAssets.getThemes(),
        GetThemeCSS: id => themeAssets.getThemeCSS(id),
        ThemeLoad: mock({ theme: 'default' }),
        ThemeSave: mock({ success: true }),
        VimLoad: mock({ enabled: false }),
        VimSave: mock({ success: true }),
        VimVisualRowsLoad: mock({ enabled: false }),
        VimVisualRowsSave: mock({ success: true }),
        VimRevealBlocksLoad: mock({ enabled: false }),
        VimRevealBlocksSave: mock({ success: true }),
        TabSizeLoad: mock({ size: 4 }),
        TabSizeSave: mock({ success: true }),
        LineNumbersLoad: mock({ enabled: false }),
        LineNumbersSave: mock({ success: true }),
        MarkdownLintLoad: mock({ enabled: true }),
        MarkdownLintSave: mock({ success: true }),
        EditorNavigationLoad: mock({ stickyHeadings: true, blockGuides: true, documentOutline: true }),
        EditorNavigationSave: mock({ success: true }),
        SpellcheckLoad: mock({ enabled: false, language: 'en-US' }),
        SpellcheckSave: mock({ success: true }),
        WritingDecisionsLoad: async path => [...(reviewDecisions.get(path) || [])],
        WritingDecisionsChange: async (path, command) => {
            const saved = reviewDecisions.get(path) || [];
            reviewDecisions.set(path, command.action === 'remove' ? saved.filter(item => item.id !== command.id)
                : [...saved.filter(item => item.id !== command.decision.id), command.decision]);
            return [...reviewDecisions.get(path)];
        },
        SpellingDictionaryLoad: async () => spellingWords.slice(),
        SpellingDictionaryRemove: async word => { spellingWords = spellingWords.filter(value => value !== word.toLowerCase()); return spellingWords.slice(); },
        SpellingDictionaryAdd: async word => { spellingWords = [...new Set([...spellingWords, word.toLowerCase()])]; return spellingWords.slice(); },
        LinkStyleLoad: mock({ style: 'markdown' }),
        ChangeLinkStyle: mock({ success: true, style: 'markdown', updated_links: [] }),
        FontSave: mock({ success: true }),
        CodeFontSave: mock({ success: true }),
        GetFileActivity: mock({ source: '', lines: [], events: [] }),
        GetFileHistory: mock([]),
        GetFileVersion: mock(''),
        GetCommitCount: mock(0),
        FileHasUncommittedChanges: mock(false),
        AutoSaveLoad: mock(300),
        AutoSaveSave: mock({ success: true }),
        AutoCommitLoad: mock(true),
        AutoCommitSave: mock({ success: true }),
        CommitCurrentFile: mock(null),
        ExportPDF: mock({ success: true, path: '/tmp/document.pdf', engine: 'chromium' }),
        WindowSetTitle: mock(undefined),
    });
}

export function bootWhenReady() {
    const decision = startupBackendDecision({
        hasBackend: hasBackend(),
        protocol: window.location.protocol,
        tries: bootTries++,
    });
    if (decision === 'start') {
        startApp();
        return;
    }
    if (decision === 'debug') {
        console.warn('No Wails backend — running in debug mode');
        installDebugBackend(debugAPI());
        startApp();
        return;
    }
    setTimeout(bootWhenReady, 50);
}

bootWhenReady();
