import React from 'react';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import ProfileScreen from '../../src/screens/ProfileScreen';
import { AuthContext } from '../../src/context/AuthContext';
import { useProfileController } from '../../src/controllers/useProfileController';

jest.mock('../../src/controllers/useProfileController');

const mockUseProfileController = useProfileController as jest.MockedFunction<typeof useProfileController>;

describe('ProfileScreen Component (RNTL)', () => {
    const mockNavigation = { navigate: jest.fn() } as any;
    const mockSignOut = jest.fn();

    const mockAuthContextValue: any = {
        signOut: mockSignOut,
        user: {
            id: 'user-123',
            email: 'atleta@pressfit.app',
            user_metadata: { full_name: 'Atleta PressFit' },
        },
        signInWithEmail: jest.fn(),
        signInWithGoogle: jest.fn(),
        signUpWithEmail: jest.fn(),
        session: null,
        loading: false,
        isLoading: false,
        isAuthenticated: true,
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockUseProfileController.mockReturnValue({
            metrics: { peso: 80, altura: 180, imc: 24.69, grasa_corporal: 15 },
            progressPhotos: [{ id: 'p1', url_foto: 'http://photo.com/1' }],
            loading: false,
            loadingPhotos: false,
            uploadingPhoto: false,
            updateProfilePhoto: jest.fn(),
            updateMetrics: jest.fn(),
        } as any);
    });

    const renderProfileScreen = async () => {
        return render(
            <AuthContext.Provider value={mockAuthContextValue}>
                <ProfileScreen navigation={mockNavigation} />
            </AuthContext.Provider>
        );
    };

    it('renders user info, physical metrics and progress photo', async () => {
        const { getByText } = await renderProfileScreen();

        expect(getByText('Perfil')).toBeTruthy();
        expect(getByText('Atleta PressFit')).toBeTruthy();
        expect(getByText('atleta@pressfit.app')).toBeTruthy();
        expect(getByText('80 kg')).toBeTruthy();
        expect(getByText('180 cm')).toBeTruthy();
        expect(getByText('24.7')).toBeTruthy();
    });

    it('opens EditProfileModal when clicking edit icon button', async () => {
        const { getByTestId, findByText } = await renderProfileScreen();

        fireEvent.press(getByTestId('edit-profile-button'));
        expect(await findByText('Editar Datos Físicos')).toBeTruthy();
    });

    it('opens LogoutConfirmationModal and handles sign out confirmation', async () => {
        mockSignOut.mockResolvedValue(undefined);
        const { getByText, findByText } = await renderProfileScreen();

        fireEvent.press(getByText('Cerrar Sesión'));
        expect(await findByText(/¿Estás seguro de que deseas cerrar sesión/)).toBeTruthy();
    });

    it('navigates to PhysicalProgress screen when Ver Cambio Físico is pressed', async () => {
        const { getByText } = await renderProfileScreen();

        fireEvent.press(getByText('Ver Cambio Físico'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('PhysicalProgress');
    });

    it('renders language selector and changes language on button press', async () => {
        const { getByTestId } = await renderProfileScreen();

        expect(getByTestId('language-status')).toBeTruthy();
        expect(getByTestId('language-select-es')).toBeTruthy();
        expect(getByTestId('language-select-en')).toBeTruthy();

        await act(async () => {
            fireEvent.press(getByTestId('language-select-en'));
        });

        await waitFor(() => {
            expect(getByTestId('language-status').props.children).toBe('English');
        });
    });

    it('renders timer notification switch and toggles preference (PF-287)', async () => {
        const { getByTestId } = await renderProfileScreen();

        await waitFor(() => {
            expect(getByTestId('timer-notification-toggle-switch')).toBeTruthy();
        });

        const toggle = getByTestId('timer-notification-toggle-switch');
        expect(toggle.props.value).toBe(true);

        await act(async () => {
            fireEvent(toggle, 'valueChange', false);
        });

        await waitFor(() => {
            expect(getByTestId('timer-notification-toggle-switch').props.value).toBe(false);
        });
    });

    it('navigates to PlateSettings screen when Discos y Barras row is pressed (PF-320)', async () => {
        const { getByTestId } = await renderProfileScreen();

        const plateSettingsBtn = getByTestId('plate-settings-navigation-button');
        expect(plateSettingsBtn).toBeTruthy();

        fireEvent.press(plateSettingsBtn);
        expect(mockNavigation.navigate).toHaveBeenCalledWith('PlateSettings');
    });

    it('navigates to DataManagement screen when Gestor de Datos row is pressed (PF-442)', async () => {
        const { getByTestId } = await renderProfileScreen();

        const dataManagementBtn = getByTestId('open-data-management-button');
        expect(dataManagementBtn).toBeTruthy();

        fireEvent.press(dataManagementBtn);
        expect(mockNavigation.navigate).toHaveBeenCalledWith('DataManagement');
    });

    it('renders translated theme toggle status in ES and EN (PF-410)', async () => {
        const { getByTestId } = await renderProfileScreen();

        // En español inicialmente
        const statusEl = getByTestId('theme-toggle-status');
        expect(statusEl.props.children).toMatch(/Activado|Desactivado/);

        // Cambiar a inglés
        await act(async () => {
            fireEvent.press(getByTestId('language-select-en'));
        });

        await waitFor(() => {
            expect(getByTestId('theme-toggle-status').props.children).toMatch(/Enabled|Disabled/);
        });

        // Restaurar español
        await act(async () => {
            fireEvent.press(getByTestId('language-select-es'));
        });
    });

    it('opens avatar source modal with Profile Photo title and closes on cancel (PF-476)', async () => {
        const { getByTestId, findByTestId, queryByTestId } = await renderProfileScreen();

        fireEvent.press(getByTestId('profile-athlete-hero-avatar-button'));
        const titleEl = await findByTestId('profile-avatar-source-title');
        expect(titleEl.props.children).toBe('Foto de Perfil');
        expect(titleEl.props.children).not.toBe('Fotos de Progreso');
        expect(getByTestId('profile-avatar-source-subtitle').props.children).toBe(
            'Elige cómo actualizar tu foto de avatar'
        );

        fireEvent.press(getByTestId('profile-avatar-source-cancel-button'));
        await waitFor(() => {
            expect(queryByTestId('profile-avatar-source-title')).toBeNull();
        });
    });

    it('navigates to PhysicalProgress from physical data shortcut chip (PF-476)', async () => {
        const { getByTestId } = await renderProfileScreen();

        fireEvent.press(getByTestId('profile-physical-progress-shortcut'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('PhysicalProgress');
    });
});

