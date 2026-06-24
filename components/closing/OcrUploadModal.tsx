'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { X, Upload, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { OcrExtractionResult } from '@/types';

interface OcrUploadModalProps {
  onClose: () => void;
  onConfirm: (result: OcrExtractionResult) => void;
}

/**
 * Mengekstrak angka-angka dari teks hasil OCR berdasarkan kata kunci.
 * Strategi: cari baris yang mengandung kata kunci (kas awal, penjualan, dst),
 * lalu ambil deretan digit terakhir di baris tersebut sebagai nominal.
 *
 * Ini SANGAT bergantung pada kerapian tulisan tangan asli — OCR tulisan
 * tangan punya akurasi yang jauh lebih rendah dibanding teks cetak, jadi
 * hasil ini HARUS selalu dikonfirmasi/diedit manual oleh kasir sebelum
 * disimpan (ditegakkan di komponen ini lewat form review).
 */
function extractFromText(text: string): OcrExtractionResult {
  const lines = text.toLowerCase().split('\n');
  const result: OcrExtractionResult = { raw_text: text, confidence: 0 };

  const patterns: { key: keyof OcrExtractionResult; keywords: string[] }[] = [
    { key: 'kas_awal', keywords: ['kas awal', 'kasawal', 'modal awal'] },
    { key: 'total_penjualan', keywords: ['penjualan', 'jual', 'omset', 'omzet'] },
    { key: 'belanja', keywords: ['belanja'] },
    { key: 'gas', keywords: ['gas'] },
    { key: 'batu_es', keywords: ['batu es', 'es batu', 'batues'] },
    { key: 'makan', keywords: ['makan'] },
  ];

  let matchedFields = 0;

  for (const { key, keywords } of patterns) {
    for (const line of lines) {
      if (keywords.some((kw) => line.includes(kw))) {
        // ambil semua angka di baris ini, gabungkan grup digit yang dipisah titik/koma
        const numberMatch = line.match(/[\d.,]+/g);
        if (numberMatch && numberMatch.length > 0) {
          const lastNumber = numberMatch[numberMatch.length - 1];
          const cleaned = lastNumber.replace(/[.,]/g, '');
          const parsed = parseInt(cleaned, 10);
          if (!isNaN(parsed) && parsed > 0) {
            (result[key] as number) = parsed;
            matchedFields++;
            break;
          }
        }
      }
    }
  }

  result.confidence = matchedFields / patterns.length;
  return result;
}

export function OcrUploadModal({ onClose, onConfirm }: OcrUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extracted, setExtracted] = useState<OcrExtractionResult | null>(null);
  const [error, setError] = useState('');

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImagePreview(URL.createObjectURL(file));
    setIsProcessing(true);
    setError('');

    try {
      const Tesseract = (await import('tesseract.js')).default;
      const { data } = await Tesseract.recognize(file, 'ind+eng');
      const result = extractFromText(data.text);
      setExtracted(result);
    } catch (err) {
      console.error('OCR error:', err);
      setError('Gagal membaca gambar. Coba foto yang lebih jelas atau isi manual saja.');
    } finally {
      setIsProcessing(false);
    }
  }

  function updateField(key: keyof OcrExtractionResult, value: string) {
    if (!extracted) return;
    const parsed = Number(value) || 0;
    setExtracted({ ...extracted, [key]: parsed });
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-navy-100">
          <p className="font-display font-semibold text-navy-950">
            Upload Foto Catatan Closing
          </p>
          <button onClick={onClose} aria-label="Tutup" className="p-1">
            <X size={20} className="text-navy-500" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {!extracted && (
            <>
              <div className="flex items-start gap-2 bg-navy-50 rounded-xl p-3">
                <AlertTriangle size={16} className="text-navy-600 mt-0.5 shrink-0" />
                <p className="text-xs text-navy-700">
                  Pembacaan tulisan tangan otomatis bisa kurang akurat. Pastikan kamu
                  cek dan koreksi semua angka sebelum disimpan.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />

              {imagePreview ? (
                // eslint-disable-next-line @next/next/no-img-element -- preview blob URL lokal, next/image tidak relevan di sini
                <img
                  src={imagePreview}
                  alt="Preview catatan closing"
                  className="w-full rounded-xl border border-navy-100 max-h-64 object-contain bg-navy-50"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-navy-200 rounded-xl py-10 text-navy-500"
                >
                  <Upload size={28} />
                  <span className="text-sm font-medium">Tap untuk ambil/upload foto</span>
                </button>
              )}

              {isProcessing && (
                <div className="flex items-center justify-center gap-2 py-4 text-navy-600">
                  <Loader2 size={18} className="animate-spin" />
                  <span className="text-sm">Membaca gambar...</span>
                </div>
              )}

              {error && (
                <p className="text-sm text-status-minus bg-status-minus-bg rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              {imagePreview && !isProcessing && !extracted && !error && (
                <Button variant="secondary" fullWidth onClick={() => fileInputRef.current?.click()}>
                  Ganti Foto
                </Button>
              )}
            </>
          )}

          {extracted && (
            <>
              <p className="text-sm text-navy-700">
                Berikut hasil pembacaan otomatis. <strong>Cek dan koreksi</strong> dulu
                sebelum dipakai:
              </p>

              <Input
                label="Kas Awal"
                type="number"
                prefix="Rp"
                value={extracted.kas_awal || ''}
                onChange={(e) => updateField('kas_awal', e.target.value)}
              />
              <Input
                label="Total Penjualan"
                type="number"
                prefix="Rp"
                value={extracted.total_penjualan || ''}
                onChange={(e) => updateField('total_penjualan', e.target.value)}
              />
              <Input
                label="Belanja"
                type="number"
                prefix="Rp"
                value={extracted.belanja || ''}
                onChange={(e) => updateField('belanja', e.target.value)}
              />
              <Input
                label="Gas"
                type="number"
                prefix="Rp"
                value={extracted.gas || ''}
                onChange={(e) => updateField('gas', e.target.value)}
              />
              <Input
                label="Batu Es"
                type="number"
                prefix="Rp"
                value={extracted.batu_es || ''}
                onChange={(e) => updateField('batu_es', e.target.value)}
              />
              <Input
                label="Makan"
                type="number"
                prefix="Rp"
                value={extracted.makan || ''}
                onChange={(e) => updateField('makan', e.target.value)}
              />

              <div className="flex gap-2 pt-2">
                <Button variant="ghost" className="flex-1" onClick={() => setExtracted(null)}>
                  Ulangi
                </Button>
                <Button className="flex-1" onClick={() => onConfirm(extracted)}>
                  Pakai Data Ini
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
