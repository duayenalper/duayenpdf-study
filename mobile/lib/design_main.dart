import 'package:flutter/material.dart';

import 'design/sample.dart';
import 'lesson/session.dart';
import 'study_preview.dart';

// UI sandbox: no FFI, WebView, network, disk or production credentials.
void main() {
  final session = PracticeSession(sampleQuestions, (answer, key) => answer == key);
  const scenario = String.fromEnvironment('SCENE', defaultValue: 'empty');
  if (scenario == 'partial' || scenario == 'complete') {
    session.answer(0, 0);
    session.toggleBookmark(0);
  }
  if (scenario == 'complete') {
    for (var i = 1; i < sampleQuestions.length; i++) {
      session.answer(i, sampleQuestions[i].$3);
    }
  }
  runApp(MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: leaf)),
    home: StudyPreview(
      session: session,
      workspace: (_) => Scaffold(
        appBar: AppBar(title: const Text('Tasarım modu')),
        body: const Center(child: Text('Bu modda gerçek kayıtlar kapalı.')),
      ),
    ),
  ));
}
