
import React, { useState, useMemo, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { CreditCard, Transaction, SpendingCategory } from './types';
import { storage } from './utils/storage';
import { Button } from './components/Button';
import { Stats } from './components/Stats';
import { AIAdvisor } from './components/AIAdvisor';
import { CardForm } from './components/CardForm';
import { SpendingForm } from './components/SpendingForm';
import { PaymentForm } from './components/PaymentForm';
import { HistoryModal } from './components/HistoryModal';
import { Sidebar } from './components/Sidebar';

const App = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'history'>('overview');
  const [privacyMode, setPrivacyMode] = useState(false);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [isSpendModalOpen, setIsSpendModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);

  useEffect(() => {
    setCards(storage.loadCards());
    setTransactions(storage.loadTransactions());
  }, []);

  useEffect(() => {
    storage.saveCards(cards);
    storage.saveTransactions(transactions);
  }, [cards, transactions]);

  const stats = useMemo(() => {
    const totalLimit = cards.reduce((a, b) => a + b.totalLimit, 0);
    const totalUsed = cards.reduce((a, b) => a + b.usedAmount, 0);
    return { totalLimit, totalUsed, totalRemaining: totalLimit - totalUsed };
  }, [cards]);

  const handleCardSubmit = (data: any) => {
    if (editingCard) {
      setCards(cards.map(c => c.id === editingCard.id ? { ...data, id: c.id } : c));
    } else {
      setCards([...cards, { ...data, id: crypto.randomUUID() }]);
    }
    setIsCardModalOpen(false);
    setEditingCard(null);
  };

  const formatCurrency = (val: number) => privacyMode ? '••••••' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(val);

  return (
    <div className="flex min-h-screen bg-slate-50/80">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} privacyMode={privacyMode} setPrivacyMode={setPrivacyMode} />

      <main className="flex-1 p-6 lg:p-12 max-w-7xl mx-auto w-full">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Finans Yönetimi</h1>
            <p className="text-sm font-medium text-slate-400">Tüm şirket kartları ve harcamalar tek tabloda.</p>
          </div>
          <Button onClick={() => { setEditingCard(null); setIsCardModalOpen(true); }} className="bg-slate-900 text-white hover:bg-black rounded-2xl px-6 border-none">
            + Kart Kaydet
          </Button>
        </header>

        {activeTab === 'overview' ? (
          <div className="space-y-6 animate-in fade-in duration-300">
            <Stats stats={stats} privacyMode={privacyMode} />
            
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                      <th className="px-8 py-5">Kart / Banka</th>
                      <th className="px-8 py-5 text-right">Limit</th>
                      <th className="px-8 py-5 text-right">Borç</th>
                      <th className="px-8 py-5 text-right">Müsait</th>
                      <th className="px-8 py-5 text-center">Ödeme Günü</th>
                      <th className="px-8 py-5 text-right">Aksiyonlar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {cards.map(card => {
                      const remaining = card.totalLimit - card.usedAmount;
                      const usagePerc = (card.usedAmount / card.totalLimit) * 100;
                      return (
                        <tr key={card.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-8 py-6">
                            <p className="font-bold text-slate-800">{card.cardName}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">{card.bank}</p>
                          </td>
                          <td className="px-8 py-6 text-right font-mono text-sm text-slate-500">
                            {formatCurrency(card.totalLimit)}
                          </td>
                          <td className="px-8 py-6 text-right">
                            <p className="font-mono font-bold text-red-500 text-sm">{formatCurrency(card.usedAmount)}</p>
                            <div className="w-20 h-1 bg-slate-100 rounded-full mt-1 ml-auto overflow-hidden">
                              <div className={`h-full ${usagePerc > 80 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, usagePerc)}%` }} />
                            </div>
                          </td>
                          <td className="px-8 py-6 text-right font-mono font-bold text-emerald-600 text-sm">
                            {formatCurrency(remaining)}
                          </td>
                          <td className="px-8 py-6 text-center">
                            <span className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-slate-500">AYIN {card.dueDay}. GÜNÜ</span>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setSelectedCard(card); setIsSpendModalOpen(true); }} className="w-8 h-8 flex items-center justify-center bg-slate-100 hover:bg-emerald-600 hover:text-white rounded-lg transition-all" title="Harcama Ekle">💸</button>
                              <button onClick={() => { setSelectedCard(card); setIsPayModalOpen(true); }} className="w-8 h-8 flex items-center justify-center bg-slate-100 hover:bg-blue-600 hover:text-white rounded-lg transition-all" title="Ödeme Yap">💳</button>
                              <button onClick={() => { setEditingCard(card); setIsCardModalOpen(true); }} className="w-8 h-8 flex items-center justify-center bg-slate-100 hover:bg-slate-900 hover:text-white rounded-lg transition-all" title="Düzenle">✏️</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {cards.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-20 text-center text-slate-300 font-bold uppercase text-[10px] tracking-widest">Kayıtlı kart bulunmuyor</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <AIAdvisor cards={cards} transactions={transactions} />
          </div>
        ) : (
          <HistoryModal 
            isOpen={true} 
            card={null} 
            cards={cards} 
            transactions={transactions} 
            onDeleteTransaction={(id) => {
               const tx = transactions.find(t => t.id === id);
               if(!tx) return;
               setTransactions(transactions.filter(t => t.id !== id));
               setCards(cards.map(c => c.id === tx.cardId ? { ...c, usedAmount: tx.type === 'spending' ? c.usedAmount - tx.amount : c.usedAmount + tx.amount } : c));
            }} 
            onClose={() => setActiveTab('overview')} 
          />
        )}
      </main>

      <CardForm isOpen={isCardModalOpen} initialData={editingCard} onSubmit={handleCardSubmit} onCancel={() => setIsCardModalOpen(false)} />
      <SpendingForm 
        isOpen={isSpendModalOpen} 
        card={selectedCard} 
        onSubmit={(amt, desc, cat) => {
          if(!selectedCard) return;
          const newTx: Transaction = { id: crypto.randomUUID(), cardId: selectedCard.id, amount: amt, description: desc, date: new Date().toISOString(), type: 'spending', category: cat };
          setTransactions([newTx, ...transactions]);
          setCards(cards.map(c => c.id === selectedCard.id ? { ...c, usedAmount: c.usedAmount + amt } : c));
          setIsSpendModalOpen(false);
        }} 
        onCancel={() => setIsSpendModalOpen(false)} 
      />
      <PaymentForm 
        isOpen={isPayModalOpen} 
        card={selectedCard} 
        onSubmit={(amt, desc) => {
          if(!selectedCard) return;
          const newTx: Transaction = { id: crypto.randomUUID(), cardId: selectedCard.id, amount: amt, description: desc, date: new Date().toISOString(), type: 'payment' };
          setTransactions([newTx, ...transactions]);
          setCards(cards.map(c => c.id === selectedCard.id ? { ...c, usedAmount: c.usedAmount - amt } : c));
          setIsPayModalOpen(false);
        }} 
        onCancel={() => setIsPayModalOpen(false)} 
      />
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
