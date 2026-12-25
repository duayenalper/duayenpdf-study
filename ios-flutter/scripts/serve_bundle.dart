import 'dart:io';

import 'package:duayen_study/study_asset_server.dart';

Future<void> main(List<String> args) async {
  final directory = Directory.fromUri(
    Platform.script.resolve('../assets/study/'),
  );
  final server = await StudyAssetServer.start(
    manifest: await File('${directory.path}/manifest.json').readAsString(),
    read: (file) => File('${directory.path}/files/$file').readAsBytes(),
    bindPort: args.isEmpty ? StudyAssetServer.port : int.parse(args.single),
  );
  stdout.writeln(server.origin);
}
