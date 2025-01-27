import 'dart:async';
import 'package:pakistan_law_assistant/features/chat/data/socket_client.dart';

class ChatRepository {
  final SocketClient _socketClient;
  final _messageController = StreamController<String>.broadcast();
  final _statusController = StreamController<Map<String, dynamic>>.broadcast();
  final _errorController = StreamController<Map<String, dynamic>>.broadcast();

  ChatRepository(this._socketClient) {
    _setupSocketListeners();
  }

  void _setupSocketListeners() {
    _socketClient.socket.on('response', (data) {
      if (data is Map && data.containsKey('message')) {
        _messageController.add(data['message'] as String);
      }
    });

    _socketClient.socket.on('status', (data) {
      if (data is Map) {
        _statusController.add(data as Map<String, dynamic>);
      }
    });

    _socketClient.socket.on('error', (data) {
      if (data is Map) {
        _errorController.add(data as Map<String, dynamic>);
      }
    });
  }

  Stream<String> get messageStream => _messageController.stream;
  Stream<Map<String, dynamic>> get statusStream => _statusController.stream;
  Stream<Map<String, dynamic>> get errorStream => _errorController.stream;

  void sendMessage(String message) {
    _socketClient.socket.emit('message', message);
  }

  void retry(String message) {
    sendMessage(message);
  }

  void dispose() {
    _messageController.close();
    _statusController.close();
    _errorController.close();
  }
}
