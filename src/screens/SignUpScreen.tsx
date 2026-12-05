import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { getContrastOnPrimary } from '../theme/colors';
import { mapAuthError } from '../services/AuthService';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/AuthNavigator';
import KeyboardAwareContainer from '../components/KeyboardAwareContainer';

type SignUpScreenProps = {
    navigation: NativeStackNavigationProp<AuthStackParamList, 'SignUp'>;
};

const SignUpScreen: React.FC<SignUpScreenProps> = ({ navigation }) => {
    const { theme } = useTheme();
    const { colors } = theme;
    const { t } = useTranslation();
    const authContext = useContext(AuthContext);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const onPrimaryColor = getContrastOnPrimary(colors);

    const handleGoogleSignUp = async () => {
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

    const handleSignUp = async () => {
        if (!fullName || !email || !password || !confirmPassword) {
            setError('Por favor completa todos los campos');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Por favor introduce un email válido');
            return;
        }

        if (password !== confirmPassword) {
            setError('Las contraseñas no coinciden');
            return;
        }

        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres');
            return;
        }

        setError('');
        setLoading(true);

        try {
            await authContext?.signUpWithEmail(email, password, fullName);
        } catch (err: any) {
            setError(err.message || 'Error al crear cuenta');
        } finally {
            setLoading(false);
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        keyboardView: {
            flex: 1,
        },
        scrollContent: {
            flexGrow: 1,
            justifyContent: 'center',
            padding: 24,
        },
        header: {
            alignItems: 'center',
            marginBottom: 24,
        },
        title: {
            fontSize: 28,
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
            gap: 16,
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
        signUpButton: {
            backgroundColor: colors.primary,
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 8,
        },
        signUpButtonText: {
            color: onPrimaryColor,
            fontSize: 18,
            fontWeight: 'bold',
            display: 'flex',
        },
        divider: {
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 24,
            marginBottom: 16,
        },
        dividerLine: {
            flex: 1,
            height: 1,
            backgroundColor: colors.border,
        },
        dividerText: {
            marginHorizontal: 14,
            color: colors.textSecondary,
            fontSize: 14,
        },
        googleButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            paddingVertical: 14,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        googleButtonText: {
            color: colors.text,
            fontSize: 16,
            fontWeight: '600',
        },
        footer: {
            marginTop: 32,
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
        backButton: {
            position: 'absolute',
            top: 16,
            left: 16,
            padding: 8,
            zIndex: 1,
        },
    });

    return (
        <SafeAreaView style={styles.container} testID="signup-screen">
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                testID="signup-back-button"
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
                        <Text style={styles.title}>{t('auth.signUp')}</Text>
                        <Text style={styles.subtitle}>{t('auth.joinUs')}</Text>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{t('auth.fullName')}</Text>
                            <View style={styles.inputContainer}>
                                <MaterialIcons name="person" size={24} color={colors.primary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('auth.fullNamePlaceholder')}
                                    placeholderTextColor={colors.textSecondary}
                                    value={fullName}
                                    onChangeText={setFullName}
                                    testID="signup-fullname-input"
                                />
                            </View>
                        </View>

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
                                    testID="signup-email-input"
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{t('auth.password')}</Text>
                            <View style={styles.inputContainer}>
                                <MaterialIcons name="lock" size={24} color={colors.primary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('auth.passwordMinLength')}
                                    placeholderTextColor={colors.textSecondary}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    spellCheck={false}
                                    textContentType="password"
                                    autoComplete="password"
                                    value={password}
                                    onChangeText={setPassword}
                                    testID="signup-password-input"
                                />
                                <TouchableOpacity
                                    style={styles.eyeButton}
                                    onPress={() => setShowPassword(!showPassword)}
                                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                                    testID="signup-password-toggle"
                                >
                                    <MaterialIcons
                                        name={showPassword ? 'visibility' : 'visibility-off'}
                                        size={24}
                                        color={colors.primary}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>{t('auth.confirmPassword')}</Text>
                            <View style={styles.inputContainer}>
                                <MaterialIcons name="lock-outline" size={24} color={colors.primary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder={t('auth.confirmPasswordPlaceholder')}
                                    placeholderTextColor={colors.textSecondary}
                                    secureTextEntry={!showConfirmPassword}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    spellCheck={false}
                                    textContentType="password"
                                    autoComplete="password"
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    testID="signup-confirmpassword-input"
                                />
                                <TouchableOpacity
                                    style={styles.eyeButton}
                                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                                    testID="signup-confirmpassword-toggle"
                                >
                                    <MaterialIcons
                                        name={showConfirmPassword ? 'visibility' : 'visibility-off'}
                                        size={24}
                                        color={colors.primary}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.signUpButton}
                            onPress={handleSignUp}
                            disabled={loading}
                            testID="signup-submit-button"
                        >
                            {loading ? (
                                <ActivityIndicator color={onPrimaryColor} />
                            ) : (
                                <Text style={styles.signUpButtonText}>{t('auth.signUp')}</Text>
                            )}
                        </TouchableOpacity>

                        {error ? (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText} testID="signup-error-text">{error}</Text>
                            </View>
                        ) : null}
                    </View>

                    <View style={styles.divider}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>{t('auth.orSignUpWith', 'o regístrate con')}</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    <TouchableOpacity
                        style={styles.googleButton}
                        onPress={handleGoogleSignUp}
                        disabled={loading}
                        testID="signup-google-button"
                    >
                        <Image
                            source={require('../../assets/googlelogo.png')}
                            style={{ width: 22, height: 22 }}
                        />
                        <Text style={styles.googleButtonText}>
                            {t('auth.continueWithGoogle', 'Continuar con Google')}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={styles.footerText}>
                                {t('auth.alreadyHaveAccount')}{' '}
                                <Text style={styles.footerLink}>{t('auth.login')}</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
            </KeyboardAwareContainer>
        </SafeAreaView>
    );
};

export default SignUpScreen;
