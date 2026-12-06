import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';
import { getContrastOnPrimary } from '../../theme/colors';
import { WorkoutStats } from './types';

interface WorkoutDayActionButtonProps {
    isToday?: boolean;
    hasContent: boolean;
    workoutStats: WorkoutStats | null;
    activeWorkout: any;
    isPendingPreviousWorkout?: boolean;
    isPastUnloggedDay?: boolean;
    onPress: () => void;
}

export const WorkoutDayActionButton: React.FC<WorkoutDayActionButtonProps> = ({
    isToday,
    hasContent,
    workoutStats,
    activeWorkout,
    isPendingPreviousWorkout = false,
    isPastUnloggedDay = false,
    onPress,
}) => {
    const { t } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;

    if ((!isToday && !isPendingPreviousWorkout && !isPastUnloggedDay) || !hasContent) {
        return null;
    }

    const styles = StyleSheet.create({
        bottomButton: {
            margin: 20,
            borderRadius: 16,
            overflow: 'hidden',
        },
        buttonGradient: {
            paddingVertical: 18,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
        },
        buttonText: {
            fontSize: 17,
            fontWeight: '700',
            color: getContrastOnPrimary(colors),
            marginLeft: 8,
        },
    });

    const getIconName = () => {
        if (isPendingPreviousWorkout) return 'done-all';
        if (workoutStats?.isCompleted) return 'edit';
        if (activeWorkout) return 'play-arrow';
        if (isPastUnloggedDay) return 'history';
        return 'play-circle-filled';
    };

    const getButtonLabel = () => {
        if (isPendingPreviousWorkout) {
            return t('workout.manualFinishButton', 'Finalizar Rutina Pendiente');
        }
        if (workoutStats?.isCompleted) {
            return t('workout.viewWorkout', 'Ver / Editar Entrenamiento');
        }
        if (activeWorkout) {
            return t('workout.continueWorkout', 'Continuar Entrenamiento');
        }
        if (isPastUnloggedDay) {
            return t('workout.logPastWorkout', 'Registrar entrenamiento pasado');
        }
        return t('workout.startWorkout', 'Empezar Entrenamiento');
    };

    return (
        <TouchableOpacity
            style={styles.bottomButton}
            onPress={onPress}
            testID={isPendingPreviousWorkout ? 'manual-finish-workout-button' : 'start-workout-button'}
            accessibilityLabel={isPendingPreviousWorkout ? 'manual-finish-workout-button' : 'start-workout-action-button'}
        >
            {!isPendingPreviousWorkout && (
                <View
                    testID="start-workout-action-button"
                    pointerEvents="none"
                    style={StyleSheet.absoluteFillObject}
                />
            )}
            <LinearGradient
                colors={
                    isPendingPreviousWorkout
                        ? [colors.statusWarning || '#f59e0b', colors.primary]
                        : [colors.primary, colors.primaryContainer || colors.primary]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
            >
                <MaterialIcons
                    name={getIconName()}
                    size={24}
                    color={getContrastOnPrimary(colors)}
                />
                <Text style={styles.buttonText}>{getButtonLabel()}</Text>
            </LinearGradient>
        </TouchableOpacity>
    );
};
