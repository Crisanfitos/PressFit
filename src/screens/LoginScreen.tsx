import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Image,
    Modal,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { AlertContext } from '../context/AlertContext';
import { getContrastOnPrimary } from '../theme/colors';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/AuthNavigator';
import KeyboardAwareContainer from '../components/KeyboardAwareContainer';
import { AuthService, mapAuthError } from '../services/AuthService';

type LoginScreenProps = {
    navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
};

const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
    const { theme } = useTheme();
    const { colors } = theme;
    const { t } = useTranslation();
    const authContext = useContext(AuthContext);
    const alertContext = useContext(AlertContext);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [forgotModalVisible, setForgotModalVisible] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [resetLoading, setResetLoading] = useState(false);
    const [resetError, setResetError] = useState('');
    const [resetSuccessMessage, setResetSuccessMessage] = useState('');

    const onPrimaryColor = getContrastOnPrimary(colors);

    const handleEmailLogin = async () => {
        if (!email || !password) {
            setError('Please enter both email and password.');
            return;
        }

        setError('');
        setLoading(true);

        try {
            await authContext?.signInWithEmail(email, password);
        } catch (err: any) {
            setError(mapAuthError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setError('');
        setLoading(true);

        try {
            await authContext?.signInWithGoogle();
        } catch (err: any) {
            setError(mapAuthError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleOpenForgotPassword = () => {
        setResetEmail(email.trim());
        setResetError('');
        setForgotModalVisible(true);
    };

    const handleSubmitForgotPassword = async () => {
        const trimmed = resetEmail.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!trimmed || !emailRegex.test(trimmed)) {
            setResetError(t('auth.forgotPasswordInvalidEmail', 'Por favor introduce un correo electrónico válido.'));
            return;
        }

        setResetError('');
        setResetLoading(true);
        try {
            if (authContext?.resetPasswordForEmail) {
                await authContext.resetPasswordForEmail(trimmed);
            } else {
                const { error: resetErr } = await AuthService.resetPasswordForEmail(trimmed);
                if (resetErr) throw resetErr;
            }
            const successMsg = t(
                'auth.forgotPasswordSuccessMessage',
                'Si existe una cuenta asociada, recibirás instrucciones para restablecer tu contraseña.'
            );
            setForgotModalVisible(false);
            setResetSuccessMessage(successMsg);
            alertContext?.showToast?.({
                type: 'success',
                title: t('auth.forgotPasswordSuccessTitle', 'Correo enviado'),
                message: successMsg,
            });
        } catch (err: any) {
            setResetError(mapAuthError(err));
        } finally {
            setResetLoading(false);
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        scrollContent: {
            flexGrow: 1,
            justifyContent: 'center',
            padding: 24,
        },
        header: {
            alignItems: 'center',
            marginBottom: 48,
        },
        title: {
            fontSize: 32,
            fontWeight: 'bold',
            color: colors.text,
            marginTop: 16,
        },
        subtitle: {
            fontSize: 16,
            color: colors.textSecondary,
            marginTop: 8,
        },
        form: {
            gap: 20,
        },
        inputGroup: {
            gap: 8,
        },
        label: {
            fontSize: 16,
            fontWeight: '500',
            color: colors.text,
        },
        inputContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.inputBackground,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 16,
        },
        input: {
            flex: 1,
            height: 56,
            fontSize: 16,
            color: colors.text,
            marginLeft: 12,
        },
        eyeButton: {
            padding: 8,
        },
        forgotPassword: {
            alignSelf: 'flex-end',
        },
        forgotPasswordText: {
            color: colors.primary,
            fontSize: 14,
        },
        loginButton: {
            backgroundColor: colors.primary,
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 8,
        },
        loginButtonText: {
            color: onPrimaryColor,
            fontSize: 18,
            fontWeight: 'bold',
        },
        backButton: {
            position: 'absolute',
            top: 16,
            left: 16,
            padding: 8,
            zIndex: 1,
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
        },
        modalCard: {
            width: '100%',
            maxWidth: 400,
            backgroundColor: colors.surface,
            borderRadius: 20,
            padding: 24,
            borderWidth: 1,
            borderColor: colors.border,
        },
        modalTitle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: colors.text,
            marginBottom: 8,
        },
        modalDescription: {
            fontSize: 14,
            color: colors.textSecondary,
            lineHeight: 20,
            marginBottom: 16,
        },
        modalActions: {
            flexDirection: 'row',
            gap: 12,
            marginTop: 20,
        },
        modalCancelButton: {
            flex: 1,
            paddingVertical: 14,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
        },
        modalCancelText: {
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
        },
        modalSubmitButton: {
            flex: 1,
            paddingVertical: 14,
            borderRadius: 12,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
        },
        modalSubmitText: {
            color: onPrimaryColor,
            fontSize: 15,
            fontWeight: 'bold',
        },
        successBanner: {
            backgroundColor: colors.statusSuccessBg || 'rgba(0, 200, 81, 0.2)',
            borderWidth: 1,
            borderColor: colors.statusSuccess || '#00C851',
            borderRadius: 8,
            padding: 12,
            marginTop: 12,
        },
        successBannerText: {
            color: colors.text,
            fontSize: 13,
            textAlign: 'center',
        },
        divider: {
            flexDirection: 'row',
            alignItems: 'center',
            marginVertical: 32,
        },
        dividerLine: {
            flex: 1,
            height: 1,
            backgroundColor: colors.border,
        },
        dividerText: {
            marginHorizontal: 16,
            color: colors.textSecondary,
            fontSize: 14,
        },
        socialContainer: {
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 16,
        },
        socialButton: {
            width: 56,
            height: 56,
            borderRadius: 28,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
        },
        footer: {
            marginTop: 48,
            alignItems: 'center',
        },
        footerText: {
            fontSize: 16,
            color: colors.textSecondary,
        },
        footerLink: {
            color: colors.primary,
            fontWeight: 'bold',
        },
        errorContainer: {
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderWidth: 1,
            borderColor: 'rgba(239, 68, 68, 0.3)',
            borderRadius: 8,
            padding: 12,
            marginTop: 16,
        },
        errorText: {
            color: '#ef4444',
            textAlign: 'center',
            fontSize: 14,
        },
    });

    return (
        <SafeAreaView style={styles.container} testID="login-screen">
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                testID="login-back-button"
            >
                <MaterialIcons name="arrow-back" size={28} color={colors.text} />
            </TouchableOpacity>
            <KeyboardAwareContainer contentContainerStyle={styles.scrollContent}>
                    <View style={styles.header}>
                        <Image
                            source={require('../../assets/icon.png')}
                            style={{ width: 80, height: 80, marginBottom: 16 }}
                            resizeMode="contain"
                        />
                        <Text style={styles.title}>PressFit</Text>
                        <Text style={styles.subtitle}>{t('auth.tagline')}</Text>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{t('auth.email')}</Text>
                            <View style={styles.inputContainer}>
                                <MaterialIcons name="mail" size={24} color={colors.primary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('auth.emailPlaceholder')}
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={email}
                                    onChangeText={setEmail}
                                    testID="email-input"
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{t('auth.password')}</Text>
                            <View style={styles.inputContainer}>
                                <MaterialIcons name="lock" size={24} color={colors.primary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('auth.passwordPlaceholder')}
                                    placeholderTextColor={colors.textSecondary}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    spellCheck={false}
                                    textContentType="password"
                                    autoComplete="password"
                                    value={password}
                                    onChangeText={setPassword}
                                    testID="password-input"
                                />
                                <TouchableOpacity
                                    style={styles.eyeButton}
                                    onPress={() => setShowPassword(!showPassword)}
                                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                                    testID="login-password-toggle"
                                >
                                    <MaterialIcons
                                        name={showPassword ? 'visibility' : 'visibility-off'}
                                        size={24}
                                        color={colors.primary}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.forgotPassword}
                            onPress={handleOpenForgotPassword}
                            testID="forgot-password-button"
                        >
                            <Text style={styles.forgotPasswordText}>{t('auth.forgotPassword')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.loginButton}
                            onPress={handleEmailLogin}
                            disabled={loading}
                            testID="login-submit-button"
                        >
                            {loading ? (
                                <ActivityIndicator color={onPrimaryColor} />
                            ) : (
                                <Text style={styles.loginButtonText}>{t('auth.login')}</Text>
                            )}
                        </TouchableOpacity>

                        {error ? (
                            <View style={styles.errorContainer} testID="login-error-container">
                                <Text style={styles.errorText} testID="login-error-text">{error}</Text>
                            </View>
                        ) : null}

                        {resetSuccessMessage ? (
                            <View style={styles.successBanner} testID="forgot-password-success-banner">
                                <Text style={styles.successBannerText}>{resetSuccessMessage}</Text>
                            </View>
                        ) : null}
                    </View>

                    <View style={styles.divider}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>{t('auth.orLoginWith')}</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    <View style={styles.socialContainer}>
                        <TouchableOpacity
                            style={styles.socialButton}
                            onPress={handleGoogleLogin}
                            testID="login-google-button"
                        >
                            <Image
                                source={require('../../assets/googlelogo.png')}
                                style={{ width: 28, height: 28 }}
                            />
                        </TouchableOpacity>
                        {Platform.OS === 'ios' && (
                            <TouchableOpacity
                                style={[styles.socialButton, { opacity: 0.5 }]}
                                disabled
                                testID="login-apple-button"
                            >
                                <MaterialIcons name="apple" size={28} color={colors.text} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.footer}>
                        <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                            <Text style={styles.footerText}>
                                {t('auth.noAccount')}{' '}
                                <Text style={styles.footerLink}>{t('auth.registerLink')}</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
            </KeyboardAwareContainer>

            <Modal
                visible={forgotModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setForgotModalVisible(false)}
                testID="forgot-password-modal"
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>
                            {t('auth.forgotPasswordTitle', 'Recuperar contraseña')}
                        </Text>
                        <Text style={styles.modalDescription}>
                            {t(
                                'auth.forgotPasswordDescription',
                                'Introduce tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.'
                            )}
                        </Text>

                        <View style={styles.inputContainer}>
                            <MaterialIcons name="mail" size={22} color={colors.primary} />
                            <TextInput
                                style={styles.input}
                                placeholder={t('auth.emailPlaceholder')}
                                placeholderTextColor={colors.textSecondary}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                                value={resetEmail}
                                onChangeText={setResetEmail}
                                testID="forgot-password-email-input"
                            />
                        </View>

                        {resetError ? (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText} testID="forgot-password-error-text">
                                    {resetError}
                                </Text>
                            </View>
                        ) : null}

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.modalCancelButton}
                                onPress={() => setForgotModalVisible(false)}
                                disabled={resetLoading}
                                testID="forgot-password-cancel-button"
                            >
                                <Text style={styles.modalCancelText}>
                                    {t('common.cancel', 'Cancelar')}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalSubmitButton}
                                onPress={handleSubmitForgotPassword}
                                disabled={resetLoading}
                                testID="forgot-password-submit-button"
                            >
                                {resetLoading ? (
                                    <ActivityIndicator size="small" color={onPrimaryColor} />
                                ) : (
                                    <Text style={styles.modalSubmitText}>
                                        {t('auth.forgotPasswordSubmit', 'Enviar enlace')}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

export default LoginScreen;
