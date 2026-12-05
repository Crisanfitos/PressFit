import {
    HIDDEN_TAB_BAR_ROUTES,
    SWIPE_DISABLED_ROUTES,
    shouldHideTabBarForRoute,
    shouldDisableTabSwipeForRoute,
} from '../../../src/navigation/tabBarVisibility';

describe('tabBarVisibility helpers (PF-459)', () => {
    const focusRoutes = [
        'Workout',
        'SwapExercise',
        'ExerciseLibrary',
        'ExerciseDetail',
        'RoutineDetail',
        'RoutineEditor',
        'PresetRoutines',
        'ExerciseCatalog',
        'ExerciseProgressDetail',
        'PlateSettings',
        'DataManagement',
        'PhysicalProgress',
    ];

    const rootAndSummaryRoutes = [
        'MonthlyCalendar',
        'WorkoutDay',
        'ProgressMain',
        'MonthlyProgress',
        'WeeklyProgress',
        'DailyProgress',
        'ExerciseTracking',
        'HypertrophyVolume',
        'ProfileMain',
    ];

    it('hides the bottom tab bar for every deep focus or detail route', () => {
        expect(HIDDEN_TAB_BAR_ROUTES.size).toBe(focusRoutes.length);
        for (const routeName of focusRoutes) {
            expect(shouldHideTabBarForRoute(routeName)).toBe(true);
        }
    });

    it('keeps the bottom tab bar visible for undefined and top-level / summary routes', () => {
        expect(shouldHideTabBarForRoute(undefined)).toBe(false);
        expect(shouldHideTabBarForRoute('')).toBe(false);
        for (const routeName of rootAndSummaryRoutes) {
            expect(shouldHideTabBarForRoute(routeName)).toBe(false);
        }
    });

    it('disables tab swipe on focus routes and interactive detail views', () => {
        for (const routeName of focusRoutes) {
            expect(SWIPE_DISABLED_ROUTES.has(routeName)).toBe(true);
            expect(shouldDisableTabSwipeForRoute(routeName)).toBe(true);
        }

        expect(shouldDisableTabSwipeForRoute('WorkoutDay')).toBe(true);
        expect(shouldDisableTabSwipeForRoute('ExerciseTracking')).toBe(true);
        expect(shouldDisableTabSwipeForRoute('WeeklyCalendarV2')).toBe(true);

        expect(shouldDisableTabSwipeForRoute(undefined)).toBe(false);
        expect(shouldDisableTabSwipeForRoute('MonthlyCalendar')).toBe(false);
        expect(shouldDisableTabSwipeForRoute('ProgressMain')).toBe(false);
        expect(shouldDisableTabSwipeForRoute('ProfileMain')).toBe(false);
    });
});
