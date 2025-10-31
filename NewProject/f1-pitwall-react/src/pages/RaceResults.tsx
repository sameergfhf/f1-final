import React, { useState, useEffect } from 'react';
import './RaceResults.css';

interface Driver {
  driverId: string;
  givenName: string;
  familyName: string;
}

interface Constructor {
  name: string;
  constructorId: string;
}

interface Time {
  time: string;
}

interface FastestLap {
  rank: string;
  Time: Time;
  lap: string;
  AverageSpeed?: {
    speed: string;
    units: string;
  };
}

interface Result {
  position: string;
  Driver: Driver;
  Constructor: Constructor;
  Time?: Time;
  status: string;
  points: string;
  FastestLap?: FastestLap;
}

interface Circuit {
  circuitName: string;
  Location: {
    locality: string;
    country: string;
  };
}

interface Race {
  round: string;
  raceName: string;
  date: string;
  time: string;
  Circuit: Circuit;
  Results: Result[];
}

interface RaceListItem {
  round: string;
  raceName: string;
  date: string;
}

interface LapData {
  Driver: Driver;
  Constructor: Constructor;
  FastestLap?: FastestLap;
}

interface PitStop {
  driverId: string;
  lap: string;
  stop: string;
  time: string;
  duration: string;
}

const RaceResults: React.FC = () => {
  const [raceData, setRaceData] = useState<Race | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [racesList, setRacesList] = useState<RaceListItem[]>([]);
  const [selectedRound, setSelectedRound] = useState<string>('last');
  const [fastestLaps, setFastestLaps] = useState<LapData[]>([]);
  const [pitStops, setPitStops] = useState<PitStop[]>([]);

  // Fetch all races for selector
  useEffect(() => {
    populateRaceSelector();
  }, []);

  // Fetch race results when round changes
  useEffect(() => {
    if (selectedRound) {
      fetchRaceResults(selectedRound);
    }
  }, [selectedRound]);

  const populateRaceSelector = async () => {
    try {
      const response = await fetch('https://api.jolpi.ca/ergast/f1/2024');
      if (response.ok) {
        const data = await response.json();
        const races = data.MRData?.RaceTable?.Races || [];
        setRacesList(races);
      }
    } catch (err) {
      console.error('Failed to load races list:', err);
    }
  };

  const fetchRaceResults = async (round: string = 'last') => {
    setLoading(true);
    setError(null);

    try {
      console.log(`🏎️ Fetching race results for round ${round}...`);
      const response = await fetch(`https://api.jolpi.ca/ergast/f1/2024/${round}/results`);

      if (response.ok) {
        const data = await response.json();
        if (data.MRData?.RaceTable?.Races && data.MRData.RaceTable.Races.length > 0) {
          console.log('✅ Race results loaded!');
          const results = data.MRData.RaceTable.Races[0];
          setRaceData(results);

          // Also fetch fastest laps and pit stops
          fetchFastestLaps(round);
          fetchPitStops(round);
        } else {
          setError('No race results found');
        }
      } else {
        setError('Failed to fetch race results');
      }
    } catch (err) {
      console.error('❌ Failed to load race results:', err);
      setError('Unable to load race results. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const fetchFastestLaps = async (round: string) => {
    try {
      const response = await fetch(`https://api.jolpi.ca/ergast/f1/2024/${round}/results`);
      if (response.ok) {
        const data = await response.json();
        const race = data.MRData?.RaceTable?.Races?.[0];
        
        if (race?.Results) {
          // Filter and sort by fastest lap rank
          const lapsWithTime = race.Results
            .filter((r: Result) => r.FastestLap)
            .map((r: Result) => ({
              Driver: r.Driver,
              Constructor: r.Constructor,
              FastestLap: r.FastestLap
            }))
            .sort((a: LapData, b: LapData) => {
              const rankA = parseInt(a.FastestLap?.rank || '99');
              const rankB = parseInt(b.FastestLap?.rank || '99');
              return rankA - rankB;
            })
            .slice(0, 5); // Top 5
          
          setFastestLaps(lapsWithTime);
        }
      }
    } catch (err) {
      console.error('Failed to load fastest laps:', err);
    }
  };

  const fetchPitStops = async (round: string) => {
    try {
      const response = await fetch(`https://api.jolpi.ca/ergast/f1/2024/${round}/pitstops`);
      if (response.ok) {
        const data = await response.json();
        const stops = data.MRData?.RaceTable?.Races?.[0]?.PitStops || [];
        setPitStops(stops);
      }
    } catch (err) {
      console.error('Failed to load pit stops:', err);
    }
  };

  const convertLapTimeToSeconds = (timeStr: string): number => {
    const parts = timeStr.split(':');
    const minutes = parseInt(parts[0] || '0');
    const seconds = parseFloat(parts[1] || '0');
    return minutes * 60 + seconds;
  };

  const getDriverAvatar = (driver: Driver) => {
    const driverId = driver.driverId;
    const officialUrl = `https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/${new Date().getFullYear()}Drivers/${driverId}.png.transform/1col/image.png`;
    const fallbackUrl = `https://ui-avatars.com/api/?name=${driver.givenName}+${driver.familyName}&size=80&background=e10600&color=fff&bold=true&font-size=0.4`;
    
    return (
      <img 
        src={officialUrl}
        alt={driver.familyName}
        className="driver-avatar"
        onError={(e) => {
          const target = e.currentTarget;
          if (target.src !== fallbackUrl) {
            target.src = fallbackUrl;
          }
        }}
      />
    );
  };

  const calculatePitStopStats = () => {
    if (pitStops.length === 0) return null;

    // Find fastest pit stop
    const fastestStop = pitStops.reduce((fastest, stop) => {
      const currentDuration = parseFloat(stop.duration);
      const fastestDuration = parseFloat(fastest.duration);
      return currentDuration < fastestDuration ? stop : fastest;
    });

    // Calculate average
    const totalDuration = pitStops.reduce((sum, stop) => sum + parseFloat(stop.duration), 0);
    const avgDuration = (totalDuration / pitStops.length).toFixed(3);

    // Count total stops
    const totalStops = pitStops.length;

    return { fastestStop, avgDuration, totalStops };
  };

  if (loading) {
    return (
      <div className="race-results-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <h2>Loading Race Results...</h2>
        </div>
      </div>
    );
  }

  if (error && !raceData) {
    return (
      <div className="race-results-page">
        <div className="error-container">
          <h2>❌ {error}</h2>
          <button className="retry-btn" onClick={() => fetchRaceResults(selectedRound)}>
            🔄 Retry
          </button>
        </div>
      </div>
    );
  }

  const pitStopStats = calculatePitStopStats();

  return (
    <div className="race-results-page">
      {/* Hero Section with Race Selector */}
      <section className="results-hero">
        <div className="hero-background">
          <div className="hero-grid"></div>
        </div>
        <div className="hero-content">
          <div className="animated-badge">
            <span className="badge-icon">🏁</span>
            <span>LIVE RACE RESULTS</span>
          </div>
          <h1 className="hero-title">RACE RESULTS 2024</h1>
          
          {raceData && (
            <div className="race-info">
              <div className="info-item">
                <span>🏎️</span>
                <span>{raceData.raceName}</span>
              </div>
              <div className="info-item">
                <span>📍</span>
                <span>{raceData.Circuit.circuitName}</span>
              </div>
              <div className="info-item">
                <span>📅</span>
                <span>{new Date(raceData.date).toLocaleDateString()}</span>
              </div>
            </div>
          )}

          {/* Race Selector */}
          <div className="race-selector-inline">
            <label className="selector-label">SELECT A RACE</label>
            <select 
              className="race-selector"
              value={selectedRound}
              onChange={(e) => setSelectedRound(e.target.value)}
            >
              <option value="last">Latest Race</option>
              {racesList.map((race) => (
                <option key={race.round} value={race.round}>
                  Round {race.round} - {race.raceName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Classification Section */}
      {raceData && (
        <section className="classification-section">
          <div className="glass-container">
            <div className="section-title-container">
              <h2 className="section-title-pro">
                <span className="title-icon">🏆</span>
                <span className="title-text">FULL CLASSIFICATION</span>
                <span className="title-line"></span>
              </h2>
            </div>

            <div className="results-table-wrapper">
              <div className="results-table">
                {/* Header Row */}
                <div className="result-row header">
                  <div className="result-pos">POS</div>
                  <div className="result-driver">DRIVER</div>
                  <div className="result-team">TEAM</div>
                  <div className="result-time">TIME/STATUS</div>
                  <div className="result-points">PTS</div>
                </div>

                {/* Data Rows */}
                {raceData.Results.slice(0, 10).map((result, index) => {
                  const hasFastestLap = result.FastestLap?.rank === '1';
                  const isPodium = index < 3;
                  const medals = ['🥇', '🥈', '🥉'];
                  const podiumClass = isPodium ? `podium-${index + 1}` : '';

                  return (
                    <div key={result.position} className={`result-row ${podiumClass}`}>
                      <div className="result-pos">
                        <div className="pos-content">
                          {isPodium && <div className="position-medal">{medals[index]}</div>}
                          <div className="position-number">P{result.position}</div>
                        </div>
                      </div>
                      <div className="result-driver">
                        <div className="driver-info-container">
                          {getDriverAvatar(result.Driver)}
                          <div className="driver-text">
                            <div className="driver-name">
                              {result.Driver.givenName} {result.Driver.familyName}
                              {hasFastestLap && <span className="fastest-lap-badge">⚡ FASTEST LAP</span>}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="result-team">{result.Constructor.name}</div>
                      <div className="result-time">{result.Time ? result.Time.time : result.status}</div>
                      <div className="result-points">
                        <span className="points-value">{result.points}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Fastest Laps Section */}
      {fastestLaps.length > 0 && (
        <section className="fastest-laps-section-pro">
          <div className="section-title-container" style={{ position: 'relative', zIndex: 1 }}>
            <h2 className="section-title-pro purple">
              <span className="title-icon">⚡</span>
              <span className="title-text">FASTEST LAPS</span>
              <span className="title-line purple"></span>
            </h2>
          </div>

          <div className="fastest-laps-container">
            {fastestLaps.map((lap, index) => {
              const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : '';
              return (
                <div key={index} className="fastest-lap-card">
                  <div className="lap-header">
                    <div className="lap-rank-badge">
                      {medal && <span className="lap-medal">{medal}</span>}
                      <span className="lap-rank">#{index + 1}</span>
                    </div>
                  </div>
                  <div className="lap-driver-info">
                    <div className="lap-driver-name">
                      {lap.Driver.givenName} {lap.Driver.familyName}
                    </div>
                    <div className="lap-team">{lap.Constructor.name}</div>
                  </div>
                  {lap.FastestLap && (
                    <div className="lap-stats">
                      <div className="lap-stat">
                        <span className="lap-stat-label">⏱️ TIME</span>
                        <span className="lap-stat-value">{lap.FastestLap.Time.time}</span>
                      </div>
                      {lap.FastestLap.AverageSpeed && (
                        <div className="lap-stat">
                          <span className="lap-stat-label">⚡ SPEED</span>
                          <span className="lap-stat-value">{lap.FastestLap.AverageSpeed.speed} {lap.FastestLap.AverageSpeed.units}</span>
                        </div>
                      )}
                      <div className="lap-stat">
                        <span className="lap-stat-label">🏁 LAP</span>
                        <span className="lap-stat-value">{lap.FastestLap.lap}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Pit Stops Section */}
      {pitStopStats && (
        <section className="pitstops-section-pro">
          <div className="section-title-container" style={{ position: 'relative', zIndex: 1 }}>
            <h2 className="section-title-pro gold">
              <span className="title-icon">🔧</span>
              <span className="title-text">PIT STOP ANALYTICS</span>
              <span className="title-line gold"></span>
            </h2>
          </div>

          <div className="pitstops-grid">
            <div className="pitstop-card fastest-stop">
              <div className="pitstop-header">
                <div className="pitstop-rank">#1</div>
                <div className="pitstop-lap">LAP {pitStopStats.fastestStop.lap}</div>
              </div>
              <div className="pitstop-driver">Fastest Stop</div>
              <div className="pitstop-duration">
                <div className="duration-label">Duration</div>
                <div className="duration-value">{pitStopStats.fastestStop.duration}s</div>
              </div>
            </div>

            <div className="pitstop-card">
              <div className="pitstop-header">
                <div className="pitstop-rank">📊</div>
              </div>
              <div className="pitstop-driver">Average Stop</div>
              <div className="pitstop-duration">
                <div className="duration-label">Duration</div>
                <div className="duration-value">{pitStopStats.avgDuration}s</div>
              </div>
            </div>

            <div className="pitstop-card">
              <div className="pitstop-header">
                <div className="pitstop-rank">🔢</div>
              </div>
              <div className="pitstop-driver">Total Pit Stops</div>
              <div className="pitstop-duration">
                <div className="duration-label">Count</div>
                <div className="duration-value">{pitStopStats.totalStops}</div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default RaceResults;
