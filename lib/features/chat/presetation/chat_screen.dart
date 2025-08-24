// lib/features/chat/presentation/chat_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pakistan_law_assistant/features/chat/data/providers.dart';
import 'package:pakistan_law_assistant/features/chat/domain/chat_message.dart';
import 'package:pakistan_law_assistant/features/chat/presetation/widgets/chat_input.dart';
import 'package:pakistan_law_assistant/features/chat/presetation/widgets/typewriter_text.dart';

class ChatScreen extends ConsumerStatefulWidget {
  const ChatScreen({super.key});

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends ConsumerState<ChatScreen> {
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _initializeSocket();
    _setupSocketListeners();
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _initializeSocket() {
    final socketClient = ref.read(socketClientProvider);
    // TODO: Replace with your socket URL
    socketClient.initialize('http://192.168.43.206:3000');
  }

  void _setupSocketListeners() {
    final repository = ref.read(chatRepositoryProvider);

    repository.messageStream.listen((message) {
      ref.read(chatMessagesProvider.notifier).updateLastBotMessage(message);
      _handleMessageAdded(); // Initial scroll to bottom when message starts
    });

    repository.statusStream.listen((status) {
      final type = status['type'] as String;
      if (type == 'searching') {
        ref.read(chatMessagesProvider.notifier).addBotMessage(
              status: ChatMessageStatus.searching,
            );
        _handleMessageAdded();
      } else if (type == 'generating') {
        ref.read(chatMessagesProvider.notifier).updateLastBotMessage(
              '',
              status: ChatMessageStatus.generating,
            );
      }
    });

    repository.errorStream.listen((error) {
      ref.read(chatMessagesProvider.notifier).updateLastBotMessage(
            '',
            error: error['message'] as String,
          );
    });
  }

  void _handleSendMessage(String message) {
    if (message.trim().isEmpty) return;

    ref.read(chatMessagesProvider.notifier).addUserMessage(message);
    ref.read(chatRepositoryProvider).sendMessage(message);
    _handleMessageAdded();
  }

  void _handleRetry(String message) {
    ref.read(chatRepositoryProvider).retry(message);
  }

  void _handleMessageAdded() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.jumpTo(_scrollController.position.maxScrollExtent);
      }
    });
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        final position = _scrollController.position;
        final maxScroll = position.maxScrollExtent;
        final currentScroll = position.pixels;

        // Only scroll if we're already near the bottom
        if (maxScroll - currentScroll < 150) {
          _scrollController.animateTo(
            position.maxScrollExtent,
            duration: const Duration(milliseconds: 100),
            curve: Curves.easeOut,
          );
        }
      }
    });
  }

  void _startNewChat() {
    ref.read(chatMessagesProvider.notifier).clearMessages();
  }

  Widget _buildMessageList() {
    final messages = ref.watch(chatMessagesProvider);

    if (messages.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(16.0),
          child: Text(
            'How can I help you with legal matters today?',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 16,
              color: Colors.grey,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      );
    }

    return ListView.builder(
      addAutomaticKeepAlives: true,
      controller: _scrollController,
      padding: const EdgeInsets.only(bottom: 16),
      itemCount: messages.length,
      itemBuilder: (context, index) {
        final message = messages[index];
        return _buildMessageItem(message);
      },
    );
  }

  Widget _buildMessageItem(ChatMessage message) {
    return Padding(
      padding: const EdgeInsets.only(top: 8, left: 16, right: 16),
      child: Column(
        crossAxisAlignment:
            message.isUser ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          Container(
            constraints: BoxConstraints(
              maxWidth: MediaQuery.of(context).size.width * 0.75,
            ),
            decoration: BoxDecoration(
              color: message.isUser
                  ? Theme.of(context).primaryColor.withOpacity(0.1)
                  : Colors.grey.withOpacity(0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            padding: const EdgeInsets.all(16),
            child: _buildMessageContent(message),
          ),
        ],
      ),
    );
  }

  Widget _buildMessageContent(ChatMessage message) {
    if (message.status == ChatMessageStatus.error) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            message.error ?? 'An error occurred',
            style: const TextStyle(color: Colors.red),
          ),
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: () => _handleRetry(message.content),
            child: const Text('Retry'),
          ),
        ],
      );
    }

    if (message.status == ChatMessageStatus.searching) {
      return const Text('Searching...');
    }

    if (message.status == ChatMessageStatus.generating) {
      return const Text('Generating...');
    }

    // For completed messages
    if (message.isUser) {
      return Text(
        message.content,
        style: const TextStyle(
          fontSize: 16,
          height: 1.5,
        ),
      );
    } else {
      return KeyedSubtree(
        key: ValueKey(message.id),
        child: TypewriterText(
          messageId: message.id,
          text: message.content.trim(),
          onTypingProgress: _scrollToBottom,
          shouldAnimate: message.status == ChatMessageStatus.completed,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isProcessing = ref.watch(chatMessagesProvider.notifier).isProcessing;

    return Scaffold(
      appBar: AppBar(
        title: const Text('LegalAI'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_square),
            onPressed: _startNewChat,
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: _buildMessageList(),
            ),
            Container(
              decoration: BoxDecoration(
                color: Theme.of(context).scaffoldBackgroundColor,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.05),
                    offset: const Offset(0, -1),
                    blurRadius: 5,
                  ),
                ],
              ),
              child: ChatInput(
                isLoading: isProcessing,
                onSend: _handleSendMessage,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
