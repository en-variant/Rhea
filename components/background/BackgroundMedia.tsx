'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const videoFeatureEnabled = process.env.NEXT_PUBLIC_BG_VIDEO === 'true';
const posterPath = '/media/bg-poster.svg';

type NavigatorWithConnection = Navigator & {
  connection?: EventTarget & { saveData?: boolean };
};

interface BackgroundMediaProps {
  videoEnabled?: boolean;
}

export function BackgroundMedia({ videoEnabled = videoFeatureEnabled }: BackgroundMediaProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [wideViewport, setWideViewport] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as NavigatorWithConnection).connection;

    const updatePreferences = () => {
      setReducedMotion(motionPreference.matches);
      setSaveData(connection?.saveData === true);
      setWideViewport(window.innerWidth >= 700);
      setPreferencesReady(true);
    };

    updatePreferences();
    motionPreference.addEventListener('change', updatePreferences);
    connection?.addEventListener('change', updatePreferences);
    window.addEventListener('resize', updatePreferences);

    return () => {
      motionPreference.removeEventListener('change', updatePreferences);
      connection?.removeEventListener('change', updatePreferences);
      window.removeEventListener('resize', updatePreferences);
    };
  }, []);

  const canPlayVideo = videoEnabled && wideViewport && !reducedMotion && !saveData && !videoFailed;
  const posterOnly = preferencesReady && (reducedMotion || saveData || !wideViewport || videoFailed);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else if (canPlayVideo) {
        void video.play().catch(() => setVideoFailed(true));
      }
    };

    document.addEventListener('visibilitychange', syncVisibility);
    syncVisibility();
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, [canPlayVideo]);

  return (
    <div className="background-media" aria-hidden="true" data-testid="background-media">
      {canPlayVideo ? (
        <video
          ref={videoRef}
          className="background-media__video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={posterPath}
          onError={() => setVideoFailed(true)}
          data-testid="background-video"
        >
          <source src="/media/bg-loop.webm" type="video/webm" />
          <source src="/media/bg-loop.mp4" type="video/mp4" />
        </video>
      ) : videoEnabled || posterOnly ? (
        <Image
          className="background-media__poster"
          src={posterPath}
          alt=""
          fill
          sizes="100vw"
          data-testid="background-poster"
        />
      ) : (
        <svg
          className="background-media__artwork"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          role="presentation"
          data-testid="background-artwork"
        >
          <g className="background-media__paper background-media__paper--one">
            <path d="M119 118 374 76l55 230-255 42z" fill="#EFE6D0" />
          </g>
          <g className="background-media__leaf background-media__leaf--one">
            <path d="M1000 183c54-100 176-105 234-83-19 107-98 193-209 171-32-7-47-43-25-88Z" fill="#DCE6D8" />
            <path d="M1013 267c68-49 124-96 198-156" fill="none" stroke="#9BAF9D" strokeWidth="5" strokeLinecap="round" />
          </g>
          <g className="background-media__paper background-media__paper--two">
            <path d="m772 554 235-36 32 165-239 39z" fill="#EFE6D0" />
          </g>
          <g className="background-media__leaf background-media__leaf--two">
            <path d="M252 622c-29-94 38-183 88-213 65 74 87 169 23 232-18 17-52 15-75-5-17-15-28-14-36-14Z" fill="#E1E9DD" />
            <path d="M296 656c20-67 34-130 55-216" fill="none" stroke="#A6B7A4" strokeWidth="5" strokeLinecap="round" />
          </g>
        </svg>
      )}
      <div className="background-media__wash" />
    </div>
  );
}
