import React from 'react';
import { Platform } from 'react-native';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import LoginScreen from '../../src/screens/LoginScreen';
import { AuthContext } from '../../src/context/AuthContext';

describe('LoginScreen Component (RNTL)', () => {
    const mockNavigation = { navigate: jest.fn(), goBack: jest.fn() } as any;
    const mockSignInWithEmail = jest.fn();
    const mockSignInWithGoogle = jest.fn();
    const mockResetPasswordForEmail = jest.fn();

    const mockAuthContextValue = {
        signInWithEmail: mockSignInWithEmail,
        signInWithGoogle: mockSignInWithGoogle,
        signUpWithEmail: jest.fn(),
        signOut: jest.fn(),
        resetPasswordForEmail: mockResetPasswordForEmail,
        user: null,
        session: null,
        loading: false,
        isLoading: false,
        isAuthenticated: false,
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    const renderLoginScreen = async () => {
        return render(
            <AuthContext.Provider value={mockAuthContextValue}>
                <LoginScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );
    };

    it('renders login screen elements and title', async () => {
        const { getByText, getByPlaceholderText } = await renderLoginScreen();

        expect(getByText('PressFit')).toBeTruthy();
        expect(getByText('Tu Progreso, Tu Poder')).toBeTruthy();
        expect(getByPlaceholderText('tu@correo.com')).toBeTruthy();
        expect(getByPlaceholderText('Ingresa tu contraseña')).toBeTruthy();
    });

    it('shows error message if fields are empty on login press', async () => {
        const { getByText, findByText } = await renderLoginScreen();

        fireEvent.press(getByText('Iniciar Sesión'));
        expect(await findByText('Please enter both email and password.')).toBeTruthy();
        expect(mockSignInWithEmail).not.toHaveBeenCalled();
    });

    it('displays mapped error message when signInWithEmail throws a raw exception', async () => {
        mockSignInWithEmail.mockRejectedValueOnce(new Error('Invalid login credentials'));
        const { getByTestId, findByText } = await renderLoginScreen();

        await act(async () => {
            fireEvent.changeText(getByTestId('email-input'), 'user@test.com');
            fireEvent.changeText(getByTestId('password-input'), 'wrongpass');
        });

        await act(async () => {
            fireEvent.press(getByTestId('login-submit-button'));
        });

        expect(await findByText('Invalid email or password. Please check your credentials and try again.')).toBeTruthy();
    });

    it('configures defensive keyboard properties to prevent text suggestions when password visibility is toggled (PF-BUG-060)', async () => {
        const { getByTestId } = await renderLoginScreen();
        const passwordInput = getByTestId('password-input');
        const toggleButton = getByTestId('login-password-toggle');

        // Initial state: password hidden
        expect(passwordInput.props.secureTextEntry).toBe(true);
        expect(passwordInput.props.autoCorrect).toBe(false);
        expect(passwordInput.props.autoCapitalize).toBe('none');
        expect(passwordInput.props.spellCheck).toBe(false);
        expect(passwordInput.props.textContentType).toBe('password');
        expect(passwordInput.props.autoComplete).toBe('password');

        // Toggle visibility to show password
        await act(async () => {
            fireEvent.press(toggleButton);
        });

        const updatedPasswordInput = getByTestId('password-input');

        // Visible state: secureTextEntry is false, but defensive keyboard properties remain
        expect(updatedPasswordInput.props.secureTextEntry).toBe(false);
        expect(updatedPasswordInput.props.autoCorrect).toBe(false);
        expect(updatedPasswordInput.props.autoCapitalize).toBe('none');
        expect(updatedPasswordInput.props.spellCheck).toBe(false);
        expect(updatedPasswordInput.props.textContentType).toBe('password');
        expect(updatedPasswordInput.props.autoComplete).toBe('password');
    });

    it('renders login-back-button and navigates back when pressed (PF-460)', async () => {
        const { getByTestId } = await renderLoginScreen();

        fireEvent.press(getByTestId('login-back-button'));
        expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('hides Apple Sign-In button on Android while keeping Google login (PF-460)', async () => {
        const originalOS = Platform.OS;
        Platform.OS = 'android';
        try {
            const { queryByTestId, getByTestId } = await renderLoginScreen();
            expect(getByTestId('login-google-button')).toBeTruthy();
            expect(queryByTestId('login-apple-button')).toBeNull();
        } finally {
            Platform.OS = originalOS;
        }
    });

    it('opens forgot-password modal pre-filled, validates invalid email and submits reset request (PF-460)', async () => {
        mockResetPasswordForEmail.mockResolvedValueOnce(undefined);
        const { getByTestId, findByTestId, queryByTestId } = await renderLoginScreen();

        await act(async () => {
            fireEvent.changeText(getByTestId('email-input'), 'athlete@pressfit.app');
        });

        await act(async () => {
            fireEvent.press(getByTestId('forgot-password-button'));
        });

        const modalInput = await findByTestId('forgot-password-email-input');
        expect(modalInput.props.value).toBe('athlete@pressfit.app');

        await act(async () => {
            fireEvent.changeText(modalInput, 'not-an-email');
        });
        await act(async () => {
            fireEvent.press(getByTestId('forgot-password-submit-button'));
        });
        expect(getByTestId('forgot-password-error-text')).toBeTruthy();
        expect(mockResetPasswordForEmail).not.toHaveBeenCalled();

        await act(async () => {
            fireEvent.changeText(getByTestId('forgot-password-email-input'), 'athlete@pressfit.app');
        });
        await act(async () => {
            fireEvent.press(getByTestId('forgot-password-submit-button'));
        });

        await waitFor(() => {
            expect(mockResetPasswordForEmail).toHaveBeenCalledWith('athlete@pressfit.app');
            expect(queryByTestId('forgot-password-modal')).toBeNull();
        });
        expect(getByTestId('forgot-password-success-banner')).toBeTruthy();
    });
});

