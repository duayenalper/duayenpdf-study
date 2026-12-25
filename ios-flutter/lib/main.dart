import 'dart:io';

import 'package:flutter/cupertino.dart';
import 'package:flutter/services.dart';

import 'study_asset_server.dart';

void main() =>
    runApp(const CupertinoApp(title: 'Duayen Study', home: StudyApp()));

class StudyApp extends StatefulWidget {
  const StudyApp({super.key});

  @override
  State<StudyApp> createState() => _StudyAppState();
}

class _StudyAppState extends State<StudyApp> {
  StudyAssetServer? _server;
  MethodChannel? _channel;
  bool _failed = false;
  bool _loaded = false;
  bool _starting = false;

  @override
  void initState() {
    super.initState();
    _start();
  }

  Future<void> _start() async {
    if (_starting) return;
    if (!Platform.isIOS) {
      setState(() => _failed = true);
      return;
    }
    _starting = true;
    try {
      final server = await StudyAssetServer.start(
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
    });
    _load();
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
    return CupertinoPageScaffold(
      child: SafeArea(
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (server != null)
              UiKitView(
                viewType: 'duayen.study/local',
                creationParams: server.origin.toString(),
                creationParamsCodec: const StandardMessageCodec(),
                onPlatformViewCreated: _connect,
              ),
            if (!_loaded || _failed)
              ColoredBox(
                color: CupertinoColors.systemBackground.resolveFrom(context),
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
    );
  }

  @override
  void dispose() {
    _channel?.setMethodCallHandler(null);
    _server?.close();
    super.dispose();
  }
}
