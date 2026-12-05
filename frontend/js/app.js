import { editorDiagnostics } from './editorDiagnostics.js';
import { initWorkspaceChromeState } from './workspaceChromeState.js';
import { vaultChangeScope } from './core/vaultChangeScopeModel.js';
import { startupTimings } from './startupDiagnostics.js';
import { backend, waitForBackend } from './backend.js';
/**
 * figaro - Main Application Entry Point
 * Initializes all modules and orchestrates the application
 */

import { log } from './log.js';
import { state, initState, subscribe, setState, getState } from './state.js';
import { configureEditorWorkspace, initEditor, editorPreviewLiveContent, getEditorContent, getEditorDocumentTabId, getEditorView, openEditorSearch } from './editor.js';
import { preloadLanguageSupport } from './languageSupport.js';
import { initializeDiagramRenderers } from './diagramRenderer.js';
import {
    initTabManager,
    configureTabManagerWorkspace,
    openTab,
    closeTab,
    switchTab,
    getActiveTab,
    markTabDirty,
    recordTabContent,
    recordTabCursor,
    recordTabEdit,
    recordTabMtime,
    restoreTabCursorStates,
    updateTabTitle,
    activeFileContentSnapshot,
    saveActiveFile as saveActiveTabFile,
    saveFileSnapshot,
    saveDrawingTab,
    showWorkspaceHome,
    toggleWorkspaceTab,
    prepareTabsForVaultLinkRewrite,
    refreshTabsForUpdatedLinks,
    replaceActiveFileTab,
    closeTabsForDeletedPath,
    prepareTabsForNoteMerge,
    prepareTabsForPathCopy,
    prepareTabsForPathDelete,
    prepareTabsForPathMove,
    updateTabsForMovedPath,
} from './tabManager.js';
import { addExternalFileTreeEntry, configureFileTreeWorkspace, createInboxNote, forgetExternalFileTreeEntry, initFileTree, refreshFileTree, scheduleFileTreeRefresh } from './fileTree.js';
import { initExternalFileNotice } from './externalFileNotice.js';
import { configureCalendarWorkspace, initCalendar, navigateCalendarMonth, invalidateCalendarCache, loadCalendarMonthAppearance, refreshCalendarIfVisible } from './calendar.js';
import { configureKanbanWorkspace, initKanban, refreshKanbanData } from './kanban.js';
import { configureDatePickerCalendarSource } from './datePicker.js';
import { initStatusBarPresentation, statusBar } from './statusBar.js';
import { confirmDialog, errorDialog } from './dialogs.js';
import { configureSearchWorkspace, initSearch, performGlobalSearch, clearGlobalSearch, handleSearchKeydown } from './search.js';
import { configureBacklinksWorkspace, initBacklinks } from './backlinks.js';
import { loadSession, saveSession, flushSessionWithin, installSessionFlush } from './session.js';
import { restoredWorkspacePlan } from './sessionTabs.js';
import { importOpenExternalTab, openExternalLaunchFiles, openLaunchExternalFiles } from './externalFiles.js';
import { initTheme, initThemeAppearance } from './theme.js';
import { initTabSizePreference } from './tabSizePreference.js';
import { applySidebarLayout, initSidebarResizer } from './sidebarResizer.js';
import { sidebarLayoutPlan } from './core/sidebarLayoutModel.js';
import { globalShortcutAction, isCloseTabShortcut, isSaveShortcut } from './core/globalShortcutModel.js';
import { configureHistoryWorkspace, initHistoryPanel } from './historyPanel.js';
import { initActivity } from './activity.js';
import { configurePDFPreviewWorkspace, initPDFPreview, openPDFPreview } from './pdfPreview.js';
import { initRawTextPreview, openRawTextPreview } from './rawTextPreview.js';
import { initOutlinePanel } from './outline.js';
import { initEditorPreviewLaunchers } from './editorPreviewLaunchers.js';
import { createWritingAdapters } from './writingAdapters.js';
import { initWritingLenses } from './writingLenses.js';
import { createSpellingDictionary } from './usecases/spellingDictionary.js';
import { setSpellingWords, setSpellcheck } from './editor.js';
import { registerVaultChangeEvents } from './vaultEvents.js';
import { initUpdateNotifications } from './updateSettings.js';
import { configureLinkStyleWorkspace, initLinkStylePreference } from './linkStyle.js';
import { setAutoCommitEnabled } from './automation.js';
import {
    initWindowChrome, closeNativeWindow, setWindowCloseRequestHandler,
    NATIVE_CLOSE_REQUESTED_EVENT, announceNativeCloseListener, acknowledgeNativeCloseRequest, declineNativeCloseRequest,
} from './windowChrome.js';
import { initEditorBreadcrumb } from './editorBreadcrumb.js';
import { initPureEditingChrome } from './pureEditingChrome.js';
import { setRightSidebarOpen } from './rightSidebarState.js';
import { closeActiveRightPane } from './rightPaneCoordinator.js';
import { createVaultLoadingSession } from './usecases/vaultLoading.js';
import { createStartupHydration } from './usecases/startupHydration.js';
import { renderVaultLoading, removeVaultLoading } from './views/vaultLoadingView.js';
import { revealStartupWorkspace } from './views/startupView.js';
import { installEditorSaveProtection } from './usecases/editorSaveProtection.js';
import { initSettingsNavigation } from './settingsNavigation.js';
import { configureClipboardImageWorkspace } from './clipboardImage.js';
import { configureDrawioWorkspace } from './drawio.js';
import { configureExcalidrawWorkspace, trackExcalidrawSurface } from './excalidraw.js';
import { configureHomeWorkspace, openTodayNote } from './home.js';
import { configureVaultHealthWorkspace } from './vaultHealth.js';
import {
    initFileIssues,
    recordRuntimeFileIssue,
    recordVaultFileIssue,
    refreshFileIssues,
    resolveVaultFileIssue,
    showFileIssues,
} from './fileIssues.js';

