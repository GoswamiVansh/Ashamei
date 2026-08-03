import React, { useState, useRef, useCallback, useEffect, memo } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';

interface ReelData {
  _id: string;
  thumbnailUrl: string;
  videoUrl?: string; // Optional local/sample mp4 video
  externalLink?: string; // Optional external link to Instagram/YouTube
  title?: string;
  category?: string;
  location?: string;
}

const sampleReels: ReelData[] = [
  {
    _id: 'reel-1',
    title: 'Last-Mile Mobile Diagnostic Clinic in Tribal Rajasthan',
    category: 'Healthcare',
    location: 'Udaipur District, Rajasthan',
    thumbnailUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80',
  },
  {
    _id: 'reel-2',
    title: 'First-Generation Girls Learning Coding in Rural Bihar',
    category: 'Education',
    location: 'Gaya District, Bihar',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80',
  },
  {
    _id: 'reel-3',
    title: 'Women SHG Federation Disbursing Revolving Micro-Loans',
    category: 'Livelihoods',
    location: 'Koraput District, Odisha',
    thumbnailUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=80',
  },
  {
    _id: 'reel-4',
    title: 'Statutory CSR Field Audit & Community Ownership',
    category: 'CSR & Impact',
    location: 'Field HQ & 5 States',
    thumbnailUrl: 'https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=800&q=80',
  },
  {
    _id: 'reel-5',
    title: 'Solar Drinking Water Filtration Unit Maintenance by Youth',
    category: 'Rural Infrastructure',
    location: 'Bastar District, Chhattisgarh',
    thumbnailUrl: 'https://images.unsplash.com/photo-1541971875076-8f970d573be6?auto=format&fit=crop&w=600&q=80',
  },
  {
    _id: 'reel-6',
    title: 'Remedial Evening Schooling for Agrarian Children',
    category: 'Education',
    location: 'Mirzapur District, UP',
    thumbnailUrl: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=600&q=80',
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
  onClick?: () => void;
}

const VideoCard: React.FC<VideoCardProps> = memo(({ thumbnailUrl, videoUrl, externalLink, title, category, location, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="video-card-wrapper w-full h-full relative cursor-pointer group"
      style={{
        borderRadius: "20px",
        overflow: "hidden",
      }}
    >
      {/* Video or Thumbnail */}
      {videoUrl ? (
        <video
          src={videoUrl.startsWith('http') ? videoUrl : `http://localhost:5000${videoUrl}`}
          muted
          autoPlay
          loop
          playsInline
          crossOrigin="anonymous"
          preload="metadata"
          poster={thumbnailUrl?.startsWith('http') ? thumbnailUrl : `http://localhost:5000${thumbnailUrl}`}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            transform: "scale(1.01)",
          }}
        />
      ) : (
        <img
          src={thumbnailUrl?.startsWith('http') ? thumbnailUrl : `http://localhost:5000${thumbnailUrl}`}
          alt={title || "Reel"}
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
          className="group-hover:scale-105 transition-transform duration-700"
        />
      )}

      {/* Dark gradient overlay matching AWG pattern exactly */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.85) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Top Category/Location Badges */}
      {(category || location) && (
        <div
          style={{
            position: "absolute",
            top: "16px",
            left: "16px",
            right: "16px",
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
          }}
        >
          {category && (
            <span
              style={{
                background: "rgba(0,0,0,0.6)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#fb923c",
                padding: "4px 10px",
                borderRadius: "20px",
                fontSize: "10px",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              🎬 {category}
            </span>
          )}
        </div>
      )}

      {/* Center Play Indicator */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 10,
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          background: "rgba(249, 115, 22, 0.9)",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 8px 24px rgba(249, 115, 22, 0.4)",
          transition: "transform 0.3s ease",
        }}
        className="group-hover:scale-110"
      >
        <svg style={{ width: "24px", height: "24px", fill: "currentColor", marginLeft: "2px" }} viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
      </div>

      {/* Title overlay */}
      {title && (
        <div
          style={{
            position: "absolute",
            bottom: "20px",
            left: "20px",
            right: "20px",
            zIndex: 10,
          }}
        >
          {location && (
            <p
              style={{
                color: "#5eead4",
                fontSize: "11px",
                fontWeight: 700,
                marginBottom: "4px",
              }}
            >
              📍 {location}
            </p>
          )}
          <p
            style={{
              color: "white",
              fontSize: "14px",
              fontWeight: 700,
              lineHeight: 1.35,
              textShadow: "0 2px 4px rgba(0,0,0,0.8)",
            }}
          >
            {title}
          </p>
        </div>
      )}
    </div>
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
}

const ReelsModal: React.FC<ReelsModalProps> = ({ videos, startIndex, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const touchStartY = useRef(0);
  const isScrolling = useRef(false);

  // Play current video, pause others
  useEffect(() => {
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
  }, [currentIndex, isMuted]);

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
        setCurrentIndex(prev => Math.min(prev + 1, videos.length - 1));
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        setCurrentIndex(prev => Math.max(prev - 1, 0));
      }
      if (e.key === 'm' || e.key === 'M') {
        setIsMuted(prev => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, videos.length]);

  const navigate = useCallback((direction: 'up' | 'down') => {
    if (isScrolling.current) return;
    isScrolling.current = true;

    setCurrentIndex(prev => {
      if (direction === 'down') return Math.min(prev + 1, videos.length - 1);
      return Math.max(prev - 1, 0);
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
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{
        position: 'fixed',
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
                src={video.videoUrl.startsWith('http') ? video.videoUrl : `http://localhost:5000${video.videoUrl}`}
                poster={video.thumbnailUrl?.startsWith('http') ? video.thumbnailUrl : `http://localhost:5000${video.thumbnailUrl}`}
                loop
                playsInline
                muted={isMuted}
                preload={Math.abs(idx - currentIndex) <= 1 ? 'auto' : 'none'}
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
                  backgroundImage: `url(${video.thumbnailUrl?.startsWith('http') ? video.thumbnailUrl : `http://localhost:5000${video.thumbnailUrl}`})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: '32px 24px',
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
          onClick={onClose}
          aria-label="Close reels viewer"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            zIndex: 30,
            width: '40px',
            height: '40px',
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
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                           Main Carousel Component                           */
/* -------------------------------------------------------------------------- */
const InitiativeReels: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStartIndex, setModalStartIndex] = useState(0);
  const [reels, setReels] = useState<ReelData[]>(sampleReels);
  const swiperRef = useRef<SwiperType | null>(null);

  useEffect(() => {
    fetch('http://localhost:5000/api/admin/reels')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data && data.data.length > 0) {
          setReels(data.data);
        }
      })
      .catch((err) => console.error('Failed to fetch reels:', err));
  }, []);

  const handleCardClick = useCallback((idx: number) => {
    if (!swiperRef.current) return;
    
    // If clicking the already globally active card, open the full screen modal
    if (swiperRef.current.realIndex === idx) {
      setModalStartIndex(idx);
      setModalOpen(true);
    } else {
      // Otherwise smoothly scroll it to the center
      swiperRef.current.slideToLoop(idx);
    }
  }, []);

  // Duplicate videos to prevent Swiper loop warnings if there are too few slides
  let displayVideos = [...reels];
  while (displayVideos.length > 0 && displayVideos.length < 15) {
    displayVideos = [...displayVideos, ...reels];
  }

  return (
    <>
      <section
        className="py-16 sm:py-24"
        style={{
          background: 'linear-gradient(180deg, #042F2E 0%, #031e1d 100%)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative background gradients */}
        <div
          style={{
            position: 'absolute',
            top: '-100px',
            right: '-100px',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(249,115,22,0.12) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-80px',
            left: '-80px',
            width: '300px',
            height: '300px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(20,184,166,0.12) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* Section Header exactly formatted to match AWG typography & layout */}
        <div style={{ textAlign: 'center', marginBottom: '48px', padding: '0 20px' }}>
          <p
            style={{
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.3em',
              fontWeight: 800,
              marginBottom: '12px',
              color: '#fb923c',
            }}
          >
            ✦ On-Ground Field Action ✦
          </p>
          <h2
            className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight"
            style={{
              marginBottom: '14px',
            }}
          >
            Watch Our Ground Initiatives
          </h2>
          <p style={{ color: 'rgba(204,251,241,0.8)', fontSize: '15px', maxWidth: '520px', margin: '0 auto', lineHeight: 1.6 }}>
            Authentic on-ground visual dispatches from our primary healthcare camps, rural learning hubs, and women self-help cooperatives across India.
          </p>
        </div>

        {/* Swiper Carousel exact to AWG scrolling pattern */}
        <div style={{ padding: '20px 0', width: '100%', overflow: 'hidden' }}>
          <Swiper
            modules={[Autoplay]}
            autoplay={{
              delay: 2000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            loop={true}
            centeredSlides={true}
            slidesPerView={"auto"}
            grabCursor={true}
            speed={700}
            className="reels-swiper"
          >
            {displayVideos.map((video, idx) => (
              <SwiperSlide key={`${video._id}-${idx}`}>
                <VideoCard
                  thumbnailUrl={video.thumbnailUrl}
                  videoUrl={video.videoUrl}
                  externalLink={video.externalLink}
                  title={video.title}
                  category={video.category}
                  location={video.location}
                  onClick={() => handleCardClick(idx % reels.length)}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Global Swiper styles identical to AWG pattern with Ashamei colors */}
        <style>{`
          .reels-swiper {
            width: 100%;
            padding-top: 20px;
            padding-bottom: 50px;
          }
          
          .reels-swiper .swiper-slide {
            width: min(260px, 78vw) !important;
            height: min(450px, 132vw) !important;
            transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
            transform: scale(0.88);
            opacity: 0.55;
            z-index: 0;
            border: 2px solid transparent;
            border-radius: 20px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          }

          @media (min-width: 640px) {
            .reels-swiper .swiper-slide {
              width: 320px !important;
              height: 540px !important;
              transform: scale(0.85);
            }
          }

          /* Active specific styles */
          .reels-swiper .swiper-slide-active {
            transform: scale(1);
            opacity: 1;
            z-index: 10;
            border: 2px solid rgba(249,115,22,0.7);
            box-shadow: 0 20px 60px rgba(249,115,22,0.35), 0 0 30px rgba(249,115,22,0.15);
          }
        `}</style>
      </section>

      {/* Reels Modal (Detailed full-screen view) */}
      {modalOpen && (
        <ReelsModal
          videos={reels}
          startIndex={modalStartIndex}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
};

export default InitiativeReels;
