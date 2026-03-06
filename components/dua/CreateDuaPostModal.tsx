import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createDuaPost, type CreatePostInput } from '@/lib/duaFeed';

interface CreateDuaPostModalProps {
  visible: boolean;
  onClose: () => void;
  onPostCreated: () => void;
}

export default function CreateDuaPostModal({
  visible,
  onClose,
  onPostCreated,
}: CreateDuaPostModalProps) {
  const insets = useSafeAreaInsets();
  const [content, setContent] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setContent('');
    setAuthorName('');
    setIsAnonymous(false);
    setError(null);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleSubmit() {
    const trimmedContent = content.trim();
    const trimmedName = authorName.trim();

    if (!trimmedContent) {
      setError('Please enter your dua.');
      return;
    }
    if (!trimmedName && !isAnonymous) {
      setError('Please enter your name or post anonymously.');
      return;
    }

    const input: CreatePostInput = {
      content: trimmedContent,
      author_name: isAnonymous ? 'Anonymous' : trimmedName,
      is_anonymous: isAnonymous,
    };

    setLoading(true);
    setError(null);

    try {
      await createDuaPost(input);
      reset();
      onPostCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post dua. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} accessibilityLabel="Cancel">
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Share a Dua</Text>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              accessibilityLabel="Post dua"
            >
              {loading ? (
                <ActivityIndicator size="small" color="#1B5E20" />
              ) : (
                <Text style={styles.postText}>Post</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {/* Dua content */}
            <Text style={styles.label}>Your Dua</Text>
            <TextInput
              style={styles.contentInput}
              placeholder="Ask the brotherhood to make dua for..."
              placeholderTextColor="#AAAAAA"
              value={content}
              onChangeText={setContent}
              multiline
              maxLength={500}
              textAlignVertical="top"
              accessibilityLabel="Dua content"
            />
            <Text style={styles.charCount}>{content.length}/500</Text>

            {/* Author name */}
            {!isAnonymous && (
              <>
                <Text style={styles.label}>Your Name</Text>
                <TextInput
                  style={styles.nameInput}
                  placeholder="e.g. Abdullah"
                  placeholderTextColor="#AAAAAA"
                  value={authorName}
                  onChangeText={setAuthorName}
                  maxLength={50}
                  accessibilityLabel="Author name"
                />
              </>
            )}

            {/* Anonymous toggle */}
            <View style={styles.anonymousRow}>
              <View style={styles.anonymousTextContainer}>
                <Text style={styles.anonymousLabel}>Post Anonymously</Text>
                <Text style={styles.anonymousSubtitle}>
                  Your name will not be shown
                </Text>
              </View>
              <Switch
                value={isAnonymous}
                onValueChange={setIsAnonymous}
                trackColor={{ false: '#D0D0D0', true: '#4CAF50' }}
                thumbColor="#FFFFFF"
                accessibilityLabel="Toggle anonymous posting"
              />
            </View>

            {/* Error */}
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={{ height: insets.bottom + 24 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#F9F9F9',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  cancelText: {
    fontSize: 16,
    color: '#888',
  },
  postText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1B5E20',
  },
  body: {
    flex: 1,
    padding: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 6,
    marginTop: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contentInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    padding: 12,
    fontSize: 15,
    color: '#1A1A1A',
    minHeight: 120,
    lineHeight: 22,
  },
  charCount: {
    fontSize: 11,
    color: '#BBBBBB',
    textAlign: 'right',
    marginTop: 4,
  },
  nameInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    padding: 12,
    fontSize: 15,
    color: '#1A1A1A',
  },
  anonymousRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  anonymousTextContainer: {
    flex: 1,
  },
  anonymousLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  anonymousSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  errorBox: {
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#F44336',
  },
  errorText: {
    fontSize: 14,
    color: '#C62828',
  },
});
