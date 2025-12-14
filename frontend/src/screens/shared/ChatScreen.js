import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHeaderHeight } from '@react-navigation/elements';
import { useAuth } from '../../context/AuthContext';
import { chatAPI, handleAPIError } from '../../services/api';
import { createChatSocket } from '../../services/chatSocket';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../../components/layout';
import { colors, spacing } from '../../theme';

const ChatScreen = ({ route, navigation }) => {
  const { user, token } = useAuth();
  const otherUser = useMemo(() => route.params?.otherUser ?? null, [route.params]);
  const otherUserId = otherUser?.user_id || otherUser?.userId;
  const initialConversationId = route.params?.conversationId;

  const [messages, setMessages] = useState([]);
  const [readMap, setReadMap] = useState({});
  const [composerValue, setComposerValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const { horizontalGutter, contentMaxWidth, sectionSpacing } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const socketRef = useRef(null);
  const conversationIdRef = useRef(null);
  const messageIdsRef = useRef(new Set());
  const listRef = useRef(null);

  useEffect(() => {
    if (initialConversationId && !conversationIdRef.current) {
      conversationIdRef.current = initialConversationId;
    }

    if (otherUser?.name) {
      navigation.setOptions({ title: otherUser.name });
    }
  }, [initialConversationId, navigation, otherUser?.name]);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (listRef.current?.scrollToEnd) {
        listRef.current.scrollToEnd({ animated: true });
      }
    });
  }, []);

  const upsertMessages = useCallback((incomingMessages) => {
    setMessages((prev) => {
      const combined = [...prev];
      const nextReadMap = {};
      incomingMessages.forEach((message) => {
        if (!message || !message.message_id) {
          return;
        }
        if (!messageIdsRef.current.has(message.message_id)) {
          messageIdsRef.current.add(message.message_id);
          combined.push(message);
        }
        nextReadMap[message.message_id] = message.sender_id === user?.user_id ? true : false;
      });

      const sorted = combined
        .slice()
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

      setReadMap((prevMap) => ({
        ...prevMap,
        ...nextReadMap,
      }));

      return sorted;
    });
    scrollToBottom();
  }, [scrollToBottom, user?.user_id]);

  const markMessagesAsRead = useCallback(async (conversationId, messageIds) => {
    if (!conversationId || !messageIds?.length) {
      return;
    }

    // Optimistic UI update
    setReadMap((prev) => {
      const next = { ...prev };
      messageIds.forEach((id) => {
        next[id] = true;
      });
      return next;
    });

    try {
      await chatAPI.markAsRead(conversationId, messageIds);
      if (socketRef.current) {
        socketRef.current.emit('chat:mark_read', { conversationId, messageIds });
      }
    } catch (err) {
      console.warn('Failed to mark messages as read', err);
    }
  }, []);

  const hydrateConversation = useCallback(async () => {
    if (!otherUserId) {
      setError('Missing participant information.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await chatAPI.fetchConversation(otherUserId);
      const { conversation_id: conversationId, messages: fetched } = response.data.data;
      conversationIdRef.current = conversationId;

      const orderedMessages = (fetched || [])
        .slice();
      messageIdsRef.current = new Set(orderedMessages.map((msg) => msg.message_id));

      const initialReadMap = {};
      const unreadIds = [];

      orderedMessages.forEach((msg) => {
        const isMine = msg.sender_id === user?.user_id;
        initialReadMap[msg.message_id] = isMine;
        if (!isMine) {
          unreadIds.push(msg.message_id);
        }
      });

      setMessages(orderedMessages);
      setReadMap(initialReadMap);

      if (unreadIds.length > 0) {
        markMessagesAsRead(conversationId, unreadIds);
      }

      scrollToBottom();
    } catch (err) {
      const message = handleAPIError(err);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [markMessagesAsRead, otherUserId, scrollToBottom, user?.user_id]);

  useEffect(() => {
    hydrateConversation();
  }, [hydrateConversation]);

  const handleIncomingMessage = useCallback(
    (message) => {
      if (!message) {
        return;
      }

      const isRelevantConversation =
        message.conversation_id &&
        conversationIdRef.current &&
        message.conversation_id === conversationIdRef.current;

      const isRelevantParticipant =
        !conversationIdRef.current &&
        (message.sender_id === otherUserId || message.sender_id === user?.user_id);

      if (!isRelevantConversation && !isRelevantParticipant) {
        return;
      }

      if (message.conversation_id && !conversationIdRef.current) {
        conversationIdRef.current = message.conversation_id;
      }

      upsertMessages([message]);

      if (message.sender_id !== user?.user_id) {
        const targetConversationId = message.conversation_id || conversationIdRef.current;
        markMessagesAsRead(targetConversationId, [message.message_id]);
      }
    },
    [markMessagesAsRead, otherUserId, upsertMessages, user?.user_id]
  );

  const handleReadReceiptEvent = useCallback(({ conversationId, messageIds }) => {
    if (!conversationId || !Array.isArray(messageIds)) {
      return;
    }

    const currentConversationId = conversationIdRef.current;
    if (!currentConversationId || conversationId !== currentConversationId) {
      return;
    }

    setReadMap((prev) => {
      const next = { ...prev };
      messageIds.forEach((id) => {
        next[id] = true;
      });
      return next;
    });
  }, []);

  useEffect(() => {
    if (!token || !otherUserId) {
      return undefined;
    }

    const socket = createChatSocket(token);
    socketRef.current = socket;

    socket.connect();
    socket.on('chat:new_message', handleIncomingMessage);
    socket.on('chat:read_receipt', handleReadReceiptEvent);

    return () => {
      socket.off('chat:new_message', handleIncomingMessage);
      socket.off('chat:read_receipt', handleReadReceiptEvent);
      socket.disconnect();
    };
  }, [handleIncomingMessage, handleReadReceiptEvent, otherUserId, token]);

  const handleSend = useCallback(async () => {
    if (!composerValue.trim() || !otherUserId) {
      return;
    }

    const draft = composerValue.trim();
    setComposerValue('');
    setIsSending(true);
    setError(null);

    try {
      const response = await chatAPI.sendMessage({
        recipient_id: otherUserId,
        body: draft,
      });

      const message = response.data.data;
      if (message?.conversation_id && !conversationIdRef.current) {
        conversationIdRef.current = message.conversation_id;
      }

      upsertMessages([message]);
    } catch (err) {
      const message = handleAPIError(err);
      setError(message);
      setComposerValue(draft);
    } finally {
      setIsSending(false);
    }
  }, [composerValue, otherUserId, upsertMessages]);

  const messageRowResponsiveStyle = useMemo(
    () =>
      contentMaxWidth
        ? { maxWidth: contentMaxWidth, width: '100%', alignSelf: 'center' }
        : { width: '100%' },
    [contentMaxWidth]
  );

  const bottomInset = useMemo(
    () => Math.max(insets.bottom, spacing.md),
    [insets.bottom]
  );

  const listContentStyle = useMemo(
    () => [
      styles.listContent,
      {
        paddingHorizontal: horizontalGutter,
        paddingBottom: sectionSpacing + bottomInset + spacing.lg,
      },
      contentMaxWidth ? { alignItems: 'center' } : null,
    ],
    [bottomInset, contentMaxWidth, horizontalGutter, sectionSpacing]
  );

  const composerContainerStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingBottom: bottomInset,
    }),
    [bottomInset, horizontalGutter]
  );

  const renderMessage = ({ item }) => {
    const isMine = item.sender_id === user?.user_id;
    const statusLabel = isMine
      ? 'Sent'
      : readMap[item.message_id]
      ? 'Read'
      : 'Unread';

    const timestamp = new Date(item.created_at).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View
        style={[
          styles.messageRow,
          messageRowResponsiveStyle,
          isMine ? styles.rowRight : styles.rowLeft,
        ]}
      >
        <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
          <Text style={[styles.messageText, isMine && styles.messageTextMine]}>{item.body}</Text>
          <View style={styles.metaRow}>
            <Text style={[styles.metaText, isMine && styles.metaTextMine]}>{timestamp}</Text>
            <View style={styles.metaSeparator} />
            <Text style={[styles.metaText, !isMine && !readMap[item.message_id] && styles.metaTextUnread]}>
              {statusLabel}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderFooter = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}
      style={styles.composerAvoider}
    >
      <View style={[styles.composerContainer, composerContainerStyle]}>
        <TextInput
          style={styles.input}
          placeholder="Write a message..."
          value={composerValue}
          onChangeText={setComposerValue}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendButton, (!composerValue.trim() || isSending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!composerValue.trim() || isSending}
        >
          {isSending ? (
            <ActivityIndicator color={colors.textOnPrimary} />
          ) : (
            <Ionicons name="send" size={20} color={colors.textOnPrimary} />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  if (!otherUserId) {
    return (
      <Screen backgroundColor={colors.surfaceMuted} contentStyle={styles.flex}>
        <View style={[styles.centered, { paddingHorizontal: horizontalGutter }]}>
          <Text style={styles.errorText}>Unable to open chat: missing participant details.</Text>
        </View>
      </Screen>
    );
  }

  if (isLoading) {
    return (
      <Screen backgroundColor={colors.surfaceMuted} contentStyle={styles.flex}>
        <View style={[styles.centered, { paddingHorizontal: horizontalGutter }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen backgroundColor={colors.surfaceMuted} contentStyle={styles.flex}>
      {error ? (
        <View style={[styles.errorBanner, { paddingHorizontal: horizontalGutter }]}>
          <Ionicons name="alert-circle" size={18} color={colors.danger} style={styles.errorIcon} />
          <Text style={styles.errorBannerText}>{error}</Text>
          <TouchableOpacity onPress={hydrateConversation} style={styles.retryButton}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.message_id}
        renderItem={renderMessage}
        style={styles.list}
        contentContainerStyle={listContentStyle}
        onContentSizeChange={scrollToBottom}
        onLayout={scrollToBottom}
      />

      {renderFooter()}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: spacing.md,
  },
  messageRow: {
    width: '100%',
    alignSelf: 'stretch',
    marginBottom: spacing.md,
    flexDirection: 'row',
  },
  rowRight: {
    justifyContent: 'flex-end',
  },
  rowLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    color: colors.text,
  },
  messageTextMine: {
    color: colors.textOnPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  metaText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  metaTextMine: {
    color: 'rgba(255,255,255,0.8)',
  },
  metaTextUnread: {
    color: colors.danger,
  },
  metaSeparator: {
    width: spacing.xxs,
  },
  composerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
    fontSize: 16,
    marginRight: spacing.sm,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.borderStrong,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.danger,
  },
  errorIcon: {
    marginRight: spacing.xs,
  },
  errorBannerText: {
    flex: 1,
    color: colors.danger,
    fontSize: 14,
  },
  retryButton: {
    marginLeft: spacing.sm,
  },
  retryText: {
    color: colors.danger,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    color: colors.danger,
    textAlign: 'center',
  },
  composerAvoider: {
    width: '100%',
  },
});

export default ChatScreen;
