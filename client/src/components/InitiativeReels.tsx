import { apiFetch } from '../utils/apiFetch';
import React, { useState, useRef, useCallback, useEffect, memo } from 'react';
import { Play, Pause, Volume2, VolumeX, ChevronLeft, ChevronRight, Clapperboard } from 'lucide-react';
import { useInView, useReducedMotion } from 'framer-motion';
import { API_BASE } from '../utils/config';
import resolveMediaUrl from '../utils/mediaUrl';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import ReelsEntranceLayout from './ReelsEntranceLayout';
import ResponsiveImage from './ResponsiveImage';

interface ReelData {
  _id: string;
  thumbnailUrl: string;
  videoUrl?: string; // Optional local/sample mp4 video
  externalLink?: string; // Optional external link to Instagram/YouTube
  title?: string;
  category?: string;
  location?: string;
  views?: string;
}

const sampleReels: ReelData[] = [
  {
    _id: 'reel-1',
    title: 'Last-Mile Mobile Diagnostic Clinic in Tribal Rajasthan',
    category: 'Healthcare',
    location: 'Udaipur District, Rajasthan',
    thumbnailUrl: '/source-images/photo-1584515979956-d9f6e5d09982.bd535c55b0d2.webp',
  },
  {
    _id: 'reel-2',
    title: 'First-Generation Girls Learning Coding in Rural Bihar',
    category: 'Education',
    location: 'Gaya District, Bihar',
    thumbnailUrl: '/source-images/photo-1509062522246-3755977927d7.d3fc48b49220.webp',
  },
  {
    _id: 'reel-3',
    title: 'Women SHG Federation Disbursing Revolving Micro-Loans',
    category: 'Livelihoods',
    location: 'Koraput District, Odisha',
    thumbnailUrl: '/source-images/photo-1509099836639-18ba1795216d.856b1ffa6dd0.webp',
  },
  {
    _id: 'reel-4',
    title: 'Statutory CSR Field Audit & Community Ownership',
    category: 'CSR & Impact',
    location: 'Community Fieldwork',
    thumbnailUrl: '/source-images/photo-1582213782179-e0d53f98f2ca.48ce03dfec81.webp',
  },
  {
    _id: 'reel-5',
    title: 'Solar Drinking Water Filtration Unit Maintenance by Youth',
    category: 'Rural Infrastructure',
    location: 'Bastar District, Chhattisgarh',
    thumbnailUrl: '/source-images/photo-1509391366360-2e959784a276.5d117c02c7f5.webp',
  },
  {
    _id: 'reel-6',
    title: 'Remedial Evening Schooling for Agrarian Children',
    category: 'Education',
    location: 'Mirzapur District, UP',
    thumbnailUrl: '/source-images/photo-1488521787991-ed7bbaae773c.c8a95940546c.webp',
  },
];

/* -------------------------------------------------------------------------- */
/*                              VideoCard Component                            */
/* -------------------------------------------------------------------------- */
interface VideoCardProps {
  thumbnailUrl: string;
  videoUrl?: string;
  externalLink?: string;
  title?: string;
  category?: string;
  location?: string;
  isCentered?: boolean;
  shouldPlay?: boolean;
  views?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

const VideoCard: React.FC<VideoCardProps> = memo(({ thumbnailUrl, videoUrl, externalLink, title, category, views, isCentered = true, shouldPlay = false, onClick }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const cardVisible = useInView(cardRef, { amount: 0.01 });
  const previewPlaying = isCentered && shouldPlay && cardVisible;
  const [duration, setDuration] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (previewPlaying) { setHasLoaded(true); video.muted = true; void video.play().catch(() => {}); }
    else video.pause();
  }, [previewPlaying, videoUrl]);
  return (
    <button ref={cardRef} inert={!cardVisible} type="button" className="video-card-wrapper" onClick={onClick}
      aria-label={`${isCentered ? (videoUrl ? 'Play' : 'View') : 'Center'} ${title || 'community initiative'}`}>
      {videoUrl ? <video ref={videoRef} src={previewPlaying || hasLoaded ? resolveMediaUrl(videoUrl) : undefined}
        poster={resolveMediaUrl(thumbnailUrl)} autoPlay={previewPlaying} muted loop playsInline
        preload={previewPlaying ? 'metadata' : 'none'} aria-hidden="true" tabIndex={-1} className="reel-card__media"
        onLoadedMetadata={event => {
          const seconds = event.currentTarget.duration;
          if (Number.isFinite(seconds)) setDuration(`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`);
        }} /> : <ResponsiveImage src={resolveMediaUrl(thumbnailUrl)} alt="" loading="lazy" sizes="(max-width: 1023px) 268px, 400px" className="reel-card__media" />}
      <span className="reel-card__shade" aria-hidden="true" />
      <span className="reel-card__top"><Clapperboard size={24} aria-hidden="true" /><span>{duration || (videoUrl ? 'Video' : 'Story')}</span></span>
      {(videoUrl || externalLink) && !isCentered && <span className="reel-card__play" aria-hidden="true"><Play size={21} fill="currentColor" /></span>}
      <span className="reel-card__caption">
        {category && <span className="reel-card__category block">{category}</span>}
        <span className="reel-card__title">{title}</span>
        <span className="reel-card__rule" aria-hidden="true" />
        {views && <span className="reel-card__views block">{views}</span>}
      </span>
    </button>
  );
});
VideoCard.displayName = "VideoCard";

