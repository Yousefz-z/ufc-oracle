import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Legend
} from 'recharts';
import './App.css';

const fighterRoster = [
  "Islam Makhachev", "Arman Tsarukyan", "Jon Jones",
  "Ciryl Gane", "Khabib Nurmagomedov", "Conor McGregor"
];

const FIGHTER_DATA = {
  "Islam Makhachev":     { record: "27-1-0",        weight: "Lightweight",              height: "5'11\"", reach: "70.5\"", stance: "Southpaw",  nickName: null },
  "Arman Tsarukyan":     { record: "22-3-0",        weight: "Lightweight",              height: "5'9\"",  reach: "70\"",   stance: "Orthodox",  nickName: "Ahalkalakets" },
  "Jon Jones":           { record: "27-1-0 (1 NC)", weight: "Heavyweight",              height: "6'4\"",  reach: "84.5\"", stance: "Orthodox",  nickName: "Bones" },
  "Ciryl Gane":          { record: "12-2-0",        weight: "Heavyweight",              height: "6'6\"",  reach: "81\"",   stance: "Orthodox",  nickName: "Bon Gamin" },
  "Khabib Nurmagomedov": { record: "29-0-0",        weight: "Lightweight",              height: "5'10\"", reach: "70\"",   stance: "Orthodox",  nickName: "The Eagle" },
  "Conor McGregor":      { record: "22-6-0",        weight: "Lightweight/Welterweight", height: "5'9\"",  reach: "74\"",   stance: "Southpaw",  nickName: "The Notorious" },
};

const FIGHTER_IMGS = {
  "Islam Makhachev":     "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Islam_Makhachev_2023.jpg/400px-Islam_Makhachev_2023.jpg",
  "Arman Tsarukyan":     "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Arman_Tsarukyan_UFC_300.jpg/400px-Arman_Tsarukyan_UFC_300.jpg",
  "Jon Jones":           "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Jon_Jones_2021.jpg/400px-Jon_Jones_2021.jpg",
  "Ciryl Gane":          "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Ciryl_Gane_at_UFC_Paris_press_conference_%28cropped%29.jpg/400px-Ciryl_Gane_at_UFC_Paris_press_conference_%28cropped%29.jpg",
  "Khabib Nurmagomedov": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Khabib_Nurmagomedov_2018.jpg/400px-Khabib_Nurmagomedov_2018.jpg",
  "Conor McGregor":      "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Conor_McGregor_2019.jpg/400px-Conor_McGregor_2019.jpg",
};

function parseApiStats(raw) {
  if (!raw) return null;
  const f = Array.isArray(raw) ? raw[0] : raw;
  if (!f) return null;
  return {
    record:   f.record       || f.wins_losses_draws || null,
    weight:   f.weight_class  || f.weightClass       || null,
    height:   f.height        || null,
    reach:    f.reach         || null,
    stance:   f.stance        || null,
    nickName: f.nickname      || f.nick_name         || null,
  };
}

// ── Win probability bar ──────────────────────────────────────────────
function ProbBar({ label, pct, color }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), 150);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div className="prob-row">
      <div className="prob-header">
        <span className="prob-name">{label}</span>
        <span className="prob-pct" style={{ color }}>{pct}%</span>
      </div>
      <div className="prob-track">
        <div className="prob-fill" style={{ width: `${width}%`, background: color, transition: 'width 1s ease-out' }} />
      </div>
    </div>
  );
}

// ── Radar chart ──────────────────────────────────────────────────────
function FighterRadar({ fighter1, fighter2, stats }) {
  if (!stats) return null;
  const data = [
    { stat: 'Striking',  [fighter1]: stats.fighter1.striking,  [fighter2]: stats.fighter2.striking },
    { stat: 'Grappling', [fighter1]: stats.fighter1.grappling, [fighter2]: stats.fighter2.grappling },
    { stat: 'Stamina',   [fighter1]: stats.fighter1.stamina,   [fighter2]: stats.fighter2.stamina },
    { stat: 'Defense',   [fighter1]: stats.fighter1.defense,   [fighter2]: stats.fighter2.defense },
  ];
  return (
    <>
      <h3 className="chart-title">STAT COMPARISON</h3>
      <ResponsiveContainer width="100%" height={260}>
        <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
          <PolarGrid stroke="#27272a" />
          <PolarAngleAxis dataKey="stat" tick={{ fill: '#a0a0ab', fontSize: 11, fontWeight: 600 }} />
          <Radar name={fighter1} dataKey={fighter1} stroke="#e10600" fill="#e10600" fillOpacity={0.2} strokeWidth={2} dot={{ r: 3, fill: '#e10600' }} />
          <Radar name={fighter2} dataKey={fighter2} stroke="#4d9fff" fill="#4d9fff" fillOpacity={0.15} strokeWidth={2} dot={{ r: 3, fill: '#4d9fff' }} />
          <Legend wrapperStyle={{ fontSize: '11px', color: '#a0a0ab', paddingTop: '4px' }} />
        </RadarChart>
      </ResponsiveContainer>
    </>
  );
}

