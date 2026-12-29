'use client';

import React, { useState } from 'react';
import { APP_CONFIG } from '@/data/config';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, MessageSquare } from 'lucide-react';

export const ContactSection: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    institution: '',
    subject: '',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ name: '', email: '', institution: '', subject: '', message: '' });
    }, 4000);
  };

  return (
    <section id="kontak" className="py-24 bg-slate-950 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column: Office & Contact Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Sekretariat TKKSD Kota Bontang</span>
              </div>
              <h2 className="text-3xl font-extrabold text-white tracking-tight">
                Hubungi Kami & Layanan Konsultasi
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Tim TKKSD Bagian Pemerintahan Sekretariat Daerah Kota Bontang siap melayani konsultasi penyiapan draft MoU, verifikasi proposal, dan pendampingan kerja sama daerah.
              </p>
            </div>

            {/* Info Cards */}
            <div className="space-y-4 pt-2">
              <div className="glass-card p-4 rounded-xl border border-white/10 flex items-start gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-lg shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Alamat Sekretariat Setda</h4>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1">
                    {APP_CONFIG.address}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="glass-card p-4 rounded-xl border border-white/10 flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-lg shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-semibold text-slate-400">Email Layanan</h4>
                    <p className="text-xs font-bold text-white">{APP_CONFIG.email}</p>
                  </div>
                </div>

                <div className="glass-card p-4 rounded-xl border border-white/10 flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-lg shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-semibold text-slate-400">Telepon / Fax</h4>
                    <p className="text-xs font-bold text-white">{APP_CONFIG.phone}</p>
                  </div>
                </div>
              </div>

              <div className="glass-card p-4 rounded-xl border border-white/10 flex items-center gap-3">
                <div className="p-2.5 bg-teal-500/20 text-teal-400 rounded-lg shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-[11px] font-semibold text-slate-400">Jam Operasional Pelayanan</h4>
                  <p className="text-xs font-bold text-white">{APP_CONFIG.workingHours}</p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7 glass-card rounded-2xl p-6 sm:p-8 border border-white/10 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white mb-2">Kirim Pesan atau Pertanyaan Khusus</h3>
            <p className="text-xs text-slate-400 mb-6">
              Isi formulir di bawah ini untuk mengirimkan pertanyaan langsung ke Sekretariat TKKSD Kota Bontang.
            </p>

            {submitted ? (
              <div className="py-10 text-center space-y-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h4 className="text-white font-bold text-sm">Pesan Berhasil Terkirim!</h4>
                <p className="text-xs text-slate-300 max-w-sm mx-auto">
                  Terima kasih atas tanggapan Anda. Petugas Sekretariat TKKSD Kota Bontang akan merespons melalui email resmi Anda.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      placeholder="Nama Anda"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Alamat Email</label>
                    <input
                      type="email"
                      required
                      placeholder="email@instansi.go.id"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Nama Instansi / Lembaga</label>
                    <input
                      type="text"
                      required
                      placeholder="Instansi asal"
                      value={form.institution}
                      onChange={(e) => setForm({ ...form, institution: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Subjek / Topik</label>
                    <input
                      type="text"
                      required
                      placeholder="Konsultasi MoU / Pertanyaan Alur"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Isi Pesan / Pertanyaan</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Tuliskan secara lengkap maksud pertanyaan atau permintaan pendampingan..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Pesan ke Tim TKKSD</span>
                </button>
              </form>
            )}

          </div>

        </div>

      </div>
    </section>
  );
};
