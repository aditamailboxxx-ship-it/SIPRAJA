'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  User, 
  Mail, 
  Phone, 
  Briefcase, 
  Building2, 
  Shield, 
  Camera, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  Lock, 
  Sparkles,
  RefreshCw,
  FileBadge,
  Eye,
  EyeOff
} from 'lucide-react';
import { 
  getSimkerdaSession, 
  setSimkerdaSession, 
  SimkerdaUser 
} from '@/lib/simkerdaAuth';
import { supabase } from '@/lib/db';
import { logActivity } from '@/lib/auditLogger';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';
import { AppFooter } from '@/components/layout/AppFooter';
import { categories, needsNip, profileError } from '@/lib/registration';

export default function ProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [form, setForm] = useState({
    institution_category: '',
    city_origin: '',
    full_name: '',
    nip: '',
    phone_number: '',
    position_title: '',
    institution_name: '',
    email: '',
    role: 'USER',
    avatar_url: '',
  });

  const [currentUser, setCurrentUser] = useState<SimkerdaUser | null>(null);
  const [requiresProfile, setRequiresProfile] = useState(false);
  const completing = requiresProfile && currentUser?.needsProfile;
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password Update State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // 1. Fetching Data Profil Awal & Pembersihan Metadata Auth
  useEffect(() => {
    document.title = 'Profil Saya | SIPRAJA Kota Bontang';

    const fetchInitialProfile = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        // Ambil user login dari Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.getUser();
        const user = authData?.user;

        if (user) {
          setAuthUserId(user.id);

          // PEMBERSIHAN OTOMATIS: Jika user_metadata auth mengandung avatar_url besar/base64, hapus segera dari JWT auth
          if (user.user_metadata?.avatar_url) {
            try {
              await supabase.auth.updateUser({
                data: {
                  avatar_url: null,
                },
              });
            } catch (cleanupErr) {
              console.warn('[Profile] Cleanup bloated auth user_metadata notice:', cleanupErr);
            }
          }
          
          // Query langsung ke tabel user_profiles di Database
          const { data, error } = await supabase
            .from('user_profiles')
            .select('id, full_name, nip, phone_number, position_title, institution_name, institution_category, city_origin, role, avatar_url')
            .eq('id', user.id)
            .maybeSingle();

          if (!error && data) {
            const rawAvatar = data.avatar_url;
            const validAvatar = (rawAvatar && typeof rawAvatar === 'string' && rawAvatar.startsWith('http') && !rawAvatar.startsWith('data:')) ? rawAvatar : '';
            const profilePhone = data.phone_number || '';
            const profileNip = data.nip || '';
            const profileName = data.full_name || user.email || 'Pengguna SIPRAJA';
            const required = !!user.app_metadata?.require_profile;
            setRequiresProfile(required);
            const profilePosition = data.position_title || (required ? '' : 'Pegawai / Penanggung Jawab');
            const profileInstitution = data.institution_name || (required ? '' : 'Sekretariat Daerah Kota Bontang');

            setForm({
              institution_category: data.institution_category || '',
              city_origin: data.city_origin || '',
              full_name: profileName,
              nip: profileNip,
              phone_number: profilePhone,
              position_title: profilePosition,
              institution_name: profileInstitution,
              email: user.email || '',
              role: data.role || 'USER',
              avatar_url: validAvatar,
            });

            const sessionObj: SimkerdaUser = {
              needsProfile: required && !!profileError(data),
              id: data.id,
              auth_user_id: data.id,
              name: profileName,
              email: user.email || '',
              role: data.role || 'USER',
              nip: profileNip,
              phone: profilePhone,
              avatar_url: validAvatar,
              instansi_opd: profileInstitution,
              subUnit: profilePosition,
              unit_kerja: profilePosition,
              isVerified: true,
            };
            setCurrentUser(sessionObj);
            setSimkerdaSession(sessionObj);
            return;
          }
        }

        // Fallback: Check local user session
        const session = getSimkerdaSession();
        if (session) {
          setCurrentUser(session);
          setAuthUserId(session.auth_user_id || session.id || null);
          const sessAvatar = (session.avatar_url && typeof session.avatar_url === 'string' && session.avatar_url.startsWith('http') && !session.avatar_url.startsWith('data:')) ? session.avatar_url : '';
          setForm({
            institution_category: session.institutionCategory || '',
            city_origin: '',
            full_name: session.name || '',
            nip: session.nip || '',
            phone_number: session.phone || '',
            position_title: session.subUnit || session.unit_kerja || 'Pegawai / Penanggung Jawab',
            institution_name: session.instansi_opd || session.institution || session.subUnit || 'Sekretariat Daerah Kota Bontang',
            email: session.email || '',
            role: session.role || 'USER',
            avatar_url: sessAvatar,
          });
        }
      } catch (err: any) {
        console.error('[Profile] Error loading initial profile:', err);
        setErrorMessage(err?.message || 'Gagal memuat data profil dari database.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchInitialProfile();
  }, []);

  // 1. Upload File Binary Langsung ke Supabase Storage (DILARANG Base64)
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Reset input file value agar bisa memilih file yang sama jika perlu
    e.target.value = '';

    // Validasi Tipe File: Hanya .jpg, .jpeg, .png
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    const lowerName = selectedFile.name.toLowerCase();
    const isValidExt = lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.png');

    if (!allowedTypes.includes(selectedFile.type) && !isValidExt) {
      setErrorMessage('Format file tidak didukung. Harap unggah foto berekstensi .JPG, .JPEG, atau .PNG.');
      return;
    }

    // Validasi Ukuran File: Maksimal 2 MB
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
    if (selectedFile.size > MAX_FILE_SIZE) {
      setErrorMessage('Ukuran file foto profil terlalu besar. Maksimal 2 MB.');
      return;
    }

    setIsUploadingPhoto(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      const uid = user?.id || authUserId || currentUser?.auth_user_id || currentUser?.id;

      if (!uid) {
        throw new Error('Sesi pengguna tidak ditemukan. Silakan login kembali.');
      }

      const fileExt = selectedFile.name.split('.').pop()?.toLowerCase() || 'png';
      const filePath = `${uid}/avatar.${fileExt}`;

      // 1. Unggah file binary langsung ke bucket Supabase Storage 'avatars'
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, selectedFile, { 
          upsert: true,
          contentType: selectedFile.type || `image/${fileExt}`
        });

      if (uploadError) {
        console.error('[Profile] Storage upload error:', uploadError);
        throw new Error(`Gagal mengunggah foto ke Supabase Storage: ${uploadError.message}. Pastikan bucket 'avatars' sudah dibuat dan diset Public.`);
      }

      // 2. Dapatkan Public URL permanen yang pendek
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      if (!publicUrl) {
        throw new Error('Gagal mendapatkan Public URL foto profil.');
      }

      const avatarUrl = `${publicUrl}?t=${Date.now()}`;
      setForm((prev) => ({ ...prev, avatar_url: avatarUrl }));
      setSuccessMessage('Foto profil berhasil diunggah ke storage. Klik "Simpan Perubahan" untuk menerapkan.');
    } catch (err: any) {
      console.error('[Profile] Avatar upload handler error:', err);
      setErrorMessage(err?.message || 'Terjadi kesalahan saat mengunggah foto profil.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // 2. Update user_profiles & Sinkronisasi Sesi Auth
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      const targetUserId = user?.id || authUserId || currentUser?.auth_user_id || currentUser?.id;

      if (!targetUserId) {
        throw new Error('Identitas pengguna tidak ditemukan. Silakan login ulang.');
      }

      // Pastikan avatar_url adalah URL string pendek (bukan Base64)
      const cleanAvatarUrl = (form.avatar_url && form.avatar_url.startsWith('http') && !form.avatar_url.startsWith('data:')) 
        ? form.avatar_url 
        : null;

      const validation = requiresProfile && profileError(form);
      if (validation) throw new Error(validation);
      const { data: saved, error: dbError } = await supabase
        .from('user_profiles')
        .update({
          ...(completing ? {
            institution_category: form.institution_category,
            institution_name: form.institution_name.trim(),
            instansi_opd: form.institution_name.trim(),
            city_origin: form.city_origin.trim(),
          } : {}),
          nama: form.full_name.trim(),
          phone: form.phone_number.trim(),
          avatar_url: cleanAvatarUrl,
          full_name: form.full_name.trim(),
          nip: form.nip.trim(),
          phone_number: form.phone_number.trim(),
          position_title: form.position_title.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId)
        .select('id')
        .single();

      if (dbError || !saved) {
        console.error('[Profile] Supabase update user_profiles error:', dbError);
        throw new Error(dbError?.message || 'Profil belum tersimpan. Silakan coba lagi.');
      }

      // 2. Pada updateUser metadata, JANGAN sertakan avatar_url besar (hanya data nama sederhana)
      try {
        await supabase.auth.updateUser({
          data: { 
            full_name: form.full_name.trim() 
          }
        });
      } catch (authMetaErr) {
        console.warn('[Profile] Notice updating auth user_metadata:', authMetaErr);
      }

      // 3. Update public.users table untuk konsistensi data
      try {
        await supabase
          .from('users')
          .update({
            full_name: form.full_name.trim(),
            nip: form.nip.trim(),
            phone: form.phone_number.trim(),
            avatar_url: cleanAvatarUrl,
            sub_unit: form.position_title.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', targetUserId);
      } catch {}

      // 4. Update in-memory & localStorage session
      const updatedUser: SimkerdaUser = {
        ...(currentUser || ({} as SimkerdaUser)),
        needsProfile: false,
        institutionCategory: form.institution_category,
        institution: form.institution_name.trim(),
        id: targetUserId,
        auth_user_id: targetUserId,
        name: form.full_name.trim(),
        nip: form.nip.trim(),
        phone: form.phone_number.trim(),
        avatar_url: cleanAvatarUrl || '',
        subUnit: form.position_title.trim(),
        unit_kerja: form.position_title.trim(),
        instansi_opd: form.institution_name,
        email: form.email,
        role: (form.role as any) || 'USER',
        isVerified: true,
      };

      setSimkerdaSession(updatedUser);
      setCurrentUser(updatedUser);

      // 5. Tampilkan alert/toast sukses
      setSuccessMessage('Profil berhasil diperbarui.');

      // 6. Catat log aktivitas universal
      await logActivity({
        action: 'UPDATE_PROFILE',
        module: 'AUTH',
        record_id: targetUserId,
        details: {
          full_name: form.full_name.trim(),
          nip: form.nip.trim(),
          phone_number: form.phone_number.trim(),
          position_title: form.position_title.trim(),
          has_avatar: Boolean(cleanAvatarUrl),
          updated_at: new Date().toISOString()
        }
      });

      if (completing) router.replace('/portal');
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error('[Profile] Submit error:', err);
      setErrorMessage(err?.message || 'Terjadi kesalahan saat menyimpan data profil.');
    } finally {
      setIsSaving(false);
    }
  };

  // 3. Handler Update Password (Supabase Auth)
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    // 1. Validasi Sisi Klien
    if (!newPassword || newPassword.length < 8) {
      const msg = 'Kata sandi baru minimal 8 karakter!';
      setPasswordError(msg);
      showToast(msg, 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'Konfirmasi kata sandi tidak cocok!';
      setPasswordError(msg);
      showToast(msg, 'error');
      return;
    }

    // 2. Eksekusi Supabase
    setIsUpdatingPassword(true);

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        setPasswordError(error.message);
        showToast(error.message, 'error');
      } else {
        setNewPassword('');
        setConfirmPassword('');
        const successMsg = 'Kata sandi berhasil diperbarui!';
        setPasswordSuccess(successMsg);
        showToast(successMsg, 'success');

        try {
          await logActivity({ action: 'UPDATE_PASSWORD', module: 'AUTH' });
        } catch (auditErr) {
          console.warn('[Profile] Log activity notice:', auditErr);
        }
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Terjadi kesalahan sistem saat memperbarui kata sandi.';
      setPasswordError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const userInitials = (form.full_name || currentUser?.name || 'GS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || 'GS';

  return (
    <div className="min-h-screen bg-[#071526] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0A2540] relative">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-slideIn max-w-md ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-2 border-rose-500 text-white shadow-rose-950/50'
              : 'bg-[#0A2540] border-2 border-[#D4AF37] text-white shadow-black/60'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-bold text-slate-100 leading-relaxed">{toast.message}</span>
        </div>
      )}

      {/* Universal Top Navbar */}
      <SimkerdaNavbar title="Profil Akun Pengguna" subtitle="Portal Layanan Terpadu SIPRAJA" />

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#0A2540] hover:bg-[#D4AF37] text-slate-200 hover:text-[#0A2540] border border-[#D4AF37]/30 rounded-xl text-xs font-bold transition-all shadow-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Portal Hub</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Status Akun:</span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              Aktif & Terverifikasi
            </span>
          </div>
        </div>

        {/* Profile Card Form */}
        <div className="glass-card bg-[#0A2540]/90 border border-[#D4AF37]/40 shadow-2xl rounded-2xl p-6 sm:p-10 backdrop-blur-xl relative overflow-hidden">
          
          {/* Top Ambient Glow */}
          <div className="absolute -top-24 right-1/4 w-72 h-72 bg-[#D4AF37]/15 rounded-full blur-3xl pointer-events-none" />

          {/* Header Title */}
          <div className="border-b border-white/10 pb-6 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] text-[11px] font-bold border border-[#D4AF37]/30 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Manajemen Identitas Akun</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Pengaturan Profil Saya
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Perbarui informasi identitas diri, kontak, dan jabatan Anda pada database sistem SIPRAJA.
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <span className="text-xs text-slate-400">Role:</span>
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-[#D4AF37] text-[#0A2540] shadow-sm">
                {form.role}
              </span>
            </div>
          </div>

          {/* Feedback Alerts */}
          {successMessage && (
            <div className="mb-6 p-4 bg-emerald-500/20 border border-emerald-500/50 rounded-xl text-xs text-emerald-200 flex items-start gap-3 animate-fade-in shadow-md">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-300">Pembaruan Berhasil</p>
                <p className="mt-0.5 text-emerald-200/90">{successMessage}</p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-xs text-red-200 flex items-start gap-3 animate-fade-in shadow-md">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-300">Terjadi Kendala</p>
                <p className="mt-0.5 text-red-200/90 font-mono text-[11px]">{errorMessage}</p>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
              <RefreshCw className="w-8 h-8 text-[#D4AF37] animate-spin" />
              <p className="text-xs font-bold">Memuat data profil dari database Supabase...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Foto Profil / Avatar Uploader */}
              <div className="bg-[#071526] p-5 sm:p-6 rounded-2xl border border-white/10 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative group">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-[#D4AF37] to-amber-600 text-[#0A2540] font-black text-2xl sm:text-3xl flex items-center justify-center border-4 border-amber-300 shadow-xl overflow-hidden">
                    {form.avatar_url && form.avatar_url.startsWith('http') && !form.avatar_url.startsWith('data:') ? (
                      <img 
                        src={form.avatar_url} 
                        alt={form.full_name} 
                        className="w-full h-full object-cover" 
                        onError={() => setForm(prev => ({ ...prev, avatar_url: '' }))}
                      />
                    ) : (
                      <span>{userInitials}</span>
                    )}
                  </div>

                  {/* Camera Overlay button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="absolute bottom-0 right-0 p-2 bg-[#D4AF37] hover:bg-amber-300 text-[#0A2540] rounded-full shadow-lg border-2 border-[#0A2540] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                    title="Unggah Foto Profil Baru (.JPG, .JPEG, .PNG - Maks 2MB)"
                  >
                    <Camera className="w-4 h-4 font-bold" />
                  </button>
                </div>

                <div className="flex flex-col text-center sm:text-left space-y-1.5 flex-1">
                  <h3 className="text-sm font-bold text-white">Foto Profil Pengguna</h3>
                  <p className="text-xs text-slate-400">
                    Format file: <span className="text-amber-400 font-semibold">.JPG, .JPEG, .PNG</span> (Maksimal <span className="text-amber-400 font-semibold">2 MB</span>). Foto disimpan langsung di Supabase Storage.
                  </p>
                  <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingPhoto}
                      className="px-3.5 py-1.5 bg-[#0A2540] hover:bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{isUploadingPhoto ? 'Mengunggah ke Storage...' : 'Pilih Foto Baru'}</span>
                    </button>

                    {form.avatar_url && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, avatar_url: '' }))}
                        className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 rounded-xl text-xs font-semibold transition-all"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>

                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handlePhotoUpload} 
                    accept="image/jpeg,image/jpg,image/png" 
                    className="hidden" 
                  />
                </div>
              </div>

              {/* Grid Form Input Fields */}
              {completing && <p className="rounded-xl bg-amber-400/10 p-4 text-sm text-amber-200">
                Lengkapi data berikut untuk membuka modul sesuai hak akses Anda. Periksa nama dari Google sebelum menyimpan.
              </p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                {completing && <>
                  <label className="text-xs font-bold text-slate-200">Kategori Instansi / Lembaga *
                    <select required value={form.institution_category}
                      onChange={e=>setForm({...form,institution_category:e.target.value})}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071526] px-4 py-3 font-normal text-white">
                      <option value="">Pilih kategori instansi</option>
                      {categories.map(category=><option key={category}>{category}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-200">Asal Wilayah / Kota Instansi *
                    <input required value={form.city_origin} placeholder="Contoh: Kota Bontang"
                      onChange={e=>setForm({...form,city_origin:e.target.value})}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071526] px-4 py-3 font-normal text-white"/>
                  </label>
                </>}
                
                {/* 1. Nama Lengkap (Editable) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Nama Lengkap & Gelar <span className="text-[#D4AF37]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      placeholder="Nama lengkap dan gelar"
                      className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  </div>
                </div>

                {/* 2. NIP Pegawai / ASN (Editable) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    NIP / Identitas Pegawai {requiresProfile && needsNip(form.institution_category) ? '* (18 digit)' : '(opsional)'}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={form.nip}
                      required={requiresProfile && needsNip(form.institution_category)}
                      pattern={requiresProfile && needsNip(form.institution_category) ? '[0-9]{18}' : undefined}
                      onChange={(e) => setForm({ ...form, nip: e.target.value })}
                      placeholder="Masukkan NIP 18 digit"
                      className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white font-mono placeholder-slate-500 focus:outline-none transition-colors"
                    />
                    <FileBadge className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  </div>
                </div>

                {/* 3. Nomor WhatsApp / HP Aktif (Editable) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Nomor WhatsApp / HP Aktif <span className="text-[#D4AF37]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={form.phone_number}
                      onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                      placeholder="Contoh: 081234567890"
                      className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  </div>
                </div>

                {/* 4. Jabatan / Unit Kerja (Editable) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Jabatan / Unit Kerja <span className="text-[#D4AF37]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={form.position_title}
                      onChange={(e) => setForm({ ...form, position_title: e.target.value })}
                      placeholder="Contoh: Pranata Komputer / Staf Analis"
                      className="w-full bg-[#071526] border border-white/15 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
                    />
                    <Briefcase className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  </div>
                </div>

                {/* 5. Alamat Email (READ-ONLY) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-400">
                      Alamat Email Akun
                    </label>
                    <span className="text-[10px] text-amber-400 flex items-center gap-1 font-semibold">
                      <Lock className="w-3 h-3" /> Read-Only
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="email"
                      disabled
                      value={form.email}
                      className="w-full bg-[#071526]/50 border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-400 cursor-not-allowed select-none"
                    />
                    <Mail className="w-4 h-4 text-slate-500 absolute right-3.5 top-3.5" />
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Email terikat dengan akun SIPRAJA Anda.
                  </p>
                </div>

                {completing ? (
                  <label className="text-xs font-bold text-slate-200">Nama Instansi / Perusahaan / Lembaga *
                    <input required value={form.institution_name} placeholder="Masukkan nama instansi"
                      onChange={e=>setForm({...form,institution_name:e.target.value})}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071526] px-4 py-3 font-normal text-white"/>
                  </label>
                ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-400">
                      Instansi / Perangkat Daerah (OPD)
                    </label>
                    <span className="text-[10px] text-amber-400 flex items-center gap-1 font-semibold">
                      <Lock className="w-3 h-3" /> Read-Only
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      disabled
                      value={form.institution_name}
                      className="w-full bg-[#071526]/50 border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-400 cursor-not-allowed select-none"
                    />
                    <Building2 className="w-4 h-4 text-slate-500 absolute right-3.5 top-3.5" />
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Untuk mutasi instansi, hubungi Administrator Bagian Pemerintahan.
                  </p>
                </div>
                )}

              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-end gap-3">
                <Link
                  href="/portal"
                  className="w-full sm:w-auto px-5 py-3 rounded-xl border border-white/15 hover:bg-white/5 text-slate-300 hover:text-white text-xs font-bold text-center transition-colors"
                >
                  Batal
                </Link>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#D4AF37] via-amber-400 to-[#D4AF37] hover:from-amber-300 hover:to-amber-400 text-[#0A2540] font-extrabold text-xs rounded-xl transition-all shadow-lg shadow-[#D4AF37]/25 hover:shadow-[#D4AF37]/40 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#0A2540]" />
                      <span>Menyimpan Perubahan...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 text-[#0A2540]" />
                      <span>{completing ? 'Simpan dan Kembali ke Portal' : 'Simpan Perubahan'}</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          )}

        </div>

        {/* Security & Password Card Form */}
        <div className="glass-card bg-[#0A2540]/90 border border-[#D4AF37]/40 shadow-2xl rounded-2xl p-6 sm:p-10 backdrop-blur-xl relative overflow-hidden mt-8">
          
          {/* Top Ambient Glow */}
          <div className="absolute -top-24 right-1/4 w-72 h-72 bg-[#D4AF37]/15 rounded-full blur-3xl pointer-events-none" />

          {/* Header Title */}
          <div className="border-b border-white/10 pb-6 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] text-[11px] font-bold border border-[#D4AF37]/30 mb-2">
                <Lock className="w-3.5 h-3.5" />
                <span>Keamanan Akun</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Keamanan &amp; Ubah Kata Sandi
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Perbarui kata sandi akun Anda secara berkala untuk menjaga keamanan data di portal SIPRAJA.
              </p>
            </div>
          </div>

          {/* Feedback Alerts */}
          {passwordSuccess && (
            <div className="mb-6 p-4 bg-emerald-500/20 border border-emerald-500/50 rounded-xl text-xs text-emerald-200 flex items-start gap-3 animate-fade-in shadow-md">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-300">Pembaruan Berhasil</p>
                <p className="mt-0.5 text-emerald-200/90">{passwordSuccess}</p>
              </div>
            </div>
          )}

          {passwordError && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-xs text-red-200 flex items-start gap-3 animate-fade-in shadow-md">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-300">Terjadi Kendala</p>
                <p className="mt-0.5 text-red-200/90 text-xs font-mono">{passwordError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* 1. Kata Sandi Baru */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Kata Sandi Baru <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Masukkan kata sandi baru (minimal 8 karakter)..."
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] rounded-xl px-4 py-3 pr-11 text-xs text-white placeholder:text-slate-500 outline-none transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                    title={showNewPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* 2. Konfirmasi Kata Sandi Baru */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Konfirmasi Kata Sandi Baru <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Ulangi kata sandi baru..."
                    className="w-full bg-[#071526] border border-white/20 focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] rounded-xl px-4 py-3 pr-11 text-xs text-white placeholder:text-slate-500 outline-none transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                    title={showConfirmPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

            </div>

            {/* Tombol Aksi Simpan Password */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="w-full sm:w-auto px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isUpdatingPassword ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Memperbarui Kata Sandi...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-slate-950" />
                    <span>Perbarui Kata Sandi</span>
                  </>
                )}
              </button>
            </div>
          </form>

        </div>

      </main>

      {/* Universal App Footer */}
      <AppFooter />
    </div>
  );
}
