import { getContrastOnPrimary, themes } from '../../../src/theme/colors';

describe('getContrastOnPrimary (PF-457)', () => {
    it('returns dark mode onPrimary (#003914) for dark theme colors', () => {
        expect(getContrastOnPrimary(themes.dark.colors)).toBe('#003914');
    });

    it('returns light mode onPrimary (#ffffff) for light theme colors', () => {
        expect(getContrastOnPrimary(themes.light.colors)).toBe('#ffffff');
    });

    it('falls back to textOnPrimary when onPrimary is absent in partial mocks', () => {
        expect(getContrastOnPrimary({ textOnPrimary: '#112233' })).toBe('#112233');
    });

    it('falls back to #ffffff when theme colors are missing or omit both tokens', () => {
        expect(getContrastOnPrimary({})).toBe('#ffffff');
        expect(getContrastOnPrimary(null)).toBe('#ffffff');
        expect(getContrastOnPrimary(undefined)).toBe('#ffffff');
    });
});
