import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ThemeColors } from '../../types/theme';
import { WeightTypeBadge } from '../WeightTypeBadge';
import { PersonalNoteButton } from '../PersonalNoteButton';
import WorkoutSetRow from '../WorkoutSetRow';
import { TipoPeso, TIPO_PESO_SHORT_LABELS } from '../../types/setTypes';
import { loadGymPreferences, type WeightUnit } from '../../utils/gymPreferences';
import { MAX_TOTAL_SETS_PER_EXERCISE } from '../../utils/setLimits';

export interface ExerciseCardProps {
    exercise: {
        id: string;
        titulo: string;
        tipo_peso?: TipoPeso;
        routine_exercise_id: string;
        sets?: any[];
        series?: any[];
    };
    index: number;
    isCollapsed: boolean;
    isInputEditable: boolean;
    isStructureEditable: boolean;
    mode: string;
    navMode?: string;
    colors: ThemeColors;
    previousWorkout: any;
    lastCompletedSetId: string | null;
    restTimerVisible: boolean;
    savedTimerSetIds: Set<string>;
    onToggleCollapse: (exerciseId: string) => void;
    onUpdateWeightType: (routineExerciseId: string, exerciseId: string, tipo: TipoPeso) => void;
    onNavigateDetail: (exerciseId: string) => void;
    onDeleteExercise: (exerciseId: string, exerciseName: string, routineExerciseId: string) => void;
    onSetChange: (setId: string, field: string, value: string) => void;
    onDeleteSet: (setId: string, exerciseId: string) => void;
    onDuplicateSet?: (setId: string, exerciseId: string) => void;
    onStartRestTimer: (setId: string) => void;
    onCompleteActiveRestTimer?: () => void | Promise<void>;
    onDiscardActiveRestTimer?: () => void | Promise<void>;
    hasActiveRestTimerForOtherSet?: (setId: string) => boolean;
    onAddSet: (exerciseId: string) => void;
    onSwapExercise?: (exercise: any) => void;
    onOpenPlateCalculator?: (weight: number, setId?: string, exerciseId?: string) => void;
    onToggleCompleteSet?: (
        setId: string,
        isCompleted: boolean,
        overrideValues?: { peso_utilizado?: number; repeticiones?: number }
    ) => void;
    getGhostValue: (exerciseId: string, setNumber: number, field: 'weight' | 'reps' | 'rpe') => string | null;
    weightUnit?: WeightUnit;
}

