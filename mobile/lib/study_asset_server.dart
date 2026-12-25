import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

typedef StudyAssetReader = Future<Uint8List> Function(String file);

class StudyAssetServer {
  StudyAssetServer._(this._server, this._assets, this._read, this._grades);

  // The stable loopback origin is also the persistent WKWebView storage key.
  static const port = 42158;
  static const host = 'localhost';
  final HttpServer _server;
  final Map<String, ({String file, String mime})> _assets;
  final StudyAssetReader _read;
  final Uint8List? _grades;

  Uri get origin =>
      Uri(scheme: 'http', host: host, port: _server.port, path: '/');

  static Future<StudyAssetServer> start({
    required String manifest,
    required StudyAssetReader read,
    Map<String, Object>? nativeGrades,
    int bindPort = port,
  }) async {
    final decoded = jsonDecode(manifest) as Map<String, dynamic>;
    final assets = decoded.map((path, entry) {
      final fields = entry as Map<String, dynamic>;
      return MapEntry(path, (
        file: fields['file'] as String,
        mime: fields['mime'] as String,
      ));
    });
    if (![
      'index.html',
      'kitaplik/index.html',
      'study-core.wasm',
    ].every(assets.containsKey)) {
      throw const FormatException('Eksik Study paketi.');
    }
    final server = await HttpServer.bind(
      InternetAddress.loopbackIPv4,
      bindPort,
    );
    final result = StudyAssetServer._(
      server,
      assets,
      read,
      nativeGrades == null
          ? null
          : Uint8List.fromList(utf8.encode(jsonEncode(nativeGrades))),
    );
    server.listen(result._respond);
    return result;
  }

  Future<void> close() async => _server.close(force: true);

  Future<void> _respond(HttpRequest request) async {
    final response = request.response;
    try {
      if (request.headers.value(HttpHeaders.hostHeader) !=
          '$host:${_server.port}') {
        response.statusCode = HttpStatus.forbidden;
        return;
      }
      if (request.method != 'GET' && request.method != 'HEAD') {
        response.statusCode = HttpStatus.methodNotAllowed;
        response.headers.set('Allow', 'GET, HEAD');
        return;
      }
      final path = request.uri.pathSegments.join('/');
      final grades = _grades;
      if (path == 'native/grades.json' && grades != null) {
        response.headers.contentType = ContentType.json;
        response.headers.set(HttpHeaders.cacheControlHeader, 'no-store');
        response.contentLength = grades.length;
        if (request.method == 'GET') response.add(grades);
        return;
      }
      final asset = _assets[path.isEmpty ? 'index.html' : path];
      if (asset == null) {
        response.statusCode = HttpStatus.notFound;
        return;
      }
      late final Uint8List bytes;
      try {
        bytes = await _read(asset.file);
      } catch (_) {
        response.statusCode = HttpStatus.internalServerError;
        return;
      }
      response.headers.set(HttpHeaders.contentTypeHeader, asset.mime);
      response.headers.set(HttpHeaders.cacheControlHeader, 'no-store');
      response.headers.set('X-Content-Type-Options', 'nosniff');
      if (asset.mime.startsWith('text/html')) {
        response.headers.set(
          'Content-Security-Policy',
          "object-src 'none'; base-uri 'none'; connect-src 'self' blob: data:; "
              "frame-src 'self'; img-src 'self' data: blob:; form-action 'self'",
        );
      }
      response.contentLength = bytes.length;
      if (request.method == 'GET') response.add(bytes);
    } finally {
      await response.close();
    }
  }
}