// Keep composed workspace operations available through the public app facade.
export { openTab, closeTab, switchTab, getActiveTab, markTabDirty, updateTabTitle };

let writingLensesController = null;

configureBacklinksWorkspace({
    openTab,
    prepareTabsForVaultLinkRewrite,
    refreshTabsForUpdatedLinks,
});
configureCalendarWorkspace({ openTab });
configureClipboardImageWorkspace({ refreshFileTree });
configureDrawioWorkspace({ markTabDirty, recordTabMtime, saveFileSnapshot, refreshFileTree });
configureExcalidrawWorkspace({
    findTab: tabId => getState('openTabs').find(tab => tab.id === tabId) || null,
    recordTabEdit,
    recordTabMtime,
    saveFileSnapshot,
    refreshFileTree,
});
trackExcalidrawSurface();
configureEditorWorkspace({
    closeTab,
    confirm: confirmDialog,
    getActiveTab,
    markTabDirty,
    openFile: handleFileOpen,
    openPDFPreview,
    openRawTextPreview,
    openTab,
    refreshFileTree,
    recordTabContent,
    recordTabCursor,
    recordTabEdit,
    replaceActiveFileTab,
    saveActiveFile: saveActiveTabFile,
    saveFileSnapshot,
    switchTab,
});
configureFileTreeWorkspace({
    closeTab,
    closeTabsForDeletedPath,
    openFile: handleFileOpen,
    openTab,
    prepareTabsForNoteMerge,
    prepareTabsForPathCopy,
    prepareTabsForPathDelete,
    prepareTabsForPathMove,
    moveWritingPaths: operation => writingLensesController ? writingLensesController.movePaths(operation) : operation(),
    refreshTabsForUpdatedLinks,
    updateTabsForMovedPath,
});
configureHistoryWorkspace({ saveFileSnapshot });
configureHomeWorkspace({ openTab });
configureKanbanWorkspace({ openTab, openFile: handleFileOpen });
configureLinkStyleWorkspace({ prepareTabsForVaultLinkRewrite, refreshTabsForUpdatedLinks });
configurePDFPreviewWorkspace({ openFile: handleFileOpen, saveFileSnapshot });
configureSearchWorkspace({ openTab });
configureVaultHealthWorkspace({ openTab });
configureTabManagerWorkspace({ confirm: confirmDialog });

