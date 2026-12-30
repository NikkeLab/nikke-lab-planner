/** Offline Raid Rush scoring. Enter decimal strings in units of 100,000,000 points. */
import type { Element } from './planner.ts';

export const rushCodes = ['fire', 'water', 'wind', 'electric', 'iron'] as const;
export type SeasonScore = { readonly season: number; readonly code: Element; readonly raw: string };
export type MemberScore = { readonly boss: string; readonly member: string; readonly raw: string };
const scale = 100_000_000;
const places = 15;

// Six whole digits keep all five-code and fifteen-member totals within safe integers.
export function parseRushScore(raw: string): number | null {
    const text = raw.trim();
    if (!text) return null;
    if (!/^\d{1,6}(?:\.\d{1,8})?$/.test(text)) throw new RangeError('Invalid score');
    const [whole, decimals = ''] = text.split('.');
    return Number(whole) * scale + Number(decimals.padEnd(8, '0'));
}

export function formatRushScore(points: number | null): string {
    if (points === null) return '—';
    if (!Number.isSafeInteger(points) || points < 0) throw new RangeError('Invalid points');
    const digits = String(points).padStart(9, '0');
    const fraction = digits.slice(-8).replace(/0+$/, '');
    return digits.slice(0, -8) + (fraction ? '.' + fraction : '');
}

/** Keep the first winning season on a tie. Use the boss code, not the attacking element. */
export function personalRush(rows: readonly SeasonScore[]) {
    const best = new Map<Element, { season: number; points: number }>();
    const invalid = new Set<number>();
    for (const { season, code, raw } of rows) {
        if (!rushCodes.includes(code)) throw new RangeError('Unknown boss code');
        if (!Number.isSafeInteger(season) || season < 1) throw new RangeError('Invalid season');
        let points;
        try { points = parseRushScore(raw); }
        catch { invalid.add(season); continue; }
        if (points !== null && points > (best.get(code)?.points ?? -1))
            best.set(code, { season, points });
    }
    const total = invalid.size || !best.size ? null :
        [...best.values()].reduce((sum, entry) => sum + entry.points, 0);
    return { best, invalid, total };
}

function rank(scores: number[], invalid: number[]) {
    const top = scores.sort((a, b) => b - a).slice(0, places);
    const total = invalid.length || !top.length ? null : top.reduce((sum, v) => sum + v, 0);
    const cutoff = top.length === places && !invalid.length ? top[places - 1] : null;
    return { total, invalid, count: scores.length, used: top.length, cutoff };
}

// A single selected boss. A second column identifies retries by member ID.
// Detect the format for the whole paste so unlabelled scores cannot double count.
export function unionRush(raw: string) {
    const scores: number[] = [], invalid: number[] = [];
    const lines = raw.split(/\r\n?|\n/);
    const named = lines.some(line => line.trim() && line.includes('\t'));
    const best = new Map<string, number>();
    lines.forEach((line, i) => {
        if (!line.trim()) return;
        const fields = line.split('\t');
        const member = fields[0].trim();
        if (named && (fields.length !== 2 || !member)) {
            invalid.push(i + 1);
            return;
        }
        try {
            const points = parseRushScore(named ? fields[1] : line);
            if (points === null) return;
            if (!named) scores.push(points);
            else if (points > (best.get(member) ?? -1)) best.set(member, points);
        } catch { invalid.push(i + 1); }
    });
    return rank(named ? [...best.values()] : scores, invalid);
}

/** Select one encounter and merge attempts by member ID before taking the top 15. */
export function unionRushByMember(boss: string, rows: readonly MemberScore[]) {
    if (!boss.trim()) throw new TypeError('Missing boss ID');
    const best = new Map<string, number>(), invalid: number[] = [];
    for (const [i, row] of rows.entries()) {
        if (row.boss !== boss) continue;
        const id = row.member.trim();
        if (!id) throw new TypeError('Missing member ID on row ' + (i + 1));
        let points;
        try { points = parseRushScore(row.raw); }
        catch { invalid.push(i + 1); continue; }
        if (points !== null && points > (best.get(id) ?? -1)) best.set(id, points);
    }
    return rank([...best.values()], invalid);
}
