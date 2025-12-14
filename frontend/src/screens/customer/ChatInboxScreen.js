import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { chatAPI, handleAPIError } from '../../services/api';
import { createChatSocket } from '../../services/chatSocket';
import { Screen, ResponsiveContainer } from '../../components/layout';
import { colors, spacing } from '../../theme';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';

const ConversationItem = ({ conversation, onPress, style }) => {
  const { other_participant: otherUser, last_message: lastMessage, unread_count: unreadCount } = conversation;

  const title = otherUser?.name || otherUser?.email || 'Provider';
  const timestamp = lastMessage?.created_at
    ? new Date(lastMessage.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;
  const preview = lastMessage?.body || 'Say hello to get started';

  return (
    <TouchableOpacity style={[styles.conversationRow, style]} onPress={onPress}>
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarInitial}>{(title || '?').slice(0, 1).toUpperCase()}</Text>
      </View>
      <View style={styles.conversationContent}>
        <View style={styles.conversationHeader}>
          <Text numberOfLines={1} style={styles.conversationTitle}>{title}</Text>
          {timestamp ? <Text style={styles.timestamp}>{timestamp}</Text> : null}
        </View>
        <View style={styles.conversationFooter}>
          <Text numberOfLines={1} style={styles.previewText}>{preview}</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
    </TouchableOpacity>
  );
};

const ChatInboxScreen = ({ navigation }) => {
  const { token, user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const socketRef = useRef(null);

  const sortedConversations = useMemo(() => {
    return conversations
      .slice()
      .sort((a, b) => {
        const timeA = new Date(a?.last_message?.created_at || 0).getTime();
        const timeB = new Date(b?.last_message?.created_at || 0).getTime();
        return timeB - timeA;
      });
  }, [conversations]);

  const loadConversations = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await chatAPI.listConversations();
      setConversations(response.data.data || []);
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshConversations = useCallback(async () => {
    setIsRefreshing(true);
    try {
      setError(null);
      const response = await chatAPI.listConversations();
      setConversations(response.data.data || []);
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useFocusEffect(
    useCallback(() => {
      refreshConversations();
    }, [refreshConversations])
  );

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    const socket = createChatSocket(token);
    socketRef.current = socket;
    socket.connect();

    socket.on('chat:new_message', (message) => {
      if (!message) {
        return;
      }

      setConversations((prev) => {
        const next = prev.slice();
        const idx = next.findIndex((conv) => conv.conversation_id === message.conversation_id);

        if (idx >= 0) {
          const existing = next[idx];
          const unreadIncrement = message.sender_id === user?.user_id ? existing.unread_count : (existing.unread_count || 0) + 1;
          next[idx] = {
            ...existing,
            last_message: message,
            unread_count: unreadIncrement,
          };
        } else if (message.sender_id !== user?.user_id) {
          next.unshift({
            conversation_id: message.conversation_id,
            other_participant: message.sender || message.other_participant,
            last_message: message,
            unread_count: 1,
          });
        } else {
          refreshConversations();
        }

        return next;
      });
    });

    socket.on('chat:read_receipt', ({ conversationId, readerId }) => {
      if (!conversationId || readerId === user?.user_id) {
        return;
      }

      setConversations((prev) => prev.map((conv) => {
        if (conv.conversation_id !== conversationId) {
          return conv;
        }
        return {
          ...conv,
          unread_count: 0,
        };
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [refreshConversations, token, user?.user_id]);

  const handleConversationPress = useCallback((conversation) => {
    navigation.navigate('Chat', {
      otherUser: conversation.other_participant,
      conversationId: conversation.conversation_id,
    });

    setConversations((prev) => prev.map((conv) => (
      conv.conversation_id === conversation.conversation_id
        ? { ...conv, unread_count: 0 }
        : conv
    )));
  }, [navigation]);

  const { horizontalGutter, contentMaxWidth, sectionSpacing } = useResponsiveLayout();

  const listContentStyle = useMemo(
    () => [
      styles.listContent,
      {
        paddingHorizontal: horizontalGutter,
        paddingTop: Math.max(sectionSpacing * 0.5, spacing.lg),
      },
      contentMaxWidth ? { alignItems: 'center' } : null,
    ],
    [contentMaxWidth, horizontalGutter, sectionSpacing]
  );

  const conversationRowResponsiveStyle = useMemo(
    () =>
      contentMaxWidth
        ? { maxWidth: contentMaxWidth, width: '100%' }
        : null,
    [contentMaxWidth]
  );

  if (isLoading) {
    return (
      <Screen backgroundColor={colors.surface} contentStyle={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen backgroundColor={colors.surface}>
        <ResponsiveContainer includeBottomSpacing={false}>
          <View style={styles.centered}>
            <Ionicons name="chatbubbles-outline" size={48} color="#C7C7CC" />
            <Text style={styles.emptyTitle}>We ran into an issue</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadConversations}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </ResponsiveContainer>
      </Screen>
    );
  }

  const renderEmptyState = () => (
    <ResponsiveContainer includeBottomSpacing={false}>
      <View style={styles.centered}>
        <Ionicons name="chatbubble-ellipses-outline" size={48} color="#C7C7CC" />
        <Text style={styles.emptyTitle}>No messages yet</Text>
        <Text style={styles.emptySubtitle}>Messages from providers will appear here.</Text>
      </View>
    </ResponsiveContainer>
  );

  return (
    <Screen backgroundColor={colors.surface}>
      <Screen.FlatList
        data={sortedConversations}
        keyExtractor={(item) => item.conversation_id}
        renderItem={({ item }) => (
          <ConversationItem
            conversation={item}
            onPress={() => handleConversationPress(item)}
            style={conversationRowResponsiveStyle}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshConversations}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={listContentStyle}
        ListEmptyComponent={renderEmptyState}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: spacing.md,
  },
  conversationRow: {
    width: '100%',
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginBottom: spacing.xs,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#007AFF22',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: '#007AFF',
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  conversationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    flex: 1,
    marginRight: 8,
  },
  timestamp: {
    fontSize: 12,
    color: '#8E8E93',
  },
  conversationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewText: {
    flex: 1,
    fontSize: 14,
    color: '#8E8E93',
    marginRight: 8,
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#007AFF',
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default ChatInboxScreen;
