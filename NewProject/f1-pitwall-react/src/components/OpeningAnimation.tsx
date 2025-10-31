import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './OpeningAnimation.css';

const OpeningAnimation: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Check if user has already seen the animation in this session
    const hasSeenAnimation = sessionStorage.getItem('f1-animation-seen');
    
    // Only show animation on homepage if NOT seen yet (once per browser session)
    if (location.pathname === '/' && !hasSeenAnimation) {
      console.log('🏁 Showing opening animation (first time only)');
      
      // Small delay to ensure DOM is ready
      const showTimer = setTimeout(() => {
        setIsVisible(true);
        
        // Mark as seen immediately so it doesn't show again this session
        sessionStorage.setItem('f1-animation-seen', 'true');
      }, 100);
      
      // Hide animation after 3.6 seconds with fade out
      const hideTimer = setTimeout(() => {
        console.log('✅ Ending animation');
        const animationElement = document.querySelector('.opening-animation');
        if (animationElement) {
          (animationElement as HTMLElement).style.opacity = '0';
          setTimeout(() => {
            setIsVisible(false);
          }, 600);
        } else {
          setIsVisible(false);
        }
      }, 3600);
      
      return () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
      };
    } else {
      setIsVisible(false);
    }
  }, [location.pathname]);

  if (!isVisible) return null;

  return (
    <div className="opening-animation">
      {/* Animated Background Grid */}
      <div className="grid-background"></div>
      
      {/* Enhanced Race Track */}
      <div className="race-track">
        <div className="track-line track-line-1"></div>
        <div className="track-line track-line-2"></div>
        <div className="track-line track-line-3"></div>
        <div className="track-glow"></div>
      </div>
      
      {/* F1 Car with Speed Effects */}
      <div className="car-wrapper">
        <div className="speed-trail"></div>
        <div className="f1-car">🏎️</div>
        <div className="car-glow"></div>
      </div>
      
      {/* Enhanced Logo */}
      <div className="opening-logo">
        <div className="logo-text">
          <span className="logo-f1">F1</span>
          <span className="logo-divider"></span>
          <span className="logo-pitwall">PITWALL</span>
        </div>
        <div className="loading-bar">
          <div className="loading-progress"></div>
          <div className="progress-light"></div>
        </div>
        <div className="loading-text">INITIALIZING RACE CONTROL<span className="dots"></span></div>
      </div>
      
      {/* Professional Start Lights */}
      <div className="start-lights">
        <div className="lights-container">
          <div className="light"></div>
          <div className="light"></div>
          <div className="light"></div>
          <div className="light"></div>
          <div className="light"></div>
        </div>
      </div>
      
      {/* Ambient Particles */}
      <div className="particles">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
};

export default OpeningAnimation;

