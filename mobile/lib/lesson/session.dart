import 'dart:collection';

import 'contract.dart';

class PracticeSession implements LessonSession {
  PracticeSession(List<Question> items, this._grade)
      : questions = List<Question>.unmodifiable(items.map((q) =>
            (q.$1, List<String>.unmodifiable(q.$2), q.$3, q.$4))) {
    if (questions.isEmpty) { throw ArgumentError('Empty lesson'); }
    for (final q in questions) {
      if (q.$2.length != 5) { throw ArgumentError('Expected A–E'); }
      RangeError.checkValidIndex(q.$3, q.$2);
    }
  }

  final GradeChoice _grade;
  @override
  final List<Question> questions;
  final _answers = <int,int>{};
  final _correct = <int>{};
  final _bookmarks = <int>{};

  @override
  Map<int,int> get answers => UnmodifiableMapView(_answers);
  @override
  Set<int> get bookmarks => UnmodifiableSetView(_bookmarks);
  @override
  List<int> get missed => List.unmodifiable(
      _answers.keys.where((i) => !_correct.contains(i)));
  @override
  int get correctCount => _correct.length;
  @override
  int get blankCount => questions.length - _answers.length;
  @override
  int get resume {
    for (var i = 0; i < questions.length; i++) {
      if (!_answers.containsKey(i)) return i;
    }
    return 0;
  }

  @override
  bool isCorrect(int index) => _correct.contains(index);

  @override
  void answer(int index, int choice) {
    final question = questions[index];
    RangeError.checkValidIndex(choice, question.$2);
    if (_answers.containsKey(index)) return;
    final correct = _grade(choice, question.$3);
    _answers[index] = choice;
    if (correct) _correct.add(index);
  }

  @override
  void toggleBookmark(int index) {
    RangeError.checkValidIndex(index, questions);
    if (!_bookmarks.add(index)) _bookmarks.remove(index);
  }
}
