import 'package:equatable/equatable.dart';

class ChatMessage extends Equatable {
  final String id;
  final String content;
  final bool isUser;
  final ChatMessageStatus status;
  final String? error;

  const ChatMessage({
    required this.id,
    required this.content,
    required this.isUser,
    required this.status,
    this.error,
  });

  ChatMessage copyWith({
    String? id,
    String? content,
    bool? isUser,
    ChatMessageStatus? status,
    String? error,
  }) {
    return ChatMessage(
      id: id ?? this.id,
      content: content ?? this.content,
      isUser: isUser ?? this.isUser,
      status: status ?? this.status,
      error: error ?? this.error,
    );
  }

  @override
  List<Object?> get props {
    return [
      id,
      content,
      isUser,
      status,
      error,
    ];
  }

  @override
  String toString() {
    return 'ChatMessage(id: $id, content: $content, isUser: $isUser, status: $status, error: $error)';
  }
}

enum ChatMessageStatus {
  sent,
  searching,
  generating,
  completed,
  error,
}

enum SocketConnectionState {
  connecting,
  connected,
  disconnected,
}

enum ChatErrorType {
  rateLimit('Rate limit exceeded'),
  timeout('Request timed out'),
  network('Network error'),
  unknown('An unknown error occurred');

  final String message;
  const ChatErrorType(this.message);
}
