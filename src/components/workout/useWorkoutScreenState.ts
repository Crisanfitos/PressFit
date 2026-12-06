import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { HapticService } from '../../services/HapticService';
import {
    checkActiveRestTimer,
    saveActiveWorkoutParams,
    getActiveWorkoutParams,
    finishActiveRestTimer,
    discardActiveRestTimer,
} from '../../services/TimerNotificationService';

export interface UseWorkoutScreenStateParams {
    controllerLoading: boolean;
    mode: string;
    isEditingTemplate?: boolean;
    exercises: any[];
    addSets: (exerciseId: string, count: number) => Promise<void>;
    updateSet: (setId: string, field: string, value: any) => Promise<void>;
    reloadExercises: () => void;
    navigation: any;
}

export const useWorkoutScreenState = ({
    controllerLoading,
    mode,
    isEditingTemplate = false,
    exercises,
    addSets,
    updateSet,
    reloadExercises,
    navigation,
}: UseWorkoutScreenStateParams) => {
    const [collapsedExercises, setCollapsedExercises] = useState<Record<string, boolean>>({});
    const [saving, setSaving] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [setsToAdd, setSetsToAdd] = useState(1);
    const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
    const [restTimerVisible, setRestTimerVisible] = useState(false);
    const [lastCompletedSetId, setLastCompletedSetId] = useState<string | null>(null);
    const [savedTimerSetIds, setSavedTimerSetIds] = useState<Set<string>>(new Set());
    const [plateCalculatorVisible, setPlateCalculatorVisible] = useState(false);
    const [plateCalculatorWeight, setPlateCalculatorWeight] = useState(20);
    const [activePlateSetId, setActivePlateSetId] = useState<string | null>(null);
    const [activePlateExerciseId, setActivePlateExerciseId] = useState<string | null>(null);

    const hasInitializedCollapse = useRef(false);
    const needsRefreshRef = useRef(false);
    const exercisesRef = useRef(exercises);
    exercisesRef.current = exercises;
    const restTimerVisibleRef = useRef(restTimerVisible);
    restTimerVisibleRef.current = restTimerVisible;
    const lastCompletedSetIdRef = useRef(lastCompletedSetId);
    lastCompletedSetIdRef.current = lastCompletedSetId;

    useEffect(() => {
        if (!controllerLoading && exercises.length > 0 && !hasInitializedCollapse.current) {
            hasInitializedCollapse.current = true;
            const initial: Record<string, boolean> = {};
            exercises.slice(1).forEach((ex) => (initial[ex.id] = true));
            setCollapsedExercises(initial);
        }
    }, [controllerLoading, exercises.length]);

    useEffect(() => {
        if (!controllerLoading && mode === 'ACTIVE' && !isEditingTemplate) {
            (async () => {
                const { active } = await checkActiveRestTimer();
                const savedParams = await getActiveWorkoutParams();
                if (savedParams?.activeSetId) setLastCompletedSetId(savedParams.activeSetId);
                if (active) setRestTimerVisible(true);
            })();
        }
    }, [controllerLoading, mode, isEditingTemplate]);

    useEffect(() => {
        return navigation.addListener('focus', async () => {
            if (needsRefreshRef.current) {
                needsRefreshRef.current = false;
                reloadExercises();
            }
            if (isEditingTemplate) return;
            const { active } = await checkActiveRestTimer();
            const savedParams = await getActiveWorkoutParams();
            if (savedParams?.activeSetId) setLastCompletedSetId(savedParams.activeSetId);
            if (active) {
                setRestTimerVisible(true);
            } else {
                setRestTimerVisible(false);
            }
        });
    }, [navigation, reloadExercises, isEditingTemplate]);

    const handleConfirmAddSets = useCallback(async () => {
        if (!selectedExerciseId) return;
        setModalVisible(false);
        setSaving(true);
        await addSets(selectedExerciseId, setsToAdd);
        setSaving(false);
        setSelectedExerciseId(null);
    }, [selectedExerciseId, setsToAdd, addSets]);

    const handleStartRestTimer = useCallback((setId: string) => {
        if (
            restTimerVisibleRef.current &&
            lastCompletedSetIdRef.current &&
            lastCompletedSetIdRef.current !== setId
        ) {
            return;
        }
        HapticService.setCompleted?.();
        setLastCompletedSetId(setId);
        saveActiveWorkoutParams({ activeSetId: setId });
        setRestTimerVisible(true);
    }, []);

    const handleCompleteActiveRestTimer = useCallback(async () => {
        const savedParams = await getActiveWorkoutParams();
        const targetSetId = lastCompletedSetIdRef.current || savedParams?.activeSetId;
        const elapsed = finishActiveRestTimer ? await finishActiveRestTimer() : 0;
        if (targetSetId && elapsed > 0) {
            await updateSet(targetSetId, 'descanso_segundos', elapsed);
            setSavedTimerSetIds((prev) => new Set(prev).add(targetSetId));
        }
        setRestTimerVisible(false);
        setLastCompletedSetId(null);
        await saveActiveWorkoutParams({ activeSetId: null });
    }, [updateSet]);

    const handleDiscardActiveRestTimer = useCallback(async () => {
        if (discardActiveRestTimer) {
            await discardActiveRestTimer();
        }
        setRestTimerVisible(false);
        setLastCompletedSetId(null);
        await saveActiveWorkoutParams({ activeSetId: null });
    }, []);

    const hasActiveRestTimerForOtherSet = useCallback((setId: string): boolean => {
        return Boolean(
            restTimerVisibleRef.current &&
            lastCompletedSetIdRef.current &&
            lastCompletedSetIdRef.current !== setId
        );
    }, []);

    const handleRestTimerStop = useCallback(async (seconds: number) => {
        const savedParams = await getActiveWorkoutParams();
        const targetSetId = lastCompletedSetId || savedParams?.activeSetId;
        if (targetSetId && seconds > 0) {
            await updateSet(targetSetId, 'descanso_segundos', seconds);
            setSavedTimerSetIds((prev) => new Set(prev).add(targetSetId));
        }
        setLastCompletedSetId(null);
        await saveActiveWorkoutParams({ activeSetId: null });
    }, [lastCompletedSetId, updateSet]);

    const handleRestTimerDismiss = useCallback(async () => {
        setRestTimerVisible(false);
        setLastCompletedSetId(null);
        await saveActiveWorkoutParams({ activeSetId: null });
    }, []);

    const toggleExerciseCollapsed = useCallback((id: string) => {
        setCollapsedExercises((prev) => ({ ...prev, [id]: !prev[id] }));
    }, []);

    const handleOpenPlateCalculator = useCallback((weight: number, setId?: string, exerciseId?: string) => {
        setPlateCalculatorWeight(weight > 0 ? weight : 20);
        setActivePlateSetId(setId || null);

        let targetExId = exerciseId || null;
        if (!targetExId && setId) {
            const currentExercises = exercisesRef.current;
            const found = currentExercises.find((ex) => (ex.sets || ex.series)?.some((s: any) => s.id === setId));
            if (found) targetExId = found.id || found.routine_exercise_id;
        }
        setActivePlateExerciseId(targetExId);
        setPlateCalculatorVisible(true);
    }, []);

    const handleApplyPlateCalculatorWeight = useCallback(async (weight: number) => {
        const currentExercises = exercisesRef.current;
        const targetEx = currentExercises.find((ex) => (activePlateExerciseId && (ex.id === activePlateExerciseId || ex.routine_exercise_id === activePlateExerciseId)))
            || (activePlateSetId ? currentExercises.find((ex) => (ex.sets || ex.series)?.some((s: any) => s.id === activePlateSetId)) : null);

        const targetSets = targetEx?.sets || targetEx?.series || [];

        if (targetSets.length > 0) {
            for (const s of targetSets) {
                await updateSet(s.id, 'weight', String(weight));
            }
        } else if (activePlateSetId) {
            await updateSet(activePlateSetId, 'weight', String(weight));
        }

        setPlateCalculatorVisible(false);
        setActivePlateSetId(null);
        setActivePlateExerciseId(null);
    }, [activePlateExerciseId, activePlateSetId, updateSet]);

    const handleClosePlateCalculator = useCallback(() => {
        setPlateCalculatorVisible(false);
        setActivePlateSetId(null);
        setActivePlateExerciseId(null);
    }, []);

    return useMemo(() => ({
        collapsedExercises,
        saving,
        setSaving,
        modalVisible,
        setModalVisible,
        setsToAdd,
        setSetsToAdd,
        selectedExerciseId,
        setSelectedExerciseId,
        restTimerVisible,
        setRestTimerVisible,
        lastCompletedSetId,
        setLastCompletedSetId,
        savedTimerSetIds,
        plateCalculatorVisible,
        plateCalculatorWeight,
        activePlateSetId,
        activePlateExerciseId,
        handleOpenPlateCalculator,
        handleApplyPlateCalculatorWeight,
        handleClosePlateCalculator,
        needsRefreshRef,
        handleConfirmAddSets,
        handleStartRestTimer,
        handleRestTimerStop,
        handleRestTimerDismiss,
        handleCompleteActiveRestTimer,
        handleDiscardActiveRestTimer,
        hasActiveRestTimerForOtherSet,
        toggleExerciseCollapsed,
    }), [
        collapsedExercises,
        saving,
        modalVisible,
        setsToAdd,
        selectedExerciseId,
        restTimerVisible,
        lastCompletedSetId,
        savedTimerSetIds,
        plateCalculatorVisible,
        plateCalculatorWeight,
        activePlateSetId,
        activePlateExerciseId,
        handleOpenPlateCalculator,
        handleApplyPlateCalculatorWeight,
        handleClosePlateCalculator,
        handleConfirmAddSets,
        handleStartRestTimer,
        handleRestTimerStop,
        handleRestTimerDismiss,
        handleCompleteActiveRestTimer,
        handleDiscardActiveRestTimer,
        hasActiveRestTimerForOtherSet,
        toggleExerciseCollapsed,
    ]);
};
