import React, { useEffect, useState } from 'react';

interface PendingDeposit {
  id: number;
  userId: string; // email
  userName: string;
  amount: number;
  transactionId: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface WithdrawalRequest {
  id: number;
  userId: string; // email
  userName: string;
  amount: number;
  upiId: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
}

const ADMIN_SECRET = 'PITWALL-ADMIN'; // change if needed or move to env

const Admin: React.FC = () => {
  const [deposits, setDeposits] = useState<PendingDeposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [isAuthed, setIsAuthed] = useState<boolean>(() => localStorage.getItem('admin_authed') === 'true');
  const [secretInput, setSecretInput] = useState('');

  const loadData = () => {
    const d = JSON.parse(localStorage.getItem('pendingDeposits') || '[]') as PendingDeposit[];
    const w = JSON.parse(localStorage.getItem('withdrawalRequests') || '[]') as WithdrawalRequest[];
    setDeposits(d);
    setWithdrawals(w);
  };

  useEffect(() => {
    loadData();
    // auto-refresh to pick up new requests created from other pages/tabs
    const intervalId = setInterval(loadData, 3000);
    return () => clearInterval(intervalId);
  }, []);

  const saveDeposits = (next: PendingDeposit[]) => {
    localStorage.setItem('pendingDeposits', JSON.stringify(next));
    setDeposits(next);
  };

  const saveWithdrawals = (next: WithdrawalRequest[]) => {
    localStorage.setItem('withdrawalRequests', JSON.stringify(next));
    setWithdrawals(next);
  };

  const creditUserBalance = (email: string, amount: number) => {
    const key = `balance_${email}`;
    const prev = parseFloat(localStorage.getItem(key) || '0');
    localStorage.setItem(key, String(prev + amount));
  };

  const addUserTransaction = (
    email: string,
    tx: { id: number; type: string; amount: number; status: string; description: string; transactionId?: string }
  ) => {
    const key = `transactions_${email}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    localStorage.setItem(key, JSON.stringify([ { ...tx, date: new Date().toISOString() }, ...existing ]));
  };

  const approveDeposit = (id: number) => {
    const dep = deposits.find((d) => d.id === id);
    if (dep) {
      creditUserBalance(dep.userId, dep.amount);
      addUserTransaction(dep.userId, {
        id: dep.id,
        type: 'deposit',
        amount: dep.amount,
        status: 'completed',
        description: `Deposit approved (Txn: ${dep.transactionId})`,
        transactionId: dep.transactionId,
      });
    }
    const remaining: PendingDeposit[] = deposits.filter((d) => d.id !== id);
    saveDeposits(remaining);
  };

  const rejectDeposit = (id: number) => {
    const dep = deposits.find((d) => d.id === id);
    if (dep) {
      addUserTransaction(dep.userId, {
        id: dep.id,
        type: 'deposit',
        amount: dep.amount,
        status: 'rejected',
        description: `Deposit rejected (Txn: ${dep.transactionId})`,
        transactionId: dep.transactionId,
      });
    }
    const remaining: PendingDeposit[] = deposits.filter((d) => d.id !== id);
    saveDeposits(remaining);
  };

  const approveWithdrawal = (id: number) => {
    const wd = withdrawals.find((w) => w.id === id);
    if (wd) {
      addUserTransaction(wd.userId, {
        id: wd.id,
        type: 'withdrawal',
        amount: wd.amount,
        status: 'completed',
        description: `Withdrawal approved to ${wd.upiId}`,
      });
    }
    const remaining: WithdrawalRequest[] = withdrawals.filter((w) => w.id !== id);
    saveWithdrawals(remaining);
  };

  const rejectWithdrawal = (id: number) => {
    const wd = withdrawals.find((w) => w.id === id);
    if (wd) {
      // refund amount since we deducted at request time
      creditUserBalance(wd.userId, wd.amount);
      addUserTransaction(wd.userId, {
        id: wd.id,
        type: 'withdrawal',
        amount: wd.amount,
        status: 'rejected',
        description: `Withdrawal rejected (refunded)`,
      });
    }
    const remaining: WithdrawalRequest[] = withdrawals.filter((w) => w.id !== id);
    saveWithdrawals(remaining);
  };

  return (
    <main>
      {!isAuthed && (
        <section className="hero" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #1a0505 100%)' }}>
          <div className="hero-content" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
            <h1 className="hero-title">Admin Access</h1>
            <p className="hero-subtitle">Enter admin secret to continue</p>
            <div style={{ marginTop: 16 }}>
              <input
                type="password"
                value={secretInput}
                onChange={(e) => setSecretInput(e.target.value)}
                placeholder="Enter admin secret"
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'rgba(0,0,0,0.4)',
                  color: '#fff',
                  width: 260,
                  marginRight: 8
                }}
              />
              <button
                onClick={() => {
                  if (secretInput === ADMIN_SECRET) {
                    localStorage.setItem('admin_authed', 'true');
                    setIsAuthed(true);
                  } else {
                    alert('Invalid secret');
                  }
                }}
                style={{ padding: '0.8rem 1.2rem', border: 0, borderRadius: 10, background: 'var(--primary-red)', color: '#000', fontWeight: 800 }}
              >
                Unlock
              </button>
            </div>
          </div>
        </section>
      )}

      {isAuthed && (
      <>
      <section className="hero" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #1a0505 100%)' }}>
        <div className="hero-content" style={{ textAlign: 'center', padding: '2rem' }}>
          <div className="hero-badge">ADMIN PANEL</div>
          <h1 className="hero-title">Payments & Withdrawals</h1>
          <p className="hero-subtitle">Approve or reject user requests</p>
          <button onClick={() => { localStorage.removeItem('admin_authed'); setIsAuthed(false); }} style={{ marginTop: 8, padding: '0.4rem 0.8rem', borderRadius: 8, border: 0, background: 'rgba(255,255,255,0.1)', color: '#fff' }}>Lock</button>
        </div>
      </section>

      <section style={{ padding: '2rem 5%' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          <div>
            <h2 style={{ color: 'var(--white)' }}>Pending Deposits</h2>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button onClick={loadData} style={{ padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.1)', border: 0, borderRadius: 8, color: '#fff' }}>Refresh</button>
              <button onClick={() => { saveDeposits([]); }} style={{ padding: '0.5rem 1rem', background: '#552222', border: 0, borderRadius: 8, color: '#fff' }}>Clear All</button>
            </div>
            {deposits.length === 0 ? (
              <p style={{ color: 'var(--gray-400)' }}>No deposits.</p>
            ) : (
              deposits.map((d) => (
                <div key={d.id} style={{
                  background: 'rgba(225,6,0,0.06)',
                  border: '1px solid rgba(225,6,0,0.3)',
                  borderRadius: 12,
                  padding: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--white)' }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{d.userName}</div>
                      <div style={{ fontSize: 12, opacity: 0.7 }}>{d.userId}</div>
                    </div>
                    <div style={{ fontWeight: 800 }}>₹{d.amount.toFixed(2)}</div>
                  </div>
                  <div style={{ color: 'var(--gray-300)', fontSize: 13, marginTop: 4 }}>Txn: {d.transactionId}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button onClick={() => approveDeposit(d.id)} style={{ padding: '0.6rem 1rem', background: '#00aa00', border: 0, borderRadius: 8, color: '#fff', fontWeight: 700 }}>Approve</button>
                    <button onClick={() => rejectDeposit(d.id)} style={{ padding: '0.6rem 1rem', background: '#aa0000', border: 0, borderRadius: 8, color: '#fff', fontWeight: 700 }}>Reject</button>
                  </div>
                </div>
              ))
            )}
          </div>
          <div>
            <h2 style={{ color: 'var(--white)' }}>Withdrawal Requests</h2>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button onClick={loadData} style={{ padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.1)', border: 0, borderRadius: 8, color: '#fff' }}>Refresh</button>
              <button onClick={() => { saveWithdrawals([]); }} style={{ padding: '0.5rem 1rem', background: '#224422', border: 0, borderRadius: 8, color: '#fff' }}>Clear All</button>
            </div>
            {withdrawals.length === 0 ? (
              <p style={{ color: 'var(--gray-400)' }}>No withdrawals.</p>
            ) : (
              withdrawals.map((w) => (
                <div key={w.id} style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 12,
                  padding: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--white)' }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{w.userName}</div>
                      <div style={{ fontSize: 12, opacity: 0.7 }}>{w.userId}</div>
                    </div>
                    <div style={{ fontWeight: 800 }}>₹{w.amount.toFixed(2)}</div>
                  </div>
                  <div style={{ color: 'var(--gray-300)', fontSize: 13, marginTop: 4 }}>UPI: {w.upiId}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button onClick={() => approveWithdrawal(w.id)} style={{ padding: '0.6rem 1rem', background: '#00aa00', border: 0, borderRadius: 8, color: '#fff', fontWeight: 700 }}>Approve</button>
                    <button onClick={() => rejectWithdrawal(w.id)} style={{ padding: '0.6rem 1rem', background: '#aa0000', border: 0, borderRadius: 8, color: '#fff', fontWeight: 700 }}>Reject</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
      </>
      )}
    </main>
  );
};

export default Admin;


