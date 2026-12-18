import React, { useEffect, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { avatarImageSource, deleteAvatar, uploadAvatar } from '../services/authService';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';

const PICKER_OPTIONS = {
  mediaType: 'photo',
  maxWidth: 512,
  maxHeight: 512,
  quality: 0.8,
  includeBase64: true,
  selectionLimit: 1,
};

function askAction(hasPhoto, t) {
  const labels = [
    t('profile.avatar.pick'),
    ...(hasPhoto ? [t('profile.avatar.remove')] : []),
    t('profile.avatar.cancel'),
  ];
  const actions = ['pick', ...(hasPhoto ? ['remove'] : []), null];

  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: labels,
          cancelButtonIndex: labels.length - 1,
          destructiveButtonIndex: hasPhoto ? 1 : undefined,
        },
        index => resolve(actions[index]),
      );
      return;
    }

    Alert.alert(
      t('profile.avatar.title'),
      undefined,
      labels.map((text, index) => ({
        text,
        style: actions[index] ? 'default' : 'cancel',
        onPress: () => resolve(actions[index]),
      })),
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

export default function ProfileAvatar({ user, token, onUserUpdate, styles }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const displayName = user?.name?.trim() || t('profile.defaultName');

  const avatarSource = avatarImageSource(token, user?.avatarUrl);
  const avatarUri = avatarSource?.uri || null;

  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => setLoadFailed(false), [avatarUri]);

  const handlePress = async () => {
    setError('');
    const action = await askAction(Boolean(avatarUri), t);
    if (!action) return;

    try {
      if (action === 'pick') {
        const result = await launchImageLibrary(PICKER_OPTIONS);
        if (result.didCancel) return;
        if (result.errorCode) {
          throw new Error(
            result.errorCode === 'permission'
              ? t('profile.avatar.permissionDenied')
              : t('profile.avatar.openFailed'),
          );
        }

        const asset = result.assets?.[0];
        if (!asset?.base64) return;

        setIsBusy(true);
        const response = await uploadAvatar(token, {
          imageBase64: asset.base64,

          mimeType: asset.type === 'image/png' ? 'image/png' : 'image/jpeg',
        });
        onUserUpdate?.(response.user);
      } else {
        setIsBusy(true);
        const response = await deleteAvatar(token);
        onUserUpdate?.(response.user);
      }
    } catch (avatarError) {
      setError(avatarError.message || t('profile.avatar.saveFailed'));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View>
      <TouchableOpacity
        onPress={handlePress}
        disabled={isBusy}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={t('profile.avatar.changeLabel')}
      >
        <View style={styles.avatar}>
          {avatarSource && !loadFailed ? (
            <Image
              source={avatarSource}
              style={localStyles.photo}
              onError={() => setLoadFailed(true)}
            />
          ) : (
            <Text style={styles.avatarText}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          )}
          {isBusy && (
            <View style={[localStyles.busyOverlay, { backgroundColor: colors.scrim }]}>
              <ActivityIndicator color={colors.knob} />
            </View>
          )}
        </View>
        <View style={styles.avatarBadge}>
          <Text style={styles.avatarBadgeText}>✎</Text>
        </View>
      </TouchableOpacity>
      {!!error && <Text style={styles.avatarError}>{error}</Text>}
    </View>
  );
}

const localStyles = StyleSheet.create({
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  busyOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
