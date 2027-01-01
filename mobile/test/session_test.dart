import 'package:duayen_study/lesson/session.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const choices = ['a','b','c','d','e'];
  const items = [('First', choices, 1, 'A'),('Second', choices, 2, 'B')];
  test('Only accepted answers invoke grading, exactly once', () {
    var calls = 0;
    final session = PracticeSession(items, (answer,key) {
      calls++;
      return answer == key;
    });
    session.answer(1, 0);
    session.answer(1, 2);
    expect(session.resume, 0);
    expect(session.blankCount, 1);
    expect(session.missed, [1]);
    expect(session.answers[1], 0);
    session.answer(0, 1);
    expect(session.isCorrect(0), isTrue);
    expect(session.correctCount, 1);
    expect(session.blankCount, 0);
    expect(calls, 2);
  });
  test('Reject malformed input without mutating the session', () {
    final session = PracticeSession(items, (_, _) => throw StateError('core'));
    expect(() => session.answer(0, 5), throwsRangeError);
    expect(() => session.answer(2, 1), throwsRangeError);
    expect(() => session.answer(0, 0), throwsStateError);
    expect(session.blankCount, 2);
    expect(session.answers, isEmpty);
    expect(() => session.answers[0] = 0, throwsUnsupportedError);
    expect(() => session.questions.first.$2.clear(), throwsUnsupportedError);
  });
  test('Bookmarks are independent of grading and isolated by session', () {
    final a = PracticeSession(items, (v,k) => v == k);
    final b = PracticeSession(items, (v,k) => v == k);
    a.toggleBookmark(0);
    a.answer(0, 1);
    expect(a.resume, 1);
    expect(a.bookmarks, {0});
    expect(b.bookmarks, isEmpty);
    expect(b.answers, isEmpty);
    a.toggleBookmark(0);
    expect(a.bookmarks, isEmpty);
  });
}
