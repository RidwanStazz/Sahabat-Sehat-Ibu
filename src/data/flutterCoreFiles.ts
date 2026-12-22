export interface FlutterProjectFile {
  path: string;
  title: string;
  category: 'Konfigurasi' | 'Core & Data' | 'Halaman' | 'Panduan APK';
  language: 'yaml' | 'dart' | 'xml' | 'markdown' | 'text';
  description: string;
  content: string;
}

export const FLUTTER_CORE_FILES: FlutterProjectFile[] = [
  {
    path: 'STRUKTUR_PROYEK.txt',
    title: 'Struktur Folder Proyek',
    category: 'Konfigurasi',
    language: 'text',
    description: 'Susunan folder Flutter yang rapi, modular, dan mudah dirawat.',
    content: `sahabat_sehat_ibu/
├── pubspec.yaml
├── assets/
│   └── icon/
│       └── app_icon.jpg
├── android/
│   └── app/
│       └── src/
│           └── main/
│               └── AndroidManifest.xml
└── lib/
    ├── main.dart
    ├── theme/
    │   └── app_theme.dart
    ├── models/
    │   └── health_models.dart
    ├── services/
    │   ├── storage_service.dart
    │   └── notification_service.dart
    ├── providers/
    │   └── health_provider.dart
    └── screens/
        ├── home_screen.dart
        ├── medication_screen.dart
        ├── glucose_screen.dart
        ├── activity_history_screen.dart
        └── settings_screen.dart`,
  },
  {
    path: 'pubspec.yaml',
    title: 'pubspec.yaml',
    category: 'Konfigurasi',
    language: 'yaml',
    description: 'Daftar package Flutter offline, notifikasi lokal, WhatsApp launcher, dan font ramah lansia.',
    content: `name: sahabat_sehat_ibu
description: Aplikasi pemantau kesehatan harian dan pengingat obat ramah lansia.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.3.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8
  provider: ^6.1.2
  shared_preferences: ^2.3.3
  flutter_local_notifications: ^18.0.1
  timezone: ^0.10.0
  url_launcher: ^6.3.1
  intl: ^0.19.0
  fl_chart: ^0.70.1
  google_fonts: ^6.2.1
  image_picker: ^1.1.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^5.0.0
  flutter_launcher_icons: ^0.14.1

flutter_launcher_icons:
  android: true
  ios: false
  image_path: "assets/icon/app_icon.jpg"
  adaptive_icon_background: "#0F766E"
  adaptive_icon_foreground: "assets/icon/app_icon.jpg"

flutter:
  uses-material-design: true
  assets:
    - assets/icon/app_icon.jpg`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    title: 'AndroidManifest.xml (Izin Notifikasi & Telepon)',
    category: 'Konfigurasi',
    language: 'xml',
    description: 'Izin alarm obat tepat waktu, notifikasi air putih, telepon SOS, dan membuka WhatsApp.',
    content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.intent.action.DIAL" />
            <data android:scheme="tel" />
        </intent>
    </queries>

    <application
        android:label="Sahabat Sehat Ibu"
        android:name="\${applicationName}"
        android:icon="@mipmap/ic_launcher">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <meta-data
                android:name="io.flutter.embedding.android.NormalTheme"
                android:resource="@style/NormalTheme" />
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <receiver
            android:exported="false"
            android:name="com.dexterous.flutterlocalnotifications.ScheduledNotificationReceiver" />
        <receiver
            android:exported="false"
            android:name="com.dexterous.flutterlocalnotifications.ScheduledNotificationBootReceiver">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>

        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
    </application>
</manifest>`,
  },
  {
    path: 'lib/theme/app_theme.dart',
    title: 'app_theme.dart',
    category: 'Core & Data',
    language: 'dart',
    description: 'Tema warna Teal/Hijau Zamrud, Amber Hangat, Coral SOS, dan Off-White #F7F9FC.',
    content: `import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  static const Color canvas = Color(0xFFF7F9FC);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color primary = Color(0xFF0F766E);
  static const Color primarySoft = Color(0xFFCCFBF1);
  static const Color amber = Color(0xFFB45309);
  static const Color amberSoft = Color(0xFFFEF3C7);
  static const Color danger = Color(0xFFB91C1C);
  static const Color dangerSoft = Color(0xFFFEE2E2);
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textMuted = Color(0xFF475569);
  static const Color divider = Color(0xFFE2E8F0);
}

class AppTheme {
  static ThemeData build() {
    final base = ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: AppColors.canvas,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AppColors.primary,
        primary: AppColors.primary,
        surface: AppColors.surface,
        error: AppColors.danger,
      ),
    );

    return base.copyWith(
      textTheme: GoogleFonts.plusJakartaSansTextTheme(base.textTheme).apply(
        bodyColor: AppColors.textPrimary,
        displayColor: AppColors.textPrimary,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.canvas,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size(double.infinity, 56),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          textStyle: const TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      cardTheme: CardTheme(
        color: AppColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.divider, width: 1),
        ),
      ),
    );
  }
}`,
  },
  {
    path: 'lib/models/health_models.dart',
    title: 'health_models.dart',
    category: 'Core & Data',
    language: 'dart',
    description: 'Model data gula darah, obat, gejala, dan evaluasi status kesehatan ramah lansia.',
    content: `import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

