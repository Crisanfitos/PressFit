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
