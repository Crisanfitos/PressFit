import React, { useContext, useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import KeyboardAwareContainer from '../components/KeyboardAwareContainer';
import { useTheme } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { AlertContext } from '../context/AlertContext';
import { useWorkoutController } from '../controllers/useWorkoutController';
import { saveActiveWorkoutParams } from '../services/TimerNotificationService';
import { resolvePrimaryMuscle } from '../utils/exerciseMuscleUtils';
import { ShareModal, SocialCardData } from '../components/social';
import PRCelebrationModal from '../components/workout/PRCelebrationModal';
import {
    WorkoutHeader,
    ExerciseCard,
    WorkoutActions,
    WorkoutPlaceholder,
    WorkoutModals,
    StaleWarningBanner,
    getGhostValue,
    confirmDeleteExercise,
    confirmDeleteSet,
    useWorkoutScreenState,
} from '../components/workout';

type WorkoutScreenProps = {
    navigation: any;
    route: any;
};

const WorkoutScreen: React.FC<WorkoutScreenProps> = ({ navigation, route }) => {
    const { t } = useTranslation();
    const { routineDayId, dayName, workoutId: initialWorkoutId, dayOfWeek, mode: navMode } = route.params || {};
    const { colors } = useTheme().theme;
    const user = useContext(AuthContext)?.user;
    const alertContext = useContext(AlertContext);
    const showToast = alertContext?.showToast;

    useEffect(() => {
        if (routineDayId || initialWorkoutId) {
            saveActiveWorkoutParams({ routineDayId, workoutId: initialWorkoutId, dayName, dayOfWeek, mode: navMode });
        }
    }, [routineDayId, initialWorkoutId, dayName, dayOfWeek, navMode]);

    const {
        workout,
        exercises,
        loading: controllerLoading,
        timer,
        mode,
        previousWorkout,
        addSet,
        addSets,
        updateSet,
        deleteSet,
        duplicateSet,
        removeExercise,
        finishWorkout,
        updateWeightType,
        toggleCompleteSet,
        reloadExercises,
        activePRCelebration,
        dismissPRCelebration,
    } = useWorkoutController(initialWorkoutId || null, routineDayId, user?.id || '', dayOfWeek || 0, navMode === 'edit');

    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [shareCardData, setShareCardData] = useState<SocialCardData | null>(null);

    const handleCloseShareModal = () => {
        setShareModalVisible(false);
        navigation.goBack();
    };

    const state = useWorkoutScreenState({
        controllerLoading,
        mode,
        exercises,
        addSets,
        updateSet,
        reloadExercises,
        navigation,
    });

    const navigateToExerciseLibrary = useCallback(() => {
        state.needsRefreshRef.current = true;
        navigation.navigate('ExerciseLibrary', { routineDayId: workout?.id || routineDayId });
    }, [navigation, workout?.id, routineDayId, state.needsRefreshRef]);

    const handleSwapExercise = useCallback((exercise: any) => {
        state.needsRefreshRef.current = true;
        navigation.navigate('SwapExercise', {
            workoutId: workout?.id || initialWorkoutId,
            routineDayId: routineDayId || workout?.rutina_diaria_id,
            oldExercise: {
                ...exercise,
                grupo_muscular: resolvePrimaryMuscle(exercise) || exercise?.grupo_muscular,
            },
        });
    }, [navigation, workout?.id, initialWorkoutId, routineDayId, workout?.rutina_diaria_id, state.needsRefreshRef]);

    const handleToggleCompleteSet = useCallback((setId: string, isCompleted: boolean) => {
        toggleCompleteSet(setId, isCompleted);
        if (isCompleted && showToast) {
            showToast({
                type: 'success',
                title: t('workout.setCompletedTitle', 'Serie completada'),
                message: t('workout.setCompletedMessage', 'Serie guardada con éxito'),
                position: 'top',
                duration: 30000,
            });
        }
    }, [toggleCompleteSet, showToast, t]);

    const handleNavigateDetail = useCallback((id: string) => {
        navigation.navigate('ExerciseDetail', { exerciseId: id });
    }, [navigation]);

    const handleDeleteExercise = useCallback((id: string, name: string, reId: string) => {
        confirmDeleteExercise(name, async () => {
            state.setSaving(true);
            await removeExercise(id, reId);
            state.setSaving(false);
        });
    }, [removeExercise, state.setSaving]);

    const handleDeleteSet = useCallback((sId: string, eId: string) => {
        confirmDeleteSet(async () => {
            state.setSaving(true);
            await deleteSet(sId, eId);
            state.setSaving(false);
        });
    }, [deleteSet, state.setSaving]);

    const handleDuplicateSet = useCallback(async (sId: string, eId: string) => {
        state.setSaving(true);
        await duplicateSet(sId, eId);
        state.setSaving(false);
    }, [duplicateSet, state.setSaving]);

    const handleAddSet = useCallback(async (id: string) => {
        state.setSaving(true);
        await addSet(id);
        state.setSaving(false);
    }, [addSet, state.setSaving]);

    const handleGetGhostValue = useCallback((eId: string, sNum: number, fld: 'weight' | 'reps' | 'rpe') => {
        return getGhostValue(previousWorkout, eId, sNum, fld);
    }, [previousWorkout]);

    const handleFinishWorkout = () => {
        const executeFinish = async () => {
            state.setSaving(true);
            const currentTimer = timer || 0;
            const durationMins = Math.max(1, Math.round(currentTimer / 60));
            const totalVolume = exercises.reduce((acc: number, ex: any) => {
                const setList = ex.series || ex.sets || [];
                return acc + setList.reduce((sAcc: number, s: any) => sAcc + ((s.peso || s.peso_utilizado || 0) * (s.repeticiones || 0)), 0);
            }, 0);
            const totalSetsCount = exercises.reduce((acc: number, ex: any) => acc + (ex.series || ex.sets || []).length, 0);

            const brokenPrList = exercises.flatMap((ex: any) =>
                (ex.series || ex.sets || [])
                    .filter((s: any) => Boolean(s.is_pr))
                    .map((s: any) => ({
                        exerciseTitle: ex.titulo || ex.nombre || '',
                        metric: `${s.peso || s.peso_utilizado || 0} kg`,
                        type: 'weight' as const,
                    }))
            );

            const success = await finishWorkout();
            state.setSaving(false);
            if (success) {
                const prCount = brokenPrList.length;
                if (alertContext?.showToast) {
                    alertContext.showToast({
                        type: 'success',
                        title: prCount > 0
                            ? `🔥 ${t('workout.completedWorkout', 'Entrenamiento Completado')} (${prCount} ${prCount === 1 ? 'PR' : 'PRs'})`
                            : t('workout.completedWorkout', 'Entrenamiento Completado'),
                        message: prCount > 0
                            ? t('workout.workoutWithPRsSaved', '¡Felicidades por tus nuevos récords personales!')
                            : t('workout.workoutSavedSuccessfully', 'Entrenamiento guardado con éxito'),
                        position: 'top',
                        duration: 8000,
                    });
                }
                const cardData: SocialCardData = {
                    workoutName: dayName || workout?.nombre || workout?.descripcion || t('workout.completedWorkout', 'Entrenamiento Completado'),
                    date: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }),
                    duration: durationMins,
                    durationMinutes: durationMins,
                    exerciseCount: exercises.length,
                    totalSets: totalSetsCount,
                    completedSets: totalSetsCount,
                    totalVolume,
                    totalVolumeKg: totalVolume,
                    personalRecords: brokenPrList,
                    prs: brokenPrList,
                    userName: user?.user_metadata?.full_name || user?.email?.split('@')[0] || undefined,
                };
                setShareCardData(cardData);
                setShareModalVisible(true);
            } else {
                const errorTitle = t('common.error', 'Error');
                const errorMessage = t('workout.finishError', 'No se pudo finalizar el entrenamiento');
                if (alertContext?.showAlert) {
                    alertContext.showAlert({
                        type: 'error',
                        title: errorTitle,
                        message: errorMessage,
                        buttons: [{ text: t('common.ok', 'OK'), testID: 'alert-ok-button' }],
                    });
                } else {
                    Alert.alert(errorTitle, errorMessage);
                }
            }
        };

        const title = t('workout.finishWorkout', 'Finalizar Entrenamiento');
        const message = t('workout.finishWorkoutConfirm', '¿Deseas finalizar este entrenamiento?');
        const buttons = [
            { text: t('common.cancel', 'Cancelar'), style: 'cancel' as const, testID: 'alert-cancel-button' },
            { text: t('common.finish', 'Finalizar'), style: 'default' as const, testID: 'alert-confirm-button', onPress: executeFinish },
        ];

        if (alertContext?.showAlert) {
            alertContext.showAlert({
                type: 'confirm',
                title,
                message,
                buttons,
            });
            return;
        }

        Alert.alert(title, message, buttons);
    };

    const isInputEditable = mode === 'ACTIVE' || navMode === 'edit';
    const isStructureEditable = navMode === 'edit';

    if (controllerLoading) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} testID="workout-screen">
            <WorkoutHeader
                dayName={dayName}
                fechaDia={workout?.fecha_dia}
                descripcion={workout?.descripcion}
                routineDayId={routineDayId}
                workoutId={workout?.id}
                colors={colors}
                onBack={() => navigation.goBack()}
                timer={timer}
                onFinish={handleFinishWorkout}
                saving={state.saving}
                mode={mode}
            />
            <KeyboardAwareContainer style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100, flexGrow: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" nestedScrollEnabled={true}>
                <View style={styles.scrollView}>
                    {previousWorkout?.isStale && <StaleWarningBanner daysDiff={previousWorkout.days_diff} />}
                    {exercises.length === 0 ? (
                        <WorkoutPlaceholder isStructureEditable={isStructureEditable} colors={colors} t={(k, def) => t(k, { defaultValue: def })} onAddExercise={navigateToExerciseLibrary} />
                    ) : (
                        exercises.map((exercise, index) => (
                            <ExerciseCard
                                key={`${exercise.id}-${index}`}
                                exercise={exercise}
                                index={index}
                                isCollapsed={!!state.collapsedExercises[exercise.id]}
                                isInputEditable={isInputEditable}
                                isStructureEditable={isStructureEditable}
                                mode={mode}
                                navMode={navMode}
                                colors={colors}
                                previousWorkout={previousWorkout}
                                lastCompletedSetId={state.lastCompletedSetId}
                                restTimerVisible={state.restTimerVisible}
                                savedTimerSetIds={state.savedTimerSetIds}
                                onToggleCollapse={state.toggleExerciseCollapsed}
                                onUpdateWeightType={updateWeightType}
                                onNavigateDetail={handleNavigateDetail}
                                onDeleteExercise={handleDeleteExercise}
                                onSetChange={updateSet}
                                onDeleteSet={handleDeleteSet}
                                onDuplicateSet={handleDuplicateSet}
                                onStartRestTimer={state.handleStartRestTimer}
                                onCompleteActiveRestTimer={state.handleCompleteActiveRestTimer}
                                onDiscardActiveRestTimer={state.handleDiscardActiveRestTimer}
                                hasActiveRestTimerForOtherSet={state.hasActiveRestTimerForOtherSet}
                                onAddSet={handleAddSet}
                                onSwapExercise={(mode === 'ACTIVE' || isStructureEditable) ? handleSwapExercise : undefined}
                                onOpenPlateCalculator={state.handleOpenPlateCalculator}
                                onToggleCompleteSet={handleToggleCompleteSet}
                                getGhostValue={handleGetGhostValue}
                            />
                        ))
                    )}
                    {isStructureEditable && exercises.length > 0 && (
                        <View style={styles.addExerciseBottomContainer}>
                            <TouchableOpacity
                                testID="add-exercise-bottom-button"
                                style={[
                                    styles.addExerciseBottomButton,
                                    {
                                        backgroundColor: colors.surfaceContainer || colors.surface,
                                        borderColor: colors.outlineVariant || colors.border,
                                    },
                                ]}
                                onPress={navigateToExerciseLibrary}
                            >
                                <MaterialIcons name="add-circle" size={20} color={colors.primary} />
                                <Text style={[styles.addExerciseBottomText, { color: colors.onSurface || colors.text }]}>
                                    {t('workout.addExerciseToRoutine', 'Agregar Ejercicio a la Rutina')}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                    <WorkoutActions mode={mode} navMode={navMode} saving={state.saving} colors={colors} t={(k, def) => t(k, { defaultValue: def })} onFinishWorkout={handleFinishWorkout} />
                    <View style={{ height: 100 }} />
                </View>
            </KeyboardAwareContainer>
            {isStructureEditable && exercises.length > 0 && (
                <TouchableOpacity testID="add-exercise-fab" style={styles.fab} onPress={navigateToExerciseLibrary}>
                    <View style={[styles.fabButton, { backgroundColor: colors.primary }]}>
                        <MaterialIcons name="add" size={24} color={colors.background} />
                    </View>
                </TouchableOpacity>
            )}
            <WorkoutModals
                modalVisible={state.modalVisible}
                setsToAdd={state.setsToAdd}
                colors={colors}
                onCloseModal={() => state.setModalVisible(false)}
                onIncrementSets={() => state.setSetsToAdd((v) => v + 1)}
                onDecrementSets={() => state.setSetsToAdd((v) => Math.max(1, v - 1))}
                onConfirmAddSets={state.handleConfirmAddSets}
                restTimerVisible={state.restTimerVisible}
                onRestTimerDismiss={state.handleRestTimerDismiss}
                onRestTimerStop={state.handleRestTimerStop}
                plateCalculatorVisible={state.plateCalculatorVisible}
                plateCalculatorWeight={state.plateCalculatorWeight}
                onClosePlateCalculator={state.handleClosePlateCalculator}
                onApplyPlateCalculatorWeight={state.handleApplyPlateCalculatorWeight}
            />
            <ShareModal
                visible={shareModalVisible}
                onClose={handleCloseShareModal}
                data={shareCardData}
                colors={colors}
            />
            <PRCelebrationModal
                visible={Boolean(activePRCelebration)}
                exerciseName={activePRCelebration?.exerciseName || ''}
                brokenPRs={activePRCelebration?.brokenPRs || []}
                onClose={dismissPRCelebration}
                colors={colors}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    scrollView: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
    fab: { position: 'absolute', bottom: 90, right: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4.65, elevation: 8 },
    fabButton: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    addExerciseBottomContainer: {
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addExerciseBottomButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
    },
    addExerciseBottomText: {
        fontSize: 14,
        fontWeight: '600',
    },
});

export default WorkoutScreen;
