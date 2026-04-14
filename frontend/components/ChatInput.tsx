import React, { useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/hooks/use-theme-color';

type Props = {
  onSend: (text: string) => Promise<void>;
  disabled?: boolean;
};

export default function ChatInput({ onSend, disabled }: Props) {

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const tint = useThemeColor({}, 'tint');
  const textColor = useThemeColor({}, 'text');

  const send = async () => {

    const trimmed = text.trim();

    if (!trimmed || sending || disabled) return;

    setSending(true);

    try {
      await onSend(trimmed);
      setText('');
    } finally {
      setSending(false);
    }

  };

  return (

    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >

      <View style={styles.container}>

        <TextInput
          style={[styles.input, { color: textColor }]}
          placeholder="Type message..."
          placeholderTextColor="#888"
          value={text}
          onChangeText={setText}
          editable={!disabled && !sending}
          multiline
          maxLength={500}
        />

        <Pressable
          onPress={send}
          disabled={!text.trim() || sending || disabled}
          style={({ pressed }) => [
            styles.sendBtn,
            { backgroundColor: tint },
            pressed && styles.pressed,
          ]}
        >

          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color="#fff" />
          )}

        </Pressable>

      </View>

    </KeyboardAvoidingView>

  );
}

const styles = StyleSheet.create({

  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },

  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: '#f1f1f1',
    fontSize: 16,
  },

  sendBtn: {
    marginLeft: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.7,
  },
});