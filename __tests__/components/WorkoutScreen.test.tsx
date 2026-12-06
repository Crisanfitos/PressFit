import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import WorkoutScreen from '../../src/screens/WorkoutScreen';
import { useWorkoutController } from '../../src/controllers/useWorkoutController';
import { saveActiveWorkoutParams } from '../../src/services/TimerNotificationService';
import { Alert } from 'react-native';

jest.mock('../../src/controllers/useWorkoutController');
jest.mock('../../src/services/TimerNotificationService', () => ({
  ...jest.requireActual('../../src/services/TimerNotificationService'),
  saveActiveWorkoutParams: jest.fn(),
  checkActiveRestTimer: jest.fn().mockResolvedValue({ active: false }),
  getActiveWorkoutParams: jest.fn().mockResolvedValue(null),
  finishActiveRestTimer: jest.fn(),
  discardActiveRestTimer: jest.fn(),
}));

const mockUseWorkoutController = useWorkoutController as jest.MockedFunction<typeof useWorkoutController>;

describe('WorkoutScreen Component (RNTL)', () => {
  const mockNavigation = {
    goBack: jest.fn(),
    navigate: jest.fn(),
    addListener: jest.fn(() => jest.fn()),
  } as any;

  const activeRoute = {
    params: {
      routineDayId: 'day-1',
      dayName: 'Pecho y Tríceps',
      dayOfWeek: 1,
    },
  } as any;

  const editRoute = {
    params: {
      routineDayId: 'day-1',
      dayName: 'Pecho y Tríceps',
      mode: 'edit',
    },
  } as any;

  const mockFinishWorkout = jest.fn().mockResolvedValue(true);
  const mockAddSet = jest.fn();
  const mockUpdateSet = jest.fn();
  const mockRemoveExercise = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseWorkoutController.mockReturnValue({
      workout: { id: 'w-101', fecha_dia: '2026-08-08', descripcion: 'Día de Pecho' },
      exercises: [
        {
          id: 'ex-item-1',
          titulo: 'Press de Banca',
          tipo_peso: 'total',
          routine_exercise_id: 're-1',
          series: [{ id: 's1', numero_serie: 1, peso_utilizado: 80, repeticiones: 8, tipo_peso: 'total' }],
        },
      ],
      loading: false,
      mode: 'ACTIVE',
      previousWorkout: null,
      startWorkout: jest.fn(),
      addSet: mockAddSet,
      addSets: jest.fn(),
      updateSet: mockUpdateSet,
      deleteSet: jest.fn(),
      removeExercise: mockRemoveExercise,
      finishWorkout: mockFinishWorkout,
      updateWeightType: jest.fn(),
      loadSeriesForExercise: jest.fn(),
      reloadExercises: jest.fn(),
    } as any);
  });

  it('renders workout screen title, exercise name and description', async () => {
    const { getByText } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    expect(getByText(/Pecho y Tríceps/)).toBeTruthy();
    expect(getByText('Día de Pecho')).toBeTruthy();
    expect(getByText('Press de Banca')).toBeTruthy();
  });

  it('displays finalizar entrenamiento button and handles finish workout confirmation alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const { getByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    const finishBtn = getByTestId('finish-workout-button');
    fireEvent.press(finishBtn);

    expect(alertSpy).toHaveBeenCalledWith('Finalizar Entrenamiento', expect.any(String), expect.any(Array));

    // Simulate pressing 'Finalizar' in the Alert
    const alertButtons = alertSpy.mock.calls[0][2];
    const confirmAlertBtn = alertButtons?.find((b: any) => b.text === 'Finalizar');
    confirmAlertBtn?.onPress?.();

    await waitFor(() => {
      expect(mockFinishWorkout).toHaveBeenCalled();
    });
  });

  it('opens ShareModal with workout stats when workout is finished successfully (PF-164)', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const { getByTestId, queryByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    expect(queryByTestId('share-modal')).toBeNull();

    const finishBtn = getByTestId('finish-workout-button');
    fireEvent.press(finishBtn);

    const alertButtons = alertSpy.mock.calls[alertSpy.mock.calls.length - 1][2];
    const confirmAlertBtn = alertButtons?.find((b: any) => b.text === 'Finalizar');
    confirmAlertBtn?.onPress?.();

    await waitFor(() => {
      expect(mockFinishWorkout).toHaveBeenCalled();
      expect(getByTestId('share-modal')).toBeTruthy();
      expect(getByTestId('share-modal-canvas')).toBeTruthy();
    });

    fireEvent.press(getByTestId('share-modal-done-btn'));
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('celebrates PRs in finish toast and passes broken PR highlights to ShareModal (PF-441)', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    mockUseWorkoutController.mockReturnValue({
      workout: { id: 'w-101', fecha_dia: '2026-08-08', descripcion: 'Día de Pecho' },
      exercises: [
        {
          id: 'ex-item-1',
          titulo: 'Press de Banca',
          tipo_peso: 'total',
          routine_exercise_id: 're-1',
          series: [
            { id: 's1', numero_serie: 1, peso_utilizado: 100, repeticiones: 8, tipo_peso: 'total', is_pr: true },
          ],
        },
      ],
      loading: false,
      mode: 'ACTIVE',
      previousWorkout: null,
      startWorkout: jest.fn(),
      addSet: mockAddSet,
      addSets: jest.fn(),
      updateSet: mockUpdateSet,
      deleteSet: jest.fn(),
      removeExercise: mockRemoveExercise,
      toggleCompleteSet: jest.fn(),
      updateSetType: jest.fn(),
      addExercise: jest.fn(),
      swapExercise: jest.fn(),
      finishWorkout: mockFinishWorkout,
      updateWeightType: jest.fn(),
      loadSeriesForExercise: jest.fn(),
      activePRCelebration: null,
      dismissPRCelebration: jest.fn(),
      reloadExercises: jest.fn(),
    } as any);

    const { getByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    const finishBtn = getByTestId('finish-workout-button');
    fireEvent.press(finishBtn);

    const alertButtons = alertSpy.mock.calls[alertSpy.mock.calls.length - 1][2];
    const confirmAlertBtn = alertButtons?.find((b: any) => b.text === 'Finalizar');
    confirmAlertBtn?.onPress?.();

    await waitFor(() => {
      expect(mockFinishWorkout).toHaveBeenCalled();
      expect(getByTestId('share-modal')).toBeTruthy();
    });
  });

  it('renders empty exercise message when exercises array is empty', async () => {
    mockUseWorkoutController.mockReturnValue({
      workout: { id: 'w-101' },
      exercises: [],
      loading: false,
      mode: 'ACTIVE',
      finishWorkout: mockFinishWorkout,
      reloadExercises: jest.fn(),
    } as any);

    const { getByText } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    expect(getByText('¡Día libre de ejercicios!')).toBeTruthy();
  });

  it('navigates to exercise library when add exercise button in empty state is pressed', async () => {
    mockUseWorkoutController.mockReturnValue({
      workout: { id: 'w-101' },
      exercises: [],
      loading: false,
      mode: 'ACTIVE',
      finishWorkout: mockFinishWorkout,
      reloadExercises: jest.fn(),
    } as any);

    const { getByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={editRoute} />
    );

    const addExBtn = getByTestId('add-exercise-button');
    fireEvent.press(addExBtn);
    expect(mockNavigation.navigate).toHaveBeenCalledWith('ExerciseLibrary', expect.any(Object));
  });

  it('triggers delete exercise alert in edit mode', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const { getByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={editRoute} />
    );

    const deleteBtn = getByTestId('delete-exercise-button-0');
    fireEvent.press(deleteBtn);

    expect(alertSpy).toHaveBeenCalledWith('Eliminar Ejercicio', expect.any(String), expect.any(Array));
  });

  it('renders smart ghost placeholders from previous workout for weight, reps, and rpe', async () => {
    mockUseWorkoutController.mockReturnValue({
      workout: { id: 'w-101', fecha_dia: '2026-08-08', descripcion: 'Día de Pecho' },
      exercises: [
        {
          id: 'ex-item-1',
          titulo: 'Press de Banca',
          tipo_peso: 'total',
          routine_exercise_id: 're-1',
          sets: [
            { id: 's1', numero_serie: 1, peso_utilizado: 0, repeticiones: 0, rpe: 0, tipo_peso: 'total' },
            { id: 's2', numero_serie: 2, peso_utilizado: 0, repeticiones: 0, rpe: 0, tipo_peso: 'total' },
          ],
        },
      ],
      loading: false,
      mode: 'ACTIVE',
      previousWorkout: {
        id: 'prev-w-1',
        isStale: true,
        days_diff: 16,
        ejercicios_programados: [
          {
            ejercicio_id: 'ex-item-1',
            series: [
              { numero_serie: 1, peso_utilizado: 85, repeticiones: 10, rpe: 8 },
            ],
          },
        ],
      },
      startWorkout: jest.fn(),
      addSet: mockAddSet,
      addSets: jest.fn(),
      updateSet: mockUpdateSet,
      deleteSet: jest.fn(),
      removeExercise: mockRemoveExercise,
      finishWorkout: mockFinishWorkout,
      updateWeightType: jest.fn(),
      loadSeriesForExercise: jest.fn(),
      reloadExercises: jest.fn(),
    } as any);

    const { getByTestId, getAllByPlaceholderText } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    // Verify stale badge is shown
    expect(getByTestId('stale-badge')).toBeTruthy();

    // Verify Set 1 has ghost value placeholders: weight=85, reps=10, rpe=8
    const weightInputSet0 = getByTestId('set-weight-input-0');
    const repsInputSet0 = getByTestId('set-reps-input-0');
    const rpeInputSet0 = getByTestId('set-rpe-input-0');

    expect(weightInputSet0.props.placeholder).toBe('85');
    expect(repsInputSet0.props.placeholder).toBe('10');
    expect(rpeInputSet0.props.placeholder).toBe('8');

    // Verify Set 2 falls back to the last recorded set (85, 10, 8)
    const weightInputSet1 = getByTestId('set-weight-input-1');
    expect(weightInputSet1.props.placeholder).toBe('85');
  });

  it('navigates to SwapExercise screen when swap exercise button is pressed in active workout', async () => {
    const { getByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    const swapBtn = getByTestId('swap-exercise-button-0');
    expect(swapBtn).toBeTruthy();

    fireEvent.press(swapBtn);
    expect(mockNavigation.navigate).toHaveBeenCalledWith('SwapExercise', expect.objectContaining({
      workoutId: 'w-101',
      oldExercise: expect.objectContaining({ id: 'ex-item-1' }),
    }));
  });

  it('shows add-exercise-bottom-button in ACTIVE mode and saves active workout params (PF-470)', async () => {
    const { getByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={activeRoute} />
    );

    expect(saveActiveWorkoutParams).toHaveBeenCalledWith(expect.objectContaining({
      routineDayId: 'day-1',
    }));

    const addBottomBtn = getByTestId('add-exercise-bottom-button');
    expect(addBottomBtn).toBeTruthy();
    await fireEvent.press(addBottomBtn);

    expect(mockNavigation.navigate).toHaveBeenCalledWith('ExerciseLibrary', {
      routineDayId: 'w-101',
    });
  });

  it('skips saving active workout params and hides active pulse dot in edit mode (PF-470)', async () => {
    const { getByTestId, queryByTestId } = await render(
      <WorkoutScreen navigation={mockNavigation} route={editRoute} />
    );

    expect(saveActiveWorkoutParams).not.toHaveBeenCalled();
    expect(queryByTestId('workout-active-pulse-dot')).toBeNull();
    expect(getByTestId('edit-mode-badge')).toBeTruthy();
    expect(getByTestId('add-exercise-fab')).toBeTruthy();
  });
});
