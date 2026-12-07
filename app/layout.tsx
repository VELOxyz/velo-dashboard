import './globals.css';

export const metadata = { title: 'Velo', description: 'Accept USDC on Stellar.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