enum GlucoseCategory { puasa, setelahMakan, sewaktu }

extension GlucoseCategoryExt on GlucoseCategory {
  String get label {
    switch (this) {
      case GlucoseCategory.puasa:
        return 'Puasa';
      case GlucoseCategory.setelahMakan:
        return '2 Jam Setelah Makan';
      case GlucoseCategory.sewaktu:
        return 'Sewaktu';
    }
  }
}

enum SymptomType { sehat, pusing, lemas, gemetar }

extension SymptomTypeExt on SymptomType {
  String get label {
    switch (this) {
      case SymptomType.sehat:
        return 'Sehat';
      case SymptomType.pusing:
        return 'Pusing';
      case SymptomType.lemas:
        return 'Lemas';
      case SymptomType.gemetar:
        return 'Gemetar';
    }
  }

  String get emoji {
    switch (this) {
      case SymptomType.sehat:
        return '😊';
      case SymptomType.pusing:
        return '😵‍💫';
      case SymptomType.lemas:
        return '😴';
      case SymptomType.gemetar:
        return '😰';
    }
  }
}

class GlucoseEvaluation {
  final String label;
  final String message;
  final Color color;
  final Color bgColor;
  final IconData icon;

  const GlucoseEvaluation({
    required this.label,
    required this.message,
    required this.color,
    required this.bgColor,
    required this.icon,
  });

  static GlucoseEvaluation evaluate(int value, GlucoseCategory category) {
    if (value < 70) {
      return const GlucoseEvaluation(
        label: 'Bahaya — Terlalu Rendah',
        message: 'Gula darah terlalu rendah! Segera minum manis sedikit dan hubungi anak ya Bu.',
        color: AppColors.danger,
        bgColor: AppColors.dangerSoft,
        icon: Icons.warning_amber_rounded,
      );
    }

    final normalMax = category == GlucoseCategory.puasa
        ? 125
        : category == GlucoseCategory.setelahMakan
            ? 179
            : 199;
    final warnMax = category == GlucoseCategory.puasa
        ? 180
        : category == GlucoseCategory.setelahMakan
            ? 239
            : 249;

    if (value <= normalMax) {
      return const GlucoseEvaluation(
        label: 'Normal — Sangat Bagus',
        message: 'Alhamdulillah gula darah Ibu bagus hari ini!',
        color: AppColors.primary,
        bgColor: Color(0xFFECFDF5),
        icon: Icons.check_circle_rounded,
      );
    }

    if (value <= warnMax) {
      return const GlucoseEvaluation(
        label: 'Waspada — Sedikit Tinggi',
        message: 'Sedikit tinggi, jangan lupa minum air putih dan istirahat ya Bu.',
        color: AppColors.amber,
        bgColor: AppColors.amberSoft,
        icon: Icons.info_rounded,
      );
    }

    return const GlucoseEvaluation(
      label: 'Bahaya — Terlalu Tinggi',
      message: 'Gula darah tinggi. Perbanyak air putih, istirahat, dan kabari anak/dokter ya Bu.',
      color: AppColors.danger,
      bgColor: AppColors.dangerSoft,
      icon: Icons.error_rounded,
    );
  }
}

class GlucoseRecord {
  final String id;
  final int value;
  final GlucoseCategory category;
  final DateTime timestamp;
  final String note;

