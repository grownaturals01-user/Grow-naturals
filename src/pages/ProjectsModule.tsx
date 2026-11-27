import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, RotateCw, AlertTriangle, ShieldCheck } from 'lucide-react';

export const ProjectsModule: React.FC = () => {
  const navigate = useNavigate();
  const [projectUrl, setProjectUrl] = useState<string>('https://project.grownaturals.in');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<boolean>(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      setProjectUrl(isLocal ? 'http://localhost:3000' : 'https://project.grownaturals.in');
    }

    // Safety timeout: if iframe takes longer than 4s, clear loading spinner
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  const handleReload = () => {
    setIsLoading(true);
    setLoadError(false);
    if (iframeRef.current) {
      iframeRef.current.src = projectUrl;
    }
  };

  const handleBackToBilling = () => {
    navigate('/admin-dashboard');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: '#FAF8F4',
      }}
    >
      {/* Top Fullscreen Utility Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          height: '42px',
          minHeight: '42px',
          background: '#182235',
          color: '#FFFFFF',
          fontSize: '0.8125rem',
          zIndex: 10,
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        {/* Left: Back button + Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={handleBackToBilling}
            className="btn btn-sm btn-light"
            style={{
              padding: '4px 10px',
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 600,
              borderRadius: '6px',
            }}
            title="Return to Billing Dashboard"
          >
            <ArrowLeft size={14} /> Back to Billing
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#10B981',
                boxShadow: '0 0 6px #10B981',
                display: 'inline-block',
              }}
            />
            <span style={{ fontWeight: 600, letterSpacing: '0.3px' }}>
              Grow Naturals Landscaping Project Suite
            </span>
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.12)',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '0.6875rem',
                color: '#93C5FD',
              }}
            >
              Live Suite • Full Screen
            </span>
          </div>
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleReload}
            className="btn btn-sm btn-outline-light"
            style={{
              padding: '3px 9px',
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              borderRadius: '6px',
              borderColor: 'rgba(255, 255, 255, 0.3)',
            }}
            title="Reload Project Module"
          >
            <RotateCw size={12} /> Reload
          </button>

          <a
            href={projectUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm btn-outline-light"
            style={{
              padding: '3px 9px',
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              borderRadius: '6px',
              borderColor: 'rgba(255, 255, 255, 0.3)',
            }}
            title="Open in Standalone Browser Tab"
          >
            <ExternalLink size={12} /> Open in Tab
          </a>
        </div>
      </header>

      {/* Loading Overlay */}
      {isLoading && (
        <div
          style={{
            position: 'absolute',
            inset: '42px 0 0 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#FAF8F4',
            zIndex: 4,
            gap: '12px',
          }}
        >
          <div className="spinner-border text-success" role="status" style={{ width: '2.5rem', height: '2.5rem' }}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.95rem', color: '#182235', fontWeight: 600 }}>
            Opening Project Suite in Full Screen...
          </p>
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
            Connecting to separate server at {projectUrl}
          </span>
        </div>
      )}

      {/* Error / Offline Helper */}
      {loadError && (
        <div
          style={{
            position: 'absolute',
            inset: '42px 0 0 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#FAF8F4',
            zIndex: 6,
            padding: '20px',
            textAlign: 'center',
            gap: '12px',
          }}
        >
          <AlertTriangle size={42} color="#DC2626" />
          <h4 style={{ margin: 0, color: '#1F2937' }}>Unable to load Project Module</h4>
          <p style={{ margin: 0, color: '#6B7280', maxWidth: '440px', fontSize: '0.875rem' }}>
            Make sure the project server is running in <code>grownaturalsprojectmodule</code> with{' '}
            <code>npm run dev</code> (port 3000).
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleReload}
              className="btn btn-success btn-sm"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={handleBackToBilling}
              className="btn btn-outline-secondary btn-sm"
            >
              Back to Billing
            </button>
          </div>
        </div>
      )}

      {/* Main Embedded App iframe - 100% Full Viewport */}
      <iframe
        ref={iframeRef}
        src={projectUrl}
        title="Grow Naturals Project Module"
        onLoad={() => {
          setIsLoading(false);
          setLoadError(false);
        }}
        onError={() => {
          setIsLoading(false);
          setLoadError(true);
        }}
        style={{
          width: '100%',
          flex: 1,
          border: 'none',
          display: 'block',
          background: '#FAF8F4',
        }}
        allow="camera; microphone; geolocation; clipboard-read; clipboard-write"
      />
    </div>
  );
};

export default ProjectsModule;
