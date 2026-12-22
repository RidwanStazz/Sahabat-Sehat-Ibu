import { Phone, MessageCircle, X, AlertTriangle, Stethoscope } from 'lucide-react';
import { EmergencyContact, GlucoseRecord } from '../types/health';
import { buildWhatsAppUrl, formatSosMessage } from '../utils/healthLogic';

interface SosModalProps {
  open: boolean;
  onClose: () => void;
  contact: EmergencyContact;
  latestRecord?: GlucoseRecord;
}

export function SosModal({ open, onClose, contact, latestRecord }: SosModalProps) {
  if (!open) return null;

  const sosMessage = formatSosMessage(
    contact.motherName,
    contact.childName,
    contact.homeAddress,
    latestRecord,
  );
  const waUrl = buildWhatsAppUrl(contact.childPhone, sosMessage);
  const telUrl = `tel:${contact.childPhone.replace(/[^\d+]/g, '')}`;
  const doctorTelUrl = `tel:${contact.doctorPhone.replace(/[^\d+]/g, '')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h2 id="sos-title" className="text-xl font-extrabold text-slate-900">
                Bantuan Darurat (SOS)
              </h2>
              <p className="text-sm text-slate-600">Hubungi keluarga sekarang</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela darurat"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-red-50 p-4 text-sm leading-relaxed text-red-900">
          Jika Ibu merasa <strong>pusing berat, gemetar, atau keringat dingin</strong>, duduk atau
          berbaringlah di tempat aman sambil menghubungi keluarga.
        </div>

        <div className="mt-5 space-y-3">
          <a
            href={telUrl}
            className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl bg-red-700 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-red-800 transition-colors"
          >
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Telepon {contact.childName || 'Anak'}</span>
          </a>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl bg-teal-700 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-teal-800 transition-colors"
          >
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Kirim Pesan WhatsApp & Lokasi</span>
          </a>

          {contact.doctorPhone.trim() && (
            <a
              href={doctorTelUrl}
              className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-slate-100 px-5 py-3 text-base font-bold text-slate-900 hover:bg-slate-200 transition-colors"
            >
              <Stethoscope className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">Telepon {contact.doctorName || 'Dokter'}</span>
            </a>
          )}
        </div>

        <div className="mt-4 rounded-xl bg-[#F7F9FC] p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Isi pesan WhatsApp otomatis:</p>
          <p className="mt-1 leading-relaxed">{sosMessage}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-slate-200 text-base font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Saya Sudah Baik-Baik Saja (Tutup)
        </button>
      </div>
    </div>
  );
}
