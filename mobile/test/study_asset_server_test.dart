import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:duayen_study/study_asset_server.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final manifest = jsonEncode({
    'index.html': {'file': 'app.html', 'mime': 'text/html; charset=utf-8'},
    'kitaplik/index.html': {
      'file': 'library.html',
      'mime': 'text/html; charset=utf-8',
    },
    'study-core.wasm': {'file': 'core.wasm', 'mime': 'application/wasm'},
  });

  test('serves only bundled assets from the loopback origin', () async {
    final opened = <String>[];
    final server = await StudyAssetServer.start(
      manifest: manifest,
      bindPort: 0,
      nativeGrades: {'abi': 1, 'grades': [[0]]},
      read: (file) async {
        opened.add(file);
        return Uint8List.fromList(utf8.encode(file));
      },
    );
    final client = HttpClient();
    addTearDown(() async {
      client.close(force: true);
      await server.close();
    });

    Future<({int status, HttpHeaders headers, String body})> request(
      String path, {
      String method = 'GET',
      String? host,
    }) async {
      final outbound = await client.openUrl(
        method,
        server.origin.resolve(path),
      );
      if (host != null) outbound.headers.set(HttpHeaders.hostHeader, host);
      final response = await outbound.close();
      return (
        status: response.statusCode,
        headers: response.headers,
        body: await utf8.decoder.bind(response).join(),
      );
    }

    final entry = await request('/');
    expect(entry.status, 200);
    expect(entry.body, 'app.html');
    expect(entry.headers.value(HttpHeaders.cacheControlHeader), 'no-store');
    expect(
      entry.headers.value('Content-Security-Policy'),
      contains("frame-src 'self'"),
    );
    expect((await request('/kitaplik/index.html?v=1')).body, 'library.html');
    final binary = await request('/study-core.wasm', method: 'HEAD');
    expect(binary.body, isEmpty);
    expect(binary.headers.contentType?.mimeType, 'application/wasm');
    expect((await request('/sw.js')).status, 404);
    final native = await request('/native/grades.json');
    expect(native.status, 200);
    expect(jsonDecode(native.body), {'abi': 1, 'grades': [[0]]});
    expect((await request('/missing.pdf')).status, 404);
    expect((await request('/', method: 'POST')).status, 405);
    expect((await request('/', host: 'example.test')).status, 403);
    expect(opened, ['app.html', 'library.html', 'core.wasm']);
  });

  test('rejects an incomplete pack at startup', () async {
    await expectLater(
      StudyAssetServer.start(
        manifest: '{}',
        bindPort: 0,
        read: (_) async => Uint8List(0),
      ),
      throwsFormatException,
    );
  });
}
