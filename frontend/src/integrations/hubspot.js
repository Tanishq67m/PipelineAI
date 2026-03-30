// hubspot.js
import { useState, useEffect } from 'react';
import axios from 'axios';

export const HubSpotIntegration = ({ user, org, integrationParams, setIntegrationParams }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnectClick = async () => {
    try {
      setIsConnecting(true);
      const formData = new FormData();
      formData.append('user_id', user);
      formData.append('org_id', org);
      const response = await axios.post(`http://localhost:8000/integrations/hubspot/authorize`, formData);
      const authURL = response?.data;
      const newWindow = window.open(authURL, 'HubSpot Authorization', 'width=600,height=700');
      const pollTimer = window.setInterval(() => {
        if (newWindow?.closed !== false) {
          window.clearInterval(pollTimer);
          handleWindowClosed();
        }
      }, 200);
    } catch (e) {
      setIsConnecting(false);
      alert(e?.response?.data?.detail);
    }
  };

  const handleWindowClosed = async () => {
    try {
      const formData = new FormData();
      formData.append('user_id', user);
      formData.append('org_id', org);
      const response = await axios.post(`http://localhost:8000/integrations/hubspot/credentials`, formData);
      const credentials = response.data;
      if (credentials) {
        setIsConnected(true);
        setIntegrationParams(prev => ({ ...prev, credentials, type: 'HubSpot' }));
      }
      setIsConnecting(false);
    } catch (e) {
      setIsConnecting(false);
      alert(e?.response?.data?.detail);
    }
  };

  useEffect(() => {
    setIsConnected(integrationParams?.credentials ? true : false);
  }, []);

  return (
    <>
      <style>{`
        .hs-connect-card {
          background: rgba(255,255,255,0.035);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 22px; padding: 26px 28px;
          margin-bottom: 14px; backdrop-filter: blur(24px);
        }
        .hs-section-label {
          font-size: 10.5px; font-weight: 600; letter-spacing: 2px;
          text-transform: uppercase; color: rgba(255,255,255,0.25); margin-bottom: 18px;
          font-family: 'DM Sans', sans-serif;
        }
        .hs-connect-row { display: flex; align-items: center; justify-content: center; }
        .hs-btn {
          display: inline-flex; align-items: center; gap: 10px;
          padding: 14px 32px; border-radius: 12px; border: none; cursor: pointer;
          font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700;
          letter-spacing: 0.5px; transition: all 0.22s ease; position: relative; overflow: hidden;
        }
        .hs-btn-connect {
          background: linear-gradient(135deg, #FF7A59, #ff5c38);
          color: #fff;
          box-shadow: 0 4px 20px rgba(255,122,89,0.35), 0 0 0 0 rgba(255,122,89,0.4);
        }
        .hs-btn-connect:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(255,122,89,0.45);
        }
        .hs-btn-connect:active { transform: translateY(0); }
        .hs-btn-connected {
          background: rgba(34,197,94,0.12);
          color: #4ade80;
          border: 1.5px solid rgba(34,197,94,0.3);
          cursor: default;
        }
        .hs-btn-loading {
          background: rgba(255,122,89,0.2);
          color: rgba(255,255,255,0.5);
          cursor: not-allowed;
        }
        .hs-spinner {
          width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.2);
          border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .hs-check { font-size: 16px; }
        .hs-icon { font-size: 16px; }
      `}</style>

      <div className="hs-connect-card">
        <div className="hs-section-label">Connection · HubSpot CRM</div>
        <div className="hs-connect-row">
          {isConnected ? (
            <button className="hs-btn hs-btn-connected">
              <span className="hs-check">✓</span> HubSpot Connected
            </button>
          ) : isConnecting ? (
            <button className="hs-btn hs-btn-loading" disabled>
              <div className="hs-spinner" /> Connecting...
            </button>
          ) : (
            <button className="hs-btn hs-btn-connect" onClick={handleConnectClick}>
              <span className="hs-icon">🔶</span> Connect to HubSpot
            </button>
          )}
        </div>
      </div>
    </>
  );
};