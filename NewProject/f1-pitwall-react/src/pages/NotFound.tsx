import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
  return (
    <div className="page-container" style={{ padding: '64px 16px', textAlign: 'center' }}>
      <h1 style={{ fontSize: '56px', margin: 0 }}>404</h1>
      <p style={{ marginTop: '8px', color: '#999' }}>Page not found</p>
      <div style={{ marginTop: '24px' }}>
        <Link to="/" className="cta-button">Go back Home</Link>
      </div>
    </div>
  );
};

export default NotFound;



