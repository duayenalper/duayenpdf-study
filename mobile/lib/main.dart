import 'dart:convert';
import 'dart:io';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart' show MaterialApp, ThemeData, ColorScheme;
import 'package:flutter/services.dart';

import 'design/sample.dart';
import 'lesson/session.dart';
import 'study_preview.dart';

import 'study_asset_server.dart';
import 'native_study_core.dart';

void main() {
  final core = NativeStudyCore.open();
  runApp(MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'Duayen Study',
    theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: leaf)),
    home: StudyPreview(
      workspace: (_) => const StudyApp(),
      session: PracticeSession(sampleQuestions, core.isCorrect),
    ),
  ));
}

class StudyApp extends StatefulWidget {
  const StudyApp({super.key});

  @override
  State<StudyApp> createState() => _StudyAppState();
}

class _StudyAppState extends State<StudyApp> {
  static const _student = [
    ('today', 'Bugün', CupertinoIcons.house),
    ('library', 'Kitaplık', CupertinoIcons.book),
    ('solve', 'Defterim', CupertinoIcons.pencil_outline),
    ('program', 'Plan', CupertinoIcons.calendar),
    ('progress', 'Gelişim', CupertinoIcons.chart_bar),
  ];
  static const _coach = [
    ('coach-programs', 'Programlar', CupertinoIcons.calendar),
    ('coach-reports', 'Raporlar', CupertinoIcons.chart_bar),
    ('profile', 'Profil', CupertinoIcons.person),
  ];
  StudyAssetServer? _server;
  MethodChannel? _channel;
  bool _failed = false;
  bool _loaded = false;
  bool _starting = false;
  bool _showTabs = false;
  bool _coachRole = false;
  String _currentTab = 'today';

  @override
  void initState() {
    super.initState();
    _start();
  }

  Future<void> _start() async {
    if (_starting) return;
    if (!Platform.isIOS && !Platform.isAndroid) {
      setState(() => _failed = true);
      return;
    }
    _starting = true;
    try {
      final server = await StudyAssetServer.start(
        nativeGrades: NativeStudyCore.open().standardGrades,
        manifest: await rootBundle.loadString('assets/study/manifest.json'),
        read: (file) async {
          final data = await rootBundle.load('assets/study/files/$file');
          return data.buffer.asUint8List(
            data.offsetInBytes,
            data.lengthInBytes,
          );
        },
      );
      if (!mounted) {
        await server.close();
        return;
      }
      setState(() => _server = server);
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    } finally {
      _starting = false;
    }
  }

  void _connect(int viewId) {
    final channel = MethodChannel('duayen.study/view/$viewId');
    _channel = channel;
    channel.setMethodCallHandler((call) async {
      if (!mounted) return;
      if (call.method == 'loaded') {
        setState(() {
          _loaded = true;
          _failed = false;
        });
      }
      if (call.method == 'loadFailed') setState(() => _failed = true);
      if (call.method == 'workspace' && call.arguments is String) {
        _updateWorkspace(call.arguments as String);
      }
    });
    _load();
  }

  void _updateWorkspace(String message) {
    try {
      final state = jsonDecode(message) as Map<String, dynamic>;
      final role = state['role'];
      final tab = state['tab'];
      if ((role != 'student' && role != 'coach') || tab is! String) return;
      setState(() {
        _coachRole = role == 'coach';
        _showTabs = state['visible'] == true;
        if ((_coachRole ? _coach : _student).any((item) => item.$1 == tab)) {
          _currentTab = tab;
        }
      });
    } on FormatException {
      return;
    } on TypeError {
      return;
    }
  }

  Future<void> _load() async {
    try {
      await _channel?.invokeMethod<void>('load');
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  void _retry() {
    setState(() {
      _failed = false;
      _loaded = false;
    });
    if (_server == null) {
      _start();
    } else {
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final server = _server;
    final tabs = _coachRole ? _coach : _student;
    final selected = tabs.indexWhere((item) => item.$1 == _currentTab);
    return PopScope(
      canPop: !Platform.isAndroid,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && Platform.isAndroid) _channel?.invokeMethod<void>('back');
      },
      child: CupertinoPageScaffold(
        child: SafeArea(
          child: Column(
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: CupertinoButton(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('‹  Önizlemeye dön'),
                ),
              ),
              Expanded(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (server != null && Platform.isIOS)
                      UiKitView(
                        viewType: 'duayen.study/local',
                        creationParams: server.origin.toString(),
                        creationParamsCodec: const StandardMessageCodec(),
                        onPlatformViewCreated: _connect,
                      ),
                    if (server != null && Platform.isAndroid)
                      AndroidView(
                        viewType: 'duayen.study/local',
                        creationParams: server.origin.toString(),
                        creationParamsCodec: const StandardMessageCodec(),
                        onPlatformViewCreated: _connect,
                      ),
                    if (!_loaded || _failed)
                      ColoredBox(
                        color: CupertinoColors.systemBackground.resolveFrom(
                          context,
                        ),
                        child: Center(
                          child: _failed
                              ? Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Text('Study başlatılamadı.'),
                                    CupertinoButton(
                                      onPressed: _retry,
                                      child: const Text('Yeniden dene'),
                                    ),
                                  ],
                                )
                              : Semantics(
                                  label: 'Study açılıyor',
                                  child: const CupertinoActivityIndicator(),
                                ),
                        ),
                      ),
                  ],
                ),
              ),
              if (_showTabs && _loaded && !_failed)
                CupertinoTabBar(
                  currentIndex: selected < 0 ? 0 : selected,
                  onTap: (index) =>
                      _channel?.invokeMethod<void>('navigate', tabs[index].$1),
                  items: [
                    for (final item in tabs)
                      BottomNavigationBarItem(
                        icon: Icon(item.$3),
                        label: item.$2,
                      ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _channel?.setMethodCallHandler(null);
    _server?.close();
    super.dispose();
  }
}
