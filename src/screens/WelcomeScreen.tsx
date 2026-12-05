import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { getContrastOnPrimary } from '../theme/colors';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/AuthNavigator';

type WelcomeScreenProps = {
    navigation: NativeStackNavigationProp<AuthStackParamList, 'Welcome'>;
};

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ navigation }) => {
    const { theme } = useTheme();
    const { colors } = theme;
    const { t } = useTranslation();

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
        },
        icon: {
            marginBottom: 32,
        },
        title: {
            fontSize: 40,
            fontWeight: 'bold',
            color: colors.text,
            marginBottom: 12,
        },
        subtitle: {
            fontSize: 18,
            color: colors.textSecondary,
            textAlign: 'center',
            marginBottom: 64,
        },
        buttonContainer: {
            width: '100%',
            gap: 16,
        },
        primaryButton: {
            backgroundColor: colors.primary,
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center',
        },
        primaryButtonText: {
            color: getContrastOnPrimary(colors),
            fontSize: 18,
            fontWeight: 'bold',
        },
        secondaryButton: {
            borderWidth: 2,
            borderColor: colors.primary,
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center',
        },
        secondaryButtonText: {
            color: colors.primary,
            fontSize: 18,
            fontWeight: 'bold',
        },
        onboardingButton: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 14,
            paddingHorizontal: 16,
            marginTop: 8,
            borderRadius: 14,
            backgroundColor: colors.surfaceContainerLow || colors.surface,
            borderWidth: 1,
            borderColor: colors.outlineVariant || colors.border,
        },
        onboardingIconBadge: {
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: `${colors.primary}1F`,
            alignItems: 'center',
            justifyContent: 'center',
        },
        onboardingTextContainer: {
            flex: 1,
        },
        onboardingButtonText: {
            color: colors.text,
            fontSize: 14,
            fontWeight: '700',
        },
        onboardingSubtext: {
            color: colors.textSecondary,
            fontSize: 12,
            marginTop: 2,
        },
    });

    return (
        <SafeAreaView style={styles.container} testID="welcome-screen">
            <View style={styles.content}>
                <Image
                    source={require('../../assets/icon.png')}
                    style={[styles.icon, { width: 100, height: 100, alignSelf: 'center' }]}
                    resizeMode="contain"
                />
                <Text style={styles.title} testID="welcome-title">PressFit</Text>
                <Text style={styles.subtitle} testID="welcome-subtitle">
                    {t('auth.welcomeSubtitle')}
                </Text>

                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={() => navigation.navigate('Login')}
                        testID="login-button"
                    >
                        <Text style={styles.primaryButtonText}>{t('auth.login')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.secondaryButton}
                        onPress={() => navigation.navigate('SignUp')}
                        testID="signup-button"
                    >
                        <Text style={styles.secondaryButtonText}>{t('auth.signUp')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.onboardingButton}
                        onPress={() => navigation.navigate('Onboarding')}
                        testID="onboarding-button"
                    >
                        <View style={styles.onboardingIconBadge}>
                            <MaterialIcons name="auto-awesome" size={18} color={colors.primary} />
                        </View>
                        <View style={styles.onboardingTextContainer}>
                            <Text style={styles.onboardingButtonText}>
                                {t('auth.startOnboardingTitle', '¿Nuevo en PressFit? Configura tu plan')}
                            </Text>
                            <Text style={styles.onboardingSubtext}>
                                {t('auth.startOnboardingSubtitle', '3 preguntas rápidas · menos de 1 min')}
                            </Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
};

export default WelcomeScreen;
