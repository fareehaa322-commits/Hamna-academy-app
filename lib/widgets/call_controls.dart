// Clearly labelled in-call controls.
//
// This is deliberately a separate widget from the WebRTC screen: the
// old screen-share control was an unlabelled icon hidden inside the
// whiteboard toolbar, and the main controls were one non-wrapping Row
// that could overflow a narrow phone. Share Screen is first here,
// then Mute, and every control wraps instead of being clipped.
import 'package:flutter/material.dart';

import '../localization.dart';
import '../theme.dart';

class CallControls extends StatelessWidget {
  final bool video;
  final bool muted;
  final bool cameraOn;
  final bool sharingScreen;
  final bool screenShareBusy;
  final bool boardOpen;
  final bool speakerOn;
  final VoidCallback onShareScreen;
  final VoidCallback onToggleMute;
  final VoidCallback onToggleCamera;
  final VoidCallback onSwitchCamera;
  final VoidCallback onToggleWhiteboard;
  final VoidCallback onShareFile;
  final VoidCallback onAddPerson;
  final VoidCallback onToggleSpeaker;
  final VoidCallback onReport;
  final VoidCallback onEndCall;

  const CallControls({
    super.key,
    required this.video,
    required this.muted,
    required this.cameraOn,
    required this.sharingScreen,
    required this.screenShareBusy,
    required this.boardOpen,
    required this.speakerOn,
    required this.onShareScreen,
    required this.onToggleMute,
    required this.onToggleCamera,
    required this.onSwitchCamera,
    required this.onToggleWhiteboard,
    required this.onShareFile,
    required this.onAddPerson,
    required this.onToggleSpeaker,
    required this.onReport,
    required this.onEndCall,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Wrap(
        alignment: WrapAlignment.center,
        spacing: 4,
        runSpacing: 8,
        children: [
          _control(
            key: const ValueKey('call-share-screen'),
            icon: sharingScreen ? Icons.stop_screen_share : Icons.screen_share,
            label: sharingScreen ? 'Stop Sharing' : 'Share Screen',
            selected: sharingScreen,
            busy: screenShareBusy,
            onPressed: screenShareBusy ? null : onShareScreen,
          ),
          _control(
            icon: muted ? Icons.mic_off : Icons.mic,
            label: muted ? 'Unmute' : 'Mute',
            selected: muted,
            onPressed: onToggleMute,
          ),
          if (video)
            _control(
              icon: cameraOn ? Icons.videocam : Icons.videocam_off,
              label: cameraOn ? 'Camera Off' : 'Camera On',
              selected: !cameraOn,
              onPressed: onToggleCamera,
            ),
          _control(
            icon: Icons.draw,
            label: 'Whiteboard',
            selected: boardOpen,
            onPressed: onToggleWhiteboard,
          ),
          _control(
            key: const ValueKey('call-add-person'),
            icon: Icons.person_add_alt_1,
            label: 'Add Person',
            onPressed: onAddPerson,
          ),
          _control(
            icon: Icons.attach_file,
            label: 'Share File',
            onPressed: onShareFile,
          ),
          if (video)
            _control(
              icon: Icons.cameraswitch,
              label: 'Switch Camera',
              onPressed: onSwitchCamera,
            ),
          _control(
            icon: speakerOn ? Icons.volume_up : Icons.volume_down,
            label: 'Speaker',
            selected: speakerOn,
            onPressed: onToggleSpeaker,
          ),
          _control(
            icon: Icons.flag_outlined,
            label: 'Report',
            onPressed: onReport,
          ),
          _control(
            icon: Icons.call_end,
            label: 'End call',
            danger: true,
            onPressed: onEndCall,
          ),
        ],
      ),
    );
  }

  Widget _control({
    Key? key,
    required IconData icon,
    required String label,
    required VoidCallback? onPressed,
    bool selected = false,
    bool danger = false,
    bool busy = false,
  }) {
    final background = danger
        ? Colors.red
        : selected
        ? HamnaColors.gold
        : Colors.white;
    final foreground = danger ? Colors.white : HamnaColors.navy;
    return SizedBox(
      key: key,
      width: 78,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconButton.filled(
            onPressed: onPressed,
            tooltip: tr(label),
            style: IconButton.styleFrom(
              backgroundColor: background,
              foregroundColor: foreground,
              disabledBackgroundColor: Colors.white54,
              minimumSize: const Size(52, 52),
            ),
            icon: busy
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.5),
                  )
                : Icon(icon),
          ),
          const SizedBox(height: 4),
          SizedBox(
            height: 28,
            child: Text(
              tr(label),
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11,
                height: 1.1,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
