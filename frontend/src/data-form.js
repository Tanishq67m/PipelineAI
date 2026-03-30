import { useState } from 'react';
import axios from 'axios';

const endpointMapping = {
  'Notion': { base: 'notion', path: 'load' },
  'Airtable': { base: 'airtable', path: 'load' },
  'HubSpot': { base: 'hubspot', path: 'get_hubspot_items' },
};

const typeColors = {
  Contact: { color: '#FF7A59', rgb: '255,122,89', icon: '👤' },
  Company: { color: '#18BFFF', rgb: '24,191,255', icon: '🏢' },
  Deal:    { color: '#a78bfa', rgb: '167,139,250', icon: '💼' },
};

const fieldLabels = {
  id: 'ID', type: 'Type', name: 'Name',
  creation_time: 'Created', last_modified_time: 'Modified',
  url: 'URL', visibility: 'Visible', directory: 'Directory',
};

export const DataForm = ({ integrationType, credentials }) => {
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const handleLoad = async () => {
    try {
      setLoading(true);
      const { base, path } = endpointMapping[integrationType];
      const formData = new FormData();
      formData.append('credentials', JSON.stringify(credentials));
      const response = await axios.post(`http://localhost:8000/integrations/${base}/${path}`, formData);
      setItems(response.data);
    } catch (e) {
      alert(e?.response?.data?.detail);
    } finally {
      setLoading(false);
    }
  };

  const formatVal = (key, val) => {
    if (val === null || val === undefined) return <span style={{color:'rgba(255,255,255,0.2)'}}>—</span>;
    if (key === 'url') return <a href={val} target="_blank" rel="noreferrer" style={{color:'#FF7A59',textDecoration:'none',wordBreak:'break-all'}}>{val}</a>;
    if (key.includes('time') && val) return new Date(val).toLocaleString();
    if (typeof val === 'boolean') return val ? '✓ Yes' : '✗ No';
    return String(val);
  };

  const groupedItems = items ? items.reduce((acc, item) => {
    const t = item.type || 'Other';
    if (!acc[t]) acc[t] = [];
    acc[t].push(item);
    return acc;
  }, {}) : {};

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

        .df-card {
          background: rgba(255,255,255,0.035);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 22px; padding: 26px 28px;
          margin-bottom: 14px; backdrop-filter: blur(24px);
        }
        .df-section-label {
          font-size: 10.5px; font-weight: 600; letter-spacing: 2px;
          text-transform: uppercase; color: rgba(255,255,255,0.25); margin-bottom: 18px;
          font-family: 'DM Sans', sans-serif;
        }
        .df-btn-row { display: flex; gap: 10px; }
        .df-btn {
          flex: 1; padding: 13px 20px; border-radius: 12px; border: none;
          font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 700;
          cursor: pointer; transition: all 0.2s; letter-spacing: 0.3px;
        }
        .df-btn-load {
          background: linear-gradient(135deg,#FF7A59,#ff5c38);
          color: #fff; box-shadow: 0 4px 18px rgba(255,122,89,0.3);
        }
        .df-btn-load:hover { transform: translateY(-1px); box-shadow: 0 6px 24px rgba(255,122,89,0.4); }
        .df-btn-load:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .df-btn-clear {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.5);
        }
        .df-btn-clear:hover { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.7); }

        .df-spinner-wrap { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 32px; color: rgba(255,255,255,0.4); font-family: 'DM Sans', sans-serif; font-size: 14px; }
        .df-spinner { width: 20px; height: 20px; border: 2px solid rgba(255,122,89,0.2); border-top-color: #FF7A59; border-radius: 50%; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .df-stats {
          display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap;
        }
        .df-stat {
          display: flex; align-items: center; gap: 8px;
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px; padding: 8px 14px;
        }
        .df-stat-dot { width: 8px; height: 8px; border-radius: 50%; }
        .df-stat-label { font-size: 12px; color: rgba(255,255,255,0.4); font-family: 'DM Sans', sans-serif; }
        .df-stat-count { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14px; color: #fff; }

        .df-group-title {
          display: flex; align-items: center; gap: 8px;
          font-family: 'Syne', sans-serif; font-weight: 700; font-size: 13px;
          color: rgba(255,255,255,0.5); letter-spacing: 1px; text-transform: uppercase;
          margin: 20px 0 10px;
        }
        .df-group-title::after {
          content: ''; flex: 1; height: 1px; background: rgba(255,255,255,0.07);
        }

        .df-item {
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 14px; margin-bottom: 8px; overflow: hidden;
          transition: border-color 0.2s;
          animation: up 0.4s ease both;
        }
        @keyframes up { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        .df-item:hover { border-color: rgba(255,255,255,0.14); }
        .df-item.open { border-color: var(--ic); }

        .df-item-header {
          display: flex; align-items: center; gap: 12px;
          padding: 13px 16px; cursor: pointer;
          background: rgba(255,255,255,0.02); transition: background 0.15s;
        }
        .df-item-header:hover { background: rgba(255,255,255,0.04); }

        .df-item-icon {
          width: 36px; height: 36px; border-radius: 9px; flex-shrink: 0;
          background: rgba(var(--ic-rgb),0.12); display: flex; align-items: center; justify-content: center;
          font-size: 16px;
        }
        .df-item-main { flex: 1; min-width: 0; }
        .df-item-name {
          font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14px;
          color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .df-item-id { font-size: 11px; color: rgba(255,255,255,0.28); margin-top: 2px; font-family: 'DM Mono', monospace; }
        .df-item-chevron {
          color: rgba(255,255,255,0.25); font-size: 12px; transition: transform 0.2s; flex-shrink: 0;
        }
        .df-item.open .df-item-chevron { transform: rotate(180deg); }

        .df-item-body {
          padding: 0 16px 14px; display: none;
        }
        .df-item.open .df-item-body { display: block; }
        .df-item-divider { height: 1px; background: rgba(255,255,255,0.06); margin-bottom: 12px; }

        .df-fields { display: flex; flex-direction: column; gap: 8px; }
        .df-field { display: flex; gap: 12px; }
        .df-field-key {
          font-size: 11px; font-weight: 600; letter-spacing: 0.5px;
          color: rgba(255,255,255,0.3); min-width: 90px; padding-top: 2px;
          font-family: 'DM Sans', sans-serif; text-transform: uppercase; font-size: 10px;
        }
        .df-field-val {
          font-size: 13px; color: rgba(255,255,255,0.7); flex: 1;
          font-family: 'DM Sans', sans-serif; word-break: break-all;
        }
        .df-empty {
          text-align: center; padding: 32px;
          color: rgba(255,255,255,0.2); font-family: 'DM Sans', sans-serif; font-size: 14px;
        }
      `}</style>

      <div className="df-card">
        <div className="df-section-label">Data · {integrationType}</div>
        <div className="df-btn-row">
          <button className="df-btn df-btn-load" onClick={handleLoad} disabled={loading}>
            {loading ? 'Loading...' : '⚡ Load Integration Items'}
          </button>
          {items && (
            <button className="df-btn df-btn-clear" onClick={() => { setItems(null); setExpanded(null); }}>
              Clear
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="df-card">
          <div className="df-spinner-wrap">
            <div className="df-spinner" /> Fetching data from {integrationType}...
          </div>
        </div>
      )}

      {items && !loading && (
        <div className="df-card">
          <div className="df-section-label">Results · {items.length} items</div>

          {/* Stats row */}
          <div className="df-stats">
            {Object.entries(groupedItems).map(([type, arr]) => {
              const meta = typeColors[type] || { color: '#aaa', rgb: '170,170,170', icon: '📄' };
              return (
                <div className="df-stat" key={type}>
                  <div className="df-stat-dot" style={{ background: meta.color }} />
                  <span className="df-stat-label">{type}s</span>
                  <span className="df-stat-count">{arr.length}</span>
                </div>
              );
            })}
          </div>

          {items.length === 0 && <div className="df-empty">No items found in this account.</div>}

          {Object.entries(groupedItems).map(([type, arr]) => {
            const meta = typeColors[type] || { color: '#aaa', rgb: '170,170,170', icon: '📄' };
            return (
              <div key={type}>
                <div className="df-group-title">{meta.icon} {type}s ({arr.length})</div>
                {arr.map((item, i) => {
                  const key = item.id || i;
                  const isOpen = expanded === key;
                  return (
                    <div
                      className={`df-item ${isOpen ? 'open' : ''}`}
                      key={key}
                      style={{ '--ic': meta.color, '--ic-rgb': meta.rgb, animationDelay: `${i * 0.04}s` }}
                    >
                      <div className="df-item-header" onClick={() => setExpanded(isOpen ? null : key)}>
                        <div className="df-item-icon">{meta.icon}</div>
                        <div className="df-item-main">
                          <div className="df-item-name">{item.name || 'Unnamed'}</div>
                          <div className="df-item-id">{item.id}</div>
                        </div>
                        <div className="df-item-chevron">▼</div>
                      </div>
                      <div className="df-item-body">
                        <div className="df-item-divider" />
                        <div className="df-fields">
                          {Object.entries(item).map(([k, v]) => (
                            <div className="df-field" key={k}>
                              <div className="df-field-key">{fieldLabels[k] || k}</div>
                              <div className="df-field-val">{formatVal(k, v)}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};