  GlucoseRecord({
    required this.id,
    required this.value,
    required this.category,
    required this.timestamp,
    this.note = '',
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'value': value,
        'category': category.name,
        'timestamp': timestamp.toIso8601String(),
        'note': note,
      };

  factory GlucoseRecord.fromJson(Map<String, dynamic> json) => GlucoseRecord(
        id: json['id'] as String,
        value: json['value'] as int,
        category: GlucoseCategory.values.firstWhere(
          (e) => e.name == json['category'],
          orElse: () => GlucoseCategory.sewaktu,
        ),
        timestamp: DateTime.parse(json['timestamp'] as String),
        note: (json['note'] as String?) ?? '',
      );
}

class MedicationItem {
  final String id;
  final String name;
  final String dose;
  final int hour;
  final int minute;
  final String mealNote;
  final String shape; // 'tablet', 'kapsul', 'sirup', 'suntik'
  final bool enabled;
  final List<int> repeatDays; // 1=Sen ... 7=Min (DateTime.weekday)
  final String soundTone; // 'lembut', 'lonceng', 'getar_saja'
  final int reminderOffsetMinutes; // 0, 5, 10, 15
  final Map<String, bool> takenDates;

  MedicationItem({
    required this.id,
    required this.name,
    required this.dose,
    required this.hour,
    required this.minute,
    required this.mealNote,
    this.shape = 'tablet',
    this.enabled = true,
    List<int>? repeatDays,
    this.soundTone = 'lembut',
    this.reminderOffsetMinutes = 0,
    Map<String, bool>? takenDates,
  })  : repeatDays = repeatDays ?? const [1, 2, 3, 4, 5, 6, 7],
        takenDates = takenDates ?? {};

  String get timeLabel =>
      '\${hour.toString().padLeft(2, '0')}:\${minute.toString().padLeft(2, '0')}';

  bool isTakenOn(String dateKey) => takenDates[dateKey] == true;

  bool isScheduledToday() => repeatDays.contains(DateTime.now().weekday);

  String get daysSummary {
    if (repeatDays.length >= 7) return 'Setiap hari';
    if (repeatDays.length == 5 &&
        !repeatDays.contains(6) &&
        !repeatDays.contains(7)) {
      return 'Senin – Jumat';
    }
    const labels = {1: 'Sen', 2: 'Sel', 3: 'Rab', 4: 'Kam', 5: 'Jum', 6: 'Sab', 7: 'Min'};
    final sorted = [...repeatDays]..sort();
    return sorted.map((d) => labels[d] ?? '').where((e) => e.isNotEmpty).join(', ');
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'dose': dose,
        'hour': hour,
        'minute': minute,
        'mealNote': mealNote,
        'shape': shape,
        'enabled': enabled,
        'repeatDays': repeatDays,
        'soundTone': soundTone,
        'reminderOffsetMinutes': reminderOffsetMinutes,
        'takenDates': takenDates,
      };

  factory MedicationItem.fromJson(Map<String, dynamic> json) => MedicationItem(
        id: json['id'] as String,
        name: json['name'] as String,
        dose: json['dose'] as String,
        hour: json['hour'] as int,
        minute: json['minute'] as int,
        mealNote: json['mealNote'] as String,
        shape: (json['shape'] as String?) ?? 'tablet',
        enabled: (json['enabled'] as bool?) ?? true,
        repeatDays: (json['repeatDays'] as List<dynamic>?)
                ?.map((e) => e as int)
                .toList() ??
            const [1, 2, 3, 4, 5, 6, 7],
        soundTone: (json['soundTone'] as String?) ?? 'lembut',
        reminderOffsetMinutes: (json['reminderOffsetMinutes'] as int?) ?? 0,
        takenDates: Map<String, bool>.from(json['takenDates'] as Map? ?? {}),
      );
}

enum ActivityType { gula, obat, air, gejala, aktivitas, sos }

extension ActivityTypeExt on ActivityType {
  String get label {
    switch (this) {
      case ActivityType.gula:
        return 'Gula Darah';
      case ActivityType.obat:
        return 'Obat';
      case ActivityType.air:
        return 'Air Putih';
      case ActivityType.gejala:
        return 'Gejala';
      case ActivityType.aktivitas:
        return 'Aktivitas';
      case ActivityType.sos:
        return 'SOS Darurat';
    }
  }
}

class ActivityLogEntry {
  final String id;
  final ActivityType type;
  final String title;
  final String detail;
  final DateTime timestamp;
  final String severity; // 'info', 'ok', 'warn', 'urgent'

