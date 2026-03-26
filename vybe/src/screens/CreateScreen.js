import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function CreateScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user } = useAuth();

  const [image, setImage] = useState(null);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [posting, setPosting] = useState(false);

  const pickImage = useCallback(async (fromCamera = false) => {
    try {
      const permMethod = fromCamera
        ? ImagePicker.requestCameraPermissionsAsync
        : ImagePicker.requestMediaLibraryPermissionsAsync;

      const { status } = await permMethod();
      if (status !== 'granted') {
        Alert.alert(
          'Permission needed',
          `Please allow access to your ${fromCamera ? 'camera' : 'photo library'} in Settings.`
        );
        return;
      }

      const launchMethod = fromCamera
        ? ImagePicker.launchCameraAsync
        : ImagePicker.launchImageLibraryAsync;

      const result = await launchMethod({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        // Resize to reasonable dimensions for upload
        const manipulated = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [{ resize: { width: 1080 } }],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );
        setImage(manipulated.uri);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  }, []);

  const handlePost = useCallback(async () => {
    if (!image) {
      Alert.alert('No photo', 'Please select a photo to post.');
      return;
    }
    if (!user) return;

    setPosting(true);
    try {
      // 1. Upload image to Supabase Storage
      const fileExt = 'jpg';
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const response = await fetch(image);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from('posts')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // 2. Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from('posts').getPublicUrl(fileName);

      // 3. Create post record
      const { error: insertError } = await supabase.from('posts').insert({
        user_id: user.id,
        image_url: publicUrl,
        caption: caption.trim() || null,
        location: location.trim() || null,
      });

      if (insertError) throw insertError;

      // Success — reset and go back to feed
      setImage(null);
      setCaption('');
      setLocation('');
      navigation.navigate('FeedTab');
    } catch (err) {
      Alert.alert('Post failed', err.message);
    } finally {
      setPosting(false);
    }
  }, [image, caption, location, user, navigation]);

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          hitSlop={12}
        >
          <Ionicons name="close" size={28} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Post</Text>
        <TouchableOpacity
          onPress={handlePost}
          activeOpacity={0.7}
          disabled={posting || !image}
        >
          {posting ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Text
              style={[
                styles.shareText,
                !image && styles.shareTextDisabled,
              ]}
            >
              Share
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Image Preview / Picker */}
        {image ? (
          <View style={styles.previewContainer}>
            <Image
              source={{ uri: image }}
              style={styles.previewImage}
              resizeMode="cover"
            />
            {/* Remove button — uses pointerEvents correctly */}
            <TouchableOpacity
              style={styles.removeImageBtn}
              activeOpacity={0.7}
              onPress={() => setImage(null)}
            >
              <Ionicons name="close-circle" size={28} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.pickerContainer}>
            {/*
              Decorative gradient overlay — pointerEvents="none" ensures
              it does NOT block touch events on buttons underneath (Android fix).
            */}
            <View style={styles.pickerDecoration} pointerEvents="none">
              <Ionicons
                name="image-outline"
                size={64}
                color={COLORS.textTertiary}
              />
              <Text style={styles.pickerHint}>Choose a photo to share</Text>
            </View>

            {/* Actual touchable buttons — these sit on top and receive touches */}
            <View style={styles.pickerActions}>
              <TouchableOpacity
                style={styles.pickerBtn}
                activeOpacity={0.7}
                onPress={() => pickImage(false)}
              >
                <Ionicons name="images-outline" size={24} color={COLORS.primary} />
                <Text style={styles.pickerBtnText}>Gallery</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.pickerBtn}
                activeOpacity={0.7}
                onPress={() => pickImage(true)}
              >
                <Ionicons name="camera-outline" size={24} color={COLORS.primary} />
                <Text style={styles.pickerBtnText}>Camera</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Caption */}
        <View style={styles.inputSection}>
          <TextInput
            style={styles.captionInput}
            placeholder="Write a caption..."
            placeholderTextColor={COLORS.textTertiary}
            value={caption}
            onChangeText={setCaption}
            multiline
            maxLength={2200}
            editable={!posting}
          />
        </View>

        {/* Location */}
        <TouchableOpacity
          style={styles.optionRow}
          activeOpacity={0.7}
          onPress={() => {
            // In a full app, open a location search modal
            Alert.prompt
              ? Alert.prompt('Add Location', '', (text) => setLocation(text))
              : Alert.alert('Location', 'Location picker coming soon.');
          }}
        >
          <Ionicons name="location-outline" size={22} color={COLORS.text} />
          <Text style={styles.optionText}>
            {location || 'Add location'}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={COLORS.textTertiary}
          />
        </TouchableOpacity>
      </ScrollView>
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
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  shareText: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.primary,
  },
  shareTextDisabled: {
    color: COLORS.textTertiary,
  },
  content: {
    flexGrow: 1,
  },
  previewContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    backgroundColor: COLORS.black,
  },
  previewImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
  },
  removeImageBtn: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    // This button IS interactive, so no pointerEvents="none"
  },
  pickerContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerDecoration: {
    // CRITICAL: pointerEvents="none" is set on the component prop above.
    // This prevents this decorative overlay from blocking touches on Android.
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerHint: {
    fontSize: FONT_SIZE.md,
    color: COLORS.textTertiary,
    marginTop: SPACING.md,
  },
  pickerActions: {
    flexDirection: 'row',
    // These buttons sit on top of the decoration and must receive touch events
    zIndex: 1,
    marginTop: 120,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    marginHorizontal: SPACING.sm,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  pickerBtnText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  inputSection: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.borderLight,
  },
  captionInput: {
    fontSize: FONT_SIZE.lg,
    color: COLORS.text,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.borderLight,
  },
  optionText: {
    flex: 1,
    fontSize: FONT_SIZE.md,
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
});