// ── Fighter card (horizontal layout) ────────────────────────────────
function FighterCard({ name, rawStats }) {
  const [imgError, setImgError] = useState(false);
  const apiStats = parseApiStats(rawStats);
  const fallback = FIGHTER_DATA[name] || {};

  const record   = apiStats?.record   || fallback.record;
  const weight   = apiStats?.weight   || fallback.weight;
  const height   = apiStats?.height   || fallback.height;
  const reach    = apiStats?.reach    || fallback.reach;
  const stance   = apiStats?.stance   || fallback.stance;
  const nickName = apiStats?.nickName || fallback.nickName;
  const imgSrc   = FIGHTER_IMGS[name];
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2);

  return (
    <div className="fighter-card">
      <div className="fighter-img-wrap">
        {imgSrc && !imgError
          ? <img src={imgSrc} alt={name} className="fighter-img" onError={() => setImgError(true)} />
          : <div className="fighter-avatar">{initials}</div>
        }
      </div>
      <div className="fighter-info">
        <h2>{name.toUpperCase()}</h2>
        {nickName && <p className="fighter-nickname">"{nickName}"</p>}
        <ul className="stats-list">
          {record && <li><span>RECORD</span><strong>{record}</strong></li>}
          {weight && <li><span>DIVISION</span><strong>{weight}</strong></li>}
          {height && <li><span>HEIGHT</span><strong>{height}</strong></li>}
          {reach  && <li><span>REACH</span><strong>{reach}</strong></li>}
          {stance && <li><span>STANCE</span><strong>{stance}</strong></li>}
        </ul>
      </div>
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────────────────
function App() {
  const [fighter1, setFighter1] = useState('');
  const [fighter2, setFighter2] = useState('');
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [volume, setVolume]     = useState(0.3);
  const audioRef = useRef(null);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (audioRef.current?.paused) audioRef.current.play().catch(() => {});
    if (!fighter1 || !fighter2 || fighter1 === fighter2) {
      setError('Select two distinct fighters.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const resp = await axios.post('http://localhost:3000/api/analyze', { fighter1, fighter2 });
      console.log('Server response:', resp.data);
      if (resp.data.success) {
        setResult(resp.data);
      } else {
        setError('Analysis failed.');
      }
    } catch (err) {
      console.error(err);
      setError('Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const analysis      = result?.analysis;
  const radarStats    = result?.radarStats;
  const probabilities = result?.probabilities;

  return (
    <div className="app-container">
      <audio ref={audioRef} src="https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3" loop />

      <header className="app-header">
        <img src="https://upload.wikimedia.org/wikipedia/commons/9/92/UFC_Logo.svg" alt="UFC Logo" className="ufc-logo" />
        <p>AI-Powered Fight Analyst</p>
      </header>

      <main className="main-content">
        <form onSubmit={handleAnalyze} className="input-form">
          <div className="input-group">
            <select value={fighter1} onChange={e => setFighter1(e.target.value)} disabled={loading}
              className={`fighter-dropdown${!fighter1 ? ' placeholder' : ''}`}>
              <option value="" disabled hidden>SELECT CORNER 1</option>
              {fighterRoster.map(f => <option key={`f1-${f}`} value={f}>{f.toUpperCase()}</option>)}
            </select>
            <div className="vs-divider pulse-animation">VS</div>
            <select value={fighter2} onChange={e => setFighter2(e.target.value)} disabled={loading}
              className={`fighter-dropdown${!fighter2 ? ' placeholder' : ''}`}>
              <option value="" disabled hidden>SELECT CORNER 2</option>
              {fighterRoster.map(f => <option key={`f2-${f}`} value={f}>{f.toUpperCase()}</option>)}
            </select>
          </div>
          <button type="submit" className="analyze-btn" disabled={loading}>
            {loading ? 'PROCESSING METRICS...' : 'EXECUTE ANALYSIS'}
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}

        {result && (
          <div className="results-grid animate-fade-in">

            {/* Row 1: Fighter cards side by side */}
            <div className="arena-layout">
              <FighterCard name={fighter1} rawStats={result.fighter1?.stats} />
              <FighterCard name={fighter2} rawStats={result.fighter2?.stats} />
            </div>

            {/* Row 2: Radar chart + Win probability */}
            <div className="charts-row">
              <div className="chart-card">
                <FighterRadar fighter1={fighter1} fighter2={fighter2} stats={radarStats} />
              </div>
              <div className="chart-card">
                <h3 className="chart-title">WIN PROBABILITY</h3>
                {probabilities && (
                  <div className="prob-bars">
                    <ProbBar label={fighter1} pct={probabilities.fighter1} color="#e10600" />
                    <ProbBar label={fighter2} pct={probabilities.fighter2} color="#4d9fff" />
                  </div>
                )}
              </div>
            </div>

            {/* Row 3: Text breakdown */}
            {analysis && (
              <div className="breakdown-card">
                <h2 className="breakdown-title">FIGHT BREAKDOWN</h2>
                <div className="breakdown-grid">
                  <div className="breakdown-section">
                    <h3>STRIKING</h3>
                    <p>{analysis.striking}</p>
                  </div>
                  <div className="breakdown-section">
                    <h3>GRAPPLING</h3>
                    <p>{analysis.grappling}</p>
                  </div>
                  <div className="breakdown-section">
                    <h3>KEY ADVANTAGES</h3>
                    <p>{analysis.keyAdvantages}</p>
                  </div>
                  <div className="breakdown-section prediction">
                    <h3>🏆 PREDICTION</h3>
                    <p>{analysis.prediction}</p>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}
      </main>

      <div className="volume-widget">
        <span className="volume-icon">🔊</span>
        <input type="range" min="0" max="1" step="0.01" value={volume}
          onChange={e => setVolume(parseFloat(e.target.value))} className="volume-slider" />
        <span className="volume-label">{Math.round(volume * 100)}%</span>
      </div>
    </div>
  );
}

export default App;