const ExerciseCardComponent: React.FC<ExerciseCardProps> = ({
    exercise,
    index,
    isCollapsed,
    isInputEditable,
    isStructureEditable,
    mode,
    navMode,
    colors,
    previousWorkout,
    lastCompletedSetId,
    restTimerVisible,
    savedTimerSetIds,
    onToggleCollapse,
    onUpdateWeightType,
    onNavigateDetail,
    onDeleteExercise,
    onSetChange,
    onDeleteSet,
    onDuplicateSet,
    onStartRestTimer,
    onCompleteActiveRestTimer,
    onDiscardActiveRestTimer,
    hasActiveRestTimerForOtherSet,
    onAddSet,
    onSwapExercise,
    onOpenPlateCalculator,
    onToggleCompleteSet,
    getGhostValue,
    weightUnit: weightUnitProp,
}) => {
    const { t } = useTranslation();
    const [activeWeightUnit, setActiveWeightUnit] = useState<WeightUnit>(weightUnitProp || 'kg');

    useEffect(() => {
        if (weightUnitProp) {
            setActiveWeightUnit(weightUnitProp);
        } else {
            loadGymPreferences()
                .then((prefs) => {
                    if (prefs?.weightUnit) setActiveWeightUnit(prefs.weightUnit);
                })
                .catch(() => {});
        }
    }, [weightUnitProp]);

    const setsList = exercise.sets || exercise.series || [];
    const isAtTotalLimit = setsList.length >= MAX_TOTAL_SETS_PER_EXERCISE;
    const canDeleteSets = isStructureEditable || mode === 'ACTIVE';

    return (
        <View
            style={[
                styles.exerciseCard,
                {
                    backgroundColor: colors.surfaceContainer || colors.surface,
                    borderColor: colors.outlineVariant || colors.border,
                },
            ]}
            testID={`exercise-card-${index}`}
        >
            <TouchableOpacity onPress={() => onToggleCollapse(exercise.id)} activeOpacity={0.7}>
                <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseHeaderLeft}>
                        <MaterialIcons
                            name={isCollapsed ? 'expand-more' : 'expand-less'}
                            size={24}
                            color={colors.primary}
                            style={styles.collapseIcon}
                        />
                        <View
                            style={[
                                styles.indexBadge,
                                {
                                    backgroundColor: colors.secondaryContainer || `${colors.primary}20`,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.indexBadgeText,
                                    { color: colors.primary },
                                ]}
                            >
                                {index + 1}
                            </Text>
                        </View>
                        <View style={{ flex: 1, flexDirection: 'column', marginLeft: 8 }}>
                            <Text style={[styles.exerciseName, { color: colors.onSurface || colors.text }]} numberOfLines={2}>
                                {exercise.titulo}
                            </Text>
                            <View style={styles.badgesRow}>
                                <WeightTypeBadge
                                    tipoPeso={exercise.tipo_peso || 'total'}
                                    editable={isInputEditable}
                                    onSelect={(tipo) => onUpdateWeightType(exercise.routine_exercise_id, exercise.id, tipo)}
                                    colors={colors}
                                />
                                {previousWorkout?.isStale && (
                                    <View style={styles.staleBadge} testID="stale-badge">
                                        <MaterialIcons name="schedule" size={12} color="#92400e" style={{ marginRight: 2 }} />
                                        <Text style={styles.staleBadgeText}>
                                            Referencia de hace {previousWorkout.days_diff ?? '15+'} días
                                        </Text>
                                    </View>
                                )}
                                <PersonalNoteButton exerciseId={exercise.id} />
                            </View>
                        </View>
                    </View>
                    <View style={styles.exerciseActions}>
                        {onSwapExercise && (
                            <TouchableOpacity
                                testID={`swap-exercise-button-${index}`}
                                accessibilityLabel={t('workout.swapExercise', 'Intercambiar ejercicio')}
                                style={[
                                    styles.actionButton,
                                    {
                                        backgroundColor: colors.surfaceContainerLow || colors.surface,
                                        borderColor: colors.outlineVariant || colors.border,
                                    },
                                ]}
                                onPress={() => onSwapExercise(exercise)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                                <MaterialIcons name="swap-horiz" size={20} color={colors.primary} />
                            </TouchableOpacity>
                        )}
                        {exercise.tipo_peso !== 'corporal' && onOpenPlateCalculator && (
                            <TouchableOpacity
                                testID={`plate-calculator-trigger-${index}`}
                                accessibilityLabel={`plate-calculator-exercise-button-${index}`}
                                style={[
                                    styles.actionButton,
                                    {
                                        backgroundColor: colors.surfaceContainerLow || colors.surface,
                                        borderColor: colors.outlineVariant || colors.border,
                                    },
                                ]}
                                onPress={() => {
                                    const firstSet = setsList[0];
                                    const initialW = firstSet?.peso_utilizado || 0;
                                    onOpenPlateCalculator(initialW, firstSet?.id, exercise.id);
                                }}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                                <MaterialIcons
                                    testID={`plate-calculator-exercise-button-${index}`}
                                    name="calculate"
                                    size={20}
                                    color={colors.primary}
                                />
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            accessibilityLabel={t('workout.exerciseDetail', 'Ver detalle del ejercicio')}
                            style={[
                                styles.actionButton,
                                {
                                    backgroundColor: colors.surfaceContainerLow || colors.surface,
                                    borderColor: colors.outlineVariant || colors.border,
                                },
                            ]}
                            onPress={() => onNavigateDetail(exercise.id)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <MaterialIcons name="info-outline" size={20} color={colors.onSurfaceVariant || colors.textSecondary} />
                        </TouchableOpacity>
                        {isStructureEditable && (
                            <TouchableOpacity
                                testID={`delete-exercise-button-${index}`}
                                accessibilityLabel={t('workout.deleteExercise', 'Eliminar Ejercicio')}
                                style={[styles.actionButton, { backgroundColor: colors.surfaceContainerLow || colors.surface, borderColor: '#fee2e2' }]}
                                onPress={() => onDeleteExercise(exercise.id, exercise.titulo, exercise.routine_exercise_id)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                                <MaterialIcons name="delete-outline" size={20} color="#ef4444" />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </TouchableOpacity>

            {!isCollapsed && (
                <View style={styles.setsContainer}>
                    {/* Header Row */}
                    <View
                        style={[
                            styles.setRow,
                            styles.tableHeaderBorder,
                            {
                                borderBottomColor: colors.outlineVariant ? `${colors.outlineVariant}50` : `${colors.border}40`,
                            },
                        ]}
                    >
                        <Text style={[styles.columnHeaderText, { width: 38, textAlign: 'center', color: colors.onSurfaceVariant || colors.textSecondary }]}>
                            SERIE
                        </Text>
                        <View style={[styles.inputGroup, { maxWidth: 80 }]}>
                            <Text style={[styles.referenceText, { color: colors.primary }]}>
                                {exercise.tipo_peso === 'corporal'
                                    ? 'BW'
                                    : exercise.tipo_peso === 'por_lado'
                                    ? (activeWeightUnit === 'lb' ? 'LBS/L' : 'KG/L')
                                    : (activeWeightUnit === 'lb' ? 'LB' : 'KG')}
                            </Text>
                        </View>
                        <View style={[styles.inputGroup, { maxWidth: 80 }]}>
                            <Text style={[styles.referenceText, { color: colors.primary }]}>REPS</Text>
                        </View>
                        <View style={[styles.inputGroup, { maxWidth: 60 }]}>
                            <Text style={[styles.referenceText, { color: colors.primary }]}>RPE</Text>
                        </View>
                        <View style={{ width: navMode !== 'edit' ? 72 : 52, alignItems: 'center' }}>
                            <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.85}
                                style={[styles.columnHeaderText, { color: colors.onSurfaceVariant || colors.textSecondary }]}
                            >
                                ESTADO
                            </Text>
                        </View>
                    </View>

                    {setsList.length === 0 ? (
                        <View style={styles.emptySetsContainer}>
                            <Text style={[styles.emptySetsText, { color: colors.onSurfaceVariant || colors.textSecondary }]}>
                                No hay series todavía
                            </Text>
                        </View>
                    ) : (
                        setsList.map((set: any, setIndex: number) => (
                            <WorkoutSetRow
                                key={set.id || setIndex}
                                set={set}
                                setIndex={setIndex}
                                exerciseId={exercise.id}
                                tipoPeso={exercise.tipo_peso || 'total'}
                                ghostWeight={getGhostValue(exercise.id, set.numero_serie, 'weight')}
                                ghostReps={getGhostValue(exercise.id, set.numero_serie, 'reps')}
                                ghostRpe={getGhostValue(exercise.id, set.numero_serie, 'rpe')}
                                isInputEditable={isInputEditable}
                                isStructureEditable={isStructureEditable}
                                canDelete={canDeleteSets}
                                colors={colors}
                                mode={mode}
                                navMode={navMode}
                                lastCompletedSetId={lastCompletedSetId}
                                restTimerVisible={restTimerVisible}
                                savedTimerSetIds={savedTimerSetIds}
                                onSetChange={onSetChange}
                                onDeleteSet={onDeleteSet}
                                onDuplicateSet={onDuplicateSet}
                                onStartRestTimer={onStartRestTimer}
                                onCompleteActiveRestTimer={onCompleteActiveRestTimer}
                                onDiscardActiveRestTimer={onDiscardActiveRestTimer}
                                hasActiveRestTimerForOtherSet={hasActiveRestTimerForOtherSet}
                                onOpenPlateCalculator={onOpenPlateCalculator}
                                onToggleCompleteSet={onToggleCompleteSet}
                            />
                        ))
                    )}

                    {(isStructureEditable || isInputEditable || mode === 'ACTIVE') && (
                        <TouchableOpacity
                            testID={`add-set-button-${index}`}
                            disabled={isAtTotalLimit}
                            style={[
                                styles.addSetButton,
                                {
                                    backgroundColor: isAtTotalLimit
                                        ? `${colors.border}30`
                                        : (colors.surfaceContainerHigh || `${colors.primary}15`),
                                    borderColor: isAtTotalLimit ? colors.border : (colors.outlineVariant || colors.primary),
                                    opacity: isAtTotalLimit ? 0.6 : 1,
                                },
                            ]}
                            onPress={() => {
                                if (!isAtTotalLimit) {
                                    onAddSet(exercise.id);
                                }
                            }}
                        >
                            <MaterialIcons
                                name={isAtTotalLimit ? 'block' : 'add'}
                                size={16}
                                color={isAtTotalLimit ? colors.textSecondary : colors.primary}
                            />
                            <Text
                                style={[
                                    styles.addSetText,
                                    { color: isAtTotalLimit ? colors.textSecondary : colors.primary },
                                ]}
                            >
                                {isAtTotalLimit
                                    ? `Límite alcanzado (máx. ${MAX_TOTAL_SETS_PER_EXERCISE} series)`
                                    : 'Añadir Series'}
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    exerciseCard: {
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },
    exerciseHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    exerciseHeaderLeft: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    collapseIcon: {
        marginRight: 6,
        marginTop: 2,
        alignSelf: 'flex-start',
    },
    indexBadge: {
        width: 24,
        height: 24,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
        alignSelf: 'flex-start',
    },
    indexBadgeText: {
        fontSize: 12,
        fontWeight: '700',
    },
    exerciseName: {
        fontSize: 16,
        fontWeight: '600',
        flex: 1,
    },
    badgesRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        flexWrap: 'wrap',
        gap: 8,
    },
    exerciseActions: {
        flexDirection: 'row',
        gap: 6,
    },
    actionButton: {
        padding: 7,
        borderRadius: 8,
        borderWidth: 1,
    },
    setsContainer: {
        marginTop: 14,
    },
    tableHeaderBorder: {
        borderBottomWidth: 1,
        paddingBottom: 6,
    },
    setRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    columnHeaderText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    setNumber: {
        width: 40,
        fontSize: 16,
        textAlign: 'center',
    },
    inputGroup: {
        flex: 1,
        marginHorizontal: 3,
        alignItems: 'center',
        justifyContent: 'center',
    },
    referenceText: {
        fontSize: 11,
        fontWeight: '700',
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    emptySetsContainer: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    emptySetsText: {
        fontSize: 14,
        fontStyle: 'italic',
    },
    addSetButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderStyle: 'dashed',
        marginTop: 8,
        gap: 6,
    },
    addSetText: {
        fontSize: 13,
        fontWeight: '600',
    },
    staleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    staleBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#92400e',
    },
});

export const areExerciseCardPropsEqual = (
    prevProps: ExerciseCardProps,
    nextProps: ExerciseCardProps
): boolean => {
    // 1. Primitive and UI state comparisons
    if (
        prevProps.index !== nextProps.index ||
        prevProps.isCollapsed !== nextProps.isCollapsed ||
        prevProps.isInputEditable !== nextProps.isInputEditable ||
        prevProps.isStructureEditable !== nextProps.isStructureEditable ||
        prevProps.mode !== nextProps.mode ||
        prevProps.navMode !== nextProps.navMode
    ) {
        return false;
    }

    // 2. Exercise basic attributes
    const prevEx = prevProps.exercise;
    const nextEx = nextProps.exercise;
    if (
        prevEx.id !== nextEx.id ||
        prevEx.titulo !== nextEx.titulo ||
        prevEx.tipo_peso !== nextEx.tipo_peso ||
        prevEx.routine_exercise_id !== nextEx.routine_exercise_id
    ) {
        return false;
    }

    // 3. Theme colors comparison
    if (
        prevProps.colors.surface !== nextProps.colors.surface ||
        prevProps.colors.border !== nextProps.colors.border ||
        prevProps.colors.primary !== nextProps.colors.primary ||
        prevProps.colors.text !== nextProps.colors.text ||
        prevProps.colors.textSecondary !== nextProps.colors.textSecondary
    ) {
        return false;
    }

    // 4. Previous workout metadata (stale warning, etc.)
    if (
        prevProps.previousWorkout?.isStale !== nextProps.previousWorkout?.isStale ||
        prevProps.previousWorkout?.days_diff !== nextProps.previousWorkout?.days_diff
    ) {
        return false;
    }

    // 5. Sets list comparison
    const prevSets = prevEx.sets || prevEx.series || [];
    const nextSets = nextEx.sets || nextEx.series || [];

    if (prevSets.length !== nextSets.length) {
        return false;
    }

    for (let i = 0; i < nextSets.length; i++) {
        const p = prevSets[i];
        const n = nextSets[i];
        if (
            p.id !== n.id ||
            p.numero_serie !== n.numero_serie ||
            p.peso_utilizado !== n.peso_utilizado ||
            p.repeticiones !== n.repeticiones ||
            p.rpe !== n.rpe ||
            p.descanso_segundos !== n.descanso_segundos ||
            p.tipo_serie !== n.tipo_serie ||
            Boolean(p.is_completed || p.completada) !== Boolean(n.is_completed || n.completada) ||
            Boolean(p.is_pr) !== Boolean(n.is_pr)
        ) {
            return false;
        }
    }

    // 6. Rest timer & lastCompletedSetId localization
    // Only invalidate if this exercise contains the set that was marked completed
    const prevHadCompleted = prevProps.lastCompletedSetId
        ? prevSets.some((s: any) => s.id === prevProps.lastCompletedSetId)
        : false;
    const nextHasCompleted = nextProps.lastCompletedSetId
        ? nextSets.some((s: any) => s.id === nextProps.lastCompletedSetId)
        : false;

    if (prevHadCompleted !== nextHasCompleted) {
        return false;
    }

    if (nextHasCompleted) {
        if (
            prevProps.lastCompletedSetId !== nextProps.lastCompletedSetId ||
            prevProps.restTimerVisible !== nextProps.restTimerVisible
        ) {
            return false;
        }
    }

    // 7. savedTimerSetIds localization
    for (const set of nextSets) {
        if (set.id) {
            const wasSaved = prevProps.savedTimerSetIds?.has(set.id);
            const isSaved = nextProps.savedTimerSetIds?.has(set.id);
            if (wasSaved !== isSaved) {
                return false;
            }
        }
    }

    if (prevProps.onOpenPlateCalculator !== nextProps.onOpenPlateCalculator) {
        return false;
    }

    return true;
};

export const ExerciseCard: React.FC<ExerciseCardProps> = React.memo(
    ExerciseCardComponent,
    areExerciseCardPropsEqual
);

export default ExerciseCard;

