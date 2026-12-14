/** A candidate for one encounter. Equal target IDs must describe comparable scores. */
export type Candidate = {
    readonly team: readonly string[];
    readonly target: string;
    readonly mean: number;
};
export type Pack<T extends Candidate> = {
    mean: number;
    rows: T[];
};
function checkSize(n: number, key: string, min: number) {
    if (!Number.isSafeInteger(n) || n < min)
        throw new RangeError('Invalid ' + key);
}
function validateTeam(team: readonly string[]) {
    if (!Array.isArray(team) || team.length !== 5 || team.some(id => typeof id !== 'string' || !id.trim()) || new Set(team).size !== 5)
        throw new TypeError('A team requires five distinct nonempty IDs');
}
/**
 * Find up to limit high-scoring sets of disjoint teams using a bounded beam.
 * Scores are supplied by the caller. Filter ineligible teams before calling.
 * Keeps original row objects, including any extra metadata and the slot order.
 */
export function chooseTeams<T extends Candidate>(rows: readonly T[], count: number, limit = 2, width = 700): Pack<T>[] {
    checkSize(count, 'count', 1);
    if (count > 5)
        throw new RangeError('Choose one to five teams');
    checkSize(limit, 'limit', 1);
    checkSize(width, 'width', 1);
    const sameTarget = new Map<string, {
        row: T;
        mean: number;
    }[]>();
    for (const row of rows) {
        validateTeam(row.team);
        if (typeof row.target !== 'string' || !row.target.trim())
            throw new TypeError('Missing encounter ID');
        const mean = row.mean;
        if (!Number.isFinite(mean) || mean <= 0 || mean > Number.MAX_VALUE / count)
            throw new RangeError('Invalid score');
        const group = sameTarget.get(row.target);
        if (group)
            group.push({ row, mean });
        else
            sameTarget.set(row.target, [{ row, mean }]);
    }
    const packs: Pack<T>[] = [];
    for (const group of sameTarget.values()) {
        const perRoster = new Map<string, typeof group[number]>();
        for (const entry of group) {
            const key = JSON.stringify([...entry.row.team].sort());
            if (!perRoster.has(key) || entry.mean > perRoster.get(key)!.mean)
                perRoster.set(key, entry);
        }
        const list = [...perRoster.values()].sort((a, b) => b.mean - a.mean);
        const ids = [...new Set(list.flatMap(r => r.row.team))], bits = new Map(ids.map((id, i) => [id, BigInt(1) << BigInt(i)]));
        const masks = list.map(r => r.row.team.reduce((m, id) => m | bits.get(id)!, BigInt(0)));
        let states: {
            mask: bigint;
            indexes: number[];
            mean: number;
        }[] = [{ mask: BigInt(0), indexes: [], mean: 0 }];
        for (let depth = 0; depth < count; depth++) {
            // Keep the same stable top-width beam without allocating/sorting every
            // expansion. The root is the worst retained state; later ties lose first.
            const next: (typeof states[number] & {
                order: number;
            })[] = [];
            let order = 0;
            const worse = (a: typeof next[number], b: typeof next[number]) => a.mean < b.mean || (a.mean === b.mean && a.order > b.order);
            for (const s of states)
                for (let i = (s.indexes.at(-1) ?? -1) + 1; i < list.length; i++)
                    if (!(s.mask & masks[i])) {
                        const mean = s.mean + list[i].mean, sequence = order++;
                        if (next.length >= width && mean <= next[0].mean)
                            continue;
                        const entry = { mask: s.mask | masks[i], indexes: [...s.indexes, i], mean, order: sequence };
                        if (next.length < width) {
                            let at = next.length;
                            next.push(entry);
                            while (at > 0) {
                                const parent = (at - 1) >> 1;
                                if (!worse(entry, next[parent]))
                                    break;
                                next[at] = next[parent];
                                at = parent;
                            }
                            next[at] = entry;
                        }
                        else {
                            let at = 0;
                            while (at * 2 + 1 < next.length) {
                                let child = at * 2 + 1;
                                if (child + 1 < next.length && worse(next[child + 1], next[child]))
                                    child++;
                                if (!worse(next[child], entry))
                                    break;
                                next[at] = next[child];
                                at = child;
                            }
                            next[at] = entry;
                        }
                    }
            states = next.sort((a, b) => b.mean - a.mean || a.order - b.order).slice(0, width);
            if (!states.length)
                break;
        }
        for (const s of states)
            if (s.indexes.length === count)
                packs.push({ mean: s.mean, rows: s.indexes.map(i => list[i].row) });
    }
    return packs.sort((a, b) => b.mean - a.mean).slice(0, limit);
}
type Bound = {
    index: number;
    value: number;
};
/** Select the same diverse seeds as a full scan, retaining input-order ties.
 * Scores are nonnegative screening weights. Usage only increases, so a cached
 * score is an upper bound until this candidate reaches the top of the heap.
 * All state belongs to this call; no account or Boss data survives a search.
 */
export function selectSearchSeeds<T extends {
    team: readonly string[];
}>(ranked: readonly T[], score: (v: T) => number, limit: number, legacy: ReadonlySet<T>, legacyCount: number): T[] {
    checkSize(limit, 'limit', 0);
    checkSize(legacyCount, 'legacyCount', 0);
    const weights = ranked.map(candidate => { validateTeam(candidate.team); const weight = score(candidate); if (!Number.isFinite(weight) || weight < 0)
        throw new RangeError('Invalid screening weight'); return weight; }), usage = new Map<string, number>(), taken = new Set<number>();
    const selected: T[] = [], all: Bound[] = [], original: Bound[] = [];
    const better = (a: Bound, b: Bound) => a.value > b.value || a.value === b.value && a.index < b.index;
    const push = (heap: Bound[], node: Bound) => {
        let i = heap.length;
        heap.push(node);
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (!better(node, heap[parent]))
                break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = node;
    };
    const pop = (heap: Bound[]) => {
        const top = heap[0], last = heap.pop()!;
        if (heap.length) {
            let i = 0;
            while (i * 2 + 1 < heap.length) {
                let child = i * 2 + 1;
                if (child + 1 < heap.length && better(heap[child + 1], heap[child]))
                    child++;
                if (!better(heap[child], last))
                    break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = last;
        }
        return top;
    };
    ranked.forEach((v, index) => {
        // Keep separate bounds in both heaps: updating one cannot reorder the other.
        push(all, { index, value: weights[index] });
        if (legacy.has(v))
            push(original, { index, value: weights[index] });
    });
    const take = (heap: Bound[]): number | null => {
        while (heap.length) {
            const top = pop(heap);
            if (taken.has(top.index))
                continue;
            const value = weights[top.index] / (1 + ranked[top.index].team.reduce((n, id) => n + (usage.get(id) ?? 0), 0));
            if (value === top.value)
                return top.index;
            push(heap, { index: top.index, value });
        }
        return null;
    };
    while (selected.length < limit && taken.size < ranked.length) {
        const index = (selected.length < legacyCount ? take(original) : null) ?? take(all);
        if (index === null)
            break;
        taken.add(index);
        const v = ranked[index];
        selected.push(v);
        for (const id of v.team)
            usage.set(id, (usage.get(id) ?? 0) + 1);
    }
    return selected;
}