let autoSaveTimer = null;
let vaultEventsInitialized = false;
let externalLaunchHandlingReady = false;
let externalLaunchQueue = Promise.resolve();
let pendingExternalLaunchFiles = [];
const claimedExternalLaunchIDs = new Set();
const vaultLoadingSession = createVaultLoadingSession({
    readStatus: () => backend().GetVaultLoadStatus(),
    present: renderVaultLoading,
    remove: removeVaultLoading,
});
const startupHydration = createStartupHydration({
    loadSession,
    loadTabSize: initTabSizePreference,
    loadLinkStyle: initLinkStylePreference,
    loadAutomation: async () => {
        try {
            setAutoCommitEnabled(await backend().AutoCommitLoad());
        } catch (_) { /* keep the enabled-on-save default */ }
    },
    loadEditorPreferences: initTheme,
});

function claimExternalLaunchFile(file) {
    const id = String(file?.id || '');
    if (!id || claimedExternalLaunchIDs.has(id)) return false;
    claimedExternalLaunchIDs.add(id);
    return true;
}

function externalLaunchOptions() {
    return {
        closeTab,
        confirm: confirmDialog,
        onExternalKept: addExternalFileTreeEntry,
        onImported: () => refreshFileTree(),
        onImportError: error => {
            log.warn('Could not import external launch note:', error);
            statusBar.set('Opened outside vault; import failed');
        },
        claimExternalFile: claimExternalLaunchFile,
    };
}

async function importActiveExternalNote(tab) {
    try {
        const imported = await importOpenExternalTab(tab, {
            save: () => saveActiveTabFile(),
            openTab,
            closeTab,
            onImported: () => refreshFileTree(),
            forgetShortcut: forgetExternalFileTreeEntry,
        });
        statusBar.set(imported ? `Imported as “${imported}”` : 'The note was not imported because it could not be saved');
    } catch (error) {
        log.warn('Could not import external note:', error);
        statusBar.set('Could not import the note');
    }
}

function enqueueExternalLaunchFiles(files) {
    const received = Array.isArray(files) ? files : [];
    if (!externalLaunchHandlingReady) {
        pendingExternalLaunchFiles.push(...received);
        return;
    }
    externalLaunchQueue = externalLaunchQueue
        .catch(() => {})
        .then(() => openExternalLaunchFiles(received, openTab, externalLaunchOptions()))
        .catch(error => {
            log.warn('Could not handle forwarded launch notes:', error);
            statusBar.set('Could not open forwarded note');
        });
}

async function initializeExternalLaunchHandling() {
    await openLaunchExternalFiles(openTab, externalLaunchOptions());
    externalLaunchHandlingReady = true;
    const pending = pendingExternalLaunchFiles;
    pendingExternalLaunchFiles = [];
    if (pending.length) {
        enqueueExternalLaunchFiles(pending);
        await externalLaunchQueue;
    }
}

function configureAutoSave(seconds) {
    if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
        autoSaveTimer = null;
    }
    if (!Number.isFinite(seconds) || seconds <= 0) return;

    autoSaveTimer = setInterval(() => {
        const activeTab = getActiveTab();
        if (activeTab && activeTab.dirty && (activeTab.type === 'file' || activeTab.type === 'excalidraw')) {
            void saveActiveTabFile().catch(() => {});
        }
    }, seconds * 1000);
}

// Wails exposes the same event API on Linux/WebKit, Windows/WebView2, and
// macOS/WKWebView. A native backend watcher emits these notifications, so the
// UI can react to real filesystem changes without a full tree poll every few
// seconds.
export function initVaultChangeNotifications(runtime = window.runtime) {
    if (vaultEventsInitialized) return false;
    const registered = registerVaultChangeEvents(runtime, {
        onVaultChanged: (payload = {}) => {
            invalidateCalendarCache();
            // Older backends omit `paths`; an unknown scope refreshes everything.
            const changedPaths = vaultChangeScope(payload.paths);
            if (payload.tree_changed !== false) scheduleFileTreeRefresh(undefined, changedPaths);
            refreshCalendarIfVisible();
            // Figaro already projected its own saved Markdown snapshot into
            // Kanban. A watcher acknowledgement for that write must not send
            // the complete board across the native bridge again. Older
            // backends omit this field, so retain their conservative refresh.
            if (payload.kanban_changed !== false) {
                refreshKanbanData().catch(() => {});
            }
            document.dispatchEvent(new CustomEvent('vault-filesystem-changed', { detail: { paths: changedPaths } }));
            refreshFileIssues().catch(() => {});
        },
        onKanbanIndexed: () => {
            invalidateCalendarCache();
            refreshCalendarIfVisible();
            document.dispatchEvent(new CustomEvent('vault-filesystem-changed'));
            refreshKanbanData().catch(() => {});
            refreshFileIssues().catch(() => {});
        },
        onHistoryChanged: () => {
            document.dispatchEvent(new CustomEvent('vault-history-changed'));
        },
        onVaultLoadProgress: payload => {
            vaultLoadingSession.update(payload);
        },
        onExternalFilesOpened: enqueueExternalLaunchFiles,
    });
    if (registered) vaultEventsInitialized = true;
    return registered;
}

