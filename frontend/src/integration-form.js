import { useState } from 'react';
import { AirtableIntegration } from './integrations/airtable';
import { NotionIntegration } from './integrations/notion';
import { HubSpotIntegration } from './integrations/hubspot';
import { DataForm } from './data-form';

const integrationMapping = {
  'HubSpot': HubSpotIntegration,
  'Notion': NotionIntegration,
  'Airtable': AirtableIntegration,
};

const integrationMeta = {
  'HubSpot': { color: '#FF7A59', rgb: '255,122,89', icon: '🔶', desc: 'CRM · Contacts · Deals' },
  'Notion':  { color: '#a78bfa', rgb: '167,139,250', icon: '◻️', desc: 'Docs · Databases · Pages' },
  'Airtable':{ color: '#18BFFF', rgb: '24,191,255',  icon: '🗂️', desc: 'Bases · Tables · Records' },
};

export const IntegrationForm = () => {
  const [integrationParams, setIntegrationParams] = useState({});
  const [user, setUser] = useState('TestUser');
  const [org, setOrg] = useState('TestOrg');
  const [currType, setCurrType] = useState(null);
  const CurrIntegration = integrationMapping[currType];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080810; min-height: 100vh; font-family: 'DM Sans', sans-serif; }

        .root {
          min-height: 100vh;
          background: #080810;
          display: flex; flex-direction: column; align-items: center;
          padding: 56px 24px 100px;
          position: relative; overflow-x: hidden;
        }

        .orb { position: fixed; border-radius: 50%; filter: blur(130px); pointer-events: none; z-index: 0; }
        .orb1 { width: 700px; height: 700px; background: #FF7A59; opacity: 0.09; top: -250px; right: -200px; }
        .orb2 { width: 600px; height: 600px; background: #6C63FF; opacity: 0.08; bottom: -150px; left: -200px; }

        .wrap { position: relative; z-index: 1; width: 100%; max-width: 540px; }

        /* HEADER */
        .header { text-align: center; margin-bottom: 52px; animation: up 0.7s ease both; }
        .badge {
          display: inline-flex; align-items: center; gap: 6px;
          background: rgba(255,122,89,0.1); border: 1px solid rgba(255,122,89,0.25);
          color: #FF7A59; font-size: 11px; font-weight: 600; letter-spacing: 2px;
          text-transform: uppercase; padding: 5px 14px; border-radius: 100px; margin-bottom: 22px;
        }
        .badge-dot { width: 6px; height: 6px; border-radius: 50%; background: #FF7A59; animation: pulse 2s infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .header h1 {
          font-family: 'Syne', sans-serif; font-size: clamp(2.2rem, 6vw, 3.2rem);
          font-weight: 800; color: #fff; line-height: 1.05; letter-spacing: -1.5px;
        }
        .header h1 em {
          font-style: normal;
          background: linear-gradient(120deg, #FF7A59 20%, #ff4893);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
        }
        .header p { color: rgba(255,255,255,0.35); font-size: 15px; margin-top: 14px; font-weight: 300; }

        /* CARDS */
        .card {
          background: rgba(255,255,255,0.035);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 22px; padding: 26px 28px; margin-bottom: 14px;
          backdrop-filter: blur(24px);
          animation: up 0.7s ease both;
        }
        .card:nth-child(2) { animation-delay: 0.08s; }
        .card:nth-child(3) { animation-delay: 0.16s; }

        .section-label {
          font-size: 10.5px; font-weight: 600; letter-spacing: 2px;
          text-transform: uppercase; color: rgba(255,255,255,0.25); margin-bottom: 18px;
        }

        /* FIELDS */
        .fields-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .field { display: flex; flex-direction: column; gap: 7px; }
        .field label { font-size: 12px; color: rgba(255,255,255,0.38); font-weight: 500; }
        .field input {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09);
          border-radius: 11px; padding: 11px 14px; color: #fff;
          font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none;
          transition: border-color 0.2s, background 0.2s;
        }
        .field input:focus { border-color: rgba(255,122,89,0.55); background: rgba(255,122,89,0.05); }

        /* INTEGRATION OPTIONS */
        .int-grid { display: flex; flex-direction: column; gap: 10px; }
        .int-opt {
          display: flex; align-items: center; gap: 15px;
          padding: 15px 18px; border-radius: 14px;
          border: 1.5px solid rgba(255,255,255,0.07);
          background: rgba(255,255,255,0.02);
          cursor: pointer; transition: all 0.22s ease; position: relative; overflow: hidden;
        }
        .int-opt:hover { border-color: rgba(255,255,255,0.15); background: rgba(255,255,255,0.05); transform: translateY(-1px); }
        .int-opt.active {
          border-color: var(--c);
          background: rgba(var(--rgb), 0.07);
          box-shadow: 0 0 0 1px var(--c), 0 8px 32px rgba(var(--rgb), 0.12);
        }
        .int-icon {
          font-size: 20px; width: 44px; height: 44px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 11px; background: rgba(255,255,255,0.06); flex-shrink: 0;
        }
        .int-info { flex: 1; }
        .int-name { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 15px; color: #fff; }
        .int-desc { font-size: 12px; color: rgba(255,255,255,0.32); margin-top: 3px; }
        .int-radio {
          width: 18px; height: 18px; border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.18);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; transition: all 0.2s;
        }
        .int-opt.active .int-radio { border-color: var(--c); background: var(--c); }
        .int-opt.active .int-radio::after {
          content: ''; width: 6px; height: 6px; background: #fff; border-radius: 50%;
        }

        /* CONNECT SECTION */
        .connect-area { animation: up 0.5s ease both; }

        @keyframes up { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      <div className="root">
        <div className="orb orb1" /><div className="orb orb2" />

        <div className="wrap">
          <div className="header">
            <div className="badge"><span className="badge-dot" />Pipeline AI</div>
            <h1>Integration <em>Hub</em></h1>
            <p>Connect your tools and sync data in one place</p>
          </div>

          <div className="card">
            <div className="section-label">Identity</div>
            <div className="fields-row">
              <div className="field">
                <label>User</label>
                <input value={user} onChange={e => setUser(e.target.value)} />
              </div>
              <div className="field">
                <label>Organization</label>
                <input value={org} onChange={e => setOrg(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="section-label">Choose Integration</div>
            <div className="int-grid">
              {Object.keys(integrationMapping).map(name => {
                const m = integrationMeta[name];
                return (
                  <div
                    key={name}
                    className={`int-opt ${currType === name ? 'active' : ''}`}
                    style={{ '--c': m.color, '--rgb': m.rgb }}
                    onClick={() => { setCurrType(name); setIntegrationParams({}); }}
                  >
                    <div className="int-icon">{m.icon}</div>
                    <div className="int-info">
                      <div className="int-name">{name}</div>
                      <div className="int-desc">{m.desc}</div>
                    </div>
                    <div className="int-radio" />
                  </div>
                );
              })}
            </div>
          </div>

          {currType && (
            <div className="connect-area">
              <CurrIntegration user={user} org={org} integrationParams={integrationParams} setIntegrationParams={setIntegrationParams} />
              {integrationParams?.credentials && (
                <DataForm integrationType={integrationParams.type} credentials={integrationParams.credentials} />
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};