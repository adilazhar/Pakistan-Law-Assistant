import 'package:flutter/material.dart';
import 'package:pakistan_law_assistant/features/chat/domain/chat_message.dart';
import 'package:pakistan_law_assistant/features/chat/presetation/widgets/typewriter_text.dart';

class ChatBubble extends StatelessWidget {
  final ChatMessage message;
  final VoidCallback? onRetry;

  const ChatBubble({
    super.key,
    required this.message,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: message.isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.75,
        ),
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: message.isUser
              ? Theme.of(context).primaryColor.withOpacity(0.1)
              : Colors.grey.withOpacity(0.1),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (message.status == ChatMessageStatus.error) ...[
              Text(message.error ?? 'An error occurred'),
              const SizedBox(height: 8),
              ElevatedButton(
                onPressed: onRetry,
                child: const Text('Retry'),
              ),
            ] else if (message.status == ChatMessageStatus.searching) ...[
              const Text('Searching...'),
            ] else if (message.status == ChatMessageStatus.generating) ...[
              const Text('Generating...'),
            ] else ...[
              TypewriterText(text: message.content),
            ],
          ],
        ),
      ),
    );
  }
}
