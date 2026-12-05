import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { WeeklyRoutine } from './calendarTypes';

export const formatRoutineMetadata = (routine: WeeklyRoutine): string | null => {
    const parts: string[] = [];
    if (typeof routine.objetivo === 'string' && routine.objetivo.trim().length > 0) {
        parts.push(routine.objetivo.trim());
    }
    if (routine.activa) {
        parts.push('Activa');
    } else {
        const rawDate = routine.updated_at || routine.created_at;
        if (typeof rawDate === 'string' && rawDate.length >= 10) {
            const parsed = new Date(rawDate);
            if (!Number.isNaN(parsed.getTime())) {
                const day = String(parsed.getDate()).padStart(2, '0');
                const month = String(parsed.getMonth() + 1).padStart(2, '0');
                const year = String(parsed.getFullYear()).slice(-2);
                parts.push(`${day}/${month}/${year}`);
            }
        }
    }
    return parts.length > 0 ? parts.join(' · ') : null;
};

export interface RoutineSelectorDropdownProps {
    selectedRoutine: WeeklyRoutine | null;
    routines: WeeklyRoutine[];
    showRoutineSelector: boolean;
    dropdownHeight: Animated.Value;
    colors: any;
    placeholderText?: string;
    onToggle: () => void;
    onSelectRoutine: (routine: WeeklyRoutine) => void;
    onActivateRoutine: (routineId: string) => void;
}

export const RoutineSelectorDropdown: React.FC<RoutineSelectorDropdownProps> = ({
    selectedRoutine,
    routines,
    showRoutineSelector,
    dropdownHeight,
    colors,
    placeholderText = 'Seleccionar Rutina',
    onToggle,
    onSelectRoutine,
    onActivateRoutine,
}) => {
    return (
        <View
            style={[
                styles.routineSelector,
                { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
        >
            <TouchableOpacity
                style={styles.routineSelectorButton}
                onPress={onToggle}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                testID="routine-selector-button"
            >
                <MaterialIcons name="fitness-center" size={24} color={colors.primary} />
                <Text style={[styles.routineSelectorText, { color: colors.text }]}>
                    {selectedRoutine?.nombre || placeholderText}
                </Text>
                <MaterialIcons
                    name={showRoutineSelector ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                    size={24}
                    color={colors.textSecondary}
                    style={styles.routineSelectorIcon}
                />
            </TouchableOpacity>

            <Animated.View
                style={[
                    styles.dropdownContainer,
                    { height: dropdownHeight, backgroundColor: colors.surface },
                ]}
            >
                <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                {routines.map((routine) => {
                    const metadata = formatRoutineMetadata(routine);
                    return (
                    <View
                        key={routine.id}
                        style={[styles.dropdownItem, { borderTopColor: colors.border }]}
                    >
                        <TouchableOpacity
                            style={{ flex: 1 }}
                            onPress={() => {
                                onSelectRoutine(routine);
                                onToggle();
                            }}
                            testID={`routine-item-${routine.id}`}
                        >
                            <Text
                                style={[
                                    styles.dropdownItemText,
                                    routine.activa
                                        ? { color: colors.text, fontWeight: '600' }
                                        : { color: colors.textSecondary },
                                ]}
                            >
                                {routine.nombre}
                            </Text>
                            {metadata ? (
                                <Text
                                    style={[styles.dropdownItemMeta, { color: colors.textSecondary }]}
                                    numberOfLines={1}
                                    testID={`routine-meta-${routine.id}`}
                                >
                                    {metadata}
                                </Text>
                            ) : null}
                        </TouchableOpacity>
                        {routine.activa ? (
                            <MaterialIcons
                                name="check-circle"
                                size={22}
                                color={colors.primary}
                                testID={`routine-active-check-${routine.id}`}
                            />
                        ) : (
                            <TouchableOpacity
                                onPress={() => onActivateRoutine(routine.id)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                testID={`routine-activate-button-${routine.id}`}
                            >
                                <MaterialIcons
                                    name="radio-button-unchecked"
                                    size={22}
                                    color={colors.textSecondary}
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                    );
                })}
                </ScrollView>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    routineSelector: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 20,
        borderWidth: 1,
    },
    routineSelectorButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
    },
    routineSelectorText: {
        fontSize: 18,
        fontWeight: '600',
        flex: 1,
        marginLeft: 8,
    },
    routineSelectorIcon: {
        marginLeft: 8,
    },
    dropdownContainer: {
        overflow: 'hidden',
    },
    dropdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
    },
    dropdownItemText: {
        fontSize: 16,
    },
    dropdownItemMeta: {
        fontSize: 12,
        marginTop: 2,
    },
});
