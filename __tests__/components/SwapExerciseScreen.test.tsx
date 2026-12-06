import React from 'react';
import { render, fireEvent, waitFor, cleanup, act } from '@testing-library/react-native';
import { SwapExerciseScreen } from '../../src/screens/SwapExerciseScreen';
import { useExerciseController } from '../../src/controllers/useExerciseController';
import { WorkoutService } from '../../src/services/WorkoutService';

jest.mock('../../src/controllers/useExerciseController');
jest.mock('../../src/services/WorkoutService');

const mockUseExerciseController = useExerciseController as jest.MockedFunction<typeof useExerciseController>;

describe('SwapExerciseScreen Component (RNTL) (PF-310)', () => {
    const mockNavigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
    } as any;

    const mockRoute = {
        params: {
            workoutId: 'w-100',
            routineDayId: 'rd-100',
            oldExercise: {
                id: 'ex-old',
                titulo: 'Press Banca Plano',
                routine_exercise_id: 're-100',
                target_sets: 3,
                grupo_muscular: 'Pecho',
                sets: [{ id: 's-1' }, { id: 's-2' }, { id: 's-3' }],
            },
        },
    } as any;

    const mockExercises = [
        { id: 'ex-old', titulo: 'Press Banca Plano', musculos_primarios: ['Pecho'], dificultad: 'Media' },
        { id: 'ex-new-1', titulo: 'Press Inclinado con Mancuernas', musculos_primarios: ['Pecho'], dificultad: 'Media' },
        { id: 'ex-new-2', titulo: 'Fondos en Paralelas', musculos_primarios: ['Pecho', 'Tríceps'], dificultad: 'Avanzada' },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
        mockUseExerciseController.mockReturnValue({
            exercises: mockExercises,
            loading: false,
            searchQuery: '',
            filters: { primaryMuscle: null, secondaryMuscle: null, category: null, difficulty: null },
            filterOptions: {
                primaryMuscles: ['Pecho', 'Espalda'],
                secondaryMuscles: [],
                categories: [],
                difficulties: [],
                equipments: ['Mancuernas', 'Barra'],
            },
            setSearchQuery: jest.fn(),
            setFilter: jest.fn(),
            clearFilter: jest.fn(),
            clearAllFilters: jest.fn(),
            hasActiveFilters: false,
            refetchExercises: jest.fn(),
        } as any);

        (WorkoutService.swapExerciseInWorkout as jest.Mock).mockResolvedValue({
            data: { id: 're-100', ejercicio_id: 'ex-new-1' },
            error: null,
        });
    });

    afterEach(() => {
        cleanup();
    });

    it('renders header, sticky current exercise card and candidate list', async () => {
        const { getByTestId, getAllByText, getByText } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        expect(getByTestId('swap-exercise-screen')).toBeTruthy();
        expect(getByTestId('swap-exercise-current-card')).toBeTruthy();
        expect(getAllByText('Press Banca Plano').length).toBeGreaterThanOrEqual(1);
        expect(getByText('Paso 1 de 2: Seleccionar nuevo')).toBeTruthy();
        expect(getByText('Press Inclinado con Mancuernas')).toBeTruthy();
        expect(getByText('Fondos en Paralelas')).toBeTruthy();
    });

    it('navigates back when back button is pressed on step 1', async () => {
        const { getByTestId } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        fireEvent.press(getByTestId('swap-exercise-back-button'));
        expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('enables continue button when selecting a new candidate exercise and transitions to step 2', async () => {
        const { getByTestId, getByText } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        // Select candidate
        fireEvent.press(getByTestId('swap-candidate-ex-new-1'));

        // Wait for selection to update and button to enable
        await waitFor(() => {
            expect(getByText('Seleccionado:')).toBeTruthy();
        });

        // Press Continue button
        fireEvent.press(getByTestId('swap-exercise-continue-button'));

        // Should now be on step 2
        await waitFor(() => {
            expect(getByTestId('swap-exercise-step-2')).toBeTruthy();
            expect(getByTestId('swap-exercise-comparison-card')).toBeTruthy();
            expect(getByText('Paso 2 de 2: Revisar y ajustar')).toBeTruthy();
            expect(getByText('Comparativa de Ejercicios')).toBeTruthy();
        });
    });

    it('handles real-time search input and clear button (PF-440)', async () => {
        const mockSetSearchQuery = jest.fn();
        mockUseExerciseController.mockReturnValue({
            exercises: mockExercises,
            loading: false,
            searchQuery: 'Press',
            filters: { primaryMuscle: null, secondaryMuscle: null, category: null, difficulty: null, equipment: null },
            filterOptions: { primaryMuscles: ['Pecho'], secondaryMuscles: [], categories: [], difficulties: [], equipments: ['Barra'] },
            setSearchQuery: mockSetSearchQuery,
            setFilter: jest.fn(),
            clearFilter: jest.fn(),
            clearAllFilters: jest.fn(),
            hasActiveFilters: false,
            refetchExercises: jest.fn(),
        } as any);

        const { getByTestId } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        const searchInput = getByTestId('swap-exercise-search-input');
        expect(searchInput.props.value).toBe('Press');

        await act(async () => {
            fireEvent.changeText(searchInput, 'Inclinado');
        });
        expect(mockSetSearchQuery).toHaveBeenCalledWith('Inclinado');

        const clearButton = getByTestId('swap-exercise-clear-search');
        await act(async () => {
            fireEvent.press(clearButton);
        });
        expect(mockSetSearchQuery).toHaveBeenCalledWith('');
    });

    it('interacts with muscle and equipment quick filter chips (PF-440)', async () => {
        const mockSetFilter = jest.fn();
        const mockClearFilter = jest.fn();
        mockUseExerciseController.mockReturnValue({
            exercises: mockExercises,
            loading: false,
            searchQuery: '',
            filters: { primaryMuscle: 'Pecho', secondaryMuscle: null, category: null, difficulty: null, equipment: null },
            filterOptions: { primaryMuscles: ['Pecho', 'Espalda'], secondaryMuscles: [], categories: [], difficulties: [], equipments: ['Mancuernas', 'Barra'] },
            setSearchQuery: jest.fn(),
            setFilter: mockSetFilter,
            clearFilter: mockClearFilter,
            clearAllFilters: jest.fn(),
            hasActiveFilters: true,
            refetchExercises: jest.fn(),
        } as any);

        const { getByTestId } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        // Active muscle chip 'Pecho' pressed -> clearFilter
        const pechoChip = getByTestId('filter-chip-muscle-pecho');
        await act(async () => {
            fireEvent.press(pechoChip);
        });
        expect(mockClearFilter).toHaveBeenCalledWith('primaryMuscle');

        // Inactive muscle chip 'Espalda' pressed -> setFilter
        const espaldaChip = getByTestId('filter-chip-muscle-espalda');
        await act(async () => {
            fireEvent.press(espaldaChip);
        });
        expect(mockSetFilter).toHaveBeenCalledWith('primaryMuscle', 'Espalda');

        // Equipment chip 'Mancuernas' pressed -> setFilter
        const mancuernasChip = getByTestId('filter-chip-equipment-mancuernas');
        await act(async () => {
            fireEvent.press(mancuernasChip);
        });
        expect(mockSetFilter).toHaveBeenCalledWith('equipment', 'Mancuernas');
    });

    it('allows adjusting sets count with increment and decrement buttons on step 2', async () => {
        const { getByTestId, getByText } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        // Select candidate and proceed to step 2
        fireEvent.press(getByTestId('swap-candidate-ex-new-1'));
        await waitFor(() => {
            expect(getByText('Seleccionado:')).toBeTruthy();
        });

        fireEvent.press(getByTestId('swap-exercise-continue-button'));

        // Wait for step 2 to mount
        await waitFor(() => {
            expect(getByTestId('swap-exercise-step-2')).toBeTruthy();
        });

        // Initial sets count should be 3
        expect(getByTestId('swap-exercise-sets-count').props.children).toBe(3);

        // Increment
        fireEvent.press(getByTestId('swap-exercise-sets-increment'));
        await waitFor(() => {
            expect(getByTestId('swap-exercise-sets-count').props.children).toBe(4);
        });

        // Decrement
        fireEvent.press(getByTestId('swap-exercise-sets-decrement'));
        await waitFor(() => {
            expect(getByTestId('swap-exercise-sets-count').props.children).toBe(3);
        });
    });

    it('calls WorkoutService.swapExerciseInWorkout and navigates back when finalizing swap', async () => {
        const { getByTestId, getByText } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={mockRoute} />
        );

        // Select candidate and proceed to step 2
        fireEvent.press(getByTestId('swap-candidate-ex-new-1'));
        await waitFor(() => {
            expect(getByText('Seleccionado:')).toBeTruthy();
        });

        fireEvent.press(getByTestId('swap-exercise-continue-button'));

        // Wait for step 2 to mount
        await waitFor(() => {
            expect(getByTestId('swap-exercise-step-2')).toBeTruthy();
        });

        // Adjust sets count to 4
        fireEvent.press(getByTestId('swap-exercise-sets-increment'));
        await waitFor(() => {
            expect(getByTestId('swap-exercise-sets-count').props.children).toBe(4);
        });

        // Press Finalize
        fireEvent.press(getByTestId('swap-exercise-finish-button'));

        await waitFor(() => {
            expect(WorkoutService.swapExerciseInWorkout).toHaveBeenCalledWith(
                'w-100',
                're-100',
                'ex-new-1',
                4
            );
            expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
        });
    });

    it('resolves oldExercise muscle from musculos_primarios, prioritizes same-muscle candidates first, and renders same-muscle badge (PF-468)', async () => {
        mockUseExerciseController.mockReturnValue({
            exercises: [
                { id: 'ex-back', titulo: 'Abdominales en Polea', musculos_primarios: ['Abdomen'], dificultad: 'Fácil' },
                { id: 'ex-chest', titulo: 'Press Declinado', musculos_primarios: ['Pecho'], dificultad: 'Media' },
            ],
            loading: false,
            searchQuery: '',
            filters: { primaryMuscle: null, secondaryMuscle: null, category: null, difficulty: null },
            filterOptions: {
                primaryMuscles: ['Pecho', 'Abdomen'],
                secondaryMuscles: [],
                categories: [],
                difficulties: [],
                equipments: [],
            },
            setSearchQuery: jest.fn(),
            setFilter: jest.fn(),
            clearFilter: jest.fn(),
            clearAllFilters: jest.fn(),
            hasActiveFilters: false,
            refetchExercises: jest.fn(),
        } as any);

        const routeWithoutGrupoMuscular = {
            params: {
                workoutId: 'w-100',
                routineDayId: 'rd-100',
                oldExercise: {
                    id: 'ex-old',
                    titulo: 'Press Banca Plano',
                    routine_exercise_id: 're-100',
                    target_sets: 3,
                    musculos_primarios: ['Pecho'],
                    sets: [{ id: 's-1' }],
                },
            },
        } as any;

        const { getByTestId, queryByTestId, getAllByTestId, getByText, queryByText } = await render(
            <SwapExerciseScreen navigation={mockNavigation} route={routeWithoutGrupoMuscular} />
        );

        expect(queryByText('Sin grupo especificado')).toBeNull();
        expect(getByText('Mismo músculo')).toBeTruthy();
        expect(getByTestId('same-muscle-badge-ex-chest')).toBeTruthy();
        expect(queryByTestId('same-muscle-badge-ex-back')).toBeNull();

        const candidateCards = getAllByTestId(/^swap-candidate-/);
        expect(candidateCards[0].props.testID).toBe('swap-candidate-ex-chest');
        expect(candidateCards[1].props.testID).toBe('swap-candidate-ex-back');
    });
});