  ActivityLogEntry({
    required this.id,
    required this.type,
    required this.title,
    this.detail = '',
    required this.timestamp,
    this.severity = 'info',
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type.name,
        'title': title,
        'detail': detail,
        'timestamp': timestamp.toIso8601String(),
        'severity': severity,
      };

  factory ActivityLogEntry.fromJson(Map<String, dynamic> json) => ActivityLogEntry(
        id: json['id'] as String,
        type: ActivityType.values.firstWhere(
          (e) => e.name == json['type'],
          orElse: () => ActivityType.aktivitas,
        ),
        title: json['title'] as String,
        detail: (json['detail'] as String?) ?? '',
        timestamp: DateTime.parse(json['timestamp'] as String),
        severity: (json['severity'] as String?) ?? 'info',
      );
}`,
  },
  {
    path: 'lib/services/storage_service.dart',
    title: 'storage_service.dart',
    category: 'Core & Data',
    language: 'dart',
    description: 'Penyimpanan lokal 100% offline dengan SharedPreferences agar data tidak hilang.',
    content: `import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/health_models.dart';

class StorageService {
  static const _kRecords = 'sgi_records';
  static const _kMeds = 'sgi_meds';
  static const _kActivities = 'sgi_activities';
  static const _kFontScale = 'sgi_font_scale';
  static const _kWaterGlasses = 'sgi_water_glasses';
  static const _kWaterDate = 'sgi_water_date';
  static const _kSymptom = 'sgi_symptom';
  static const _kChildPhone = 'sgi_child_phone';
  static const _kChildName = 'sgi_child_name';
  static const _kMotherName = 'sgi_mother_name';

  Future<SharedPreferences> get _prefs => SharedPreferences.getInstance();

