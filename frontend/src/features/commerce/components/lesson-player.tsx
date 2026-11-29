'use client';

import { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import type { LessonDto } from '@et-trader/shared';

/** Keep Drive's pop-out control covered, including during in-page fullscreen playback.
 * This removes a navigation shortcut; iframe URLs remain inspectable in browser tools. */
export function LessonPlayer({ lesson }: { lesson: LessonDto }) {
  const container = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [error, setError] = useState('');
  const drive = lesson.provider === 'drive';

  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const changed = () => setFullscreen(document.fullscreenElement === container.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  async function toggleFullscreen() {
    setError('');
    try {
      if (document.fullscreenElement === container.current) await document.exitFullscreen();
      else await container.current?.requestFullscreen();
    } catch {
      setError('Fullscreen is unavailable in this browser. You can continue watching here.');
    }
  }

  return (
    <div
      ref={container}
      className="relative aspect-video w-full bg-black [&:fullscreen]:h-screen [&:fullscreen]:w-screen [&:fullscreen]:[aspect-ratio:auto]"
      onContextMenu={(event) => event.preventDefault()}
    >
      <iframe
        key={lesson.id}
        src={lesson.embedUrl}
        title={lesson.title}
        allow={
          drive
            ? 'autoplay; encrypted-media'
            : 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        }
        // Drive must fullscreen the containing player so the pop-out cover stays in place.
        allowFullScreen={!drive}
        sandbox={
          drive ? 'allow-scripts allow-same-origin allow-forms allow-presentation' : undefined
        }
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 h-full w-full border-0"
      />
      {drive && (
        <div
          data-drive-popout-cover=""
          className="absolute top-0 right-0 z-10 grid h-[76px] w-[88px] place-items-center rounded-bl-2xl bg-[#0a0a12]"
          onContextMenu={(event) => event.preventDefault()}
        >
          {canFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
              title={fullscreen ? 'Exit full screen' : 'Full screen'}
              className="grid size-11 place-items-center rounded-xl border border-violet/25 bg-violet/10 text-violet-3 transition-colors hover:bg-violet/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-2"
            >
              {fullscreen ? (
                <Minimize size={20} aria-hidden="true" />
              ) : (
                <Maximize size={20} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      )}
      {error && (
        <p
          role="status"
          className="absolute right-3 bottom-14 left-3 z-10 rounded-lg bg-[#11111bee] px-3 py-2 text-[12px] text-violet-3"
        >
          {error}
        </p>
      )}
    </div>
  );
}
