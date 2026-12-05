import { normalizeMuscleList } from '../../../src/utils/exerciseMuscleUtils';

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
