import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import type { TeamMember } from '../types';
import TeamCard from './TeamCard';
import 'swiper/css';

export default function TeamCarousel({ members }: { members: TeamMember[] }) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const inView = useInView(carouselRef, { amount: 0.2 });
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useReducedMotion();
  const shouldRotate = members.length > 4;

  useEffect(() => {
    if (!swiper || swiper.destroyed) return;
    if (!shouldRotate || hovered || focused || reducedMotion || !inView) {
      swiper.autoplay.stop();
    } else {
      swiper.autoplay.start();
    }
  }, [swiper, shouldRotate, hovered, focused, reducedMotion, inView]);

  if (!shouldRotate) {
    return <div className="our-team__grid">{members.map(member => <TeamCard key={member.name} member={member} />)}</div>;
  }

  const navigate = (direction: 'previous' | 'next') => {
    if (direction === 'previous') swiper?.slidePrev();
    else swiper?.slideNext();
  };

  return (
    <div
      ref={carouselRef}
      className="team-carousel"
      role="region"
      aria-label="Team members"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={event => setFocused(event?.target?.matches?.(':focus-visible') ?? true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <Swiper
        modules={[A11y, Autoplay, Keyboard]}
        onSwiper={setSwiper}
        onSlideChange={instance => setActiveIndex(instance.realIndex)}
        slidesPerView={1}
        spaceBetween={20}
        breakpoints={{ 640: { slidesPerView: 2 }, 1100: { slidesPerView: 4 } }}
        speed={reducedMotion ? 0 : 650}
        loop
        watchSlidesProgress
        autoplay={reducedMotion ? false : { delay: 3500, disableOnInteraction: false }}
        keyboard={{ enabled: true, onlyInViewport: true }}
        a11y={{ containerRoleDescriptionMessage: 'carousel', itemRoleDescriptionMessage: 'slide', slideLabelMessage: '{{index}} of {{slidesLength}}' }}
      >
        {members.map(member => (
          <SwiperSlide key={member.name}>
            {({ isVisible }) => (
              <div className="team-carousel__slide-content" inert={!isVisible}>
                <TeamCard member={member} />
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>
      <div className="team-carousel__controls">
        <p className="team-carousel__count" aria-label={`Member ${activeIndex + 1} of ${members.length}`}>
          <span>{String(activeIndex + 1).padStart(2, '0')}</span> / {String(members.length).padStart(2, '0')}
        </p>
        <div className="team-carousel__buttons">
          <button type="button" onClick={() => navigate('previous')} aria-label="Previous team member"><ChevronLeft size={19} aria-hidden="true" /></button>
          <button type="button" className="team-carousel__next" onClick={() => navigate('next')} aria-label="Next team member"><ChevronRight size={19} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}
