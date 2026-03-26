import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { COLORS, SPACING, FONT_SIZE } from '../lib/theme';
import PostCard from '../components/PostCard';
import EmptyState from '../components/EmptyState';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STORY_SIZE = 68;

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 10;

  const fetchFeed = useCallback(
    async (isRefresh = false) => {
      if (!user) return;

      try {
        // Fetch posts from users the current user follows + own posts
        const { data, error } = await supabase
          .from('feed_posts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE);

        if (error) throw error;

        // Check which posts the current user has liked
        const postIds = (data ?? []).map((p) => p.id);
        let likedSet = new Set();

        if (postIds.length > 0) {
          const { data: likes } = await supabase
            .from('likes')
            .select('post_id')
            .eq('user_id', user.id)
            .in('post_id', postIds);

          likedSet = new Set((likes ?? []).map((l) => l.post_id));
        }

        const enriched = (data ?? []).map((p) => ({
          ...p,
          _userLiked: likedSet.has(p.id),
        }));

        setPosts(enriched);
        setHasMore((data ?? []).length === PAGE_SIZE);
      } catch (err) {
        console.warn('Feed fetch error:', err.message);
      } finally {
        setLoading(false);
        if (isRefresh) setRefreshing(false);
      }
    },
    [user]
  );

  const fetchStories = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('stories')
        .select('id, user_id, username, avatar_url')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(20);

      // Deduplicate by user_id
      const seen = new Set();
      const unique = (data ?? []).filter((s) => {
        if (seen.has(s.user_id)) return false;
        seen.add(s.user_id);
        return true;
      });
      setStories(unique);
    } catch (err) {
      console.warn('Stories fetch error:', err.message);
    }
  }, [user]);

  useEffect(() => {
    fetchFeed();
    fetchStories();
  }, [fetchFeed, fetchStories]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFeed(true);
    fetchStories();
  }, [fetchFeed, fetchStories]);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore || !hasMore || posts.length === 0) return;
    setLoadingMore(true);

    try {
      const lastPost = posts[posts.length - 1];
      const { data } = await supabase
        .from('feed_posts')
        .select('*')
        .lt('created_at', lastPost.created_at)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);

      if ((data ?? []).length < PAGE_SIZE) setHasMore(false);
      setPosts((prev) => [...prev, ...(data ?? [])]);
    } catch (err) {
      console.warn('Load more error:', err.message);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, posts]);

  const renderStoryItem = useCallback(
    ({ item }) => (
      <TouchableOpacity
        style={styles.storyItem}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('StoryViewer', { userId: item.user_id })}
      >
        <View style={styles.storyRing}>
          <Image
            source={
              item.avatar_url
                ? { uri: item.avatar_url }
                : require('../assets/default-avatar.png')
            }
            style={styles.storyAvatar}
          />
        </View>
        <Text style={styles.storyUsername} numberOfLines={1}>
          {item.username}
        </Text>
      </TouchableOpacity>
    ),
    [navigation]
  );

  const renderPostItem = useCallback(
    ({ item }) => (
      <PostCard
        post={item}
        currentUserId={user?.id}
        onPressProfile={(uid) =>
          navigation.navigate('UserProfile', { userId: uid })
        }
        onPressComments={(postId) =>
          navigation.navigate('Comments', { postId })
        }
      />
    ),
    [user, navigation]
  );

  const ListHeader = useCallback(
    () =>
      stories.length > 0 ? (
        <View style={styles.storiesContainer}>
          <FlatList
            data={stories}
            renderItem={renderStoryItem}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesList}
          />
          <View style={styles.storiesDivider} />
        </View>
      ) : null,
    [stories, renderStoryItem]
  );

  const ListFooter = useCallback(
    () =>
      loadingMore ? (
        <View style={styles.loadingMore}>
          <ActivityIndicator size="small" color={COLORS.textSecondary} />
        </View>
      ) : null,
    [loadingMore]
  );

  const ListEmpty = useCallback(
    () =>
      !loading ? (
        <EmptyState
          icon="people-outline"
          title="Welcome to Vybe!"
          message="Follow people to see their posts here, or tap + to share your first Vybe."
        />
      ) : null,
    [loading]
  );

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View
        style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}
      >
        <Text style={styles.headerTitle}>Vybe</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            activeOpacity={0.7}
            hitSlop={8}
            style={styles.headerBtn}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Ionicons name="heart-outline" size={26} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            hitSlop={8}
            onPress={() => navigation.navigate('Messages')}
          >
            <Ionicons
              name="paper-plane-outline"
              size={24}
              color={COLORS.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Feed */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPostItem}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={ListHeader}
          ListFooterComponent={ListFooter}
          ListEmptyComponent={ListEmpty}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          windowSize={7}
        />
      )}
    </View>
  );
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
  headerTitle: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerBtn: {
    marginRight: SPACING.xl,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storiesContainer: {
    backgroundColor: COLORS.surface,
  },
  storiesList: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  storyItem: {
    alignItems: 'center',
    marginRight: SPACING.lg,
    width: STORY_SIZE,
  },
  storyRing: {
    width: STORY_SIZE,
    height: STORY_SIZE,
    borderRadius: STORY_SIZE / 2,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  storyAvatar: {
    width: STORY_SIZE - 8,
    height: STORY_SIZE - 8,
    borderRadius: (STORY_SIZE - 8) / 2,
    backgroundColor: COLORS.surfaceSecondary,
  },
  storyUsername: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.text,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  storiesDivider: {
    height: 0.5,
    backgroundColor: COLORS.borderLight,
  },
  loadingMore: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
});