/**
 * Initialize calendar navigation buttons
 */
function initCalendarNav() {
    const prevBtn = document.getElementById('cal-prev-month');
    const nextBtn = document.getElementById('cal-next-month');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => navigateCalendarMonth(-1));
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => navigateCalendarMonth(1));
    }
}

/**
 * Initialize title-bar and persistent sidebar navigation controls.
 */
export function initTopBar() {
    initSettingsNavigation({
        openSettings: () => openTab('settings', 'Settings', 'settings', {}),
    });
    // Toggle sidebar
    const toggleBtn = document.getElementById('toggle-sidebar');
    const sidebar = document.getElementById('sidebar');
    const setSidebarCollapsed = (collapsed) => {
        if (!sidebar) return;

        const requestedWidth = getState('sidebarWidth');
        const layout = sidebarLayoutPlan({
            collapsed,
            expandedWidth: requestedWidth,
        });
        if (requestedWidth !== layout.expandedWidth) {
            setState('sidebarWidth', layout.expandedWidth);
        }
        setState('sidebarCollapsed', collapsed);
        sidebar.classList.toggle('collapsed', collapsed);
        const content = sidebar.querySelector('.sidebar-content');
        if (content) {
            if (collapsed && content.contains(document.activeElement)) toggleBtn?.focus();
            content.inert = collapsed;
            content.setAttribute('aria-hidden', String(collapsed));
        }
        applySidebarLayout(sidebar, layout);
        toggleBtn?.setAttribute('aria-expanded', String(!collapsed));
        const sidebarResizer = document.getElementById('sidebar-resizer');
        sidebarResizer?.classList.toggle('sidebar-resizer-hidden', collapsed);
        if (sidebarResizer) {
            sidebarResizer.tabIndex = collapsed ? -1 : 0;
            sidebarResizer.setAttribute('aria-hidden', String(collapsed));
        }
        document.documentElement.removeAttribute('data-startup-sidebar-collapsed');

    };

    if (toggleBtn && sidebar) {
        setSidebarCollapsed(Boolean(getState('sidebarCollapsed')));
        toggleBtn.addEventListener('click', () => {
            setSidebarCollapsed(!getState('sidebarCollapsed'));
        });
    }

    // ── App name → workspace overview ──
    const homeBtn = document.getElementById('topbar-home');
    if (homeBtn) {
        homeBtn.addEventListener('click', () => {
            showWorkspaceHome();
        });
    }

    // ── Sidebar workspace destinations → persistent connected side tabs ──
    const calBtn = document.getElementById('sidebar-calendar');
    const rightSidebar = document.getElementById('right-sidebar');
    if (calBtn) {
        calBtn.addEventListener('click', () => {
            toggleWorkspaceTab('calendar-workspace', 'Calendar', 'calendar-workspace');
        });
    }

    // The right pane is shared by History, Outline, and previews.
    const rsClose = document.getElementById('right-sidebar-close');
    if (rsClose && rightSidebar) {
        rsClose.addEventListener('click', () => {
            if (!closeActiveRightPane()) {
                setRightSidebarOpen(rightSidebar, false);
                rightSidebar.style.width = '';
                rightSidebar.style.minWidth = '';
                document.getElementById('right-sidebar-resizer')?.classList.remove('visible');
                window.dispatchEvent(new Event('resize'));
            }
        });
    }

    const kanbanBtn = document.getElementById('sidebar-kanban');
    if (kanbanBtn) {
        kanbanBtn.addEventListener('click', () => {
            toggleWorkspaceTab('kanban', 'Kanban', 'kanban');
        });
    }

    const graphBtn = document.getElementById('sidebar-graph');
    if (graphBtn) {
        graphBtn.addEventListener('click', () => {
            toggleWorkspaceTab('graph', 'Graph', 'graph');
        });
    }

    const settingsBtn = document.getElementById('topbar-settings');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            toggleWorkspaceTab('settings', 'Settings', 'settings');
        });
    }

    // Keep button active states in sync with tabs
    const syncNavigationState = () => {
        const activeTabId = getState('activeTabId');
        const activeType = getActiveTab()?.type;
        for (const [button, type] of [
            [calBtn, 'calendar-workspace'],
            [kanbanBtn, 'kanban'],
            [graphBtn, 'graph'],
        ]) {
            const selected = activeType === type;
            button?.classList.toggle('ui-document-tab--active', selected);
            if (selected) button?.setAttribute('aria-current', 'page');
            else button?.removeAttribute('aria-current');
        }
        settingsBtn?.classList.toggle('active', activeTabId === 'settings');
        homeBtn?.classList.toggle('active', activeTabId === null);
    };
    subscribe('tabPresentation', syncNavigationState, 'workspace-navigation');
    subscribe('activeTabId', syncNavigationState, 'workspace-navigation');
    syncNavigationState();

    // ── Sidebar search ──
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (searchInput.value.trim()) {
                    performGlobalSearch(searchInput.value.trim());
                } else {
                    clearGlobalSearch(false);
                }
            }, 200);
        });
        searchInput.addEventListener('keydown', (e) => {
            handleSearchKeydown(e);
        });
        searchInput.addEventListener('focus', () => {
            if (searchInput.value.trim()) {
                performGlobalSearch(searchInput.value.trim());
            }
        });
    }

    // Backlinks status bar
    const backlinksEl = document.getElementById('backlinks-status');
    if (backlinksEl) {
        backlinksEl.addEventListener('click', () => {
            const activeTab = getActiveTab();
            if (activeTab && activeTab.type === 'file' && activeTab.path) {
                openTab('backlinks-' + activeTab.path, 'Relationships', 'backlinks', { targetPath: activeTab.path });
            }
        });
    }
}

