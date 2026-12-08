// Poster buatan (SVG) supaya tampilan langsung jadi tanpa gambar asli.
// Nanti kalau sudah ada poster asli: kirim prop `src` dan gambar asli yang dipakai.
import { hueDari } from '@/lib/data';

export default function Poster({ film, src, label }) {
  src = src || film.poster; // poster asli: isi field `poster` di data film (mis. '/poster/kala.jpg' atau URL Supabase Storage)
  const h = film.hue ?? hueDari(film.slug);
  const id = 'g' + film.slug.replace(/[^a-z0-9]/g, '');
  const words = film.title.toUpperCase().split(' ');
  return (
    <div className="poster">
      {src ? (
        <img src={src} alt={'Poster ' + film.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <svg viewBox="0 0 200 300" role="img" aria-label={'Poster ' + film.title}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={`hsl(${h} 55% 30%)`} />
              <stop offset="1" stopColor={`hsl(${(h + 40) % 360} 60% 10%)`} />
            </linearGradient>
          </defs>
          <rect width="200" height="300" fill={`url(#${id})`} />
          <circle cx="150" cy="80" r="58" fill={`hsl(${h} 70% 62%)`} opacity=".18" />
          <circle cx="60" cy="210" r="90" fill={`hsl(${(h + 60) % 360} 70% 55%)`} opacity=".12" />
          <rect x="14" y="14" width="172" height="272" rx="6" fill="none" stroke="#fff" strokeOpacity=".18" />
          {words.slice(0, 3).map((w, i) => (
            <text key={i} x="22" y={196 + i * 28} fill="#fff" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="800" fontSize={w.length > 8 ? 20 : 28}>{w}</text>
          ))}
          <text x="22" y="272" fill="#fff" fillOpacity=".65" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="10" fontWeight="600" letterSpacing="2">{(label || film.genre).toUpperCase()}</text>
        </svg>
      )}
    </div>
  );
}
