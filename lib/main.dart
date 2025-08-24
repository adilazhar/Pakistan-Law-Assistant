import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pakistan_law_assistant/my_app.dart';

void main() {
  runApp(
    const ProviderScope(
      child: MyApp(),
    ),
  );
}

// Make Sure that Ollama Is Running
// cd server -> npm run server
// Change the ip address in the chat_screen.dart
// Run the Flutter App