/**
 * Initialize keyboard shortcuts
 */
export function initKeyboardShortcuts() {
    const onKeydown = e => {
        const shortcut = globalShortcutAction(e);
        if (shortcut) {
            if (shortcut === 'document-find' && getActiveTab()?.type !== 'file') return;
            if (shortcut === 'writing-lenses' && !/\.(?:md|markdown|mdown|mkdn)$/iu.test(getActiveTab()?.path || '')) return;
            e.preventDefault();
            e.stopPropagation();

            if (shortcut === 'quick-note') {
                void createInboxNote();
            } else if (shortcut === 'daily-note') {
                void openTodayNote().catch(error => errorDialog('Couldn’t open today’s note', error, 'Try again from Home or the daily-note shortcut.'));
            } else if (shortcut === 'toggle-sidebar') {
                document.getElementById('toggle-sidebar')?.click();
            } else if (shortcut === 'global-search') {
                if (getState('sidebarCollapsed')) document.getElementById('toggle-sidebar')?.click();
                document.getElementById('global-search-input')?.focus();
            } else if (shortcut === 'document-find') {
                openEditorSearch();
            } else if (shortcut === 'writing-lenses') {
                writingLensesController?.toggle();
            }
            return;
        }
        
        // Ctrl/Cmd + S: Save current file
        if (isSaveShortcut(e)) {
            e.preventDefault();
            void saveActiveTabFile({ failurePrompt: 'always' }).catch(() => {});
        }
        
        // Ctrl/Cmd + W: Close current tab
        if (isCloseTabShortcut(e)) {
            e.preventDefault();
            const activeTab = getActiveTab();
            if (activeTab) closeTab(activeTab.id);
        }
        
        // Escape: Close modals, search, etc.
        if (e.key === 'Escape') {
            // Close context menu
            document.querySelectorAll('.context-menu').forEach(m => m.remove());
            // Close search suggestions
            document.querySelectorAll('.cm-tooltip-autocomplete').forEach(t => t.remove());
        }
    };
    document.addEventListener('keydown', onKeydown, true);
    return () => document.removeEventListener('keydown', onKeydown, true);
}

/**
 * Handle file opening from file tree
 */
