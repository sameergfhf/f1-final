import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Race {
  id: number;
  name: string;
  date: string;
  location: string;
  flag: string;
}

interface Driver {
  name: string;
  team: string;
  odds: number;
  number: string;
  image: string;
  fallbackImage?: string;
  teamColor: string;
}

interface Bet {
  id: number;
  race: string;
  driver: string;
  betType: string;
  amount: number;
  odds: number;
  potentialWin: number;
  date: string;
  status: 'pending' | 'won' | 'lost';
}

interface Transaction {
  id: number;
  type: 'deposit' | 'withdrawal' | 'bet_placed' | 'bet_won' | 'bet_lost';
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  date: string;
  description: string;
  transactionId?: string;
}

const Bet: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Web3 wallet integration is optional; removed for now to avoid build errors
  const [activeView, setActiveView] = useState<'races' | 'drivers' | 'myBets' | 'transactions' | 'live'>('races');
  const [showWalletWidget, setShowWalletWidget] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('INR');
  const [depositCurrency, setDepositCurrency] = useState('');
  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  const [selectedRace, setSelectedRace] = useState<Race | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [betType, setBetType] = useState<'race_winner' | 'podium' | 'fastest_lap' | 'pole_position' | 'constructor' | 'head_to_head' | 'dnf' | 'safety_car'>('race_winner');
  const [marketFlash, setMarketFlash] = useState(false);
  const [betAmount, setBetAmount] = useState('');
  const [showBetModal, setShowBetModal] = useState(false);
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [addMoneyAmount, setAddMoneyAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'qr' | 'wallet' | 'bank' | 'paypal'>('qr');
  const [upiId, setUpiId] = useState('');
  const [myBets, setMyBets] = useState<Bet[]>([]);
  const [balance, setBalance] = useState(0);
  const [pendingDeposit, setPendingDeposit] = useState<number | null>(null);
  const [paymentProof, setPaymentProof] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [showQRCode, setShowQRCode] = useState(false);
  const [showPaymentInstructions, setShowPaymentInstructions] = useState(false);
  const [paymentInstructions, setPaymentInstructions] = useState<{
    title: string;
    icon: string;
    instructions: string[];
    address?: string;
    amount?: string;
  } | null>(null);
  const [showBetToast, setShowBetToast] = useState(false);
  const [betToastData, setBetToastData] = useState<{
    race: string;
    driver: string;
    betType: string;
    amount: string;
    potentialWin: string;
    newBalance: string;
  } | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showPaymentToast, setShowPaymentToast] = useState(false);
  const [paymentToastData, setPaymentToastData] = useState<{
    amount: string;
    transactionId: string;
    method: string;
  } | null>(null);
  
  // Admin UPI ID for receiving payments
  const ADMIN_UPI_ID = 'sameergarg112@okicici'; // Sameer Garg - ICICI Bank
  const ADMIN_NAME = 'Sameer Garg'; // Receiver name

  // Load user data on mount
  useEffect(() => {
    if (user) {
      // Load from localStorage for demo (will be from backend later)
      const savedBalance = localStorage.getItem(`balance_${user.email}`);
      const savedBets = localStorage.getItem(`bets_${user.email}`);
      const savedTransactions = localStorage.getItem(`transactions_${user.email}`);
      
      setBalance(savedBalance ? parseFloat(savedBalance) : 0);
      setMyBets(savedBets ? JSON.parse(savedBets) : []);
      setTransactions(savedTransactions ? JSON.parse(savedTransactions) : []);
    }
  }, [user]);

  // Save data whenever it changes
  useEffect(() => {
    if (user) {
      localStorage.setItem(`balance_${user.email}`, balance.toString());
      localStorage.setItem(`bets_${user.email}`, JSON.stringify(myBets));
      localStorage.setItem(`transactions_${user.email}`, JSON.stringify(transactions));
    }
  }, [balance, myBets, transactions, user]);

  const [upcomingRaces, setUpcomingRaces] = useState<Race[]>([]);
  const [liveRaces, setLiveRaces] = useState<Race[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [selectedLiveRace, setSelectedLiveRace] = useState<Race | null>(null);

  // Fetch real-time races and drivers
  useEffect(() => {
    const fetchRacesAndDrivers = async () => {
      try {
        setLoading(true);
        console.log('🏎️ Loading F1 Races for Betting...');
        
        // Use EXACT same API approach as Calendar page
        const apis = [
          'https://api.jolpi.ca/ergast/f1/2025.json',
          'http://ergast.com/api/f1/2025.json',
          'https://ergast.com/api/f1/2025.json'
        ];
        
        let allRaces: any[] = [];
        
        // Try each API until one works
        for (const apiUrl of apis) {
          try {
            console.log(`📡 Trying API: ${apiUrl}`);
            const response = await fetch(apiUrl);
            if (response.ok) {
              const data = await response.json();
              const races = data.MRData?.RaceTable?.Races;
              if (races && races.length > 0) {
                console.log(`✅ API Success! ${races.length} races loaded from ${apiUrl}`);
                allRaces = races;
                break;
              }
            }
          } catch (error) {
            console.warn(`⚠️ API failed: ${apiUrl}`, error);
          }
        }
        
        if (allRaces.length === 0) {
          console.error('❌ All APIs failed, no races available');
          setUpcomingRaces([]);
          setLoading(false);
          return;
        }
        
        // Separate live and upcoming races
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Live races (happening today)
        const live = allRaces.filter((race: any) => {
          const raceDate = new Date(race.date);
          raceDate.setHours(0, 0, 0, 0);
          return raceDate.getTime() === today.getTime();
        });
        
        // Upcoming races (future races, not today)
        const upcoming = allRaces.filter((race: any) => {
          const raceDate = new Date(race.date);
          raceDate.setHours(0, 0, 0, 0);
          return raceDate > today;
        });
        
        console.log(`📅 Today: ${today.toLocaleDateString()}`);
        console.log(`🔴 Live races: ${live.length}`);
        console.log(`🏁 Upcoming races: ${upcoming.length}`);
        
        const liveRacesForBetting = live.map((race: any, index: number) => ({
          id: index + 1,
          name: race.raceName,
          date: new Date(race.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          location: race.Circuit.circuitName,
          flag: getFlagEmoji(race.Circuit.Location.country)
        }));
        
        const upcomingRacesForBetting = upcoming.map((race: any, index: number) => ({
          id: index + live.length + 1,
          name: race.raceName,
          date: new Date(race.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          location: race.Circuit.circuitName,
          flag: getFlagEmoji(race.Circuit.Location.country)
        }));
        
        // Set live and upcoming races (no fallback)
        setLiveRaces(liveRacesForBetting);
        setUpcomingRaces(upcomingRacesForBetting);

        // Fetch current drivers (use 2024 as reference for driver list)
        const driverApis = [
          'https://api.jolpi.ca/ergast/f1/2024/drivers.json',
          'https://ergast.com/api/f1/2024/drivers.json'
        ];
        
        let driversLoaded = false;
        for (const driverApiUrl of driverApis) {
          try {
            console.log(`👥 Trying drivers API: ${driverApiUrl}`);
            const driversResponse = await fetch(driverApiUrl);
            if (driversResponse.ok) {
              const driversData = await driversResponse.json();
              const drivers = driversData.MRData?.DriverTable?.Drivers;
              
              if (drivers && drivers.length > 0) {
                const driversList = drivers.map((driver: any, index: number) => {
                  // Generate higher, more realistic odds (between 2.5 to 50.0)
                  let odds;
                  if (index === 0) odds = Math.random() * 2 + 2.5; // Top driver: 2.5-4.5
                  else if (index < 3) odds = Math.random() * 3 + 5.0; // Top 3: 5.0-8.0
                  else if (index < 5) odds = Math.random() * 5 + 8.0; // Top 5: 8.0-13.0
                  else if (index < 10) odds = Math.random() * 10 + 15.0; // Top 10: 15.0-25.0
                  else odds = Math.random() * 25 + 25.0; // Others: 25.0-50.0
                  
                  // Map drivers to local assets photos (using process.env.PUBLIC_URL for React)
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

                  const driverId = driver.driverId;
                  
                  // Use local photo if available, otherwise use F1 API
                  let driverImageUrl: string;
                  if (localPhotoMap[driverId]) {
                    driverImageUrl = localPhotoMap[driverId];
                  } else {
                    const currentYear = new Date().getFullYear();
                    driverImageUrl = `https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/${currentYear}Drivers/${driverId}.png.transform/1col/image.png`;
                  }
                  
                  // Better fallback with larger size
                  const fallbackUrl = `https://ui-avatars.com/api/?name=${driver.givenName}+${driver.familyName}&size=200&background=e10600&color=fff&bold=true&font-size=0.35`;
                  
                  return {
                    name: `${driver.givenName} ${driver.familyName}`,
                    team: 'Team TBD',
                    odds: parseFloat(odds.toFixed(2)),
                    number: driver.permanentNumber || '0',
                    image: driverImageUrl,
                    fallbackImage: fallbackUrl,
                    teamColor: getTeamColor(driver.code)
                  };
                });
                
                // Filter out Max Verstappen
                const filteredDrivers = driversList.filter((driver: Driver) => driver.name !== 'Max Verstappen');
                
                console.log(`✅ Loaded ${filteredDrivers.length} drivers from ${driverApiUrl} (excluding Max Verstappen)`);
                setDrivers(filteredDrivers);
                driversLoaded = true;
                break;
              }
            }
          } catch (error) {
            console.warn(`⚠️ Drivers API failed: ${driverApiUrl}`, error);
          }
        }
        
        if (!driversLoaded) {
          console.error('❌ All driver APIs failed');
          setDrivers([]);
        }
        
        setLoading(false);
        console.log('✅ Bet data loading complete!');
      } catch (error) {
        console.error('❌ Error fetching races and drivers:', error);
        setUpcomingRaces([]);
        setDrivers([]);
        setLoading(false);
      }
    };

    fetchRacesAndDrivers();
  }, []);

  const getFlagEmoji = (country: string): string => {
    const flags: { [key: string]: string } = {
      'USA': '🇺🇸', 'Mexico': '🇲🇽', 'Brazil': '🇧🇷', 'Qatar': '🇶🇦', 
      'UAE': '🇦🇪', 'Saudi Arabia': '🇸🇦', 'Australia': '🇦🇺', 'Italy': '🇮🇹',
      'Monaco': '🇲🇨', 'Spain': '🇪🇸', 'Canada': '🇨🇦', 'Austria': '🇦🇹',
      'UK': '🇬🇧', 'Hungary': '🇭🇺', 'Belgium': '🇧🇪', 'Netherlands': '🇳🇱',
      'Azerbaijan': '🇦🇿', 'Singapore': '🇸🇬', 'Japan': '🇯🇵', 'China': '🇨🇳',
      'Bahrain': '🇧🇭'
    };
    return flags[country] || '🏁';
  };

  const getTeamColor = (code: string): string => {
    const colors: { [key: string]: string } = {
      'VER': '#3671C6', 'PER': '#3671C6', // Red Bull
      'HAM': '#27F4D2', 'RUS': '#27F4D2', // Mercedes
      'LEC': '#E8002D', 'SAI': '#E8002D', // Ferrari
      'NOR': '#FF8000', 'PIA': '#FF8000', // McLaren
      'ALO': '#229971', 'STR': '#229971', // Aston Martin
    };
    return colors[code] || '#FFFFFF';
  };

  // Market metadata to drive dynamic UI changes
  const getMarketMeta = (id: typeof betType) => {
    switch (id) {
      case 'race_winner':
        return { label: 'Race Winner', icon: '🏆', color: '#e10600', desc: 'Bet on the driver who wins the race' };
      case 'podium':
        return { label: 'Podium', icon: '🥇', color: '#ff6b00', desc: 'Driver to finish in Top 3' };
      case 'fastest_lap':
        return { label: 'Fastest Lap', icon: '⚡', color: '#00d4ff', desc: 'Driver to set fastest lap' };
      case 'pole_position':
        return { label: 'Pole Position', icon: '🏁', color: '#00ff88', desc: 'Driver to qualify P1' };
      case 'constructor':
        return { label: 'Constructor', icon: '🏗️', color: '#ff00ff', desc: 'Team to win the race' };
      case 'head_to_head':
        return { label: 'Head to Head', icon: '⚔️', color: '#ff4500', desc: 'Chosen driver to beat rival' };
      case 'dnf':
        return { label: 'DNF', icon: '❌', color: '#ff0000', desc: 'Driver will not finish' };
      case 'safety_car':
        return { label: 'Safety Car', icon: '🚨', color: '#ffff00', desc: 'Safety car will be deployed' };
      default:
        return { label: 'Race Winner', icon: '🏆', color: '#e10600', desc: '' };
    }
  };

  useEffect(() => {
    // brief visual flash when market changes
    setMarketFlash(true);
    const t = setTimeout(() => setMarketFlash(false), 450);
    return () => clearTimeout(t);
  }, [betType]);

  const handleRaceClick = (race: Race) => {
    if (!user) {
      alert('⚠️ Please login to place bets!');
      navigate('/login');
      return;
    }
    setSelectedRace(race);
    setActiveView('drivers');
  };

  const handleDriverClick = (driver: Driver) => {
    if (!user) {
      alert('⚠️ Please login to place bets!');
      navigate('/login');
      return;
    }
    if (balance === 0) {
      alert('⚠️ Please add money to your wallet first!');
      setShowAddMoneyModal(true);
      return;
    }
    setSelectedDriver(driver);
    setShowBetModal(true);
  };

  const calculatePotentialWin = (amount: string, odds: number) => {
    const betValue = parseFloat(amount) || 0;
    return betValue * odds;
  };

  const handlePlaceBet = () => {
    if (!selectedRace || !selectedDriver || !betAmount || parseFloat(betAmount) <= 0) {
      alert('Please enter a valid bet amount!');
      return;
    }

    const betValue = parseFloat(betAmount);
    if (betValue > balance) {
      alert('⚠️ Insufficient balance!');
      return;
    }

    const betTypeLabels = {
      'race_winner': '🏆 Race Winner',
      'podium': '🥇 Podium Finish',
      'fastest_lap': '⚡ Fastest Lap',
      'pole_position': '🏁 Pole Position',
      'constructor': '🏗️ Constructor Win',
      'head_to_head': '⚔️ Head to Head',
      'dnf': '❌ DNF',
      'safety_car': '🚨 Safety Car'
    };

    const newBet: Bet = {
      id: Date.now(),
      race: selectedRace.name,
      driver: selectedDriver.name,
      betType: betTypeLabels[betType] || betType,
      amount: betValue,
      odds: selectedDriver.odds,
      potentialWin: calculatePotentialWin(betAmount, selectedDriver.odds),
      date: new Date().toLocaleDateString(),
      status: 'pending'
    };

    setMyBets([newBet, ...myBets]);
    setBalance(balance - betValue);
    setShowBetModal(false);
    setBetAmount('');
    
    // Show toast notification
    setBetToastData({
      race: selectedRace.name,
      driver: selectedDriver.name,
      betType: betTypeLabels[betType],
      amount: betValue.toFixed(2),
      potentialWin: newBet.potentialWin.toFixed(2),
      newBalance: (balance - betValue).toFixed(2)
    });
    setShowBetToast(true);
    
    // Auto-hide toast after 5 seconds
    setTimeout(() => {
      setShowBetToast(false);
      setActiveView('myBets');
    }, 5000);
  };

  const handleAddMoney = () => {
    if (!user) {
      alert('⚠️ Please login first!');
      navigate('/login');
      return;
    }

    const amount = parseFloat(addMoneyAmount);
    if (!amount || amount <= 0) {
      alert('Please enter a valid amount!');
      return;
    }

    // INR Payment Methods
    if (depositCurrency === 'INR') {
      if (paymentMethod === 'qr') {
        // Show QR code for UPI payment
        setShowQRCode(true);
        setPendingDeposit(amount);
      } else if (paymentMethod === 'upi') {
        if (!upiId) {
          alert('Please enter your UPI ID!');
          return;
        }
        setPendingDeposit(amount);
        setPaymentInstructions({
          title: 'UPI Payment Instructions',
          icon: '📱',
          instructions: [
            `Pay ₹${amount} to UPI ID: ${ADMIN_UPI_ID}`,
            'Enter your Transaction ID/UTR number below',
            'Click "Submit Payment Proof"',
            'Your balance will be credited after admin verification (5-10 minutes)'
          ]
        });
        setShowPaymentInstructions(true);
      } else if (paymentMethod === 'card') {
        // Card payment - For demo, instant credit
        setBalance(balance + amount);
        setShowAddMoneyModal(false);
        setAddMoneyAmount('');
        setShowQRCode(false);
        setPaymentInstructions({
          title: 'Payment Successful',
          icon: '✅',
          instructions: [
            `Amount: ₹${amount}`,
            `New Balance: ₹${(balance + amount).toFixed(2)}`
          ]
        });
        setShowPaymentInstructions(true);
        setTimeout(() => setShowPaymentInstructions(false), 3000);
      }
    } 
    // Bitcoin Payment Methods
    else if (depositCurrency === 'BTC') {
      if (paymentMethod === 'wallet' || paymentMethod === 'qr') {
        const btcAddress = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
        const btcAmount = (amount / 50000).toFixed(8);
        setPendingDeposit(amount);
        setPaymentInstructions({
          title: 'Bitcoin Payment Instructions',
          icon: '₿',
          instructions: [
            'Send Bitcoin to the address below:',
            'After sending, enter your Transaction ID (TxID)',
            'Click "Submit Payment Proof"',
            'Balance credited after 3 confirmations (~30 mins)',
            'Current rate: 1 BTC = ₹50,00,000'
          ],
          address: btcAddress,
          amount: `${btcAmount} BTC`
        });
        setShowPaymentInstructions(true);
        setShowQRCode(true);
      }
    }
    // Ethereum Payment Methods
    else if (depositCurrency === 'ETH') {
      if (paymentMethod === 'wallet' || paymentMethod === 'qr') {
        const ethAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb';
        const ethAmount = (amount / 200000).toFixed(6);
        setPendingDeposit(amount);
        setPaymentInstructions({
          title: 'Ethereum Payment Instructions',
          icon: 'Ξ',
          instructions: [
            'Send Ethereum to the address below:',
            'After sending, enter your Transaction Hash',
            'Click "Submit Payment Proof"',
            'Balance credited after 12 confirmations (~3 mins)',
            'Current rate: 1 ETH = ₹2,00,000'
          ],
          address: ethAddress,
          amount: `${ethAmount} ETH`
        });
        setShowPaymentInstructions(true);
        setShowQRCode(true);
      }
    }
    // USD/EUR Payment Methods
    else if (depositCurrency === 'USD' || depositCurrency === 'EUR') {
      const symbol = depositCurrency === 'USD' ? '$' : '€';
      const convertedAmount = depositCurrency === 'USD' ? (amount / 83).toFixed(2) : (amount / 90).toFixed(2);
      
      if (paymentMethod === 'card') {
        setBalance(balance + amount);
        setShowAddMoneyModal(false);
        setAddMoneyAmount('');
        setPaymentInstructions({
          title: 'Payment Successful',
          icon: '✅',
          instructions: [
            `Amount: ${symbol}${convertedAmount} (₹${amount})`,
            `New Balance: ₹${(balance + amount).toFixed(2)}`
          ]
        });
        setShowPaymentInstructions(true);
        setTimeout(() => setShowPaymentInstructions(false), 3000);
      } else if (paymentMethod === 'bank') {
        setPendingDeposit(amount);
        setPaymentInstructions({
          title: 'Bank Transfer Instructions',
          icon: '🏦',
          instructions: [
            `Transfer ${symbol}${convertedAmount} to:`,
            `Account: F1PITWALL-${depositCurrency}`,
            'SWIFT: PITW001',
            'Enter your Transfer Reference Number below',
            'Click "Submit Payment Proof"',
            'Processing time: 1-3 business days'
          ]
        });
        setShowPaymentInstructions(true);
      } else if (paymentMethod === 'paypal') {
        setPendingDeposit(amount);
        setPaymentInstructions({
          title: 'PayPal Payment Instructions',
          icon: '💰',
          instructions: [
            `Send ${symbol}${convertedAmount} to:`,
            'paypal@f1pitwall.com',
            'Enter your PayPal Transaction ID below',
            'Click "Submit Payment Proof"',
            'Balance credited after verification (5-10 mins)'
          ]
        });
        setShowPaymentInstructions(true);
      }
    }
  };

  const confirmPayment = () => {
    if (!pendingDeposit) {
      alert('No pending deposit!');
      return;
    }

    if (!transactionId || transactionId.length < 8) {
      alert('⚠️ Please enter a valid Transaction ID/UTR number (minimum 8 characters)');
      return;
    }

    try {
      // Save pending deposit to localStorage for admin approval
      const pendingDeposits = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
      const depositId = Date.now();
      const newDeposit = {
        id: depositId,
        userId: user?.email || 'unknown',
        userName: user?.name || 'Guest',
        amount: pendingDeposit,
        transactionId: transactionId,
        date: new Date().toISOString(),
        status: 'pending'
      };
      
      pendingDeposits.push(newDeposit);
      localStorage.setItem('pendingDeposits', JSON.stringify(pendingDeposits));

      // Add transaction to user's history
      const newTransaction: Transaction = {
        id: depositId,
        type: 'deposit',
        amount: pendingDeposit,
        status: 'pending',
        date: new Date().toISOString(),
        description: `Deposit via ${paymentMethod.toUpperCase()}`,
        transactionId: transactionId
      };
      setTransactions([newTransaction, ...transactions]);

      // Show toast notification
      setPaymentToastData({
        amount: pendingDeposit.toString(),
        transactionId: transactionId,
        method: paymentMethod.toUpperCase()
      });
      setShowPaymentToast(true);
      
      // Close modal after a brief delay
      setTimeout(() => {
        setShowAddMoneyModal(false);
        setAddMoneyAmount('');
        setPendingDeposit(null);
        setTransactionId('');
        setUpiId('');
        setShowQRCode(false);
      }, 500);
      
      // Auto-hide toast after 6 seconds
      setTimeout(() => {
        setShowPaymentToast(false);
      }, 6000);
    } catch (error) {
      console.error('Error saving deposit:', error);
      alert('❌ Error saving payment proof! Please try again.');
    }
  };

  const clearDepositTransactions = () => {
    if (!user) return;
    const filtered = transactions.filter((t) => t.type !== 'deposit');
    setTransactions(filtered);
    try {
      const allPending = JSON.parse(localStorage.getItem('pendingDeposits') || '[]');
      const remaining = allPending.filter((d: any) => d.userId !== user.email);
      localStorage.setItem('pendingDeposits', JSON.stringify(remaining));
    } catch (_) {}
  };

  const clearAllTransactions = () => {
    if (!user) return;
    setTransactions([]);
  };

  const handleWithdraw = () => {
    if (!user) {
      alert('⚠️ Please login first!');
      navigate('/login');
      return;
    }

    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) {
      alert('Please enter a valid amount!');
      return;
    }

    if (amount > balance) {
      alert('⚠️ Insufficient balance!');
      return;
    }

    if (!upiId) {
      alert('Please enter your UPI ID for withdrawal!');
      return;
    }

    // Save withdrawal request to localStorage for admin approval
    const withdrawalRequests = JSON.parse(localStorage.getItem('withdrawalRequests') || '[]');
    const withdrawalId = Date.now();
    const newWithdrawal = {
      id: withdrawalId,
      userId: user.email,
      userName: user.name,
      amount: amount,
      upiId: upiId,
      date: new Date().toISOString(),
      status: 'pending'
    };
    
    withdrawalRequests.push(newWithdrawal);
    localStorage.setItem('withdrawalRequests', JSON.stringify(withdrawalRequests));

    // Deduct from balance immediately (will be refunded if rejected)
    setBalance(balance - amount);

    // Add transaction to history
    const newTransaction: Transaction = {
      id: withdrawalId,
      type: 'withdrawal',
      amount: amount,
      status: 'pending',
      date: new Date().toISOString(),
      description: `Withdrawal to ${upiId}`
    };
    setTransactions([newTransaction, ...transactions]);

    setShowWithdrawModal(false);
    setWithdrawAmount('');
    setUpiId('');
    alert(`✅ Withdrawal Request Submitted!\n\nAmount: ₹${amount}\nUPI ID: ${upiId}\n\n⏳ Waiting for admin approval.\n\nMoney will be transferred once admin approves.\nNew Balance: ₹${(balance - amount).toFixed(2)}`);
  };

  const currentBets = myBets.filter(b => b.status === 'pending');
  const wonBets = myBets.filter(b => b.status === 'won');
  const lostBets = myBets.filter(b => b.status === 'lost');
  const totalInvested = myBets.reduce((sum, bet) => sum + bet.amount, 0);
  const totalWon = wonBets.reduce((sum, bet) => sum + bet.potentialWin, 0);
  const totalLost = lostBets.reduce((sum, bet) => sum + bet.amount, 0);

  if (!user) {
    return (
      <main>
        <section className="hero" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #1a0505 100%)', minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div style={{ fontSize: '5rem', marginBottom: '2rem' }}>🔒</div>
            <h1 style={{ fontSize: '3rem', color: 'var(--white)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
              LOGIN REQUIRED
            </h1>
            <p style={{ fontSize: '1.2rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '2rem' }}>
              Please login to access the betting platform
            </p>
            <button
              onClick={() => navigate('/login')}
              style={{
                padding: '1rem 3rem',
                background: 'var(--primary-red)',
                border: 'none',
                borderRadius: '10px',
                color: 'var(--white)',
                fontSize: '1.2rem',
                fontWeight: '700',
                cursor: 'pointer',
                textTransform: 'uppercase'
              }}
            >
              Login Now
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      {/* Hero Section */}
      <section className="hero" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #1a0505 100%)' }}>
        <div className="hero-content" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div className="hero-badge" style={{ 
            display: 'inline-block', 
            padding: '0.5rem 1.5rem', 
            background: 'rgba(225, 6, 0, 0.1)', 
            border: '1px solid var(--primary-red)',
            borderRadius: '50px',
            marginBottom: '1.5rem'
          }}>
            🎰 F1 BETTING PLATFORM
          </div>
          <h1 className="hero-title" style={{ 
            fontSize: '3rem', 
            fontFamily: 'var(--font-display)',
            color: 'var(--white)',
            marginBottom: '1rem',
            textTransform: 'uppercase',
            letterSpacing: '2px'
          }}>
            Place Your Bets
          </h1>
          
          {/* Balance & Games Button */}
          <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', alignItems: 'center', marginTop: '2rem' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--primary-red), var(--primary-red))',
              padding: '1rem 2.5rem',
              borderRadius: '15px',
              boxShadow: '0 10px 30px rgba(225, 6, 0, 0.5)'
            }}>
              <div style={{ fontSize: '0.85rem', marginBottom: '0.3rem', opacity: 0.9 }}>
                WALLET BALANCE
              </div>
              <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                ₹{balance.toFixed(2)}
              </div>
            </div>

            <button
              onClick={() => navigate('/games')}
              style={{
                background: 'linear-gradient(135deg, #6a11cb, #2575fc)',
                border: 'none',
                padding: '1.5rem 2.5rem',
                borderRadius: '15px',
                color: 'var(--white)',
                fontSize: '1.1rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.3s ease',
                boxShadow: '0 10px 30px rgba(106, 17, 203, 0.5)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 15px 40px rgba(106, 17, 203, 0.7)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 10px 30px rgba(106, 17, 203, 0.5)';
              }}
            >
              <span style={{ fontSize: '2rem' }}>🎮</span>
              <span>PLAY GAMES</span>
            </button>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <section style={{ padding: '1.5rem 5%', background: 'rgba(0, 0, 0, 0.3)', borderBottom: '1px solid rgba(225, 6, 0, 0.2)' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveView('live')}
            style={{
              padding: '1rem 2rem',
              background: activeView === 'live' ? '#ff0000' : 'rgba(255, 0, 0, 0.1)',
              border: activeView === 'live' ? '2px solid #ff0000' : '2px solid rgba(255, 0, 0, 0.3)',
              borderRadius: '10px',
              color: 'var(--white)',
              fontSize: '0.95rem',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              textTransform: 'uppercase',
              boxShadow: activeView === 'live' ? '0 0 20px rgba(255, 0, 0, 0.5)' : 'none',
              position: 'relative'
            }}
          >
            <span style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#fff',
              marginRight: '0.5rem',
              animation: activeView === 'live' ? 'none' : 'pulse 1.5s ease-in-out infinite'
            }}></span>
            🔴 Live
          </button>
          <button
            onClick={() => setActiveView('races')}
            style={{
              padding: '1rem 2rem',
              background: activeView === 'races' ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.1)',
              border: activeView === 'races' ? '2px solid var(--primary-red)' : '2px solid rgba(225, 6, 0, 0.3)',
              borderRadius: '10px',
              color: 'var(--white)',
              fontSize: '0.95rem',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              textTransform: 'uppercase'
            }}
          >
            🏁 Races
          </button>
          <button
            onClick={() => setActiveView('myBets')}
            style={{
              padding: '1rem 2rem',
              background: activeView === 'myBets' ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.1)',
              border: activeView === 'myBets' ? '2px solid var(--primary-red)' : '2px solid rgba(225, 6, 0, 0.3)',
              borderRadius: '10px',
              color: 'var(--white)',
              fontSize: '0.95rem',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              textTransform: 'uppercase'
            }}
          >
            📊 My Bets ({myBets.length})
          </button>
          <button
            onClick={() => setActiveView('transactions')}
            style={{
              padding: '1rem 2rem',
              background: activeView === 'transactions' ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.1)',
              border: activeView === 'transactions' ? '2px solid var(--primary-red)' : '2px solid rgba(225, 6, 0, 0.3)',
              borderRadius: '10px',
              color: 'var(--white)',
              fontSize: '0.95rem',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              textTransform: 'uppercase'
            }}
          >
            📊 Transactions
          </button>
        </div>
      </section>

      {/* Wallet Bar - Top of Page */}
      {user && (
        <section style={{
          padding: '0.8rem 5%',
          background: 'rgba(15, 15, 25, 0.98)',
          borderBottom: '1px solid rgba(225, 6, 0, 0.2)',
          position: 'sticky',
          top: '0',
          zIndex: 999,
          backdropFilter: 'blur(20px)'
        }}>
          <div style={{
            maxWidth: '1400px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            {/* Left Side - Currency Selector */}
            <div style={{ position: 'relative' }}>
              <div
                onClick={() => setShowWalletWidget(!showWalletWidget)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.6rem 1rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.borderColor = 'rgba(225, 6, 0, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                }}
              >
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: selectedCurrency === 'INR' ? 'linear-gradient(135deg, #ff6b00, #ff4500)' : 
                              selectedCurrency === 'BTC' ? 'linear-gradient(135deg, #f7931a, #d47a16)' : 
                              selectedCurrency === 'ETH' ? 'linear-gradient(135deg, #627eea, #4e67d4)' : 
                              'linear-gradient(135deg, #2ecc71, #27ae60)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.9rem',
                  fontWeight: '700',
                  color: '#fff'
                }}>
                  {selectedCurrency === 'INR' ? '₹' : selectedCurrency === 'BTC' ? '₿' : selectedCurrency === 'ETH' ? 'Ξ' : selectedCurrency === 'USD' ? '$' : '€'}
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.5)' }}>Balance</div>
                  <div style={{ fontSize: '1.1rem', color: '#fff', fontWeight: '700', fontFamily: 'monospace' }}>
                    {selectedCurrency === 'INR' ? `₹${balance.toFixed(2)}` : 
                     selectedCurrency === 'BTC' ? `₿${(balance / 5000000).toFixed(8)}` : 
                     selectedCurrency === 'ETH' ? `Ξ${(balance / 200000).toFixed(6)}` : 
                     selectedCurrency === 'USD' ? `$${(balance / 83).toFixed(2)}` : 
                     `€${(balance / 90).toFixed(2)}`}
                  </div>
                </div>
                <div style={{
                  fontSize: '0.8rem',
                  color: 'rgba(255, 255, 255, 0.6)',
                  marginLeft: '0.3rem',
                  transform: showWalletWidget ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.3s ease'
                }}>
                  ▼
                </div>
              </div>

              {/* Currency Dropdown */}
              {showWalletWidget && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: '0',
                  marginTop: '0.5rem',
                  background: 'rgba(20, 20, 30, 0.98)',
                  border: '1px solid rgba(225, 6, 0, 0.3)',
                  borderRadius: '12px',
                  padding: '0.5rem',
                  minWidth: '200px',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
                  backdropFilter: 'blur(20px)',
                  animation: 'slideDown 0.2s ease'
                }}>
                  <div style={{ padding: '0.5rem 0.8rem', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Select Currency
                  </div>
                  {['INR', 'BTC', 'ETH', 'USD', 'EUR'].map((currency) => (
                    <div
                      key={currency}
                      onClick={() => {
                        setSelectedCurrency(currency);
                        setShowWalletWidget(false);
                      }}
                      style={{
                        padding: '0.8rem 1rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        background: selectedCurrency === currency ? 'rgba(225, 6, 0, 0.2)' : 'transparent',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                      onMouseEnter={(e) => {
                        if (selectedCurrency !== currency) {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (selectedCurrency !== currency) {
                          e.currentTarget.style.background = 'transparent';
                        }
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.8rem'
                      }}>
                        <div style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: currency === 'INR' ? '#ff6b00' : currency === 'BTC' ? '#f7931a' : currency === 'ETH' ? '#627eea' : '#2ecc71',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          color: '#fff',
                          fontWeight: '700'
                        }}>
                          {currency === 'INR' ? '₹' : currency === 'BTC' ? '₿' : currency === 'ETH' ? 'Ξ' : '$'}
                        </div>
                        <span style={{ color: '#fff', fontWeight: '600' }}>{currency}</span>
                      </div>
                      {selectedCurrency === currency && (
                        <div style={{ color: 'var(--primary-red)', fontSize: '1rem' }}>✓</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Side - Action Buttons */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.8rem'
            }}>
              <button
                onClick={() => setShowCurrencySelector(true)}
                style={{
                  padding: '0.6rem 1.5rem',
                  background: 'var(--primary-red)',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#ff0000';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(225, 6, 0, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--primary-red)';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                + Deposit
              </button>
              <button
                onClick={() => setShowWithdrawModal(true)}
                style={{
                  padding: '0.6rem 1.5rem',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '0.85rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                Withdraw
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Content Area */}
      <section style={{ padding: '3rem 5%', minHeight: '60vh' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          
          {/* UPCOMING RACES VIEW */}
          {activeView === 'races' && (
            <div>
              <h2 style={{ 
                fontSize: '2rem', 
                color: 'var(--white)', 
                marginBottom: '2rem',
                fontFamily: 'var(--font-display)',
                textAlign: 'center'
              }}>
                🏁 UPCOMING RACES
              </h2>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '4rem' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⏳</div>
                  <h3 style={{ color: 'var(--white)', fontSize: '1.5rem' }}>
                    Loading Upcoming Races...
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                    Fetching real-time F1 schedule
                  </p>
                </div>
              ) : upcomingRaces.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '4rem',
                  background: 'rgba(225, 6, 0, 0.05)',
                  borderRadius: '20px',
                  border: '1px solid rgba(225, 6, 0, 0.2)'
                }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🏁</div>
                  <h3 style={{ color: 'var(--white)', fontSize: '1.5rem', marginBottom: '1rem' }}>
                    No Upcoming Races
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                    The F1 season has ended. Check back next season!
                  </p>
                </div>
              ) : (
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', 
                  gap: '2rem' 
                }}>
                  {upcomingRaces.map((race) => (
                  <div 
                    key={race.id}
                    onClick={() => handleRaceClick(race)}
                    style={{
                      background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.05) 0%, rgba(0, 0, 0, 0.3) 100%)',
                      border: '2px solid rgba(225, 6, 0, 0.2)',
                      borderRadius: '20px',
                      padding: '2rem',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      textAlign: 'center'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary-red)';
                      e.currentTarget.style.transform = 'translateY(-10px)';
                      e.currentTarget.style.boxShadow = '0 20px 40px rgba(225, 6, 0, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(225, 6, 0, 0.2)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{race.flag}</div>
                    <h3 style={{ 
                      fontSize: '1.5rem', 
                      color: 'var(--white)', 
                      marginBottom: '0.5rem',
                      fontFamily: 'var(--font-display)'
                    }}>
                      {race.name}
                    </h3>
                    <p style={{ color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.3rem' }}>
                      {race.location}
                    </p>
                    <p style={{ color: 'var(--primary-red)', fontWeight: '700', fontSize: '1.1rem' }}>
                      📅 {race.date}
                    </p>
                  </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* DRIVERS VIEW */}
          {activeView === 'drivers' && selectedRace && (
            <div>
              {(() => { const m = getMarketMeta(betType); return (
                <div style={{
                  marginBottom: '1rem',
                  display: 'flex',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.6rem 1rem',
                    borderRadius: 12,
                    background: `${m.color}22`,
                    border: `2px solid ${m.color}AA`,
                    boxShadow: marketFlash ? `0 0 25px ${m.color}66` : 'none',
                    transition: 'box-shadow 300ms ease'
                  }}>
                    <span style={{ fontSize: '1.2rem' }}>{m.icon}</span>
                    <span style={{ fontWeight: 800, letterSpacing: 1 }}>{m.label} Market</span>
                    <span style={{ fontSize: 12, opacity: 0.7 }}>{m.desc}</span>
                  </div>
                </div>
              ); })()}
              <button
                onClick={() => setActiveView('races')}
                style={{
                  padding: '0.8rem 1.5rem',
                  background: 'rgba(225, 6, 0, 0.1)',
                  border: '1px solid var(--primary-red)',
                  borderRadius: '10px',
                  color: 'var(--white)',
                  cursor: 'pointer',
                  marginBottom: '2rem',
                  fontSize: '1rem'
                }}
              >
                ← Back to Races
              </button>
              
              {/* Race Header */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.1), rgba(0, 0, 0, 0.4))',
                border: '2px solid rgba(225, 6, 0, 0.3)',
                borderRadius: '20px',
                padding: '2rem',
                marginBottom: '3rem',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '0.5rem' }}>{selectedRace.flag}</div>
                <h2 style={{ 
                  fontSize: '2.5rem', 
                  color: 'var(--white)', 
                  marginBottom: '0.5rem',
                  fontFamily: 'var(--font-display)',
                  textTransform: 'uppercase',
                  letterSpacing: '2px'
                }}>
                  {selectedRace.name}
                </h2>
                <p style={{ 
                  color: 'rgba(255, 255, 255, 0.7)', 
                  fontSize: '1.1rem',
                  marginBottom: '1rem'
                }}>
                  📍 {selectedRace.location}
                </p>
              </div>

              {/* Bet Type Selector - F1 Styled */}
              <div style={{
                background: 'linear-gradient(145deg, rgba(225, 6, 0, 0.05), rgba(0, 0, 0, 0.6))',
                borderRadius: '20px',
                padding: '2rem',
                marginBottom: '2.5rem',
                border: '2px solid rgba(225, 6, 0, 0.2)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Background Pattern */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundImage: 'linear-gradient(45deg, rgba(225, 6, 0, 0.03) 25%, transparent 25%), linear-gradient(-45deg, rgba(225, 6, 0, 0.03) 25%, transparent 25%)',
                  backgroundSize: '20px 20px',
                  opacity: 0.5,
                  pointerEvents: 'none'
                }}></div>

                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    marginBottom: '1.5rem'
                  }}>
                    <div style={{
                      width: '4px',
                      height: '30px',
                      background: 'linear-gradient(180deg, var(--primary-red), #ff4500)',
                      borderRadius: '2px'
                    }}></div>
                    <h3 style={{
                      fontSize: '1.3rem',
                      color: 'var(--white)',
                      textTransform: 'uppercase',
                      letterSpacing: '2px',
                      fontWeight: '800',
                      fontFamily: 'var(--font-display)',
                      margin: 0
                    }}>
                      🎯 Betting Markets
                    </h3>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '1rem'
                  }}>
                    {[
                      { id: 'race_winner', icon: '🏆', label: 'Race Winner', desc: 'P1 Finish', color: '#ffd700' },
                      { id: 'podium', icon: '🥇', label: 'Podium', desc: 'Top 3 Finish', color: '#ff6b00' },
                      { id: 'fastest_lap', icon: '⚡', label: 'Fastest Lap', desc: 'Best Lap Time', color: '#00d4ff' },
                      { id: 'pole_position', icon: '🏁', label: 'Pole Position', desc: 'Qualify P1', color: '#00ff00' },
                      { id: 'constructor', icon: '🏗️', label: 'Constructor', desc: 'Team Victory', color: '#ff00ff' },
                      { id: 'head_to_head', icon: '⚔️', label: 'Head to Head', desc: 'Driver Duel', color: '#ff4500' },
                      { id: 'dnf', icon: '❌', label: 'DNF Bet', desc: 'Will Not Finish', color: '#ff0000' },
                      { id: 'safety_car', icon: '🚨', label: 'Safety Car', desc: 'SC Deployed?', color: '#ffff00' }
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setBetType(type.id as any)}
                        style={{
                          padding: '1.2rem',
                          background: betType === type.id 
                            ? 'linear-gradient(135deg, var(--primary-red), #c40000)' 
                            : 'rgba(0, 0, 0, 0.6)',
                          border: betType === type.id 
                            ? '3px solid var(--primary-red)' 
                            : '2px solid rgba(255, 255, 255, 0.1)',
                          borderRadius: '15px',
                          cursor: 'pointer',
                          transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                          position: 'relative',
                          overflow: 'hidden',
                          boxShadow: betType === type.id 
                            ? '0 10px 30px rgba(225, 6, 0, 0.5), inset 0 0 20px rgba(255, 255, 255, 0.1)' 
                            : '0 4px 15px rgba(0, 0, 0, 0.3)'
                        }}
                        onMouseEnter={(e) => {
                          if (betType !== type.id) {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                            e.currentTarget.style.borderColor = 'rgba(225, 6, 0, 0.4)';
                            e.currentTarget.style.transform = 'translateY(-5px)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (betType !== type.id) {
                            e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)';
                            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }
                        }}
                      >
                        {/* Active Indicator Light */}
                        {betType === type.id && (
                          <div style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: '#00ff00',
                            boxShadow: '0 0 15px #00ff00, 0 0 30px #00ff00',
                            animation: 'pulse 2s ease-in-out infinite'
                          }}></div>
                        )}

                        {/* Icon */}
                        <div style={{
                          fontSize: '2.5rem',
                          marginBottom: '0.5rem',
                          filter: betType === type.id ? 'drop-shadow(0 0 10px rgba(255, 255, 255, 0.8))' : 'none',
                          transition: 'all 0.3s ease'
                        }}>
                          {type.icon}
                        </div>

                        {/* Label */}
                        <div style={{
                          fontSize: '0.9rem',
                          fontWeight: '800',
                          color: betType === type.id ? '#000' : '#fff',
                          marginBottom: '0.3rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          {type.label}
                        </div>

                        {/* Description */}
                        <div style={{
                          fontSize: '0.7rem',
                          color: betType === type.id ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.6)',
                          fontWeight: '500'
                        }}>
                          {type.desc}
                        </div>

                        {/* Bottom accent line */}
                        <div style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          height: '4px',
                          background: betType === type.id ? type.color : 'transparent',
                          boxShadow: betType === type.id ? `0 0 15px ${type.color}` : 'none',
                          transition: 'all 0.3s ease'
                        }}></div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(4, 1fr)', 
                gap: '1.5rem' 
              }}>
                {drivers.map((driver, index) => {
                  const m = getMarketMeta(betType);
                  return (
                    <div 
                      key={index}
                      onClick={() => handleDriverClick(driver)}
                      style={{
                        background: `linear-gradient(145deg, ${m.color}20, rgba(0, 0, 0, 0.7))`,
                        border: `3px solid ${m.color}55`,
                        borderRadius: '25px',
                        padding: '0',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        overflow: 'hidden',
                        position: 'relative',
                        boxShadow: marketFlash ? `0 0 30px ${m.color}55` : `0 10px 30px ${m.color}33`
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = m.color;
                        e.currentTarget.style.transform = 'translateY(-15px) scale(1.03)';
                        e.currentTarget.style.boxShadow = `0 25px 50px ${m.color}66, 0 0 40px ${m.color}44`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = `${m.color}55`;
                        e.currentTarget.style.transform = 'translateY(0) scale(1)';
                        e.currentTarget.style.boxShadow = `0 10px 30px ${m.color}33`;
                      }}
                    >
                      {/* Market Tag */}
                      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 2 }}>
                        <span style={{
                          padding: '0.35rem 0.6rem',
                          borderRadius: 8,
                          background: '#000000aa',
                          border: `1px solid ${m.color}AA`,
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 800
                        }}>{m.icon} {m.label}</span>
                      </div>
                      {/* F1 Red Header with Team Color Accent */}
                      <div style={{
                        background: `linear-gradient(135deg, ${m.color}, ${m.color})`,
                        padding: '2rem 1.5rem 1rem 1.5rem',
                        position: 'relative',
                        overflow: 'hidden'
                      }}>
                        {/* Background Pattern */}
                        <div style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.05) 10px, rgba(255,255,255,0.05) 20px)',
                          opacity: 0.5
                        }}></div>

                        {/* Team Color Accent Stripe */}
                        <div style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '6px',
                          background: driver.teamColor,
                          boxShadow: `0 3px 15px ${driver.teamColor}`
                        }}></div>

                        {/* Driver Number Badge with Team Color */}
                        <div style={{ 
                          position: 'absolute',
                          top: '15px',
                          right: '15px',
                          background: driver.teamColor,
                          border: '2px solid rgba(255, 255, 255, 0.3)',
                          borderRadius: '12px',
                          padding: '0.5rem 1rem',
                          fontSize: '1.2rem',
                          fontWeight: '700',
                          color: '#fff',
                          boxShadow: `0 5px 15px ${driver.teamColor}80`
                        }}>
                          #{driver.number}
                        </div>

                        {/* Driver Image */}
                        <div style={{
                          width: '130px',
                          height: '130px',
                          margin: '0 auto',
                          borderRadius: '50%',
                          overflow: 'hidden',
                          border: '5px solid rgba(255, 255, 255, 0.3)',
                          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
                          position: 'relative',
                          zIndex: 1,
                          background: 'rgba(0, 0, 0, 0.3)'
                        }}>
                          <img 
                            src={driver.image} 
                            alt={driver.name}
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (driver.fallbackImage && target.src !== driver.fallbackImage) {
                                console.log(`⚠️ Image failed for ${driver.name}, using fallback`);
                                target.src = driver.fallbackImage;
                              }
                            }}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              objectPosition: 'center top'
                            }}
                          />
                        </div>
                      </div>

                      {/* Driver Info Section */}
                      <div style={{ padding: '1.5rem' }}>
                        <h3 style={{ 
                          fontSize: '1.5rem', 
                          color: 'var(--white)',
                          fontWeight: '700',
                          margin: '0 0 0.5rem 0',
                          textAlign: 'center',
                          letterSpacing: '1px'
                        }}>
                          {driver.name}
                        </h3>
                        <p style={{ 
                          color: 'rgba(255, 255, 255, 0.6)', 
                          fontSize: '1rem',
                          textAlign: 'center',
                          marginBottom: '1.5rem'
                        }}>
                          {driver.team}
                        </p>

                        {/* Odds Display with market accent */}
                        <div style={{
                          background: `linear-gradient(135deg, ${m.color}33, ${m.color}22)`,
                          border: `2px solid ${m.color}`,
                          padding: '1.5rem',
                          borderRadius: '15px',
                          textAlign: 'center',
                          position: 'relative',
                          overflow: 'hidden'
                        }}>
                          <div style={{
                            position: 'absolute',
                            top: '-50%',
                            left: '-50%',
                            width: '200%',
                            height: '200%',
                            background: `radial-gradient(circle, rgba(225, 6, 0, 0.15) 0%, transparent 70%)`,
                            animation: 'pulse 2s ease-in-out infinite'
                          }}></div>
                          
                          {/* Team Color Indicator */}
                          <div style={{
                            width: '50px',
                            height: '4px',
                            background: driver.teamColor,
                            margin: '0 auto 1rem auto',
                            borderRadius: '2px',
                            boxShadow: `0 0 10px ${driver.teamColor}`
                          }}></div>
                          
                          <div style={{ 
                            fontSize: '0.9rem', 
                            marginBottom: '0.5rem',
                            color: 'rgba(255, 255, 255, 0.8)',
                            fontWeight: '700',
                            letterSpacing: '2px',
                            textTransform: 'uppercase',
                            position: 'relative',
                            zIndex: 1
                          }}>
                            {getMarketMeta(betType).label} Odds
                          </div>
                          <div style={{ 
                            fontSize: '3.5rem', 
                            color: m.color,
                            fontWeight: '700',
                            textShadow: `0 0 20px ${m.color}AA`,
                            lineHeight: '1',
                            marginBottom: '0.5rem',
                            position: 'relative',
                            zIndex: 1
                          }}>
                            {driver.odds.toFixed(1)}x
                          </div>
                          <div style={{ 
                            fontSize: '0.9rem', 
                            color: 'rgba(255, 255, 255, 0.7)',
                            fontWeight: '600',
                            position: 'relative',
                            zIndex: 1
                          }}>
                            🎯 Click to Place Bet
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MY BETS VIEW */}
          {activeView === 'myBets' && (
            <div>
              {/* Stats Overview */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1.5rem',
                marginBottom: '3rem'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.2), rgba(0, 0, 0, 0.3))',
                  border: '2px solid rgba(225, 6, 0, 0.4)',
                  borderRadius: '15px',
                  padding: '1.5rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '0.5rem' }}>
                    CURRENT BETS
                  </div>
                  <div style={{ fontSize: '2.5rem', color: 'var(--primary-red)', fontWeight: '700' }}>
                    {currentBets.length}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.6)', marginTop: '0.3rem' }}>
                    ₹{currentBets.reduce((sum, b) => sum + b.amount, 0).toFixed(2)} at stake
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, rgba(0, 255, 0, 0.2), rgba(0, 0, 0, 0.3))',
                  border: '2px solid rgba(0, 255, 0, 0.4)',
                  borderRadius: '15px',
                  padding: '1.5rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '0.5rem' }}>
                    TOTAL WON
                  </div>
                  <div style={{ fontSize: '2.5rem', color: '#00c853', fontWeight: '700' }}>
                    {wonBets.length}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.6)', marginTop: '0.3rem' }}>
                    ₹{totalWon.toFixed(2)} profit
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, rgba(255, 0, 0, 0.2), rgba(0, 0, 0, 0.3))',
                  border: '2px solid rgba(255, 0, 0, 0.4)',
                  borderRadius: '15px',
                  padding: '1.5rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '0.5rem' }}>
                    TOTAL LOST
                  </div>
                  <div style={{ fontSize: '2.5rem', color: '#ff0000', fontWeight: '700' }}>
                    {lostBets.length}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.6)', marginTop: '0.3rem' }}>
                    ₹{totalLost.toFixed(2)} loss
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, var(--primary-red), #c40000)',
                  border: 'none',
                  borderRadius: '15px',
                  padding: '1.5rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.9rem', marginBottom: '0.5rem', opacity: 0.9 }}>
                    TOTAL INVESTED
                  </div>
                  <div style={{ fontSize: '2.5rem', fontWeight: '700' }}>
                    {myBets.length}
                  </div>
                  <div style={{ fontSize: '0.85rem', marginTop: '0.3rem', opacity: 0.9 }}>
                    ₹{totalInvested.toFixed(2)} total
                  </div>
                </div>
              </div>

              <h2 style={{ 
                fontSize: '2rem', 
                color: 'var(--white)', 
                marginBottom: '2rem',
                fontFamily: 'var(--font-display)',
                textAlign: 'center'
              }}>
                📊 BET HISTORY
              </h2>
              
              {myBets.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '4rem 2rem',
                  background: 'rgba(225, 6, 0, 0.05)',
                  borderRadius: '20px',
                  border: '1px solid rgba(225, 6, 0, 0.2)'
                }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎰</div>
                  <h3 style={{ 
                    fontSize: '1.5rem', 
                    color: 'var(--white)', 
                    marginBottom: '1rem' 
                  }}>
                    No Bets Placed Yet
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.6)', marginBottom: '2rem' }}>
                    Start betting on upcoming races!
                  </p>
                  <button
                    onClick={() => setActiveView('races')}
                    style={{
                      padding: '1rem 2rem',
                      background: 'var(--primary-red)',
                      border: 'none',
                      borderRadius: '10px',
                      color: 'var(--white)',
                      fontSize: '1rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textTransform: 'uppercase'
                    }}
                  >
                    🏁 Browse Races
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {myBets.map((bet) => (
                    <div 
                      key={bet.id}
                      style={{
                        background: bet.status === 'pending' 
                          ? 'linear-gradient(135deg, rgba(225, 6, 0, 0.1), rgba(0, 0, 0, 0.3))'
                          : bet.status === 'won'
                          ? 'linear-gradient(135deg, rgba(0, 255, 0, 0.1), rgba(0, 0, 0, 0.3))'
                          : 'linear-gradient(135deg, rgba(255, 0, 0, 0.1), rgba(0, 0, 0, 0.3))',
                        border: bet.status === 'pending'
                          ? '2px solid rgba(225, 6, 0, 0.3)'
                          : bet.status === 'won' 
                          ? '2px solid rgba(0, 255, 0, 0.3)' 
                          : '2px solid rgba(255, 0, 0, 0.3)',
                        borderRadius: '15px',
                        padding: '1.5rem',
                        display: 'grid',
                        gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
                        gap: '1.5rem',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <h3 style={{ 
                          fontSize: '1.2rem', 
                          color: 'var(--white)', 
                          marginBottom: '0.5rem',
                          fontWeight: '700'
                        }}>
                          {bet.race}
                        </h3>
                        <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.95rem' }}>
                          🏎️ {bet.driver}
                        </p>
                        {bet.betType && (
                          <p style={{ 
                            color: 'var(--primary-red)', 
                            fontSize: '0.85rem', 
                            marginTop: '0.3rem',
                            fontWeight: '600'
                          }}>
                            {bet.betType}
                          </p>
                        )}
                        <p style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.85rem', marginTop: '0.3rem' }}>
                          📅 {bet.date}
                        </p>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ 
                          color: 'rgba(255, 255, 255, 0.6)', 
                          fontSize: '0.8rem',
                          marginBottom: '0.3rem'
                        }}>
                          BET
                        </div>
                        <div style={{ 
                          fontSize: '1.3rem', 
                          color: 'var(--white)', 
                          fontWeight: '700' 
                        }}>
                          ₹{bet.amount}
                        </div>
                      </div>

                      <div style={{ textAlign: 'center' }}>
                        <div style={{ 
                          color: 'rgba(255, 255, 255, 0.6)', 
                          fontSize: '0.8rem',
                          marginBottom: '0.3rem'
                        }}>
                          ODDS
                        </div>
                        <div style={{ 
                          fontSize: '1.3rem', 
                          color: 'var(--primary-red)', 
                          fontWeight: '700' 
                        }}>
                          {bet.odds}x
                        </div>
                      </div>

                      <div style={{ textAlign: 'center' }}>
                        <div style={{ 
                          color: 'rgba(255, 255, 255, 0.6)', 
                          fontSize: '0.8rem',
                          marginBottom: '0.3rem'
                        }}>
                          POTENTIAL
                        </div>
                        <div style={{ 
                          fontSize: '1.3rem', 
                          color: '#00c853', 
                          fontWeight: '700' 
                        }}>
                          ₹{bet.potentialWin.toFixed(2)}
                        </div>
                      </div>

                      <div style={{ textAlign: 'center' }}>
                        <span style={{
                          padding: '0.6rem 1.2rem',
                          borderRadius: '25px',
                          background: bet.status === 'pending'
                            ? 'rgba(225, 6, 0, 0.2)'
                            : bet.status === 'won' 
                            ? 'rgba(0, 255, 0, 0.2)' 
                            : 'rgba(255, 0, 0, 0.2)',
                          color: bet.status === 'pending'
                            ? 'var(--primary-red)'
                            : bet.status === 'won' 
                            ? '#00c853' 
                            : '#ff0000',
                          fontWeight: '700',
                          fontSize: '0.85rem',
                          textTransform: 'uppercase',
                          display: 'inline-block'
                        }}>
                          {bet.status === 'pending' ? '⏳ PENDING' : bet.status === 'won' ? '✅ WON' : '❌ LOST'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}


          {/* LIVE VIEW */}
          {activeView === 'live' && (
            <div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1rem',
                marginBottom: '3rem'
              }}>
                <div style={{
                  width: '15px',
                  height: '15px',
                  borderRadius: '50%',
                  background: '#ff0000',
                  animation: 'pulse 1.5s ease-in-out infinite',
                  boxShadow: '0 0 30px rgba(255, 0, 0, 1)'
                }}></div>
                <h2 style={{ 
                  fontSize: '3rem', 
                  color: '#ff0000', 
                  fontFamily: 'var(--font-display)',
                  textTransform: 'uppercase',
                  letterSpacing: '3px',
                  textShadow: '0 0 20px rgba(255, 0, 0, 0.5)'
                }}>
                  🔴 LIVE RACES
                </h2>
                <div style={{
                  width: '15px',
                  height: '15px',
                  borderRadius: '50%',
                  background: '#ff0000',
                  animation: 'pulse 1.5s ease-in-out infinite',
                  boxShadow: '0 0 30px rgba(255, 0, 0, 1)'
                }}></div>
              </div>

              {liveRaces.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '4rem 2rem',
                  background: 'rgba(255, 0, 0, 0.05)',
                  borderRadius: '20px',
                  border: '2px solid rgba(255, 0, 0, 0.3)'
                }}>
                  <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>📺</div>
                  <h3 style={{ 
                    fontSize: '2rem', 
                    color: 'var(--white)', 
                    marginBottom: '1rem' 
                  }}>
                    No Live Races Right Now
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '1.1rem', marginBottom: '2rem' }}>
                    Check back during race weekends for live betting!
                  </p>
                  <button
                    onClick={() => setActiveView('races')}
                    style={{
                      padding: '1rem 2.5rem',
                      background: 'var(--primary-red)',
                      border: 'none',
                      borderRadius: '10px',
                      color: 'var(--white)',
                      fontSize: '1.1rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textTransform: 'uppercase'
                    }}
                  >
                    View Upcoming Races →
                  </button>
                </div>
              ) : (
                <div>
                  {liveRaces.map((race) => (
                    <div 
                      key={race.id}
                      style={{
                        background: 'linear-gradient(135deg, rgba(255, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.6) 100%)',
                        border: '3px solid #ff0000',
                        borderRadius: '25px',
                        padding: '3rem',
                        marginBottom: '2rem',
                        boxShadow: '0 20px 60px rgba(255, 0, 0, 0.4), 0 0 50px rgba(255, 0, 0, 0.3)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{
                        position: 'absolute',
                        top: '20px',
                        right: '20px',
                        background: '#ff0000',
                        color: '#fff',
                        padding: '0.8rem 1.5rem',
                        borderRadius: '30px',
                        fontSize: '1.1rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.7rem',
                        boxShadow: '0 8px 20px rgba(255, 0, 0, 0.6)'
                      }}>
                        <div style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          background: '#fff',
                          animation: 'pulse 1s ease-in-out infinite'
                        }}></div>
                        LIVE NOW
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '3rem', alignItems: 'center' }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '8rem', marginBottom: '1rem' }}>
                            {race.flag}
                          </div>
                          <h3 style={{ 
                            fontSize: '2rem', 
                            color: '#ff0000', 
                            marginBottom: '0.5rem',
                            fontWeight: '700'
                          }}>
                            {race.name}
                          </h3>
                          <p style={{ 
                            color: 'rgba(255, 255, 255, 0.7)', 
                            fontSize: '1.2rem'
                          }}>
                            📍 {race.location}
                          </p>
                        </div>

                        <div>
                          <h4 style={{ 
                            fontSize: '1.8rem', 
                            color: 'var(--white)', 
                            marginBottom: '1.5rem',
                            fontWeight: '700'
                          }}>
                            🏆 Top Drivers - Live Odds
                          </h4>
                          
                          <div style={{ display: 'grid', gap: '1rem' }}>
                            {drivers.slice(0, 5).map((driver, index) => (
                              <div 
                                key={index}
                                onClick={() => {
                                  setSelectedRace(race);
                                  setSelectedDriver(driver);
                                  setActiveView('drivers');
                                }}
                                style={{
                                  background: 'rgba(0, 0, 0, 0.5)',
                                  border: '2px solid rgba(255, 0, 0, 0.3)',
                                  borderRadius: '15px',
                                  padding: '1.5rem',
                                  display: 'grid',
                                  gridTemplateColumns: '60px 1fr auto',
                                  gap: '1.5rem',
                                  alignItems: 'center',
                                  cursor: 'pointer',
                                  transition: 'all 0.3s ease'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = '#ff0000';
                                  e.currentTarget.style.transform = 'translateX(10px)';
                                  e.currentTarget.style.boxShadow = '0 10px 30px rgba(255, 0, 0, 0.4)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = 'rgba(255, 0, 0, 0.3)';
                                  e.currentTarget.style.transform = 'translateX(0)';
                                  e.currentTarget.style.boxShadow = 'none';
                                }}
                              >
                                <div style={{
                                  width: '60px',
                                  height: '60px',
                                  borderRadius: '50%',
                                  background: driver.teamColor,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1.5rem',
                                  fontWeight: '700',
                                  color: '#fff',
                                  boxShadow: `0 5px 15px ${driver.teamColor}80`
                                }}>
                                  {driver.number}
                                </div>
                                <div>
                                  <h5 style={{ fontSize: '1.3rem', color: 'var(--white)', marginBottom: '0.3rem' }}>
                                    {driver.name}
                                  </h5>
                                  <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.95rem' }}>
                                    {driver.team}
                                  </p>
                                </div>
                                <div style={{
                                  background: 'linear-gradient(135deg, #ff0000, #c40000)',
                                  padding: '0.8rem 1.5rem',
                                  borderRadius: '10px',
                                  textAlign: 'center',
                                  minWidth: '80px'
                                }}>
                                  <div style={{ fontSize: '0.8rem', opacity: 0.8, marginBottom: '0.2rem' }}>ODDS</div>
                                  <div style={{ fontSize: '1.5rem', fontWeight: '700' }}>
                                    {driver.odds.toFixed(1)}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <button
                            onClick={() => {
                              if (!user) {
                                alert('⚠️ Please login to place bets!');
                                navigate('/login');
                                return;
                              }
                              setSelectedRace(race);
                              setActiveView('drivers');
                            }}
                            style={{
                              width: '100%',
                              marginTop: '2rem',
                              padding: '1.5rem',
                              background: 'linear-gradient(135deg, #ff0000, #c40000)',
                              border: 'none',
                              borderRadius: '15px',
                              color: 'var(--white)',
                              fontSize: '1.3rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              textTransform: 'uppercase',
                              boxShadow: '0 10px 30px rgba(255, 0, 0, 0.5)',
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-5px)';
                              e.currentTarget.style.boxShadow = '0 15px 40px rgba(255, 0, 0, 0.7)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 10px 30px rgba(255, 0, 0, 0.5)';
                            }}
                          >
                            🎰 PLACE YOUR BET NOW →
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TRANSACTION HISTORY VIEW */}
          {activeView === 'transactions' && (
            <div>
              <h2 style={{ 
                fontSize: '2rem', 
                color: 'var(--white)', 
                marginBottom: '2rem',
                fontFamily: 'var(--font-display)',
                textAlign: 'center'
              }}>
                📊 TRANSACTION HISTORY
              </h2>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', marginBottom: '1.2rem' }}>
                <button
                  onClick={clearDepositTransactions}
                  style={{
                    padding: '0.6rem 1rem',
                    background: 'rgba(225, 6, 0, 0.15)',
                    border: '1px solid var(--primary-red)',
                    borderRadius: '10px',
                    color: 'var(--white)',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Clear Deposit Transactions
                </button>
                <button
                  onClick={clearAllTransactions}
                  style={{
                    padding: '0.6rem 1rem',
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.25)',
                    borderRadius: '10px',
                    color: 'var(--white)',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Clear All
                </button>
              </div>

              {transactions.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '4rem 2rem',
                  background: 'rgba(225, 6, 0, 0.05)',
                  borderRadius: '20px',
                  border: '1px solid rgba(225, 6, 0, 0.2)'
                }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📋</div>
                  <h3 style={{ 
                    fontSize: '1.5rem', 
                    color: 'var(--white)', 
                    marginBottom: '1rem' 
                  }}>
                    No Transactions Yet
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                    Your transaction history will appear here
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {transactions.map((txn) => (
                    <div 
                      key={txn.id}
                      style={{
                        background: txn.status === 'pending' 
                          ? 'linear-gradient(135deg, rgba(225, 6, 0, 0.1), rgba(0, 0, 0, 0.3))'
                          : txn.status === 'approved' || txn.status === 'completed'
                          ? 'linear-gradient(135deg, rgba(0, 200, 0, 0.1), rgba(0, 0, 0, 0.3))'
                          : 'linear-gradient(135deg, rgba(255, 0, 0, 0.1), rgba(0, 0, 0, 0.3))',
                        border: txn.status === 'pending'
                          ? '2px solid rgba(225, 6, 0, 0.3)'
                          : txn.status === 'approved' || txn.status === 'completed'
                          ? '2px solid rgba(0, 200, 0, 0.3)' 
                          : '2px solid rgba(255, 0, 0, 0.3)',
                        borderRadius: '15px',
                        padding: '1.5rem',
                        display: 'grid',
                        gridTemplateColumns: '80px 1fr auto auto',
                        gap: '1.5rem',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{
                        fontSize: '3rem',
                        textAlign: 'center'
                      }}>
                        {txn.type === 'deposit' && '💰'}
                        {txn.type === 'withdrawal' && '💸'}
                        {txn.type === 'bet_placed' && '🎰'}
                        {txn.type === 'bet_won' && '🏆'}
                        {txn.type === 'bet_lost' && '❌'}
                      </div>

                      <div>
                        <h3 style={{ 
                          fontSize: '1.2rem', 
                          color: 'var(--white)', 
                          marginBottom: '0.5rem',
                          textTransform: 'capitalize'
                        }}>
                          {txn.type.replace('_', ' ')}
                        </h3>
                        <p style={{ 
                          color: 'rgba(255, 255, 255, 0.6)', 
                          fontSize: '0.9rem',
                          marginBottom: '0.3rem'
                        }}>
                          {txn.description}
                        </p>
                        <p style={{ 
                          color: 'rgba(255, 255, 255, 0.5)', 
                          fontSize: '0.85rem'
                        }}>
                          {new Date(txn.date).toLocaleString()}
                        </p>
                        {txn.transactionId && (
                          <p style={{ 
                            color: 'rgba(255, 255, 255, 0.4)', 
                            fontSize: '0.8rem',
                            fontFamily: 'monospace',
                            marginTop: '0.3rem'
                          }}>
                            TXN ID: {txn.transactionId}
                          </p>
                        )}
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ 
                          fontSize: '1.5rem', 
                          color: txn.type === 'withdrawal' || txn.type === 'bet_placed' || txn.type === 'bet_lost'
                            ? '#ff0000' 
                            : '#00c853', 
                          fontWeight: '700' 
                        }}>
                          {txn.type === 'withdrawal' || txn.type === 'bet_placed' || txn.type === 'bet_lost' ? '-' : '+'}₹{txn.amount.toFixed(2)}
                        </div>
                      </div>

                      <div>
                        <span style={{
                          padding: '0.6rem 1.2rem',
                          borderRadius: '25px',
                          background: txn.status === 'pending'
                            ? 'rgba(225, 6, 0, 0.2)'
                            : txn.status === 'approved' || txn.status === 'completed'
                            ? 'rgba(0, 200, 0, 0.2)'
                            : 'rgba(255, 0, 0, 0.2)',
                          color: txn.status === 'pending'
                            ? 'var(--primary-red)'
                            : txn.status === 'approved' || txn.status === 'completed'
                            ? '#00c853'
                            : '#ff0000',
                          fontWeight: '700',
                          fontSize: '0.85rem',
                          textTransform: 'uppercase'
                        }}>
                          {txn.status === 'pending' && '⏳ Pending'}
                          {txn.status === 'approved' && '✅ Approved'}
                          {txn.status === 'completed' && '✅ Completed'}
                          {txn.status === 'rejected' && '❌ Rejected'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Bet Modal */}
      {showBetModal && selectedDriver && selectedRace && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000
          }}
          onClick={() => setShowBetModal(false)}
        >
          <div 
            style={{
              background: 'linear-gradient(135deg, #1a0505 0%, #0a0a0a 100%)',
              border: `2px solid ${selectedDriver.teamColor}`,
              borderRadius: '20px',
              padding: '3rem',
              maxWidth: '500px',
              width: '90%',
              boxShadow: `0 20px 60px ${selectedDriver.teamColor}80`
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ 
              fontSize: '2rem', 
              color: 'var(--white)', 
              marginBottom: '0.5rem',
              fontFamily: 'var(--font-display)',
              textAlign: 'center'
            }}>
              🎯 PLACE BET
            </h2>
            <p style={{ 
              textAlign: 'center', 
              color: 'rgba(255, 255, 255, 0.6)',
              marginBottom: '2rem'
            }}>
              {selectedRace.name}
            </p>

            <div style={{
              background: `linear-gradient(135deg, ${selectedDriver.teamColor}20, rgba(0, 0, 0, 0.3))`,
              border: `2px solid ${selectedDriver.teamColor}40`,
              borderRadius: '15px',
              padding: '1.5rem',
              marginBottom: '2rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}>
              <img 
                src={selectedDriver.image} 
                alt={selectedDriver.name}
                style={{
                  width: '80px',
                  height: '80px',
                  objectFit: 'contain'
                }}
              />
              <div style={{ flex: 1 }}>
                <h3 style={{ 
                  fontSize: '1.5rem', 
                  color: 'var(--white)',
                  marginBottom: '0.3rem'
                }}>
                  {selectedDriver.name}
                </h3>
                <p style={{ color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.5rem' }}>
                  {selectedDriver.team}
                </p>
                <div style={{
                  background: selectedDriver.teamColor,
                  display: 'inline-block',
                  padding: '0.3rem 0.8rem',
                  borderRadius: '8px',
                  fontWeight: '700'
                }}>
                  ODDS: {selectedDriver.odds}x
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <label style={{ 
                  color: 'var(--white)', 
                  fontWeight: '600'
                }}>
                  Enter Bet Amount (₹)
                </label>
                <span style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.9rem' }}>
                  Balance: ₹{balance.toFixed(2)}
                </span>
              </div>
              <input 
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                placeholder="Enter amount..."
                min="1"
                max={balance}
                autoFocus
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: `2px solid ${selectedDriver.teamColor}40`,
                  borderRadius: '10px',
                  color: 'var(--white)',
                  fontSize: '1.2rem',
                  outline: 'none',
                  textAlign: 'center',
                  fontWeight: '700'
                }}
              />
            </div>

            {betAmount && parseFloat(betAmount) > 0 && (
              <div style={{
                background: 'rgba(0, 255, 0, 0.1)',
                border: '1px solid rgba(0, 255, 0, 0.3)',
                borderRadius: '10px',
                padding: '1.5rem',
                marginBottom: '2rem',
                textAlign: 'center'
              }}>
                <div style={{ 
                  color: 'rgba(255, 255, 255, 0.7)', 
                  fontSize: '0.9rem',
                  marginBottom: '0.5rem'
                }}>
                  POTENTIAL WINNINGS
                </div>
                <div style={{ 
                  fontSize: '2.5rem', 
                  color: '#00c853',
                  fontWeight: '700'
                }}>
                  ₹{calculatePotentialWin(betAmount, selectedDriver.odds).toFixed(2)}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => {
                  setShowBetModal(false);
                  setBetAmount('');
                }}
                style={{
                  flex: 1,
                  padding: '1rem',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: '10px',
                  color: 'var(--white)',
                  fontSize: '1rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textTransform: 'uppercase'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handlePlaceBet}
                style={{
                  flex: 1,
                  padding: '1rem',
                  background: 'linear-gradient(135deg, var(--primary-red), #c40000)',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#000',
                  fontSize: '1rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  boxShadow: '0 5px 25px rgba(225, 6, 0, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 30px rgba(225, 6, 0, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 5px 25px rgba(225, 6, 0, 0.4)';
                }}
              >
                🎯 Place Bet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Currency Selector Modal for Deposit */}
      {showCurrencySelector && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(10px)'
          }}
          onClick={() => setShowCurrencySelector(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(145deg, rgba(20, 20, 30, 0.98), rgba(10, 10, 20, 0.98))',
              borderRadius: '20px',
              padding: '2.5rem',
              maxWidth: '500px',
              width: '90%',
              border: '1px solid rgba(225, 6, 0, 0.3)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7)'
            }}
          >
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💰</div>
              <h2 style={{ 
                fontSize: '2rem', 
                color: 'var(--white)', 
                marginBottom: '0.5rem',
                fontFamily: 'var(--font-display)'
              }}>
                SELECT DEPOSIT CURRENCY
              </h2>
              <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.95rem' }}>
                Choose which currency you want to add to your wallet
              </p>
            </div>

            {/* Currency Options */}
            <div style={{ display: 'grid', gap: '1rem' }}>
              {[
                { code: 'INR', name: 'Indian Rupee', symbol: '₹', color: '#ff6b00' },
                { code: 'BTC', name: 'Bitcoin', symbol: '₿', color: '#f7931a' },
                { code: 'ETH', name: 'Ethereum', symbol: 'Ξ', color: '#627eea' },
                { code: 'USD', name: 'US Dollar', symbol: '$', color: '#2ecc71' },
                { code: 'EUR', name: 'Euro', symbol: '€', color: '#3498db' }
              ].map((currency) => (
                <div
                  key={currency.code}
                  onClick={() => {
                    setDepositCurrency(currency.code);
                    setShowCurrencySelector(false);
                    setShowAddMoneyModal(true);
                  }}
                  style={{
                    padding: '1.5rem',
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: `2px solid ${currency.color}40`,
                    borderRadius: '15px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1.5rem'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = `${currency.color}20`;
                    e.currentTarget.style.borderColor = currency.color;
                    e.currentTarget.style.transform = 'translateX(10px)';
                    e.currentTarget.style.boxShadow = `0 10px 30px ${currency.color}30`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(0, 0, 0, 0.3)';
                    e.currentTarget.style.borderColor = `${currency.color}40`;
                    e.currentTarget.style.transform = 'translateX(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${currency.color}, ${currency.color}CC)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2rem',
                    color: '#fff',
                    fontWeight: '700',
                    boxShadow: `0 5px 20px ${currency.color}50`
                  }}>
                    {currency.symbol}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '1.3rem', color: '#fff', fontWeight: '700', marginBottom: '0.3rem' }}>
                      {currency.code}
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                      {currency.name}
                    </div>
                  </div>
                  <div style={{
                    fontSize: '1.5rem',
                    color: currency.color,
                    fontWeight: '700'
                  }}>
                    →
                  </div>
                </div>
              ))}
            </div>

            {/* Close Button */}
            <button
              onClick={() => setShowCurrencySelector(false)}
              style={{
                width: '100%',
                marginTop: '2rem',
                padding: '1rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '12px',
                color: '#fff',
                fontSize: '1rem',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                textTransform: 'uppercase'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Add Money Modal */}
      {showAddMoneyModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(10px)'
          }}
          onClick={() => {
            setShowAddMoneyModal(false);
            setPendingDeposit(null);
            setAddMoneyAmount('');
            setTransactionId('');
          }}
        >
          <div 
            style={{
              background: 'linear-gradient(135deg, rgba(26, 5, 5, 0.98) 0%, rgba(10, 10, 10, 0.98) 100%)',
              border: '2px solid var(--primary-red)',
              borderRadius: '25px',
              padding: '2.5rem',
              maxWidth: '550px',
              width: '92%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 70px rgba(225, 6, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ 
              textAlign: 'center',
              marginBottom: '2rem',
              paddingBottom: '1.5rem',
              borderBottom: '1px solid rgba(225, 6, 0, 0.2)'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
                {depositCurrency === 'INR' ? '₹' : depositCurrency === 'BTC' ? '₿' : depositCurrency === 'ETH' ? 'Ξ' : depositCurrency === 'USD' ? '$' : depositCurrency === 'EUR' ? '€' : '💰'}
              </div>
              <h2 style={{ 
                fontSize: '1.8rem', 
                color: 'var(--white)', 
                marginBottom: '0.5rem',
                fontFamily: 'var(--font-display)',
                letterSpacing: '1px',
                textTransform: 'uppercase'
              }}>
                Add {depositCurrency || 'Money'}
              </h2>
              <p style={{ 
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: '0.95rem',
                margin: 0
              }}>
                Top up your wallet to start betting
              </p>
            </div>

            {/* Payment Method Selection */}
            <div style={{ marginBottom: '1.8rem' }}>
              <label style={{ 
                display: 'block', 
                color: 'var(--primary-red)', 
                marginBottom: '1rem', 
                fontWeight: '700',
                fontSize: '0.95rem',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Payment Method
              </label>
              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                {/* INR Payment Methods */}
                {depositCurrency === 'INR' && (
                  <>
                    <button
                      onClick={() => setPaymentMethod('qr')}
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'qr' 
                          ? 'linear-gradient(135deg, var(--primary-red), #c40000)' 
                          : 'rgba(225, 6, 0, 0.1)',
                        border: `2px solid ${paymentMethod === 'qr' ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'qr' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'qr' ? '0 5px 20px rgba(225, 6, 0, 0.4)' : 'none'
                      }}
                    >
                      📱 UPI QR
                    </button>
                    <button
                      onClick={() => setPaymentMethod('upi')}
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'upi' 
                          ? 'linear-gradient(135deg, var(--primary-red), #c40000)' 
                          : 'rgba(225, 6, 0, 0.1)',
                        border: `2px solid ${paymentMethod === 'upi' ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'upi' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'upi' ? '0 5px 20px rgba(225, 6, 0, 0.4)' : 'none'
                      }}
                    >
                      💳 UPI ID
                    </button>
                    <button
                      onClick={() => setPaymentMethod('card')}
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'card' 
                          ? 'linear-gradient(135deg, var(--primary-red), #c40000)' 
                          : 'rgba(225, 6, 0, 0.1)',
                        border: `2px solid ${paymentMethod === 'card' ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'card' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'card' ? '0 5px 20px rgba(225, 6, 0, 0.4)' : 'none'
                      }}
                    >
                      💳 Card
                    </button>
                  </>
                )}

                {/* BTC Payment Methods */}
                {depositCurrency === 'BTC' && (
                  <>
                    <button
                      onClick={() => setPaymentMethod('wallet')}
                      style={{
                        flex: 1,
                        minWidth: '180px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'wallet' 
                          ? 'linear-gradient(135deg, #f7931a, #d47a16)' 
                          : 'rgba(247, 147, 26, 0.1)',
                        border: `2px solid ${paymentMethod === 'wallet' ? '#f7931a' : 'rgba(247, 147, 26, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'wallet' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'wallet' ? '0 5px 20px rgba(247, 147, 26, 0.4)' : 'none'
                      }}
                    >
                      ₿ Bitcoin Wallet
                    </button>
                    <button
                      onClick={() => setPaymentMethod('qr')}
                      style={{
                        flex: 1,
                        minWidth: '180px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'qr' 
                          ? 'linear-gradient(135deg, #f7931a, #d47a16)' 
                          : 'rgba(247, 147, 26, 0.1)',
                        border: `2px solid ${paymentMethod === 'qr' ? '#f7931a' : 'rgba(247, 147, 26, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'qr' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'qr' ? '0 5px 20px rgba(247, 147, 26, 0.4)' : 'none'
                      }}
                    >
                      📱 BTC QR Code
                    </button>
                  </>
                )}

                {/* ETH Payment Methods */}
                {depositCurrency === 'ETH' && (
                  <>
                    <button
                      onClick={() => setPaymentMethod('wallet')}
                      style={{
                        flex: 1,
                        minWidth: '180px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'wallet' 
                          ? 'linear-gradient(135deg, #627eea, #4e67d4)' 
                          : 'rgba(98, 126, 234, 0.1)',
                        border: `2px solid ${paymentMethod === 'wallet' ? '#627eea' : 'rgba(98, 126, 234, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'wallet' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'wallet' ? '0 5px 20px rgba(98, 126, 234, 0.4)' : 'none'
                      }}
                    >
                      Ξ Ethereum Wallet
                    </button>
                    <button
                      onClick={() => setPaymentMethod('qr')}
                      style={{
                        flex: 1,
                        minWidth: '180px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'qr' 
                          ? 'linear-gradient(135deg, #627eea, #4e67d4)' 
                          : 'rgba(98, 126, 234, 0.1)',
                        border: `2px solid ${paymentMethod === 'qr' ? '#627eea' : 'rgba(98, 126, 234, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'qr' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'qr' ? '0 5px 20px rgba(98, 126, 234, 0.4)' : 'none'
                      }}
                    >
                      📱 ETH QR Code
                    </button>
                  </>
                )}

                {/* USD/EUR Payment Methods */}
                {(depositCurrency === 'USD' || depositCurrency === 'EUR') && (
                  <>
                    <button
                      onClick={() => setPaymentMethod('card')}
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'card' 
                          ? 'linear-gradient(135deg, #2ecc71, #27ae60)' 
                          : 'rgba(46, 204, 113, 0.1)',
                        border: `2px solid ${paymentMethod === 'card' ? '#2ecc71' : 'rgba(46, 204, 113, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'card' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'card' ? '0 5px 20px rgba(46, 204, 113, 0.4)' : 'none'
                      }}
                    >
                      💳 Credit Card
                    </button>
                    <button
                      onClick={() => setPaymentMethod('bank')}
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'bank' 
                          ? 'linear-gradient(135deg, #2ecc71, #27ae60)' 
                          : 'rgba(46, 204, 113, 0.1)',
                        border: `2px solid ${paymentMethod === 'bank' ? '#2ecc71' : 'rgba(46, 204, 113, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'bank' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'bank' ? '0 5px 20px rgba(46, 204, 113, 0.4)' : 'none'
                      }}
                    >
                      🏦 Bank Transfer
                    </button>
                    <button
                      onClick={() => setPaymentMethod('paypal')}
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        padding: '1.1rem 0.8rem',
                        background: paymentMethod === 'paypal' 
                          ? 'linear-gradient(135deg, #2ecc71, #27ae60)' 
                          : 'rgba(46, 204, 113, 0.1)',
                        border: `2px solid ${paymentMethod === 'paypal' ? '#2ecc71' : 'rgba(46, 204, 113, 0.3)'}`,
                        borderRadius: '12px',
                        color: paymentMethod === 'paypal' ? '#000' : 'var(--white)',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: paymentMethod === 'paypal' ? '0 5px 20px rgba(46, 204, 113, 0.4)' : 'none'
                      }}
                    >
                      💰 PayPal
                    </button>
                  </>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '1.8rem' }}>
              <label style={{ 
                display: 'block', 
                color: 'var(--primary-red)', 
                marginBottom: '0.8rem',
                fontWeight: '700',
                fontSize: '0.95rem',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Enter Amount
              </label>
              <input 
                type="number"
                value={addMoneyAmount}
                onChange={(e) => setAddMoneyAmount(e.target.value)}
                placeholder="Enter amount..."
                min="1"
                style={{
                  width: '100%',
                  padding: '1.2rem',
                  background: 'rgba(0, 0, 0, 0.6)',
                  border: '2px solid rgba(225, 6, 0, 0.4)',
                  borderRadius: '12px',
                  color: 'var(--white)',
                  fontSize: '1.6rem',
                  outline: 'none',
                  textAlign: 'center',
                  fontWeight: '700',
                  fontFamily: 'var(--font-display)',
                  transition: 'all 0.3s ease',
                  boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.3)'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = 'var(--primary-red)';
                  e.target.style.boxShadow = '0 0 20px rgba(225, 6, 0, 0.3), inset 0 2px 10px rgba(0, 0, 0, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(225, 6, 0, 0.4)';
                  e.target.style.boxShadow = 'inset 0 2px 10px rgba(0, 0, 0, 0.3)';
                }}
              />
              
              {/* Quick Amount Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.6rem', marginTop: '1rem' }}>
                {[100, 500, 1000, 5000, 10000].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => setAddMoneyAmount(amount.toString())}
                    style={{
                      padding: '0.7rem 0.5rem',
                      background: addMoneyAmount === amount.toString()
                        ? 'rgba(225, 6, 0, 0.3)'
                        : 'rgba(225, 6, 0, 0.1)',
                      border: `2px solid ${addMoneyAmount === amount.toString() ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.3)'}`,
                      borderRadius: '10px',
                      color: addMoneyAmount === amount.toString() ? 'var(--primary-red)' : 'rgba(225, 6, 0, 0.8)',
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      textAlign: 'center'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(225, 6, 0, 0.3)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = addMoneyAmount === amount.toString()
                        ? 'rgba(225, 6, 0, 0.3)'
                        : 'rgba(225, 6, 0, 0.1)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    ₹{amount}
                  </button>
                ))}
              </div>
            </div>

            {/* UPI ID Input */}
            {paymentMethod === 'upi' && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', color: 'var(--white)', marginBottom: '0.5rem', fontWeight: '600' }}>
                  Your UPI ID
                </label>
                <input 
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '2px solid var(--primary-red)',
                    borderRadius: '10px',
                    color: 'var(--white)',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                />
              </div>
            )}

            {/* QR Code Display */}
            {paymentMethod === 'qr' && showQRCode && pendingDeposit && (
              <div style={{
                background: 'linear-gradient(135deg, #f5f5f5, #e0e0e0)',
                padding: '2rem',
                borderRadius: '20px',
                marginBottom: '1.5rem',
                textAlign: 'center',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)'
              }}>
                <div style={{ 
                  background: 'linear-gradient(135deg, #e10600, #c40000)',
                  color: 'white',
                  padding: '1rem',
                  borderRadius: '10px',
                  marginBottom: '1.5rem'
                }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.3rem' }}>
                    💰 PAY ₹{addMoneyAmount}
                  </div>
                  <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                    Scan QR Code Below
                  </div>
                </div>

                {/* Account Holder Info */}
                <div style={{
                  background: 'white',
                  padding: '1.2rem',
                  borderRadius: '12px',
                  marginBottom: '1.5rem',
                  border: '2px solid #e0e0e0'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    gap: '0.8rem',
                    marginBottom: '0.8rem'
                  }}>
                    <div style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '50%',
                      background: '#8B4513',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.8rem',
                      fontWeight: '700'
                    }}>
                      S
                    </div>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ color: '#333', fontWeight: '700', fontSize: '1.3rem' }}>
                        {ADMIN_NAME}
                      </div>
                      <div style={{ color: '#666', fontSize: '0.9rem', fontFamily: 'monospace' }}>
                        {ADMIN_UPI_ID}
                      </div>
                    </div>
                  </div>
                </div>

                {/* QR Code - Your actual scanner image */}
                <div style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '15px',
                  display: 'inline-block',
                  boxShadow: '0 5px 20px rgba(0, 0, 0, 0.2)'
                }}>
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${ADMIN_UPI_ID}&pn=${encodeURIComponent(ADMIN_NAME)}&cu=INR`}
                    alt="QR Code"
                    style={{ 
                      width: '280px', 
                      height: '280px',
                      display: 'block'
                    }}
                  />
                  <div style={{
                    marginTop: '1rem',
                    padding: '0.8rem',
                    background: '#f0f0f0',
                    borderRadius: '8px'
                  }}>
                    <div style={{ 
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      color: '#666',
                      fontSize: '0.85rem'
                    }}>
                      <img 
                        src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Google_Pay_Logo_%282020%29.svg/512px-Google_Pay_Logo_%282020%29.svg.png" 
                        alt="GPay" 
                        style={{ width: '30px', height: '30px' }}
                      />
                      <span>Scan to pay with any UPI app</span>
                    </div>
                  </div>
                </div>

                {/* Payment Instructions */}
                <div style={{
                  background: '#fff3cd',
                  border: '2px solid var(--primary-red)',
                  borderRadius: '12px',
                  padding: '1.2rem',
                  marginTop: '1.5rem',
                  textAlign: 'left'
                }}>
                  <div style={{ color: '#856404', fontWeight: '700', marginBottom: '0.8rem', fontSize: '1rem' }}>
                    ⚠️ Important Instructions:
                  </div>
                  <div style={{ color: '#856404', fontSize: '0.9rem', lineHeight: '1.8' }}>
                    ✅ Pay <strong>EXACTLY ₹{addMoneyAmount}</strong><br/>
                    ✅ To UPI ID: <strong>{ADMIN_UPI_ID}</strong><br/>
                    ✅ Save your Transaction ID/UTR number<br/>
                    ✅ Enter Transaction ID after payment
                  </div>
                </div>
              </div>
            )}

            {/* Pending Payment Status */}
            {pendingDeposit && (
              <div style={{
                background: 'rgba(225, 6, 0, 0.2)',
                border: '2px solid var(--primary-red)',
                borderRadius: '12px',
                padding: '1.5rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{ textAlign: 'center', fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
                <div style={{ textAlign: 'center', color: 'var(--white)', fontWeight: '700', marginBottom: '0.5rem' }}>
                  Payment Pending
                </div>
                <div style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  Amount: ₹{pendingDeposit}
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem'
                }}>
                  <div style={{ color: 'var(--white)', fontSize: '0.9rem', marginBottom: '1rem', lineHeight: '1.6' }}>
                    {depositCurrency === 'INR' && (
                      <>
                        ✅ <strong>Step 1:</strong> Pay ₹{pendingDeposit} to UPI ID: <strong>{ADMIN_UPI_ID}</strong><br/>
                        ✅ <strong>Step 2:</strong> Enter Transaction ID/UTR below<br/>
                        ✅ <strong>Step 3:</strong> Click Submit
                      </>
                    )}
                    {depositCurrency === 'BTC' && (
                      <>
                        ✅ <strong>Step 1:</strong> Send BTC to the address shown in instructions<br/>
                        ✅ <strong>Step 2:</strong> Enter your Bitcoin Transaction ID (TxID) below<br/>
                        ✅ <strong>Step 3:</strong> Click Submit
                      </>
                    )}
                    {depositCurrency === 'ETH' && (
                      <>
                        ✅ <strong>Step 1:</strong> Send ETH to the address shown in instructions<br/>
                        ✅ <strong>Step 2:</strong> Enter your Ethereum Transaction Hash below<br/>
                        ✅ <strong>Step 3:</strong> Click Submit
                      </>
                    )}
                    {(depositCurrency === 'USD' || depositCurrency === 'EUR') && paymentMethod === 'bank' && (
                      <>
                        ✅ <strong>Step 1:</strong> Make bank transfer to the account shown in instructions<br/>
                        ✅ <strong>Step 2:</strong> Enter your Bank Transfer Reference Number below<br/>
                        ✅ <strong>Step 3:</strong> Click Submit
                      </>
                    )}
                    {(depositCurrency === 'USD' || depositCurrency === 'EUR') && paymentMethod === 'paypal' && (
                      <>
                        ✅ <strong>Step 1:</strong> Send payment to the PayPal address in instructions<br/>
                        ✅ <strong>Step 2:</strong> Enter your PayPal Transaction ID below<br/>
                        ✅ <strong>Step 3:</strong> Click Submit
                      </>
                    )}
                  </div>

                  <label style={{ display: 'block', color: 'var(--white)', marginBottom: '0.5rem', fontWeight: '600' }}>
                    {depositCurrency === 'BTC' ? 'Bitcoin TxID *' : depositCurrency === 'ETH' ? 'Ethereum Tx Hash *' : (depositCurrency === 'USD' || depositCurrency === 'EUR') && paymentMethod === 'bank' ? 'Bank Transfer Ref No. *' : (depositCurrency === 'USD' || depositCurrency === 'EUR') && paymentMethod === 'paypal' ? 'PayPal Transaction ID *' : 'Transaction ID / UTR Number *'}
                  </label>
                  <input 
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder={depositCurrency === 'BTC' ? 'e.g. f3ab... (TxID)' : depositCurrency === 'ETH' ? 'e.g. 0xabc... (Tx Hash)' : (depositCurrency === 'USD' || depositCurrency === 'EUR') && paymentMethod === 'bank' ? 'Bank reference number' : (depositCurrency === 'USD' || depositCurrency === 'EUR') && paymentMethod === 'paypal' ? 'PayPal Transaction ID' : 'Enter 12-digit UTR/Transaction ID'}
                    style={{
                      width: '100%',
                      padding: '0.8rem',
                      background: 'rgba(0, 0, 0, 0.5)',
                      border: '2px solid var(--primary-red)',
                      borderRadius: '8px',
                      color: 'var(--white)',
                      fontSize: '1rem',
                      outline: 'none',
                      marginBottom: '0.5rem'
                    }}
                  />
                  {depositCurrency === 'INR' && (
                    <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.8rem' }}>
                      Find this in your UPI app's payment details
                    </div>
                  )}
                </div>

                <button
                  onClick={confirmPayment}
                  style={{
                    width: '100%',
                    padding: '1rem 2rem',
                    background: 'linear-gradient(135deg, #00aa00, #008800)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'var(--white)',
                    fontSize: '1rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    textTransform: 'uppercase'
                  }}
                >
                  ✅ Submit Payment Proof
                </button>
              </div>
            )}

            {addMoneyAmount && parseFloat(addMoneyAmount) > 0 && (
              <div style={{
                background: 'rgba(225, 6, 0, 0.1)',
                border: '1px solid var(--primary-red)',
                borderRadius: '10px',
                padding: '1rem',
                marginBottom: '2rem',
                textAlign: 'center'
              }}>
                <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.3rem' }}>
                  NEW BALANCE
                </div>
                <div style={{ fontSize: '2rem', color: 'var(--primary-red)', fontWeight: '700' }}>
                  ₹{(balance + parseFloat(addMoneyAmount)).toFixed(2)}
                </div>
              </div>
            )}

            {!pendingDeposit && (
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  onClick={() => {
                    setShowAddMoneyModal(false);
                    setAddMoneyAmount('');
                    setUpiId('');
                  }}
                  style={{
                    flex: 1,
                    padding: '1.1rem',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '2px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '12px',
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '0.95rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddMoney}
                  style={{
                    flex: 2,
                    padding: '1.1rem',
                    background: 'linear-gradient(135deg, var(--primary-red), #c40000)',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#000',
                    fontSize: '0.95rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 5px 25px rgba(225, 6, 0, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(225, 6, 0, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 5px 25px rgba(225, 6, 0, 0.4)';
                  }}
                >
                  💰 Proceed to Pay
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            backdropFilter: 'blur(10px)'
          }}
          onClick={() => {
            setShowWithdrawModal(false);
            setWithdrawAmount('');
            setUpiId('');
          }}
        >
          <div 
            style={{
              background: 'linear-gradient(135deg, rgba(26, 5, 5, 0.98) 0%, rgba(10, 10, 10, 0.98) 100%)',
              border: '2px solid rgba(255, 255, 255, 0.5)',
              borderRadius: '25px',
              padding: '2.5rem',
              maxWidth: '550px',
              width: '92%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 70px rgba(255, 255, 255, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ 
              textAlign: 'center',
              marginBottom: '2rem',
              paddingBottom: '1.5rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.2)'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>💸</div>
              <h2 style={{ 
                fontSize: '1.8rem', 
                color: 'var(--white)', 
                marginBottom: '0.5rem',
                fontFamily: 'var(--font-display)',
                letterSpacing: '1px',
                textTransform: 'uppercase'
              }}>
                Withdraw Money
              </h2>
              <p style={{ 
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: '0.95rem',
                margin: 0
              }}>
                Withdraw your winnings to your UPI account
              </p>
            </div>

            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '12px',
              padding: '1.5rem',
              marginBottom: '2rem',
              textAlign: 'center'
            }}>
              <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                AVAILABLE BALANCE
              </div>
              <div style={{ fontSize: '2.5rem', color: 'var(--white)', fontWeight: '700' }}>
                ₹{balance.toFixed(2)}
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ 
                display: 'block', 
                color: 'var(--white)', 
                marginBottom: '0.5rem',
                fontWeight: '600'
              }}>
                Withdraw Amount (₹)
              </label>
              <input 
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Enter amount..."
                min="1"
                max={balance}
                autoFocus
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid #00aa00',
                  borderRadius: '10px',
                  color: 'var(--white)',
                  fontSize: '1.5rem',
                  outline: 'none',
                  textAlign: 'center',
                  fontWeight: '700'
                }}
              />
              
              {/* Quick Amount Buttons */}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                {[100, 500, 1000, Math.floor(balance / 2), Math.floor(balance)].filter(amt => amt > 0 && amt <= balance).map((amount, idx) => (
                  <button
                    key={idx}
                    onClick={() => setWithdrawAmount(amount.toString())}
                    style={{
                      padding: '0.5rem 1rem',
                      background: 'rgba(0, 170, 0, 0.2)',
                      border: '1px solid #00aa00',
                      borderRadius: '8px',
                      color: '#00c853',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    {idx === 3 ? '50%' : idx === 4 ? 'All' : `₹${amount}`}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', color: 'var(--white)', marginBottom: '0.5rem', fontWeight: '600' }}>
                Your UPI ID
              </label>
              <input 
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourname@upi"
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid #00aa00',
                  borderRadius: '10px',
                  color: 'var(--white)',
                  fontSize: '1rem',
                  outline: 'none'
                }}
              />
              <div style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
                Money will be transferred within 24 hours
              </div>
            </div>

            {withdrawAmount && parseFloat(withdrawAmount) > 0 && parseFloat(withdrawAmount) <= balance && (
              <div style={{
                background: 'rgba(0, 170, 0, 0.1)',
                border: '1px solid #00aa00',
                borderRadius: '10px',
                padding: '1rem',
                marginBottom: '2rem',
                textAlign: 'center'
              }}>
                <div style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem', marginBottom: '0.3rem' }}>
                  REMAINING BALANCE
                </div>
                <div style={{ fontSize: '2rem', color: '#00c853', fontWeight: '700' }}>
                  ₹{(balance - parseFloat(withdrawAmount)).toFixed(2)}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                onClick={() => {
                  setShowWithdrawModal(false);
                  setWithdrawAmount('');
                  setUpiId('');
                }}
                style={{
                  flex: 1,
                  padding: '1.1rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '2px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '12px',
                  color: 'rgba(255, 255, 255, 0.8)',
                  fontSize: '0.95rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleWithdraw}
                style={{
                  flex: 2,
                  padding: '1.1rem',
                  background: 'linear-gradient(135deg, #00c853, #00aa00)',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#000',
                  fontSize: '0.95rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 5px 25px rgba(0, 255, 0, 0.4)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 30px rgba(0, 255, 0, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 5px 25px rgba(0, 255, 0, 0.4)';
                }}
              >
                💸 Request Withdrawal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Section */}
      <section style={{ 
        padding: '3rem 5%', 
        background: 'rgba(225, 6, 0, 0.05)',
        borderTop: '1px solid rgba(225, 6, 0, 0.2)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <h3 style={{ 
            color: 'var(--white)', 
            fontSize: '1.8rem',
            marginBottom: '1rem',
            fontFamily: 'var(--font-display)'
          }}>
            ⚠️ Responsible Betting
          </h3>
          <p style={{ 
            color: 'rgba(255, 255, 255, 0.7)',
            fontSize: '1rem',
            lineHeight: '1.6',
            maxWidth: '800px',
            margin: '0 auto'
          }}>
            This is a demo betting platform for F1 Pitwall. Please bet responsibly. 
            Gambling should be entertaining and fun. Never bet more than you can afford to lose.
          </p>
        </div>
      </section>

      {/* Bet Success Toast - Side Notification */}
      {showBetToast && betToastData && (
        <div style={{
          position: 'fixed',
          top: '100px',
          right: '20px',
          zIndex: 10002,
          animation: 'slideInRight 0.5s ease, slideOutRight 0.5s ease 4.5s',
          maxWidth: '400px'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, rgba(20, 20, 30, 0.98), rgba(10, 10, 20, 0.98))',
            borderRadius: '15px',
            padding: '1.5rem',
            border: '2px solid var(--primary-red)',
            boxShadow: '0 15px 40px rgba(225, 6, 0, 0.5), 0 0 30px rgba(225, 6, 0, 0.3)',
            backdropFilter: 'blur(20px)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Animated Background */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, var(--primary-red), #ffd700, var(--primary-red))',
              backgroundSize: '200% 100%',
              animation: 'gradientShift 2s ease infinite'
            }}></div>

            {/* Success Icon */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #00ff00, #00cc00)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                boxShadow: '0 0 20px rgba(0, 255, 0, 0.5)',
                animation: 'pulse 2s ease infinite'
              }}>
                ✅
              </div>
              <div>
                <h3 style={{
                  fontSize: '1.2rem',
                  color: 'var(--white)',
                  fontWeight: '800',
                  margin: 0,
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  Bet Placed!
                </h3>
                <p style={{
                  fontSize: '0.8rem',
                  color: 'rgba(255, 255, 255, 0.6)',
                  margin: 0
                }}>
                  Good luck! 🍀
                </p>
              </div>
            </div>

            {/* Bet Details */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              borderRadius: '10px',
              padding: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.6rem',
                paddingBottom: '0.6rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Race</span>
                <span style={{ color: '#fff', fontWeight: '700', fontSize: '0.85rem' }}>{betToastData.race}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.6rem',
                paddingBottom: '0.6rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Driver</span>
                <span style={{ color: '#fff', fontWeight: '700', fontSize: '0.85rem' }}>🏎️ {betToastData.driver}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.6rem',
                paddingBottom: '0.6rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Bet Type</span>
                <span style={{ color: 'var(--primary-red)', fontWeight: '700', fontSize: '0.85rem' }}>{betToastData.betType}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.6rem',
                paddingBottom: '0.6rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Bet Amount</span>
                <span style={{ color: '#fff', fontWeight: '700', fontSize: '0.9rem' }}>₹{betToastData.amount}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Potential Win</span>
                <span style={{ 
                  color: '#ffd700', 
                  fontWeight: '800', 
                  fontSize: '1rem',
                  textShadow: '0 0 10px rgba(255, 215, 0, 0.5)'
                }}>
                  ₹{betToastData.potentialWin}
                </span>
              </div>
            </div>

            {/* New Balance */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(225, 6, 0, 0.2), rgba(0, 0, 0, 0.4))',
              borderRadius: '10px',
              padding: '0.8rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.3rem' }}>
                New Balance
              </div>
              <div style={{ fontSize: '1.3rem', color: '#fff', fontWeight: '800' }}>
                ₹{betToastData.newBalance}
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={() => setShowBetToast(false)}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                borderRadius: '50%',
                width: '25px',
                height: '25px',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Payment Instructions Modal */}
      {showPaymentInstructions && paymentInstructions && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            backdropFilter: 'blur(10px)',
            animation: 'fadeIn 0.3s ease'
          }}
          onClick={() => setShowPaymentInstructions(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(145deg, rgba(20, 20, 30, 0.98), rgba(10, 10, 20, 0.98))',
              borderRadius: '16px',
              padding: '2rem',
              maxWidth: '500px',
              width: '90%',
              maxHeight: '85vh',
              overflowY: 'auto',
              border: '1px solid rgba(225, 6, 0, 0.3)',
              boxShadow: '0 20px 60px rgba(225, 6, 0, 0.4)',
              animation: 'slideUp 0.3s ease'
            }}
          >
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{ 
                fontSize: '2.5rem', 
                marginBottom: '0.5rem',
                filter: 'drop-shadow(0 0 20px rgba(225, 6, 0, 0.5))'
              }}>
                {paymentInstructions.icon}
              </div>
              <h2 style={{ 
                fontSize: '1.3rem', 
                color: 'var(--white)', 
                marginBottom: '0',
                fontFamily: 'var(--font-display)',
                letterSpacing: '1px',
                textTransform: 'uppercase'
              }}>
                {paymentInstructions.title}
              </h2>
            </div>

            {/* Amount to Send (for crypto) */}
            {paymentInstructions.amount && (
              <div style={{
                background: 'rgba(225, 6, 0, 0.1)',
                border: '2px solid var(--primary-red)',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1rem',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.3rem', textTransform: 'uppercase' }}>
                  Amount to Send
                </div>
                <div style={{ 
                  fontSize: '1.5rem', 
                  color: 'var(--primary-red)', 
                  fontWeight: '700',
                  fontFamily: 'monospace',
                  letterSpacing: '0.5px'
                }}>
                  {paymentInstructions.amount}
                </div>
              </div>
            )}

            {/* Wallet Address (for crypto) */}
            {paymentInstructions.address && (
              <div style={{
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '10px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Wallet Address
                </div>
                <div style={{
                  background: 'rgba(0, 0, 0, 0.5)',
                  padding: '0.8rem',
                  paddingRight: '4rem',
                  borderRadius: '8px',
                  border: '1px dashed rgba(225, 6, 0, 0.3)',
                  fontFamily: 'monospace',
                  fontSize: '0.75rem',
                  color: '#fff',
                  wordBreak: 'break-all',
                  position: 'relative',
                  lineHeight: '1.4'
                }}>
                  {paymentInstructions.address}
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(paymentInstructions.address!);
                      alert('Address copied!');
                    }}
                    style={{
                      position: 'absolute',
                      top: '0.5rem',
                      right: '0.5rem',
                      background: 'var(--primary-red)',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#000',
                      padding: '0.4rem 0.7rem',
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textTransform: 'uppercase'
                    }}
                  >
                    Copy
                  </button>
                </div>
              </div>
            )}

            {/* Instructions List */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              borderRadius: '10px',
              padding: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.8)', marginBottom: '0.8rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                📋 Instructions
              </div>
              {paymentInstructions.instructions.map((instruction, index) => (
                <div 
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.8rem',
                    marginBottom: index < paymentInstructions.instructions.length - 1 ? '0.8rem' : '0',
                    paddingBottom: index < paymentInstructions.instructions.length - 1 ? '0.8rem' : '0',
                    borderBottom: index < paymentInstructions.instructions.length - 1 ? '1px solid rgba(255, 255, 255, 0.1)' : 'none'
                  }}
                >
                  <div style={{
                    minWidth: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    background: 'var(--primary-red)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#000',
                    flexShrink: 0
                  }}>
                    {index + 1}
                  </div>
                  <div style={{ 
                    color: 'rgba(255, 255, 255, 0.9)', 
                    fontSize: '0.85rem',
                    lineHeight: '1.5',
                    fontWeight: instruction.includes(':') ? '700' : '400'
                  }}>
                    {instruction}
                  </div>
                </div>
              ))}
            </div>

            {/* Close Button */}
            <button
              onClick={() => setShowPaymentInstructions(false)}
              style={{
                width: '100%',
                padding: '1rem',
                background: 'linear-gradient(135deg, var(--primary-red), #c40000)',
                border: 'none',
                borderRadius: '12px',
                color: '#000',
                fontSize: '1rem',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                boxShadow: '0 5px 25px rgba(225, 6, 0, 0.4)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 30px rgba(225, 6, 0, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 5px 25px rgba(225, 6, 0, 0.4)';
              }}
            >
              Got It!
            </button>
          </div>
        </div>
      )}

      {/* Payment Success Toast - Bottom Notification */}
      {showPaymentToast && paymentToastData && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10003,
          animation: 'slideInUp 0.5s ease, slideOutDown 0.5s ease 5.5s',
          maxWidth: '500px',
          width: '90%'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, rgba(20, 20, 30, 0.98), rgba(10, 10, 20, 0.98))',
            borderRadius: '15px',
            padding: '1.5rem',
            border: '2px solid var(--primary-red)',
            boxShadow: '0 15px 40px rgba(225, 6, 0, 0.5), 0 0 30px rgba(225, 6, 0, 0.3)',
            backdropFilter: 'blur(20px)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Animated Background */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, var(--primary-red), #ffd700, var(--primary-red))',
              backgroundSize: '200% 100%',
              animation: 'gradientShift 2s ease infinite'
            }}></div>

            {/* Success Icon */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #00ff00, #00cc00)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                boxShadow: '0 0 20px rgba(0, 255, 0, 0.5)',
                animation: 'pulse 2s ease infinite'
              }}>
                ✅
              </div>
              <div>
                <h3 style={{
                  fontSize: '1.2rem',
                  color: 'var(--white)',
                  fontWeight: '800',
                  margin: 0,
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  Payment Proof Sent!
                </h3>
                <p style={{
                  fontSize: '0.8rem',
                  color: 'rgba(255, 255, 255, 0.6)',
                  margin: 0
                }}>
                  Awaiting admin verification
                </p>
              </div>
            </div>

            {/* Payment Details */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              borderRadius: '10px',
              padding: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.6rem',
                paddingBottom: '0.6rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Amount</span>
                <span style={{ color: '#ffd700', fontWeight: '700', fontSize: '0.9rem' }}>₹{parseFloat(paymentToastData.amount).toFixed(2)}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '0.6rem',
                paddingBottom: '0.6rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Method</span>
                <span style={{ color: '#fff', fontWeight: '700', fontSize: '0.85rem' }}>{paymentToastData.method}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.85rem' }}>Transaction ID</span>
                <span style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.75rem', fontFamily: 'monospace' }}>{paymentToastData.transactionId}</span>
              </div>
            </div>

            {/* Status Message */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.1), rgba(0, 0, 0, 0.4))',
              borderRadius: '10px',
              padding: '0.8rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '0.3rem' }}>
                ⏳ Waiting for Admin Approval
              </div>
              <div style={{ fontSize: '0.8rem', color: '#fff', fontWeight: '600' }}>
                Balance will be credited in 5-10 minutes
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={() => setShowPaymentToast(false)}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                borderRadius: '50%',
                width: '25px',
                height: '25px',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

export default Bet;
