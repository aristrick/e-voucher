import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import { idID } from '@clerk/localizations';
import Nav from './nav';
import Gate from './gate';
import DialogProvider from './dialog';

export const metadata = {
  title: 'Gotik — Tiket Film & Event Lokal',
  description: 'Pesan tiket film karya sineas lokal: nobar di cafe, screening di bioskop, dan event komunitas.',
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b1220', colorScheme: 'dark' };

// Tampilan form Clerk disamakan dengan tema Gotik.
const tema = {
  variables: {
    colorPrimary: '#2f6bf0', colorPrimaryForeground: '#ffffff',
    colorBackground: '#131d33', colorForeground: '#ffffff', colorMutedForeground: '#9fb0cc',
    colorInput: '#0b1220', colorInputForeground: '#ffffff', colorNeutral: '#ffffff',
    fontFamily: "'Plus Jakarta Sans', sans-serif", borderRadius: '10px',
  },
  elements: {
    cardBox: { border: '1px solid #26324a' },
    footer: { background: '#101a2e' },
  },
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider signInUrl="/masuk" signUpUrl="/daftar" localization={idID} appearance={tema}>
    <html lang="id">
      <body>
       <DialogProvider>
        <Gate sembunyiDi={['/admin', '/studio']}><Nav /></Gate>
        <main>{children}</main>
        <Gate sembunyiDi={['/admin', '/studio']}>
          <footer className="foot">
            <div className="wrap">© 2026 Gotik — wadah tiket untuk sineas dan penonton lokal.</div>
          </footer>
        </Gate>
       </DialogProvider>
      </body>
    </html>
    </ClerkProvider>
  );
}
