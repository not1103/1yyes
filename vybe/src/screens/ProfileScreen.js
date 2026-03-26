import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { useProfile, useFollowStatus } from '../hooks/useProfile';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../lib/theme';
import EmptyState from '../components/EmptyState';
import LoadingScreen from '../components/LoadingScreen';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 2;
const GRID_COLUMNS = 3;
const GRID_ITEM_SIZE = (SCREEN_WIDTH - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const { user, signOut } = useAuth();

  // If a userId is passed via route params, show that user's profile.
  // Otherwise, show the logged-in user's own profile.
  const profileUserId = route.params?.userId ?? user?.id;
  const isOwnProfile = profileUserId === user?.id;

  const { profile, posts, loading, error, refetch } = useProfile(profileUserId);
  const {
    isFollowing,
    toggleFollow,
    loading: followLoading,
  } = useFollowStatus(user?.id, profileUserId);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  }, [signOut]);

  const renderGridItem = useCallback(
    ({ item }) => (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
        style={styles.gridItem}
      >
        <Image
          source={{ uri: item.image_url }}
          style={styles.gridImage}
          resizeMode="cover"
        />
        {/* Multi-image indicator */}
        {item.is_carousel && (
          <View style={styles.carouselBadge} pointerEvents="none">
            <Ionicons name="copy-outline" size={14} color={COLORS.white} />
          </View>
        )}
      </TouchableOpacity>
    ),
    [navigation]
  );

  const stats = useMemo(
    () => [
      { label: 'Posts', value: profile?.posts_count ?? 0 },
      { label: 'Followers', value: profile?.followers_count ?? 0 },
      { label: 'Following', value: profile?.following_count ?? 0 },
    ],
    [profile]
  );

  const ProfileHeader = useMemo(() => {
    if (!profile) return null;

    return (
      <View style={styles.profileSection}>
        {/* Top row: avatar + stats */}
        <View style={styles.topRow}>
          <Image
            source={
              profile.avatar_url
                ? { uri: profile.avatar_url }
                : require('../assets/default-avatar.png')
            }
            style={styles.avatar}
          />
          <View style={styles.statsRow}>
            {stats.map((stat) => (
              <TouchableOpacity
                key={stat.label}
                style={styles.statItem}
                activeOpacity={0.7}
                onPress={() => {
                  if (stat.label === 'Followers') {
                    navigation.navigate('FollowList', {
                      userId: profileUserId,
                      tab: 'followers',
                    });
                  } else if (stat.label === 'Following') {
                    navigation.navigate('FollowList', {
                      userId: profileUserId,
                      tab: 'following',
                    });
                  }
                }}
              >
                <Text style={styles.statValue}>
                  {formatCount(stat.value)}
                </Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Bio */}
        <View style={styles.bioSection}>
          {profile.display_name ? (
            <Text style={styles.displayName}>{profile.display_name}</Text>
          ) : null}
          {profile.bio ? (
            <Text style={styles.bio}>{profile.bio}</Text>
          ) : null}
          {profile.website ? (
            <Text style={styles.website} numberOfLines={1}>
              {profile.website}
            </Text>
          ) : null}
        </View>

        {/* Action Buttons — conditional on isOwnProfile */}
        <View style={styles.actionRow}>
          {isOwnProfile ? (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnFlex]}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('EditProfile')}
              >
                <Text style={styles.actionBtnText}>Edit Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionBtnIcon}
                activeOpacity={0.7}
                onPress={handleSignOut}
              >
                <Ionicons
                  name="log-out-outline"
                  size={18}
                  color={COLORS.text}
                />
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  styles.actionBtnFlex,
                  isFollowing ? styles.actionBtnOutline : styles.actionBtnPrimary,
                ]}
                activeOpacity={0.7}
                onPress={toggleFollow}
                disabled={followLoading}
              >
                {followLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={isFollowing ? COLORS.text : COLORS.white}
                  />
                ) : (
                  <Text
                    style={[
                      styles.actionBtnText,
                      !isFollowing && styles.actionBtnTextWhite,
                    ]}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { marginLeft: SPACING.sm }]}
                activeOpacity={0.7}
                onPress={() =>
                  navigation.navigate('DirectMessage', { userId: profileUserId })
                }
              >
                <Text style={styles.actionBtnText}>Message</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Grid/List toggle tabs */}
        <View style={styles.tabBar}>
          <TouchableOpacity style={[styles.tab, styles.tabActive]} activeOpacity={0.7}>
            <Ionicons name="grid-outline" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.tab} activeOpacity={0.7}>
            <Ionicons
              name="person-outline"
              size={22}
              color={COLORS.textTertiary}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }, [
    profile,
    stats,
    isOwnProfile,
    isFollowing,
    followLoading,
    navigation,
    profileUserId,
    handleSignOut,
    toggleFollow,
  ]);

  if (loading) return <LoadingScreen />;

  if (error) {
    return (
      <View style={[styles.screen, { paddingTop: Math.max(insets.top, 16) }]}>
        <EmptyState
          icon="alert-circle-outline"
          title="Something went wrong"
          message={error}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {/* Header bar */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        {!isOwnProfile && (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            hitSlop={12}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={26} color={COLORS.text} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerUsername} numberOfLines={1}>
          {profile?.username ?? ''}
        </Text>
        {isOwnProfile && (
          <TouchableOpacity
            activeOpacity={0.7}
            hitSlop={12}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="menu-outline" size={26} color={COLORS.text} />
          </TouchableOpacity>
        )}
      </View>

      {/* Grid */}
      <FlatList
        data={posts}
        renderItem={renderGridItem}
        keyExtractor={(item) => item.id}
        numColumns={GRID_COLUMNS}
        columnWrapperStyle={styles.gridRow}
        ListHeaderComponent={() => ProfileHeader}
        ListEmptyComponent={
          <EmptyState
            icon="camera-outline"
            title={isOwnProfile ? 'Share Photos' : 'No Posts Yet'}
            message={
              isOwnProfile
                ? "When you share photos, they'll appear on your profile."
                : "This user hasn't posted anything yet."
            }
          />
        }
        showsVerticalScrollIndicator={false}
        onRefresh={refetch}
        refreshing={loading}
      />
    </View>
  );
}

function formatCount(n) {
  if (n == null) return '0';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 10_000) return (n / 1_000).toFixed(0) + 'K';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.borderLight,
  },
  backBtn: {
    marginRight: SPACING.sm,
  },
  headerUsername: {
    flex: 1,
    fontSize: FONT_SIZE.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  profileSection: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: COLORS.surfaceSecondary,
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: SPACING.xl,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  bioSection: {
    paddingBottom: SPACING.md,
  },
  displayName: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  bio: {
    fontSize: FONT_SIZE.md,
    color: COLORS.text,
    lineHeight: 20,
  },
  website: {
    fontSize: FONT_SIZE.md,
    color: COLORS.link,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: SPACING.md,
  },
  actionBtn: {
    height: 36,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  actionBtnFlex: {
    flex: 1,
  },
  actionBtnPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  actionBtnOutline: {
    backgroundColor: COLORS.surfaceSecondary,
    borderColor: COLORS.border,
  },
  actionBtnText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  actionBtnTextWhite: {
    color: COLORS.white,
  },
  actionBtnIcon: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginLeft: SPACING.sm,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 0.5,
    borderTopColor: COLORS.borderLight,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  tabActive: {
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.text,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  gridItem: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    marginBottom: GRID_GAP,
  },
  gridImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.surfaceSecondary,
  },
  carouselBadge: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
  },
});
