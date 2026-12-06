import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, cleanup, waitFor, act } from '@testing-library/react-native';
import WorkoutSetRow, { areWorkoutSetRowPropsEqual } from '../../src/components/WorkoutSetRow';
import { HapticService } from '../../src/services/HapticService';

jest.mock('../../src/services/HapticService', () => ({
    HapticService: {
        selection: jest.fn(),
        setCompleted: jest.fn(),
        success: jest.fn(),
        warning: jest.fn(),
    },
}));

describe('WorkoutSetRow Component (RNTL)', () => {
    const mockColors = {
        background: '#121212',
        surface: '#1E1E1E',
        surfaceHighlight: '#2A2A2A',
        text: '#FFFFFF',
        textSecondary: '#A0A0A0',
        primary: '#3B82F6',
        border: '#333333',
        inputBackground: '#242424',
    };

    const defaultSet = {
        id: 'set-1',
        numero_serie: 1,
        peso_utilizado: 80,
        repeticiones: 10,
        rpe: 8,
    };

    const mockOnSetChange = jest.fn();
    const mockOnDeleteSet = jest.fn();
    const mockOnStartRestTimer = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it('renders set number, inputs with values and labels correctly', async () => {
        const { getByText, getByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={true}
                colors={mockColors}
                onSetChange={mockOnSetChange}
                onDeleteSet={mockOnDeleteSet}
                onStartRestTimer={mockOnStartRestTimer}
            />
        );

        expect(getByText('1')).toBeTruthy();
        expect(getByTestId('set-weight-input-0')).toBeTruthy();
        expect(getByTestId('set-reps-input-0')).toBeTruthy();
        expect(getByTestId('set-rpe-input-0')).toBeTruthy();
    });

    it('renders bodyweight (BW) placeholder instead of weight input when tipoPeso is corporal', async () => {
        const { getByText, queryByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="corporal"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
            />
        );

        expect(getByText('BW')).toBeTruthy();
        expect(queryByTestId('set-weight-input-0')).toBeNull();
    });

    it('renders clean single-line inputs without sub-buttons underneath (PF-335)', async () => {
        const { queryByTestId, getByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
            />
        );

        // Inputs exist
        expect(getByTestId('set-weight-input-0')).toBeTruthy();
        expect(getByTestId('set-reps-input-0')).toBeTruthy();
        expect(getByTestId('set-rpe-input-0')).toBeTruthy();

        // Sub-buttons underneath are completely removed for clean single-line design
        expect(queryByTestId('quick-adjust-weight-plus-0')).toBeNull();
        expect(queryByTestId('quick-adjust-weight-minus-0')).toBeNull();
        expect(queryByTestId('quick-adjust-reps-plus-0')).toBeNull();
        expect(queryByTestId('quick-adjust-reps-minus-0')).toBeNull();
        expect(queryByTestId('plate-calculator-button-0')).toBeNull();
    });

    it('updates weight via SetInput change and blur', async () => {
        const { getByTestId, findByDisplayValue } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
            />
        );

        const weightInput = getByTestId('set-weight-input-0');
        fireEvent.changeText(weightInput, '82.5');
        expect(await findByDisplayValue('82.5')).toBeTruthy();
        fireEvent(weightInput, 'blur');

        expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'weight', '82.5');
    });

    it('updates reps via SetInput change and blur', async () => {
        const { getByTestId, findByDisplayValue } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
            />
        );

        const repsInput = getByTestId('set-reps-input-0');
        fireEvent.changeText(repsInput, '11');
        expect(await findByDisplayValue('11')).toBeTruthy();
        fireEvent(repsInput, 'blur');

        expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'reps', '11');
    });

    it('calls onDeleteSet via contextual action modal on long press in editable structure mode', async () => {
        const { getByTestId, queryByTestId, findByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={true}
                colors={mockColors}
                onSetChange={mockOnSetChange}
                onDeleteSet={mockOnDeleteSet}
            />
        );

        // Delete button is not permanent in the row
        expect(queryByTestId('delete-set-button-0')).toBeNull();

        // Long press on row opens SetActionModal
        fireEvent(getByTestId('set-row-0'), 'longPress');

        const deleteBtn = await findByTestId('delete-set-button-0');
        expect(deleteBtn).toBeTruthy();
        fireEvent.press(deleteBtn);

        expect(mockOnDeleteSet).toHaveBeenCalledWith('set-1', 'ex-1');
    });

    it('calls onStartRestTimer when rest timer button is pressed', async () => {
        const { getByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
                onStartRestTimer={mockOnStartRestTimer}
            />
        );

        const timerBtn = getByTestId('set-complete-checkbox-0');
        fireEvent.press(timerBtn);

        expect(mockOnStartRestTimer).toHaveBeenCalledWith('set-1');
    });

    it('handles string inputs for peso_utilizado cleanly (PF-BUG-070)', async () => {
        const stringSet = {
            id: 'set-str-1',
            numero_serie: 1,
            peso_utilizado: '80' as any,
            repeticiones: 10,
            rpe: 8,
        };

        const { getByTestId, findByDisplayValue } = await render(
            <WorkoutSetRow
                set={stringSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
            />
        );

        const weightInput = getByTestId('set-weight-input-0');
        expect(weightInput.props.value).toBe('80');
        fireEvent.changeText(weightInput, '85');
        expect(await findByDisplayValue('85')).toBeTruthy();
        fireEvent(weightInput, 'blur');
        expect(mockOnSetChange).toHaveBeenCalledWith('set-str-1', 'weight', '85');
    });

    it('handles string inputs for repeticiones cleanly (PF-BUG-070)', async () => {
        const stringSet = {
            id: 'set-str-2',
            numero_serie: 1,
            peso_utilizado: 50,
            repeticiones: '10' as any,
        };

        const { getByTestId, findByDisplayValue } = await render(
            <WorkoutSetRow
                set={stringSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
            />
        );

        const repsInput = getByTestId('set-reps-input-0');
        expect(repsInput.props.value).toBe('10');
        fireEvent.changeText(repsInput, '12');
        expect(await findByDisplayValue('12')).toBeTruthy();
        fireEvent(repsInput, 'blur');
        expect(mockOnSetChange).toHaveBeenCalledWith('set-str-2', 'reps', '12');
    });

    describe('RPE Input Validation (PF-309)', () => {
        it('allows valid RPE input (e.g. 8.5) and calls onSetChange on blur', async () => {
            const { getByTestId, findByDisplayValue } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const rpeInput = getByTestId('set-rpe-input-0');
            fireEvent.changeText(rpeInput, '8.5');
            expect(await findByDisplayValue('8.5')).toBeTruthy();
            fireEvent(rpeInput, 'blur');

            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'rpe', '8.5');
            expect(HapticService.warning).not.toHaveBeenCalled();
        });

        it('handles optional empty RPE and calls onSetChange with empty string', async () => {
            const { getByTestId, findByDisplayValue } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const rpeInput = getByTestId('set-rpe-input-0');
            fireEvent.changeText(rpeInput, '');
            expect(await findByDisplayValue('')).toBeTruthy();
            fireEvent(rpeInput, 'blur');

            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'rpe', '');
        });

        it('clamps RPE below 1 (e.g. 0) to 1 and triggers warning haptic', async () => {
            const { getByTestId, findByDisplayValue } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const rpeInput = getByTestId('set-rpe-input-0');
            fireEvent.changeText(rpeInput, '0');
            expect(await findByDisplayValue('0')).toBeTruthy();
            fireEvent(rpeInput, 'blur');

            expect(HapticService.warning).toHaveBeenCalled();
            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'rpe', '1');
        });

        it('clamps RPE above 10 (e.g. 15) to 10 and triggers warning haptic', async () => {
            const { getByTestId, findByDisplayValue } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const rpeInput = getByTestId('set-rpe-input-0');
            fireEvent.changeText(rpeInput, '15');
            expect(await findByDisplayValue('15')).toBeTruthy();
            fireEvent(rpeInput, 'blur');

            expect(HapticService.warning).toHaveBeenCalled();
            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'rpe', '10');
        });

        it('sanitizes non-numeric text to empty and calls onSetChange with empty string', async () => {
            const { getByTestId, findByDisplayValue } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const rpeInput = getByTestId('set-rpe-input-0');
            fireEvent.changeText(rpeInput, 'abc');
            expect(await findByDisplayValue('abc')).toBeTruthy();
            fireEvent(rpeInput, 'blur');

            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'rpe', '');
        });
    });

    describe('areWorkoutSetRowPropsEqual Comparator (Atomic Memoization)', () => {
        const baseProps: any = {
            set: defaultSet,
            setIndex: 0,
            exerciseId: 'ex-1',
            tipoPeso: 'total',
            isInputEditable: true,
            isStructureEditable: true,
            colors: mockColors,
            ghostWeight: null,
            ghostReps: null,
            ghostRpe: null,
            navMode: 'DEFAULT',
            lastCompletedSetId: null,
            restTimerVisible: false,
            savedTimerSetIds: new Set<string>(),
            onSetChange: mockOnSetChange,
            onDeleteSet: mockOnDeleteSet,
            onStartRestTimer: mockOnStartRestTimer,
        };

        it('returns true when relevant props are identical', () => {
            const nextProps = { ...baseProps, onSetChange: jest.fn() }; // function reference changed
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(true);
        });

        it('returns false when set scalar values change', () => {
            const nextProps = { ...baseProps, set: { ...defaultSet, peso_utilizado: 85 } };
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });

        it('returns false when editable status changes', () => {
            const nextProps = { ...baseProps, isInputEditable: false };
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });

        it('isolates rest timer completion: returns true if completed set belongs to another row', () => {
            const nextProps = {
                ...baseProps,
                lastCompletedSetId: 'set-999', // another set
                restTimerVisible: true,
            };
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(true);
        });

        it('invalidates memoization when this row becomes the completed set', () => {
            const nextProps = {
                ...baseProps,
                lastCompletedSetId: 'set-1', // this set
                restTimerVisible: true,
            };
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });

        it('invalidates memoization when this row changes savedTimerSetIds membership', () => {
            const nextProps = {
                ...baseProps,
                savedTimerSetIds: new Set<string>(['set-1']),
            };
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });

        it('invalidates memoization when onOpenPlateCalculator changes', () => {
            const nextProps = {
                ...baseProps,
                onOpenPlateCalculator: jest.fn(),
            };
            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });
    });

    it('opens plate calculator via contextual action modal on long press', async () => {
        const mockOpenPlate = jest.fn();
        const { getByTestId, findByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={false}
                colors={mockColors}
                onSetChange={mockOnSetChange}
                onOpenPlateCalculator={mockOpenPlate}
            />
        );

        fireEvent(getByTestId('set-row-0'), 'longPress');
        const plateBtn = await findByTestId('action-plate-calculator');
        expect(plateBtn).toBeTruthy();
        fireEvent.press(plateBtn);

        expect(mockOpenPlate).toHaveBeenCalledWith(80, 'set-1', 'ex-1');
    });

    describe('In-Situ Set Deletion with canDelete prop (PF-314)', () => {
        it('renders delete button via long press when canDelete is true even if isStructureEditable is false', async () => {
            const mockDelete = jest.fn();
            const { getByTestId, queryByTestId, findByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    canDelete={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onDeleteSet={mockDelete}
                />
            );

            expect(queryByTestId('delete-set-button-0')).toBeNull();
            fireEvent(getByTestId('set-row-0'), 'longPress');

            const deleteBtn = await findByTestId('delete-set-button-0');
            expect(deleteBtn).toBeTruthy();
            fireEvent.press(deleteBtn);
            expect(mockDelete).toHaveBeenCalledWith('set-1', 'ex-1');
        });

        it('invalidates memoization when canDelete changes', () => {
            const baseProps: any = {
                set: defaultSet,
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: true,
                isStructureEditable: false,
                canDelete: false,
                colors: mockColors,
            };

            const nextProps = {
                ...baseProps,
                canDelete: true,
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });
    });

    describe('Interactive Set Type Selection (PF-315)', () => {
        it('renders set number button with testID and shows number for normal set', async () => {
            const { getByTestId, getByText } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, tipo_serie: 'normal' }}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            expect(getByTestId('set-type-button-0')).toBeTruthy();
            expect(getByText('1')).toBeTruthy();
        });

        it('renders short code badge (W, A, F, D) when set is non-normal', async () => {
            const { getByTestId, getByText } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, tipo_serie: 'warmup' }}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            expect(getByTestId('set-type-button-0')).toBeTruthy();
            expect(getByText('W')).toBeTruthy();
        });

        it('opens SetTypePickerModal when set type button is pressed', async () => {
            const { getByTestId, queryByTestId, findByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            expect(queryByTestId('set-type-picker-modal')).toBeNull();
            fireEvent.press(getByTestId('set-type-button-0'));
            expect(await findByTestId('set-type-picker-modal')).toBeTruthy();
        });

        it('calls onSetChange with tipo_serie when an option is selected from modal', async () => {
            const { toJSON, getByTestId, findByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            fireEvent.press(getByTestId('set-type-button-0'));
            const failureOption = await findByTestId('set-type-option-failure');
            fireEvent.press(failureOption);

            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'tipo_serie', 'failure');
        });

        it('calls onSelectSetType if provided when option is selected', async () => {
            const mockSelectSetType = jest.fn();
            const { getByTestId, findByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onSelectSetType={mockSelectSetType}
                />
            );

            fireEvent.press(getByTestId('set-type-button-0'));
            const dropOption = await findByTestId('set-type-option-drop');
            fireEvent.press(dropOption);

            expect(mockSelectSetType).toHaveBeenCalledWith('set-1', 'drop');
        });

        it('invalidates memoization when tipo_serie changes', () => {
            const baseProps: any = {
                set: { ...defaultSet, tipo_serie: 'normal' },
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: true,
                isStructureEditable: true,
                colors: mockColors,
            };

            const nextProps = {
                ...baseProps,
                set: { ...defaultSet, tipo_serie: 'warmup' },
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });

        it('invalidates memoization when onSelectSetType callback changes', () => {
            const baseProps: any = {
                set: defaultSet,
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: true,
                isStructureEditable: true,
                colors: mockColors,
            };

            const nextProps = {
                ...baseProps,
                onSelectSetType: jest.fn(),
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });
    });

    describe('Set Number Button Chip Styling (PF-333)', () => {
        it('renders rounded chip with surfaceHighlight background and border when editable', async () => {
            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, tipo_serie: 'normal' }}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const btn = getByTestId('set-type-button-0');
            expect(btn.props.style).toEqual(
                expect.objectContaining({
                    backgroundColor: mockColors.surfaceHighlight,
                    borderColor: mockColors.border,
                })
            );
            expect(btn.props.accessibilityState?.disabled).toBeFalsy();
        });

        it('enables interaction and applies chip style when mode is PREVIEW', async () => {
            const { getByTestId, findByTestId } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, tipo_serie: 'normal' }}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={false}
                    isStructureEditable={false}
                    mode="PREVIEW"
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const btn = getByTestId('set-type-button-0');
            expect(btn.props.style).toEqual(
                expect.objectContaining({
                    backgroundColor: mockColors.surfaceHighlight,
                    borderColor: mockColors.border,
                })
            );
            expect(btn.props.accessibilityState?.disabled).toBeFalsy();

            fireEvent.press(btn);
            expect(await findByTestId('set-type-picker-modal')).toBeTruthy();
        });

        it('renders transparent style and disables interaction when non-editable and not PREVIEW', async () => {
            const { getByTestId, queryByTestId } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, tipo_serie: 'normal' }}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={false}
                    isStructureEditable={false}
                    mode="VIEW"
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            const btn = getByTestId('set-type-button-0');
            expect(btn.props.accessibilityState?.disabled).toBe(true);

            fireEvent.press(btn);
            expect(queryByTestId('set-type-picker-modal')).toBeNull();
        });

        it('invalidates memoization when mode changes', () => {
            const baseProps: any = {
                set: defaultSet,
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: false,
                isStructureEditable: false,
                mode: 'PREVIEW',
                colors: mockColors,
            };

            const nextProps = {
                ...baseProps,
                mode: 'ACTIVE',
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });
    });

    describe('PF-317: Set Completion, Visual Feedback, Input Locking, and Typed Editing', () => {
        const mockOnToggleCompleteSet = jest.fn();

        beforeEach(() => {
            jest.clearAllMocks();
        });

        it('renders unchecked completion checkbox when set is not completed', async () => {
            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockOnToggleCompleteSet}
                    onStartRestTimer={mockOnStartRestTimer}
                />
            );

            const checkbox = getByTestId('set-complete-checkbox-0');
            expect(checkbox).toBeTruthy();
        });

        it('marks set completed on checkbox press, invokes HapticService.success, triggers rest timer, and calls handlers', async () => {
            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockOnToggleCompleteSet}
                    onStartRestTimer={mockOnStartRestTimer}
                />
            );

            const checkbox = getByTestId('set-complete-checkbox-0');
            fireEvent.press(checkbox);

            expect(HapticService.success).toHaveBeenCalledTimes(1);
            expect(mockOnToggleCompleteSet).toHaveBeenCalledWith('set-1', true);
            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'is_completed', 'true');
            expect(mockOnStartRestTimer).toHaveBeenCalledWith('set-1');
        });

        it('locks inputs and hides quick adjustment buttons when set is completed', async () => {
            const completedSet = {
                ...defaultSet,
                is_completed: true,
            };

            const { getByTestId, queryByTestId } = await render(
                <WorkoutSetRow
                    set={completedSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockOnToggleCompleteSet}
                    onDeleteSet={mockOnDeleteSet}
                />
            );

            // Inputs should not be editable
            const weightInput = getByTestId('set-weight-input-0');
            const repsInput = getByTestId('set-reps-input-0');
            const rpeInput = getByTestId('set-rpe-input-0');

            expect(weightInput.props.editable).toBe(false);
            expect(repsInput.props.editable).toBe(false);
            expect(rpeInput.props.editable).toBe(false);

            // Quick adjusts and delete button should not be displayed
            expect(queryByTestId('quick-adjust-weight-plus-0')).toBeNull();
            expect(queryByTestId('quick-adjust-reps-plus-0')).toBeNull();
            expect(queryByTestId('delete-set-button-0')).toBeNull();

            // Set type button should be disabled
            const setTypeBtn = getByTestId('set-type-button-0');
            expect(setTypeBtn.props.accessibilityState?.disabled).toBe(true);

            // Explicit edit button should be visible
            expect(getByTestId('edit-set-button-0')).toBeTruthy();
        });

        it('prompts Alert confirmation when tapping edit button on completed set and unlocks on confirm', async () => {
            const alertSpy = jest.spyOn(Alert, 'alert');
            const completedSet = {
                ...defaultSet,
                is_completed: true,
            };

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={completedSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockOnToggleCompleteSet}
                />
            );

            const editBtn = getByTestId('edit-set-button-0');
            fireEvent.press(editBtn);

            expect(alertSpy).toHaveBeenCalledTimes(1);
            expect(alertSpy).toHaveBeenCalledWith(
                'Editar Serie',
                '¿Deseas desbloquear esta serie para modificar sus valores?',
                expect.any(Array)
            );

            // Simulate pressing "Desbloquear"
            const alertButtons = alertSpy.mock.calls[0][2];
            const unlockButton = alertButtons?.find((b) => b.text === 'Desbloquear');
            expect(unlockButton).toBeDefined();

            unlockButton?.onPress?.();

            expect(HapticService.selection).toHaveBeenCalled();
            expect(mockOnToggleCompleteSet).toHaveBeenCalledWith('set-1', false);
            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'is_completed', 'false');

            alertSpy.mockRestore();
        });

        it('prompts Alert confirmation when tapping completed checkbox and unlocks on confirm', async () => {
            const alertSpy = jest.spyOn(Alert, 'alert');
            const completedSet = {
                ...defaultSet,
                completada: true,
            };

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={completedSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockOnToggleCompleteSet}
                />
            );

            const checkbox = getByTestId('set-complete-checkbox-0');
            fireEvent.press(checkbox);

            expect(alertSpy).toHaveBeenCalledTimes(1);

            const alertButtons = alertSpy.mock.calls[0][2];
            const unlockButton = alertButtons?.find((b) => b.text === 'Desbloquear');
            unlockButton?.onPress?.();

            expect(mockOnToggleCompleteSet).toHaveBeenCalledWith('set-1', false);
            expect(mockOnSetChange).toHaveBeenCalledWith('set-1', 'is_completed', 'false');

            alertSpy.mockRestore();
        });

        it('invalidates memoization in areWorkoutSetRowPropsEqual when is_completed changes', () => {
            const baseProps: any = {
                set: { ...defaultSet, is_completed: false },
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: true,
                isStructureEditable: false,
                colors: mockColors,
            };

            const nextProps = {
                ...baseProps,
                set: { ...defaultSet, is_completed: true },
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });

        it('invalidates memoization when onToggleCompleteSet callback changes', () => {
            const baseProps: any = {
                set: defaultSet,
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: true,
                isStructureEditable: false,
                colors: mockColors,
                onToggleCompleteSet: () => {},
            };

            const nextProps = {
                ...baseProps,
                onToggleCompleteSet: () => {},
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });
    });

    describe('PF-318: PRBadge Rendering and Memoization', () => {
        it('renders PRBadge when set.is_pr is true', async () => {
            const prSet = {
                ...defaultSet,
                is_pr: true,
                is_completed: true,
            };

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={prSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            expect(getByTestId('set-pr-badge-0')).toBeTruthy();
        });

        it('does not render PRBadge when set.is_pr is false or undefined', async () => {
            const { queryByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                />
            );

            expect(queryByTestId('set-pr-badge-0')).toBeNull();
        });

        it('invalidates memoization when set.is_pr changes', () => {
            const baseProps: any = {
                set: { ...defaultSet, is_pr: false },
                setIndex: 0,
                exerciseId: 'ex-1',
                tipoPeso: 'total',
                isInputEditable: true,
                isStructureEditable: false,
                colors: mockColors,
            };

            const nextProps = {
                ...baseProps,
                set: { ...defaultSet, is_pr: true },
            };

            expect(areWorkoutSetRowPropsEqual(baseProps, nextProps)).toBe(false);
        });
    });

    describe('Smart Ghost Completion & Duplication (PF-438)', () => {
        it('adopts ghost weight, reps, and rpe when marking an empty set complete', async () => {
            const mockToggle = jest.fn();
            const emptySet = {
                id: 'set-empty',
                numero_serie: 1,
                peso_utilizado: 0,
                repeticiones: 0,
                rpe: 0,
                is_completed: false,
            };

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={emptySet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    ghostWeight="60 kg"
                    ghostReps="10"
                    ghostRpe="8"
                    isInputEditable={true}
                    isStructureEditable={false}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockToggle}
                />
            );

            const completeCheckbox = getByTestId('set-complete-checkbox-0');
            fireEvent.press(completeCheckbox);

            expect(mockOnSetChange).toHaveBeenCalledWith('set-empty', 'peso_utilizado', '60');
            expect(mockOnSetChange).toHaveBeenCalledWith('set-empty', 'repeticiones', '10');
            expect(mockOnSetChange).toHaveBeenCalledWith('set-empty', 'rpe', '8');
            expect(mockOnSetChange).toHaveBeenCalledWith('set-empty', 'is_completed', 'true');
            expect(mockToggle).toHaveBeenCalledWith('set-empty', true);
        });

        it('calls onDuplicateSet from contextual action modal', async () => {
            const mockOnDuplicate = jest.fn();
            const { getByTestId, findByTestId } = await render(
                <WorkoutSetRow
                    set={defaultSet}
                    setIndex={0}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={true}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onDuplicateSet={mockOnDuplicate}
                />
            );

            const row = getByTestId('set-row-0');
            fireEvent(row, 'longPress');

            const duplicateBtn = await findByTestId('action-duplicate-set');
            fireEvent.press(duplicateBtn);

            expect(mockOnDuplicate).toHaveBeenCalledWith(defaultSet.id, 'ex-1');
        });
    });

    describe('Active Rest Timer Completion Guard (PF-453)', () => {
        it('blocks completing a different set and shows warning alert when a rest timer is active', async () => {
            const alertSpy = jest.spyOn(Alert, 'alert');
            const mockToggle = jest.fn();
            const mockCompleteActiveTimer = jest.fn();
            const mockDiscardActiveTimer = jest.fn();

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, id: 'set-2', is_completed: false }}
                    setIndex={1}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    restTimerVisible={true}
                    lastCompletedSetId="set-1"
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockToggle}
                    onStartRestTimer={mockOnStartRestTimer}
                    onCompleteActiveRestTimer={mockCompleteActiveTimer}
                    onDiscardActiveRestTimer={mockDiscardActiveTimer}
                />
            );

            fireEvent.press(getByTestId('set-complete-checkbox-1'));

            expect(HapticService.warning).toHaveBeenCalledTimes(1);
            expect(mockToggle).not.toHaveBeenCalled();
            expect(mockOnSetChange).not.toHaveBeenCalled();
            expect(mockOnStartRestTimer).not.toHaveBeenCalled();

            expect(alertSpy).toHaveBeenCalledWith(
                'Cronómetro activo',
                expect.stringContaining('cronómetro de descanso activo'),
                expect.any(Array)
            );

            const alertButtons = alertSpy.mock.calls[0][2] || [];
            const completeBtn = alertButtons.find((b) => b.text === 'Completar descanso');
            const discardBtn = alertButtons.find((b) => b.text === 'Detener cronómetro');

            expect(completeBtn).toBeDefined();
            expect(discardBtn).toBeDefined();

            completeBtn?.onPress?.();
            expect(mockCompleteActiveTimer).toHaveBeenCalledTimes(1);

            discardBtn?.onPress?.();
            expect(mockDiscardActiveTimer).toHaveBeenCalledTimes(1);
        });

        it('allows completing set normally when restTimerVisible is false', async () => {
            const alertSpy = jest.spyOn(Alert, 'alert');
            const mockToggle = jest.fn();

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, id: 'set-2', is_completed: false }}
                    setIndex={1}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    restTimerVisible={false}
                    lastCompletedSetId={null}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockToggle}
                    onStartRestTimer={mockOnStartRestTimer}
                />
            );

            fireEvent.press(getByTestId('set-complete-checkbox-1'));

            expect(alertSpy).not.toHaveBeenCalled();
            expect(mockToggle).toHaveBeenCalledWith('set-2', true);
            expect(mockOnStartRestTimer).toHaveBeenCalledWith('set-2');
        });

        it('blocks completion via hasActiveRestTimerForOtherSet callback even when row memoized props stay false/null', async () => {
            const alertSpy = jest.spyOn(Alert, 'alert');
            const mockToggle = jest.fn();
            const mockHasActiveTimer = jest.fn((id: string) => id === 'set-2');

            const { getByTestId } = await render(
                <WorkoutSetRow
                    set={{ ...defaultSet, id: 'set-2', is_completed: false }}
                    setIndex={1}
                    exerciseId="ex-1"
                    tipoPeso="total"
                    isInputEditable={true}
                    isStructureEditable={false}
                    restTimerVisible={false}
                    lastCompletedSetId={null}
                    colors={mockColors}
                    onSetChange={mockOnSetChange}
                    onToggleCompleteSet={mockToggle}
                    onStartRestTimer={mockOnStartRestTimer}
                    hasActiveRestTimerForOtherSet={mockHasActiveTimer}
                />
            );

            fireEvent.press(getByTestId('set-complete-checkbox-1'));

            expect(mockHasActiveTimer).toHaveBeenCalledWith('set-2');
            expect(mockToggle).not.toHaveBeenCalled();
            expect(mockOnStartRestTimer).not.toHaveBeenCalled();
            expect(alertSpy).toHaveBeenCalledWith(
                'Cronómetro activo',
                expect.stringContaining('cronómetro de descanso activo'),
                expect.any(Array)
            );
        });
    });

    it('opens SetActionModal with a single tap on set-actions-button while preserving longPress (PF-469)', async () => {
        const { getByTestId, queryByTestId, findByTestId } = await render(
            <WorkoutSetRow
                set={defaultSet}
                setIndex={0}
                exerciseId="ex-1"
                tipoPeso="total"
                isInputEditable={true}
                isStructureEditable={true}
                colors={mockColors}
                onSetChange={mockOnSetChange}
                onDeleteSet={mockOnDeleteSet}
            />
        );

        expect(queryByTestId('delete-set-button-0')).toBeNull();
        const actionsBtn = getByTestId('set-actions-button-0');
        expect(actionsBtn.props.accessibilityLabel).toBe('Acciones de serie');

        await fireEvent.press(actionsBtn);

        const deleteBtn = await findByTestId('delete-set-button-0');
        expect(deleteBtn).toBeTruthy();
        await fireEvent.press(deleteBtn);

        expect(mockOnDeleteSet).toHaveBeenCalledWith('set-1', 'ex-1');
    });
});


