import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pakistan_law_assistant/features/chat/data/chat_repository.dart';
import 'package:pakistan_law_assistant/features/chat/data/socket_client.dart';
import 'package:pakistan_law_assistant/features/chat/domain/chat_message.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:uuid/uuid.dart';

part 'providers.g.dart';

@riverpod
class ChatMessages extends _$ChatMessages {
  @override
  List<ChatMessage> build() => [];

  void addUserMessage(String content) {
    state = [
      ...state,
      ChatMessage(
        id: const Uuid().v4(),
        content: content,
        isUser: true,
        status: ChatMessageStatus.sent,
      ),
    ];
  }

  void updateLastBotMessage(
    String content, {
    ChatMessageStatus? status,
    String? error,
  }) {
    if (state.isEmpty) return;

    final lastBotMessage = state.lastWhere((msg) => !msg.isUser);
    final lastBotIndex = state.indexOf(lastBotMessage);

    if (lastBotIndex == -1) return;

    final updatedMessage = ChatMessage(
      id: lastBotMessage.id,
      content: content,
      isUser: false,
      status: status ??
          (error != null
              ? ChatMessageStatus.error
              : ChatMessageStatus.completed),
      error: error,
    );

    state = [
      ...state.sublist(0, lastBotIndex),
      updatedMessage,
      ...state.sublist(lastBotIndex + 1),
    ];
  }

  void addBotMessage({
    String content = '',
    ChatMessageStatus status = ChatMessageStatus.searching,
  }) {
    state = [
      ...state,
      ChatMessage(
        id: const Uuid().v4(),
        content: content,
        isUser: false,
        status: status,
      ),
    ];
  }

  void clearMessages() {
    state = [];
  }

  bool get isProcessing => state.any((msg) =>
      !msg.isUser &&
      (msg.status == ChatMessageStatus.searching ||
          msg.status == ChatMessageStatus.generating));
}

final socketClientProvider = Provider<SocketClient>((ref) {
  final client = SocketClient();
  ref.onDispose(() => client.dispose());
  return client;
});

final chatRepositoryProvider = Provider<ChatRepository>((ref) {
  final socketClient = ref.watch(socketClientProvider);
  return ChatRepository(socketClient);
});

final socketConnectionProvider =
    StateNotifierProvider<SocketConnectionNotifier, SocketConnectionState>(
        (ref) {
  return SocketConnectionNotifier();
});

class SocketConnectionNotifier extends StateNotifier<SocketConnectionState> {
  SocketConnectionNotifier() : super(SocketConnectionState.disconnected);

  void setConnectionState(SocketConnectionState newState) {
    state = newState;
  }
}
