import React, { useContext, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getContrastOnPrimary } from '../theme/colors';
import { useProgressController } from '../controllers/useProgressController';
import FatigueLevelCard from '../components/FatigueLevelCard';
import { SessionTimeline } from '../components/history/SessionTimeline';
import { getStartOfWeek, getEndOfWeek, parseDateKeyAsLocalDate } from '../utils/dateUtils';

type WeeklyProgressScreenProps = { navigation: any };

const WeeklyProgressScreen: React.FC<WeeklyProgressScreenProps> = ({ navigation }) => {
    const { t, i18n } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;
    const authContext = useContext(AuthContext);
    const user = authContext?.user;
    const {
        weeklyStats,
        lastCompletedDate,
        loading,
        fetchWeeklyProgress,
        fetchWeeklyProgressByDate,
        fetchLastCompletedDate,
    } = useProgressController(user?.id) as any;

    const [selectedWeekDate, setSelectedWeekDate] = useState<Date>(() => new Date());

    const { isCurrentWeek, weekLabel } = useMemo(() => {
        const start = getStartOfWeek(selectedWeekDate);
        const end = getEndOfWeek(selectedWeekDate);
        const currentStart = getStartOfWeek(new Date());
        const fmt = (d: Date) =>
            `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        return {
            isCurrentWeek: start.getTime() === currentStart.getTime(),
            weekLabel: `${fmt(start)} - ${fmt(end)}`,
        };
    }, [selectedWeekDate]);

    useEffect(() => {
        if (typeof fetchWeeklyProgressByDate === 'function') {
            fetchWeeklyProgressByDate(selectedWeekDate);
        } else {
            fetchWeeklyProgress();
        }
    }, [fetchWeeklyProgressByDate, fetchWeeklyProgress, selectedWeekDate]);

    useEffect(() => {
        if (typeof fetchLastCompletedDate === 'function') {
            fetchLastCompletedDate();
        }
    }, [fetchLastCompletedDate]);

    const handlePrevWeek = () => {
        setSelectedWeekDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() - 7);
            return next;
        });
    };

    const handleNextWeek = () => {
        if (isCurrentWeek) return;
        setSelectedWeekDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() + 7);
            return next;
        });
    };

    const handleGoToRoutine = () => {
        const parent = navigation.getParent?.();
        if (parent) {
            parent.navigate('Semana');
        } else {
            navigation.navigate('Semana');
        }
    };

    const handleJumpToLastSession = () => {
        if (lastCompletedDate) {
            setSelectedWeekDate(parseDateKeyAsLocalDate(lastCompletedDate));
        }
    };

    const processWeeklyData = () => {
        if (!weeklyStats) return [];
        const isEn = i18n.language?.startsWith('en');
        const days = isEn ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'] : ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
        return days.map((day, index) => {
            const dayWorkouts = weeklyStats.filter((w: any) => {
                if (w.fecha_dia) {
                    return parseDateKeyAsLocalDate(w.fecha_dia).getDay() === index;
                }
                return new Date(w.hora_fin).getDay() === index;
            });
            return {
                day,
                workouts: dayWorkouts.length,
                duration: dayWorkouts.reduce((acc: number, w: any) => {
                    if (w.hora_inicio && w.hora_fin) {
                        const duration = (new Date(w.hora_fin).getTime() - new Date(w.hora_inicio).getTime()) / 1000 / 60;
                        return acc + Math.round(duration);
                    }
                    return acc;
                }, 0),
            };
        });
    };

    const weekData = processWeeklyData();
    const totalWorkouts = weeklyStats?.length || 0;
    const totalDuration = weekData.reduce((acc, d) => acc + d.duration, 0);
    const maxDuration = Math.max(...weekData.map((d) => d.duration), 1);

    const styles = useMemo(() => StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
        backButton: { padding: 8, marginLeft: -8 },
        headerText: { fontSize: 18, fontWeight: '600', color: colors.text },
        weekSelector: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.surface,
            marginHorizontal: 16,
            marginTop: 12,
            marginBottom: 8,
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
        weekLabelWrap: { alignItems: 'center' },
        weekTagText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', textTransform: 'uppercase' },
        weekDateText: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2 },
        loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
        emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
        emptyStateTitle: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginTop: 24, marginBottom: 12, textAlign: 'center' },
        emptyStateText: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 24 },
        primaryCta: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            paddingVertical: 12,
            paddingHorizontal: 20,
            borderRadius: 12,
            gap: 8,
            marginBottom: 12,
        },
        primaryCtaText: { fontSize: 15, fontWeight: '700', color: getContrastOnPrimary(colors) },
        secondaryCta: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: 11,
            paddingHorizontal: 18,
            borderRadius: 12,
            gap: 8,
        },
        secondaryCtaText: { fontSize: 14, fontWeight: '600', color: colors.text },
        scrollView: { flex: 1, padding: 16 },
        summaryCard: { flexDirection: 'row', padding: 20, borderRadius: 16, backgroundColor: colors.surface, marginBottom: 24 },
        summaryItem: { flex: 1, alignItems: 'center' },
        summaryDivider: { width: 1, backgroundColor: colors.border, marginHorizontal: 16 },
        summaryValue: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginTop: 8 },
        summaryLabel: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
        section: { marginBottom: 24 },
        sectionTitle: { fontSize: 16, fontWeight: 'bold', color: colors.textSecondary, marginBottom: 16 },
        chartContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 200, paddingHorizontal: 8 },
        barContainer: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
        barWrapper: { width: '100%', height: 160, justifyContent: 'flex-end', alignItems: 'center', marginBottom: 8 },
        bar: { width: '70%', borderRadius: 4, minHeight: 4 },
        dayLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
    }), [colors]);

    return (
        <SafeAreaView style={styles.container} testID="weekly-progress-screen">
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} testID="weekly-progress-back-button">
                    <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerText}>{t('progress.weeklyProgress', 'Progreso Semanal')}</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.weekSelector} testID="weekly-progress-selector">
                <TouchableOpacity
                    style={styles.weekNavButton}
                    onPress={handlePrevWeek}
                    testID="weekly-progress-prev-week"
                >
                    <MaterialIcons name="chevron-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <View style={styles.weekLabelWrap}>
                    <Text style={styles.weekTagText}>
                        {isCurrentWeek ? t('progress.thisWeek', 'Esta semana') : t('progress.hypertrophyWeek', 'Semana')}
                    </Text>
                    <Text style={styles.weekDateText} testID="weekly-progress-week-label">
                        {weekLabel}
                    </Text>
                </View>
                <TouchableOpacity
                    style={[styles.weekNavButton, isCurrentWeek && styles.weekNavButtonDisabled]}
                    onPress={handleNextWeek}
                    disabled={isCurrentWeek}
                    testID="weekly-progress-next-week"
                >
                    <MaterialIcons
                        name="chevron-right"
                        size={24}
                        color={isCurrentWeek ? colors.textSecondary : colors.text}
                    />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : totalWorkouts === 0 ? (
                <View style={styles.emptyState} testID="weekly-progress-empty-state">
                    <MaterialIcons name="trending-up" size={64} color={colors.textSecondary} />
                    <Text style={styles.emptyStateTitle}>{t('progress.startWeekStrong', '¡Empieza tu semana fuerte!')}</Text>
                    <Text style={styles.emptyStateText}>{t('progress.trainThisWeek', 'Entrena esta semana y verás tu progreso reflejado aquí')}</Text>
                    <TouchableOpacity
                        testID="weekly-progress-go-to-routine-cta"
                        style={styles.primaryCta}
                        onPress={handleGoToRoutine}
                    >
                        <MaterialIcons name="fitness-center" size={18} color={getContrastOnPrimary(colors)} />
                        <Text style={styles.primaryCtaText}>{t('progress.goToRoutine', 'Ir a mi rutina')}</Text>
                    </TouchableOpacity>
                    {lastCompletedDate && (
                        <TouchableOpacity
                            testID="weekly-progress-jump-last-session"
                            style={styles.secondaryCta}
                            onPress={handleJumpToLastSession}
                        >
                            <MaterialIcons name="history" size={18} color={colors.primary} />
                            <Text style={styles.secondaryCtaText}>{t('progress.viewLastSession', 'Ver última sesión')}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            ) : (
                <ScrollView style={styles.scrollView}>
                    <View style={styles.summaryCard} testID="weekly-progress-summary-card">
                        <View style={styles.summaryItem}>
                            <MaterialIcons name="fitness-center" size={24} color={colors.primary} />
                            <Text style={styles.summaryValue}>{totalWorkouts}</Text>
                            <Text style={styles.summaryLabel}>{t('progress.totalWorkouts', 'Entrenamientos')}</Text>
                        </View>
                        <View style={styles.summaryDivider} />
                        <View style={styles.summaryItem}>
                            <MaterialIcons name="timer" size={24} color={colors.primary} />
                            <Text style={styles.summaryValue}>{totalDuration}</Text>
                            <Text style={styles.summaryLabel}>{t('progress.totalDurationMinutes', 'Minutos Totales')}</Text>
                        </View>
                    </View>

                    {/* Weekly Fatigue & RPE Level Card */}
                    <FatigueLevelCard userId={user?.id} />

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{t('progress.durationByDay', 'Duración por Día')}</Text>
                        <View style={styles.chartContainer} testID="weekly-progress-chart-container">
                            {weekData.map((data, index) => (
                                <View key={index} style={styles.barContainer}>
                                    <View style={styles.barWrapper}>
                                        <View style={[styles.bar, { height: data.duration > 0 ? `${(data.duration / maxDuration) * 100}%` : 4, backgroundColor: data.duration > 0 ? colors.primary : colors.border }]} />
                                    </View>
                                    <Text style={styles.dayLabel}>{data.day}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{t('progress.sessionHistory', 'Historial de sesiones')}</Text>
                        <SessionTimeline
                            sessions={weeklyStats || []}
                        />
                    </View>
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

export default WeeklyProgressScreen;
