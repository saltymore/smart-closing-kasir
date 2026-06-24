'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wallet } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError('Email atau password salah. Coba cek lagi ya.');
      setIsLoading(false);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <main className="flex-1 flex flex-col min-h-screen bg-navy-950">
      <div className="flex-1 flex flex-col max-w-md w-full mx-auto px-6 pt-16 pb-8">
        <div className="flex flex-col items-center mb-10">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-navy-800 mb-4">
            <Wallet size={32} className="text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Smart Closing Kasir
          </h1>
          <p className="text-navy-100/60 text-sm mt-1 text-center">
            Closing harian jadi gampang, selisih kas ketemu sendiri.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 flex flex-col gap-4"
        >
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
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />

          {error && (
            <p className="text-sm text-status-minus bg-status-minus-bg rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" fullWidth isLoading={isLoading} className="mt-2">
            Masuk
          </Button>
        </form>

        <p className="text-center text-navy-100/60 text-sm mt-6">
          Belum punya akun?{' '}
          <Link href="/register" className="text-white font-medium underline">
            Daftar di sini
          </Link>
        </p>
      </div>
    </main>
  );
}
