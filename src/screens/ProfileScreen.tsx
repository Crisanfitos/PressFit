import React, { useContext, useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, ActivityIndicator, Alert, Switch, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getContrastOnPrimary } from '../theme/colors';
import { useProfileController } from '../controllers/useProfileController';
import EditProfileModal from '../components/EditProfileModal';
import LogoutConfirmationModal from '../components/LogoutConfirmationModal';
import { AthleteHeroCard } from '../components/profile/AthleteHeroCard';
import { GymPreferencesCard } from '../components/profile/GymPreferencesCard';
import { HistoryService } from '../services/HistoryService';
import { HapticService } from '../services/HapticService';
import {
    loadGymPreferences,
    saveGymPreferences,
    DEFAULT_GYM_PREFERENCES,
    type GymPreferences,
} from '../utils/gymPreferences';
import i18n, { saveLanguagePreference } from '../i18n';
import {
    isTimerNotificationEnabled,
    setTimerNotificationEnabled,
    setupNotificationCategory,
} from '../services/TimerNotificationService';

type ProfileScreenProps = { navigation: any };

const ProfileScreen: React.FC<ProfileScreenProps> = ({ navigation }) => {
    const { t } = useTranslation();
    const authContext = useContext(AuthContext);
    const { signOut, user } = authContext || {};
    const { theme, themeMode, toggleTheme } = useTheme();
    const { colors } = theme;

    const { metrics, progressPhotos, loading, loadingPhotos, uploadingPhoto, updateProfilePhoto, updateMetrics } = useProfileController(user);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [sourceModalVisible, setSourceModalVisible] = useState(false);
    const [currentLang, setCurrentLang] = useState(i18n.language || 'es');
    const [timerNotifEnabled, setTimerNotifEnabled] = useState(true);
    const [gymPrefs, setGymPrefs] = useState<GymPreferences>(DEFAULT_GYM_PREFERENCES);
    const [monthSessions, setMonthSessions] = useState(0);
    const [monthMinutes, setMonthMinutes] = useState(0);

    useEffect(() => {
        loadGymPreferences().then(setGymPrefs);
    }, []);

    useEffect(() => {
        if (!user?.id) return;
        HistoryService.getMonthlyProgress(user.id).then(({ data }) => {
            const sessions = data || [];
            let minutes = 0;
            for (const s of sessions) {
                if (s.hora_inicio && s.hora_fin) {
                    const ms = new Date(s.hora_fin).getTime() - new Date(s.hora_inicio).getTime();
                    if (Number.isFinite(ms) && ms > 0) minutes += Math.round(ms / 60000);
                }
            }
            setMonthSessions(sessions.length);
            setMonthMinutes(minutes);
        });
    }, [user?.id]);

    const handleGymPrefsChange = (patch: Partial<GymPreferences>) => {
        setGymPrefs((prev) => {
            const next = { ...prev, ...patch };
            saveGymPreferences(next);
            if (typeof next.restVibration === 'boolean') {
                HapticService.setVibrationEnabled(next.restVibration);
            }
            return next;
        });
    };

    useEffect(() => {
        isTimerNotificationEnabled().then(setTimerNotifEnabled);
    }, []);

    const handleLanguageChange = async (lang: 'es' | 'en') => {
        setCurrentLang(lang);
        await saveLanguagePreference(lang);
        await setupNotificationCategory();
    };

    const handleTimerNotifToggle = async (val: boolean) => {
        setTimerNotifEnabled(val);
        await setTimerNotificationEnabled(val);
    };

    // Custom Alert State
    const [customAlert, setCustomAlert] = useState<{
        visible: boolean;
        type: 'success' | 'error' | 'warning';
        title: string;
        message: string;
        onConfirm: () => void;
        onCancel?: () => void;
    }>({
        visible: false,
        type: 'success',
        title: '',
        message: '',
        onConfirm: () => { }
    });

    const closeCustomAlert = () => setCustomAlert(prev => ({ ...prev, visible: false }));

    const [profilePhoto, setProfilePhoto] = useState<string | null>(user?.user_metadata?.custom_avatar_url || user?.user_metadata?.avatar_url || null);

    useEffect(() => {
        if (user?.user_metadata?.custom_avatar_url) {
            setProfilePhoto(user.user_metadata.custom_avatar_url);
        }
    }, [user]);

    const handlePhotoSelection = () => {
        setSourceModalVisible(true);
    };

    const pickFromGallery = async () => {
        setSourceModalVisible(false);
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets?.[0]?.uri) {
            try {
                const url = await updateProfilePhoto(result.assets[0].uri);
                if (url) setProfilePhoto(url);
                setCustomAlert({
                    visible: true,
                    type: 'success',
                    title: t('common.success', 'Éxito'),
                    message: t('common.photoUpdatedSuccess', 'Foto de perfil actualizada correctamente.'),
                    onConfirm: closeCustomAlert
                });
            } catch (error) {
                setCustomAlert({
                    visible: true,
                    type: 'error',
                    title: t('common.error', 'Error'),
                    message: t('common.photoUploadError', 'No se pudo subir la foto de perfil.'),
                    onConfirm: closeCustomAlert
                });
            }
        }
    };

    const pickFromCamera = async () => {
        setSourceModalVisible(false);
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            setCustomAlert({
                visible: true,
                type: 'error',
                title: t('common.permissionDenied', 'Permiso denegado'),
                message: t('common.cameraPermissionMsg', 'Se necesita acceso a la cámara para tomar una foto de perfil.'),
                onConfirm: closeCustomAlert
            });
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets?.[0]?.uri) {
            try {
                const url = await updateProfilePhoto(result.assets[0].uri);
                if (url) setProfilePhoto(url);
                setCustomAlert({
                    visible: true,
                    type: 'success',
                    title: t('common.success', 'Éxito'),
                    message: t('common.photoUpdatedSuccess', 'Foto de perfil actualizada correctamente.'),
                    onConfirm: closeCustomAlert
                });
            } catch (error) {
                setCustomAlert({
                    visible: true,
                    type: 'error',
                    title: t('common.error', 'Error'),
                    message: t('common.photoUploadError', 'No se pudo subir la foto de perfil.'),
                    onConfirm: closeCustomAlert
                });
            }
        }
    };

    const physicalData = [
        { label: t('profile.weight'), value: metrics?.peso ? `${metrics.peso} kg` : '--' },
        { label: t('profile.height'), value: metrics?.altura ? `${metrics.altura} cm` : '--' },
        { label: t('profile.bmi'), value: metrics?.imc ? Number(metrics.imc).toFixed(1) : '--' },
        { label: t('profile.bodyFat'), value: metrics?.grasa_corporal ? `${metrics.grasa_corporal}%` : '--', isEstimated: true },
    ];

    const styles = useMemo(() => StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
        header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
        headerText: { fontSize: 18, fontWeight: 'bold', color: colors.text },
        scrollView: { paddingHorizontal: 14, paddingTop: 12 },
        profileInfo: { alignItems: 'center', gap: 8, marginBottom: 16 },
        avatarContainer: { position: 'relative' },
        avatar: { height: 96, width: 96, borderRadius: 48, backgroundColor: colors.surface },
        cameraIconContainer: { position: 'absolute', bottom: 0, right: 0, backgroundColor: colors.primary, borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.background },
        userName: { fontSize: 24, fontWeight: 'bold', color: colors.text },
        userEmail: { fontSize: 14, color: colors.textSecondary },
        card: {
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 10,
        },
        cardHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
        },
        cardActionsRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
        },
        shortcutChip: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
        },
        shortcutChipText: {
            fontSize: 12,
            fontWeight: '600',
            color: colors.primary,
        },
        cardTitle: {
            fontSize: 15,
            fontWeight: '700',
            color: colors.text,
            marginBottom: 8,
        },
        dataGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
        dataCard: { width: '48%', borderRadius: 12, backgroundColor: colors.background, padding: 10, borderWidth: 1, borderColor: colors.border },
        dataLabel: { fontSize: 12, color: colors.textSecondary },
        dataValue: { fontSize: 18, fontWeight: 'bold', color: colors.text, marginTop: 2 },
        estimatedText: { fontSize: 10, color: '#f59e0b', marginTop: 2 },
        settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
        settingTextContainer: { flex: 1 },
        settingLabel: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
        settingDescription: { fontSize: 13, color: colors.textSecondary },
        photosContainer: { flexDirection: 'row', gap: 8, marginBottom: 10 },
        photoWrapper: { width: '23%', aspectRatio: 1, borderRadius: 8, overflow: 'hidden' },
        progressPhoto: { width: '100%', height: '100%' },
        viewProgressButton: { width: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, padding: 12, flexDirection: 'row', gap: 8 },
        viewProgressButtonText: { fontWeight: 'bold', color: colors.primary },
        logoutSection: { marginTop: 8, marginBottom: 16 },
        logoutButton: {
            width: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 12,
            backgroundColor: colors.statusErrorBg || colors.errorContainer || 'rgba(239, 68, 68, 0.12)',
            borderWidth: 1,
            borderColor: colors.error || colors.statusError || '#ef4444',
            padding: 14,
            flexDirection: 'row',
            gap: 8,
        },
        logoutButtonText: { fontWeight: 'bold', color: colors.error || colors.statusError || '#ef4444' },
        noPhotosText: { color: colors.textSecondary, fontSize: 14, textAlign: 'center', paddingVertical: 10, flex: 1 },
    }), [colors]);

    return (
        <SafeAreaView style={styles.container} testID="profile-screen">
            <View style={styles.header}>
                <Text style={styles.headerText}>{t('navigation.profile')}</Text>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 24 }}>
                    <AthleteHeroCard
                        displayName={user?.user_metadata?.full_name || user?.email || 'Usuario'}
                        email={user?.email}
                        photoUri={profilePhoto}
                        primaryMetricValue={String(monthSessions)}
                        primaryMetricLabel={t('profile.monthWorkouts', 'Entrenos (mes)')}
                        secondaryMetricValue={`${monthMinutes}`}
                        secondaryMetricLabel={t('profile.monthMinutes', 'Minutos (mes)')}
                        onPressAvatar={handlePhotoSelection}
                        avatarActionIcon={
                            uploadingPhoto ? (
                                <ActivityIndicator size="small" color={getContrastOnPrimary(colors)} />
                            ) : (
                                <MaterialIcons name="camera-alt" size={13} color={getContrastOnPrimary(colors)} />
                            )
                        }
                    />

                    <View style={styles.card} testID="profile-physical-data-card">
                        <View style={styles.cardHeader}>
                            <Text style={[styles.cardTitle, { marginBottom: 0 }]}>{t('profile.physicalData')}</Text>
                            <View style={styles.cardActionsRow}>
                                <TouchableOpacity
                                    testID="profile-physical-progress-shortcut"
                                    style={styles.shortcutChip}
                                    onPress={() => navigation.navigate('PhysicalProgress')}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <MaterialIcons name="photo-library" size={14} color={colors.primary} />
                                    <Text style={styles.shortcutChipText}>
                                        {t('profile.viewEvolution', 'Ver evolución')}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity testID="edit-profile-button" onPress={() => setShowEditModal(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                    <MaterialIcons name="edit" size={20} color={colors.primary} />
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={styles.dataGrid}>
                            {physicalData.map((item, index) => (
                                <View key={index} style={styles.dataCard}>
                                    <Text style={styles.dataLabel}>{item.label}</Text>
                                    <Text style={styles.dataValue}>{item.value}</Text>
                                    {item.isEstimated && <Text style={styles.estimatedText}>{t('profile.estimated')}</Text>}
                                </View>
                            ))}
                        </View>
                    </View>

                    <GymPreferencesCard
                        prefs={gymPrefs}
                        onChange={handleGymPrefsChange}
                        onOpenPlates={() => navigation.navigate('PlateSettings')}
                    />

                    <View style={styles.card} testID="profile-appearance-card">
                        <Text style={styles.cardTitle}>{t('profile.appearanceSettings')}</Text>
                        <View style={styles.settingRow}>
                            <MaterialIcons name={themeMode === 'dark' ? 'dark-mode' : 'light-mode'} size={24} color={colors.textSecondary} />
                            <View style={styles.settingTextContainer}>
                                <Text style={styles.settingLabel}>{t('profile.darkMode')}</Text>
                                <Text style={styles.settingDescription} testID="theme-toggle-status">
                                    {themeMode === 'dark' ? t('profile.activated') : t('profile.deactivated')}
                                </Text>
                            </View>
                            <Switch
                                testID="theme-toggle-switch"
                                value={themeMode === 'dark'}
                                onValueChange={toggleTheme}
                                trackColor={{ false: colors.border, true: `${colors.primary}50` }}
                                thumbColor={themeMode === 'dark' ? colors.primary : colors.textSecondary}
                            />
                        </View>
                        <View style={[styles.settingRow, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }]}>
                            <MaterialIcons name="language" size={24} color={colors.textSecondary} />
                            <View style={styles.settingTextContainer}>
                                <Text style={styles.settingLabel}>{t('profile.language')}</Text>
                                <Text style={styles.settingDescription} testID="language-status">{currentLang === 'es' ? 'Español' : 'English'}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', gap: 6 }}>
                                <TouchableOpacity
                                    testID="language-select-es"
                                    onPress={() => handleLanguageChange('es')}
                                    style={{
                                        paddingHorizontal: 12,
                                        paddingVertical: 6,
                                        borderRadius: 8,
                                        backgroundColor: currentLang === 'es' ? colors.primary : colors.background,
                                        borderWidth: 1,
                                        borderColor: colors.border,
                                    }}
                                >
                                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: currentLang === 'es' ? getContrastOnPrimary(colors) : colors.text }}>ES</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    testID="language-select-en"
                                    onPress={() => handleLanguageChange('en')}
                                    style={{
                                        paddingHorizontal: 12,
                                        paddingVertical: 6,
                                        borderRadius: 8,
                                        backgroundColor: currentLang === 'en' ? colors.primary : colors.background,
                                        borderWidth: 1,
                                        borderColor: colors.border,
                                    }}
                                >
                                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: currentLang === 'en' ? getContrastOnPrimary(colors) : colors.text }}>EN</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={[styles.settingRow, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }]}>
                            <MaterialIcons name="notifications-active" size={24} color={colors.textSecondary} />
                            <View style={styles.settingTextContainer}>
                                <Text style={styles.settingLabel}>{t('timer.notification.preferenceLabel', 'Notificación de descanso')}</Text>
                                <Text style={styles.settingDescription} testID="timer-notification-toggle-status">
                                    {timerNotifEnabled ? t('profile.activated', 'Activado') : t('profile.deactivated', 'Desactivado')}
                                </Text>
                            </View>
                            <Switch
                                testID="timer-notification-toggle-switch"
                                value={timerNotifEnabled}
                                onValueChange={handleTimerNotifToggle}
                                trackColor={{ false: colors.border, true: `${colors.primary}50` }}
                                thumbColor={timerNotifEnabled ? colors.primary : colors.textSecondary}
                            />
                        </View>
                    </View>

                    <View style={styles.card} testID="profile-data-management-card">
                        <Text style={styles.cardTitle}>{t('dataManagement.title', 'Gestión de Datos')}</Text>
                        <TouchableOpacity
                            style={styles.settingRow}
                            onPress={() => navigation.navigate('DataManagement')}
                            testID="open-data-management-button"
                        >
                            <MaterialIcons name="storage" size={24} color={colors.primary} />
                            <View style={styles.settingTextContainer}>
                                <Text style={styles.settingLabel}>
                                    {t('dataManagement.exportImportLabel', 'Copias de Seguridad y Exportación')}
                                </Text>
                                <Text style={styles.settingDescription}>
                                    {t(
                                        'dataManagement.exportImportDesc',
                                        'Exportar CSV, copias de seguridad JSON y purga de caché'
                                    )}
                                </Text>
                            </View>
                            <MaterialIcons name="chevron-right" size={24} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.card} testID="profile-progress-photos-card">
                        <Text style={styles.cardTitle}>{t('profile.progressPhotos')}</Text>
                        <View style={styles.photosContainer}>
                            {loadingPhotos ? (
                                <Text style={styles.noPhotosText}>{t('profile.loadingPhotos', 'Cargando fotos...')}</Text>
                            ) : progressPhotos.length > 0 ? (
                                progressPhotos.slice(0, 4).map((photo, index) => (
                                    <View key={index} style={styles.photoWrapper}>
                                        <Image source={{ uri: photo.url_foto }} style={styles.progressPhoto} />
                                    </View>
                                ))
                            ) : (
                                <Text style={styles.noPhotosText}>{t('profile.noPhotosYet', 'No hay fotos de progreso aún')}</Text>
                            )}
                        </View>
                        <TouchableOpacity style={styles.viewProgressButton} onPress={() => navigation.navigate('PhysicalProgress')} testID="view-physical-progress-button">
                            <MaterialIcons name="photo-library" size={24} color={colors.primary} />
                            <Text style={styles.viewProgressButtonText}>{t('profile.viewPhysicalProgress')}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.logoutSection}>
                        <TouchableOpacity
                            style={styles.logoutButton}
                            onPress={() => setShowLogoutModal(true)}
                            testID="logout-button"
                        >
                            <MaterialIcons name="logout" size={24} color={colors.error || colors.statusError || '#ef4444'} />
                            <Text style={styles.logoutButtonText}>{t('auth.logout')}</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            )}

            <EditProfileModal
                visible={showEditModal}
                onClose={() => setShowEditModal(false)}
                currentMetrics={metrics}
                onSave={async (data) => {
                    await updateMetrics({
                        ...data,
                        bodyFatPercentage: data.bodyFatPercentage ?? undefined
                    });
                    setCustomAlert({
                        visible: true,
                        type: 'success',
                        title: 'Éxito',
                        message: 'Datos actualizados correctamente.',
                        onConfirm: closeCustomAlert
                    });
                }}
            />

            {/* Source Selection Modal (Camera vs Gallery) */}
            <Modal visible={sourceModalVisible} transparent animationType="fade" onRequestClose={() => setSourceModalVisible(false)} testID="profile-avatar-source-modal">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 }}>
                    <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 24, borderWidth: 1, borderColor: colors.border, maxWidth: 350, alignSelf: 'center', width: '100%' }}>
                        <Text testID="profile-avatar-source-title" style={{ fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 6, textAlign: 'center' }}>
                            {t('profile.profilePhoto', 'Foto de Perfil')}
                        </Text>
                        <Text testID="profile-avatar-source-subtitle" style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 16, textAlign: 'center' }}>
                            {t('profile.profilePhotoSubtitle', 'Elige cómo actualizar tu foto de avatar')}
                        </Text>
                        <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: colors.background, marginBottom: 10, borderWidth: 1, borderColor: colors.border }}
                            onPress={pickFromCamera}
                        >
                            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '20', justifyContent: 'center', alignItems: 'center', marginRight: 14 }}>
                                <MaterialIcons name="camera-alt" size={24} color={colors.primary} />
                            </View>
                            <View>
                                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{t('common.camera', 'Cámara')}</Text>
                                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{t('common.takePhotoNow', 'Tomar una foto ahora')}</Text>
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: colors.background, marginBottom: 16, borderWidth: 1, borderColor: colors.border }}
                            onPress={pickFromGallery}
                        >
                            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + '20', justifyContent: 'center', alignItems: 'center', marginRight: 14 }}>
                                <MaterialIcons name="photo-library" size={24} color={colors.primary} />
                            </View>
                            <View>
                                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{t('common.gallery', 'Galería')}</Text>
                                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{t('common.chooseFromPhotos', 'Seleccionar de tus fotos')}</Text>
                            </View>
                        </TouchableOpacity>
                        <View style={{ flexDirection: 'row' }}>
                            <TouchableOpacity
                                testID="profile-avatar-source-cancel-button"
                                style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 10, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }}
                                onPress={() => setSourceModalVisible(false)}
                            >
                                <Text style={{ fontWeight: '600', color: colors.text }}>{t('common.cancel', 'Cancelar')}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Custom Alert Modal */}
            <Modal visible={customAlert.visible} transparent animationType="fade" onRequestClose={closeCustomAlert}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 40 }}>
                    <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 24, borderWidth: 1, borderColor: colors.border, maxWidth: 350, alignSelf: 'center', width: '100%' }}>
                        <View style={{
                            width: 56, height: 56, borderRadius: 28, alignSelf: 'center', justifyContent: 'center', alignItems: 'center', marginBottom: 16,
                            backgroundColor:
                                customAlert.type === 'success'
                                    ? (colors.statusSuccessBg || 'rgba(0, 200, 81, 0.2)')
                                    : customAlert.type === 'error'
                                        ? (colors.statusErrorBg || colors.errorContainer || 'rgba(239, 68, 68, 0.16)')
                                        : (colors.statusWarningBg || 'rgba(255, 159, 26, 0.2)')
                        }}>
                            <MaterialIcons
                                name={customAlert.type === 'success' ? 'check' : customAlert.type === 'error' ? 'close' : 'warning'}
                                size={32}
                                color={
                                    customAlert.type === 'success'
                                        ? (colors.statusSuccess || '#22c55e')
                                        : customAlert.type === 'error'
                                            ? (colors.error || colors.statusError || '#ef4444')
                                            : (colors.statusWarning || '#f59e0b')
                                }
                            />
                        </View>
                        <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 16, textAlign: 'center' }}>{customAlert.title}</Text>
                        <Text style={{ fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 24, lineHeight: 22 }}>
                            {customAlert.message}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            {customAlert.type === 'warning' && (
                                <TouchableOpacity
                                    style={{ flex: 1, padding: 14, borderRadius: 10, alignItems: 'center', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }}
                                    onPress={customAlert.onCancel}
                                >
                                    <MaterialIcons name="close" size={24} color={colors.text} style={{ alignSelf: 'center' }} />
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity
                                testID="custom-alert-confirm-button"
                                style={{
                                    flex: 1,
                                    padding: 14,
                                    borderRadius: 10,
                                    alignItems: 'center',
                                    backgroundColor: customAlert.type === 'warning' ? (colors.error || colors.statusError || '#ef4444') : colors.primary,
                                    justifyContent: 'center',
                                }}
                                onPress={customAlert.onConfirm}
                            >
                                <MaterialIcons
                                    name="check"
                                    size={24}
                                    color={
                                        customAlert.type === 'warning'
                                            ? (colors.onError || '#ffffff')
                                            : getContrastOnPrimary(colors)
                                    }
                                />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <LogoutConfirmationModal
                visible={showLogoutModal}
                onClose={() => setShowLogoutModal(false)}
                onConfirm={() => {
                    setShowLogoutModal(false);
                    if (signOut) signOut();
                }}
            />
        </SafeAreaView>
    );
};

export default ProfileScreen;
