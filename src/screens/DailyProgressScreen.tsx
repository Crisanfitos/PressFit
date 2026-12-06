import React, { useContext, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getContrastOnPrimary } from '../theme/colors';
import { useProgressController } from '../controllers/useProgressController';
import { formatLocalDateKey, parseDateKeyAsLocalDate } from '../utils/dateUtils';

type DailyProgressScreenProps = { navigation: any };

const DailyProgressScreen: React.FC<DailyProgressScreenProps> = ({ navigation }) => {
    const { t, i18n } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;
    const authContext = useContext(AuthContext);
    const user = authContext?.user;
    const {
        dailyStats,
        lastCompletedDate,
        loading,
        fetchDailyProgress,
        fetchLastCompletedDate,
    } = useProgressController(user?.id) as any;

    const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

    const { isToday, dateLabel } = useMemo(() => {
        const selectedKey = formatLocalDateKey(selectedDate);
        const todayKey = formatLocalDateKey(new Date());
        const locale = i18n.language?.startsWith('en') ? 'en-US' : 'es-ES';
        return {
            isToday: selectedKey === todayKey,
            dateLabel: selectedDate.toLocaleDateString(locale, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
            }),
        };
    }, [selectedDate, i18n.language]);

    useEffect(() => {
        fetchDailyProgress(selectedDate);
    }, [fetchDailyProgress, selectedDate]);

    useEffect(() => {
        if (typeof fetchLastCompletedDate === 'function') {
            fetchLastCompletedDate();
        }
    }, [fetchLastCompletedDate]);

    const handlePrevDay = () => {
        setSelectedDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() - 1);
            return next;
        });
    };

    const handleNextDay = () => {
        if (isToday) return;
        setSelectedDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() + 1);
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
            setSelectedDate(parseDateKeyAsLocalDate(lastCompletedDate));
        }
    };

    const styles = useMemo(() => StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
        backButton: { padding: 8, marginLeft: -8 },
        headerText: { fontSize: 18, fontWeight: '600', color: colors.text },
        daySelector: {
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
        dayNavButton: { padding: 6, borderRadius: 8, backgroundColor: `${colors.primary}15` },
        dayNavButtonDisabled: { opacity: 0.3 },
        dayLabelWrap: { alignItems: 'center' },
        dayTagText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', textTransform: 'uppercase' },
        dayDateText: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2, textTransform: 'capitalize' },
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
        statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
        statCard: { width: '47%', padding: 16, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center' },
        statValue: { fontSize: 28, fontWeight: 'bold', color: colors.text, marginTop: 8 },
        statLabel: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
    }), [colors]);

    return (
        <SafeAreaView style={styles.container} testID="daily-progress-screen">
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} testID="daily-progress-back-button">
                    <MaterialIcons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerText}>{t('progress.dailyProgress', 'Progreso Diario')}</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.daySelector} testID="daily-progress-selector">
                <TouchableOpacity
                    style={styles.dayNavButton}
                    onPress={handlePrevDay}
                    testID="daily-progress-prev-day"
                >
                    <MaterialIcons name="chevron-left" size={24} color={colors.text} />
                </TouchableOpacity>
                <View style={styles.dayLabelWrap}>
                    <Text style={styles.dayTagText}>
                        {isToday ? t('calendar.today', 'Hoy') : t('progress.selectedDay', 'Día')}
                    </Text>
                    <Text style={styles.dayDateText} testID="daily-progress-date-label">
                        {dateLabel}
                    </Text>
                </View>
                <TouchableOpacity
                    style={[styles.dayNavButton, isToday && styles.dayNavButtonDisabled]}
                    onPress={handleNextDay}
                    disabled={isToday}
                    testID="daily-progress-next-day"
                >
                    <MaterialIcons
                        name="chevron-right"
                        size={24}
                        color={isToday ? colors.textSecondary : colors.text}
                    />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : !dailyStats ? (
                <View style={styles.emptyState} testID="daily-progress-empty-state">
                    <MaterialIcons name="today" size={64} color={colors.textSecondary} />
                    <Text style={styles.emptyStateTitle}>
                        {isToday
                            ? t('progress.noWorkoutsToday', 'Sin entrenamientos hoy')
                            : t('progress.noWorkoutsOnDate', 'Sin entrenamientos este día')}
                    </Text>
                    <Text style={styles.emptyStateText}>{t('progress.completeWorkoutPrompt', 'Completa un entrenamiento para ver tu progreso del día')}</Text>
                    <TouchableOpacity
                        testID="daily-progress-go-to-routine-cta"
                        style={styles.primaryCta}
                        onPress={handleGoToRoutine}
                    >
                        <MaterialIcons name="fitness-center" size={18} color={getContrastOnPrimary(colors)} />
                        <Text style={styles.primaryCtaText}>{t('progress.goToRoutine', 'Ir a mi rutina')}</Text>
                    </TouchableOpacity>
                    {lastCompletedDate && (
                        <TouchableOpacity
                            testID="daily-progress-jump-last-session"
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
                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <MaterialIcons name="fitness-center" size={28} color={colors.primary} />
                            <Text style={styles.statValue}>{dailyStats.exercises}</Text>
                            <Text style={styles.statLabel}>{t('workout.exercises', 'Ejercicios')}</Text>
                        </View>
                        <View style={styles.statCard}>
                            <MaterialIcons name="repeat" size={28} color={colors.primary} />
                            <Text style={styles.statValue}>{dailyStats.sets}</Text>
                            <Text style={styles.statLabel}>{t('workout.sets', 'Series')}</Text>
                        </View>
                        <View style={styles.statCard}>
                            <MaterialIcons name="timer" size={28} color={colors.primary} />
                            <Text style={styles.statValue}>{dailyStats.duration}</Text>
                            <Text style={styles.statLabel}>{t('workout.totalMinutes', 'Minutos')}</Text>
                        </View>
                        <View style={styles.statCard}>
                            <MaterialIcons name="speed" size={28} color={colors.primary} />
                            <Text style={styles.statValue}>{dailyStats.totalWeight}</Text>
                            <Text style={styles.statLabel}>{t('workout.totalWeight', 'Kg Totales')}</Text>
                        </View>
                    </View>
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

export default DailyProgressScreen;
