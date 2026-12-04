'use client';

import type { CSSProperties } from 'react';

const box: CSSProperties = {
  minHeight: '60vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  padding: '48px 24px',
  fontFamily: 'inherit',
  color: 'inherit',
  background: '#f2eee4',
};
const brand: CSSProperties = {
  fontSize: 15,
  letterSpacing: '0.28em',
  textTransform: 'uppercase',
  opacity: 0.55,
  margin: '0 0 20px',
};
const title: CSSProperties = { fontSize: 22, fontWeight: 600, margin: '0 0 8px' };
const body: CSSProperties = {
  fontSize: 15,
  opacity: 0.7,
  margin: '0 0 24px',
  maxWidth: 420,
  lineHeight: 1.6,
};
const btn: CSSProperties = {
  font: 'inherit',
  fontSize: 15,
  color: 'inherit',
  background: 'transparent',
  border: '1px solid currentColor',
  borderRadius: 8,
  padding: '8px 16px',
  cursor: 'pointer',
  textDecoration: 'none',
  opacity: 0.85,
};

export default function NotFound() {
  return (
    <main style={box} role="status">
      <p style={brand}>NEBL</p>
      <h1 style={title}>페이지를 찾을 수 없어요</h1>
      <p style={body}>주소가 바뀌었거나 삭제된 페이지일 수 있어요. 홈에서 다시 찾아 보세요.</p>
      <a href="/" style={btn}>
        홈으로
      </a>
    </main>
  );
}
