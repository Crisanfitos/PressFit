/**
 * Normalizes primary/secondary muscle fields coming from SQL/JSON payloads
 * (arrays, JSON strings, delimiter-separated text, or glued PascalCase names like "AductoresGlúteos")
 * into clean, deduplicated pill labels. Returns [] for empty/invalid inputs.
 */
export const normalizeMuscleList = (raw: unknown): string[] => {
    if (raw == null) return [];

    const collected: string[] = [];

    const pushToken = (token: string) => {
        // Split glued PascalCase/camelCase tokens (e.g., "AductoresGlúteos" -> "Aductores Glúteos")
        const splitGlued = token.replace(
            /(?<=[a-záéíóúüñ])(?=[A-ZÁÉÍÓÚÜÑ])/g,
            '|'
        );
        for (const piece of splitGlued.split('|')) {
            const cleaned = piece.trim();
            if (!cleaned) continue;
            const lower = cleaned.toLowerCase();
            if (lower === '[]' || lower === 'ninguno' || lower === 'none' || lower === 'null' || lower === 'n/a') {
                continue;
            }
            collected.push(cleaned);
        }
    };

    const extractFromValue = (val: unknown) => {
        if (val == null) return;
        if (Array.isArray(val)) {
            val.forEach(extractFromValue);
            return;
        }
        if (typeof val !== 'string') return;

        const trimmed = val.trim();
        if (!trimmed || trimmed === '[]') return;

        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    parsed.forEach(extractFromValue);
                    return;
                }
            } catch {
                // Fall back to string splitting if JSON parse fails
            }
        }

        const parts = trimmed.split(/[,;|/\n]+/);
        for (const part of parts) {
            pushToken(part);
        }
    };

    extractFromValue(raw);

    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of collected) {
        const key = item.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            result.push(item);
        }
    }
    return result;
};

export interface ExerciseMuscleSource {
    grupo_muscular?: string | null;
    grupo_muscular_principal?: string | null;
    musculos_primarios?: unknown;
}

const IGNORED_MUSCLE_PLACEHOLDERS = new Set([
    '',
    'sin grupo',
    'sin grupo especificado',
    'general',
    'none',
    'ninguno',
    'null',
    'n/a',
]);

const normalizeTokenKey = (value: string): string =>
    value
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

/**
 * Resolves the primary display muscle group from Supabase `ejercicios` columns
 * (`grupo_muscular_principal`, `musculos_primarios`) or hydrated `grupo_muscular`.
 */
export const resolvePrimaryMuscle = (
    ex?: ExerciseMuscleSource | null
): string | null => {
    if (!ex) return null;

    if (typeof ex.grupo_muscular_principal === 'string') {
        const cleaned = ex.grupo_muscular_principal.trim();
        if (cleaned && !IGNORED_MUSCLE_PLACEHOLDERS.has(normalizeTokenKey(cleaned))) {
            return cleaned;
        }
    }

    const primaries = normalizeMuscleList(ex.musculos_primarios);
    if (primaries.length > 0) {
        return primaries.join(', ');
    }

    if (typeof ex.grupo_muscular === 'string') {
        const cleaned = ex.grupo_muscular.trim();
        if (cleaned && !IGNORED_MUSCLE_PLACEHOLDERS.has(normalizeTokenKey(cleaned))) {
            return cleaned;
        }
    }

    return null;
};

/**
 * Compares two muscle inputs (string, array, or JSON string) using normalized,
 * accent-insensitive token intersection.
 */
export const hasMatchingMuscle = (a: unknown, b: unknown): boolean => {
    const listA = normalizeMuscleList(a)
        .map(normalizeTokenKey)
        .filter((token) => !IGNORED_MUSCLE_PLACEHOLDERS.has(token));
    const listB = normalizeMuscleList(b)
        .map(normalizeTokenKey)
        .filter((token) => !IGNORED_MUSCLE_PLACEHOLDERS.has(token));

    if (listA.length === 0 || listB.length === 0) return false;
    const setB = new Set(listB);
    return listA.some((token) => setB.has(token));
};

/**
 * Hydrates `ex.ejercicio.grupo_muscular` from primary muscle columns when missing.
 */
export const hydrateScheduledExerciseMuscle = <T extends { ejercicio?: ExerciseMuscleSource | null }>(
    ex: T
): T => {
    if (ex?.ejercicio) {
        const resolved = resolvePrimaryMuscle(ex.ejercicio);
        if (resolved) {
            ex.ejercicio.grupo_muscular = resolved;
        }
    }
    return ex;
};
