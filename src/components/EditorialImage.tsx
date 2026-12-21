import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import { useI18n } from '@/src/i18n/context';
import type { Language } from '@/src/types/travel';

const PHOTO_PREFIX: Record<Language, string> = {
  vi: 'Ảnh',
  en: 'Photo',
  zh: '图',
  fr: 'Photo',
  ru: 'Фото',
  es: 'Foto',
  ko: '사진',
};

const NHANDAN_NAME: Record<Language, string> = {
  vi: 'Báo Nhân Dân',
  en: 'Nhan Dan Newspaper',
  zh: '人民报',
  fr: 'Journal Nhan Dan',
  ru: 'Газета Нянзан',
  es: 'Diario Nhan Dan',
  ko: '년전신문',
};

export function getOfficialPhotoCredit(src?: string, lang: Language = 'vi'): string | null {
  if (!src) return null;
  const p = PHOTO_PREFIX[lang];
  if (src.includes('nhandan-')) return `${p}: ${NHANDAN_NAME[lang]}`;
  if (src.includes('ttxvn-')) return `${p}: ${lang === 'vi' ? 'TTXVN / VietnamPlus' : 'VNA / VietnamPlus'}`;
  if (src.includes('sun-')) return `${p}: Sun Group / Sun World`;
  if (src.includes('vin-')) return `${p}: VinWonders / Vingroup`;
  return null;
}

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
  caption?: string;
  showCredit?: boolean;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  priority = false,
  caption,
  showCredit = false,
}) => {
  const { lang } = useI18n();
  const [failed, setFailed] = useState(false);
  const credit = showCredit ? getOfficialPhotoCredit(src, lang) : null;

  return (
    <figure className="relative overflow-hidden bg-slate-100 w-full h-full">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={className}
        />
      ) : (
        <div className="w-full h-full min-h-[160px] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#24A4D3]/15 via-[#42AE85]/10 to-[#FFCC00]/15">
          <Compass className="w-8 h-8 text-[#42AE85] mb-2" strokeWidth={1.5} />
          <span className="text-xs font-medium text-slate-600 max-w-[220px]">{alt}</span>
        </div>
      )}
      {credit && !failed && (
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded bg-slate-950/65 text-[10px] font-medium text-white/95 backdrop-blur-xs">
          {credit}
        </span>
      )}
      {caption && (
        <figcaption className="text-xs text-slate-500 italic mt-2">{caption}</figcaption>
      )}
    </figure>
  );
};
