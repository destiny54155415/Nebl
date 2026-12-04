import type { Metadata, Viewport } from 'next';
import './globals.css';
import Reveal from '@/components/Reveal';

export const metadata: Metadata = {
  title: '네블 — 차량용 네뷸라이저 디퓨저',
  description: '물 없이, 열 없이. 한 방울의 향이 차 안 가득 퍼지는 차량용 네뷸라이저 디퓨저 쇼핑몰, 네블.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=DM+Sans:wght@400;500&family=Noto+Serif+KR:wght@200;300;400&display=swap"
          rel="stylesheet" />
        <link
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
          rel="stylesheet" />
      </head>
      <body>
        {children}
        <Reveal />
      </body>
    </html>
  );
}
