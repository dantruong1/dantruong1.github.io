import ForestHeader from './components/ForestHeader';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { SITE_CONTENT } from './data/content';
import { Navbar } from './components/Navbar';
import { HeroBento } from './components/HeroBento';
import { CozyCorner } from './components/CozyCorner';
import { AboutSection } from './components/AboutSection';
import { CreationsSection } from './components/CreationsSection';
import { QuotesSection } from './components/QuotesSection';
import { RecommendationsSection } from './components/RecommendationsSection';
import { ProductRecsSection } from './components/ProductRecsSection';
import { WishlistSection } from './components/WishlistSection';

import { Footer } from './components/Footer';

const VALID_TABS = ['about', 'products', 'wishlist', 'recommendations', 'creations', 'projects', 'writings', 'quotes', 'home'];

const getTabFromHash = () => {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  return VALID_TABS.includes(hash) ? hash : 'home';
};

export default function App() {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTabState] = useState(getTabFromHash);

  const handleTabChange = useCallback((tabId) => {
    setActiveTabState(tabId);
    const targetHash = tabId === 'home' ? '#/' : `#/${tabId}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  }, []);

  useEffect(() => {
    const handleHashOrPopState = () => {
      setActiveTabState(getTabFromHash());
    };

    window.addEventListener('hashchange', handleHashOrPopState);
    window.addEventListener('popstate', handleHashOrPopState);

    return () => {
      window.removeEventListener('hashchange', handleHashOrPopState);
      window.removeEventListener('popstate', handleHashOrPopState);
    };
  }, []);

  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const progressBar = useRef(null);
  const grain = useRef(null);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Apply .dark class to document element
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  const toggleLofi = useCallback(() => {
    const track = audioRef.current;
    if (track.paused) {
      track.play().catch(() => setIsPlaying(false));
    } else {
      track.pause();
    }
  }, []);

  const stopLofi = useCallback(() => audioRef.current?.pause(), []);

  // The full-screen blend reads every pixel behind it as the page moves.
  // Skip that pass during scrolling without rerendering the page.
  useEffect(() => {
    const texture = grain.current;
    let timer;
    const restore = () => {
      texture.hidden = false;
      timer = undefined;
    };
    const onScroll = () => {
      if (timer === undefined) texture.hidden = true;
      clearTimeout(timer);
      timer = setTimeout(restore, 140);
    };
    document.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener('scroll', onScroll);
      restore();
    };
  }, []);

  // Older browsers lack scroll timelines. Update only the bar, outside React.
  useEffect(() => {
    if (window.CSS?.supports('animation-timeline: scroll(root block)')) return;
    const bar = progressBar.current;
    let frame = 0;
    const update = () => {
      frame = 0;
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Scroll to top on tab change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  }, [activeTab]);

  const renderContent = () => {
    switch (activeTab) {
      case 'about':
        return <AboutSection content={SITE_CONTENT} />;
      case 'products':
        return <ProductRecsSection />;
      case 'wishlist':
        return <WishlistSection />;
      case 'creations':
      case 'projects':
      case 'writings':
        return <CreationsSection content={SITE_CONTENT} />;
      case 'quotes':
        return <QuotesSection content={SITE_CONTENT} />;
      case 'recommendations':
        return <RecommendationsSection content={SITE_CONTENT} onVideoPlay={stopLofi} />;

      case 'home':
      default:
        return (
          <>
            <ForestHeader isPlaying={isPlaying} toggleLofi={toggleLofi} />
            <HeroBento content={SITE_CONTENT} onNavigate={handleTabChange} />
            <CozyCorner onNavigate={handleTabChange} />
          </>
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-screen bg-parchment dark:bg-night-bg text-espresso dark:text-night-text font-sans transition-colors duration-500">
      <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>Skip to content</a>
      {/* Keep the same audio element mounted while the active page changes. */}
      <audio
        ref={audioRef}
        src="audio/forest-lofi.mp3"
        loop
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setIsPlaying(false)}
      />

      {/* Analog Grain */}
      <div ref={grain} className="analog-grain" aria-hidden="true" />

      {/* Scroll Progress Bar */}
      <div
        className="scroll-progress"
        ref={progressBar}
        aria-hidden="true"
      />

      {/* Main Container — generous max width for all tabs without scroll */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8 py-4 sm:py-6 md:py-8">
        <Navbar
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          isPlaying={isPlaying}
          toggleLofi={toggleLofi}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
        />

        <main id="main-content" tabIndex={-1} className="mt-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer
          onScrollTop={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
        />
      </div>
    </div>
    </MotionConfig>
  );
}
