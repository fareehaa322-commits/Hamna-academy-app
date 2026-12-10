// System share sheet (WhatsApp, etc.) for the app / profiles.
import 'package:share_plus/share_plus.dart';

class ShareService {
  static const appText =
      'HAMNA International Quran Academy — live 1-on-1 online Quran '
      'classes for kids and adults. First class free.\n'
      'https://HamnaInternationalQuranAcademy.com\n'
      'App: https://app.hamnainternationalquranacademy.com';

  static Future<void> shareApp() =>
      SharePlus.instance.share(ShareParams(text: appText, subject: 'HAMNA International Quran Academy'));

  static Future<void> shareText(String text, {String? subject}) =>
      SharePlus.instance.share(ShareParams(text: text, subject: subject));

  static Future<void> shareFile(String path, {String? text}) =>
      SharePlus.instance.share(
          ShareParams(files: [XFile(path)], text: text));
}
