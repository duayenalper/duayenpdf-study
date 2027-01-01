import 'dart:ffi';
import 'dart:io';

class NativeStudyCore {
  NativeStudyCore._(DynamicLibrary library)
    : _grade = library
          .lookupFunction<
            Uint32 Function(Uint16, Uint16),
            int Function(int, int)
          >('study_choice_grade') {
    final version = library.lookupFunction<Uint32 Function(), int Function()>(
      'study_grading_abi',
    )();
    if (version != 1) throw StateError('Study çekirdeği uyumsuz.');
  }

  factory NativeStudyCore.open() => NativeStudyCore._(
    Platform.isAndroid
        ? DynamicLibrary.open('libduayen_study_core.so')
        : DynamicLibrary.process(),
  );

  factory NativeStudyCore.fromLibrary(String path) =>
      NativeStudyCore._(DynamicLibrary.open(path));

  final int Function(int, int) _grade;
  static const _choices = [0, 65, 66, 67, 68, 69];

  bool isCorrect(int answer, int key) {
    RangeError.checkValueInInterval(answer, 0, 4);
    RangeError.checkValueInInterval(key, 0, 4);
    return _grade(_choices[answer + 1], _choices[key + 1]) == 1;
  }

  Map<String, Object> get standardGrades => {
    'abi': 1,
    'grades': [
      for (final answer in _choices)
        [for (final key in _choices) _grade(answer, key)],
    ],
  };
}
