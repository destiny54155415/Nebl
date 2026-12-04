'use client';

import { useEffect, type CSSProperties } from 'react';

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
const row: CSSProperties = { display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' };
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

export default function ErrorPage({
  error,
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const onRetry = retry ?? reset;

  return (
    <main style={box} role="alert">
      <p style={brand}>NEBL</p>
      <h1 style={title}>일시적인 오류가 발생했어요</h1>
      <p style={body}>잠시 후 다시 시도해 주세요. 문제가 계속되면 고객센터로 문의해 주세요.</p>
      <div style={row}>
        {onRetry && (
          <button type="button" style={btn} onClick={onRetry}>
            다시 시도
          </button>
        )}
        <a href="/" style={btn}>
          홈으로
        </a>
      </div>
    </main>
  );
}
