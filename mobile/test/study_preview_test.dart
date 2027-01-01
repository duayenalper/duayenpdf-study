import 'package:duayen_study/design/sample.dart';
import 'package:duayen_study/lesson/session.dart';
import 'package:duayen_study/study_preview.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  for (final width in [320.0, 390.0, 768.0]) {
    testWidgets('Design tour $width', (tester) async {
      tester.view.physicalSize = Size(width, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(MaterialApp(home: StudyPreview(
        session: PracticeSession(sampleQuestions, (a,b) => a==b),
        workspace: (_) => const Scaffold(body: Text('Workspace')),
      )));
      Future<void> tap(String title) async {
        final target=find.text(title).last;
        await tester.ensureVisible(target);
        await tester.pumpAndSettle();
        await tester.tap(target);
        await tester.pumpAndSettle();
        expect(tester.takeException(),isNull);
      }
      for(final name in ['Dersler','Çöz','Plan','Gelişim','Bugün']){
        await tap(name);
      }
      await tap('Derse başla');
      await tap('20');
      expect(find.text('Doğru!'), findsOneWidget);
      await tap('Sonraki soru');
      await tap('Özet');
      expect(find.text('1 doğru · 0 yanlış · 4 boş'), findsOneWidget);
      await tap('Çalışmaya dön');
      await tap('Önizleme');
      await tap('Çalışma alanını aç');
      expect(find.text('Workspace'), findsOneWidget);
    });
  }
}
