import React, { useEffect, useMemo, useState } from 'react';
import './Common.css';

interface Driver {
  name: string;
  code: string;
  number: string;
  team: string;
  image: string;
  fallbackImage?: string;
  teamColor: string;
}

interface DriverStats {
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  points: number;
}

const getTeamColor = (code: string): string => {
  const colors: { [key: string]: string } = {
    'VER': '#3671C6', 'PER': '#3671C6',
    'HAM': '#27F4D2', 'RUS': '#27F4D2',
    'LEC': '#E8002D', 'SAI': '#E8002D',
    'NOR': '#FF8000', 'PIA': '#FF8000',
    'ALO': '#229971', 'STR': '#229971',
  };
  return colors[code] || '#E10600';
};

const generateDemoStats = (seed: string): DriverStats => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const rnd = (min: number, max: number) => min + (hash % (max - min + 1));
  return {
    wins: rnd(0, 20),
    podiums: rnd(5, 60),
    poles: rnd(0, 25),
    fastestLaps: rnd(0, 20),
    points: rnd(50, 450)
  };
};

const Comparison: React.FC = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);

  // Selection flow
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [left, setLeft] = useState<Driver | null>(null);
  const [right, setRight] = useState<Driver | null>(null);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    const loadDrivers = async () => {
      try {
        setLoading(true);
        const urls = [
          'https://api.jolpi.ca/ergast/f1/2024/drivers.json',
          'https://ergast.com/api/f1/2024/drivers.json'
        ];
        for (const url of urls) {
          try {
            const res = await fetch(url);
            if (!res.ok) continue;
            const data = await res.json();
            const list = data?.MRData?.DriverTable?.Drivers || [];
            if (list.length) {
              const localPhotoMap: { [key: string]: string } = {
                'max_verstappen': `${process.env.PUBLIC_URL}/assets/player1.png`,
                'lewis_hamilton': `${process.env.PUBLIC_URL}/assets/player2.jpg`,
                'lando_norris': `${process.env.PUBLIC_URL}/assets/player3.jpg`,
                'charles_leclerc': `${process.env.PUBLIC_URL}/assets/player4.jpg`,
                'oscar_piastri': `${process.env.PUBLIC_URL}/assets/player5.jpg`,
                'perez': `${process.env.PUBLIC_URL}/assets/Sergio Pérez.png`,
                'sainz': `${process.env.PUBLIC_URL}/assets/carlos sainz.png`,
                'russell': `${process.env.PUBLIC_URL}/assets/George Russell.png`,
                'alonso': `${process.env.PUBLIC_URL}/assets/fernando alonso.png`
              };
              const currentYear = new Date().getFullYear();
              const mapped: Driver[] = list.map((d: any) => {
                const driverId: string = d.driverId;
                const image = localPhotoMap[driverId]
                  || `https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/${currentYear}Drivers/${driverId}.png.transform/1col/image.png`;
                const fallbackImage = `https://ui-avatars.com/api/?name=${d.givenName}+${d.familyName}&size=200&background=e10600&color=fff&bold=true&font-size=0.35`;
                return {
                  name: `${d.givenName} ${d.familyName}`,
                  code: d.code || d.familyName?.slice(0, 3)?.toUpperCase() || 'DRV',
                  number: d.permanentNumber || '0',
                  team: 'Team TBD',
                  image,
                  fallbackImage,
                  teamColor: getTeamColor(d.code)
                };
              });
              setDrivers(mapped);
              break;
            }
          } catch (e) {}
        }
      } finally {
        setLoading(false);
      }
    };
    loadDrivers();
  }, []);

  const leftStats = useMemo(() => (left ? generateDemoStats(left.code + left.number) : null), [left]);
  const rightStats = useMemo(() => (right ? generateDemoStats(right.code + right.number) : null), [right]);

  const handleCardSelect = (code: string) => {
    setShowResults(false);
    setLeft(null);
    setRight(null);
    setSelectedCodes((prev) => {
      const exists = prev.includes(code);
      if (exists) return prev.filter((c) => c !== code);
      if (prev.length >= 2) return [prev[1], code];
      return [...prev, code];
    });
  };

  const canCompare = selectedCodes.length === 2;
  const doCompare = () => {
    if (!canCompare) return;
    const [a, b] = selectedCodes;
    const A = drivers.find((d) => d.code === a) || null;
    const B = drivers.find((d) => d.code === b) || null;
    setLeft(A);
    setRight(B);
    setShowResults(true);
  };

  const clearSelection = () => {
    setSelectedCodes([]);
    setLeft(null);
    setRight(null);
    setShowResults(false);
  };

  const swapSelection = () => {
    if (!canCompare) return;
    setSelectedCodes(([a, b]) => [b, a]);
    // also swap displayed if already showing
    if (left && right) {
      setLeft(right);
      setRight(left);
    }
  };

  const StatRow: React.FC<{ label: string; a?: number; b?: number; accent?: string; }> = ({ label, a, b, accent = 'var(--primary-red)' }) => {
    const aWin = a !== undefined && b !== undefined && a > b;
    const bWin = a !== undefined && b !== undefined && b > a;
    const max = Math.max(a || 0, b || 0, 1);
    const aPct = Math.round(((a || 0) / max) * 100);
    const bPct = Math.round(((b || 0) / max) * 100);
    return (
      <div style={{ padding: '0.8rem 1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 6 }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: 1 }}>{label}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'center' }}>
          <div>
            <div style={{
              height: 10,
              background: 'rgba(255,255,255,0.08)',
              borderRadius: 999,
              overflow: 'hidden',
              position: 'relative',
              boxShadow: aWin ? `0 0 12px ${accent}66` : 'none'
            }}>
              <div style={{ width: `${aPct}%`, height: '100%', background: aWin ? `linear-gradient(90deg, ${accent}, #c40000)` : 'rgba(255,255,255,0.2)' }}></div>
              {aWin && (
                <div style={{ position: 'absolute', top: -18, right: -2, fontSize: 16 }}>👑</div>
              )}
            </div>
            <div style={{ marginTop: 6, color: aWin ? accent : 'rgba(255,255,255,0.85)', fontWeight: 900 }}>{a ?? '-'}</div>
          </div>
          <div>
            <div style={{
              height: 10,
              background: 'rgba(255,255,255,0.08)',
              borderRadius: 999,
              overflow: 'hidden',
              position: 'relative',
              boxShadow: bWin ? `0 0 12px ${accent}66` : 'none'
            }}>
              <div style={{ width: `${bPct}%`, height: '100%', background: bWin ? `linear-gradient(90deg, ${accent}, #c40000)` : 'rgba(255,255,255,0.2)' }}></div>
              {bWin && (
                <div style={{ position: 'absolute', top: -18, right: -2, fontSize: 16 }}>👑</div>
              )}
            </div>
            <div style={{ marginTop: 6, color: bWin ? accent : 'rgba(255,255,255,0.85)', fontWeight: 900 }}>{b ?? '-'}</div>
          </div>
        </div>
      </div>
    );
  };

  const overallWinner = useMemo(() => {
    if (!leftStats || !rightStats) return null;
    const pairs: Array<[number, number]> = [
      [leftStats.wins, rightStats.wins],
      [leftStats.podiums, rightStats.podiums],
      [leftStats.poles, rightStats.poles],
      [leftStats.fastestLaps, rightStats.fastestLaps],
      [leftStats.points, rightStats.points]
    ];
    let a = 0, b = 0;
    for (const [x, y] of pairs) { if (x > y) a++; else if (y > x) b++; }
    return a === b ? 'tie' : a > b ? 'left' : 'right';
  }, [leftStats, rightStats]);

  return (
    <div className="page-container">
      <section className="page-hero">
        <div className="hero-background"><div className="hero-grid"></div></div>
        <div className="hero-content">
          <div className="animated-badge"><span className="badge-icon">⚔️</span><span>HEAD TO HEAD</span></div>
          <h1 className="hero-title">DRIVER COMPARISON</h1>
          <p className="hero-subtitle">Pick two drivers, then press Compare</p>
        </div>
      </section>

      <section className="content-section" style={{ padding: '2rem 5%' }}>
        {/* Selection controls */}
        <div style={{ maxWidth: 1200, margin: '0 auto 1rem auto', display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
          <button
            onClick={swapSelection}
            disabled={!canCompare}
            style={{
              padding: '0.7rem 1rem',
              background: canCompare ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff',
              borderRadius: 10,
              cursor: canCompare ? 'pointer' : 'not-allowed'
            }}
          >Swap</button>
          <button
            onClick={clearSelection}
            style={{
              padding: '0.7rem 1rem',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff',
              borderRadius: 10
            }}
          >Clear</button>
          <button
            onClick={doCompare}
            disabled={!canCompare}
            style={{
              padding: '0.7rem 1.2rem',
              background: canCompare ? 'var(--primary-red)' : 'rgba(225,6,0,0.5)',
              border: '1px solid var(--primary-red)',
              color: canCompare ? '#000' : '#fff',
              fontWeight: 900,
              borderRadius: 10,
              textTransform: 'uppercase',
              letterSpacing: 1,
              boxShadow: canCompare ? '0 8px 20px rgba(225,6,0,0.4)' : 'none',
              cursor: canCompare ? 'pointer' : 'not-allowed'
            }}
          >Compare</button>
        </div>

        {/* Driver Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>⏳</div>
            <div style={{ color: 'rgba(255,255,255,0.7)' }}>Loading drivers...</div>
          </div>
        ) : (
          <div style={{
            maxWidth: 1200,
            margin: '0 auto 2rem auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem'
          }}>
            {drivers.slice(0, 16).map((d) => {
              const selectedIndex = selectedCodes.indexOf(d.code);
              const isSelected = selectedIndex !== -1;
              return (
                <div
                  key={d.code}
                  onClick={() => handleCardSelect(d.code)}
                  style={{
                    border: isSelected ? '2px solid var(--primary-red)' : '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 16,
                    background: isSelected ? 'linear-gradient(135deg, rgba(225,6,0,0.15), rgba(0,0,0,0.5))' : 'rgba(0,0,0,0.4)',
                    padding: '1rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    position: 'relative',
                    boxShadow: isSelected ? '0 8px 24px rgba(225,6,0,0.35)' : 'none'
                  }}
                >
                  {isSelected && (
                    <div style={{ position: 'absolute', top: 8, right: 8, background: 'var(--primary-red)', color: '#000', borderRadius: 8, padding: '0.2rem 0.5rem', fontWeight: 900 }}>
                      {selectedIndex === 0 ? 'A' : 'B'}
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr auto', gap: '0.8rem', alignItems: 'center' }}>
                    <div style={{ width: 60, height: 60, borderRadius: '50%', overflow: 'hidden', border: '3px solid rgba(255,255,255,0.3)' }}>
                      <img
                        src={d.image}
                        alt={d.name}
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          if (d.fallbackImage && target.src !== d.fallbackImage) target.src = d.fallbackImage;
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                      />
                    </div>
                    <div>
                      <div style={{ color: '#fff', fontWeight: 900 }}>{d.name}</div>
                      <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>#{d.number}</div>
                    </div>
                    <div>
                      <span style={{ padding: '0.25rem 0.5rem', borderRadius: 8, background: d.teamColor, color: '#000', fontWeight: 900 }}>{d.code}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Results */}
        {showResults && left && right && leftStats && rightStats && (
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              {[{ who: 'left', d: left, s: leftStats }, { who: 'right', d: right, s: rightStats }].map(({ d, s }, idx) => (
                <div key={idx} style={{
                  background: 'linear-gradient(135deg, rgba(225,6,0,0.08), rgba(0,0,0,0.5))',
                  border: '2px solid rgba(225,6,0,0.3)',
                  borderRadius: 20,
                  overflow: 'hidden'
                }}>
                  <div style={{ background: `linear-gradient(135deg, ${d.teamColor}, ${d.teamColor})`, padding: '1.2rem', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, height: 6, width: '100%', background: d.teamColor }} />
                    <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr auto', gap: '0.8rem', alignItems: 'center' }}>
                      <div style={{ width: 70, height: 70, borderRadius: '50%', overflow: 'hidden', border: '4px solid rgba(255,255,255,0.4)' }}>
                        <img src={d.image} alt={d.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
                      </div>
                      <div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#fff' }}>{d.name}</div>
                        <div style={{ color: 'rgba(255,255,255,0.9)', fontWeight: 800 }}>#{d.number}</div>
                      </div>
                      <div><span style={{ padding: '0.3rem 0.6rem', borderRadius: 8, background: '#00000088', color: '#fff', fontWeight: 900 }}>{d.code}</span></div>
                    </div>
                  </div>

                  <div>
                    <StatRow label="Wins" a={left === d ? leftStats?.wins : rightStats?.wins} b={left === d ? rightStats?.wins : leftStats?.wins} />
                    <StatRow label="Podiums" a={left === d ? leftStats?.podiums : rightStats?.podiums} b={left === d ? rightStats?.podiums : leftStats?.podiums} />
                    <StatRow label="Poles" a={left === d ? leftStats?.poles : rightStats?.poles} b={left === d ? rightStats?.poles : leftStats?.poles} />
                    <StatRow label="Fastest Laps" a={left === d ? leftStats?.fastestLaps : rightStats?.fastestLaps} b={left === d ? rightStats?.fastestLaps : leftStats?.fastestLaps} />
                    <StatRow label="Points" a={left === d ? leftStats?.points : rightStats?.points} b={left === d ? rightStats?.points : leftStats?.points} />
                  </div>
                </div>
              ))}
            </div>

            {/* Overall winner banner */}
            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              {overallWinner === 'tie' ? (
                <div style={{
                  display: 'inline-block',
                  padding: '0.8rem 1.2rem',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#fff',
                  fontWeight: 900
                }}>It\'s a tie!</div>
              ) : overallWinner === 'left' ? (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '0.8rem 1.2rem',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, var(--primary-red), #c40000)',
                  color: '#000',
                  fontWeight: 900,
                  boxShadow: '0 8px 24px rgba(225,6,0,0.35)'
                }}>👑 {left?.name} is ahead overall</div>
              ) : (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '0.8rem 1.2rem',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, var(--primary-red), #c40000)',
                  color: '#000',
                  fontWeight: 900,
                  boxShadow: '0 8px 24px rgba(225,6,0,0.35)'
                }}>👑 {right?.name} is ahead overall</div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Comparison;