export async function handleFileOpen(filePath, options) {
    try {
        const result = await backend().ReadFile(filePath);
        if (result) {
            if (result.issue) {
                recordVaultFileIssue(result.issue);
                void showFileIssues({ path: filePath });
                return false;
            }
            if (result.binary) {
                const issue = {
                    path: filePath,
                    code: 'binary',
                    severity: 'warning',
                    title: 'File appears to be binary',
                    detail: 'Figaro did not open this file as text.',
                    guidance: 'Open it with the default application or verify its file type.',
                };
                recordVaultFileIssue(issue);
                void showFileIssues({ path: filePath });
                return false;
            }
            resolveVaultFileIssue(filePath);
            openTab(filePath, result.path.split('/').pop() || filePath, 'file', {
                path: filePath,
                mtime: result.mtime,
                preparedFile: result,
            });
            return true;
        }
        // No file has this name. Only a request that names a note to start
        // (Vim :e) gets an unsaved buffer for it.
        if (options?.createMissing === true) {
            openTab(filePath, filePath.split('/').pop() || filePath, 'file', { path: filePath, isNew: true });
            return true;
        }
        return false;
    } catch (err) {
        log.error('Failed to open file:', err);
        recordRuntimeFileIssue({
            path: filePath,
            code: 'unreadable',
            severity: 'danger',
            title: 'File couldn’t be read',
            detail: `Figaro could not read this file: ${err?.message || err}. The file was not changed.`,
            guidance: 'Check its permissions and whether another application has locked it, then check again.',
        });
        void showFileIssues({ path: filePath });
        return false;
    }
}


/**
 * Restore previously open tabs from saved session
 * @returns {Promise<{restored: boolean, deferredActiveTabId: string|null}>}
 */
async function restoreOpenTabs() {
    const restoredTabs = state._restoredTabs;
    const restoredActiveId = state._restoredActiveTabId;
    
    if (!restoredTabs || !restoredTabs.length) {
        return { restored: false, deferredActiveTabId: null };
    }
    
    state._restoredTabs = null;
    state._restoredActiveTabId = null;

    const plan = restoredWorkspacePlan(restoredTabs, restoredActiveId);
    const openedIDs = new Set();
    for (const restored of plan.tabs) {
        openTab(restored.id, restored.title, restored.type, {
            ...restored.data,
            activate: false,
        });
        openedIDs.add(restored.id);
    }

    if (!openedIDs.size) {
        setState('pinnedTabs', []);
        state._restoredCursorStates = null;
        return { restored: false, deferredActiveTabId: null };
    }
    setState('pinnedTabs', (getState('pinnedTabs') || []).filter(id => openedIDs.has(id)));

    // Install cursor states before the restored active tab is mounted. The
    // file loader applies this snapshot during its document replacement.
    if (state._restoredCursorStates) {
        restoreTabCursorStates(state._restoredCursorStates);
        state._restoredCursorStates = null;
    }

    const activePlan = plan.tabs.find(tab => tab.id === plan.activeTabId);
    const deferredActiveTabId = activePlan?.type === 'file' ? null : plan.activeTabId;
    if (activePlan?.type === 'file' && openedIDs.has(plan.activeTabId)) {
        await switchTab(plan.activeTabId);
    }

    return { restored: true, deferredActiveTabId };
}

function installStartupSaveProtection() {
    installSessionFlush();
    return installEditorSaveProtection({
        listen: (name, handler) => window.addEventListener(name, handler),
        registerClose: setWindowCloseRequestHandler,
        // Alt+F4, the window manager, the macOS close button and Quit reach
        // the host first; it forwards them here instead of closing.
        nativeClose: {
            listen: handler => window.runtime?.EventsOn?.(NATIVE_CLOSE_REQUESTED_EVENT, () => { void handler(); }),
            listening: announceNativeCloseListener,
            acknowledge: acknowledgeNativeCloseRequest,
            decline: declineNativeCloseRequest,
        },
        loadInterval: () => backend().AutoSaveLoad(),
        configureInterval: configureAutoSave,
        tabs: () => getState('openTabs'),
        activeId: () => getState('activeTabId'),
        // The buffer the active tab owns, never a revision preview's text.
        activeContent: activeFileContentSnapshot,
        save: (tab, content, options) => saveFileSnapshot(tab, content, { ...options, durabilityOnly: true }),
        saveDrawing: (tab, options) => saveDrawingTab(tab.id, options),
        close: closeNativeWindow,
        // Quitting persists in-memory cursors, but a slow disk cannot hold the
        // window open: session state is recoverable, unlike note content.
        saveSession: () => flushSessionWithin(1500),
        confirmClose: dirty => confirmDialog(
            'Unsaved changes',
            `These files have unsaved changes: ${dirty.map(tab => tab.title).join(', ')}\n\nSave them before exiting?`,
            false, false, {
                tone: 'warning', icon: 'warning', confirmLabel: 'Save and exit',
                cancelLabel: 'Keep editing', extraLabel: 'Exit without saving', extraDanger: true,
            },
        ),
    });
}

