import React, { useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { AlertContext } from '../context/AlertContext';
import { useTheme } from '../context/ThemeContext';
import { getContrastOnPrimary } from '../theme/colors';
import { AnalyticsService } from '../services/AnalyticsService';
import { HistoryService } from '../services/HistoryService';
import { LogService } from '../services/LogService';
import { RoutineService } from '../services/RoutineService';
import { ExerciseService } from '../services/ExerciseService';
import { RoutineRebalanceService } from '../services/RoutineRebalanceService';
import { MuscleVolumeBar } from '../components/analytics/MuscleVolumeBar';
import { ScienceCoachCallout } from '../components/analytics/ScienceCoachCallout';
import { RoutineRebalanceModal } from '../components/analytics/RoutineRebalanceModal';
import { buildScienceRecommendation } from '../utils/scienceRecommendation';
import {
    buildRoutineRebalancePlan,
    extractTemplateDays,
    RebalancePlan,
} from '../utils/routineRebalancePlanner';
import { WeeklyRoutine } from '../types/models';
import {
    formatLocalDateKey,
    getStartOfWeek,
    getEndOfWeek,
    parseDateKeyAsLocalDate,
} from '../utils/dateUtils';
import {
    assessMuscleHypertrophy,
    normalizeMuscleKey,
} from '../utils/hypertrophyLandmarks';
import { EffectiveSetsSummary } from '../utils/analyticsUtils';

type HypertrophyVolumeScreenProps = {
    navigation: any;
};

export const HypertrophyVolumeScreen: React.FC<HypertrophyVolumeScreenProps> = ({
    navigation,
}) => {
    const { t } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;
    const authContext = useContext(AuthContext);
    const alertContext = useContext(AlertContext);
    const user = authContext?.user;

    const [referenceDate, setReferenceDate] = useState<Date>(new Date());
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);
    const [summary, setSummary] = useState<EffectiveSetsSummary | null>(null);
    const [showLegend, setShowLegend] = useState<boolean>(false);
    const [lastRecordedDate, setLastRecordedDate] = useState<string | null>(null);
    const [rebalanceVisible, setRebalanceVisible] = useState<boolean>(false);
    const [rebalanceLoading, setRebalanceLoading] = useState<boolean>(false);
    const [rebalanceSaving, setRebalanceSaving] = useState<boolean>(false);
    const [rebalancePlan, setRebalancePlan] = useState<RebalancePlan | null>(null);
    const [activeRoutineRef, setActiveRoutineRef] = useState<WeeklyRoutine | null>(null);

    // Compute week date boundaries
    const { startOfWeek, endOfWeek, startDateStr, endDateStr, isCurrentWeek, weekLabel } =
        useMemo(() => {
            const start = getStartOfWeek(referenceDate);
            const end = getEndOfWeek(referenceDate);
            const currentStart = getStartOfWeek(new Date());

            const isCurrent = start.getTime() === currentStart.getTime();

            const startDay = String(start.getDate()).padStart(2, '0');
            const startMonth = String(start.getMonth() + 1).padStart(2, '0');
            const endDay = String(end.getDate()).padStart(2, '0');
            const endMonth = String(end.getMonth() + 1).padStart(2, '0');

            const label = `${startDay}/${startMonth} - ${endDay}/${endMonth}`;

            return {
                startOfWeek: start,
                endOfWeek: end,
                startDateStr: formatLocalDateKey(start),
                endDateStr: formatLocalDateKey(end),
                isCurrentWeek: isCurrent,
                weekLabel: label,
            };
        }, [referenceDate]);

    const fetchVolumeData = useCallback(async () => {
        if (!user?.id) {
            setLoading(false);
            return;
        }

        try {
            const response = await AnalyticsService.getEffectiveSetsByMuscleGroup(
                user.id,
                {
                    startDate: startDateStr,
                    endDate: endDateStr,
                    secondaryWeight: 0.5,
                }
            );

            if (response.data) {
                setSummary(response.data);
            } else {
                setSummary({
                    totalSeriesEfectivas: 0,
                    porGrupoMuscular: {},
                    distribucion: [],
                });
            }
        } catch (error) {
            LogService.error('Error fetching hypertrophy volume:', error);
            setSummary({
                totalSeriesEfectivas: 0,
                porGrupoMuscular: {},
                distribucion: [],
            });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user?.id, startDateStr, endDateStr]);

    useEffect(() => {
        setLoading(true);
        fetchVolumeData();
    }, [fetchVolumeData]);

    useEffect(() => {
        if (!user?.id || typeof HistoryService.getLastCompletedWorkoutDate !== 'function') return;
        HistoryService.getLastCompletedWorkoutDate(user.id)
            .then((res) => {
                if (res?.data) setLastRecordedDate(res.data);
            })
            .catch(() => {});
    }, [user?.id]);

    const handleGoToRoutine = useCallback(() => {
        const parent = navigation.getParent?.();
        if (parent) {
            parent.navigate('Semana');
        } else {
            navigation.navigate('Semana');
        }
    }, [navigation]);

    const handleJumpToLastWeek = useCallback(() => {
        if (lastRecordedDate) {
            setReferenceDate(parseDateKeyAsLocalDate(lastRecordedDate));
        }
    }, [lastRecordedDate]);

    const handleRefresh = useCallback(() => {
        setRefreshing(true);
        fetchVolumeData();
    }, [fetchVolumeData]);

    const handlePrevWeek = () => {
        setReferenceDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() - 7);
            return next;
        });
    };

    const handleNextWeek = () => {
        if (isCurrentWeek) return;
        setReferenceDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() + 7);
            return next;
        });
    };

    // Calculate aggregated metrics across muscle assessments
    const { optimalCount, warningCount, overtrainingCount, recoveryCount } = useMemo(() => {
        if (!summary?.distribucion?.length) {
            return { optimalCount: 0, warningCount: 0, overtrainingCount: 0, recoveryCount: 0 };
        }

        let optimal = 0;
        let warning = 0;
        let overtraining = 0;
        let recovery = 0;

        for (const item of summary.distribucion) {
            const assessment = assessMuscleHypertrophy(
                item.grupo_muscular,
                item.series_efectivas
            );
            if (assessment.status === 'optimal') optimal++;
            else if (assessment.status === 'warning') warning++;
            else if (assessment.status === 'overtraining') overtraining++;
            else if (assessment.status === 'below_mv' || assessment.status === 'maintenance')
                recovery++;
        }

        return {
            optimalCount: optimal,
            warningCount: warning,
            overtrainingCount: overtraining,
            recoveryCount: recovery,
        };
    }, [summary]);

    const recommendation = useMemo(
        () => buildScienceRecommendation(summary?.distribucion),
        [summary]
    );

    const handleAdjustVolume = useCallback(async () => {
        if (!user?.id || !summary) {
            return;
        }

        setRebalanceVisible(true);
        setRebalanceLoading(true);
        setRebalancePlan(null);

        try {
            const routinesRes = await RoutineService.getUserRoutines(user.id);
            const active = routinesRes.data?.find((r) => r.activa);

            if (!active) {
                setActiveRoutineRef(null);
                setRebalancePlan(
                    buildRoutineRebalancePlan({
                        activeRoutine: null,
                        volumeSummary: summary,
                        catalogExercises: [],
                        referenceDate: new Date(),
                    })
                );
                return;
            }

            const [fullRes, exercisesRes] = await Promise.all([
                RoutineService.getWeeklyRoutineWithDays(active.id),
                ExerciseService.getExercises(),
            ]);

            const rawRoutine = fullRes.data || active;
            const fullRoutine: WeeklyRoutine = {
                ...rawRoutine,
                rutinas_diarias: extractTemplateDays(rawRoutine.rutinas_diarias),
            };
            setActiveRoutineRef(fullRoutine);

            const plan = buildRoutineRebalancePlan({
                activeRoutine: fullRoutine,
                volumeSummary: summary,
                catalogExercises: exercisesRes.data || [],
                referenceDate: new Date(),
            });
            setRebalancePlan(plan);
        } catch (err) {
            LogService.error('[HypertrophyVolumeScreen] Error building rebalance plan:', err);
            setRebalanceVisible(false);
            alertContext?.showToast?.({
                message: t(
                    'rebalance.loadError',
                    'No se pudo analizar tu rutina activa en este momento.'
                ),
                type: 'error',
            });
        } finally {
            setRebalanceLoading(false);
        }
    }, [user?.id, summary, alertContext, t]);

    const handleConfirmRebalance = useCallback(
        async (params: {
            plan: RebalancePlan;
            customName: string;
            activateImmediately: boolean;
        }) => {
            if (!user?.id || !activeRoutineRef) return;

            setRebalanceSaving(true);
            try {
                const res = await RoutineRebalanceService.cloneAndApplyRebalancePlan(
                    user.id,
                    activeRoutineRef,
                    params.plan,
                    {
                        customName: params.customName,
                        activateImmediately: params.activateImmediately,
                    }
                );

                if (res.error || !res.data) {
                    const errObj = res.error as { message?: string } | string | null;
                    const errorMessage =
                        typeof errObj === 'string'
                            ? errObj
                            : errObj?.message ||
                              t('rebalance.saveError', 'No se pudo guardar la rutina reequilibrada.');
                    alertContext?.showToast?.({
                        message: errorMessage,
                        type: 'error',
                    });
                    return;
                }

                setRebalanceVisible(false);
                alertContext?.showToast?.({
                    message: t('rebalance.successToast', {
                        name: res.data.nombre,
                        defaultValue: `Rutina "${res.data.nombre}" creada correctamente`,
                    }),
                    type: 'success',
                });
            } catch (err) {
                LogService.error('[HypertrophyVolumeScreen] Error saving rebalanced routine:', err);
                alertContext?.showToast?.({
                    message: t('rebalance.saveError', 'No se pudo guardar la rutina reequilibrada.'),
                    type: 'error',
                });
            } finally {
                setRebalanceSaving(false);
            }
        },
        [user?.id, activeRoutineRef, alertContext, t]
    );

    const styles = useMemo(
        () =>
            StyleSheet.create({
                container: {
                    flex: 1,
                    backgroundColor: colors.background,
                },
                header: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                },
                backButton: {
                    padding: 8,
                    marginLeft: -8,
                },
                headerTitle: {
                    fontSize: 18,
                    fontWeight: '700',
                    color: colors.text,
                },
                headerRight: {
                    width: 40,
                    alignItems: 'flex-end',
                },
                weekSelector: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: colors.surface,
                    marginHorizontal: 16,
                    marginTop: 16,
                    marginBottom: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                },
                weekNavButton: {
                    padding: 6,
                    borderRadius: 8,
                    backgroundColor: `${colors.primary}15`,
                },
                weekNavButtonDisabled: {
                    opacity: 0.3,
                },
                weekInfo: {
                    alignItems: 'center',
                },
                weekLabelText: {
                    fontSize: 12,
                    color: colors.textSecondary,
                    fontWeight: '500',
                    textTransform: 'uppercase',
                },
                weekDateText: {
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.text,
                    marginTop: 2,
                },
                summaryCard: {
                    backgroundColor: 'transparent',
                    marginHorizontal: 16,
                    marginBottom: 16,
                    borderWidth: 0,
                },
                summaryCardTitle: {
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.textSecondary,
                    marginBottom: 12,
                },
                summaryGrid: {
                    flexDirection: 'row',
                    justifyContent: 'space-around',
                    gap: 10,
                },
                bentoCard: {
                    flex: 1,
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                },
                bentoBadge: {
                    marginTop: 8,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 12,
                },
                bentoBadgeText: {
                    fontSize: 10,
                    fontWeight: '700',
                },
                summaryItem: {
                    alignItems: 'center',
                },
                summaryValue: {
                    fontSize: 22,
                    fontWeight: '800',
                    color: colors.text,
                },
                summaryLabel: {
                    fontSize: 11,
                    color: colors.textSecondary,
                    marginTop: 4,
                    textAlign: 'center',
                },
                legendToggle: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: colors.surface,
                    marginHorizontal: 16,
                    marginBottom: 16,
                    padding: 14,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                },
                legendToggleText: {
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.text,
                },
                legendOverlay: {
                    position: 'absolute',
                    top: 60,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.55)',
                    zIndex: 50,
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    justifyContent: 'flex-start',
                },
                legendOverlayDismiss: {
                    flex: 1,
                },
                legendContent: {
                    backgroundColor: colors.surface,
                    padding: 16,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.25,
                    shadowRadius: 12,
                    elevation: 10,
                },
                legendModalHeader: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                },
                legendModalTitle: {
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.text,
                    flex: 1,
                    marginRight: 8,
                },
                legendCloseButton: {
                    padding: 4,
                    borderRadius: 8,
                },
                legendRow: {
                    flexDirection: 'row',
                    marginBottom: 10,
                    alignItems: 'flex-start',
                },
                legendDot: {
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    marginTop: 4,
                    marginRight: 10,
                },
                legendTextContainer: {
                    flex: 1,
                },
                legendTerm: {
                    fontSize: 13,
                    fontWeight: '700',
                    color: colors.text,
                },
                legendDesc: {
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2,
                },
                scrollContent: {
                    paddingBottom: 32,
                },
                listSection: {
                    paddingHorizontal: 16,
                },
                emptyState: {
                    padding: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                },
                emptyTitle: {
                    fontSize: 18,
                    fontWeight: '700',
                    color: colors.text,
                    marginTop: 16,
                    marginBottom: 8,
                    textAlign: 'center',
                },
                emptySubtitle: {
                    fontSize: 14,
                    color: colors.textSecondary,
                    textAlign: 'center',
                    lineHeight: 20,
                    marginBottom: 20,
                },
                emptyPrimaryCta: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primary,
                    paddingVertical: 12,
                    paddingHorizontal: 18,
                    borderRadius: 12,
                    gap: 8,
                    marginBottom: 10,
                },
                emptyPrimaryCtaText: {
                    color: getContrastOnPrimary(colors),
                    fontSize: 14,
                    fontWeight: '700',
                },
                emptySecondaryCta: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    paddingVertical: 11,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    gap: 8,
                },
                emptySecondaryCtaText: {
                    color: colors.text,
                    fontSize: 14,
                    fontWeight: '600',
                },
                loadingContainer: {
                    padding: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                },
                rebalanceCtaButton: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primary,
                    marginHorizontal: 16,
                    marginBottom: 16,
                    paddingVertical: 13,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    gap: 8,
                },
                rebalanceCtaText: {
                    color: getContrastOnPrimary(colors),
                    fontSize: 14,
                    fontWeight: '700',
                },
            }),
        [colors, isCurrentWeek]
    );

    return (
        <SafeAreaView style={styles.container} testID="hypertrophy-volume-screen">
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    testID="hypertrophy-back-button"
                >
                    <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {t('progress.hypertrophy', 'Volumen de Hipertrofia')}
                </Text>
                <View style={styles.headerRight}>
                    <TouchableOpacity
                        onPress={() => setShowLegend((prev) => !prev)}
                        testID="hypertrophy-info-button"
                    >
                        <MaterialIcons
                            name={showLegend ? 'info' : 'info-outline'}
                            size={24}
                            color={colors.primary}
                        />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={colors.primary}
                    />
                }
            >
                {/* Week Selector */}
                <View style={styles.weekSelector} testID="hypertrophy-week-selector">
                    <TouchableOpacity
                        style={styles.weekNavButton}
                        onPress={handlePrevWeek}
                        testID="hypertrophy-prev-week"
                    >
                        <MaterialIcons name="chevron-left" size={24} color={colors.text} />
                    </TouchableOpacity>

                    <View style={styles.weekInfo}>
                        <Text style={styles.weekLabelText}>
                            {isCurrentWeek
                                ? t('calendar.today', 'Esta semana')
                                : t('progress.hypertrophyWeek', 'Semana')}
                        </Text>
                        <Text style={styles.weekDateText} testID="hypertrophy-week-label">
                            {weekLabel}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.weekNavButton, isCurrentWeek && styles.weekNavButtonDisabled]}
                        onPress={handleNextWeek}
                        disabled={isCurrentWeek}
                        testID="hypertrophy-next-week"
                    >
                        <MaterialIcons
                            name="chevron-right"
                            size={24}
                            color={isCurrentWeek ? colors.textSecondary : colors.text}
                        />
                    </TouchableOpacity>
                </View>

                {/* Summary Bento */}
                <View style={styles.summaryCard} testID="hypertrophy-summary-card">
                    <Text style={styles.summaryCardTitle}>
                        {t('progress.hypertrophyDashboard', 'Dashboard de Hipertrofia')}
                    </Text>
                    <View style={styles.summaryGrid}>
                        <View style={styles.bentoCard} testID="hypertrophy-bento-total">
                            <View style={styles.summaryItem} testID="hypertrophy-summary-total-sets">
                                <Text style={[styles.summaryValue, { fontVariant: ['tabular-nums'] }]}>
                                    {summary?.totalSeriesEfectivas ?? 0}
                                </Text>
                                <Text style={styles.summaryLabel}>
                                    {t('progress.hypertrophyTotalSets', 'Series Totales')}
                                </Text>
                            </View>
                            <View style={[styles.bentoBadge, { backgroundColor: `${colors.primary}1A` }]}>
                                <Text style={[styles.bentoBadgeText, { color: colors.primary }]}>
                                    {t('progress.hypertrophyEffectiveSets', 'Efectivas')}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.bentoCard} testID="hypertrophy-bento-optimal">
                            <View style={styles.summaryItem} testID="hypertrophy-summary-optimal-muscles">
                                <Text style={[styles.summaryValue, { color: '#10B981' }]}>
                                    {optimalCount}
                                </Text>
                                <Text style={styles.summaryLabel}>
                                    {t('progress.hypertrophyOptimalMuscles', 'Óptimos (MAV)')}
                                </Text>
                            </View>
                            <View style={[styles.bentoBadge, { backgroundColor: '#10B9811A' }]}>
                                <Text style={[styles.bentoBadgeText, { color: '#10B981' }]}>
                                    {t('progress.hypertrophyOptimalZone', 'Zona óptima')}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.bentoCard} testID="hypertrophy-bento-recovery">
                            <View style={styles.summaryItem} testID="hypertrophy-summary-fatigue">
                                <Text
                                    style={[
                                        styles.summaryValue,
                                        { color: overtrainingCount > 0 ? '#EF4444' : '#F59E0B' },
                                    ]}
                                >
                                    {recoveryCount + warningCount + overtrainingCount}
                                </Text>
                                <Text style={styles.summaryLabel}>
                                    {t('progress.hypertrophyHighFatigue', 'Cerca / > MRV')}
                                </Text>
                            </View>
                            <View style={[styles.bentoBadge, { backgroundColor: '#F59E0B1A' }]}>
                                <Text style={[styles.bentoBadgeText, { color: '#F59E0B' }]}>
                                    {t('progress.hypertrophyRecovery', 'Recuperación')}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Scientific Coach Callout & Rebalance CTA */}
                {!loading && summary && summary.distribucion.length > 0 && (
                    <>
                        <ScienceCoachCallout
                            title={recommendation.title}
                            message={recommendation.message}
                            ctaLabel={recommendation.ctaLabel}
                            titleKey={recommendation.titleKey}
                            messageKey={recommendation.messageKey}
                            messageParams={
                                recommendation.messageParams
                                    ? {
                                          ...recommendation.messageParams,
                                          ...(recommendation.messageParams.muscle
                                              ? {
                                                    muscle: t(
                                                        `muscleGroups.${normalizeMuscleKey(String(recommendation.messageParams.muscle))}`,
                                                        String(recommendation.messageParams.muscle)
                                                    ),
                                                }
                                              : {}),
                                          ...(recommendation.messageParams.optimalRef
                                              ? {
                                                    optimalRef: t(
                                                        `muscleGroups.${normalizeMuscleKey(String(recommendation.messageParams.optimalRef))}`,
                                                        String(recommendation.messageParams.optimalRef)
                                                    ),
                                                }
                                              : {}),
                                      }
                                    : undefined
                            }
                            ctaLabelKey={recommendation.ctaLabelKey}
                            onPressCta={handleAdjustVolume}
                        />
                        <TouchableOpacity
                            style={styles.rebalanceCtaButton}
                            onPress={handleAdjustVolume}
                            testID="hypertrophy-rebalance-button"
                        >
                            <MaterialIcons name="auto-fix-high" size={18} color={getContrastOnPrimary(colors)} />
                            <Text style={styles.rebalanceCtaText}>
                                {t('rebalance.openButton', 'Planificar ajuste de rutina activa')}
                            </Text>
                        </TouchableOpacity>
                    </>
                )}

                {/* Content / Muscle Bars */}
                {loading ? (
                    <View style={styles.loadingContainer} testID="hypertrophy-loading">
                        <ActivityIndicator size="large" color={colors.primary} />
                    </View>
                ) : !summary || summary.distribucion.length === 0 ? (
                    <View style={styles.emptyState} testID="hypertrophy-empty-state">
                        <MaterialIcons name="fitness-center" size={64} color={colors.textSecondary} />
                        <Text style={styles.emptyTitle}>
                            {t('progress.hypertrophyEmptyTitle', 'Sin registros esta semana')}
                        </Text>
                        <Text style={styles.emptySubtitle}>
                            {t(
                                'progress.hypertrophyEmptySubtitle',
                                'Completa entrenamientos para comparar tu volumen frente a los umbrales científicos de hipertrofia.'
                            )}
                        </Text>
                        {lastRecordedDate && (
                            <TouchableOpacity
                                testID="hypertrophy-jump-last-week"
                                style={styles.emptyPrimaryCta}
                                onPress={handleJumpToLastWeek}
                            >
                                <MaterialIcons name="history" size={18} color={getContrastOnPrimary(colors)} />
                                <Text style={styles.emptyPrimaryCtaText}>
                                    {t('progress.goToLastRecordedWeek', 'Ir a la última semana con registros')}
                                </Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            testID="hypertrophy-go-to-routine-cta"
                            style={lastRecordedDate ? styles.emptySecondaryCta : styles.emptyPrimaryCta}
                            onPress={handleGoToRoutine}
                        >
                            <MaterialIcons
                                name="fitness-center"
                                size={18}
                                color={lastRecordedDate ? colors.primary : getContrastOnPrimary(colors)}
                            />
                            <Text style={lastRecordedDate ? styles.emptySecondaryCtaText : styles.emptyPrimaryCtaText}>
                                {t('progress.goToRoutine', 'Ir a mi rutina')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.listSection} testID="hypertrophy-muscles-list">
                        {summary.distribucion.map((item) => (
                            <MuscleVolumeBar
                                key={item.grupo_muscular}
                                muscle={item.grupo_muscular}
                                effectiveSets={item.series_efectivas}
                            />
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Floating Scientific Legend Overlay (keeps header info button interactive) */}
            {showLegend && (
                <View style={styles.legendOverlay}>
                    <View style={styles.legendContent} testID="hypertrophy-legend-card">
                        <View style={styles.legendModalHeader}>
                            <Text style={styles.legendModalTitle}>
                                {t('progress.hypertrophyLegendTitle', 'Umbrales Científicos de Volumen (Israetel / RP)')}
                            </Text>
                            <TouchableOpacity
                                testID="hypertrophy-legend-close-button"
                                style={styles.legendCloseButton}
                                onPress={() => setShowLegend(false)}
                                accessibilityLabel={t('common.close', 'Cerrar')}
                            >
                                <MaterialIcons name="close" size={20} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.legendRow}>
                            <View style={[styles.legendDot, { backgroundColor: '#64748B' }]} />
                            <View style={styles.legendTextContainer}>
                                <Text style={styles.legendTerm}>
                                    {t('progress.hypertrophyMVTerm', 'MV - Volumen de Mantenimiento')}
                                </Text>
                                <Text style={styles.legendDesc}>
                                    {t('progress.hypertrophyMVDesc', 'Mínimo para mantener la masa muscular actual.')}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.legendRow}>
                            <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
                            <View style={styles.legendTextContainer}>
                                <Text style={styles.legendTerm}>
                                    {t('progress.hypertrophyMEVTerm', 'MEV - Volumen Mínimo Efectivo')}
                                </Text>
                                <Text style={styles.legendDesc}>
                                    {t('progress.hypertrophyMEVDesc', 'Volumen mínimo para inducir ganancias musculares.')}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.legendRow}>
                            <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                            <View style={styles.legendTextContainer}>
                                <Text style={styles.legendTerm}>
                                    {t('progress.hypertrophyMAVTerm', 'MAV - Volumen Máximo Adaptativo')}
                                </Text>
                                <Text style={styles.legendDesc}>
                                    {t('progress.hypertrophyMAVDesc', 'Rango óptimo para maximizar el crecimiento muscular.')}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.legendRow}>
                            <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                            <View style={styles.legendTextContainer}>
                                <Text style={styles.legendTerm}>
                                    {t('progress.hypertrophyMRVTerm', 'MRV - Volumen Máximo Recuperable')}
                                </Text>
                                <Text style={styles.legendDesc}>
                                    {t('progress.hypertrophyMRVDesc', 'Límite de recuperación. Superarlo produce sobreentrenamiento.')}
                                </Text>
                            </View>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.legendOverlayDismiss}
                        activeOpacity={1}
                        onPress={() => setShowLegend(false)}
                    />
                </View>
            )}

            <RoutineRebalanceModal
                visible={rebalanceVisible}
                plan={rebalancePlan}
                weekLabel={weekLabel}
                loading={rebalanceLoading}
                saving={rebalanceSaving}
                onClose={() => setRebalanceVisible(false)}
                onConfirm={handleConfirmRebalance}
            />
        </SafeAreaView>
    );
};

export default HypertrophyVolumeScreen;
