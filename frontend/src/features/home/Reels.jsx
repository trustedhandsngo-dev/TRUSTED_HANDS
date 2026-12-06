import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { SectionHeading } from '@/components/layout/Page';
import { ButtonLink, SmartLink } from '@/components/common/Button';
import { fileUrl } from '@/services/files';
import { cx } from '@/utils/cx';

const backgrounds = { paper: 'bg-paper', white: 'bg-white', tint: 'bg-tint', dark: 'on-dark bg-primary text-on-primary' };
const round = 'grid size-10 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75';

function ReelCard({ reel, index, soundOn, setSound }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  // null: follow visibility. true or false: the visitor pressed play or pause.
  const [choice, setChoice] = useState(null);
  const label = reel.title || reel.video.caption || reel.video.altText || `Video ${index + 1}`;
  const shouldPlay = visible && (choice ?? !reduced);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= 0.6);
      if (entry.intersectionRatio < 0.6) setChoice(null);
    }, { threshold: [0, 0.6] });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    video.muted = !soundOn;
    if (shouldPlay) video.play()?.catch(() => {});
    else video.pause();
  }, [shouldPlay, soundOn]);

  // A reel that scrolls out of view gives up the sound.
  useEffect(() => {
    if (!visible) setSound((current) => (current === index ? null : current));
  }, [visible, index, setSound]);

  return (
    <li className="relative w-[68vw] max-w-[17rem] shrink-0 snap-start overflow-hidden rounded-2xl bg-black shadow-lift sm:w-64">
      <video
        ref={ref}
        className="aspect-[9/16] w-full cursor-pointer object-cover"
        src={`${fileUrl(reel.video.url)}${reel.cover ? '' : '#t=0.1'}`}
        poster={reel.cover ? fileUrl(reel.cover.url) : undefined}
        loop
        muted
        playsInline
        preload="metadata"
        aria-label={label}
        onClick={() => setChoice(!playing)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        <button type="button" className={round} onClick={() => setChoice(!playing)} aria-label={`${playing ? 'Pause' : 'Play'} ${label}`}>
          {playing ? <Pause className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}
        </button>
        <button type="button" className={round} onClick={() => { setSound(soundOn ? null : index); if (!soundOn) setChoice(true); }} aria-label={`${soundOn ? 'Mute' : 'Unmute'} ${label}`}>
          {soundOn ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
        </button>
      </div>
      {(reel.title || reel.url) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-12 text-white">
          {reel.title && <p className="text-sm font-semibold">{reel.title}</p>}
          {reel.url && <SmartLink to={reel.url} className="pointer-events-auto mt-1 inline-block text-sm text-white underline underline-offset-4">Learn more<span className="sr-only"> about {label}</span></SmartLink>}
        </div>
      )}
    </li>
  );
}

export function Reels({ section }) {
  const track = useRef(null);
  const [sound, setSound] = useState(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const reels = (section.reels ?? []).filter((reel) => reel.video?.url);
  const dark = section.background === 'dark';
  const id = `section-${section._id}`;

  const measure = () => {
    const el = track.current;
    if (el) setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [reels.length]);

  const move = (direction) => track.current.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow = 'grid size-11 place-items-center rounded-full border border-current disabled:opacity-30';

  if (!reels.length) return null;
  return (
    <section aria-labelledby={section.title ? id : undefined} className={cx('section overflow-hidden', backgrounds[section.background] ?? backgrounds.paper)}>
      <div className="container-page">
        {section.title && <SectionHeading id={id} title={section.title} eyebrow={section.eyebrow} description={section.description} />}
        <ul ref={track} onScroll={measure} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {reels.map((reel, i) => (
            <ReelCard key={`${reel.video._id}-${i}`} reel={reel} index={i} soundOn={sound === i} setSound={setSound} />
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            {section.buttons?.map((b) => <ButtonLink key={`${b.url}-${b.label}`} to={b.url} variant={b.style === 'primary' ? (dark ? 'accent' : 'primary') : 'secondary'}>{b.label}</ButtonLink>)}
          </div>
          {!(edges.start && edges.end) && (
            <div className="ml-auto flex gap-2">
              <button type="button" className={arrow} disabled={edges.start} onClick={() => move(-1)} aria-label="Previous videos"><ChevronLeft aria-hidden="true" /></button>
              <button type="button" className={arrow} disabled={edges.end} onClick={() => move(1)} aria-label="Next videos"><ChevronRight aria-hidden="true" /></button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}