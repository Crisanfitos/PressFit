import React from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    Linking,
} from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';
import { MaterialIcons } from '@expo/vector-icons';
import { extractYouTubeVideoId } from '../../utils/youtubeUtils';

export interface ExerciseVideoModalProps {
    visible: boolean;
    videoId: string | null;
    onClose: () => void;
}

const { width } = Dimensions.get('window');
const PLAYER_WIDTH = Math.min(width - 32, 480);
const PLAYER_HEIGHT = Math.round((PLAYER_WIDTH * 9) / 16);

export const ExerciseVideoModal: React.FC<ExerciseVideoModalProps> = ({
    visible,
    videoId,
    onClose,
}) => {
    const resolvedVideoId = extractYouTubeVideoId(videoId) || videoId;

    const handleOpenExternal = () => {
        if (resolvedVideoId) {
            Linking.openURL(`https://www.youtube.com/watch?v=${resolvedVideoId}`);
        }
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
            testID="exercise-video-modal"
        >
            <View style={styles.modalOverlay}>
                <TouchableOpacity
                    style={styles.closeModalButton}
                    onPress={onClose}
                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                    testID="exercise-video-modal-close"
                >
                    <MaterialIcons name="close" size={30} color="#FFF" />
                </TouchableOpacity>

                <View style={styles.content}>
                    {resolvedVideoId && (
                        <>
                            <View
                                style={[
                                    styles.playerWrapper,
                                    { width: PLAYER_WIDTH, height: PLAYER_HEIGHT },
                                ]}
                                testID="exercise-inline-youtube-player"
                            >
                                <YoutubePlayer
                                    height={PLAYER_HEIGHT}
                                    width={PLAYER_WIDTH}
                                    play={visible}
                                    videoId={resolvedVideoId}
                                />
                            </View>

                            <TouchableOpacity
                                style={styles.youtubeButton}
                                onPress={handleOpenExternal}
                                testID="exercise-video-open-youtube-button"
                            >
                                <MaterialIcons name="open-in-new" size={20} color="#FFF" />
                                <Text style={styles.youtubeButtonText}>Ver en YouTube</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeModalButton: {
        position: 'absolute',
        top: 40,
        right: 20,
        padding: 10,
        zIndex: 10,
    },
    content: {
        alignItems: 'center',
        padding: 16,
        gap: 20,
    },
    playerWrapper: {
        borderRadius: 14,
        overflow: 'hidden',
        backgroundColor: '#000',
    },
    youtubeButton: {
        backgroundColor: '#FF0000',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    youtubeButtonText: {
        color: '#FFF',
        fontSize: 15,
        fontWeight: '600',
        marginLeft: 8,
    },
});

export default ExerciseVideoModal;
