import { FlutterProjectFile } from './flutterCoreFiles';

export const FLUTTER_SCREEN_AND_GUIDE_FILES: FlutterProjectFile[] = [
  {
    path: 'lib/screens/home_screen.dart',
    title: 'home_screen.dart',
    category: 'Halaman',
    language: 'dart',
    description: 'Beranda ramah lansia: sapaan waktu, status gula besar, tombol SUDAH MINUM, air putih, gejala, A+, dan SOS.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/health_models.dart';
import '../providers/health_provider.dart';
import '../theme/app_theme.dart';

class HomeScreen extends StatelessWidget {
  final VoidCallback onOpenFontSettings;
  final VoidCallback onOpenGlucose;

  const HomeScreen({
    super.key,
    required this.onOpenFontSettings,
    required this.onOpenGlucose,
  });

  void _showSosDialog(BuildContext context, HealthProvider health) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        title: const Text('Bantuan Darurat (SOS)', style: TextStyle(fontWeight: FontWeight.w800)),
        content: Text('Pilih cara tercepat untuk menghubungi \${health.childName} sekarang.'),
        actions: [
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.danger, foregroundColor: Colors.white),
            onPressed: () {
              Navigator.pop(ctx);
              health.triggerSosCall();
            },
            icon: const Icon(Icons.call_rounded),
            label: const Text('Telepon Anak'),
          ),
          const SizedBox(height: 10),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
            onPressed: () {
              Navigator.pop(ctx);
              health.triggerSosWhatsApp();
            },
            icon: const Icon(Icons.chat_rounded),
            label: const Text('Kirim Pesan WhatsApp'),
          ),
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Tutup')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final health = context.watch<HealthProvider>();
    final latest = health.latestRecord;
    final eval = latest != null ? GlucoseEvaluation.evaluate(latest.value, latest.category) : null;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                health.getGreeting(),
                style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800),
              ),
            ),
            IconButton.filledTonal(
              onPressed: onOpenFontSettings,
              tooltip: 'Atur Ukuran Huruf',
              style: IconButton.styleFrom(minimumSize: const Size(52, 52)),
              icon: const Text('A+', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
            ),
            const SizedBox(width: 8),
            ElevatedButton(
              onPressed: () => _showSosDialog(context, health),
              style: ElevatedButton.styleFrom(
                minimumSize: const Size(74, 52),
                backgroundColor: AppColors.danger,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 14),
              ),
              child: const Text('SOS'),
            ),
          ],
        ),
        const SizedBox(height: 20),

        // Kartu Status Gula Darah Terakhir
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: eval?.bgColor ?? AppColors.surface,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: (eval?.color ?? AppColors.divider).withOpacity(0.3)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Gula Darah Terakhir', style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              if (latest != null && eval != null) ...[
                Row(
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: [
                    Text(
                      '\${latest.value}',
                      style: TextStyle(fontSize: 52, fontWeight: FontWeight.w800, color: eval.color),
                    ),
                    const SizedBox(width: 8),
                    const Text('mg/dL', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600)),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Icon(eval.icon, color: eval.color),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(eval.label, style: TextStyle(fontWeight: FontWeight.w700, color: eval.color)),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(eval.message, style: const TextStyle(height: 1.45)),
              ] else
                const Text('Belum ada catatan gula darah hari ini.'),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                onPressed: onOpenGlucose,
                icon: const Icon(Icons.add_circle_outline_rounded),
                label: const Text('Catat Gula Darah Baru'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        // Ringkasan Jadwal Obat Hari Ini
        const Text('Jadwal Obat Hari Ini', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        ...health.medications.map((med) {
          final taken = med.isTakenOn(health.todayKey);
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.medication_rounded,
                          size: 36,
                          color: taken ? AppColors.primary : AppColors.amber,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(med.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                              Text('\${med.timeLabel} · \${med.dose} · \${med.mealNote}'),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: taken ? AppColors.primarySoft : AppColors.primary,
                        foregroundColor: taken ? AppColors.primary : Colors.white,
                      ),
                      onPressed: () => health.toggleMedicationTaken(med.id),
                      icon: Icon(taken ? Icons.check_circle_rounded : Icons.check_rounded),
                      label: Text(taken ? 'SUDAH DIMINUM' : 'SUDAH MINUM'),
                    ),
                  ],
                ),
              ),
            ),
          );
        }),
        const SizedBox(height: 16),

        // Pengingat Minum Air Putih
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Minum Air Putih: \${health.waterGlasses} / \${health.waterGoal} Gelas',
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: List.generate(health.waterGoal, (i) {
                    final filled = i < health.waterGlasses;
                    return Icon(
                      filled ? Icons.local_drink_rounded : Icons.local_drink_outlined,
                      size: 30,
                      color: filled ? AppColors.primary : Colors.grey.shade400,
                    );
                  }),
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primarySoft,
                    foregroundColor: AppColors.primary,
                  ),
                  onPressed: health.addWaterGlass,
                  child: const Text('+ Centang 1 Gelas Air'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),

        // Catatan Gejala Singkat
        const Text('Bagaimana Perasaan Ibu?', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 2.0,
          children: SymptomType.values.map((symptom) {
            final selected = health.lastSymptom == symptom;
            return OutlinedButton(
              style: OutlinedButton.styleFrom(
                backgroundColor: selected ? AppColors.primarySoft : AppColors.surface,
                side: BorderSide(
                  color: selected ? AppColors.primary : AppColors.divider,
                  width: selected ? 2 : 1,
                ),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
              ),
              onPressed: () => health.setSymptom(symptom),
              child: Text(
                '\${symptom.emoji}  \${symptom.label}',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textPrimary),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }
}`,
  },
  {
    path: 'lib/screens/medication_screen.dart',
    title: 'medication_screen.dart',
    category: 'Halaman',
    language: 'dart',
    description: 'Tambah, edit, hapus obat dengan konfirmasi, serta pengaturan pengingat (aktif/mati, hari, nada, offset) per obat.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/health_models.dart';
import '../providers/health_provider.dart';
import '../theme/app_theme.dart';

class MedicationScreen extends StatelessWidget {
  const MedicationScreen({super.key});

  Future<void> _openMedForm(
    BuildContext context,
    HealthProvider health, {
    MedicationItem? editing,
  }) async {
    final nameCtrl = TextEditingController(text: editing?.name ?? '');
    final doseCtrl = TextEditingController(text: editing?.dose ?? '1 tablet');
    var time = TimeOfDay(hour: editing?.hour ?? 7, minute: editing?.minute ?? 0);
    var mealNote = editing?.mealNote ?? 'Sesudah makan';
    var enabled = editing?.enabled ?? true;
    var repeatDays = List<int>.from(editing?.repeatDays ?? [1, 2, 3, 4, 5, 6, 7]);
    var soundTone = editing?.soundTone ?? 'lembut';
    var offsetMinutes = editing?.reminderOffsetMinutes ?? 0;

    const dayLabels = {1: 'Sen', 2: 'Sel', 3: 'Rab', 4: 'Kam', 5: 'Jum', 6: 'Sab', 7: 'Min'};

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  editing == null ? 'Tambah Obat Baru' : 'Edit Obat & Pengingat',
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Nama Obat', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: doseCtrl,
                  decoration: const InputDecoration(labelText: 'Dosis', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: mealNote,
                  decoration: const InputDecoration(labelText: 'Keterangan Makan', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'Sebelum makan', child: Text('Sebelum makan')),
                    DropdownMenuItem(value: 'Sesudah makan', child: Text('Sesudah makan')),
                    DropdownMenuItem(value: 'Saat makan', child: Text('Saat makan')),
                  ],
                  onChanged: (v) => setModalState(() => mealNote = v ?? 'Sesudah makan'),
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Pengingat Obat Ini', style: TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text(enabled ? 'Alarm aktif sesuai jadwal' : 'Alarm dimatikan'),
                  value: enabled,
                  activeColor: AppColors.primary,
                  onChanged: (v) => setModalState(() => enabled = v),
                ),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(minimumSize: const Size(double.infinity, 54)),
                  onPressed: () async {
                    final picked = await showTimePicker(context: ctx, initialTime: time);
                    if (picked != null) setModalState(() => time = picked);
                  },
                  icon: const Icon(Icons.alarm_rounded),
                  label: Text('Jam Alarm: \${time.format(ctx)}'),
                ),
                const SizedBox(height: 12),
                const Text('Ulangi pada Hari', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: dayLabels.entries.map((entry) {
                    final selected = repeatDays.contains(entry.key);
                    return FilterChip(
                      label: Text(entry.value),
                      selected: selected,
                      selectedColor: AppColors.primarySoft,
                      onSelected: (val) => setModalState(() {
                        if (val) {
                          repeatDays.add(entry.key);
                        } else {
                          repeatDays.remove(entry.key);
                        }
                      }),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: soundTone,
                  decoration: const InputDecoration(labelText: 'Nada Pengingat', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'lembut', child: Text('Nada Lembut')),
                    DropdownMenuItem(value: 'lonceng', child: Text('Lonceng Hangat')),
                    DropdownMenuItem(value: 'getar_saja', child: Text('Getar Saja')),
                  ],
                  onChanged: (v) => setModalState(() => soundTone = v ?? 'lembut'),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<int>(
                  value: offsetMinutes,
                  decoration: const InputDecoration(labelText: 'Waktu Ingatkan', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 0, child: Text('Tepat waktu')),
                    DropdownMenuItem(value: 5, child: Text('5 menit sebelum')),
                    DropdownMenuItem(value: 10, child: Text('10 menit sebelum')),
                    DropdownMenuItem(value: 15, child: Text('15 menit sebelum')),
                  ],
                  onChanged: (v) => setModalState(() => offsetMinutes = v ?? 0),
                ),
                const SizedBox(height: 18),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                  onPressed: () async {
                    if (nameCtrl.text.trim().isEmpty || repeatDays.isEmpty) return;
                    final item = MedicationItem(
                      id: editing?.id ?? DateTime.now().millisecondsSinceEpoch.toString(),
                      name: nameCtrl.text.trim(),
                      dose: doseCtrl.text.trim().isEmpty ? '1 tablet' : doseCtrl.text.trim(),
                      hour: time.hour,
                      minute: time.minute,
                      mealNote: mealNote,
                      enabled: enabled,
                      repeatDays: repeatDays,
                      soundTone: soundTone,
                      reminderOffsetMinutes: offsetMinutes,
                      takenDates: editing?.takenDates,
                    );
                    if (editing == null) {
                      await health.addMedication(item);
                    } else {
                      await health.updateMedication(item);
                    }
                    if (ctx.mounted) Navigator.pop(ctx);
                  },
                  child: Text(editing == null ? 'Simpan Obat' : 'Simpan Perubahan'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _confirmDelete(BuildContext context, HealthProvider health, MedicationItem med) async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hapus Obat?'),
        content: Text('Yakin ingin menghapus jadwal obat "\${med.name}" beserta pengingatnya?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Batal')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.danger, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Ya, Hapus'),
          ),
        ],
      ),
    );
    if (yes == true) {
      await health.deleteMedication(med.id);
    }
  }

  @override
  Widget build(BuildContext context) {
    final health = context.watch<HealthProvider>();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Row(
          children: [
            const Expanded(
              child: Text('Daftar Obat', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
            ),
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                minimumSize: const Size(150, 52),
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
              ),
              onPressed: () => _openMedForm(context, health),
              icon: const Icon(Icons.add_rounded),
              label: const Text('Tambah'),
            ),
          ],
        ),
        const SizedBox(height: 18),
        ...health.medications.map((med) {
          final taken = med.isTakenOn(health.todayKey);
          return Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.medication_rounded,
                          size: 40,
                          color: taken
                              ? AppColors.primary
                              : (med.enabled ? AppColors.amber : Colors.grey),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(med.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                              Text('\${med.timeLabel} · \${med.dose} · \${med.mealNote}'),
                              Text('\${med.daysSummary} · \${med.enabled ? "Alarm aktif" : "Alarm mati"}'),
                            ],
                          ),
                        ),
                        Switch(
                          value: med.enabled,
                          activeColor: AppColors.primary,
                          onChanged: (_) => health.toggleMedicationReminder(med.id),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: taken ? AppColors.primarySoft : AppColors.primary,
                        foregroundColor: taken ? AppColors.primary : Colors.white,
                      ),
                      onPressed: () => health.toggleMedicationTaken(med.id),
                      icon: Icon(taken ? Icons.check_circle_rounded : Icons.check_rounded),
                      label: Text(taken ? 'SUDAH DIMINUM HARI INI' : 'TANDAI SUDAH MINUM'),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => _openMedForm(context, health, editing: med),
                            icon: const Icon(Icons.edit_rounded),
                            label: const Text('Edit'),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton.icon(
                            style: OutlinedButton.styleFrom(foregroundColor: AppColors.danger),
                            onPressed: () => _confirmDelete(context, health, med),
                            icon: const Icon(Icons.delete_outline_rounded),
                            label: const Text('Hapus'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          );
        }),
      ],
    );
  }
}`,
  },
  {
    path: 'lib/screens/glucose_screen.dart',
    title: 'glucose_screen.dart',
    category: 'Halaman',
    language: 'dart',
    description: 'Keypad angka besar khusus lansia, kategori waktu tes, umpan balik instan, riwayat warna, & kirim WhatsApp.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../models/health_models.dart';
import '../providers/health_provider.dart';
import '../theme/app_theme.dart';
import 'activity_history_screen.dart';

class GlucoseScreen extends StatefulWidget {
  const GlucoseScreen({super.key});

  @override
  State<GlucoseScreen> createState() => _GlucoseScreenState();
}

class _GlucoseScreenState extends State<GlucoseScreen> {
  String _rawValue = '';
  GlucoseCategory _category = GlucoseCategory.puasa;
  GlucoseEvaluation? _feedback;

  void _pressDigit(String digit) {
    if (_rawValue.length >= 3) return;
    setState(() => _rawValue += digit);
  }

  void _backspace() {
    if (_rawValue.isEmpty) return;
    setState(() => _rawValue = _rawValue.substring(0, _rawValue.length - 1));
  }

  Future<void> _submit(HealthProvider health) async {
    final parsed = int.tryParse(_rawValue);
    if (parsed == null || parsed < 20 || parsed > 600) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Masukkan angka antara 20 hingga 600 mg/dL')),
      );
      return;
    }
    final eval = await health.addGlucose(parsed, _category, '');
    setState(() {
      _feedback = eval;
      _rawValue = '';
    });
  }

  @override
  Widget build(BuildContext context) {
    final health = context.watch<HealthProvider>();
    final df = DateFormat('dd MMM yyyy, HH:mm', 'id_ID');

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('Catat Gula Darah', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(minimumSize: const Size(double.infinity, 52)),
          onPressed: () => Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const ActivityHistoryScreen()),
          ),
          icon: const Icon(Icons.analytics_outlined),
          label: Text('Riwayat & Analisis Aktivitas (\${health.activities.length})'),
        ),
        const SizedBox(height: 16),

        // Pilihan Kategori Waktu Tes
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: GlucoseCategory.values.map((cat) {
            final active = _category == cat;
            return ChoiceChip(
              label: Text(cat.label),
              selected: active,
              selectedColor: AppColors.primarySoft,
              onSelected: (_) => setState(() => _category = cat),
            );
          }).toList(),
        ),
        const SizedBox(height: 16),

        // Layar Angka Besar
        Card(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 16),
            child: Center(
              child: Text(
                _rawValue.isEmpty ? '--- mg/dL' : '\$_rawValue mg/dL',
                style: const TextStyle(fontSize: 44, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Keypad Angka Khusus Ramah Lansia
        GridView.count(
          crossAxisCount: 3,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 1.9,
          children: [
            ...'123456789'.split('').map((d) => ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.surface, foregroundColor: AppColors.textPrimary),
                  onPressed: () => _pressDigit(d),
                  child: Text(d, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
                )),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.amberSoft, foregroundColor: AppColors.amber),
              onPressed: () => setState(() => _rawValue = ''),
              child: const Text('Hapus'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.surface, foregroundColor: AppColors.textPrimary),
              onPressed: () => _pressDigit('0'),
              child: const Text('0', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.surface, foregroundColor: AppColors.textPrimary),
              onPressed: _backspace,
              child: const Icon(Icons.backspace_rounded),
            ),
          ],
        ),
        const SizedBox(height: 14),
        ElevatedButton(
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
          onPressed: () => _submit(health),
          child: const Text('Simpan Hasil'),
        ),

        if (_feedback != null) ...[
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: _feedback!.bgColor,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Text(
              '\${_feedback!.label}\\n\${_feedback!.message}',
              style: TextStyle(fontWeight: FontWeight.w700, color: _feedback!.color, height: 1.45),
            ),
          ),
        ],

        const SizedBox(height: 24),
        ElevatedButton.icon(
          style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF15803D), foregroundColor: Colors.white),
          onPressed: health.sendWeeklyWhatsAppReport,
          icon: const Icon(Icons.share_rounded),
          label: const Text('Kirim Laporan ke Anak / Dokter'),
        ),
        const SizedBox(height: 20),
        const Text('Riwayat Gula Darah', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        ...health.records.map((r) {
          final ev = GlucoseEvaluation.evaluate(r.value, r.category);
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              child: ListTile(
                leading: Icon(ev.icon, color: ev.color, size: 32),
                title: Text('\${r.value} mg/dL · \${r.category.label}', style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('\${df.format(r.timestamp)} · \${ev.label}'),
              ),
            ),
          );
        }),
      ],
    );
  }
}`,
  },
  {
    path: 'lib/screens/activity_history_screen.dart',
    title: 'activity_history_screen.dart',
    category: 'Halaman',
    language: 'dart',
    description: 'Catat aktivitas manual, ringkasan analisis 7 hari, filter kategori, dan riwayat lengkap aktivitas harian.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../models/health_models.dart';
import '../providers/health_provider.dart';
import '../theme/app_theme.dart';

class ActivityHistoryScreen extends StatefulWidget {
  const ActivityHistoryScreen({super.key});

  @override
  State<ActivityHistoryScreen> createState() => _ActivityHistoryScreenState();
}

class _ActivityHistoryScreenState extends State<ActivityHistoryScreen> {
  ActivityType? _filter;

  Future<void> _openAddActivity(BuildContext context, HealthProvider health) async {
    final titleCtrl = TextEditingController();
    final detailCtrl = TextEditingController();
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          left: 20,
          right: 20,
          top: 20,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Catat Aktivitas Harian', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            const SizedBox(height: 14),
            TextField(
              controller: titleCtrl,
              decoration: const InputDecoration(
                labelText: 'Nama Aktivitas (mis: Jalan Pagi)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: detailCtrl,
              decoration: const InputDecoration(
                labelText: 'Catatan Singkat (opsional)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
              onPressed: () async {
                if (titleCtrl.text.trim().isEmpty) return;
                await health.logActivity(
                  type: ActivityType.aktivitas,
                  title: titleCtrl.text.trim(),
                  detail: detailCtrl.text.trim(),
                  severity: 'ok',
                );
                if (ctx.mounted) Navigator.pop(ctx);
              },
              child: const Text('Simpan Aktivitas'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final health = context.watch<HealthProvider>();
    final df = DateFormat('dd MMM HH:mm', 'id_ID');
    final cutoff = DateTime.now().subtract(const Duration(days: 7));
    final recent7 = health.activities.where((a) => a.timestamp.isAfter(cutoff)).toList();
    final filtered = _filter == null
        ? health.activities
        : health.activities.where((a) => a.type == _filter).toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Riwayat & Analisis')),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        onPressed: () => _openAddActivity(context, health),
        icon: const Icon(Icons.add_rounded),
        label: const Text('Catat Aktivitas'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Text(
                '7 hari terakhir: \${recent7.length} total catatan aktivitas · \${health.records.length} cek gula darah.',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
              ),
            ),
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              ChoiceChip(
                label: const Text('Semua'),
                selected: _filter == null,
                onSelected: (_) => setState(() => _filter = null),
              ),
              ...ActivityType.values.map((t) => ChoiceChip(
                    label: Text(t.label),
                    selected: _filter == t,
                    onSelected: (_) => setState(() => _filter = t),
                  )),
            ],
          ),
          const SizedBox(height: 14),
          ...filtered.map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text('\${df.format(item.timestamp)} · \${item.type.label}\${item.detail.isNotEmpty ? " · \${item.detail}" : ""}'),
                    trailing: IconButton(
                      icon: const Icon(Icons.delete_outline_rounded, color: AppColors.danger),
                      onPressed: () => health.deleteActivity(item.id),
                    ),
                  ),
                ),
              )),
        ],
      ),
    );
  }
}`,
  },
  {
    path: 'lib/screens/settings_screen.dart',
    title: 'settings_screen.dart',
    category: 'Halaman',
    language: 'dart',
    description: 'Pengaturan Tampilan (Dynamic Font Scaling real-time) & Nomor Darurat Anak/Keluarga.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/health_provider.dart';
import '../theme/app_theme.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _motherCtrl = TextEditingController();
  final _childCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  bool _initialized = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialized) {
      final h = context.read<HealthProvider>();
      _motherCtrl.text = h.motherName;
      _childCtrl.text = h.childName;
      _phoneCtrl.text = h.childPhone;
      _initialized = true;
    }
  }

  @override
  void dispose() {
    _motherCtrl.dispose();
    _childCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final health = context.watch<HealthProvider>();
    final presets = <Map<String, dynamic>>[
      {'label': 'Normal', 'value': 1.0},
      {'label': 'Besar', 'value': 1.12},
      {'label': 'Sangat Besar', 'value': 1.24},
      {'label': 'Ekstra Besar', 'value': 1.36},
    ];

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('Pengaturan Tampilan', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Ukuran Huruf Aplikasi', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                const Text('Contoh pratinjau: Alhamdulillah gula darah Ibu bagus hari ini!'),
                const SizedBox(height: 14),
                Slider(
                  min: 1.0,
                  max: 1.4,
                  divisions: 8,
                  value: health.fontScale.clamp(1.0, 1.4),
                  activeColor: AppColors.primary,
                  onChanged: (v) => health.setFontScale(v),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: presets.map((p) {
                    final active = (health.fontScale - (p['value'] as double)).abs() < 0.04;
                    return ChoiceChip(
                      label: Text(p['label'] as String),
                      selected: active,
                      selectedColor: AppColors.primarySoft,
                      onSelected: (_) => health.setFontScale(p['value'] as double),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Kontak Anak & Darurat (SOS)', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                const SizedBox(height: 12),
                TextField(controller: _motherCtrl, decoration: const InputDecoration(labelText: 'Nama Ibu', border: OutlineInputBorder())),
                const SizedBox(height: 12),
                TextField(controller: _childCtrl, decoration: const InputDecoration(labelText: 'Nama Anak / Keluarga', border: OutlineInputBorder())),
                const SizedBox(height: 12),
                TextField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'Nomor WhatsApp / Telepon', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                  onPressed: () {
                    health.saveContacts(_motherCtrl.text, _childCtrl.text, _phoneCtrl.text);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Kontak darurat berhasil disimpan.')),
                    );
                  },
                  child: const Text('Simpan Kontak'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}`,
  },
  {
    path: 'PANDUAN_BUILD_APK.md',
    title: 'Panduan Build APK Android',
    category: 'Panduan APK',
    language: 'markdown',
    description: 'Langkah demi langkah dari nol sampai file APK siap dipasang di HP Android Ibu.',
    content: `# Panduan Build APK "Sahabat Sehat Ibu"

## 1. Persiapan di Komputer / Laptop
1. Install **Flutter SDK** terbaru dari https://docs.flutter.dev/get-started/install
2. Install **Android Studio** (pastikan Android SDK & Command-line Tools ikut terpasang).
3. Jalankan perintah berikut di Terminal / CMD untuk memastikan semuanya siap:
   \`\`\`bash
   flutter doctor
   \`\`\`

## 2. Buat Proyek Flutter Baru
\`\`\`bash
flutter create sahabat_sehat_ibu
cd sahabat_sehat_ibu
\`\`\`

## 3. Salin Semua File Proyek
Salin isi dari setiap file di menu **Kode Flutter** ke dalam folder proyek:
- \`pubspec.yaml\`
- \`android/app/src/main/AndroidManifest.xml\`
- \`lib/main.dart\`
- \`lib/theme/app_theme.dart\`
- \`lib/models/health_models.dart\`
- \`lib/services/storage_service.dart\`
- \`lib/services/notification_service.dart\`
- \`lib/providers/health_provider.dart\`
- \`lib/screens/home_screen.dart\`
- \`lib/screens/medication_screen.dart\`
- \`lib/screens/glucose_screen.dart\`
- \`lib/screens/activity_history_screen.dart\`
- \`lib/screens/settings_screen.dart\`

## 4. Pasang Logo Aplikasi (Ikon Android) & Foto Ibu
1. Buka menu **Pengaturan** di web ini, lalu ketuk **Unduh Logo Aplikasi** (\`sahabat-sehat-ibu-logo.jpg\`).
2. Buat folder \`assets/icon/\` di dalam proyek Flutter, lalu simpan file logo tersebut sebagai \`assets/icon/app_icon.jpg\`.
3. Pastikan dependensi \`flutter_launcher_icons\` dan \`image_picker\` sudah ada di \`pubspec.yaml\` (sudah disiapkan di file export).
4. Jalankan perintah berikut agar logo otomatis menjadi ikon aplikasi di HP Android Ibu:
   \`\`\`bash
   flutter pub get
   dart run flutter_launcher_icons
   \`\`\`
5. Untuk fitur ganti foto Ibu di versi Android, gunakan package \`image_picker\` untuk mengambil foto dari galeri/kamera lalu simpan path-nya di \`SharedPreferences\`.

## 5. Uji Aplikasi
\`\`\`bash
flutter run
\`\`\`

## 6. Build File APK Siap Pasang
Untuk menghasilkan 1 file APK universal yang mudah dikirim via WhatsApp/USB ke HP Ibu:
\`\`\`bash
flutter build apk --release
\`\`\`

File APK akan tersedia di:
\`\`\`
build/app/outputs/flutter-apk/app-release.apk
\`\`\`

## 7. Cara Memasang di HP Android Ibu
1. Kirim file \`app-release.apk\` ke HP Ibu melalui kabel USB atau WhatsApp.
2. Ketuk file APK tersebut di HP Ibu.
3. Jika muncul izin **Install dari sumber tidak dikenal**, aktifkan lalu lanjutkan **Install**.
4. Saat pertama kali dibuka, izinkan **Notifikasi** agar alarm minum obat dan air putih berbunyi tepat waktu.
5. Buka menu **Pengaturan**, masukkan nomor WhatsApp anak, pasang foto Ibu, dan sesuaikan **Ukuran Huruf** agar paling nyaman untuk mata Ibu.`,
  },
];
