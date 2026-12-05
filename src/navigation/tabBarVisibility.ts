/**
 * Screens representing deep focus workflows or detail views where the bottom
 * tab bar should be hidden to maximize vertical space and avoid accidental tab switches.
 */
export const HIDDEN_TAB_BAR_ROUTES: ReadonlySet<string> = new Set([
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
]);

/**
 * Screens where horizontal swipe gestures between root tabs must be disabled
 * (either because the tab bar is hidden or because inner gestures/lists exist).
 */
export const SWIPE_DISABLED_ROUTES: ReadonlySet<string> = new Set([
    ...HIDDEN_TAB_BAR_ROUTES,
    'WorkoutDay',
    'ExerciseTracking',
    'WeeklyCalendarV2',
]);

/**
 * Returns true if the bottom tab bar should be hidden when the given nested route is active.
 */
export const shouldHideTabBarForRoute = (routeName?: string): boolean =>
    Boolean(routeName && HIDDEN_TAB_BAR_ROUTES.has(routeName));

/**
 * Returns true if horizontal tab swipe navigation should be disabled for the active route.
 */
export const shouldDisableTabSwipeForRoute = (routeName?: string): boolean =>
    Boolean(routeName && SWIPE_DISABLED_ROUTES.has(routeName));
