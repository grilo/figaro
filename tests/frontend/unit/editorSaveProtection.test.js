import { installEditorSaveProtection } from '../frontend/js/usecases/editorSaveProtection.js';

function harness(overrides = {}) {
    let requestClose, releaseSettings;
    const handlers = {}, tab = { id: 'note', path: 'note.md', type: 'file', title: 'Note', dirty: true, _content: 'draft' };
    const ports = {
        listen: (name, handler) => { handlers[name] = handler; },
        registerClose: handler => { requestClose = handler; },
        loadInterval: () => new Promise(resolve => { releaseSettings = resolve; }),
        configureInterval: jest.fn(), tabs: () => [tab], activeId: () => 'note', activeContent: () => 'latest text',
        confirmClose: jest.fn().mockResolvedValue('confirm'),
        save: jest.fn(async () => { tab.dirty = false; return { success: true }; }),
        close: jest.fn(), saveSession: jest.fn(), ...overrides,
    };
    const ready = installEditorSaveProtection(ports);
    return { ports, handlers, ready, close: () => requestClose(), closeWith: exit => requestClose(exit), release: value => releaseSettings(value), tab };
}

test('installs close protection before startup settings or optional services settle', async () => {
    const h = harness();
    await h.close();
    expect(h.ports.save).toHaveBeenCalledWith(h.tab, 'latest text', { failurePrompt: 'always' });
    expect(h.ports.close).toHaveBeenCalledTimes(1);
    h.release(15); await h.ready;
    expect(h.ports.configureInterval).toHaveBeenCalledWith(15);
});

test.each(['cancel', 'failed-save'])('startup close keeps the editor open after %s', async mode => {
    const h = harness(mode === 'cancel' ? { confirmClose: async () => false } : { save: async () => { throw new Error('disk full'); } });
    await h.close();
    expect(h.ports.close).not.toHaveBeenCalled();
    expect(h.tab.dirty).toBe(true);
});

test('an early interval choice supersedes a delayed startup read', async () => {
    const h = harness();
    h.handlers['figaro:auto-save-interval']({ detail: { seconds: 30 } });
    await Promise.resolve(); h.release(300); await h.ready;
    expect(h.ports.configureInterval.mock.calls).toEqual([[30]]);
});

test('quitting saves notes first, then waits for the workspace session before closing', async () => {
    const order = [];
    let finishSession;
    const h = harness({
        save: jest.fn(async tab => { order.push('note'); tab.dirty = false; return { success: true }; }),
        saveSession: jest.fn(() => { order.push('session'); return new Promise(resolve => { finishSession = resolve; }); }),
        close: jest.fn(() => order.push('close')),
    });
    const closing = h.close();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(order).toEqual(['note', 'session']);
    finishSession(); await closing;
    expect(order).toEqual(['note', 'session', 'close']);
});

test('quitting a clean workspace still persists in-memory cursors', async () => {
    const h = harness({ tabs: () => [] });
    await h.close();
    expect(h.ports.saveSession).toHaveBeenCalledTimes(1);
    expect(h.ports.close).toHaveBeenCalledTimes(1);
});

test('quitting with an unsaved drawing asks first and saves it through its editor', async () => {
    const drawing = { id: 'board.excalidraw.svg', path: 'board.excalidraw.svg', type: 'excalidraw', title: 'board.excalidraw.svg', dirty: true };
    const saveDrawing = jest.fn(async tab => { tab.dirty = false; return { success: true }; });
    const h = harness({ tabs: () => [drawing], saveDrawing });
    await h.close();
    expect(h.ports.confirmClose).toHaveBeenCalledWith([drawing]);
    expect(saveDrawing).toHaveBeenCalledWith(drawing, { failurePrompt: 'always' });
    expect(h.ports.save).not.toHaveBeenCalled();
    expect(h.ports.close).toHaveBeenCalled();
});

describe('a close the operating system asks for', () => {
    function native(overrides = {}) {
        let request, heard = false;
        const nativeClose = { listen: handler => { request = handler; }, listening: jest.fn(() => { heard = Boolean(request); }), acknowledge: jest.fn(), decline: jest.fn() };
        const h = harness({ nativeClose, ...overrides });
        return { ...h, nativeClose, request: () => request(), heard: () => heard };
    }

    test('tells the host it listens only once the listener is installed, so an earlier close is not held', () => {
        const h = native();
        expect(h.nativeClose.listening).toHaveBeenCalledTimes(1);
        expect(h.heard()).toBe(true);
        expect(h.nativeClose.acknowledge).not.toHaveBeenCalled();
    });

    test('is acknowledged at once, then asks about unsaved notes and saves before closing', async () => {
        let answer;
        const h = native({ confirmClose: jest.fn(() => new Promise(resolve => { answer = resolve; })) });
        const closing = h.request();
        await Promise.resolve();
        expect(h.nativeClose.acknowledge).toHaveBeenCalledTimes(1);
        expect(h.ports.close).not.toHaveBeenCalled();

        answer('confirm');
        await closing;
        expect(h.ports.save).toHaveBeenCalledWith(h.tab, 'latest text', { failurePrompt: 'always' });
        expect(h.ports.close).toHaveBeenCalledTimes(1);
        expect(h.nativeClose.decline).not.toHaveBeenCalled();
    });

    test.each([
        ['keeping on editing', { confirmClose: async () => false }],
        ['a save that fails', { save: async () => { throw new Error('disk full'); } }],
    ])('%s keeps the window open and lets the next request ask again', async (_name, overrides) => {
        const h = native(overrides);
        await h.request();
        expect(h.ports.close).not.toHaveBeenCalled();
        expect(h.nativeClose.decline).toHaveBeenCalledTimes(1);
        expect(h.tab.dirty).toBe(true);
    });

    test('a flow that fails releases the host instead of holding every later close', async () => {
        const h = native({ confirmClose: async () => { throw new Error('dialog unavailable'); } });
        await h.request();
        expect(h.ports.close).not.toHaveBeenCalled();
        expect(h.nativeClose.decline).toHaveBeenCalledTimes(1);
    });

    test('a second request while the prompt is open is acknowledged without declining the first', async () => {
        let answer;
        const h = native({ confirmClose: jest.fn(() => new Promise(resolve => { answer = resolve; })) });
        const first = h.request();
        await Promise.resolve();
        await h.request();
        expect(h.nativeClose.acknowledge).toHaveBeenCalledTimes(2);
        expect(h.nativeClose.decline).not.toHaveBeenCalled();
        expect(h.ports.confirmClose).toHaveBeenCalledTimes(1);

        answer('extra');
        await first;
        expect(h.ports.close).toHaveBeenCalledTimes(1);
    });
});

test('another way of leaving runs the same flow and reports whether Figaro is exiting', async () => {
    const restart = jest.fn();
    const kept = harness({ confirmClose: async () => false });
    await expect(kept.closeWith(restart)).resolves.toBe(false);
    expect(restart).not.toHaveBeenCalled();

    const leaving = harness();
    await expect(leaving.closeWith(restart)).resolves.toBe(true);
    expect(leaving.ports.save).toHaveBeenCalled();
    expect(leaving.ports.saveSession).toHaveBeenCalledTimes(1);
    expect(restart).toHaveBeenCalledTimes(1);
    expect(leaving.ports.close).not.toHaveBeenCalled();
});