/* -------------------------------------------------------------------------- */
/*                              ReelsModal Component                           */
/* -------------------------------------------------------------------------- */
interface ReelsModalProps {
  videos: ReelData[];
  startIndex: number;
  onClose: () => void;
  returnFocusTo?: HTMLButtonElement | null;
}

const ReelsModal: React.FC<ReelsModalProps> = ({ videos, startIndex, onClose, returnFocusTo }) => {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const containerRef = useRef<HTMLDialogElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const touchStartY = useRef(0);
  const isScrolling = useRef(false);

  useEffect(() => {
    const dialog = containerRef.current;
    const previousFocus = returnFocusTo || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  // Play current video, pause others
  useEffect(() => {
    setProgress(0);
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx === currentIndex) {
        video.muted = isMuted;
        video.currentTime = 0;
        video.play().catch(() => {
          video.muted = true;
          video.play().catch(() => {});
        });
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [currentIndex]);

  useEffect(() => {
    videoRefs.current.forEach(video => { if (video) video.muted = isMuted; });
  }, [isMuted]);

  // Progress bar
  useEffect(() => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100);
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => video.removeEventListener('timeupdate', handleTimeUpdate);
  }, [currentIndex]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex(prev => (prev + 1) % videos.length);
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex(prev => (prev - 1 + videos.length) % videos.length);
      }
      if (e.key === 'm' || e.key === 'M') {
        setIsMuted(prev => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, videos.length]);

  const navigate = useCallback((direction: 'up' | 'down') => {
    if (isScrolling.current) return;
    isScrolling.current = true;

    setCurrentIndex(prev => {
      if (direction === 'down') return (prev + 1) % videos.length;
      return (prev - 1 + videos.length) % videos.length;
    });

    setTimeout(() => {
      isScrolling.current = false;
    }, 600);
  }, [videos.length]);

  // Mouse wheel scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (Math.abs(e.deltaY) > 30) {
        navigate(e.deltaY > 0 ? 'down' : 'up');
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [navigate]);

  // Touch swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(deltaY) > 60) {
      navigate(deltaY > 0 ? 'down' : 'up');
    }
  };

  const currentVideo = videos[currentIndex];

  return (
    <dialog
      ref={containerRef}
      aria-label={currentVideo.title || 'Community initiative viewer'}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{
        position: 'fixed',
        margin: 0,
        padding: 0,
        border: 0,
        width: '100vw',
        height: '100dvh',
        maxWidth: 'none',
        maxHeight: 'none',
        inset: 0,
        zIndex: 9999,
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Vertical Reel Container matching AWG structure */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '420px',
          height: '100%',
          maxHeight: '100vh',
          overflow: 'hidden',
          background: '#042F2E',
        }}
      >
        {videos.map((video, idx) => (
          <div
            key={`${video._id}-${idx}`}
            inert={idx !== currentIndex}
            aria-hidden={idx !== currentIndex}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.5s ease',
              transform: `translateY(${(idx - currentIndex) * 100}%)`,
              opacity: Math.abs(idx - currentIndex) <= 1 ? 1 : 0,
            }}
          >
            {video.videoUrl ? (
              <video
                ref={(el) => { videoRefs.current[idx] = el; }}
                src={resolveMediaUrl(video.videoUrl)}
                poster={resolveMediaUrl(video.thumbnailUrl)}
                loop
                playsInline
                muted={isMuted}
                preload={idx === currentIndex ? 'metadata' : 'none'}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
                onClick={() => {
                  const v = videoRefs.current[idx];
                  if (v) v.paused ? v.play() : v.pause();
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundImage: `url(${resolveMediaUrl(video.thumbnailUrl)})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: video.externalLink ? '32px 24px 100px' : '32px 24px',
                }}
              >
                {/* Title and metadata in modal when no video clip attached */}
                <div style={{ position: 'relative', zIndex: 20 }}>
                  {video.category && (
                    <span
                      style={{
                        display: 'inline-block',
                        background: 'rgba(249, 115, 22, 0.9)',
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        marginBottom: '8px',
                      }}
                    >
                      {video.category}
                    </span>
                  )}
                  {video.location && (
                    <p style={{ color: '#5eead4', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                      📍 {video.location}
                    </p>
                  )}
                  <h3 style={{ color: 'white', fontSize: '20px', fontWeight: 800, lineHeight: 1.3, textShadow: '0 2px 8px rgba(0,0,0,0.8)' }}>
                    {video.title}
                  </h3>
                </div>
              </div>
            )}

            {/* Gradient overlay and Metadata for Video */}
            {video.videoUrl && (
              <div style={{
                position: 'absolute',
                bottom: '32px',
                left: '24px',
                right: '24px',
                zIndex: 20,
              }}>
                <div style={{ position: 'relative' }}>
                  {video.category && (
                    <span style={{ display: 'inline-block', background: 'rgba(249, 115, 22, 0.9)', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', marginBottom: '8px' }}>
                      {video.category}
                    </span>
                  )}
                  {video.location && (
                    <p style={{ color: '#5eead4', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                      📍 {video.location}
                    </p>
                  )}
                  <h3 style={{ color: 'white', fontSize: '20px', fontWeight: 800, lineHeight: 1.3, textShadow: '0 2px 8px rgba(0,0,0,0.8)' }}>
                    {video.title}
                  </h3>
                  {video.externalLink && (
                    <a
                      href={video.externalLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-block',
                        marginTop: '12px',
                        background: 'white',
                        color: 'black',
                        padding: '8px 16px',
                        borderRadius: '24px',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        textDecoration: 'none'
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Watch on Platform ↗
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* If NO video but HAS external link, add button to the thumbnail view too */}
            {!video.videoUrl && video.externalLink && (
              <div style={{ position: 'absolute', bottom: '32px', right: '24px', zIndex: 20 }}>
                <a
                  href={video.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    background: 'white',
                    color: 'black',
                    padding: '8px 16px',
                    borderRadius: '24px',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    textDecoration: 'none'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  Watch on Platform ↗
                </a>
              </div>
            )}

            {/* Gradient overlay */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(0,0,0,0.3) 0%, transparent 25%, transparent 60%, rgba(0,0,0,0.8) 100%)',
                pointerEvents: 'none',
              }}
            />
          </div>
        ))}

        {/* Progress bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: 'rgba(255,255,255,0.2)',
            zIndex: 10,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #f97316, #fbbf24)',
              transition: 'width 0.1s linear',
              borderRadius: '2px',
            }}
          />
        </div>

        {/* Close button */}
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Close reels viewer"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            zIndex: 30,
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.6)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          ✕
        </button>

        <div className="absolute right-5 top-20 z-30 flex flex-col gap-3">
          {currentVideo.videoUrl && <>
            <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/80 text-white" aria-label={playing ? 'Pause video' : 'Play video'} onClick={() => { const video = videoRefs.current[currentIndex]; if (video) { if (video.paused) void video.play().catch(() => {}); else video.pause(); } }}>{playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}</button>
            <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/80 text-white" aria-label={isMuted ? 'Unmute video' : 'Mute video'} onClick={() => setIsMuted(value => !value)}>{isMuted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}</button>
          </>}
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/80 text-white" aria-label="Previous initiative" onClick={() => navigate('up')}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/80 text-white" aria-label="Next initiative" onClick={() => navigate('down')}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>

        {/* Counter Badge */}
        <div
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            zIndex: 30,
            background: 'rgba(0,0,0,0.6)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: 'white',
            padding: '6px 14px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          {currentIndex + 1} / {videos.length}
        </div>
      </div>
    </dialog>
  );
};

/* -------------------------------------------------------------------------- */
/*                           Main Carousel Component                           */
/* -------------------------------------------------------------------------- */
const InitiativeReels: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState(0);
  const [transforming, setTransforming] = useState(false);
  const [modalStartIndex, setModalStartIndex] = useState(0);
  const [viewerVideos, setViewerVideos] = useState<ReelData[]>([]);
  const [reels, setReels] = useState<ReelData[]>(sampleReels);
  const swiperRef = useRef<SwiperType | null>(null);
  const pendingCenterRef = useRef<number | null>(null);
  const modalTriggerRef = useRef<HTMLButtonElement | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.15 });
  const reducedMotion = useReducedMotion();
  const [swiperReady, setSwiperReady] = useState(0);
  const [pageVisible, setPageVisible] = useState(true);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed) return;
    if (!inView || !pageVisible || reels.length < 2 || reducedMotion || focused || hovered || modalOpen || transforming) {
      swiper.autoplay.stop();
    } else swiper.autoplay.start();
  }, [inView, pageVisible, reels.length, reducedMotion, focused, hovered, modalOpen, transforming, swiperReady]);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState !== 'hidden');
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  // Repeat short lists so loop mode has enough slides at the widest breakpoint.
  // Playback and the viewer still use the unique source list and original indexes.
  const copies = reels.length > 1 ? Math.ceil(12 / reels.length) : 1;
  const carouselReels = Array.from({ length: copies }, () => reels).flat();

  useEffect(() => {
    // Public read endpoint — the admin route this used to call returns 401 for
    // every visitor, so the section silently rendered placeholder reels forever.
    apiFetch(`${API_BASE}/reels`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.data?.length > 0) {
          setReels(data.data);
        }
      })
      .catch(() => {
        // Keep the built-in samples on screen rather than an empty carousel.
      });
  }, []);

  const handleCardClick = useCallback((idx: number, trigger: HTMLButtonElement) => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed || swiper.allowClick === false) return;
    if (swiper.realIndex !== idx) {
      if (swiper.animating) pendingCenterRef.current = idx;
      else swiper.slideToLoop(idx);
      return;
    }
    if (swiper.animating) return;
    pendingCenterRef.current = null;
    modalTriggerRef.current = trigger;
    swiper.autoplay.stop();
    setViewerVideos(reels);
    setModalStartIndex(idx % reels.length);
    setModalOpen(true);
  }, [reels]);

  const finishSlide = useCallback((swiper: SwiperType) => {
    const requested = pendingCenterRef.current;
    pendingCenterRef.current = null;
    if (requested !== null && !swiper.destroyed && requested !== swiper.realIndex) {
      swiper.slideToLoop(requested);
    }
  }, []);

  return (
    <>
      <section ref={sectionRef} id="reels" aria-labelledby="initiatives-heading" className="reels-experience">
        <ReelsEntranceLayout swiperRef={swiperRef} swiperReady={swiperReady} reducedMotion={reducedMotion} count={reels.length} onTransformingChange={setTransforming}
          activeIndex={activeSlot % reels.length}>
          <div onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
            onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false); }}
            onFocusCapture={event => setFocused(event?.target?.matches?.(':focus-visible') ?? true)}
            onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
            <Swiper key={reels.map(reel => reel._id).join(':')} modules={[A11y, Autoplay, Keyboard]}
              autoplay={reducedMotion || reels.length < 2 ? false : { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: false }}
              onSwiper={swiper => { swiperRef.current = swiper; pendingCenterRef.current = null; setSwiperReady(value => value + 1); }}
              onSlideChange={swiper => setActiveSlot(swiper.realIndex)} onTransitionEnd={finishSlide}
              loop={reels.length > 1} watchSlidesProgress keyboard={{ enabled: true, onlyInViewport: true }}
              a11y={{ containerRoleDescriptionMessage: 'carousel', itemRoleDescriptionMessage: 'slide' }}
              centeredSlides slidesPerView="auto" spaceBetween={-28} grabCursor speed={reducedMotion ? 0 : 1500} className="reels-swiper">
              {carouselReels.map((video, idx) => {
                const distance = (idx - activeSlot + carouselReels.length) % carouselReels.length;
                const rank = distance > carouselReels.length / 2 ? distance - carouselReels.length : distance;
                return <SwiperSlide key={`${video._id}-${idx}`} style={{ '--reel-rank': rank, '--reel-depth': Math.min(Math.abs(rank), 4), '--reel-caption-shift': rank > 0 ? 0.43 : 0, zIndex: 20 - Math.abs(rank) } as React.CSSProperties}>
                  {({ isActive }) => <div className="reels-card-stage">
                    <VideoCard thumbnailUrl={video.thumbnailUrl} videoUrl={video.videoUrl} externalLink={video.externalLink}
                      title={video.title} category={video.category} location={video.location} views={video.views}
                      isCentered={isActive} shouldPlay={isActive && inView && pageVisible && !modalOpen && !reducedMotion}
                      onClick={event => handleCardClick(idx, event.currentTarget)} />
                  </div>}
                </SwiperSlide>;
              })}
            </Swiper>
          </div>
        </ReelsEntranceLayout>
      </section>
      {modalOpen && <ReelsModal videos={viewerVideos} startIndex={modalStartIndex}
        returnFocusTo={modalTriggerRef.current} onClose={() => setModalOpen(false)} />}
    </>
  );
};

export default InitiativeReels;
