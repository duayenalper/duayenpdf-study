// No UI, persistence or FFI dependencies. Positions are local to one lesson.
typedef Question = (String, List<String>, int, String);
typedef GradeChoice = bool Function(int answer, int key);

abstract interface class LessonSession {
  List<Question> get questions;
  Map<int, int> get answers;
  Set<int> get bookmarks;
  List<int> get missed;
  int get correctCount;
  int get blankCount;
  int get resume;
  bool isCorrect(int index);
  void answer(int index, int choice);
  void toggleBookmark(int index);
}
