import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE } from '../lib/theme';
import { supabase } from '../lib/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function PostCard({ post, currentUserId, onPressProfile, onPressComments }) {
  const [liked, setLiked] = useState(post._userLiked ?? false);
  const [likesCount, setLikesCount] = useState(post.likes_count ?? 0);
  const [likeLoading, setLikeLoading] = useState(false);

  const handleLike = useCallback(async () => {
    if (likeLoading || !currentUserId) return;
    setLikeLoading(true);

    // Optimistic update
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikesCount((c) => (wasLiked ? c - 1 : c + 1));

    try {
      if (wasLiked) {
        await supabase
          .from('likes')
          .delete()
          .eq('user_id', currentUserId)
          .eq('post_id', post.id);
      } else {
        await supabase
          .from('likes')
          .insert({ user_id: currentUserId, post_id: post.id });
      }
    } catch {
      // Revert on error
      setLiked(wasLiked);
      setLikesCount((c) => (wasLiked ? c + 1 : c - 1));
      Alert.alert('Error', 'Could not update like. Please try again.');
    } finally {
      setLikeLoading(false);
    }
  }, [liked, likeLoading, currentUserId, post.id]);

  const timeAgo = formatTimeAgo(post.created_at);

  return (
    <View style={styles.card}>
      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        activeOpacity={0.7}
        onPress={() => onPressProfile?.(post.user_id)}
      >
        <Image
          source={
            post.user_avatar_url
              ? { uri: post.user_avatar_url }
              : require('../assets/default-avatar.png')
          }
          style={styles.avatar}
        />
        <View style={styles.headerText}>
          <Text style={styles.username} numberOfLines={1}>
            {post.username ?? 'user'}
          </Text>
          {post.location ? (
            <Text style={styles.location} numberOfLines={1}>
              {post.location}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity activeOpacity={0.6} hitSlop={12}>
          <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Image */}
      <Image
        source={{ uri: post.image_url }}
        style={styles.postImage}
        resizeMode="cover"
      />

      {/* Actions */}
      <View style={styles.actions}>
        <View style={styles.actionsLeft}>
          <TouchableOpacity
            activeOpacity={0.6}
            onPress={handleLike}
            hitSlop={8}
            style={styles.actionBtn}
          >
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={26}
              color={liked ? COLORS.error : COLORS.text}
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.6}
            onPress={() => onPressComments?.(post.id)}
            hitSlop={8}
            style={styles.actionBtn}
          >
            <Ionicons name="chatbubble-outline" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.6} hitSlop={8} style={styles.actionBtn}>
            <Ionicons name="paper-plane-outline" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity activeOpacity={0.6} hitSlop={8}>
          <Ionicons name="bookmark-outline" size={24} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Likes count */}
      {likesCount > 0 ? (
        <Text style={styles.likesCount}>
          {likesCount.toLocaleString()} {likesCount === 1 ? 'like' : 'likes'}
        </Text>
      ) : null}

      {/* Caption */}
      {post.caption ? (
        <Text style={styles.caption}>
          <Text style={styles.captionUsername}>{post.username ?? 'user'}</Text>
          {'  '}
          {post.caption}
        </Text>
      ) : null}

      {/* Comments link */}
      {(post.comments_count ?? 0) > 0 ? (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onPressComments?.(post.id)}
        >
          <Text style={styles.viewComments}>
            View all {post.comments_count} comments
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Timestamp */}
      <Text style={styles.timestamp}>{timeAgo}</Text>
    </View>
  );
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    marginBottom: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceSecondary,
  },
  headerText: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  username: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  location: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  postImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    backgroundColor: COLORS.surfaceSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    marginRight: SPACING.lg,
  },
  likesCount: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  caption: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.text,
    paddingHorizontal: SPACING.lg,
    lineHeight: 20,
    marginBottom: SPACING.xs,
  },
  captionUsername: {
    fontWeight: '600',
  },
  viewComments: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  timestamp: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
});
