import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import TabNavigator from './src/navigation/TabNavigator';
import {
  Alert,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AuthScreen from './src/screens/AuthScreen';
import GlobalAICoach from './src/components/GlobalAICoach';
import OnboardingScreen from './src/screens/OnboardingScreen';
import {
  UnauthorizedError,
  getMe,
  getRecommendation,
  isNetworkError,
  logout,
  setUnauthorizedHandler,
} from './src/services/authService';
import { clearToken, loadToken, saveToken } from './src/services/session';
import {
  ThemeProvider,
  ThemedStatusBar,
  useStyles,
  useTheme,
} from './src/theme/ThemeContext';
import { dark } from './src/theme/palettes';
import { LanguageProvider, useI18n } from './src/i18n/I18nContext';

type AppSession = {
  user: any;
  token: string;
  recommendation?: any;
};

type BootState = 'booting' | 'offline' | 'serverError' | 'ready';

const SPLASH_MIN_MS = 1800;
const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

export default function App() {
  return (

    <LanguageProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </LanguageProvider>
  );
}

function AppContent() {
  const { t, language } = useI18n();
  const { colors, scheme } = useTheme();
  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [colors, scheme]);
  const styles = useStyles(createStyles);
  const [bootState, setBootState] = useState<BootState>('booting');
  const [session, setSession] = useState<AppSession | null>(null);
  const sessionTokenRef = useRef<string | null>(null);
  sessionTokenRef.current = session?.token ?? null;

  const restoreSession = useCallback(async (minDelayMs: number) => {
    setBootState('booting');
    const minDelay = wait(minDelayMs);
    let restored: AppSession | null = null;
    let failure: BootState | null = null;
    const token = await loadToken();

    if (token) {
      try {
        const { user } = await getMe(token);
        restored = { user, token };
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          await clearToken();
        } else {
          failure = isNetworkError(error) ? 'offline' : 'serverError';
        }
      }
    }

    await minDelay;
    setSession(restored);
    setBootState(failure || 'ready');
  }, []);

  useEffect(() => {
    restoreSession(SPLASH_MIN_MS);
  }, [restoreSession]);

  useEffect(() => {
    setUnauthorizedHandler((rejectedToken: string) => {

      if (rejectedToken !== sessionTokenRef.current) return;
      clearToken();
      setSession(null);
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  const handleAuthSuccess = async (nextSession: AppSession) => {
    try {
      await saveToken(nextSession.token);
    } catch {
      Alert.alert(t('app.tokenSaveFailedTitle'), t('app.tokenSaveFailedText'));
    }
    setSession(nextSession);
  };

  const handleUserUpdate = (user: any) =>
    setSession(current => (current ? { ...current, user } : current));

  const handleRecommendationUpdate = (recommendation: any) =>
    setSession(current => (current ? { ...current, recommendation } : current));

  const shownLanguageRef = useRef(language);
  useEffect(() => {
    if (shownLanguageRef.current === language) return;
    shownLanguageRef.current = language;
    const token = sessionTokenRef.current;
    if (!token) return;
    getRecommendation(token)
      .then(({ recommendation }) => {
        if (sessionTokenRef.current === token) handleRecommendationUpdate(recommendation);
      })
      .catch(() => {});
  }, [language]);

  const handleLogout = async () => {

    const token = session?.token ?? (await loadToken());
    setSession(null);
    setBootState('ready');
    await clearToken();
    if (token) logout(token).catch(() => {});
  };

  if (bootState === 'booting') {
    return (
      <View style={styles.splash}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.accent} />
        <Text style={styles.splashTitle}>{t('app.splashTitle')}</Text>
      </View>
    );
  }

  if (bootState === 'offline' || bootState === 'serverError') {
    const offline = bootState === 'offline';
    return (
      <View style={styles.offline}>
        <ThemedStatusBar />
        <Text style={styles.offlineTitle}>
          {t(offline ? 'app.offlineTitle' : 'app.serverErrorTitle')}
        </Text>
        <Text style={styles.offlineText}>
          {t(offline ? 'app.offlineText' : 'app.serverErrorText')}
        </Text>
        <TouchableOpacity
          style={styles.offlineButton}
          onPress={() => restoreSession(0)}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.offlineButtonText}>{t('app.retry')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.offlineLink}>{t('app.logout')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!session) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  if (!session.user?.onboardingCompleted) {
    return (
      <OnboardingScreen
        session={session}
        onCompleted={(nextSession: AppSession) => setSession(nextSession)}
      />
    );
  }

  return (
    <View style={styles.appShell}>
      <NavigationContainer theme={navigationTheme}>
        <TabNavigator
          user={session.user}
          token={session.token}
          recommendation={session.recommendation}
          onUserUpdate={handleUserUpdate}
          onRecommendationUpdate={handleRecommendationUpdate}
          onLogout={handleLogout}
        />
      </NavigationContainer>
      <GlobalAICoach
        user={session.user}
        token={session.token}
        recommendation={session.recommendation}
        onUserUpdate={handleUserUpdate}
        onRecommendationUpdate={handleRecommendationUpdate}
      />
    </View>
  );
}

const createStyles = (c: typeof dark) =>
  StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accent,
  },
  splashTitle: {
    color: c.onAccent,
    fontSize: 24,
    fontWeight: '900',
  },
  appShell: {
    flex: 1,
    backgroundColor: c.background,
  },
  offline: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: c.background,
  },
  offlineTitle: {
    color: c.text,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 8,
  },
  offlineText: {
    color: c.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
  },
  offlineButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 14,
    marginBottom: 16,
  },
  offlineButtonText: {
    color: c.onAccent,
    fontSize: 16,
    fontWeight: '900',
  },
  offlineLink: {
    color: c.textMuted,
    fontSize: 14,
    fontWeight: '800',
  },
});
