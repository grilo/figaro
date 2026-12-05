/**
 * Number of Playwright workers asked for through FIGARO_PLAYWRIGHT_WORKERS.
 * Unset keeps Playwright's default of half the machine's cores. On a machine
 * that other work is loading, that many browsers starve one another and
 * timing checks fail; a lower count runs the same tests more slowly.
 */
export function workerCount(value) {
    if (value === undefined || value === '') return undefined;
    if (!/^[1-9]\d*$/u.test(value)) {
        throw new Error('FIGARO_PLAYWRIGHT_WORKERS must be a whole number of at least 1');
    }
    return Number(value);
}
