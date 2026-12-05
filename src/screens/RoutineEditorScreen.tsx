import React, { useState, useEffect, useContext } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Modal,
    Alert,

} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import KeyboardAwareContainer from '../components/KeyboardAwareContainer';
import { useTheme } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { RoutineService } from '../services/RoutineService';
import { getContrastOnPrimary } from '../theme/colors';
import { formatRoutineMetadata } from '../components/calendar/RoutineSelectorDropdown';

interface WeeklyRoutine {
    id: string;
    nombre: string;
    objetivo?: string;
    activa: boolean;

    created_at?: string;
    [key: string]: any;
}

type RoutineEditorScreenProps = {
    navigation: any;
};

const RoutineEditorScreen: React.FC<RoutineEditorScreenProps> = ({ navigation }) => {
    const { t } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;
    const onPrimaryColor = getContrastOnPrimary(colors);
    const authContext = useContext(AuthContext);
    const userId = authContext?.user?.id;

    const [routines, setRoutines] = useState<WeeklyRoutine[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newRoutineName, setNewRoutineName] = useState('');
    const [newRoutineGoal, setNewRoutineGoal] = useState('');




    useEffect(() => {
        if (userId) {
            loadRoutines();
        }
    }, [userId]);

    const loadRoutines = async () => {
        if (!userId) return;
        setLoading(true);
        const { data } = await RoutineService.getAllWeeklyRoutines(userId);
        if (data) {
            setRoutines(data);
        }
        setLoading(false);
    };

    const handleCreateRoutine = async () => {
        if (!userId || !newRoutineName.trim()) return;

        const { data, error } = await RoutineService.createWeeklyRoutine({
            usuario_id: userId,
            nombre: newRoutineName.trim(),
            objetivo: newRoutineGoal.trim() || undefined,
            es_plantilla: true,
            activa: routines.filter(r => r.activa).length === 0,
        });

        if (!error && data) {
            setRoutines([data, ...routines]);
            setShowCreateModal(false);
            setNewRoutineName('');
            setNewRoutineGoal('');
        }
    };

    const handleSetActive = async (routine: WeeklyRoutine) => {
        if (routine.activa) return;

        // Deactivate all others and activate this one
        for (const r of routines) {
            if (r.activa) {
                await RoutineService.updateWeeklyRoutine(r.id, { activa: false });
            }
        }
        await RoutineService.updateWeeklyRoutine(routine.id, { activa: true });
        loadRoutines();
    };

    const handleDeleteRoutine = async (routineId: string) => {
        Alert.alert(
            t('routineEditor.deleteTitle', 'Eliminar Rutina'),
            t('routineEditor.deleteConfirm', '¿Estás seguro de que quieres eliminar esta rutina? Esta acción no se puede deshacer.'),
            [
                { text: t('common.cancel', 'Cancelar'), style: 'cancel' },
                {
                    text: t('common.delete', 'Eliminar'),
                    style: 'destructive',
                    onPress: async () => {
                        const routineToDelete = routines.find((r) => r.id === routineId);
                        const wasActive = !!routineToDelete?.activa;
                        const remainingRoutines = routines.filter((r) => r.id !== routineId);

                        const { error } = await RoutineService.deleteWeeklyRoutine(routineId);
                        if (!error) {
                            if (wasActive && remainingRoutines.length > 0) {
                                const nextActiveRoutine = remainingRoutines[0];
                                await RoutineService.updateWeeklyRoutine(nextActiveRoutine.id, { activa: true });
                            }
                            await loadRoutines();
                        }
                    },
                },
            ]
        );
    };



    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: 20,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        backButton: {
            marginRight: 16,
        },
        headerTitle: {
            fontSize: 22,
            fontWeight: 'bold',
            color: colors.text,
        },
        content: {
            flex: 1,
            padding: 20,
        },
        routineCard: {
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: colors.border,
        },
        routineCardActive: {
            borderColor: colors.primary,
            borderWidth: 2,
        },
        routineHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
        },
        routineName: {
            fontSize: 18,
            fontWeight: '600',
            color: colors.text,
            flex: 1,
        },
        activeBadge: {
            backgroundColor: colors.primary,
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderRadius: 12,
        },
        activeBadgeText: {
            color: onPrimaryColor,
            fontSize: 12,
            fontWeight: '600',
        },
        routineGoal: {
            fontSize: 14,
            color: colors.textSecondary,
            marginBottom: 8,
        },
        routineMeta: {
            fontSize: 12,
            color: colors.textSecondary,
            marginBottom: 12,
        },
        routineActions: {
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: 8,
        },
        actionButton: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 8,
            backgroundColor: colors.inputBackground,
        },
        actionButtonText: {
            marginLeft: 4,
            fontSize: 14,
            color: colors.text,
        },
        deleteButton: {
            backgroundColor: `${colors.statusError}20`,
        },
        emptyState: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 60,
        },
        emptyStateText: {
            fontSize: 18,
            color: colors.textSecondary,
            marginTop: 16,
            marginBottom: 24,
        },
        createButton: {
            backgroundColor: colors.primary,
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 12,
        },
        createButtonText: {
            color: onPrimaryColor,
            fontSize: 16,
            fontWeight: '600',
        },
        footerBar: {
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 16,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
        },
        footerCreateButton: {
            backgroundColor: colors.primary,
            borderRadius: 14,
            paddingVertical: 14,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
        },
        footerCreateButtonText: {
            color: onPrimaryColor,
            fontSize: 16,
            fontWeight: '700',
        },
        // Modal styles
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            padding: 24,
        },
        modalContent: {
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: 24,
        },
        modalTitle: {
            fontSize: 22,
            fontWeight: 'bold',
            color: colors.text,
            marginBottom: 24,
            textAlign: 'center',
        },
        inputGroup: {
            marginBottom: 20,
        },
        inputLabel: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.textSecondary,
            marginBottom: 8,
        },
        input: {
            backgroundColor: colors.inputBackground,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            fontSize: 16,
            color: colors.text,
        },
        modalButtons: {
            flexDirection: 'row',
            gap: 12,
            marginTop: 8,
        },
        modalButton: {
            flex: 1,
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: 'center',
        },
        cancelButton: {
            backgroundColor: colors.inputBackground,
        },
        cancelButtonText: {
            color: colors.text,
            fontSize: 16,
            fontWeight: '600',
        },
        confirmButton: {
            backgroundColor: colors.primary,
        },
        confirmButtonText: {
            color: onPrimaryColor,
            fontSize: 16,
            fontWeight: '600',
        },
    });

    return (
        <SafeAreaView style={styles.container} testID="routine-editor-screen">
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    testID="routine-editor-back-button"
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                >
                    <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('routineEditor.title', 'Mis Plantillas')}</Text>
            </View>

            <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 24 }}>
                {routines.length === 0 && !loading ? (
                    <View style={styles.emptyState}>
                        <MaterialIcons name="fitness-center" size={64} color={colors.textSecondary} />
                        <Text style={styles.emptyStateText}>{t('routineEditor.emptyState', 'No tienes plantillas creadas')}</Text>
                        <TouchableOpacity
                            style={styles.createButton}
                            onPress={() => setShowCreateModal(true)}
                        >
                            <Text style={styles.createButtonText}>{t('routineEditor.createFirst', 'Crear Primera Plantilla')}</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        {routines.map((routine, index) => (
                            <View
                                key={routine.id}
                                style={[styles.routineCard, routine.activa && styles.routineCardActive]}
                            >
                                <View style={styles.routineHeader}>
                                    <Text style={styles.routineName}>{routine.nombre}</Text>
                                    {routine.activa && (
                                        <View style={styles.activeBadge}>
                                            <Text style={styles.activeBadgeText}>{t('routineEditor.active', 'ACTIVA')}</Text>
                                        </View>
                                    )}
                                </View>

                                {routine.objetivo && (
                                    <Text style={styles.routineGoal}>{routine.objetivo}</Text>
                                )}

                                {formatRoutineMetadata({ ...routine, objetivo: undefined }) && (
                                    <Text
                                        style={styles.routineMeta}
                                        testID={`routine-editor-meta-${index}`}
                                    >
                                        {formatRoutineMetadata({ ...routine, objetivo: undefined })}
                                    </Text>
                                )}

                                <View style={styles.routineActions}>
                                    {!routine.activa && (
                                        <TouchableOpacity
                                            testID={`activate-routine-button-${index}`}
                                            style={styles.actionButton}
                                            onPress={() => handleSetActive(routine)}
                                        >
                                            <MaterialIcons name="check-circle-outline" size={18} color={colors.primary} />
                                            <Text style={[styles.actionButtonText, { color: colors.primary }]}>
                                                {t('routineEditor.activate', 'Activar')}
                                            </Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        testID={`edit-routine-button-${index}`}
                                        accessibilityLabel={index === 0 ? "edit-routine-detail-button" : undefined}
                                        style={styles.actionButton}
                                        onPress={() => navigation.navigate('RoutineDetail', { routineId: routine.id })}
                                    >
                                        {index === 0 && (
                                            <View
                                                testID="edit-routine-detail-button"
                                                pointerEvents="none"
                                                style={StyleSheet.absoluteFillObject}
                                            />
                                        )}
                                        <MaterialIcons name="edit" size={18} color={colors.text} />
                                        <Text style={styles.actionButtonText}>{t('common.edit', 'Editar')}</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        testID={`delete-routine-button-${index}`}
                                        style={[styles.actionButton, styles.deleteButton]}
                                        onPress={() => handleDeleteRoutine(routine.id)}
                                    >
                                        <MaterialIcons name="delete" size={18} color={colors.statusError} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </>
                )}
            </ScrollView>

            {/* Dedicated non-overlapping footer CTA (preserves create-routine-fab testID) */}
            {routines.length > 0 && (
                <View style={styles.footerBar} testID="routine-editor-footer">
                    <TouchableOpacity
                        testID="create-routine-fab"
                        style={styles.footerCreateButton}
                        onPress={() => setShowCreateModal(true)}
                    >
                        <MaterialIcons name="add" size={22} color={onPrimaryColor} />
                        <Text style={styles.footerCreateButtonText}>
                            {t('routineEditor.newRoutine', 'Nueva Plantilla')}
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Create Modal */}
            <Modal
                visible={showCreateModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCreateModal(false)}
            >
                <KeyboardAwareContainer
                    style={styles.modalOverlay}
                    contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
                    dismissOnClickOutside={false}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>{t('routineEditor.newRoutine', 'Nueva Plantilla')}</Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>{t('routineEditor.routineNameLabel', 'Nombre de la Plantilla')}</Text>
                            <TextInput
                                style={styles.input}
                                placeholder={t('routineEditor.routineNamePlaceholder', 'ej. Volumen 4 días')}
                                placeholderTextColor={colors.textSecondary}
                                value={newRoutineName}
                                onChangeText={setNewRoutineName}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>{t('routineEditor.routineGoalLabel', 'Objetivo (opcional)')}</Text>
                            <TextInput
                                style={styles.input}
                                placeholder={t('routineEditor.routineGoalPlaceholder', 'ej. Ganar masa muscular')}
                                placeholderTextColor={colors.textSecondary}
                                value={newRoutineGoal}
                                onChangeText={setNewRoutineGoal}
                            />
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setShowCreateModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>{t('common.cancel', 'Cancelar')}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.confirmButton]}
                                onPress={handleCreateRoutine}
                            >
                                <Text style={styles.confirmButtonText}>{t('common.create', 'Crear')}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAwareContainer>
            </Modal>


        </SafeAreaView>
    );
};

export default RoutineEditorScreen;