  Future<List<GlucoseRecord>> loadRecords() async {
    final p = await _prefs;
    final raw = p.getString(_kRecords);
    if (raw == null) return [];
    final list = jsonDecode(raw) as List<dynamic>;
    return list.map((e) => GlucoseRecord.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<void> saveRecords(List<GlucoseRecord> records) async {
    final p = await _prefs;
    await p.setString(_kRecords, jsonEncode(records.map((e) => e.toJson()).toList()));
  }

  Future<List<MedicationItem>> loadMedications() async {
    final p = await _prefs;
    final raw = p.getString(_kMeds);
    if (raw == null) {
      return [
        MedicationItem(
          id: 'med-1',
          name: 'Metformin 500 mg',
          dose: '1 tablet',
          hour: 7,
          minute: 0,
          mealNote: 'Sesudah makan',
          shape: 'tablet',
        ),
        MedicationItem(
          id: 'med-2',
          name: 'Metformin 500 mg',
          dose: '1 tablet',
          hour: 19,
          minute: 0,
          mealNote: 'Sesudah makan',
          shape: 'tablet',
        ),
      ];
    }
    final list = jsonDecode(raw) as List<dynamic>;
    return list.map((e) => MedicationItem.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<void> saveMedications(List<MedicationItem> meds) async {
    final p = await _prefs;
    await p.setString(_kMeds, jsonEncode(meds.map((e) => e.toJson()).toList()));
  }

  Future<List<ActivityLogEntry>> loadActivities() async {
    final p = await _prefs;
    final raw = p.getString(_kActivities);
    if (raw == null) return [];
    final list = jsonDecode(raw) as List<dynamic>;
    return list.map((e) => ActivityLogEntry.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<void> saveActivities(List<ActivityLogEntry> items) async {
    final p = await _prefs;
    await p.setString(_kActivities, jsonEncode(items.map((e) => e.toJson()).toList()));
  }

  Future<double> loadFontScale() async => (await _prefs).getDouble(_kFontScale) ?? 1.12;
  Future<void> saveFontScale(double value) async => (await _prefs).setDouble(_kFontScale, value);

  Future<int> loadWaterGlasses(String todayKey) async {
    final p = await _prefs;
    if (p.getString(_kWaterDate) != todayKey) {
      await p.setString(_kWaterDate, todayKey);
      await p.setInt(_kWaterGlasses, 0);
      return 0;
    }
    return p.getInt(_kWaterGlasses) ?? 0;
  }

  Future<void> saveWaterGlasses(String todayKey, int glasses) async {
    final p = await _prefs;
    await p.setString(_kWaterDate, todayKey);
    await p.setInt(_kWaterGlasses, glasses);
  }

  Future<String?> loadLastSymptom() async => (await _prefs).getString(_kSymptom);
  Future<void> saveLastSymptom(String name) async => (await _prefs).setString(_kSymptom, name);

  Future<Map<String, String>> loadContacts() async {
    final p = await _prefs;
    return {
      'motherName': p.getString(_kMotherName) ?? 'Ibu Siti',
      'childName': p.getString(_kChildName) ?? 'Rini (Anak)',
      'childPhone': p.getString(_kChildPhone) ?? '081234567890',
    };
  }

  Future<void> saveContacts({
    required String motherName,
    required String childName,
    required String childPhone,
  }) async {
    final p = await _prefs;
    await p.setString(_kMotherName, motherName);
    await p.setString(_kChildName, childName);
    await p.setString(_kChildPhone, childPhone);
  }
}`,
  },
  {
    path: 'lib/services/notification_service.dart',
    title: 'notification_service.dart',
    category: 'Core & Data',
    language: 'dart',
    description: 'Penjadwalan alarm lokal harian yang lembut untuk minum obat dan air putih.',
    content: `import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;
import '../models/health_models.dart';

class NotificationService {
  static final NotificationService instance = NotificationService._();
  NotificationService._();

  final FlutterLocalNotificationsPlugin _plugin = FlutterLocalNotificationsPlugin();

  Future<void> init() async {
    tz.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation('Asia/Jakarta'));

    const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
    const settings = InitializationSettings(android: androidInit);
    await _plugin.initialize(settings);

    await _plugin
        .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
        ?.requestNotificationsPermission();
  }

  Future<void> scheduleDailyMedication(MedicationItem med) async {
    await cancelMedication(med.id);
    if (!med.enabled || med.repeatDays.isEmpty) return;

    final playSound = med.soundTone != 'getar_saja';
    final details = NotificationDetails(
      android: AndroidNotificationDetails(
        'medication_reminders_\${med.soundTone}',
        'Pengingat Minum Obat',
        channelDescription: 'Alarm lembut untuk jadwal minum obat Ibu',
        importance: Importance.high,
        priority: Priority.high,
        playSound: playSound,
        enableVibration: true,
      ),
    );

    final now = tz.TZDateTime.now(tz.local);
    for (final day in med.repeatDays) {
      var scheduled = tz.TZDateTime(
        tz.local,
        now.year,
        now.month,
        now.day,
        med.hour,
        med.minute,
      ).subtract(Duration(minutes: med.reminderOffsetMinutes));

      while (scheduled.weekday != day || scheduled.isBefore(now)) {
        scheduled = scheduled.add(const Duration(days: 1));
      }

      await _plugin.zonedSchedule(
        (med.id.hashCode + day).abs(),
        'Waktunya Minum Obat, Bu',
        '\${med.name} — \${med.dose} (\${med.mealNote})',
        scheduled,
        details,
        androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        matchDateTimeComponents: DateTimeComponents.dayOfWeekAndTime,
      );
    }
  }

  Future<void> scheduleWaterReminder(int everyHours) async {
    const details = NotificationDetails(
      android: AndroidNotificationDetails(
        'water_reminders',
        'Pengingat Minum Air Putih',
        channelDescription: 'Pengingat lembut minum air setiap 2-3 jam',
        importance: Importance.defaultImportance,
        priority: Priority.defaultPriority,
      ),
    );

    final start = tz.TZDateTime.now(tz.local).add(Duration(hours: everyHours));
    await _plugin.zonedSchedule(
      9001,
      'Waktunya Minum Air Putih',
      'Minum segelas air putih agar badan tetap segar ya Bu.',
      start,
      details,
      androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
      uiLocalNotificationDateInterpretation: UILocalNotificationDateInterpretation.absoluteTime,
    );
  }

  Future<void> cancelMedication(String medId) async {
    for (var day = 1; day <= 7; day++) {
      await _plugin.cancel((medId.hashCode + day).abs());
    }
  }
}`,
  },
  {
    path: 'lib/providers/health_provider.dart',
    title: 'health_provider.dart',
    category: 'Core & Data',
    language: 'dart',
    description: 'State management Provider untuk Dynamic Font Scaling real-time, data lokal, dan format WhatsApp.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/health_models.dart';
import '../services/notification_service.dart';
import '../services/storage_service.dart';

class HealthProvider extends ChangeNotifier {
  final StorageService _storage = StorageService();

  List<GlucoseRecord> records = [];
  List<MedicationItem> medications = [];
  List<ActivityLogEntry> activities = [];
  double fontScale = 1.12; // Default Besar
  int waterGlasses = 0;
  final int waterGoal = 8;
  SymptomType lastSymptom = SymptomType.sehat;

  String motherName = 'Ibu Siti';
  String childName = 'Rini (Anak)';
  String childPhone = '081234567890';
  bool isLoaded = false;

  String get todayKey => DateFormat('yyyy-MM-dd').format(DateTime.now());

  GlucoseRecord? get latestRecord => records.isNotEmpty ? records.first : null;

  Future<void> init() async {
    records = await _storage.loadRecords();
    medications = await _storage.loadMedications();
    activities = await _storage.loadActivities();
    fontScale = await _storage.loadFontScale();
    waterGlasses = await _storage.loadWaterGlasses(todayKey);

    final symptomRaw = await _storage.loadLastSymptom();
    if (symptomRaw != null) {
      lastSymptom = SymptomType.values.firstWhere(
        (e) => e.name == symptomRaw,
        orElse: () => SymptomType.sehat,
      );
    }

    final contacts = await _storage.loadContacts();
    motherName = contacts['motherName'] ?? motherName;
    childName = contacts['childName'] ?? childName;
    childPhone = contacts['childPhone'] ?? childPhone;

    isLoaded = true;
    notifyListeners();
  }

  String getGreeting() {
    final hour = DateTime.now().hour;
    if (hour >= 4 && hour < 11) return 'Selamat Pagi, Ibu!';
    if (hour >= 11 && hour < 15) return 'Selamat Siang, Ibu!';
    if (hour >= 15 && hour < 18) return 'Selamat Sore, Ibu!';
    return 'Selamat Malam, Ibu!';
  }

  Future<void> setFontScale(double value) async {
    fontScale = value.clamp(1.0, 1.45);
    await _storage.saveFontScale(fontScale);
    notifyListeners();
  }

  Future<void> logActivity({
    required ActivityType type,
    required String title,
    String detail = '',
    String severity = 'info',
  }) async {
    final entry = ActivityLogEntry(
      id: DateTime.now().microsecondsSinceEpoch.toString(),
      type: type,
      title: title,
      detail: detail,
      timestamp: DateTime.now(),
      severity: severity,
    );
    activities.insert(0, entry);
    if (activities.length > 500) {
      activities = activities.sublist(0, 500);
    }
    await _storage.saveActivities(activities);
    notifyListeners();
  }

  Future<void> deleteActivity(String id) async {
    activities.removeWhere((a) => a.id == id);
    await _storage.saveActivities(activities);
    notifyListeners();
  }

  Future<GlucoseEvaluation> addGlucose(int value, GlucoseCategory category, String note) async {
    final rec = GlucoseRecord(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      value: value,
      category: category,
      timestamp: DateTime.now(),
      note: note,
    );
    records.insert(0, rec);
    await _storage.saveRecords(records);
    final eval = GlucoseEvaluation.evaluate(value, category);
    await logActivity(
      type: ActivityType.gula,
      title: 'Cek gula darah $value mg/dL (\${category.label})',
      detail: note.isNotEmpty ? '\${eval.label} · $note' : eval.label,
      severity: eval.label.startsWith('Normal')
          ? 'ok'
          : (eval.label.startsWith('Waspada') ? 'warn' : 'urgent'),
    );
    return eval;
  }

  Future<void> toggleMedicationTaken(String medId) async {
    final idx = medications.indexWhere((m) => m.id == medId);
    if (idx == -1) return;
    final med = medications[idx];
    final nextVal = !med.isTakenOn(todayKey);
    med.takenDates[todayKey] = nextVal;
    await _storage.saveMedications(medications);
    await logActivity(
      type: ActivityType.obat,
      title: nextVal ? 'Minum \${med.name} (\${med.dose})' : 'Batal centang \${med.name}',
      detail: 'Jadwal \${med.timeLabel}',
      severity: nextVal ? 'ok' : 'info',
    );
  }

  Future<void> addMedication(MedicationItem med) async {
    medications.add(med);
    medications.sort((a, b) => a.timeLabel.compareTo(b.timeLabel));
    await _storage.saveMedications(medications);
    await NotificationService.instance.scheduleDailyMedication(med);
    await logActivity(
      type: ActivityType.obat,
      title: 'Tambah jadwal obat: \${med.name}',
      detail: '\${med.dose} · Jam \${med.timeLabel}',
    );
  }

  Future<void> updateMedication(MedicationItem updated) async {
    final idx = medications.indexWhere((m) => m.id == updated.id);
    if (idx == -1) return;
    medications[idx] = updated;
    medications.sort((a, b) => a.timeLabel.compareTo(b.timeLabel));
    await _storage.saveMedications(medications);
    await NotificationService.instance.scheduleDailyMedication(updated);
    await logActivity(
      type: ActivityType.obat,
      title: 'Ubah jadwal obat: \${updated.name}',
      detail: '\${updated.dose} · Jam \${updated.timeLabel}',
    );
  }

  Future<void> toggleMedicationReminder(String medId) async {
    final idx = medications.indexWhere((m) => m.id == medId);
    if (idx == -1) return;
    final old = medications[idx];
    final next = MedicationItem(
      id: old.id,
      name: old.name,
      dose: old.dose,
      hour: old.hour,
      minute: old.minute,
      mealNote: old.mealNote,
      shape: old.shape,
      enabled: !old.enabled,
      repeatDays: old.repeatDays,
      soundTone: old.soundTone,
      reminderOffsetMinutes: old.reminderOffsetMinutes,
      takenDates: old.takenDates,
    );
    await updateMedication(next);
  }

  Future<void> deleteMedication(String medId) async {
    final idx = medications.indexWhere((m) => m.id == medId);
    final oldName = idx != -1 ? medications[idx].name : 'Obat';
    medications.removeWhere((m) => m.id == medId);
    await _storage.saveMedications(medications);
    await NotificationService.instance.cancelMedication(medId);
    await logActivity(
      type: ActivityType.obat,
      title: 'Hapus jadwal obat: $oldName',
      severity: 'warn',
    );
  }

  Future<void> addWaterGlass() async {
    if (waterGlasses < 12) {
      waterGlasses += 1;
      await _storage.saveWaterGlasses(todayKey, waterGlasses);
      await logActivity(
        type: ActivityType.air,
        title: 'Minum air putih ($waterGlasses/$waterGoal gelas)',
        severity: waterGlasses >= waterGoal ? 'ok' : 'info',
      );
    }
  }

  Future<void> setSymptom(SymptomType symptom) async {
    lastSymptom = symptom;
    await _storage.saveLastSymptom(symptom.name);
    await logActivity(
      type: ActivityType.gejala,
      title: 'Merasa \${symptom.label}',
      severity: symptom == SymptomType.gemetar
          ? 'urgent'
          : (symptom == SymptomType.sehat ? 'ok' : 'warn'),
    );
  }

  Future<void> saveContacts(String mother, String child, String phone) async {
    motherName = mother.trim().isEmpty ? 'Ibu' : mother.trim();
    childName = child.trim().isEmpty ? 'Anak' : child.trim();
    childPhone = phone.trim();
    await _storage.saveContacts(
      motherName: motherName,
      childName: childName,
      childPhone: childPhone,
    );
    notifyListeners();
  }

  String _normalizePhone(String raw) {
    final digits = raw.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.startsWith('0')) return '62\${digits.substring(1)}';
    return digits;
  }

  Future<void> sendWeeklyWhatsAppReport() async {
    final cutoff = DateTime.now().subtract(const Duration(days: 7));
    final recent = records.where((r) => r.timestamp.isAfter(cutoff)).toList();
    final df = DateFormat('dd MMM HH:mm', 'id_ID');

    final buffer = StringBuffer()
      ..writeln("Assalamu'alaikum, laporan gula darah *$motherName* (7 hari terakhir):")
      ..writeln('');

    if (recent.isEmpty) {
      buffer.writeln('Belum ada catatan 7 hari terakhir.');
    } else {
      for (final r in recent.take(10)) {
        final ev = GlucoseEvaluation.evaluate(r.value, r.category);
        buffer.writeln('- \${df.format(r.timestamp)} | *\${r.value} mg/dL* (\${r.category.label}) — \${ev.label}');
      }
      final avg = (recent.map((e) => e.value).reduce((a, b) => a + b) / recent.length).round();
      buffer.writeln('\\nRata-rata: *$avg mg/dL*');
    }

    final uri = Uri.parse(
      'https://wa.me/\${_normalizePhone(childPhone)}?text=\${Uri.encodeComponent(buffer.toString())}',
    );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Future<void> triggerSosCall() async {
    final uri = Uri(scheme: 'tel', path: childPhone);
    await launchUrl(uri);
  }

  Future<void> triggerSosWhatsApp() async {
    final latest = latestRecord != null
        ? 'Gula darah terakhir: \${latestRecord!.value} mg/dL.'
        : 'Belum ada hasil gula darah terbaru.';
    final msg = 'DARURAT! Tolong $childName, $motherName merasa pusing/gemetar/lemas. $latest Mohon segera hubungi Ibu.';
    final uri = Uri.parse(
      'https://wa.me/\${_normalizePhone(childPhone)}?text=\${Uri.encodeComponent(msg)}',
    );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }
}`,
  },
  {
    path: 'lib/main.dart',
    title: 'main.dart',
    category: 'Core & Data',
    language: 'dart',
    description: 'Entry point Flutter dengan MediaQuery textScaler real-time dan Bottom Navigation 4 tab.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:provider/provider.dart';
import 'providers/health_provider.dart';
import 'screens/glucose_screen.dart';
import 'screens/home_screen.dart';
import 'screens/medication_screen.dart';
import 'screens/settings_screen.dart';
import 'services/notification_service.dart';
import 'theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('id_ID', null);
  await NotificationService.instance.init();

  final provider = HealthProvider();
  await provider.init();

  runApp(
    ChangeNotifierProvider.value(
      value: provider,
      child: const SahabatSehatIbuApp(),
    ),
  );
}

class SahabatSehatIbuApp extends StatelessWidget {
  const SahabatSehatIbuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<HealthProvider>(
      builder: (context, health, _) {
        return MaterialApp(
          title: 'Sahabat Sehat Ibu',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.build(),
          builder: (context, child) {
            return MediaQuery(
              data: MediaQuery.of(context).copyWith(
                textScaler: TextScaler.linear(health.fontScale),
              ),
              child: child!,
            );
          },
          home: const MainShell(),
        );
      },
    );
  }
}

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _currentIndex = 0;

  void _openTab(int index) => setState(() => _currentIndex = index);

  @override
  Widget build(BuildContext context) {
    final screens = [
      HomeScreen(
        onOpenFontSettings: () => _openTab(3),
        onOpenGlucose: () => _openTab(2),
      ),
      const MedicationScreen(),
      const GlucoseScreen(),
      const SettingsScreen(),
    ];

    return Scaffold(
      body: SafeArea(child: screens[_currentIndex]),
      bottomNavigationBar: NavigationBar(
        height: 76,
        selectedIndex: _currentIndex,
        backgroundColor: AppColors.surface,
        indicatorColor: AppColors.primarySoft,
        onDestinationSelected: _openTab,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined, size: 28),
            selectedIcon: Icon(Icons.home_rounded, size: 28, color: AppColors.primary),
            label: 'Beranda',
          ),
          NavigationDestination(
            icon: Icon(Icons.medication_outlined, size: 28),
            selectedIcon: Icon(Icons.medication_rounded, size: 28, color: AppColors.primary),
            label: 'Obat',
          ),
          NavigationDestination(
            icon: Icon(Icons.water_drop_outlined, size: 28),
            selectedIcon: Icon(Icons.water_drop_rounded, size: 28, color: AppColors.primary),
            label: 'Gula Darah',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined, size: 28),
            selectedIcon: Icon(Icons.settings_rounded, size: 28, color: AppColors.primary),
            label: 'Pengaturan',
          ),
        ],
      ),
    );
  }
}`,
  },
];
