'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wallet } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const [namaKasir, setNamaKasir] = useState('');
  const [namaToko, setNamaToko] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password minimal 6 karakter ya.');
      return;
    }

    setIsLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nama_kasir: namaKasir },
      },
    });

    if (signUpError) {
      setError(
        signUpError.message.includes('already registered')
          ? 'Email ini sudah terdaftar. Coba masuk aja.'
          : 'Gagal mendaftar. Coba lagi ya.'
      );
      setIsLoading(false);
      return;
    }

    // update nama_toko jika diisi (kolom tambahan di tabel users)
    if (data.user && namaToko) {
      await supabase.from('users').update({ nama_toko: namaToko }).eq('id', data.user.id);
    }

    setIsLoading(false);

    // jika project Supabase mewajibkan konfirmasi email
    if (data.session === null) {
      setSuccess(true);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  if (success) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center min-h-screen bg-navy-950 px-6 text-center">
        <div className="bg-white rounded-3xl p-8 max-w-md">
          <h1 className="font-display text-xl font-bold text-navy-950 mb-2">
            Cek email kamu 📩
          </h1>
          <p className="text-navy-700 text-sm mb-6">
            Kami sudah kirim link konfirmasi ke <strong>{email}</strong>. Klik link
            itu dulu sebelum masuk ya.
          </p>
          <Link href="/login">
            <Button fullWidth>Kembali ke Login</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col min-h-screen bg-navy-950">
      <div className="flex-1 flex flex-col max-w-md w-full mx-auto px-6 pt-12 pb-8">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-navy-800 mb-4">
            <Wallet size={32} className="text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Daftar Akun</h1>
          <p className="text-navy-100/60 text-sm mt-1 text-center">
            Buat akun kasir baru untuk mulai closing harian.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 flex flex-col gap-4"
        >
          <Input
            label="Nama Kasir"
            placeholder="contoh: Budi Santoso"
            value={namaKasir}
            onChange={(e) => setNamaKasir(e.target.value)}
            required
          />
          <Input
            label="Nama Toko (opsional)"
            placeholder="contoh: Warung Bu Tini"
            value={namaToko}
            onChange={(e) => setNamaToko(e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            placeholder="kasir@tokoanda.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            placeholder="Minimal 6 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />

          {error && (
            <p className="text-sm text-status-minus bg-status-minus-bg rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" fullWidth isLoading={isLoading} className="mt-2">
            Daftar
          </Button>
        </form>

        <p className="text-center text-navy-100/60 text-sm mt-6">
          Sudah punya akun?{' '}
          <Link href="/login" className="text-white font-medium underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}
