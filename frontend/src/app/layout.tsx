import './globals.css';
import Nav from './Nav';

export const metadata = { title: 'PeopleCore HRMS' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
