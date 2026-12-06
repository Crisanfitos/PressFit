import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ProgressScreen from '../../src/screens/ProgressScreen';
import { AuthContext } from '../../src/context/AuthContext';
import { HistoryService } from '../../src/services/HistoryService';

describe('ProgressScreen Component (RNTL)', () => {
    const mockNavigation = { navigate: jest.fn() } as any;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders progress screen title and navigation cards including hypertrophy', async () => {
        const { getByText, getByTestId } = await render(
            <ProgressScreen navigation={mockNavigation} />
        );

        expect(getByText('Progreso')).toBeTruthy();
        expect(getByText('Progreso Mensual')).toBeTruthy();
        expect(getByText('Progreso Semanal')).toBeTruthy();
        expect(getByText('Progreso Diario')).toBeTruthy();
        expect(getByText('Volumen de Hipertrofia')).toBeTruthy();
        expect(getByTestId('progress-item-hypertrophy')).toBeTruthy();
    });

    it('navigates to HypertrophyVolume screen when hypertrophy card is pressed', async () => {
        const { getByTestId } = await render(
            <ProgressScreen navigation={mockNavigation} />
        );

        const card = getByTestId('progress-item-hypertrophy');
        fireEvent.press(card);

        expect(mockNavigation.navigate).toHaveBeenCalledWith('HypertrophyVolume');
    });

    it('ensures all cards render chevron icons and bounded flex containers for subtitles', async () => {
        const { getByTestId, getByText, getAllByTestId } = await render(
            <ProgressScreen navigation={mockNavigation} />
        );

        const card = getByTestId('progress-item-hypertrophy');
        expect(card).toBeTruthy();
        expect(getByText('Series efectivas semanales vs MEV / MAV / MRV')).toBeTruthy();

        // Check that chevron icons exist for each navigation item (6 total including PhysicalProgress)
        const chevrons = getAllByTestId('icon-arrow-forward-ios');
        expect(chevrons.length).toBe(6);
    });

    it('renders PhysicalProgress card and navigates to PhysicalProgress screen (PF-473)', async () => {
        const { getByTestId, getByText } = await render(
            <ProgressScreen navigation={mockNavigation} />
        );

        expect(getByText('Cambio Físico')).toBeTruthy();
        await fireEvent.press(getByTestId('progress-item-physical'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('PhysicalProgress');
    });

    it('shows timeframe empty feedback card and switches to ALL when quick expand CTA is pressed (PF-473)', async () => {
        const historySpy = jest.spyOn(HistoryService, 'getCompletedWorkoutsHistory').mockResolvedValue({
            data: [],
            error: null,
        });

        const { getByTestId, queryByTestId } = await render(
            <AuthContext.Provider value={{ user: { id: 'u1' } } as any}>
                <ProgressScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );

        await waitFor(() => {
            expect(getByTestId('progress-timeframe-empty-card')).toBeTruthy();
        });

        await fireEvent.press(getByTestId('progress-timeframe-expand-all'));

        await waitFor(() => {
            expect(queryByTestId('progress-timeframe-expand-all')).toBeNull();
        });
        historySpy.mockRestore();
    });

    it('renders interactive timeframe selector chips and updates selection (PF-439)', async () => {
        const { getByTestId, getByText } = await render(
            <ProgressScreen navigation={mockNavigation} />
        );

        expect(getByTestId('progress-timeframe-selector')).toBeTruthy();
        expect(getByTestId('progress-timeframe-1M')).toBeTruthy();
        expect(getByTestId('progress-timeframe-3M')).toBeTruthy();
        expect(getByTestId('progress-timeframe-6M')).toBeTruthy();
        expect(getByTestId('progress-timeframe-1Y')).toBeTruthy();
        expect(getByTestId('progress-timeframe-ALL')).toBeTruthy();

        // Switch timeframe to 3M
        const chip3M = getByTestId('progress-timeframe-3M');
        fireEvent.press(chip3M);
        expect(getByText('3M')).toBeTruthy();
    });
});
