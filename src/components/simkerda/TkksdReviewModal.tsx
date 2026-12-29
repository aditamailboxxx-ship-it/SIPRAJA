'use client';

import React, { useState } from 'react';
import { 
  X, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Send, 
  ShieldCheck,
  Scale
} from 'lucide-react';

interface ModalProps {
  proposal: any;
  onClose: () => void;
  onSubmitDecision: (proposalId: string, decision: string, notes: string, baFileName: string) => void;
}

export const TkksdReviewModal: React.FC<ModalProps> = ({ proposal, onClose, onSubmitDecision }) => {
  const [decision, setDecision] = useState<'Disetujui' | 'Perlu Revisi' | 'Ditolak'>('Disetujui');
  const [notes, setNotes] = useState('');
  const [baFileName, setBaFileName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!proposal) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      alert('Silakan isi catatan reviu substantif & keselarasan RPJMD.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onSubmitDecision(proposal.id, decision, notes, baFileName || 'Berita_Acara_TKKSD.pdf');
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="glass-card bg-[#0A2540] border border-[#D4AF37]/40 w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden text-white">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#D4AF37]/20 text-[#D4AF37] rounded-xl border border-[#D4AF37]/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-[#D4AF37]">{proposal.id} &bull; {proposal.type}</span>
              <h2 className="text-base font-extrabold text-white">Form Penelaahan Substantif TKKSD</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-[#071526] hover:bg-red-500/20 text-slate-300 hover:text-red-400 rounded-xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Proposal Quick Info */}
        <div className="bg-[#071526] p-4 rounded-2xl border border-white/10 text-xs space-y-1">
          <h3 className="font-extrabold text-white text-sm">{proposal.title}</h3>
          <p className="text-slate-300">Pemohon: <strong>{proposal.applicant}</strong> &bull; OPD Pengampu: <strong>{proposal.opd}</strong></p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Keputusan Rekomendasi TKKSD */}
          <div>
            <label className="block text-xs font-bold text-slate-200 mb-2">Keputusan Rekomendasi Hasil Penelaahan TKKSD</label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setDecision('Disetujui')}
                className={`py-3 px-2 text-xs font-extrabold rounded-xl border transition-all flex flex-col items-center justify-center gap-1 ${
                  decision === 'Disetujui'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg ring-2 ring-emerald-400/50'
                    : 'bg-[#071526] text-slate-300 border-white/10 hover:border-white/20'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Disetujui (Lanjut PKS)</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision('Perlu Revisi')}
                className={`py-3 px-2 text-xs font-extrabold rounded-xl border transition-all flex flex-col items-center justify-center gap-1 ${
                  decision === 'Perlu Revisi'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg ring-2 ring-amber-400/50'
                    : 'bg-[#071526] text-slate-300 border-white/10 hover:border-white/20'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
                <span>Perlu Revisi Draft</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision('Ditolak')}
                className={`py-3 px-2 text-xs font-extrabold rounded-xl border transition-all flex flex-col items-center justify-center gap-1 ${
                  decision === 'Ditolak'
                    ? 'bg-red-500 text-white border-red-400 shadow-lg ring-2 ring-red-400/50'
                    : 'bg-[#071526] text-slate-300 border-white/10 hover:border-white/20'
                }`}
              >
                <X className="w-4 h-4" />
                <span>Ditolak</span>
              </button>
            </div>
          </div>

          {/* Catatan Reviu Substantif & Keselarasan RPJMD / RKPD */}
          <div>
            <label className="block text-xs font-bold text-slate-200 mb-1">Catatan Reviu Substantif & Keselarasan RPJMD / RKPD Kota Bontang</label>
            <textarea
              rows={4}
              required
              placeholder="Berikan analisis kelayakan teknis, aspek legalitas, pemanfaatan aset, dan keselarasan dengan program prioritas RPJMD / RKPD Kota Bontang..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
          </div>

          {/* Area Upload Berita Acara (BA) TKKSD (PDF) */}
          <div>
            <label className="block text-xs font-bold text-slate-200 mb-1">Upload Berita Acara (BA) Hasil Kesepakatan TKKSD (PDF)</label>
            <div className="border border-dashed border-[#D4AF37]/40 bg-[#071526] hover:border-[#D4AF37] rounded-xl p-4 text-center relative cursor-pointer">
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => e.target.files && setBaFileName(e.target.files[0].name)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-5 h-5 text-[#D4AF37] mx-auto mb-1" />
              <p className="text-xs text-slate-300 font-semibold">
                {baFileName ? <span className="text-[#D4AF37] font-bold">{baFileName}</span> : 'Unggah Berita Acara Penelaahan TKKSD yang telah ditandatangani (PDF)'}
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-[#071526] hover:bg-slate-800 border border-white/15 text-slate-300 font-bold text-xs rounded-xl"
            >
              Batal
            </button>
            
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] text-[#0A2540] font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2"
            >
              {isSubmitting ? 'Simpan & Diteruskan...' : 'Terbitkan Rekomendasi TKKSD'}
              <Send className="w-4 h-4" />
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
