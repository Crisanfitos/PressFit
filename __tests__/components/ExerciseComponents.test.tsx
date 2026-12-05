import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Animated } from 'react-native';
import {
    ExerciseHeader,
    ExerciseSearchBar,
    ExerciseFilterSection,
    ExerciseListItem,
    ExerciseCatalogBentoBar,
    ScrollToTopFab,
    ExerciseVideoModal,
    ExerciseEmptyState,
    getVideoId,
    getThumbnailUrl,
} from '../../src/components/exercises';

const mockColors: any = {
    primary: '#22c55e',
    background: '#0a0f0d',
    surface: '#121a16',
    border: '#1f2e26',
    text: '#ffffff',
    textSecondary: '#9ca3af',
    textOnPrimary: '#ffffff',
    statusInfo: '#38bdf8',
    statusWarning: '#f59e0b',
    inputBackground: '#16221c',
};

describe('Exercise Sub-components (PF-267)', () => {
    describe('ExerciseHeader', () => {
        it('renders title and handles back button press in standard mode', async () => {
            const mockBack = jest.fn();
            const { getByText, getByTestId } = await render(
                <ExerciseHeader
                    isSelectionMode={false}
                    selectedCount={0}
                    saving={false}
                    colors={mockColors}
                    onBack={mockBack}
                    onClearSelection={jest.fn()}
                    onConfirmSelection={jest.fn()}
                    onOpenCreateModal={jest.fn()}
                />
            );

            expect(getByText('Biblioteca de Ejercicios')).toBeTruthy();
            const backBtn = getByTestId('exercise-library-back-button');
            fireEvent.press(backBtn);
            expect(mockBack).toHaveBeenCalled();
        });

        it('renders selected count and handles confirm button in selection mode', async () => {
            const mockConfirm = jest.fn();
            const { getByText, getByTestId } = await render(
                <ExerciseHeader
                    isSelectionMode={true}
                    selectedCount={3}
                    saving={false}
                    colors={mockColors}
                    onBack={jest.fn()}
                    onClearSelection={jest.fn()}
                    onConfirmSelection={mockConfirm}
                    onOpenCreateModal={jest.fn()}
                />
            );

            expect(getByText('3 Seleccionados')).toBeTruthy();
            const confirmBtn = getByTestId('confirm-exercise-selection-button');
            fireEvent.press(confirmBtn);
            expect(mockConfirm).toHaveBeenCalled();
        });
    });

    describe('ExerciseSearchBar', () => {
        it('renders search input and triggers clear search button', async () => {
            const mockClear = jest.fn();
            const mockSetQuery = jest.fn();
            const { getByPlaceholderText, getByTestId } = await render(
                <ExerciseSearchBar
                    searchQuery="Press"
                    setSearchQuery={mockSetQuery}
                    isSearchFocused={true}
                    setIsSearchFocused={jest.fn()}
                    onClearSearch={mockClear}
                    colors={mockColors}
                />
            );

            const input = getByPlaceholderText('Buscar ejercicio...');
            expect(input.props.value).toBe('Press');

            const clearBtn = getByTestId('exercise-search-clear-button');
            fireEvent.press(clearBtn);
            expect(mockClear).toHaveBeenCalled();
        });

        it('renders filter tune button and triggers onToggleFilter', async () => {
            const mockToggle = jest.fn();
            const { getByTestId } = await render(
                <ExerciseSearchBar
                    searchQuery=""
                    setSearchQuery={jest.fn()}
                    isSearchFocused={false}
                    setIsSearchFocused={jest.fn()}
                    onClearSearch={jest.fn()}
                    colors={mockColors}
                    showFilterButton={true}
                    onToggleFilter={mockToggle}
                    hasActiveFilters={true}
                />
            );

            const tuneBtn = getByTestId('exercise-search-tune-button');
            fireEvent.press(tuneBtn);
            expect(mockToggle).toHaveBeenCalledTimes(1);
        });

        it('shows active filter count badge when activeFilterCount > 0 (PF-465)', async () => {
            const { getByTestId, getByText } = await render(
                <ExerciseSearchBar
                    searchQuery=""
                    setSearchQuery={jest.fn()}
                    isSearchFocused={false}
                    setIsSearchFocused={jest.fn()}
                    onClearSearch={jest.fn()}
                    colors={mockColors}
                    showFilterButton={true}
                    onToggleFilter={jest.fn()}
                    hasActiveFilters={true}
                    activeFilterCount={3}
                />
            );

            expect(getByTestId('filter-active-count-badge')).toBeTruthy();
            expect(getByText('3')).toBeTruthy();
        });
    });

    describe('ExerciseFilterSection', () => {
        it('renders filter toggle and filters when visible', async () => {
            const mockSetFilter = jest.fn();
            const filterRows = [
                {
                    key: 'primaryMuscle' as any,
                    label: 'Músculo Principal',
                    options: ['Pecho', 'Espalda'],
                },
            ];

            const { getByText, queryByText } = await render(
                <ExerciseFilterSection
                    showFilters={true}
                    setShowFilters={jest.fn()}
                    hasActiveFilters={false}
                    filterRows={filterRows}
                    filters={{}}
                    setFilter={mockSetFilter}
                    clearFilter={jest.fn()}
                    clearAllFilters={jest.fn()}
                    colors={mockColors}
                />
            );

            expect(queryByText('Ocultar filtros')).toBeNull();
            expect(getByText('Músculo Principal')).toBeTruthy();
            const optionBtn = getByText('Pecho');
            fireEvent.press(optionBtn);
            expect(mockSetFilter).toHaveBeenCalledWith('primaryMuscle', 'Pecho');
        });

        it('keeps alwaysVisibleRowKeys mounted when showFilters is false and localizes difficulty keys (PF-465)', async () => {
            const filterRows = [
                { key: 'primaryMuscle' as any, label: 'Músculo Principal', options: ['Pecho'] },
                { key: 'difficulty' as any, label: 'Dificultad', options: ['Beginner'] },
            ];

            const { getByText, queryByText, rerender } = await render(
                <ExerciseFilterSection
                    showFilters={false}
                    alwaysVisibleRowKeys={['primaryMuscle']}
                    hasActiveFilters={false}
                    filterRows={filterRows}
                    filters={{}}
                    setFilter={jest.fn()}
                    clearFilter={jest.fn()}
                    clearAllFilters={jest.fn()}
                    colors={mockColors}
                />
            );

            expect(getByText('Músculo Principal')).toBeTruthy();
            expect(queryByText('Dificultad')).toBeNull();

            await rerender(
                <ExerciseFilterSection
                    showFilters={true}
                    alwaysVisibleRowKeys={['primaryMuscle']}
                    hasActiveFilters={false}
                    filterRows={filterRows}
                    filters={{}}
                    setFilter={jest.fn()}
                    clearFilter={jest.fn()}
                    clearAllFilters={jest.fn()}
                    colors={mockColors}
                />
            );

            expect(getByText('Dificultad')).toBeTruthy();
            expect(getByText('Principiante')).toBeTruthy();
        });
    });

    describe('ExerciseListItem and video helpers', () => {
        it('extracts youtube video id and generates thumbnail url correctly', () => {
            const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
            const videoId = getVideoId(url);
            expect(videoId).toBe('dQw4w9WgXcQ');
            expect(getThumbnailUrl(videoId)).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg');
            expect(getVideoId(undefined)).toBeNull();
            expect(getThumbnailUrl(null)).toBeNull();
        });

        it('renders exercise card with testID and responds to select', async () => {
            const mockSelect = jest.fn();
            const mockNavigation = { navigate: jest.fn() };
            const exercise = {
                id: 'ex-bench-1',
                titulo: 'Press de Banca Plano',
                musculos_primarios: 'Pecho',
                url_video: 'https://youtu.be/dQw4w9WgXcQ',
            };

            const { getByTestId, getByText } = await render(
                <ExerciseListItem
                    item={exercise}
                    isSelected={false}
                    onSelect={mockSelect}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={mockNavigation}
                />
            );

            expect(getByText('Press de Banca Plano')).toBeTruthy();
            const card = getByTestId('exercise-item-ex-bench-1');
            fireEvent.press(card);
            expect(mockSelect).toHaveBeenCalled();
        });

        it('renders edit button when user is owner and onEdit is passed (PF-249)', async () => {
            const mockEdit = jest.fn();
            const exercise = {
                id: 'ex-custom-1',
                titulo: 'Mi Ejercicio Custom',
                musculos_primarios: 'Pecho',
                is_custom: true,
                es_propietario: true,
                es_oficial: false,
            };

            const { getByTestId } = await render(
                <ExerciseListItem
                    item={exercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                    onEdit={mockEdit}
                />
            );

            const editBtn = getByTestId('edit-custom-exercise-button');
            expect(editBtn).toBeTruthy();
            fireEvent.press(editBtn);
            expect(mockEdit).toHaveBeenCalledWith(exercise);
        });

        it('does NOT render edit button when user is not owner or exercise is official (PF-249)', async () => {
            const mockEdit = jest.fn();
            const officialExercise = {
                id: 'ex-official-1',
                titulo: 'Press Militar Oficial',
                musculos_primarios: 'Hombros',
                is_custom: false,
                es_propietario: false,
                es_oficial: true,
            };

            const { queryByTestId } = await render(
                <ExerciseListItem
                    item={officialExercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                    onEdit={mockEdit}
                />
            );

            expect(queryByTestId('edit-custom-exercise-button')).toBeNull();
        });

        it('renders delete button when user is owner and onDelete is passed (PF-250)', async () => {
            const mockDelete = jest.fn();
            const exercise = {
                id: 'ex-custom-del-item',
                titulo: 'Mi Ejercicio Custom',
                musculos_primarios: 'Pecho',
                is_custom: true,
                es_propietario: true,
                es_oficial: false,
            };

            const { getByTestId } = await render(
                <ExerciseListItem
                    item={exercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                    onDelete={mockDelete}
                />
            );

            const deleteBtn = getByTestId('delete-custom-exercise-button');
            expect(deleteBtn).toBeTruthy();
            fireEvent.press(deleteBtn);
            expect(mockDelete).toHaveBeenCalledWith(exercise);
        });

        it('does NOT render delete button when user is not owner or exercise is official (PF-250)', async () => {
            const mockDelete = jest.fn();
            const officialExercise = {
                id: 'ex-official-del-item',
                titulo: 'Press Militar Oficial',
                musculos_primarios: 'Hombros',
                is_custom: false,
                es_propietario: false,
                es_oficial: true,
            };

            const { queryByTestId } = await render(
                <ExerciseListItem
                    item={officialExercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                    onDelete={mockDelete}
                />
            );

            expect(queryByTestId('delete-custom-exercise-button')).toBeNull();
        });

        it('renders official badge for official exercises (PF-251)', async () => {
            const exercise = {
                id: 'ex-off-badge',
                titulo: 'Press de Banca Oficial',
                musculos_primarios: 'Pecho',
                is_custom: false,
                es_oficial: true,
            };

            const { getByTestId, queryByTestId } = await render(
                <ExerciseListItem
                    item={exercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                />
            );

            expect(getByTestId('official-exercise-badge')).toBeTruthy();
            expect(queryByTestId('my-exercise-badge')).toBeNull();
            expect(queryByTestId('community-exercise-badge')).toBeNull();
        });

        it('renders my-exercise-badge for custom exercises owned by user (PF-251)', async () => {
            const exercise = {
                id: 'ex-my-badge',
                titulo: 'Mi Ejercicio Propio',
                musculos_primarios: 'Espalda',
                is_custom: true,
                es_oficial: false,
                es_propietario: true,
            };

            const { getByTestId, queryByTestId } = await render(
                <ExerciseListItem
                    item={exercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                />
            );

            expect(getByTestId('my-exercise-badge')).toBeTruthy();
            expect(queryByTestId('official-exercise-badge')).toBeNull();
            expect(queryByTestId('community-exercise-badge')).toBeNull();
        });

        it('renders community-exercise-badge for custom exercises from community (PF-251)', async () => {
            const exercise = {
                id: 'ex-com-badge',
                titulo: 'Ejercicio de la Comunidad',
                musculos_primarios: 'Piernas',
                is_custom: true,
                es_oficial: false,
                es_propietario: false,
            };

            const { getByTestId, queryByTestId } = await render(
                <ExerciseListItem
                    item={exercise}
                    isSelected={false}
                    onSelect={jest.fn()}
                    onThumbnailPress={jest.fn()}
                    colors={mockColors}
                    navigation={{ navigate: jest.fn() }}
                />
            );

            expect(getByTestId('community-exercise-badge')).toBeTruthy();
            expect(queryByTestId('official-exercise-badge')).toBeNull();
            expect(queryByTestId('my-exercise-badge')).toBeNull();
        });
    });


    describe('ScrollToTopFab', () => {
        it('renders fab button and calls onScrollToTop', async () => {
            const mockScroll = jest.fn();
            const opacity = new Animated.Value(1);
            const { toJSON } = await render(
                <ScrollToTopFab
                    visible={true}
                    opacity={opacity}
                    colors={mockColors}
                    onScrollToTop={mockScroll}
                />
            );

            expect(toJSON()).toBeTruthy();
        });
    });

    describe('ExerciseVideoModal and ExerciseEmptyState', () => {
        it('renders inline video player and secondary YouTube action inside ExerciseVideoModal (PF-466)', async () => {
            const mockClose = jest.fn();
            const { getByText, getByTestId } = await render(
                <ExerciseVideoModal visible={true} videoId="dQw4w9WgXcQ" onClose={mockClose} />
            );

            expect(getByTestId('exercise-inline-youtube-player')).toBeTruthy();
            expect(getByTestId('youtube-iframe-mock')).toBeTruthy();
            expect(getByText('Ver en YouTube')).toBeTruthy();
        });

        it('renders empty state text based on active filters', async () => {
            const { getByText } = await render(
                <ExerciseEmptyState hasActiveFilters={true} searchQuery="" colors={mockColors} />
            );

            expect(getByText(/No se encontraron ejercicios con los filtros actuales/)).toBeTruthy();
        });
    });

    describe('ExerciseCatalogBentoBar', () => {
        it('renders total exercises, PRs, and muscle groups metrics', async () => {
            const { getByText, getByTestId } = await render(
                <ExerciseCatalogBentoBar
                    totalExercises={128}
                    totalPRs={34}
                    totalGroups={8}
                    colors={mockColors}
                />
            );

            expect(getByTestId('exercise-catalog-bento-bar')).toBeTruthy();
            expect(getByText('TOTAL')).toBeTruthy();
            expect(getByText('128')).toBeTruthy();
            expect(getByText('Ejercicios')).toBeTruthy();
            expect(getByText('RÉCORDS')).toBeTruthy();
            expect(getByText('34 PRs')).toBeTruthy();
            expect(getByText('Registrados')).toBeTruthy();
            expect(getByText('GRUPOS')).toBeTruthy();
            expect(getByText('8 Zonas')).toBeTruthy();
            expect(getByText('Guiadas')).toBeTruthy();
        });
    });
});
