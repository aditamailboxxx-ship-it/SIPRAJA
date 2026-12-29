'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, History, Search, ShieldCheck, Smartphone, X, Users } from 'lucide-react';
import { roles, type RoleUser, type SystemRole } from '@/lib/systemRoles';

type Panel = { users: RoleUser[]; active: boolean };
type Enrollment = { qr: string; manual: string };
const input = 'w-full rounded-xl border border-slate-600 bg-[#081b30] px-4 py-3 text-sm text-white focus:outline-2 focus:outline-amber-300';
const primary = 'cursor-pointer rounded-xl bg-[#e9c25e] px-5 py-3 text-sm font-bold text-[#08203b] hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed';
const options = Object.entries(roles).map(([value,label]) => <option key={value} value={value}>{label}</option>);

async function request<T>(body?: object): Promise<T> {
  const response = await fetch('/api/admin/roles', {
    cache: 'no-store',
    ...(body && { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Gagal memuat data.');
  return data;
}

export default function AdminRoles() {
  const [panel,setPanel] = useState<Panel>();
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('');
  const [selected,setSelected] = useState<RoleUser>();
  const [role,setRole] = useState<SystemRole>('TAMU');
  const [enrollment,setEnrollment] = useState<Enrollment>();
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [failure,setFailure] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    request<Panel>().then(setPanel).catch(err => setNotice(err.message));
  }, []);

  function open(user?: RoleUser) {
    setSelected(user);
    setRole(user?.role || 'TAMU');
    setFailure('');
    setEnrollment(undefined);
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!panel || busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const code = data.get('code');
    setBusy(true);
    setFailure('');
    try {
      if (!selected && !enrollment) {
        const result = await request<Enrollment>({ action:'enroll', password:data.get('password') });
        setEnrollment(result);
        return;
      }
      if (selected) {
        await request({ action:'change', id:selected.id, previous:selected.role, role, code });
        setPanel({ ...panel, users:panel.users.map(user => user.id === selected.id ? {...user,role} : user) });
        setNotice('Role ' + selected.name + ' berhasil diubah menjadi ' + roles[role] + '.');
      } else {
        await request({ action:'activate', code });
        setPanel({...panel,active:true});
        setNotice('Authenticator aktif. Gunakan kode berikutnya untuk mengubah role.');
      }
      dialog.current?.close();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Koneksi gagal. Coba lagi.');
    } finally {
      form.querySelectorAll('input').forEach(field => { field.value = ''; });
      setBusy(false);
    }
  }

  const users = panel?.users.filter(user =>
    (!filter || user.role === filter) &&
    [user.name,user.email,user.institution].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  ) || [];

  return <main className="min-h-screen bg-[#071628] text-slate-100">
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-10">
      <nav className="flex justify-between text-sm font-semibold text-slate-300">
        <Link href="/portal" className="flex items-center gap-2 hover:text-amber-300"><ArrowLeft size={17}/> Portal</Link>
        <Link href="/admin/settings" className="flex items-center gap-2 hover:text-amber-300"><History size={17}/> Log aktivitas</Link>
      </nav>
      <div className="my-9">
        <p className="text-xs font-bold tracking-[.2em] text-[#e9c25e]">SIPRAJA · SUPER ADMIN</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Pengguna dan hak akses</h1>
      </div>
      {notice && <p role="status" className="mb-5 rounded-xl bg-sky-950 p-4 text-sm">{notice}</p>}
      {!panel && !notice && <p>Memuat pengguna…</p>}
      {panel && <>
        <section className="mb-7 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-700 bg-[#102841] p-5">
          <ShieldCheck className={panel.active ? 'text-emerald-300' : 'text-amber-300'} size={32}/>
          <div className="min-w-48 flex-1">
            <h2 className="font-bold">{panel.active ? 'Authenticator aktif' : 'Hubungkan Authenticator'}</h2>
            <p className="mt-1 text-sm text-slate-300">{panel.active ? 'Setiap perubahan role memerlukan kode baru dari HP Anda.' : 'Aktifkan verifikasi di HP Anda untuk mengubah role pengguna.'}</p>
          </div>
          {!panel.active && <button className={primary} onClick={()=>open()}>Aktifkan Authenticator</button>}
        </section>
        <section className="rounded-2xl border border-slate-700 bg-[#0d2138]">
          <div className="flex flex-wrap items-center gap-3 p-5">
            <h2 className="mr-auto flex items-center gap-2 font-semibold"><Users size={19}/> Pengguna ({users.length})</h2>
            <label className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-3.5 text-slate-400" size={17}/>
              <input className={input+' pl-10'} aria-label="Cari pengguna" placeholder="Nama, email, atau instansi" value={search} onChange={e=>setSearch(e.target.value)}/>
            </label>
            <select className={input+' sm:max-w-52'} aria-label="Filter role" value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="">Semua role</option>{options}
            </select>
          </div>
          {users.map(user=><article key={user.id} className="grid items-center gap-3 border-t border-slate-700/80 px-5 py-5 sm:grid-cols-[2fr_1.3fr_1fr_auto]">
            <div className="min-w-0 break-words">
              <h3 className="font-semibold">{user.name}</h3>
              <p className="text-sm text-slate-400">{user.email}</p>
            </div>
            <p className="text-sm text-slate-300">{user.institution || 'Instansi belum diisi'}</p>
            <span className="w-fit rounded-lg bg-sky-400/10 px-3 py-1.5 text-xs font-semibold text-sky-200">{roles[user.role]}</span>
            {user.self ? <span className="text-sm text-slate-400">Akun Anda</span> :
              <button disabled={!panel.active} onClick={()=>open(user)} className="cursor-pointer rounded-lg border border-amber-300/40 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-300/10 disabled:cursor-not-allowed disabled:opacity-40">Ubah role</button>}
          </article>)}
          {!users.length && <p className="p-8 text-center text-slate-400">Tidak ada pengguna yang cocok.</p>}
        </section>
      </>}
    </div>
    <dialog ref={dialog} aria-labelledby="title" className="m-auto max-h-[92dvh] w-[min(92vw,460px)] rounded-2xl border border-slate-600 bg-[#102841] p-6 text-white backdrop:bg-black/70"
      onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>{setEnrollment(undefined);dialog.current?.querySelector('form')?.reset()}}>
      <form className="space-y-5" onSubmit={submit}>
        <div className="flex items-center gap-3">
          <Smartphone className="text-amber-300"/>
          <h2 id="title" className="flex-1 text-lg font-bold">{selected ? 'Konfirmasi perubahan role' : 'Aktifkan Authenticator'}</h2>
          <button type="button" aria-label="Tutup" disabled={busy} onClick={()=>dialog.current?.close()}><X size={20}/></button>
        </div>
        {selected ? <>
          <div className="break-words text-sm"><strong>{selected.name}</strong><p>{selected.email}</p><p className="mt-2 text-slate-300">Role saat ini · {roles[selected.role]}</p></div>
          <label className="block text-sm">Role baru
            <select disabled={busy} className={input+' mt-2'} value={role} onChange={e=>setRole(e.target.value as SystemRole)}>{options}</select>
          </label>
          {role === 'SUPER_ADMIN' && <p className="text-sm text-amber-200">Pengguna ini akan mendapat akses penuh, termasuk mengelola role pengguna lain.</p>}
        </> : enrollment ? <>
          <p className="text-sm">Pindai QR dengan Google atau Microsoft Authenticator dalam 10 menit. Simpan kunci ini hanya di perangkat Anda.</p>
          <Image unoptimized src={enrollment.qr} width={224} height={224} alt="QR aktivasi Authenticator pribadi" className="mx-auto rounded-xl"/>
          <details className="text-sm"><summary>Kunci untuk input manual</summary><code className="break-all">{enrollment.manual}</code></details>
        </> : <label className="block text-sm">Konfirmasi password akun SIPRAJA Anda
          <input className={input+' mt-2'} name="password" type="password" autoComplete="current-password" required/>
        </label>}
        {(selected || enrollment) && <label className="block text-sm">Kode Authenticator
          <input className={input+' mt-2 text-center tracking-[.45em]'} name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="000000" autoComplete="one-time-code" required/>
        </label>}
        {failure && <p role="alert" className="text-sm text-rose-300">{failure}</p>}
        <button className={primary+' w-full'} disabled={busy || selected?.role===role}>
          {busy ? 'Memproses…' : selected ? 'Verifikasi dan simpan' : enrollment ? 'Verifikasi dan aktifkan' : 'Tampilkan QR'}
        </button>
      </form>
    </dialog>
  </main>;
}
