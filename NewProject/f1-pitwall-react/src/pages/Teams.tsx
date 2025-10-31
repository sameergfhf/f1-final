import React from 'react';
import { Link } from 'react-router-dom';
import './Common.css';

const Teams: React.FC = () => {
  return (
    <div className="page-container">
      <section className="page-hero">
        <div className="hero-background"><div className="hero-grid"></div></div>
        <div className="hero-content">
          <div className="animated-badge"><span className="badge-icon">🏁</span><span>2024 TEAMS</span></div>
          <h1 className="hero-title">F1 TEAMS</h1>
          <p className="hero-subtitle">Constructor Championship Contenders</p>
        </div>
      </section>
      <section className="content-section">
        <div className="cards-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:'16px'}}>
          <Link to="/cars/red-bull" className="card">
            <div className="card-content">
              <h3>Red Bull Racing</h3>
              <p>RB20 Details</p>
            </div>
          </Link>
          <Link to="/cars/ferrari" className="card">
            <div className="card-content">
              <h3>Scuderia Ferrari</h3>
              <p>SF-24 Details</p>
            </div>
          </Link>
          <Link to="/cars/mclaren" className="card">
            <div className="card-content">
              <h3>McLaren</h3>
              <p>MCL38 Details</p>
            </div>
          </Link>
          <Link to="/cars/mercedes" className="card">
            <div className="card-content">
              <h3>Mercedes</h3>
              <p>W15 Details</p>
            </div>
          </Link>
          <Link to="/cars/aston-martin" className="card">
            <div className="card-content">
              <h3>Aston Martin</h3>
              <p>AMR24 Details</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Teams;

