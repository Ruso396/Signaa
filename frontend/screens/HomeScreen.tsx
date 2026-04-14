import React, { useRef, useCallback } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import AvatarView, { AvatarViewRef } from '@/components/AvatarView';
import ChatInput from '@/components/ChatInput';
import { processText } from '@/services/api';

export default function HomeScreen() {
  const avatarRef = useRef<AvatarViewRef>(null);

  const handleSend = useCallback(
    async (text: string) => {
      try {
        const { gestures } = await processText(text);
        if (gestures.length > 0) {
          avatarRef.current?.playSequence(gestures);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to process text';
        Alert.alert('Error', msg);
      }
    },
    []
  );

  return (
    <View style={styles.container}>
      <View style={styles.avatarSection}>
        <AvatarView ref={avatarRef} />
      </View>
      <ChatInput onSend={handleSend} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  avatarSection: {
    flex: 1,
    minHeight: 200,
  },
});
