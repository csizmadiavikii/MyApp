import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, TouchableOpacity, StyleSheet, Image } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import AddScreen from '../screens/AddScreen';
import CycleScreen from '../screens/CycleScreen';
import ProfileScreen from '../screens/ProfileScreen';
import StatsScreen from '../screens/StatsScreen';
import RewardsScreen from '../screens/RewardsScreen';

import homeIcon from '../assets/images/home.png';
import workoutIcon from '../assets/images/barbell.png';
import plusIcon from '../assets/images/plus.png';
import { useI18n } from '../i18n/I18nContext';
import { useStyles, useTheme } from '../theme/ThemeContext';

const Tab = createBottomTabNavigator();

export default function TabNavigator({
  user,
  token,
  recommendation,
  onUserUpdate,
  onRecommendationUpdate,
  onLogout,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  return (
    <Tab.Navigator

      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,

        tabBarItemStyle: {
          marginTop: 15,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.tabInactive,
      }}
    >
      <Tab.Screen
        name="Home"
        options={{
          tabBarAccessibilityLabel: t('common.tabs.home'),
          tabBarIcon: HomeIcon,
        }}
      >
        {props => (
          <HomeScreen
            {...props}
            user={user}
            token={token}
            initialRecommendation={recommendation}
            onUserUpdate={onUserUpdate}
            onRecommendationUpdate={onRecommendationUpdate}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Workout"
        options={{
          tabBarAccessibilityLabel: t('common.tabs.workout'),
          tabBarIcon: WorkoutIcon,
        }}
      >
        {props => (
          <WorkoutScreen
            {...props}
            user={user}
            recommendation={recommendation}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Add"
        options={{
          tabBarIcon: NoIcon,
          tabBarButton: AddTabButton,
        }}
      >
        {props => (
          <AddScreen
            {...props}
            token={token}
            onUserUpdate={onUserUpdate}
            onRecommendationUpdate={onRecommendationUpdate}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Cycle"
        options={{
          tabBarAccessibilityLabel: t('common.tabs.cycle'),
          tabBarIcon: CycleIcon,
        }}
      >
        {props => (
          <CycleScreen {...props} user={user} token={token} />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Profile"
        options={{
          tabBarAccessibilityLabel: t('common.tabs.profile'),
          tabBarIcon: ProfileIcon,
        }}
      >
        {props => (
          <ProfileScreen
            {...props}
            user={user}
            token={token}
            onUserUpdate={onUserUpdate}
            onRecommendationUpdate={onRecommendationUpdate}
            onLogout={onLogout}
          />
        )}
      </Tab.Screen>

      {                                                                       }
      <Tab.Screen name="Stats" options={hiddenTabOptions}>
        {props => (
          <StatsScreen
            {...props}
            user={user}
            token={token}
            onUserUpdate={onUserUpdate}
            onRecommendationUpdate={onRecommendationUpdate}
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Rewards" options={hiddenTabOptions}>
        {props => <RewardsScreen {...props} user={user} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

const hiddenTabOptions = {
  tabBarButton: () => null,
  tabBarItemStyle: { display: 'none' },
};

function NoIcon() {
  return null;
}

function ImageIcon({ source, focused }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <Image
      source={source}
      style={[styles.icon, { tintColor: focused ? colors.accent : colors.tabInactive }]}
    />
  );
}

function HomeIcon({ focused }) {
  return <ImageIcon source={homeIcon} focused={focused} />;
}

function WorkoutIcon({ focused }) {
  return <ImageIcon source={workoutIcon} focused={focused} />;
}

function ProfileIcon({ focused }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const color = focused ? colors.accent : colors.tabInactive;
  return (
    <View style={styles.profileIconWrap}>
      <View style={[styles.profileIconHead, { borderColor: color }]} />
      <View style={[styles.profileIconBody, { borderColor: color }]} />
    </View>
  );
}

function AddTabButton(props) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  return (
    <TouchableOpacity
      {...props}
      style={styles.addButtonWrapper}
      accessibilityRole="button"
      accessibilityLabel={t('common.tabs.add')}
    >
      <View style={styles.addButton}>
        <Image source={plusIcon} style={styles.addIcon} />
      </View>
    </TouchableOpacity>
  );
}

function CycleIcon({ focused }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const color = focused ? colors.accent : colors.tabInactive;

  return (
    <View style={[styles.cycleIcon, { borderColor: color }]}>
      <View style={[styles.cycleDot, { backgroundColor: color }]} />
    </View>
  );
}

const createStyles = c =>
  StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    height: 70,
    backgroundColor: c.surface,
    borderRadius: 35,
    borderTopWidth: 0,
    elevation: 10,
    shadowColor: c.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },

  icon: {
    width: 25,
    height: 25,
  },

  cycleIcon: {
    width: 27,
    height: 27,
    borderRadius: 14,
    borderWidth: 2.3,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 3,
  },

  cycleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  addButtonWrapper: {
    top: -25,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addButton: {
    width: 65,
    height: 65,
    borderRadius: 32,
    backgroundColor: c.accent,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: c.accent,
    shadowOpacity: 0.28,
    shadowRadius: 10,
  },

  addIcon: {
    width: 30,
    height: 30,
    tintColor: c.onAccent,
  },

  profileIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileIconHead: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2.2,
    marginBottom: 2,
  },

  profileIconBody: {
    width: 21,
    height: 11,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    borderWidth: 2.2,
    borderBottomWidth: 0,
  },
});
