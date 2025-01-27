import 'package:flutter/material.dart';
import 'package:pakistan_law_assistant/app_theme.dart';
import 'package:pakistan_law_assistant/features/chat/presetation/chat_screen.dart';

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'LegalAI Chat',
      theme: appTheme,
      home: const ChatScreen(),
      debugShowCheckedModeBanner: false,
    );
  }
}
