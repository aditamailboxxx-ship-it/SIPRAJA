'use client';

import React, { useState } from 'react';
import { X, FilePlus, Upload, CheckCircle2, AlertCircle } from 'lucide-react';

interface ProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProposalModal: React.FC<ProposalModalProps> = ({ isOpen, onClose }) => {
  const [submitted, setSubmitted] = useState(false);
  const [fileName, setFileName] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    type: 'KSDL',
    institution: '',
    contactPerson: '',
    email: '',
    phone: '',
    sector: 'Infrastruktur & Lingkungan',
    summary: '',
  });

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFileName(e.target.files[0].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setFileName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        
        <div className="h-2 bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400 shrink-0" />

        <div className="p-6 overflow-y-auto">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <FilePlus className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white font-bold text-lg leading-tight">Formulir Permohonan Kerja Sama</h3>
              <p className="text-xs text-slate-400">Tim TKKSD Sekretariat Daerah Kota Bontang</p>
            </div>
          </div>

          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-white font-bold text-lg">Proposal Berhasil Diterima Sistem!</h4>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                Nomor Tiket Registrasi: <span className="font-mono text-emerald-400 font-bold">KSD-BTG-2026-0809</span>. 
                Tim TKKSD Kota Bontang akan memeriksa kelengkapan proposal Anda dalam 3-5 hari kerja.
              </p>
              <div className="pt-4">
                <button
                  onClick={handleReset}
                  className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
                >
                  Tutup & Kembali ke Beranda
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Jenis Kerja Sama</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="KSDM">KSDM (Antar Daerah / Pemda)</option>
                    <option value="KSDL">KSDL (Pihak Ketiga / Swasta / BUMN)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Sektor Utama</label>
                  <select
                    value={formData.sector}
                    onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Infrastruktur & Lingkungan">Infrastruktur & Lingkungan</option>
                    <option value="Pariwisata & Ekonomi">Pariwisata & Ekonomi Kreatif</option>
                    <option value="Pendidikan & SDM">Pendidikan & SDM</option>
                    <option value="Pelayanan Publik & Digital">Pelayanan Publik & Digital</option>
                    <option value="Ketahanan Pangan">Ketahanan Pangan & Industri</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Judul Permohonan Kerja Sama</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kesepakatan Bersama Pengembangan Program Smart City & Energi Terbarukan"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Instansi / Perusahaan Pemohon</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap Instansi"
                  value={formData.institution}
                  onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Penanggung Jawab (NIP/Nama)</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama Lengkap PJ"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Email Resmi PJ</label>
                  <input
                    type="email"
                    required
                    placeholder="pj@instansi.go.id"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Ringkasan Eksekutif Maksud & Tujuan</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Jelaskan secara singkat ruang lingkup, manfaat bagi daerah, dan estimasi nilai investasi/sinergi..."
                  value={formData.summary}
                  onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Upload Document Box */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Upload Proposal & Dokumen Pendukung (PDF)</label>
                <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 bg-slate-950 rounded-xl p-4 text-center cursor-pointer transition-colors relative">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                  <p className="text-xs text-slate-300 font-medium">
                    {fileName ? <span className="text-emerald-400 font-semibold">{fileName}</span> : 'Klik atau seret berkas Proposal (PDF, maks 15MB)'}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1">Lampirkan Surat Penawaran Resmi & Profil Instansi</p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <FilePlus className="w-4 h-4" />
                  <span>Kirim Permohonan ke Tim TKKSD</span>
                </button>
              </div>

            </form>
          )}

        </div>
      </div>
    </div>
  );
};
