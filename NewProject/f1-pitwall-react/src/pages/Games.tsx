import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

interface GameStats {
  raceGame: {
    highScore: number;
    gamesPlayed: number;
    totalScore: number;
  };
  memoryGame: {
    highScore: number;
    gamesPlayed: number;
    bestMoves: number;
    totalScore: number;
  };
  quizGame: {
    highScore: number;
    gamesPlayed: number;
    totalScore: number;
  };
}

const Games: React.FC = () => {
  const { user } = useAuth();
  const [selectedGame, setSelectedGame] = useState<'race' | 'memory' | 'quiz' | null>(null);

  // Game 1: F1 Race Prediction Game
  const [raceGameScore, setRaceGameScore] = useState(0);
  const [raceGameRound, setRaceGameRound] = useState(1);
  const [raceGameOptions, setRaceGameOptions] = useState<string[]>([]);
  const [raceGameCorrect, setRaceGameCorrect] = useState<string>('');
  const [raceGameSelected, setRaceGameSelected] = useState<string | null>(null);
  const [raceGameFeedback, setRaceGameFeedback] = useState<string>('');
  const [raceGameQuestion, setRaceGameQuestion] = useState<string>('');

  // Game 2: F1 Memory Card Game
  const [memoryCards, setMemoryCards] = useState<Array<{ id: number; driver: string; flipped: boolean; matched: boolean }>>([]);
  const [memoryFlipped, setMemoryFlipped] = useState<number[]>([]);
  const [memoryScore, setMemoryScore] = useState(0);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryGameOver, setMemoryGameOver] = useState(false);

  // Game 3: F1 Speed Quiz
  const [quizScore, setQuizScore] = useState(0);
  const [quizRound, setQuizRound] = useState(1);
  const [quizQuestion, setQuizQuestion] = useState<{ question: string; options: string[]; correct: number; explanation: string } | null>(null);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string>('');

  // Game statistics saved to localStorage
  const [gameStats, setGameStats] = useState<GameStats>(() => {
    const userId = user?.email || 'guest';
    const saved = localStorage.getItem(`gameStats_${userId}`);
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      raceGame: { highScore: 0, gamesPlayed: 0, totalScore: 0 },
      memoryGame: { highScore: 0, gamesPlayed: 0, bestMoves: Infinity, totalScore: 0 },
      quizGame: { highScore: 0, gamesPlayed: 0, totalScore: 0 }
    };
  });

  // Save game stats to localStorage whenever they change
  useEffect(() => {
    const userId = user?.email || 'guest';
    localStorage.setItem(`gameStats_${userId}`, JSON.stringify(gameStats));
  }, [gameStats, user]);

  // Load game stats on mount
  useEffect(() => {
    const userId = user?.email || 'guest';
    const saved = localStorage.getItem(`gameStats_${userId}`);
    if (saved) {
      setGameStats(JSON.parse(saved));
    }
  }, [user]);

  const saveGameStats = (gameType: 'raceGame' | 'memoryGame' | 'quizGame', updates: Partial<GameStats['raceGame'] | GameStats['memoryGame'] | GameStats['quizGame']>) => {
    setGameStats(prev => ({
      ...prev,
      [gameType]: {
        ...prev[gameType],
        ...updates
      }
    }));
  };

  const f1Drivers = [
    'Max Verstappen', 'Lewis Hamilton', 'Charles Leclerc', 'Lando Norris',
    'Sergio Perez', 'Carlos Sainz', 'George Russell', 'Fernando Alonso',
    'Oscar Piastri', 'Pierre Gasly', 'Esteban Ocon', 'Valtteri Bottas'
  ];

  const raceLocations = [
    'Monaco', 'Silverstone', 'Spa-Francorchamps', 'Monza', 'Suzuka',
    'Circuit of the Americas', 'Interlagos', 'Abu Dhabi', 'Bahrain',
    'Saudi Arabia', 'Australia', 'Qatar'
  ];

  const f1Questions = [
    { question: "Which F1 Circuit is Famous for 'Eau Rouge'?", correct: 'Spa-Francorchamps', category: 'Circuit' },
    { question: "Which circuit hosts the Monaco Grand Prix?", correct: 'Monaco', category: 'Circuit' },
    { question: "Which circuit is known as the 'Temple of Speed'?", correct: 'Monza', category: 'Circuit' },
    { question: "Which circuit is the longest in F1 calendar?", correct: 'Spa-Francorchamps', category: 'Circuit' },
    { question: "Which circuit has the most turns (18 corners)?", correct: 'Suzuka', category: 'Circuit' },
    { question: "Which circuit is famous for 'Copse' corner?", correct: 'Silverstone', category: 'Circuit' },
    { question: "Which circuit hosts the British Grand Prix?", correct: 'Silverstone', category: 'Circuit' },
    { question: "Which circuit hosts the Japanese Grand Prix?", correct: 'Suzuka', category: 'Circuit' },
    { question: "Which circuit hosts the Brazilian Grand Prix?", correct: 'Interlagos', category: 'Circuit' },
    { question: "Which circuit hosts the US Grand Prix?", correct: 'Circuit of the Americas', category: 'Circuit' }
  ];

  // Initialize Race Prediction Game
  const startRaceGame = () => {
    setSelectedGame('race');
    setRaceGameScore(0);
    setRaceGameRound(1);
    setRaceGameSelected(null);
    setRaceGameFeedback('');
    generateRaceQuestion();
    // Update games played
    saveGameStats('raceGame', { gamesPlayed: gameStats.raceGame.gamesPlayed + 1 });
  };

  const generateRaceQuestion = () => {
    // Pick a random question
    const questionData = f1Questions[Math.floor(Math.random() * f1Questions.length)];
    const correctLocation = questionData.correct;
    
    const wrongLocations = raceLocations
      .filter(loc => loc !== correctLocation)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    const options = [correctLocation, ...wrongLocations].sort(() => Math.random() - 0.5);
    setRaceGameOptions(options);
    setRaceGameCorrect(correctLocation);
    setRaceGameQuestion(questionData.question);
  };

  const handleRaceAnswer = (selected: string) => {
    if (raceGameSelected) return; // Already answered
    
    setRaceGameSelected(selected);
    
    if (selected === raceGameCorrect) {
      setRaceGameScore(prev => {
        const newScore = prev + 100;
        // Save high score and total score - use functional update to get latest stats
        setGameStats(currentStats => {
          const newTotalScore = currentStats.raceGame.totalScore + 100;
          const newHighScore = Math.max(currentStats.raceGame.highScore, newScore);
          return {
            ...currentStats,
            raceGame: {
              ...currentStats.raceGame,
              highScore: newHighScore,
              totalScore: newTotalScore
            }
          };
        });
        return newScore;
      });
      setRaceGameFeedback('✅ Correct! +100 points');
      
      setTimeout(() => {
        setRaceGameRound(prev => prev + 1);
        setRaceGameSelected(null);
        setRaceGameFeedback('');
        generateRaceQuestion();
      }, 1500);
    } else {
      setRaceGameFeedback(`❌ Wrong! Correct answer: ${raceGameCorrect}`);
      
      setTimeout(() => {
        setRaceGameRound(prev => prev + 1);
        setRaceGameSelected(null);
        setRaceGameFeedback('');
        generateRaceQuestion();
      }, 2000);
    }
  };

  // Initialize Memory Card Game
  const startMemoryGame = () => {
    setSelectedGame('memory');
    setMemoryScore(0);
    setMemoryMoves(0);
    setMemoryGameOver(false);
    setMemoryFlipped([]);
    
    // Create pairs of driver cards - reduced to 6 drivers = 12 cards
    const driverPairs = f1Drivers.slice(0, 6); // Use 6 drivers = 12 cards for better UI
    const cards: Array<{ id: number; driver: string; flipped: boolean; matched: boolean }> = [];
    
    driverPairs.forEach((driver, index) => {
      cards.push({ id: index * 2, driver, flipped: false, matched: false });
      cards.push({ id: index * 2 + 1, driver, flipped: false, matched: false });
    });
    
    // Shuffle cards
    const shuffled = cards.sort(() => Math.random() - 0.5);
    setMemoryCards(shuffled);
    // Update games played
    saveGameStats('memoryGame', { gamesPlayed: gameStats.memoryGame.gamesPlayed + 1 });
  };

  // Quiz questions
  const f1QuizQuestions = [
    {
      question: "Who has the most F1 World Championships?",
      options: ["Lewis Hamilton", "Michael Schumacher", "Ayrton Senna", "Sebastian Vettel"],
      correct: 1,
      explanation: "Michael Schumacher won 7 World Championships (1994-1995, 2000-2004)."
    },
    {
      question: "Which team has won the most Constructors' Championships?",
      options: ["Ferrari", "Mercedes", "Red Bull", "McLaren"],
      correct: 0,
      explanation: "Ferrari has won 16 Constructors' Championships, the most in F1 history."
    },
    {
      question: "What is the maximum speed an F1 car can reach?",
      options: ["250 km/h", "300 km/h", "350 km/h", "375+ km/h"],
      correct: 3,
      explanation: "F1 cars can exceed 375 km/h (233 mph) on long straights, with record speeds over 380 km/h."
    },
    {
      question: "How many races are in the 2024 F1 season?",
      options: ["20", "22", "24", "26"],
      correct: 2,
      explanation: "The 2024 F1 season has 24 races, the longest season in F1 history."
    },
    {
      question: "Who won the 2023 F1 World Championship?",
      options: ["Lewis Hamilton", "Max Verstappen", "Charles Leclerc", "Lando Norris"],
      correct: 1,
      explanation: "Max Verstappen won his third consecutive World Championship in 2023."
    },
    {
      question: "What does DRS stand for in F1?",
      options: ["Drag Reduction System", "Driver Racing Speed", "Downforce Racing System", "Dynamic Race Strategy"],
      correct: 0,
      explanation: "DRS (Drag Reduction System) reduces aerodynamic drag to help overtaking."
    },
    {
      question: "Which circuit has the most F1 races held?",
      options: ["Monaco", "Silverstone", "Monza", "Spa-Francorchamps"],
      correct: 2,
      explanation: "Monza has hosted the most F1 races (over 70) since the first championship in 1950."
    },
    {
      question: "How many teams are in the 2024 F1 grid?",
      options: ["8", "10", "12", "14"],
      correct: 1,
      explanation: "There are 10 teams (20 drivers) competing in the 2024 F1 season."
    }
  ];

  // Initialize F1 Quiz Game
  const startQuizGame = () => {
    setSelectedGame('quiz');
    setQuizScore(0);
    setQuizRound(1);
    setQuizSelected(null);
    setQuizFeedback('');
    generateQuizQuestion();
    // Update games played
    saveGameStats('quizGame', { gamesPlayed: gameStats.quizGame.gamesPlayed + 1 });
  };

  const generateQuizQuestion = () => {
    const question = f1QuizQuestions[Math.floor(Math.random() * f1QuizQuestions.length)];
    setQuizQuestion(question);
  };

  const handleQuizAnswer = (selectedIndex: number) => {
    if (quizSelected !== null || !quizQuestion) return;
    
    setQuizSelected(selectedIndex);
    
    if (selectedIndex === quizQuestion.correct) {
      setQuizScore(prev => {
        const newScore = prev + 150;
        // Save high score and total score - use functional update
        setGameStats(currentStats => {
          const newTotalScore = currentStats.quizGame.totalScore + 150;
          const newHighScore = Math.max(currentStats.quizGame.highScore, newScore);
          return {
            ...currentStats,
            quizGame: {
              ...currentStats.quizGame,
              highScore: newHighScore,
              totalScore: newTotalScore
            }
          };
        });
        return newScore;
      });
      setQuizFeedback('✅ Correct! +150 points');
      
      setTimeout(() => {
        if (quizRound < 10) {
          setQuizRound(prev => prev + 1);
          setQuizSelected(null);
          setQuizFeedback('');
          generateQuizQuestion();
        } else {
          // Game complete - save final stats
          setQuizScore(current => {
            setGameStats(stats => {
              const finalHighScore = Math.max(stats.quizGame.highScore, current);
              return {
                ...stats,
                quizGame: {
                  ...stats.quizGame,
                  highScore: finalHighScore
                }
              };
            });
            return current;
          });
        }
      }, 2000);
    } else {
      setQuizFeedback(`❌ Wrong! ${quizQuestion.explanation}`);
      
      setTimeout(() => {
        if (quizRound < 10) {
          setQuizRound(prev => prev + 1);
          setQuizSelected(null);
          setQuizFeedback('');
          generateQuizQuestion();
        } else {
          // Game complete - save final stats
          setQuizScore(current => {
            setGameStats(stats => {
              const finalHighScore = Math.max(stats.quizGame.highScore, current);
              return {
                ...stats,
                quizGame: {
                  ...stats.quizGame,
                  highScore: finalHighScore
                }
              };
            });
            return current;
          });
        }
      }, 3000);
    }
  };

  const handleMemoryCardClick = (index: number) => {
    const card = memoryCards[index];
    
    // Don't flip if already flipped, matched, or two cards already flipped
    if (card.flipped || card.matched || memoryFlipped.length === 2) return;
    
    const newCards = [...memoryCards];
    newCards[index].flipped = true;
    setMemoryCards(newCards);
    
    const newFlipped = [...memoryFlipped, index];
    setMemoryFlipped(newFlipped);
    
    // Check if two cards are flipped
    if (newFlipped.length === 2) {
      setMemoryMoves(prev => prev + 1);
      
      const [firstIndex, secondIndex] = newFlipped;
      const firstCard = newCards[firstIndex];
      const secondCard = newCards[secondIndex];
      
      if (firstCard.driver === secondCard.driver) {
        // Match found!
        setTimeout(() => {
          setMemoryCards(prevCards => {
            const updated = [...prevCards];
            updated[firstIndex].matched = true;
            updated[secondIndex].matched = true;
            
            // Check if game is over and save stats
            if (updated.every(c => c.matched)) {
              setMemoryGameOver(true);
              // Calculate final stats
              const finalScore = memoryScore + 50;
              const finalMoves = memoryMoves + 1;
              
              // Save stats when game completes
              setGameStats(currentStats => {
                const newHighScore = Math.max(currentStats.memoryGame.highScore, finalScore);
                const newBestMoves = Math.min(
                  currentStats.memoryGame.bestMoves === Infinity ? finalMoves : currentStats.memoryGame.bestMoves,
                  finalMoves
                );
                const newTotalScore = currentStats.memoryGame.totalScore + finalScore;
                
                return {
                  ...currentStats,
                  memoryGame: {
                    ...currentStats.memoryGame,
                    highScore: newHighScore,
                    bestMoves: newBestMoves,
                    totalScore: newTotalScore
                  }
                };
              });
            } else {
              // Game not complete yet, just update total score
              setGameStats(currentStats => ({
                ...currentStats,
                memoryGame: {
                  ...currentStats.memoryGame,
                  totalScore: currentStats.memoryGame.totalScore + 50
                }
              }));
            }
            
            return updated;
          });
          setMemoryScore(prev => prev + 50);
          setMemoryFlipped([]);
        }, 500);
      } else {
        // No match - flip back
        setTimeout(() => {
          setMemoryCards(prevCards => {
            const updated = [...prevCards];
            updated[firstIndex].flipped = false;
            updated[secondIndex].flipped = false;
            return updated;
          });
          setMemoryFlipped([]);
        }, 1000);
      }
    }
  };

  return (
    <main>
      {/* Hero Section */}
      <section className="hero" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #1a0505 100%)' }}>
        <div className="hero-content" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div className="hero-badge" style={{
            display: 'inline-block',
            padding: '0.8rem 2rem',
            background: 'rgba(225, 6, 0, 0.1)',
            border: '2px solid var(--primary-red)',
            borderRadius: '50px',
            marginBottom: '2rem',
            fontSize: '1.2rem',
            color: 'var(--primary-red)',
            fontWeight: '700'
          }}>
            🎮 F1 GAMES ARENA
          </div>
          <h1 className="hero-title" style={{
            fontSize: '3.5rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--white)',
            marginBottom: '1rem',
            textTransform: 'uppercase',
            letterSpacing: '3px'
          }}>
            Play & Win
          </h1>
          <p style={{ fontSize: '1.3rem', color: 'rgba(255, 255, 255, 0.7)' }}>
            Challenge yourself with F1-themed games
          </p>
        </div>
      </section>

      {/* Games Selection */}
      {!selectedGame && (
        <section style={{ padding: '4rem 5%', background: 'rgba(0, 0, 0, 0.5)' }}>
          <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
            {/* Statistics Panel */}
            {(gameStats.raceGame.gamesPlayed > 0 || gameStats.memoryGame.gamesPlayed > 0 || gameStats.quizGame.gamesPlayed > 0) && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.1), rgba(0, 0, 0, 0.4))',
                border: '2px solid var(--primary-red)',
                borderRadius: '20px',
                padding: '2rem',
                marginBottom: '3rem',
                maxWidth: '1000px',
                margin: '0 auto 3rem auto'
              }}>
                <h3 style={{
                  fontSize: '1.5rem',
                  color: 'var(--primary-red)',
                  marginBottom: '1.5rem',
                  textAlign: 'center',
                  fontFamily: 'var(--font-display)'
                }}>
                  📊 Your Game Statistics
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '1.5rem'
                }}>
                  {/* Race Game Stats */}
                  <div style={{
                    background: 'rgba(225, 6, 0, 0.1)',
                    borderRadius: '15px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🏁</div>
                    <div style={{ color: 'var(--white)', fontSize: '0.9rem', marginBottom: '0.5rem', opacity: 0.8 }}>
                      Race Prediction
                    </div>
                    <div style={{ color: '#ffd700', fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.3rem' }}>
                      High: {gameStats.raceGame.highScore}
                    </div>
                    <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>
                      Played: {gameStats.raceGame.gamesPlayed} games
                    </div>
                  </div>

                  {/* Memory Game Stats */}
                  <div style={{
                    background: 'rgba(106, 17, 203, 0.1)',
                    borderRadius: '15px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🧠</div>
                    <div style={{ color: 'var(--white)', fontSize: '0.9rem', marginBottom: '0.5rem', opacity: 0.8 }}>
                      Driver Memory
                    </div>
                    <div style={{ color: '#ffd700', fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.3rem' }}>
                      High: {gameStats.memoryGame.highScore}
                    </div>
                    <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>
                      Best: {gameStats.memoryGame.bestMoves === Infinity ? 'N/A' : gameStats.memoryGame.bestMoves} moves
                    </div>
                  </div>

                  {/* Quiz Game Stats */}
                  <div style={{
                    background: 'rgba(255, 193, 7, 0.1)',
                    borderRadius: '15px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚡</div>
                    <div style={{ color: 'var(--white)', fontSize: '0.9rem', marginBottom: '0.5rem', opacity: 0.8 }}>
                      F1 Speed Quiz
                    </div>
                    <div style={{ color: '#ffd700', fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.3rem' }}>
                      High: {gameStats.quizGame.highScore}
                    </div>
                    <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>
                      Played: {gameStats.quizGame.gamesPlayed} games
                    </div>
                  </div>
                </div>
              </div>
            )}

            <h2 style={{
              fontSize: '2.5rem',
              color: 'var(--white)',
              marginBottom: '3rem',
              textAlign: 'center',
              fontFamily: 'var(--font-display)'
            }}>
              Choose Your Game
            </h2>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '2rem',
              maxWidth: '1400px',
              margin: '0 auto'
            }}>
              {/* Game 1: Race Prediction */}
              <div
                onClick={startRaceGame}
                style={{
                  background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.1), rgba(0, 0, 0, 0.4))',
                  border: '3px solid var(--primary-red)',
                  borderRadius: '25px',
                  padding: '3rem',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textAlign: 'center'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-10px)';
                  e.currentTarget.style.boxShadow = '0 20px 60px rgba(225, 6, 0, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ fontSize: '5rem', marginBottom: '1.5rem' }}>🏁</div>
                <h3 style={{
                  fontSize: '2rem',
                  color: 'var(--primary-red)',
                  marginBottom: '1rem',
                  fontFamily: 'var(--font-display)'
                }}>
                  Race Prediction
                </h3>
                <p style={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '1.1rem',
                  marginBottom: '1.5rem',
                  lineHeight: '1.6'
                }}>
                  Test your F1 knowledge! Guess which circuit is correct and earn points.
                </p>
                <div style={{
                  background: 'rgba(225, 6, 0, 0.2)',
                  borderRadius: '15px',
                  padding: '1rem',
                  marginTop: '1.5rem'
                }}>
                  <div style={{ color: 'var(--primary-red)', fontWeight: '700', marginBottom: '0.5rem' }}>
                    How to Play
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.9rem' }}>
                    • Answer 10 questions<br/>
                    • +100 points for correct<br/>
                    • Test your F1 knowledge!
                  </div>
                </div>
              </div>

              {/* Game 2: Memory Cards */}
              <div
                onClick={startMemoryGame}
                style={{
                  background: 'linear-gradient(135deg, rgba(106, 17, 203, 0.1), rgba(0, 0, 0, 0.4))',
                  border: '3px solid #6a11cb',
                  borderRadius: '25px',
                  padding: '3rem',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textAlign: 'center'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-10px)';
                  e.currentTarget.style.boxShadow = '0 20px 60px rgba(106, 17, 203, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ fontSize: '5rem', marginBottom: '1.5rem' }}>🧠</div>
                <h3 style={{
                  fontSize: '2rem',
                  color: '#6a11cb',
                  marginBottom: '1rem',
                  fontFamily: 'var(--font-display)'
                }}>
                  Driver Memory
                </h3>
                <p style={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '1.1rem',
                  marginBottom: '1.5rem',
                  lineHeight: '1.6'
                }}>
                  Match F1 driver cards! Test your memory and match all pairs.
                </p>
                <div style={{
                  background: 'rgba(106, 17, 203, 0.2)',
                  borderRadius: '15px',
                  padding: '1rem',
                  marginTop: '1.5rem'
                }}>
                  <div style={{ color: '#6a11cb', fontWeight: '700', marginBottom: '0.5rem' }}>
                    How to Play
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.9rem' }}>
                    • Find matching driver pairs<br/>
                    • +50 points per match<br/>
                    • Complete all 6 pairs!
                  </div>
                </div>
              </div>

              {/* Game 3: F1 Speed Quiz */}
              <div
                onClick={startQuizGame}
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 193, 7, 0.1), rgba(0, 0, 0, 0.4))',
                  border: '3px solid #ffc107',
                  borderRadius: '25px',
                  padding: '3rem',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textAlign: 'center'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-10px)';
                  e.currentTarget.style.boxShadow = '0 20px 60px rgba(255, 193, 7, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ fontSize: '5rem', marginBottom: '1.5rem' }}>⚡</div>
                <h3 style={{
                  fontSize: '2rem',
                  color: '#ffc107',
                  marginBottom: '1rem',
                  fontFamily: 'var(--font-display)'
                }}>
                  F1 Speed Quiz
                </h3>
                <p style={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '1.1rem',
                  marginBottom: '1.5rem',
                  lineHeight: '1.6'
                }}>
                  Test your F1 knowledge! Answer questions about drivers, teams, and history.
                </p>
                <div style={{
                  background: 'rgba(255, 193, 7, 0.2)',
                  borderRadius: '15px',
                  padding: '1rem',
                  marginTop: '1.5rem'
                }}>
                  <div style={{ color: '#ffc107', fontWeight: '700', marginBottom: '0.5rem' }}>
                    How to Play
                  </div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.9rem' }}>
                    • Answer 10 questions<br/>
                    • +150 points for correct<br/>
                    • Learn F1 facts!
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Game 1: Race Prediction Game */}
      {selectedGame === 'race' && (
        <section style={{ padding: '4rem 5%', background: 'rgba(0, 0, 0, 0.5)', minHeight: '70vh' }}>
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <button
              onClick={() => setSelectedGame(null)}
              style={{
                padding: '0.8rem 1.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid var(--primary-red)',
                borderRadius: '10px',
                color: 'var(--white)',
                cursor: 'pointer',
                marginBottom: '2rem',
                fontSize: '1rem',
                fontWeight: '700'
              }}
            >
              ← Back to Games
            </button>

            <div style={{
              background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.1), rgba(0, 0, 0, 0.4))',
              border: '3px solid var(--primary-red)',
              borderRadius: '25px',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem'
              }}>
                <div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Round
                  </div>
                  <div style={{ fontSize: '2rem', color: 'var(--primary-red)', fontWeight: '700' }}>
                    {raceGameRound}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Score
                  </div>
                  <div style={{ fontSize: '2rem', color: '#ffd700', fontWeight: '700' }}>
                    {raceGameScore}
                  </div>
                </div>
              </div>

              <h2 style={{
                fontSize: '2rem',
                color: 'var(--white)',
                marginBottom: '2rem',
                fontFamily: 'var(--font-display)'
              }}>
                {raceGameQuestion || 'Loading question...'}
              </h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1.5rem',
                marginBottom: '2rem'
              }}>
                {raceGameOptions.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => handleRaceAnswer(option)}
                    disabled={!!raceGameSelected}
                    style={{
                      padding: '1.5rem',
                      background: raceGameSelected === option
                        ? (option === raceGameCorrect 
                            ? 'linear-gradient(135deg, #00c853, #00aa00)' 
                            : 'linear-gradient(135deg, #ff0000, #cc0000)')
                        : raceGameSelected && option === raceGameCorrect
                        ? 'linear-gradient(135deg, #00c853, #00aa00)'
                        : 'rgba(0, 0, 0, 0.4)',
                      border: raceGameSelected === option
                        ? '3px solid #fff'
                        : '2px solid var(--primary-red)',
                      borderRadius: '15px',
                      color: 'var(--white)',
                      fontSize: '1.2rem',
                      fontWeight: '700',
                      cursor: raceGameSelected ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      opacity: raceGameSelected && raceGameSelected !== option && option !== raceGameCorrect ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!raceGameSelected) {
                        e.currentTarget.style.transform = 'translateY(-5px)';
                        e.currentTarget.style.boxShadow = '0 10px 30px rgba(225, 6, 0, 0.3)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!raceGameSelected) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>

              {raceGameFeedback && (
                <div style={{
                  padding: '1rem',
                  background: raceGameFeedback.includes('✅') 
                    ? 'rgba(0, 200, 0, 0.2)' 
                    : 'rgba(255, 0, 0, 0.2)',
                  borderRadius: '10px',
                  color: 'var(--white)',
                  fontSize: '1.1rem',
                  fontWeight: '700'
                }}>
                  {raceGameFeedback}
                </div>
              )}

              {raceGameRound > 10 && (
                <div style={{
                  marginTop: '2rem',
                  padding: '2rem',
                  background: 'rgba(225, 6, 0, 0.2)',
                  borderRadius: '15px'
                }}>
                  <h3 style={{ fontSize: '1.5rem', color: '#ffd700', marginBottom: '1rem' }}>
                    🏆 Game Complete!
                  </h3>
                  <div style={{ fontSize: '1.2rem', color: 'var(--white)' }}>
                    Final Score: <strong style={{ color: '#ffd700' }}>{raceGameScore} points</strong>
                  </div>
                  <button
                    onClick={startRaceGame}
                    style={{
                      marginTop: '1.5rem',
                      padding: '1rem 2rem',
                      background: 'var(--primary-red)',
                      border: 'none',
                      borderRadius: '10px',
                      color: 'var(--white)',
                      fontSize: '1rem',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Game 2: Memory Card Game */}
      {selectedGame === 'memory' && (
        <section style={{ padding: '4rem 5%', background: 'rgba(0, 0, 0, 0.5)', minHeight: '70vh' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto' }}>
            <button
              onClick={() => setSelectedGame(null)}
              style={{
                padding: '0.8rem 1.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid #6a11cb',
                borderRadius: '10px',
                color: 'var(--white)',
                cursor: 'pointer',
                marginBottom: '2rem',
                fontSize: '1rem',
                fontWeight: '700'
              }}
            >
              ← Back to Games
            </button>

            <div style={{
              background: 'linear-gradient(135deg, rgba(106, 17, 203, 0.1), rgba(0, 0, 0, 0.4))',
              border: '3px solid #6a11cb',
              borderRadius: '25px',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-around',
                marginBottom: '3rem',
                flexWrap: 'wrap',
                gap: '2rem'
              }}>
                <div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Score
                  </div>
                  <div style={{ fontSize: '2rem', color: '#ffd700', fontWeight: '700' }}>
                    {memoryScore}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Moves
                  </div>
                  <div style={{ fontSize: '2rem', color: '#6a11cb', fontWeight: '700' }}>
                    {memoryMoves}
                  </div>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.8rem',
                marginBottom: '2rem',
                maxWidth: '600px',
                margin: '0 auto 2rem auto'
              }}>
                {memoryCards.map((card, index) => (
                  <div
                    key={card.id}
                    onClick={() => handleMemoryCardClick(index)}
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '1',
                      cursor: card.matched ? 'default' : 'pointer',
                      perspective: '1000px'
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        transformStyle: 'preserve-3d',
                        transition: 'transform 0.6s ease',
                        transform: card.flipped || card.matched ? 'rotateY(180deg)' : 'rotateY(0deg)'
                      }}
                    >
                      {/* Card Back */}
                      <div
                        style={{
                          position: 'absolute',
                          width: '100%',
                          height: '100%',
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                          background: 'linear-gradient(135deg, rgba(106, 17, 203, 0.3), rgba(0, 0, 0, 0.5))',
                          border: '2px solid rgba(106, 17, 203, 0.6)',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transform: 'rotateY(0deg)',
                          boxShadow: '0 4px 15px rgba(106, 17, 203, 0.3)'
                        }}
                      >
                        <span style={{ fontSize: '1.8rem', opacity: 0.7, color: '#fff' }}>?</span>
                      </div>
                      
                      {/* Card Front */}
                      <div
                        style={{
                          position: 'absolute',
                          width: '100%',
                          height: '100%',
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                          background: card.matched
                            ? 'linear-gradient(135deg, #00c853, #00aa00)'
                            : 'linear-gradient(135deg, #6a11cb, #2575fc)',
                          border: card.matched
                            ? '3px solid #00c853'
                            : '3px solid #6a11cb',
                          borderRadius: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transform: 'rotateY(180deg)',
                          padding: '0.5rem',
                          boxShadow: '0 6px 20px rgba(106, 17, 203, 0.5)'
                        }}
                      >
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>🏎️</div>
                        <div style={{
                          fontSize: '0.7rem',
                          fontWeight: '700',
                          color: '#fff',
                          textAlign: 'center',
                          lineHeight: '1.2'
                        }}>
                          {card.driver.split(' ').map((name, i) => (
                            <div key={i}>{name}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {memoryGameOver && (
                <div style={{
                  padding: '2rem',
                  background: 'rgba(0, 200, 0, 0.2)',
                  borderRadius: '15px',
                  marginTop: '2rem'
                }}>
                  <h3 style={{ fontSize: '1.5rem', color: '#00c853', marginBottom: '1rem' }}>
                    🎉 Congratulations!
                  </h3>
                  <div style={{ color: 'var(--white)', fontSize: '1.1rem', marginBottom: '1rem' }}>
                    You matched all pairs!
                  </div>
                  <div style={{ color: 'var(--white)', fontSize: '1rem' }}>
                    Final Score: <strong style={{ color: '#ffd700' }}>{memoryScore} points</strong><br/>
                    Total Moves: <strong>{memoryMoves}</strong>
                  </div>
                  <button
                    onClick={startMemoryGame}
                    style={{
                      marginTop: '1.5rem',
                      padding: '1rem 2rem',
                      background: '#6a11cb',
                      border: 'none',
                      borderRadius: '10px',
                      color: 'var(--white)',
                      fontSize: '1rem',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Game 3: F1 Speed Quiz */}
      {selectedGame === 'quiz' && (
        <section style={{ padding: '4rem 5%', background: 'rgba(0, 0, 0, 0.5)', minHeight: '70vh' }}>
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <button
              onClick={() => setSelectedGame(null)}
              style={{
                padding: '0.8rem 1.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid #ffc107',
                borderRadius: '10px',
                color: 'var(--white)',
                cursor: 'pointer',
                marginBottom: '2rem',
                fontSize: '1rem',
                fontWeight: '700'
              }}
            >
              ← Back to Games
            </button>

            <div style={{
              background: 'linear-gradient(135deg, rgba(255, 193, 7, 0.1), rgba(0, 0, 0, 0.4))',
              border: '3px solid #ffc107',
              borderRadius: '25px',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem'
              }}>
                <div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Round
                  </div>
                  <div style={{ fontSize: '2rem', color: '#ffc107', fontWeight: '700' }}>
                    {quizRound}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Score
                  </div>
                  <div style={{ fontSize: '2rem', color: '#ffd700', fontWeight: '700' }}>
                    {quizScore}
                  </div>
                </div>
              </div>

              {quizQuestion && (
                <>
                  <h2 style={{
                    fontSize: '1.8rem',
                    color: 'var(--white)',
                    marginBottom: '2.5rem',
                    fontFamily: 'var(--font-display)',
                    lineHeight: '1.4'
                  }}>
                    {quizQuestion.question}
                  </h2>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '1.5rem',
                    marginBottom: '2rem'
                  }}>
                    {quizQuestion.options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => handleQuizAnswer(index)}
                        disabled={quizSelected !== null}
                        style={{
                          padding: '1.5rem',
                          background: quizSelected === index
                            ? (index === quizQuestion.correct 
                                ? 'linear-gradient(135deg, #00c853, #00aa00)' 
                                : 'linear-gradient(135deg, #ff0000, #cc0000)')
                            : quizSelected !== null && index === quizQuestion.correct
                            ? 'linear-gradient(135deg, #00c853, #00aa00)'
                            : 'rgba(0, 0, 0, 0.4)',
                          border: quizSelected === index
                            ? '3px solid #fff'
                            : '2px solid #ffc107',
                          borderRadius: '15px',
                          color: 'var(--white)',
                          fontSize: '1.1rem',
                          fontWeight: '700',
                          cursor: quizSelected !== null ? 'not-allowed' : 'pointer',
                          transition: 'all 0.3s ease',
                          opacity: quizSelected !== null && quizSelected !== index && index !== quizQuestion.correct ? 0.5 : 1,
                          textAlign: 'left',
                          minHeight: '80px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        onMouseEnter={(e) => {
                          if (quizSelected === null) {
                            e.currentTarget.style.transform = 'translateY(-5px)';
                            e.currentTarget.style.boxShadow = '0 10px 30px rgba(255, 193, 7, 0.3)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (quizSelected === null) {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = 'none';
                          }
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>

                  {quizFeedback && (
                    <div style={{
                      padding: '1.5rem',
                      background: quizFeedback.includes('✅') 
                        ? 'rgba(0, 200, 0, 0.2)' 
                        : 'rgba(255, 0, 0, 0.2)',
                      borderRadius: '15px',
                      color: 'var(--white)',
                      fontSize: '1.1rem',
                      fontWeight: '700',
                      marginTop: '1rem'
                    }}>
                      <div style={{ marginBottom: '0.5rem' }}>{quizFeedback}</div>
                      {quizSelected !== null && !quizFeedback.includes('✅') && (
                        <div style={{ fontSize: '0.9rem', opacity: 0.9, fontWeight: '400' }}>
                          {quizQuestion.explanation}
                        </div>
                      )}
                    </div>
                  )}

                  {quizRound > 10 && (
                    <div style={{
                      marginTop: '2rem',
                      padding: '2rem',
                      background: 'rgba(255, 193, 7, 0.2)',
                      borderRadius: '15px'
                    }}>
                      <h3 style={{ fontSize: '1.5rem', color: '#ffd700', marginBottom: '1rem' }}>
                        🏆 Quiz Complete!
                      </h3>
                      <div style={{ fontSize: '1.2rem', color: 'var(--white)' }}>
                        Final Score: <strong style={{ color: '#ffd700' }}>{quizScore} points</strong>
                      </div>
                      <button
                        onClick={startQuizGame}
                        style={{
                          marginTop: '1.5rem',
                          padding: '1rem 2rem',
                          background: '#ffc107',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#000',
                          fontSize: '1rem',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        Play Again
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
};

export default Games;

