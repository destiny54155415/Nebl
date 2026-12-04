'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SceneArt } from '@/components/ProductArt';

export default function Hero({ photos }: { photos: string[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (paused || reduced) return;
    const t = setInterval(() => {
      if (!document.hidden && photos.length > 1) setI((v) => (v + 1) % photos.length);
    }, 8000);
    return () => clearInterval(t);
  }, [paused, reduced, photos.length]);

  const running = !paused && !reduced;
  return (
    <section
      className={`hero ${running ? 'run' : ''}`}>
      {photos.length === 0 && (
        <div className="slide on">
          <SceneArt cx={1120} className="art art-d" />
          <SceneArt cx={800} className="art art-m" />
        </div>
      )}
      {photos.map((src, k) => (
        <div
          key={src}
          className={`slide ${k === i ? 'on' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt=""
            loading={k === 0 ? 'eager' : 'lazy'} />
        </div>
      ))}
      <div className="shade" />
      <div className="content">
        <div className="eyebrow">NEBULIZER DIFFUSER · FOR YOUR CAR</div>
        <h1 className="kr-serif">
          <span>차 안의 공기를</span>{' '}
          <span><em>향</em>으로 채우다</span>
        </h1>
        <div className="sub">
          <p style={{ margin: 0 }}>
            손가락 한 마디 크기의 네뷸라이저 디퓨저. 물도 열도 쓰지 않고, 향 오일을 미세한 입자로 날려 차 안을 가볍게 채워 줘요.
          </p>
          <Link
            href="/products"
            className="splitlink">
            <span>쇼핑 시작하기</span>
            <i>↗</i>
          </Link>
        </div>
      </div>
      <div className="bottom">
        <span className="lf">SCROLL · SCENT OF THE ROAD ↓</span>
        <div className="c">
          {photos.length > 1 && photos.map((_, k) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === i}
              aria-label={`사진 ${k + 1}`}
              onClick={() => setI(k)}>
              {String(k + 1).padStart(2, '0')}
            </button>
          ))}
          {photos.length > 1 && <button
            type="button"
            className="pp"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? '재생' : '일시정지'}>
            {paused ? '▷' : 'Ⅱ'}
          </button>}
        </div>
        <Link href="/products" className="rt">ALL PRODUCTS ↗</Link>
      </div>
    </section>
  );
}
