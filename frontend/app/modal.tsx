import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import AvatarView, { AvatarViewRef } from '@/components/AvatarView';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

export default function ModalScreen() {
  const avatarRef = useRef<AvatarViewRef | null>(null);
  const [text, setText] = useState('');
  const [gestures, setGestures] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onTranslateAndPlay = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${BACKEND_URL}/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: trimmed }),
      });

      if (!res.ok) {
        throw new Error(`Backend error: ${res.status}`);
      }

      const data: { gestures: string[] } = await res.json();
      const seq = Array.isArray(data.gestures) ? data.gestures : [];
      setGestures(seq);

      if (seq.length > 0) {
        avatarRef.current?.playSequence(seq);
      }
    } catch (e: any) {
      setError(e?.message ?? 'Failed to translate text');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ThemedView style={styles.container}>
        <View style={styles.avatarContainer}>
          <AvatarView ref={avatarRef} />
        </View>

        <View style={styles.panel}>
          <ThemedText type="title" style={styles.title}>
            AI Sign Language Translator
          </ThemedText>
          <ThemedText type="default" style={styles.subtitle}>
            Type Tanglish or English. We convert it to sign-language gloss and play the gestures on
            the avatar.
          </ThemedText>

          <TextInput
            style={styles.input}
            placeholder='Try: "vanakam", "good morning friend", "naan water venum"'
            placeholderTextColor="#999"
            multiline
            value={text}
            onChangeText={setText}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={onTranslateAndPlay}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText type="link" style={styles.buttonLabel}>
                Translate &amp; Play
              </ThemedText>
            )}
          </TouchableOpacity>

          {error ? (
            <ThemedText type="default" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}

          {gestures.length > 0 ? (
            <View style={styles.gestureRow}>
              {gestures.map((g, idx) => (
                <View key={`${g}-${idx}`} style={styles.gestureChip}>
                  <ThemedText type="defaultSemiBold">{g}</ThemedText>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  avatarContainer: {
    flex: 1.2,
    borderRadius: 16,
    overflow: 'hidden',
  },
  panel: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    opacity: 0.8,
  },
  input: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#555',
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  button: {
    marginTop: 8,
    borderRadius: 999,
    backgroundColor: '#4f46e5',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonLabel: {
    color: '#fff',
  },
  error: {
    color: '#f97373',
    marginTop: 4,
  },
  gestureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  gestureChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#666',
  },
});
