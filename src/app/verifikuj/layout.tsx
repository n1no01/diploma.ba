import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Provjera certifikata i diploma',
  description:
    'Provjerite da li je certifikat ili diploma stvaran: unesite kod ili skenirajte QR kod. Provjera je besplatna i ne traži registraciju.',
};

export default function VerifyLayout({ children }: { children: ReactNode }) {
  return children;
}
