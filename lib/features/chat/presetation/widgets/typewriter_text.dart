import 'package:flutter/material.dart';
import 'dart:async';

class TypewriterText extends StatefulWidget {
  final String text;
  final VoidCallback onTypingProgress;
  final bool shouldAnimate;
  final String messageId;

  const TypewriterText({
    super.key,
    required this.text,
    required this.onTypingProgress,
    required this.messageId,
    this.shouldAnimate = true,
  });

  @override
  State<TypewriterText> createState() => _TypewriterTextState();
}

// Store animation state globally
final _completedAnimations = <String>{};

class _TypewriterTextState extends State<TypewriterText>
    with AutomaticKeepAliveClientMixin {
  late String _displayedText;
  Timer? _timer;
  late int _charIndex;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _charIndex = 0;
    _displayedText = '';

    if (widget.shouldAnimate &&
        !_completedAnimations.contains(widget.messageId)) {
      _startAnimation();
    } else {
      _displayedText = widget.text;
    }
  }

  void _startAnimation() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(milliseconds: 50), (timer) {
      if (_charIndex < widget.text.length) {
        setState(() {
          _displayedText += widget.text[_charIndex];
          _charIndex++;
        });
        widget.onTypingProgress();
      } else {
        _completedAnimations.add(widget.messageId);
        _timer?.cancel();
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return Text(
      _completedAnimations.contains(widget.messageId)
          ? widget.text
          : _displayedText,
      style: const TextStyle(
        fontSize: 16,
        height: 1.5,
      ),
    );
  }
}
