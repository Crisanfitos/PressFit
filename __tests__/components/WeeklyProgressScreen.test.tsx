import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import WeeklyProgressScreen from '../../src/screens/WeeklyProgressScreen';
import { useProgressController } from '../../src/controllers/useProgressController';
import { AuthContext } from '../../src/context/AuthContext';

jest.mock('../../src/controllers/useProgressController');

const mockUseProgressController = useProgressController as jest.MockedFunction<typeof useProgressController>;

describe('WeeklyProgressScreen Component (RNTL)', () => {
    const mockNavigation = { navigate: jest.fn(), goBack: jest.fn() } as any;

    beforeEach(() => {
        jest.clearAllMocks();
        mockUseProgressController.mockReturnValue({
            dailyStats: null,
            weeklyStats: null,
            monthlyStats: null,
            loading: false,
            fetchDailyProgress: jest.fn(),
            fetchWeeklyProgress: jest.fn(),
            fetchMonthlyProgress: jest.fn(),
            fetchWeeklyProgressByDate: jest.fn(),
        } as any);
    });

    it('renders weekly progress screen title and stats', async () => {
        const { getByText } = await render(
            <AuthContext.Provider value={{ user: { id: 'u1' } } as any}>
                <WeeklyProgressScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        expect(getByText('Progreso Semanal')).toBeTruthy();
    });

    it('renders week navigation and actionable empty state CTAs (PF-474)', async () => {
        const mockFetchByDate = jest.fn();
        mockUseProgressController.mockReturnValue({
            dailyStats: null,
            weeklyStats: [],
            lastCompletedDate: '2026-11-10',
            loading: false,
            fetchDailyProgress: jest.fn(),
            fetchWeeklyProgress: jest.fn(),
            fetchWeeklyProgressByDate: mockFetchByDate,
            fetchLastCompletedDate: jest.fn(),
            fetchMonthlyProgress: jest.fn(),
        } as any);

        const { getByTestId } = await render(
            <AuthContext.Provider value={{ user: { id: 'u1' } } as any}>
                <WeeklyProgressScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        expect(getByTestId('weekly-progress-selector')).toBeTruthy();
        await fireEvent.press(getByTestId('weekly-progress-prev-week'));
        expect(mockFetchByDate).toHaveBeenCalledTimes(2);

        await fireEvent.press(getByTestId('weekly-progress-go-to-routine-cta'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('Semana');

        await fireEvent.press(getByTestId('weekly-progress-jump-last-session'));
        expect(mockFetchByDate).toHaveBeenCalledTimes(3);
    });
});