/**
 * Initialize all application modules
 */
export async function initApp() {
    // Guard against double initialization
    if (window._appInitialized) return;
    window._appInitialized = true;
    window._appReady = false;
    configureDatePickerCalendarSource({ loadMonthData: loadCalendarMonthAppearance });

    initStatusBarPresentation();
    initFileIssues();
    statusBar.set('Initializing...');
    const languageSupportReady = startupTimings.measure('parsers', preloadLanguageSupport);
    initializeDiagramRenderers();
    
    // Initialize persistent state
    initState();
    
    // Initialize UI components that don't need backend
    try {
        initSidebarResizer();
    } catch (e) {
        console.error('❌ APP: initSidebarResizer crashed:', e);
    }
    initCalendarNav();
    initTopBar();
    initPureEditingChrome();
    initKeyboardShortcuts();
    initWindowChrome();
    initWorkspaceChromeState({ subscribe, getState });
    initExternalFileNotice({ onImport: importActiveExternalNote });
    
    // Wait until Wails has published the bound Go App object.
    statusBar.set('Connecting to backend...');
    await startupTimings.measure('backend', waitForBackend);
    startupTimings.connect(timing => backend().RecordStartupTiming(timing));
    // Configuration and Git-open findings already exist before the background
    // vault scan. Publish them passively now; indexing will merge its per-file
    // findings later without opening a startup dialog.
    await startupTimings.measure('file-issues', refreshFileIssues);

    // Apply the persisted shell appearance before exposing or starting vault
    // discovery. The loading surface therefore never flashes the bundled
    // default theme while a different saved theme is being read.
    await startupTimings.measure('appearance', initThemeAppearance);

    // Subscribe before explicitly starting the backend work. Hydrate all
    // interaction- and geometry-affecting state concurrently with the portable
    // session, then expose the restored editor with one authoritative profile.
    initVaultChangeNotifications();
    statusBar.set('Restoring workspace...');
    await startupTimings.measure('preferences', () => startupHydration.hydrate());
    
    // Initialize editor (CodeMirror 6)
    statusBar.set('Loading editor...');
    await startupTimings.measure('editor', initEditor);
    
    // Protect the restored editor before it can accept input.
    const spellingDictionary = createSpellingDictionary({
        load: () => backend().SpellingDictionaryLoad(),
        add: word => backend().SpellingDictionaryAdd(word),
        remove: word => backend().SpellingDictionaryRemove(word),
        onChange: words => {
            setSpellingWords(words);
            document.dispatchEvent(new Event('figaro:spellcheck-changed'));
        },
    });
    initTabManager({ dictionary: spellingDictionary });
    const saveProtectionReady = startupTimings.measure('save-protection', installStartupSaveProtection);
    initEditorBreadcrumb();
    initFileTree();

    // The backend has already pruned stale portable paths. Recreate inactive
    // tabs as metadata only, then await the single active file read before any
    // full-vault discovery can compete with it.
    const restoration = await startupTimings.measure('restore-document', restoreOpenTabs);
    await startupTimings.measure('launch-documents', initializeExternalLaunchHandling);
    
    // Initialize calendar
    initCalendar();
    
    // Initialize kanban
    initKanban();
    
    // Initialize search
    initSearch();
    
    // Initialize backlinks
    initBacklinks();

    // Initialize history panel
    initHistoryPanel();
    await startupTimings.measure('activity', initActivity);

    // Outline shares the right sidebar with History and PDF Preview.
    initOutlinePanel();

    // PDF and raw-text previews share the right sidebar with History and
    // Document outline; Calendar remains independent in the left sidebar.
    initPDFPreview();
    initRawTextPreview();
    const dictionaryReady = startupTimings.measure('dictionary', () => spellingDictionary.restore()).catch(error => log.warn('Could not load the spelling dictionary:', error));
    const writingReady = startupTimings.measure('writing', () => {
        const analysisPorts = createWritingAdapters(backend());
        writingLensesController = initWritingLenses({
            dictionary: spellingDictionary,
            dictionaryReady,
            setSpelling: spelling => {
                // Right-click suggestions come from the spelling worker.
                setSpellcheck({ ...spelling, suggest: analysisPorts.spelling.suggest });
                // Context-menu spelling accepts the same personal and vault words as review.
                if (Array.isArray(spelling?.words)) setSpellingWords(spelling.words);
            },
            // Note titles and saved tags are the vault's vocabulary for spelling.
            vaultVocabulary: {
                read: () => ({ tree: getState('fileTreeData') || [], tags: getState('kanbanCompletionColumns') || [] }),
                subscribe(listener) {
                    const stops = ['fileTreeData', 'kanbanCompletionColumns'].map(key => subscribe(key, listener, 'writing-vocabulary'));
                    return () => stops.forEach(stop => stop());
                },
            },
            getActiveTab,
            // A previewed revision is not the note: it is neither reviewed nor
            // allowed to re-anchor the note's saved review decisions.
            getEditorDocumentTabId: () => {
                const tabId = getEditorDocumentTabId();
                return editorPreviewLiveContent(tabId) === null ? tabId : null;
            },
            getView: getEditorView,
            analysisPorts,
            focusEditor: () => getEditorView()?.focus(),
            loadDecisions: path => backend().WritingDecisionsLoad(path),
            changeDecisions: (path, command) => backend().WritingDecisionsChange(path, command),
            loadPreferences: path => backend().WritingLensesLoad(path),
            savePreferences: (path, preferences) => backend().WritingLensesSave(path, preferences),
            applyAllPreferences: preferences => backend().WritingLensesApplyAll(preferences),
        });
        return writingLensesController?.ready;
    }).catch(error => {
        log.warn('Writing lenses could not finish startup:', error);
    });
    initEditorPreviewLaunchers({
        getEditorView,
        getActiveTab,
        getEditorContent,
        getEditorDocumentTabId,
        openRawTextPreview,
        openPDFPreview,
        onError(error, kind) {
            log.error(`${kind === 'pdf' ? 'PDF' : 'Raw text'} preview failed:`, error);
            statusBar.set(`${kind === 'pdf' ? 'PDF' : 'Raw text'} preview couldn’t open`);
        },
    });

    // CodeMirror derives line-number width and restored scroll geometry from
    // the mounted document. Let those measurements settle while the editor is
    // concealed, then publish one stable first buffer frame.
    await saveProtectionReady;
    await startupTimings.measure('reveal', revealStartupWorkspace);

    // The editor or launch document is now visible with its saved interaction
    // profile. Start background vault work without putting it on that barrier.
    vaultLoadingSession.start();
    await startupTimings.measure('vault-start', async () => {
        await backend().StartVaultLoad();
        await vaultLoadingSession.connect();
    });
    const vaultReady = startupTimings.measure('vault-ready', () => vaultLoadingSession.waitUntilSettled());

    if (restoration.deferredActiveTabId) {
        switchTab(restoration.deferredActiveTabId).catch(error => {
            log.warn('Could not restore the previous workspace view:', error);
        });
    }

    const fileTreeReady = startupTimings.measure('file-tree', refreshFileTree);

    if (!restoration.restored && !getState('activeTabId')) {
        // A missing, empty, or pruned workspace begins at the overview rather
        // than opening an arbitrary note or manufacturing a fake tab.
        showWorkspaceHome();
    }

    const [vaultStatus] = await Promise.all([
        vaultReady,
        fileTreeReady,
        languageSupportReady,
    ]);
    // Persist the repaired workspace so the next launch cannot resurrect
    // removed paths or a legacy synthetic Welcome tab.
    saveSession();
    if (vaultStatus.phase === 'ready') vaultLoadingSession.finish();
    if (vaultStatus.phase === 'ready') await refreshFileIssues();
    
    statusBar.set('Preparing writing lenses…');
    await writingReady;
    statusBar.set('Ready');
    window._appReady = true;
    startupTimings.mark('ready');
    // Ask only now, so an opted-in update prompt never interrupts startup.
    void initUpdateNotifications();

    // Expose API for debugging
    window.app = {
        editorDiagnostics,
        state,
        openTab,
        closeTab,
        switchTab,
        saveActiveFile: saveActiveTabFile,
        handleFileOpen
    };
}

// index.html eagerly loads bootstrap.js, which starts initApp after the native
// backend is ready (or installs the explicit browser-development backend).
