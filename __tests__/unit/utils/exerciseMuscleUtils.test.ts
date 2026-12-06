import {
    normalizeMuscleList,
    resolvePrimaryMuscle,
    hasMatchingMuscle,
    hydrateScheduledExerciseMuscle,
} from '../../../src/utils/exerciseMuscleUtils';

describe('exerciseMuscleUtils (PF-466)', () => {
    it('splits glued PascalCase muscle names including Spanish accents', () => {
        expect(normalizeMuscleList('AductoresGlúteos')).toEqual(['Aductores', 'Glúteos']);
        expect(normalizeMuscleList('TrícepsHombrosPecho')).toEqual(['Tríceps', 'Hombros', 'Pecho']);
    });

    it('preserves space-separated compound muscle names cleanly', () => {
        expect(normalizeMuscleList('Deltoides Posterior')).toEqual(['Deltoides Posterior']);
        expect(normalizeMuscleList('Deltoides Anterior, Tríceps')).toEqual(['Deltoides Anterior', 'Tríceps']);
    });

    it('parses JSON array strings and standard arrays cleanly', () => {
        expect(normalizeMuscleList('["Aductores","Glúteos"]')).toEqual(['Aductores', 'Glúteos']);
        expect(normalizeMuscleList(['Tríceps', 'Hombros', 'tríceps'])).toEqual(['Tríceps', 'Hombros']);
    });

    it('returns empty array for empty values, brackets, null, undefined or none placeholders', () => {
        expect(normalizeMuscleList([])).toEqual([]);
        expect(normalizeMuscleList('[]')).toEqual([]);
        expect(normalizeMuscleList('')).toEqual([]);
        expect(normalizeMuscleList('   ')).toEqual([]);
        expect(normalizeMuscleList('Ninguno')).toEqual([]);
        expect(normalizeMuscleList(null)).toEqual([]);
        expect(normalizeMuscleList(undefined)).toEqual([]);
    });
});

describe('resolvePrimaryMuscle & hasMatchingMuscle (PF-468)', () => {
    it('resolves grupo_muscular_principal before musculos_primarios and legacy grupo_muscular', () => {
        expect(
            resolvePrimaryMuscle({
                grupo_muscular_principal: 'Pecho',
                musculos_primarios: ['Tríceps'],
                grupo_muscular: 'Sin grupo',
            })
        ).toBe('Pecho');

        expect(
            resolvePrimaryMuscle({
                musculos_primarios: ['Espalda', 'Bíceps'],
            })
        ).toBe('Espalda, Bíceps');

        expect(
            resolvePrimaryMuscle({
                grupo_muscular: 'Sin grupo',
            })
        ).toBeNull();
    });

    it('matches primary muscles ignoring accents, casing and multi-value lists', () => {
        expect(hasMatchingMuscle('Gluteos', ['Cuádriceps', 'Glúteos'])).toBe(true);
        expect(hasMatchingMuscle('Pecho', ['Espalda', 'Bíceps'])).toBe(false);
        expect(hasMatchingMuscle('Sin grupo', 'Pecho')).toBe(false);
    });

    it('hydrates scheduled exercise nested ejercicio.grupo_muscular cleanly', () => {
        const scheduled = {
            id: 'ep-1',
            ejercicio: {
                titulo: 'Sentadilla',
                musculos_primarios: ['Cuádriceps'],
                grupo_muscular: undefined as string | undefined,
            },
        };
        hydrateScheduledExerciseMuscle(scheduled);
        expect(scheduled.ejercicio.grupo_muscular).toBe('Cuádriceps');
    });
});
