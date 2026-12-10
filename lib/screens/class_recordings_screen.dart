// Saved class recordings (private; teacher + student of the class).
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';

import '../app_state.dart';
import '../localization.dart';
import '../share_service.dart';
import '../widgets/common.dart';

class ClassRecordingsScreen extends StatefulWidget {
  const ClassRecordingsScreen({super.key});
  @override
  State<ClassRecordingsScreen> createState() => _ClassRecordingsScreenState();
}

class _ClassRecordingsScreenState extends State<ClassRecordingsScreen> {
  late Future<List<Map<String, dynamic>>> _future;

  @override
  void initState() {
    super.initState();
    _future = AppState.instance.classRecordings();
  }

  Future<void> _share(Map<String, dynamic> r) async {
    try {
      final bytes = await AppState.instance.supabase
          .downloadObject('class-recordings', '${r['storage_path']}');
      final dir = await getTemporaryDirectory();
      final file = File(
          '${dir.path}/hamna_recording_${r['recording_id']}.mp4');
      await file.writeAsBytes(bytes);
      await ShareService.shareFile(file.path,
          text: 'HAMNA class recording');
    } catch (e) {
      if (mounted) showSnack(context, 'Recording could not be shared: $e', error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Class Recordings'))),
      body: FutureBuilder<List<Map<String, dynamic>>>(
        future: _future,
        builder: (context, snap) {
          if (snap.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          final rows = snap.data ?? [];
          if (rows.isEmpty) {
            return Center(
                child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text(tr(
                  'No class recordings yet. Record during a video call and it will be saved here.')),
            ));
          }
          return ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: rows.length,
            itemBuilder: (context, i) {
              final r = rows[i];
              final mins = ((r['duration_seconds'] as num?) ?? 0) ~/ 60;
              final secs = ((r['duration_seconds'] as num?) ?? 0) % 60;
              return Card(
                child: ListTile(
                  leading: const Icon(Icons.video_library_outlined),
                  title: Text(tr(
                      '${r['teacher_name'] ?? 'Teacher'} • ${r['student_name'] ?? 'Student'}')),
                  subtitle: Text(
                      '${r['created_at']} • $mins:${secs.toString().padLeft(2, '0')}'),
                  trailing: IconButton(
                    icon: const Icon(Icons.share),
                    tooltip: tr('Share'),
                    onPressed: () => _share(r),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
