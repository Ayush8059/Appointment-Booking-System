import React from 'react';

const FloatingBackground = () => (
  <div className="app-background" aria-hidden="true">
    <div className="app-background-glow app-background-glow-one" />
    <div className="app-background-glow app-background-glow-two" />
    <div className="app-background-grid" />
  </div>
);

export default FloatingBackground;
