import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import MonthlyCalendarScreen from '../../src/screens/MonthlyCalendarScreen';
import { RoutineService } from '../../src/services/RoutineService';
import { WorkoutService } from '../../src/services/WorkoutService';
import { AuthContext } from '../../src/context/AuthContext';

jest.mock('../../src/services/RoutineService', () => ({
    RoutineService: {
        getAllWeeklyRoutines: jest.fn().mockResolvedValue({ data: [], error: null }),
        getUserRoutines: jest.fn().mockResolvedValue({ data: [], error: null }),
        getWorkoutsForDateRange: jest.fn().mockResolvedValue({ data: [], error: null }),
    },
}));

describe('MonthlyCalendarScreen Component (RNTL)', () => {
    const mockNavigation = { navigate: jest.fn(), addListener: jest.fn(() => jest.fn()) } as any;

    beforeEach(() => {
        jest.clearAllMocks();
        (RoutineService.getAllWeeklyRoutines as jest.Mock).mockResolvedValue({
            data: [{ id: 'r1', nombre: 'Torso Pierna', activa: true }],
            error: null,
        });
        (RoutineService.getUserRoutines as jest.Mock).mockResolvedValue({
            data: [{ id: 'r1', nombre: 'Torso Pierna', activa: true }],
            error: null,
        });
        (RoutineService.getWorkoutsForDateRange as jest.Mock).mockResolvedValue({
            data: [],
            error: null,
        });
    });

    it('renders CalendarLegend only in monthly viewMode and hides it in weekly viewMode (PF-400)', async () => {
        const { findByTestId, queryByTestId, findByText } = await render(
            <AuthContext.Provider value={{ user: { id: 'user-1' } } as any}>
                <MonthlyCalendarScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        // Initially in weekly viewMode: legend should NOT be present
        expect(queryByTestId('status-legend')).toBeNull();

        // Switch to monthly viewMode
        const monthlyToggle = await findByTestId('toggle-monthly-view');
        fireEvent.press(monthlyToggle);

        // Now in monthly viewMode: legend should be present
        expect(await findByTestId('status-legend')).toBeTruthy();
        expect(await findByText('Hoy')).toBeTruthy();
        expect(await findByText('Completado')).toBeTruthy();

        // Switch back to weekly viewMode
        const weeklyToggle = await findByTestId('toggle-weekly-view');
        fireEvent.press(weeklyToggle);

        // Legend should be hidden again
        await waitFor(() => {
            expect(queryByTestId('status-legend')).toBeNull();
        });
    });

    it('navigates to WorkoutDay when a future day is pressed (PF-436)', async () => {
        const { findByTestId, getAllByTestId } = await render(
            <AuthContext.Provider value={{ user: { id: 'user-1' } } as any}>
                <MonthlyCalendarScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        // Switch to monthly view to see full month cells
        const monthlyToggle = await findByTestId('toggle-monthly-view');
        fireEvent.press(monthlyToggle);

        // Wait for monthly grid to render
        await waitFor(() => {
            expect(getAllByTestId('calendar-day-future').length).toBeGreaterThan(0);
        });

        const futureDays = getAllByTestId('calendar-day-future');
        fireEvent.press(futureDays[0]);
        expect(mockNavigation.navigate).toHaveBeenCalledWith(
            'WorkoutDay',
            expect.objectContaining({
                routineId: 'r1',
                isToday: false,
            })
        );
    });

    it('displays dynamic scheduled completion text in weekly list header (PF-436)', async () => {
        const { findByText } = await render(
            <AuthContext.Provider value={{ user: { id: 'user-1' } } as any}>
                <MonthlyCalendarScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        // Should render "X de Y completadas" with dynamic counts
        expect(await findByText(/\d+ de \d+ completadas/i)).toBeTruthy();
    });

    it('replaces redundant floating FAB with header CTA preserving edit-routine-fab testID and exposes Mis Plantillas in SideDrawer (PF-463)', async () => {
        const { findByTestId, findAllByTestId, findByText } = await render(
            <AuthContext.Provider value={{ user: { id: 'user-1' } } as any}>
                <MonthlyCalendarScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        const headerBtn = await findByTestId('header-new-routine-btn');
        const aliasFab = await findByTestId('edit-routine-fab');
        expect(headerBtn).toBeTruthy();
        expect(aliasFab).toBeTruthy();

        fireEvent.press(headerBtn);
        expect(mockNavigation.navigate).toHaveBeenCalledWith('RoutineEditor');

        const menuBtn = await findByTestId('hamburger-button');
        fireEvent.press(menuBtn);

        const routineEditorDrawerItems = await findAllByTestId('drawer-item-routine-editor');
        expect(routineEditorDrawerItems.length).toBeGreaterThan(0);
        expect(await findByText('Mis Plantillas')).toBeTruthy();
        fireEvent.press(routineEditorDrawerItems[0]);
        expect(mockNavigation.navigate).toHaveBeenCalledWith('RoutineEditor');
    });
});
