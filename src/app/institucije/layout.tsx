import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Registar verifikovanih ustanova',
  description:
    'Javni pregled škola, centara za obuku i drugih ustanova koje su verifikovane na diploma.ba i mogu izdavati provjerljive certifikate.',
};

export default function InstitutionsLayout({ children }: { children: ReactNode }) {
  return children;
}
