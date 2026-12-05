import React, { useState, useContext, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Image,
    StyleSheet,
    Dimensions,
    ActivityIndicator,
    Modal,
} from 'react-native';
import {
    SafeAreaView,
} from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { useExerciseDetailController } from '../controllers/useExerciseDetailController';
import { PersonalRecordService } from '../services/PersonalRecordService';
import { ExerciseService } from '../services/ExerciseService';
import { LogService } from '../services/LogService';

const { width } = Dimensions.get('window');

import { extractYouTubeVideoId } from '../utils/youtubeUtils';
import { normalizeMuscleList } from '../utils/exerciseMuscleUtils';
import { ExerciseVideoModal } from '../components/exercises/ExerciseVideoModal';
import { CreateCustomExerciseModal } from '../components/CreateCustomExerciseModal';
import { PersonalNoteButton } from '../components/PersonalNoteButton';

type ExerciseDetailScreenProps = {
    route: any;
    navigation: any;
};

const ExerciseDetailScreen: React.FC<ExerciseDetailScreenProps> = ({ route, navigation }) => {
    const { t, i18n } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;
    const { exerciseId } = route.params || {};

    const { exercise, loading, refetch } = useExerciseDetailController(exerciseId);
    const authContext = useContext(AuthContext);
    const userId = authContext?.user?.id;
    const [currentSlide, setCurrentSlide] = useState(0);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [videoModalVisible, setVideoModalVisible] = useState(false);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [personalRecord, setPersonalRecord] = useState<any>(null);
    const [exerciseHistory, setExerciseHistory] = useState<any[]>([]);

    const confirmDelete = async () => {
        if (!exercise?.id) return;
        setDeleting(true);
        try {
            const { error } = await ExerciseService.deleteCustomExercise(exercise.id);
            if (error) {
                LogService.error('Error deleting custom exercise in detail:', error);
            } else {
                setDeleteModalVisible(false);
                navigation.goBack();
            }
        } catch (err) {
            LogService.error('Unexpected error in confirmDelete:', err);
        } finally {
            setDeleting(false);
        }
    };

    useEffect(() => {
        if (userId && exerciseId) {
            PersonalRecordService.getPersonalRecord(userId, exerciseId).then(({ data }) => {
                if (data) setPersonalRecord(data);
            });
            PersonalRecordService.getExerciseHistory(userId, exerciseId).then(({ data }) => {
                if (data) setExerciseHistory(data);
            });
        }
    }, [userId, exerciseId]);

    const styles = useMemo(
        () =>
            StyleSheet.create({
                container: { flex: 1, backgroundColor: colors.background },
                header: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 16,
                    paddingBottom: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                },
                backButton: { padding: 8, marginLeft: -8 },
                headerText: { flex: 1, fontSize: 18, fontWeight: 'bold', color: colors.text, textAlign: 'center' },
                scrollView: { flex: 1, padding: 16 },
                mediaContainer: {
                    borderRadius: 12,
                    overflow: 'hidden',
                    backgroundColor: '#000',
                    marginBottom: 8,
                    height: 220,
                },
                noVideoPlaceholder: {
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: 220,
                    backgroundColor: colors.surface,
                    width: '100%',
                },
                description: { fontSize: 16, color: colors.textSecondary, marginTop: 8, lineHeight: 24 },
                muscleTag: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor: `${colors.primary}15`,
                    borderWidth: 1,
                    borderColor: `${colors.primary}40`,
                },
                infoSection: { marginBottom: 20, backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: `${colors.border}60` },
                sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 10, letterSpacing: -0.2 },
                muscleTagText: { fontSize: 13, fontWeight: '600', color: colors.primary },
                paginationContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 8, marginBottom: 12 },
                paginationDot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 4 },
                youtubeButton: {
                    backgroundColor: '#FF0000',
                    paddingVertical: 12,
                    paddingHorizontal: 20,
                    borderRadius: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 20,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                    elevation: 2,
                },
                youtubeButtonText: { color: '#FFF', fontSize: 15, fontWeight: '700', marginLeft: 8 },
                prCard: {
                    borderRadius: 14,
                    padding: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                },
                prIconContainer: {
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    backgroundColor: `${colors.statusWarning || '#f59e0b'}20`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 14,
                },
                prWeight: {
                    fontSize: 20,
                    fontWeight: '800',
                    color: colors.text,
                },
                prDate: {
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2,
                    fontWeight: '500',
                },
                historyRow: {
                    flexDirection: 'row',
                    paddingVertical: 9,
                    borderBottomWidth: 1,
                    borderBottomColor: `${colors.border}50`,
                },
                historyCell: {
                    flex: 1,
                    fontSize: 13,
                    color: colors.text,
                    textAlign: 'center',
                    fontWeight: '500',
                },
                historyHeaderCell: {
                    flex: 1,
                    fontSize: 11,
                    fontWeight: '700',
                    color: colors.textSecondary,
                    textAlign: 'center',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                },
                sparklineContainer: {
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    marginTop: 8,
                },
                sparklineRow: {
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    height: 100,
                    paddingTop: 12,
                },
                sparklineCol: {
                    flex: 1,
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                },
                sparklineValText: {
                    fontSize: 11,
                    fontWeight: 'bold',
                    marginBottom: 4,
                },
                sparklineBarWrapper: {
                    width: 14,
                    flex: 1,
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                },
                sparklineBar: {
                    width: 12,
                    borderRadius: 6,
                },
                sparklineDateText: {
                    fontSize: 10,
                    marginTop: 6,
                },
            }),
        [colors]
    );

    if (loading) {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </SafeAreaView>
        );
    }

    if (!exercise) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                    </TouchableOpacity>
                </View>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: colors.textSecondary }}>{t('exerciseDetail.notFound', 'Ejercicio no encontrado')}</Text>
                </View>
            </SafeAreaView>
        );
    }

    const exerciseName = exercise.titulo || t('workout.exercise', 'Ejercicio');
    const primaryMuscleList = normalizeMuscleList(exercise.musculos_primarios);
    const secondaryMuscleList = normalizeMuscleList(exercise.musculos_secundarios);
    const instructions = exercise.descripcion || exercise.description || t('exerciseDetail.noInstructions', 'No hay instrucciones disponibles.');
    const videoId = extractYouTubeVideoId(exercise.video_url || exercise.url_video);
    const imageUrl = exercise.url_foto || exercise.url_imagen;

    const openVideoModal = () => {
        if (videoId) {
            setVideoModalVisible(true);
        }
    };

    return (
        <SafeAreaView style={styles.container} testID="exercise-detail-screen">
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} testID="exercise-detail-back-button">
                    <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerText} numberOfLines={1}>
                    {exerciseName}
                </Text>
                {Boolean(
                    exercise.es_propietario !== undefined
                        ? exercise.es_propietario
                        : (Boolean(exercise.is_custom) && !exercise.es_oficial)
                ) ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <TouchableOpacity
                            onPress={() => setEditModalVisible(true)}
                            style={{ padding: 6 }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            testID="edit-custom-exercise-button"
                        >
                            <MaterialIcons name="edit" size={24} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => setDeleteModalVisible(true)}
                            style={{ padding: 6, marginLeft: 4 }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            testID="delete-custom-exercise-button"
                        >
                            <MaterialIcons name="delete-outline" size={24} color={colors.error || '#ef4444'} />
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={{ width: 24 }} />
                )}
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Media Carousel */}
                <View style={{ marginBottom: 24 }}>
                    <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        style={styles.mediaContainer}
                        onScroll={(e) => {
                            const x = e.nativeEvent.contentOffset.x;
                            setCurrentSlide(x >= (width - 32) / 2 ? 1 : 0);
                        }}
                        scrollEventThrottle={16}
                        decelerationRate="fast"
                    >
                        {/* Image Slide */}
                        <View style={{ width: width - 32, height: 220, alignItems: 'center', justifyContent: 'center' }}>
                            {imageUrl ? (
                                <Reanimated.Image
                                    source={{ uri: imageUrl }}
                                    style={{ width: '100%', height: '100%' }}
                                    resizeMode="cover"
                                    sharedTransitionTag={`exercise-image-${exercise.id}`}
                                />
                            ) : (
                                <Reanimated.View
                                    style={styles.noVideoPlaceholder}
                                    sharedTransitionTag={`exercise-image-${exercise.id}`}
                                >
                                    <MaterialIcons name="image" size={48} color={colors.textSecondary} />
                                    <Text style={{ color: colors.textSecondary, marginTop: 8 }}>{t('exerciseDetail.noImage', 'Sin imagen')}</Text>
                                </Reanimated.View>
                            )}
                        </View>

                        {/* Video Slide Placeholder - Opens YouTube */}
                        <View style={{ width: width - 32, height: 220, alignItems: 'center', justifyContent: 'center' }}>
                            {videoId ? (
                                <TouchableOpacity
                                    style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
                                    onPress={openVideoModal}
                                    testID="exercise-detail-video-slide"
                                >
                                    <Image
                                        source={{ uri: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` }}
                                        style={{ width: '100%', height: '100%', position: 'absolute' }}
                                        resizeMode="cover"
                                    />
                                    <View
                                        style={{
                                            position: 'absolute',
                                            width: '100%',
                                            height: '100%',
                                            backgroundColor: 'rgba(0,0,0,0.4)',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <MaterialIcons name="play-circle-filled" size={64} color="#FFF" />
                                        <Text style={{ color: '#FFF', marginTop: 8, fontWeight: '600' }}>{t('exerciseDetail.viewOnYouTube', 'Ver en YouTube')}</Text>
                                    </View>
                                </TouchableOpacity>
                            ) : (
                                <View style={styles.noVideoPlaceholder}>
                                    <MaterialIcons name="videocam-off" size={48} color={colors.textSecondary} />
                                    <Text style={{ color: colors.textSecondary, marginTop: 8 }}>{t('exerciseDetail.noVideo', 'Sin video')}</Text>
                                </View>
                            )}
                        </View>
                    </ScrollView>

                    {/* Pagination Dots */}
                    <View style={styles.paginationContainer}>
                        <View style={[styles.paginationDot, { backgroundColor: currentSlide === 0 ? colors.primary : colors.border }]} />
                        <View style={[styles.paginationDot, { backgroundColor: currentSlide === 1 ? colors.primary : colors.border }]} />
                    </View>
                </View>

                {/* Muscle Groups */}
                <View style={styles.infoSection}>
                    <Text style={styles.sectionTitle}>{t('exerciseDetail.involvedMuscles', 'Músculos Involucrados')}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        {(primaryMuscleList.length > 0 ? primaryMuscleList : ['N/A']).map((muscle, idx) => (
                            <View
                                key={`primary-${muscle}-${idx}`}
                                style={styles.muscleTag}
                                testID={`primary-muscle-chip-${idx}`}
                            >
                                <MaterialIcons name="fitness-center" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                                <Text style={styles.muscleTagText}>{muscle}</Text>
                            </View>
                        ))}
                        {secondaryMuscleList.map((muscle, idx) => (
                            <View
                                key={`secondary-${muscle}-${idx}`}
                                style={[styles.muscleTag, { backgroundColor: colors.inputBackground, borderWidth: 0 }]}
                                testID={`secondary-muscle-chip-${idx}`}
                            >
                                <Text style={[styles.muscleTagText, { color: colors.textSecondary }]}>{muscle}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Technical / Personal Notes (PF-444) */}
                <View style={styles.infoSection} testID="exercise-detail-notes-section">
                    <Text style={styles.sectionTitle}>📝 {t('exerciseDetail.notes', 'Notas de Ejecución')}</Text>
                    <PersonalNoteButton exerciseId={exercise.id} />
                </View>

                {/* Instructions */}
                <View style={styles.infoSection}>
                    <Text style={styles.sectionTitle}>{t('exerciseDetail.instructions', 'Instrucciones')}</Text>
                    <Text style={styles.description}>{instructions}</Text>
                </View>

                {/* Inline Video Trigger Button */}
                {videoId && (
                    <TouchableOpacity
                        style={styles.youtubeButton}
                        onPress={openVideoModal}
                        testID="watch-video-button"
                    >
                        <MaterialIcons name="play-arrow" size={24} color="#FFF" />
                        <Text style={styles.youtubeButtonText}>{t('exerciseDetail.viewVideoOnYouTube', 'Ver Video en YouTube')}</Text>
                    </TouchableOpacity>
                )}

                {/* Personal Record */}
                {personalRecord && (
                    <View style={styles.infoSection}>
                        <Text style={styles.sectionTitle}>🏆 {t('exerciseDetail.personalRecord', 'Récord Personal')}</Text>
                        <View style={styles.prCard}>
                            <View style={styles.prIconContainer}>
                                <MaterialIcons name="emoji-events" size={26} color={colors.primary} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.prWeight}>
                                    {personalRecord.peso_maximo} kg × {personalRecord.repeticiones} reps
                                </Text>
                                <Text style={styles.prDate}>
                                    {new Date(personalRecord.fecha_dia).toLocaleDateString(i18n.language)}
                                </Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Mini-Gráfico de Evolución de Carga (PF-444) */}
                {exerciseHistory.length > 1 && (
                    <View style={styles.infoSection} testID="exercise-detail-sparkline-section">
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <Text style={styles.sectionTitle}>📈 {t('exerciseDetail.progression', 'Evolución de Cargas')}</Text>
                            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                                {t('exerciseDetail.lastSessions', 'Últimas 5 sesiones')}
                            </Text>
                        </View>
                        <View style={styles.sparklineContainer} testID="exercise-sparkline-container">
                            {(() => {
                                const last5 = exerciseHistory.slice(0, 5).reverse();
                                const maxWeight = Math.max(...last5.map((s) => s.peso_sesion || 0), 1);
                                const minWeight = Math.min(...last5.map((s) => s.peso_sesion || 0), 0);
                                const range = maxWeight - minWeight || 1;

                                return (
                                    <View style={styles.sparklineRow}>
                                        {last5.map((entry, idx) => {
                                            const weight = entry.peso_sesion || 0;
                                            const heightPct = Math.max(20, Math.min(100, Math.round(((weight - minWeight) / range) * 80 + 20)));
                                            const isLatest = idx === last5.length - 1;

                                            return (
                                                <View key={idx} style={styles.sparklineCol} testID={`sparkline-col-${idx}`}>
                                                    <Text style={[styles.sparklineValText, { color: isLatest ? colors.primary : colors.textSecondary }]}>
                                                        {weight}
                                                    </Text>
                                                    <View style={styles.sparklineBarWrapper}>
                                                        <View
                                                            style={[
                                                                styles.sparklineBar,
                                                                {
                                                                    height: `${heightPct}%`,
                                                                    backgroundColor: isLatest ? colors.primary : (colors.surfaceHighlight || colors.border),
                                                                },
                                                            ]}
                                                        />
                                                    </View>
                                                    <Text style={[styles.sparklineDateText, { color: colors.textSecondary }]}>
                                                        {new Date(entry.fecha_dia).toLocaleDateString(i18n.language, { day: 'numeric', month: 'numeric' })}
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                );
                            })()}
                        </View>
                    </View>
                )}

                {/* Exercise History */}
                {exerciseHistory.length > 0 && (
                    <View style={styles.infoSection}>
                        <Text style={styles.sectionTitle}>{t('exerciseDetail.sessionHistory', 'Historial de Sesiones')}</Text>
                        <View style={styles.historyRow}>
                            <Text style={styles.historyHeaderCell}>{t('exerciseDetail.tableDate', 'Fecha')}</Text>
                            <Text style={styles.historyHeaderCell}>{t('exerciseDetail.tableMaxWeight', 'Peso Máx')}</Text>
                            <Text style={styles.historyHeaderCell}>{t('exerciseDetail.tableReps', 'Reps')}</Text>
                            <Text style={styles.historyHeaderCell}>{t('exerciseDetail.tableVol', 'Vol.')}</Text>
                        </View>
                        {exerciseHistory.map((entry, i) => (
                            <View key={i} style={styles.historyRow}>
                                <Text style={styles.historyCell}>
                                    {new Date(entry.fecha_dia).toLocaleDateString(i18n.language)}
                                </Text>
                                <Text style={styles.historyCell}>{entry.peso_sesion} kg</Text>
                                <Text style={styles.historyCell}>{entry.reps_totales}</Text>
                                <Text style={styles.historyCell}>{entry.volumen_sesion}</Text>
                            </View>
                        ))}
                    </View>
                )}

                <View style={{ height: 40 }} />
            </ScrollView>

            <CreateCustomExerciseModal
                visible={editModalVisible}
                initialExercise={exercise}
                onClose={() => setEditModalVisible(false)}
                onSuccess={() => {
                    setEditModalVisible(false);
                    refetch();
                }}
            />

            <ExerciseVideoModal
                visible={videoModalVisible}
                videoId={videoId}
                onClose={() => setVideoModalVisible(false)}
            />

            {/* Modal de confirmación de borrado */}
            <Modal
                visible={deleteModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setDeleteModalVisible(false)}
                testID="delete-custom-exercise-modal"
            >
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
                    <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 24, width: '100%', maxWidth: 360, elevation: 5 }}>
                        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: `${colors.error || '#ef4444'}20`, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 16 }}>
                            <MaterialIcons name="delete-outline" size={28} color={colors.error || '#ef4444'} />
                        </View>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 8 }}>
                            {t('customExercise.deleteTitle', 'Eliminar Ejercicio')}
                        </Text>
                        <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 24 }}>
                            {t('customExercise.deleteConfirmMessage', '¿Estás seguro de que deseas eliminar este ejercicio? Esta acción lo retirará del catálogo.')}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <TouchableOpacity
                                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }}
                                onPress={() => setDeleteModalVisible(false)}
                                disabled={deleting}
                                testID="delete-custom-exercise-cancel-button"
                            >
                                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>{t('common.cancel', 'Cancelar')}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: colors.error || '#ef4444', alignItems: 'center' }}
                                onPress={confirmDelete}
                                disabled={deleting}
                                testID="delete-custom-exercise-confirm-button"
                            >
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>{t('common.delete', 'Eliminar')}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

export default ExerciseDetailScreen;
