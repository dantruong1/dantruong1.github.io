import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Sparkles, Camera, ChevronDown } from 'lucide-react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

export function HeroBento({ content, onNavigate }) {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.12, delayChildren: 0.1 },
    },
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
  };

  const scrollToCozyCorner = () => {
    const el = document.getElementById('cozy-corner');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <motion.section
      variants={container}
      initial="hidden"
      animate="show"
      className="hero-bento grid grid-cols-1 lg:grid-cols-12 gap-7 mb-10"
    >
      {/* ── 4-Photo Scrapbook Collage ── */}
      <motion.div variants={item} className="hero-scrapbook lg:col-span-5 flex flex-col">
        <div className="flex-1 bg-card/40 dark:bg-night-card/40 border border-espresso/8 dark:border-night-border rounded-cozy p-4 relative shadow-cozy">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="font-hand text-xl text-espresso dark:text-night-text font-bold flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-terracotta dark:text-terracotta-glow" />
              Dan's Scrapbook ✦
            </span>
            <Badge variant="default" className="text-[10px] font-mono">
              4 Memories
            </Badge>
          </div>

          {/* 2x2 Grid showing all 4 photos simultaneously */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
            {content.scrapbook?.map((photo) => (
              <motion.div
                key={photo.id}
                whileHover={{ scale: 1.04, zIndex: 20, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className={`polaroid-frame p-2 sm:p-2.5 rounded-lg group relative transition-shadow hover:shadow-lg ${photo.rotate}`}
              >
                <div className={`washi-tape ${photo.washiPos}`} />

                <div className="relative overflow-hidden rounded aspect-[4/3] bg-parchment-dark dark:bg-night-card-alt">
                  <img
                    src={photo.src}
                    alt={photo.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    loading="eager"
                  />
                  <span className="absolute bottom-1 left-1 bg-card/90 dark:bg-night-card/90 backdrop-blur-sm text-espresso dark:text-night-text text-[9px] font-mono px-1.5 py-0.5 rounded-full flex items-center gap-1 border border-espresso/5 shadow-xs">
                    <MapPin className="w-2.5 h-2.5 text-terracotta dark:text-terracotta-glow shrink-0" />
                    <span className="truncate max-w-[70px] sm:max-w-[90px]">{photo.badge}</span>
                  </span>
                </div>

                <div className="mt-2 px-0.5">
                  <p className="font-hand text-sm leading-tight text-espresso font-semibold dark:text-night-text truncate">
                    {photo.title}
                  </p>
                  <p className="text-[10px] text-espresso-muted dark:text-night-muted truncate font-sans">
                    {photo.caption}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── Bio Card ── */}
      <motion.div variants={item} className="hero-intro lg:col-span-7 flex flex-col gap-5 sm:gap-7">
        {/* Main Bio Card */}
        <Card className="hero-bio p-5 sm:p-7 md:p-9 bg-card dark:bg-night-card border-espresso/8 dark:border-night-border relative overflow-hidden flex-1 flex flex-col justify-between shadow-cozy">
          <div className="washi-tape washi-tape-top-right" />

          <div>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-espresso dark:text-night-text tracking-tight mb-2 sm:mb-3 leading-[1.15]">
              {content.hero.name}
            </h1>

            <p className="text-xs sm:text-sm font-mono text-matcha-dark dark:text-matcha-glow font-medium mb-1 tracking-wide">
              {content.hero.role}
            </p>
            <p className="text-xs text-espresso-muted dark:text-night-muted font-sans mb-4 sm:mb-6">
              {content.hero.subrole}
            </p>

            {/* Core Narrative Paragraphs with balanced spacing & hierarchy */}
            <div className="space-y-3 sm:space-y-4 text-[14px] sm:text-[15px] text-espresso-light dark:text-night-muted leading-[1.75] sm:leading-[1.8] font-sans">
              <p>
                I'm fascinated by the intersection of{' '}
                <strong className="text-espresso dark:text-night-text font-semibold underline decoration-terracotta/40 decoration-2 underline-offset-2">
                  business and technology
                </strong>
                . I love working with curious, thoughtful people to solve complex problems and build products that make a meaningful difference.
              </p>
              <p>
                At <strong className="text-espresso dark:text-night-text font-semibold">{content.hero.workplace}</strong>, {content.hero.bio}
              </p>
            </div>
          </div>

          {/* Action pills aligned clean at bottom */}
          <div className="flex flex-wrap gap-2 sm:gap-2.5 pt-5 sm:pt-6 mt-5 sm:mt-6 border-t border-espresso/8 dark:border-night-border">
            <button
              onClick={scrollToCozyCorner}
              className="text-xs font-mono text-terracotta dark:text-terracotta-glow bg-terracotta-soft/70 dark:bg-terracotta/30 hover:bg-terracotta-soft dark:hover:bg-terracotta/40 px-3.5 sm:px-4 py-2 rounded-full flex items-center gap-1.5 transition-all duration-200 hover:shadow-xs hover:-translate-y-0.5 border border-terracotta/20 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-terracotta dark:text-terracotta-glow" />
              <span>Cozy Corner Hub</span>
              <ChevronDown className="w-3.5 h-3.5 text-terracotta dark:text-terracotta-glow animate-bounce" />
            </button>
            <button
              onClick={() => onNavigate('about')}
              className="text-xs font-mono text-matcha-dark dark:text-matcha-glow bg-matcha-soft dark:bg-matcha-dark/40 hover:bg-matcha-light px-3.5 sm:px-4 py-2 rounded-full transition-all duration-200 hover:-translate-y-0.5"
            >
              About Me
            </button>
            <button
              onClick={() => onNavigate('recommendations')}
              className="text-xs font-mono text-espresso-muted dark:text-night-muted hover:text-espresso dark:hover:text-night-text bg-card-alt dark:bg-night-card-alt hover:bg-parchment-dark px-3.5 sm:px-4 py-2 rounded-full transition-all duration-200 border border-espresso/5 dark:border-night-border hover:-translate-y-0.5"
            >
              Recommendations
            </button>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs font-mono text-espresso-muted dark:text-night-muted hover:text-espresso dark:hover:text-night-text bg-card-alt dark:bg-night-card-alt hover:bg-parchment-dark px-3.5 sm:px-4 py-2 rounded-full transition-all duration-200 border border-espresso/5 dark:border-night-border hover:-translate-y-0.5"
            >
              Favorite Products
            </button>
          </div>
        </Card>
      </motion.div>

      {/* ── Scroll Invitation Cue to Cozy Corner ── */}
      <motion.div
        variants={item}
        className="lg:col-span-12 flex justify-center pt-2 pb-1"
      >
        <button
          onClick={scrollToCozyCorner}
          className="group flex flex-col items-center gap-1 text-xs font-mono text-espresso-muted dark:text-night-muted hover:text-terracotta dark:hover:text-terracotta-glow transition-colors cursor-pointer"
          aria-label="Scroll down to Cozy Corner"
        >
          <span className="flex items-center gap-2 bg-card/80 dark:bg-night-card/80 hover:bg-card dark:hover:bg-night-card px-4 py-1.5 rounded-full border border-espresso/10 dark:border-night-border shadow-cozy backdrop-blur-xs transition-all group-hover:scale-105 group-hover:border-terracotta/30">
            <Sparkles className="w-3.5 h-3.5 text-terracotta dark:text-terracotta-glow animate-pulse" />
            <span className="font-hand text-base text-espresso dark:text-night-text group-hover:text-terracotta transition-colors">
              explore the cozy corner
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-terracotta dark:text-terracotta-glow group-hover:translate-y-0.5 transition-transform" />
          </span>
        </button>
      </motion.div>
    </motion.section>
  );
}
