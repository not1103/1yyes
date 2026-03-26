import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../lib/theme';

import FeedScreen from '../screens/FeedScreen';
import SearchScreen from '../screens/SearchScreen';
import CreateScreen from '../screens/CreateScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function HomeTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: COLORS.text,
        tabBarInactiveTintColor: COLORS.textTertiary,
        tabBarStyle: {
          borderTopWidth: 0.5,
          borderTopColor: COLORS.borderLight,
          backgroundColor: COLORS.surface,
          elevation: 0,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            FeedTab: focused ? 'home' : 'home-outline',
            SearchTab: focused ? 'search' : 'search-outline',
            CreateTab: focused ? 'add-circle' : 'add-circle-outline',
            ProfileTab: focused ? 'person-circle' : 'person-circle-outline',
          };
          return (
            <Ionicons
              name={icons[route.name] ?? 'ellipse-outline'}
              size={route.name === 'CreateTab' ? 30 : 26}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="FeedTab" component={FeedScreen} />
      <Tab.Screen name="SearchTab" component={SearchScreen} />
      <Tab.Screen
        name="CreateTab"
        component={CreateScreen}
        options={{ tabBarStyle: { display: 'none' } }}
      />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeTabs} />
      <Stack.Screen name="UserProfile" component={ProfileScreen} />
      <Stack.Screen
        name="PostDetail"
        component={PlaceholderScreen}
        options={{ title: 'Post' }}
      />
      <Stack.Screen
        name="Comments"
        component={PlaceholderScreen}
        options={{ presentation: 'modal', title: 'Comments' }}
      />
      <Stack.Screen
        name="StoryViewer"
        component={PlaceholderScreen}
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <Stack.Screen
        name="Notifications"
        component={PlaceholderScreen}
        options={{ title: 'Activity' }}
      />
      <Stack.Screen
        name="Messages"
        component={PlaceholderScreen}
        options={{ title: 'Messages' }}
      />
      <Stack.Screen
        name="DirectMessage"
        component={PlaceholderScreen}
        options={{ title: 'Chat' }}
      />
      <Stack.Screen
        name="EditProfile"
        component={PlaceholderScreen}
        options={{ title: 'Edit Profile' }}
      />
      <Stack.Screen
        name="Settings"
        component={PlaceholderScreen}
        options={{ title: 'Settings' }}
      />
      <Stack.Screen
        name="FollowList"
        component={PlaceholderScreen}
        options={{ title: '' }}
      />
    </Stack.Navigator>
  );
}

// Temporary placeholder for screens not yet implemented
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function PlaceholderScreen({ route }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        placeholderStyles.container,
        { paddingTop: Math.max(insets.top, 16) },
      ]}
    >
      <Text style={placeholderStyles.text}>
        {route.name} — Coming Soon
      </Text>
    </View>
  );
}

const placeholderStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  text: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
});
