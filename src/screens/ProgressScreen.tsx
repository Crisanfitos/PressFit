import React, { useState, useContext, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { getContrastOnPrimary } from '../theme/colors';
import { AuthContext } from '../context/AuthContext';
import { useProgressController } from '../controllers/useProgressController';
import { PRGlowCard } from '../components/history/PRGlowCard';
import { WeeklyLoadChart } from '../components/history/WeeklyLoadChart';
import {
    findLatestPRSet,
    buildDailyLoad,
    filterSessionsByTimeframe,
    type Timeframe,
} from '../utils/progressHighlights';
import { ShareService } from '../services/ShareService';
import { LogService } from '../services/LogService';

const TIMEFRAME_STORAGE_KEY = '@pressfit:progress_timeframe';

type ProgressScreenProps = {
    navigation: any;
};

interface ProgressItem {
    icon: keyof typeof MaterialIcons.glyphMap;
    title: string;
    subtitle: string;
    screen: string;
}

const ProgressScreen: React.FC<ProgressScreenProps> = ({ navigation }) => {
    const { t } = useTranslation();
    const { theme } = useTheme();
    const { colors } = theme;
    const authContext = useContext(AuthContext);
    const user = authContext?.user;
    const { weeklyStats, completedSessions, fetchWeeklyProgress, fetchCompletedSessions, loading } =
        useProgressController(user?.id) as any;

    const [timeframe, setTimeframe] = useState<Timeframe>('1M');

    useEffect(() => {
        if (typeof fetchCompletedSessions === 'function') {
            fetchCompletedSessions();
        } else {
            fetchWeeklyProgress();
        }
    }, [fetchCompletedSessions, fetchWeeklyProgress]);

    useEffect(() => {
        AsyncStorage.getItem(TIMEFRAME_STORAGE_KEY)
            .then((saved) => {
                if (saved && ['1M', '3M', '6M', '1Y', 'ALL'].includes(saved)) {
                    setTimeframe(saved as Timeframe);
                }
            })
            .catch(() => {});
    }, []);

    const handleSelectTimeframe = (tf: Timeframe) => {
        setTimeframe(tf);
        AsyncStorage.setItem(TIMEFRAME_STORAGE_KEY, tf).catch(() => {});
    };

    const sourceSessions = completedSessions ?? weeklyStats;

    const filteredSessions = useMemo(() => {
        return filterSessionsByTimeframe(sourceSessions, timeframe);
    }, [sourceSessions, timeframe]);

    const latestPR = useMemo(() => findLatestPRSet(filteredSessions), [filteredSessions]);
    const dailyLoad = useMemo(() => buildDailyLoad(filteredSessions), [filteredSessions]);

    const handleSharePR = async () => {
        if (!latestPR) return;
        try {
            await ShareService.share({
                title: t('progress.sharePRTitle', 'Nuevo récord personal en PressFit'),
                message: t(
                    'progress.sharePRMessage',
                    `¡Nuevo récord! ${latestPR.exerciseName}: ${latestPR.weight} kg × ${latestPR.reps} reps 💪`
                ),
            });
        } catch (error) {
            LogService.error('Error sharing PR achievement:', error);
        }
    };

    const progressItems: (ProgressItem & { testID: string })[] = [
        { icon: 'calendar-view-month', title: t('progress.monthly'), subtitle: t('progress.monthlySubtitle'), screen: 'MonthlyProgress', testID: 'progress-item-monthly' },
        { icon: 'date-range', title: t('progress.weekly'), subtitle: t('progress.weeklySubtitle'), screen: 'WeeklyProgress', testID: 'progress-item-weekly' },
        { icon: 'today', title: t('progress.daily'), subtitle: t('progress.dailySubtitle'), screen: 'DailyProgress', testID: 'progress-item-daily' },
        { icon: 'accessibility-new', title: t('progress.physical', 'Cambio Físico'), subtitle: t('progress.physicalSubtitle', 'Peso corporal y galería de fotos'), screen: 'PhysicalProgress', testID: 'progress-item-physical' },
        { icon: 'fitness-center', title: t('progress.exercise'), subtitle: t('progress.exerciseSubtitle'), screen: 'ExerciseTracking', testID: 'progress-item-exercise' },
        { icon: 'bar-chart', title: t('progress.hypertrophy', 'Volumen de Hipertrofia'), subtitle: t('progress.hypertrophySubtitle', 'Series efectivas semanales vs MEV / MAV / MRV'), screen: 'HypertrophyVolume', testID: 'progress-item-hypertrophy' },
    ];

    const styles = useMemo(
        () =>
            StyleSheet.create({
                container: { flex: 1, backgroundColor: colors.background },
                header: {
                    paddingHorizontal: 16,
                    paddingTop: 12,
                    paddingBottom: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                },
                headerText: { fontSize: 20, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 10 },
                timeframeRow: {
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 8,
                },
                timeframeChip: {
                    paddingVertical: 6,
                    paddingHorizontal: 14,
                    borderRadius: 20,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                },
                timeframeChipActive: {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                },
                timeframeText: {
                    fontSize: 12,
                    fontWeight: '700',
                },
                timeframeTextActive: {
                    color: getContrastOnPrimary(colors),
                },
                scrollView: { padding: 16 },
                progressItem: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 16,
                    marginBottom: 16,
                },
                itemContent: {
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 16,
                    marginRight: 12,
                },
                textContent: {
                    flex: 1,
                    justifyContent: 'center',
                },
                iconContainer: {
                    height: 48,
                    width: 48,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 24,
                    backgroundColor: `${colors.primary}20`,
                },
                itemTitle: { fontSize: 18, fontWeight: 'bold', color: colors.text },
                itemSubtitle: { fontSize: 14, color: colors.textSecondary },
                emptyTimeframeCard: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: 14,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    marginBottom: 16,
                    gap: 12,
                },
                emptyTimeframeTextCol: {
                    flex: 1,
                },
                emptyTimeframeTitle: {
                    fontSize: 14,
                    fontWeight: '700',
                    color: colors.text,
                },
                emptyTimeframeSubtitle: {
                    fontSize: 12,
                    color: colors.textSecondary,
                    marginTop: 2,
                },
                emptyTimeframeButton: {
                    paddingVertical: 7,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: colors.primary,
                },
                emptyTimeframeButtonText: {
                    fontSize: 12,
                    fontWeight: '700',
                    color: getContrastOnPrimary(colors),
                },
            }),
        [colors]
    );

    return (
        <SafeAreaView style={styles.container} testID="progress-screen">
            <View style={styles.header}>
                <Text style={styles.headerText}>{t('progress.title')}</Text>
                <View style={styles.timeframeRow} testID="progress-timeframe-selector">
                    {(['1M', '3M', '6M', '1Y', 'ALL'] as Timeframe[]).map((tf) => {
                        const active = timeframe === tf;
                        return (
                            <TouchableOpacity
                                key={tf}
                                testID={`progress-timeframe-${tf}`}
                                style={[styles.timeframeChip, active && styles.timeframeChipActive]}
                                onPress={() => handleSelectTimeframe(tf)}
                            >
                                <Text
                                    style={[
                                        styles.timeframeText,
                                        active ? styles.timeframeTextActive : { color: colors.textSecondary },
                                    ]}
                                >
                                    {tf === 'ALL' ? t('common.all', 'Todo') : tf}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            <ScrollView style={styles.scrollView}>
                {latestPR && <PRGlowCard pr={latestPR} onPressShare={handleSharePR} />}
                {(filteredSessions?.length || 0) > 0 && <WeeklyLoadChart bars={dailyLoad} />}
                {!loading && (filteredSessions?.length || 0) === 0 && (
                    <View style={styles.emptyTimeframeCard} testID="progress-timeframe-empty-card">
                        <View style={styles.emptyTimeframeTextCol}>
                            <Text style={styles.emptyTimeframeTitle}>
                                {t('progress.noSessionsInTimeframe', {
                                    timeframe: timeframe === 'ALL' ? t('common.all', 'Todo') : timeframe,
                                    defaultValue: `Sin sesiones en el período ${timeframe === 'ALL' ? 'Todo' : timeframe}`,
                                })}
                            </Text>
                            <Text style={styles.emptyTimeframeSubtitle}>
                                {t('progress.tryBroaderTimeframe', 'Prueba ampliar el rango temporal o registra un entrenamiento.')}
                            </Text>
                        </View>
                        {timeframe !== 'ALL' && (
                            <TouchableOpacity
                                testID="progress-timeframe-expand-all"
                                style={styles.emptyTimeframeButton}
                                onPress={() => handleSelectTimeframe('ALL')}
                            >
                                <Text style={styles.emptyTimeframeButtonText}>
                                    {t('progress.viewAllHistory', 'Ver todo')}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
                {progressItems.map((item, index) => (
                    <TouchableOpacity
                        key={index}
                        testID={item.testID}
                        style={styles.progressItem}
                        onPress={() => navigation.navigate(item.screen)}
                    >
                        <View style={styles.itemContent}>
                            <View style={styles.iconContainer}>
                                <MaterialIcons name={item.icon} size={28} color={colors.primary} />
                            </View>
                            <View style={styles.textContent}>
                                <Text style={styles.itemTitle}>{item.title}</Text>
                                <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
                            </View>
                        </View>
                        <MaterialIcons name="arrow-forward-ios" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
};

export default ProgressScreen;
