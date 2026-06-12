import React, { useState, useEffect, useRef } from 'react';
import { 
  Gamepad2, 
  ShoppingBag, 
  Users, 
  LifeBuoy, 
  Play, 
  Tv, 
  Settings, 
  PlusCircle, 
  MessageSquare, 
  Send, 
  Volume2, 
  ShieldAlert, 
  CheckCircle, 
  Clock, 
  ArrowRight, 
  Search, 
  Sparkles, 
  Plus, 
  Coins, 
  RefreshCw,
  Computer,
  Wifi,
  ChevronRight,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Game, Message, SupportTicket, CloudSessionConfig } from './types';
import { GAMES_CATALOG } from './data';

// Import our custom interactive canvas cloud games!
import SpaceRanger from './games/SpaceRanger';
import CyberDash from './games/CyberDash';
import PuzzleGame from './games/PuzzleGame';
import CounterStrikeMini from './games/CounterStrikeMini';
import HalfLife3Mini from './games/HalfLife3Mini';
import Stalker2Mini from './games/Stalker2Mini';
import DotaTwoMini from './games/DotaTwoMini';

export default function App() {
  // Navigation: 'store' | 'library' | 'friends' | 'tickets'
  const [activeTab, setActiveTab] = useState<'store' | 'library' | 'friends' | 'tickets'>('store');
  
  // Game database state
  const [games, setGames] = useState<Game[]>(GAMES_CATALOG);
  const [selectedGameId, setSelectedGameId] = useState<string>('space_ranger');
  const [purchasedIds, setPurchasedIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('purchased_games');
    // Pre-add free game and CS2 for a realistic populated starting user library!
    return saved ? JSON.parse(saved) : ['space_ranger', 'gabe_puzzle', 'cs2_f2p'];
  });
  
  // Virtual Balance Wallet
  const [walletBalance, setWalletBalance] = useState<number>(() => {
    return Number(localStorage.getItem('steam_wallet_balance') || '250');
  });

  // Playtime stats tracking (seconds played, saved in local state)
  const [playtimes, setPlaytimes] = useState<{ [gameId: string]: number }>({
    space_ranger: 120,
    cyber_dash: 0,
    gabe_puzzle: 25,
    cs2_f2p: 4500,
    hl3_pre: 0
  });

  // Direct Friends Chat State
  const [activeChatFriend, setActiveChatFriend] = useState<'gabe' | 'support' | 'friend_bogdan'>('gabe');
  const [friendChats, setFriendChats] = useState<{ [friendId: string]: Message[] }>({
    gabe: [
      { id: '1', senderId: 'gabe', senderName: 'Ґейб Ньюелл', text: 'Привіт! Я засновник Valve та творець Steam. Радий бачити тебе у нашому новому клієнті Vapor UA. Як справи? Очікуєш на запуск літнього розпродажу?', timestamp: '14:02' }
    ],
    support: [
      { id: '1', senderId: 'support', senderName: 'Спеціаліст підтримки Vapor', text: 'Добрий день геймере! Я штучний бот підтримки Steam. Якщо у вас є проблеми з тікетом, фінансами або хмарними іграми, звертайтеся сюди або у розділ Тікетів.', timestamp: '13:50' }
    ],
    friend_bogdan: [
      { id: '1', senderId: 'friend_bogdan', senderName: 'Бодя (CS:GO Bro)', text: 'Йоу, бро! Підеш сьогодні в мм катати? Я якраз скін новий на калаш вибив з сундука, треба протестирувати!', timestamp: '14:00' }
    ]
  });
  const [typedMessage, setTypedMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Tickets state
  const [tickets, setTickets] = useState<SupportTicket[]>([
    {
      id: 'TCK-1042',
      category: 'gabe_ Newell',
      subject: 'Коли вийде Half-Life 3??',
      initialMessage: 'Пане Габене, я чекаю на третю частину все своє життя. Усі мої друзі вже виросли, а HL3 все ще немає. Дайте хоча б pre-alpha білд пограти!',
      status: 'processing',
      createdAt: '06.06.2026',
      replies: [
        { id: 'tr-1', senderName: 'Support Agent #804', senderRole: 'support', text: 'Дякуємо за ваше щире очікування! Роботи над секретними проектами тривають безупинно. Слідкуйте за новинами в клієнті Vapor.', timestamp: '06.06.2026 14:05' }
      ]
    },
    {
      id: 'TCK-0921',
      category: 'technical',
      subject: 'Низький бітрейт у хмарному стрімінгу через браузер',
      initialMessage: 'При грі в Space Ranger через київський сервер картинка стрибає. Що мені робити?',
      status: 'resolved',
      createdAt: '05.06.2026',
      replies: [
        { id: 'tr-1', senderName: 'Support Agent #112', senderRole: 'support', text: 'Вітаємо! Перевірте можливість увімкнути 5 GHz Wi-Fi або LAN підключення. Також ви можете перемкнути бітрейт у повзунку хмарного відтворення на 30 Mbps для балансу навантаження.', timestamp: '05.06.2026 11:20' },
        { id: 'tr-2', senderName: 'Користувач (Ви)', senderRole: 'user', text: 'Дякую, підключив LAN-кабель і тепер стрім літає без затримок!', timestamp: '05.06.2026 12:00' }
      ]
    }
  ]);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('TCK-1042');
  
  // Create ticket modal/form state
  const [showCreateTicketModal, setShowCreateTicketModal] = useState(false);
  const [newTicketSubject, setNewTicketSubject] = useState('');
  const [newTicketCategory, setNewTicketCategory] = useState<'technical' | 'billing' | 'account' | 'gabe_ Newell' | 'other'>('technical');
  const [newTicketMessage, setNewTicketMessage] = useState('');
  const [ticketReplyTyped, setTicketReplyTyped] = useState('');
  const [isTicketReplying, setIsTicketReplying] = useState(false);

  // Cloud Stream Simulator State
  const [isPlayingCloud, setIsPlayingCloud] = useState(false);
  const [cloudActiveGame, setCloudActiveGame] = useState<Game | null>(null);
  const [cloudConfig, setCloudConfig] = useState<CloudSessionConfig>({
    serverLocation: 'Kyiv Core Server (Ping: 4ms)',
    bitrateMbps: 30,
    showFpsOverlay: true,
    simulatedPingMs: 7
  });
  const [simulateCrtEffect, setSimulateCrtEffect] = useState(false);
  const [simulatedPacketLoss, setSimulatedPacketLoss] = useState(0);

  // Playtime interval calculator
  useEffect(() => {
    let interval: any;
    if (isPlayingCloud && cloudActiveGame) {
      interval = setInterval(() => {
        setPlaytimes(prev => ({
          ...prev,
          [cloudActiveGame.id]: (prev[cloudActiveGame.id] || 0) + 1
        }));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlayingCloud, cloudActiveGame]);

  // Sync state data to localStorage
  useEffect(() => {
    localStorage.setItem('purchased_games', JSON.stringify(purchasedIds));
  }, [purchasedIds]);

  useEffect(() => {
    localStorage.setItem('steam_wallet_balance', String(walletBalance));
  }, [walletBalance]);

  // Sound FX using Web Audio API
  const playSound = (freq: number, duration: number) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  };

  // Top up Wallet
  const handleAddFunds = () => {
    setWalletBalance(prev => prev + 250);
    playSound(587.33, 0.15); // D5 pitch
  };

  // Handle game purchase
  const handlePurchaseGame = (game: Game) => {
    if (purchasedIds.includes(game.id)) return;
    if (walletBalance < game.price) {
      alert(`Недостатньо коштів на гаманці Vapor! Будь ласка, натисніть "Поповнити Баланс" зверху.\nВартість ігри: ${game.price} ₴\nВаш баланс: ${walletBalance} ₴`);
      playSound(220, 0.3); // Low alarm pitch
      return;
    }
    setWalletBalance(prev => prev - game.price);
    setPurchasedIds(prev => [...prev, game.id]);
    playSound(440, 0.1);
    
    // Automatically trigger Gabe reaction if they bought Half Life 3 Pre-Alpha!
    if (game.id === 'hl3_pre') {
      setTimeout(() => {
        setFriendChats(prev => {
          const gabeHistory = prev.gabe;
          return {
            ...prev,
            gabe: [
              ...gabeHistory,
              {
                id: String(Date.now()),
                senderId: 'gabe',
                senderName: 'Ґейб Ньюелл',
                text: 'ОГО! Дівчата та хлопці, ви щойно оформили замовлення на Half-Life 3! Це неймовірний вчинок. Я особисто додав лімітовану копію у вашу бібліотеку хмари. Сподіваюся, ти розберешся з нашими вентилями у Gabe\'s Valve Puzzle, поки ми дописуємо фінальний сюжет!',
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ]
          };
        });
      }, 1000);
    }
  };

  // Direct Chat Submission logic
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim()) return;

    const userMessage: Message = {
      id: String(Date.now()),
      senderId: 'user',
      senderName: 'Ви',
      text: typedMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const friendId = activeChatFriend;
    const history = friendChats[friendId] || [];
    const updatedChats = [...history, userMessage];

    setFriendChats(prev => ({ ...prev, [friendId]: updatedChats }));
    setTypedMessage('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId: friendId, message: userMessage.text, history })
      });
      const data = await response.json();
      
      const serverReplies: Message = {
        id: String(Date.now() + 1),
        senderId: friendId,
        senderName: friendId === 'gabe' ? 'Ґейб Ньюелл' : friendId === 'support' ? 'Техпідтримка Steam' : 'Бодя',
        text: data.text || 'Відбувся мережевий розрив кран-вентилів Steam.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setFriendChats(prev => ({ ...prev, [friendId]: [...prev[friendId], serverReplies] }));
      playSound(480, 0.08);
    } catch (err) {
      console.error(err);
      setFriendChats(prev => ({
        ...prev,
        [friendId]: [
          ...prev[friendId],
          {
            id: String(Date.now() + 1),
            senderId: friendId,
            senderName: 'Сервіс Steam',
            text: 'Вибачте, сервери чатів перевантажені через літній розпродаж. Будь ласка, спробуйте пізніше.',
            timestamp: 'Зараз'
          }
        ]
      }));
    } finally {
      setIsTyping(false);
    }
  };

  // Ticket conversation replies submission logic
  const handleTicketReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketReplyTyped.trim()) return;

    const ticket = tickets.find(t => t.id === selectedTicketId);
    if (!ticket) return;

    const userMsg = {
      id: String(Date.now()),
      senderName: 'Користувач (Ви)',
      senderRole: 'user' as const,
      text: ticketReplyTyped,
      timestamp: new Date().toLocaleString()
    };

    const updatedReplies = [...ticket.replies, userMsg];
    setTickets(prev => prev.map(t => t.id === selectedTicketId ? { ...t, replies: updatedReplies } : t));
    setTicketReplyTyped('');
    setIsTicketReplying(true);

    try {
      const response = await fetch('/api/tickets/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket, userMessage: userMsg.text })
      });
      const data = await response.json();

      const supportMsg = {
        id: String(Date.now() + 1),
        senderName: 'Адміністратор підтримки UA',
        senderRole: 'support' as const,
        text: data.text || 'Запит отримано, очікуйте валідації мережевого коду.',
        timestamp: new Date().toLocaleString()
      };

      setTickets(prev => prev.map(t => t.id === selectedTicketId ? { 
        ...t, 
        replies: [...updatedReplies, supportMsg], 
        status: data.statusChange || 'processing' 
      } : t));
      playSound(520, 0.1);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTicketReplying(false);
    }
  };

  // Submit new Ticket Modal form logic
  const handleCreateTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketSubject.trim() || !newTicketMessage.trim()) return;

    const newTicket: SupportTicket = {
      id: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
      category: newTicketCategory,
      subject: newTicketSubject,
      initialMessage: newTicketMessage,
      status: 'assigned',
      createdAt: new Date().toLocaleDateString(),
      replies: [
        {
          id: 'reply-init',
          senderName: 'Авто-Асистент Support Robot',
          senderRole: 'support',
          text: `Вітаємо! Ваш тікет успішно зареєстровано за категорією "${newTicketCategory.toUpperCase()}". Відповідь надійде від спеціаліста найближчим часом.`,
          timestamp: new Date().toLocaleString()
        }
      ]
    };

    setTickets(prev => [newTicket, ...prev]);
    setSelectedTicketId(newTicket.id);
    setShowCreateTicketModal(false);
    setNewTicketSubject('');
    setNewTicketMessage('');
    setActiveTab('tickets');
    playSound(620, 0.12);
  };

  // Utility to format playtime seconds cleanly
  const formatPlaytime = (seconds: number) => {
    if (seconds < 60) return `${seconds} сек`;
    const mins = Math.floor(seconds / 60);
    return mins < 60 ? `${mins} хв` : `${(mins / 60).toFixed(1)} год`;
  };

  // Fire up custom browser-based cloud stream interface
  const launchCloudStream = (game: Game) => {
    setCloudActiveGame(game);
    setIsPlayingCloud(true);
    // Give varying ping based on game location / network layout
    const basePing = game.id === 'cyber_dash' ? 12 : 7;
    setCloudConfig(prev => ({
      ...prev,
      simulatedPingMs: basePing + Math.floor(Math.random() * 4)
    }));
    playSound(880, 0.2); // Success high chime
  };

  const activeSelectedGame = games.find(g => g.id === selectedGameId) || games[0];

  return (
    <div className="min-h-screen bg-[#171a21] text-[#93b2d1] font-sans flex flex-col antialiased">
      
      {/* GLOBAL NAVIGATION HEADER */}
      <header className="bg-[#171a21] border-b border-[#2a475e]/20 px-4 py-3 sticky top-0 z-40 select-none shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-tr from-[#66c0f4] to-[#12538c] rounded-lg flex items-center justify-center text-white font-black text-xl shadow-lg shadow-sky-500/10">
                λ
              </div>
              <div>
                <span className="font-display font-bold tracking-widest text-lg text-white">VAPOR</span>
                <span className="text-xs text-[#66c0f4] block -mt-1 font-mono font-medium">STEAM UA CLONE</span>
              </div>
            </div>
            
            <div className="hidden sm:flex items-center gap-2 bg-[#1b2838] px-3 py-1 rounded border border-[#2a475e]/30 font-mono text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
              <span className="text-[#66c0f4] font-semibold">24,389,012</span>
              <span className="text-slate-500">онлайн</span>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end md:self-auto">
            <div className="flex items-center gap-2 bg-[#1b2838] px-4 py-2 rounded-lg border border-[#2a475e]/40">
              <Coins className="w-4 h-4 text-amber-500" />
              <span className="text-xs text-slate-400">Гаманець:</span>
              <span className="text-sm text-amber-400 font-bold font-mono">{walletBalance} ₴</span>
              <button 
                onClick={handleAddFunds}
                title="Поповнити Vapor гаманець на 250₴"
                className="ml-2 w-5 h-5 bg-amber-500 hover:bg-amber-400 text-[#171a21] rounded-full flex items-center justify-center cursor-pointer transition duration-150 transform hover:scale-110 shadow"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* TABS NAVBAR */}
      <nav className="bg-[#1b2838]/60 border-b border-[#2a475e]/15 select-none sticky top-[61px] z-30">
        <div className="max-w-7xl mx-auto px-4 flex gap-1 sm:gap-4 overflow-x-auto">
          
          <button 
            onClick={() => { setActiveTab('store'); setIsPlayingCloud(false); }}
            className={`flex items-center gap-2 px-3 py-4 border-b-2 font-sans text-xs uppercase font-bold tracking-widest transition duration-150 cursor-pointer relative
              ${activeTab === 'store' ? 'border-[#66c0f4] text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            <ShoppingBag className="w-4 h-4 text-blue-500" />
            Крамниця Ігор
          </button>

          <button 
            onClick={() => { setActiveTab('library'); }}
            className={`flex items-center gap-2 px-3 py-4 border-b-2 font-sans text-xs uppercase font-bold tracking-widest transition duration-150 cursor-pointer relative
              ${activeTab === 'library' ? 'border-[#66c0f4] text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            <Gamepad2 className="w-4 h-4 text-blue-500" />
            Бібліотека ({purchasedIds.length})
            {isPlayingCloud && (
              <span className="absolute -top-1 -right-1 bg-blue-600 text-white font-bold text-[8px] px-1 py-0.5 rounded-full animate-bounce">
                LIVE
              </span>
            )}
          </button>

          <button 
            onClick={() => { setActiveTab('friends'); setIsPlayingCloud(false); }}
            className={`flex items-center gap-2 px-3 py-4 border-b-2 font-sans text-xs uppercase font-bold tracking-widest transition duration-150 cursor-pointer
              ${activeTab === 'friends' ? 'border-[#66c0f4] text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            <Users className="w-4 h-4 text-blue-500" />
            Чат з Друзями / Габеном
          </button>

          <button 
            onClick={() => { setActiveTab('tickets'); setIsPlayingCloud(false); }}
            className={`flex items-center gap-2 px-3 py-4 border-b-2 font-sans text-xs uppercase font-bold tracking-widest transition duration-150 cursor-pointer
              ${activeTab === 'tickets' ? 'border-[#66c0f4] text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            <LifeBuoy className="w-4 h-4 text-blue-500" />
            Тікети & Підтримка
          </button>

        </div>
      </nav>

      {/* CORE FRAME LAYOUT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col gap-6">
        
        {/* TAB WORKSPACES CONTENT CAROUSELS */}
        <AnimatePresence mode="wait">
          
          {/* TAB 1: STORE VIEW */}
          {activeTab === 'store' && (
            <motion.div
              key="store"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {/* Product Store selection list */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-4">
                  <h2 className="font-display font-medium text-lg text-white">Рекомендоване та Актуальне</h2>
                  <span className="text-xs text-sky-400 font-mono">ЛІТНІ ПРЕДЛОЖЕННЯ</span>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {games.map((g) => {
                    const alreadyPurchased = purchasedIds.includes(g.id);
                    return (
                      <div 
                        key={g.id}
                        onClick={() => setSelectedGameId(g.id)}
                        className={`bg-[#1b2838]/80 hover:bg-[#203045] p-4 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow hover:shadow-cyan-900/10
                          ${selectedGameId === g.id ? 'border-[#66c0f4] bg-[#22354c]' : 'border-[#2a475e]/20'}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-[#171a21] border border-[#2a475e]/30 rounded-lg flex items-center justify-center text-2xl select-none">
                            {g.bannerUrl}
                          </div>
                          <div>
                            <h3 className="font-display font-bold text-sm text-white">{g.title}</h3>
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest">{g.genre}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 self-end sm:self-auto">
                          {alreadyPurchased && (
                            <span className="bg-[#5c7e10]/20 text-[#a3cf06] font-mono text-[9px] uppercase px-2 py-1 rounded border border-[#a3cf06]/20 font-bold">
                              В БІБЛІОТЕЦІ
                            </span>
                          )}
                          <div className="text-right">
                            <span className="text-xs text-slate-400 block font-light">Ціна:</span>
                            <span className="text-sm text-[#acf] font-bold font-mono">
                              {g.price === 0 ? 'Безкоштовно' : `${g.price} ₴`}
                            </span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-500" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Product Store Detail Card side-panel */}
              <div className="lg:col-span-1">
                <div className="bg-[#1b2838]/90 border border-[#2a475e]/40 p-5 rounded-2xl space-y-5 sticky top-[140px] shadow-2xl">
                  
                  <div className="flex items-center gap-3">
                    <span className="text-4xl select-none">{activeSelectedGame.bannerUrl}</span>
                    <div>
                      <h3 className="font-display font-bold text-base text-white">{activeSelectedGame.title}</h3>
                      <p className="text-[10px] text-slate-400 tracking-wider uppercase font-mono">{activeSelectedGame.genre}</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-white/5 pb-1">
                      <span className="text-slate-400">Рейтинг:</span>
                      <span className="text-amber-400 font-bold">⭐ {activeSelectedGame.rating} / 5.0</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1">
                      <span className="text-slate-400">Розробник:</span>
                      <span className="text-white">{activeSelectedGame.developer}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Реліз:</span>
                      <span className="text-white font-mono">{activeSelectedGame.releaseDate}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-white block">Про цю гру:</span>
                    <p className="text-slate-400 text-xs leading-relaxed">{activeSelectedGame.detailedDescription}</p>
                  </div>

                  {/* GAME SCREENSHOTS */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Скріншоти стрімінгового клієнта:</span>
                    <div className="grid grid-cols-2 gap-2">
                      {activeSelectedGame.screenshots.map((scr, idx) => (
                        <div key={idx} className="bg-[#05070a] border border-white/5 rounded p-2 text-center text-[10px] font-mono text-slate-400 flex items-center justify-center h-16 shadow shadow-black">
                          {scr}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* PURCHASE & PLAY ACTION BUTTONS */}
                  <div className="pt-2">
                    {purchasedIds.includes(activeSelectedGame.id) ? (
                      <button 
                        onClick={() => {
                          setActiveTab('library');
                          launchCloudStream(activeSelectedGame);
                        }}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black hover:scale-[1.02] rounded transition duration-150 cursor-pointer shadow-lg shadow-blue-500/30 text-xs tracking-widest uppercase flex items-center justify-center gap-2 animate-pulse"
                      >
                        <Play className="w-4 h-4 fill-current" /> Запустити у Хмарі
                      </button>
                    ) : (
                      <button 
                        onClick={() => handlePurchaseGame(activeSelectedGame)}
                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded duration-150 cursor-pointer text-xs tracking-widest uppercase transition-all"
                      >
                        Придбати гру за {activeSelectedGame.price === 0 ? 'Безкоштовно' : `${activeSelectedGame.price} ₴`}
                      </button>
                    )}
                  </div>

                </div>
              </div>

            </motion.div>
          )}

          {/* TAB 2: LIBRARY VIEW & INTERACTIVE CLOUD GAMEPLAY STREAMING MONITOR */}
          {activeTab === 'library' && (
            <motion.div
              key="library"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Cloud streaming simulation active monitor panel */}
              {isPlayingCloud && cloudActiveGame ? (
                <div className="bg-[#1b2838] border border-[#2a475e]/40 rounded-2xl overflow-hidden shadow-2xl relative">
                  <div className="bg-[#0b0e14] px-4 py-3 border-b border-[#2a475e]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl animate-spin [animation-duration:8s] select-none">{cloudActiveGame.bannerUrl}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-xs uppercase tracking-widest text-emerald-400">
                            VAPOR CLOUD STREAMING ACTIVE
                          </span>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        </div>
                        <h3 className="text-white font-semibold text-xs -mt-0.5">{cloudActiveGame.title}</h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1 bg-[#121822] px-2.5 py-1 rounded border border-[#2a475e]/30 font-mono text-[9px] text-[#66c0f4]">
                        <Computer className="w-3.5 h-3.5 text-blue-500" />
                        <span>Локація: {cloudConfig.serverLocation}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSimulateCrtEffect(!simulateCrtEffect)}
                          className={`px-3 py-1 text-[9px] font-mono font-bold rounded border transition-all ${
                            simulateCrtEffect 
                              ? 'bg-sky-500 text-slate-950 border-sky-400' 
                              : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                          }`}
                        >
                          CRT фільтр: {simulateCrtEffect ? 'Увімкнено' : 'Вимкнено'}
                        </button>
                        
                        <button 
                          onClick={() => { setIsPlayingCloud(false); setCloudActiveGame(null); }}
                          className="px-3.5 py-1 text-[9px] bg-rose-600 hover:bg-rose-500 font-bold font-mono text-white rounded transition cursor-pointer"
                        >
                          Закрити Стрім
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* VIRTUAL STAGE CANVAS WRAPPER */}
                  <div className={`p-4 bg-[#05070a] flex justify-center items-center relative min-h-[420px] ${simulateCrtEffect ? 'crt-effect scanline' : ''}`}>
                    <div className="absolute top-2 left-2 bg-slate-900/80 px-2 py-1 rounded border border-[#2a475e]/30 font-mono text-[9px] text-[#2ebd7d] z-10">
                      ⚡ FPS: 60.00 • DELAY: {cloudConfig.simulatedPingMs}ms
                    </div>
                    {cloudActiveGame.cloudGameId === 'space' && <SpaceRanger />}
                    {cloudActiveGame.cloudGameId === 'dash' && <CyberDash />}
                    {cloudActiveGame.cloudGameId === 'puzzle' && <PuzzleGame />}
                    {cloudActiveGame.cloudGameId === 'cs2' && <CounterStrikeMini />}
                    {cloudActiveGame.cloudGameId === 'hl3' && <HalfLife3Mini />}
                    {cloudActiveGame.cloudGameId === 'stalker' && <Stalker2Mini />}
                    {cloudActiveGame.cloudGameId === 'dota2' && <DotaTwoMini />}
                  </div>

                  <div className="bg-[#1b2838]/80 text-[#66c0f4] px-4 py-3 border-t border-[#2a475e]/20 text-xs text-center font-mono flex items-center justify-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400 animate-pulse" />
                    <span>Час поточної ігрової сесії фіксується і автоматично дописується у ваш лічильник годин Vapor!</span>
                  </div>
                </div>
              ) : null}

              {/* Grid block displaying owned games catalog cards */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display font-bold text-2xl text-white">Моя Бібліотека ({purchasedIds.length})</h2>
                    <p className="text-slate-400 text-xs">Тут ви можете миттєво запустити придбані ліцензійні копії ігор без скачування</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {games.filter(g => purchasedIds.includes(g.id)).map((g) => {
                    const gamePlaytime = playtimes[g.id] || 0;
                    return (
                      <div 
                        key={g.id}
                        className="bg-[#1b2838] border border-[#2a475e]/30 rounded-xl overflow-hidden p-4 flex flex-col justify-between hover:shadow-md hover:border-[#66c0f4]/40 hover:bg-[#203045] transition-all duration-150"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-slate-800 text-[#66c0f4] border border-[#66c0f4]/15 rounded-lg flex items-center justify-center text-2xl font-bold select-none">
                            {g.bannerUrl}
                          </div>
                          <div>
                            <h3 className="text-white font-medium text-sm font-display">{g.title}</h3>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{g.genre}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#2a475e]/15 pt-3 mt-4 text-xs">
                          <div className="flex items-center gap-1 text-slate-400 font-mono text-[11px]">
                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                            <span>Зіграно: <b className="text-white">{formatPlaytime(gamePlaytime)}</b></span>
                          </div>
                          <button 
                            onClick={() => launchCloudStream(g)}
                            className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 hover:scale-105 text-white font-bold rounded-lg transition duration-150 text-[11px] cursor-pointer"
                          >
                            Грати в хмарі
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </motion.div>
          )}

          {/* TAB 3: CHAT SCREEN */}
          {activeTab === 'friends' && (
            <motion.div
              key="friends"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#1b2838]/80 border border-[#2a475e]/20 p-4 rounded-xl shadow-lg"
            >
              {/* Left Column: friend selectors */}
              <div className="md:col-span-1 space-y-4 border-r border-[#2a475e]/25 pr-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display font-semibold text-white tracking-wide">Список друзів онлайн</h3>
                    <p className="text-[10px] text-slate-400">Виберіть друга для запуску live-чату когнітивного ШІ</p>
                  </div>
                  <div className="space-y-2">
                    <button 
                      onClick={() => setActiveChatFriend('gabe')}
                      className={`w-full flex items-center justify-between p-3 rounded-lg text-left transition duration-150 border cursor-pointer
                        ${activeChatFriend === 'gabe' ? 'bg-[#2a475e] border-[#66c0f4]/50' : 'bg-slate-900/40 hover:bg-slate-900 border-transparent'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-amber-400 flex items-center justify-center text-xl shadow">
                            👴
                          </div>
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-amber-400 border-2 border-slate-900 rounded-full animate-pulse" />
                        </div>
                        <div>
                          <span className="font-medium text-xs text-white block">Ґейб Ньюелл (Габен)</span>
                          <span className="text-[10px] text-amber-300 font-medium block">Грає в HL3 (Beta)</span>
                        </div>
                      </div>
                    </button>

                    <button 
                      onClick={() => setActiveChatFriend('support')}
                      className={`w-full flex items-center justify-between p-3 rounded-lg text-left transition duration-150 border cursor-pointer
                        ${activeChatFriend === 'support' ? 'bg-[#2a475e] border-[#66c0f4]/50' : 'bg-slate-900/40 hover:bg-slate-900 border-transparent'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-emerald-400 flex items-center justify-center text-xl shadow">
                            🤖
                          </div>
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full" />
                        </div>
                        <div>
                          <span className="font-medium text-xs text-white block">Служба підтримки Steam</span>
                          <span className="text-[10px] text-slate-400 block">В мережі (відповідає...)</span>
                        </div>
                      </div>
                    </button>

                    <button 
                      onClick={() => setActiveChatFriend('friend_bogdan')}
                      className={`w-full flex items-center justify-between p-3 rounded-lg text-left transition duration-150 border cursor-pointer
                        ${activeChatFriend === 'friend_bogdan' ? 'bg-[#2a475e] border-[#66c0f4]/50' : 'bg-slate-900/40 hover:bg-slate-900 border-transparent'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-blue-400 flex items-center justify-center text-xl shadow">
                            🎮
                          </div>
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full" />
                        </div>
                        <div>
                          <span className="font-medium text-xs text-white block">Бодя (CS:2 Bro)</span>
                          <span className="text-[10px] text-slate-400 block">Грає в Counter-Strike 2</span>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-lg border border-[#2a475e]/20 text-[10px] font-mono leading-relaxed space-y-1.5">
                  <span className="text-[#6c3] font-bold block">💡 ЧАТ З ГАБЕНОМ:</span>
                  <p className="text-slate-400">Спробуйте запитати його про дату виходу Half-Life 3, його враження про скіни у CS чи продажі Steam Deck — ШІ поверне індивідуальну унікальну когнітивну відповідь розробника!</p>
                </div>
              </div>

              {/* Chat Thread Panel Messenger */}
              <div className="md:col-span-2 flex flex-col justify-between h-[500px] bg-[#121822] rounded-xl border border-[#2a475e]/25 overflow-hidden relative">
                
                {/* Chat header */}
                <div className="bg-[#1b2838] px-4 py-3 border-b border-[#2a475e]/25 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white font-bold select-none uppercase tracking-wider font-mono">
                      {activeChatFriend === 'gabe' ? '💬 Ґейб Ньюелл' : activeChatFriend === 'support' ? '💬 Техпідтримка Steam (ШІ)' : '💬 Бодя (Катка)'}
                    </span>
                    <span className="text-[10px] text-emerald-400">• Онлайн</span>
                  </div>
                  <button 
                    onClick={() => {
                      const id = activeChatFriend;
                      setFriendChats(prev => ({
                        ...prev,
                        [id]: [prev[id][0]]
                      }));
                    }}
                    className="text-[10px] uppercase font-mono text-slate-500 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Очистити діалог
                  </button>
                </div>

                {/* Message display thread */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 flex flex-col justify-end">
                  <div className="space-y-4 overflow-y-auto max-h-[350px]">
                    {(friendChats[activeChatFriend] || []).map((msg) => {
                      const isMe = msg.senderId === 'user';
                      return (
                        <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className={`max-w-xs md:max-w-md px-3.5 py-2.5 rounded-xl text-xs/relaxed shadow-sm
                            ${isMe ? 'bg-[#12538c] text-white rounded-tr-none' : 'bg-slate-900 border border-slate-750 text-slate-200 rounded-tl-none'}`}>
                            <div className="flex items-center justify-between gap-4 mb-1 text-[9px] opacity-75 font-mono">
                              <span className="font-bold">{msg.senderName}</span>
                              <span>{msg.timestamp}</span>
                            </div>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                          </div>
                        </div>
                      );
                    })}
                    {isTyping && (
                      <div className="bg-sky-500/5 border border-sky-400/15 p-3 rounded-lg text-sky-400 text-xs font-mono animate-pulse w-72">
                        🔄 {activeChatFriend === 'gabe' ? 'Ґейб Ньюелл' : activeChatFriend === 'support' ? 'Техпідтримка Steam' : 'Бодя'} пише відповідь...
                      </div>
                    )}
                  </div>
                </div>

                {/* Chat input box */}
                <form onSubmit={handleSendMessage} className="bg-slate-900 p-3 border-t border-[#2a475e]/25 flex gap-2">
                  <input
                    type="text"
                    value={typedMessage}
                    onChange={(e) => setTypedMessage(e.target.value)}
                    placeholder={activeChatFriend === 'gabe' ? 'Запитайте Габена про Half-Life 3...' : 'Напишіть повідомлення...'}
                    className="flex-1 bg-[#0f141d] border border-[#2a475e]/30 px-3.5 py-2.5 rounded-lg text-[#acf] text-xs focus:outline-none focus:border-[#66c0f4]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-sky-500 hover:bg-sky-450 text-white font-bold rounded-lg text-xs tracking-wider transition duration-150 cursor-pointer"
                  >
                    Репліка
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {/* TAB 4: SUPPORT TICKETS & REAL-TIME INCIDENT RESOLUTIONS */}
          {activeTab === 'tickets' && (
            <motion.div
              key="tickets"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#1b2838]/80 border border-[#2a475e]/20 p-4 rounded-xl shadow-lg"
            >
              {/* Left Column: ticket selection / create button */}
              <div className="md:col-span-1 space-y-4 border-r border-[#2a475e]/25 pr-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display font-semibold text-white tracking-wide">Список відкритих тікетів</h3>
                    <p className="text-[10px] text-slate-400">Техпідтримка Valve розглядає ваші заявки цілодобово</p>
                  </div>
                  <div className="space-y-2">
                    {tickets.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`w-full text-left p-3 rounded-lg border transition duration-150 cursor-pointer ${
                          selectedTicketId === t.id
                            ? 'bg-[#2a475e] border-[#66c0f4]/50'
                            : 'bg-slate-900/40 hover:bg-slate-900 border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-[#66c0f4]">{t.id}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            t.status === 'resolved'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : t.status === 'processing'
                              ? 'bg-sky-500/10 text-sky-400 border border-sky-450/20 animate-pulse'
                              : 'bg-amber-500/10 text-amber-500 border border-amber-550/20'
                          }`}>
                            {t.status === 'resolved' ? 'Вирішено' : t.status === 'processing' ? 'В процесі' : 'Новий'}
                          </span>
                        </div>
                        <h4 className="text-white text-xs font-semibold truncate mt-1">{t.subject}</h4>
                        <span className="text-[9px] text-slate-400 block mt-0.5 font-mono">Категорія: {t.category}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setShowCreateTicketModal(true)}
                    className="w-full py-2.5 bg-gradient-to-r from-[#66c0f4] to-[#12538c] hover:from-[#7bc8f5] hover:to-[#1767ad] text-white font-bold rounded-lg text-xs tracking-wider uppercase transition duration-150 cursor-pointer shadow"
                  >
                    + Створити новий тікет
                  </button>
                </div>

                <div className="bg-slate-950 p-3 rounded-lg border border-[#2a475e]/20 text-[10px] font-mono leading-relaxed space-y-1">
                  <span className="text-amber-400 font-bold block">🚨 ГАРАНТІЯ STEAM UA:</span>
                  <p className="text-slate-400">Кожен тікет обробляється когнітивним аналізатором логів на базі Gemini. Будь ласка, вказуйте технічні деталі чітко.</p>
                </div>
              </div>

              {/* Right panel: Active ticket conversation thread */}
              <div className="md:col-span-2 flex flex-col justify-between h-[500px] bg-[#121822] rounded-xl border border-[#2a475e]/20 overflow-hidden relative">
                {(() => {
                  const activeTicket = tickets.find(t => t.id === selectedTicketId);
                  if (activeTicket) {
                    return (
                      <>
                        {/* Conversation Header */}
                        <div className="bg-[#1b2838] px-4 py-3 border-b border-[#2a475e]/25 flex items-center justify-between">
                          <div>
                            <span className="text-xs text-white font-bold select-none uppercase tracking-wider font-mono">
                              Тікет {activeTicket.id}: {activeTicket.subject}
                            </span>
                            <span className="text-[10px] text-slate-400 block font-mono">Створено: {activeTicket.createdAt}</span>
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono uppercase ${
                            activeTicket.status === 'resolved'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35'
                              : activeTicket.status === 'processing'
                              ? 'bg-sky-500/20 text-sky-400 border border-sky-450/35 animate-pulse'
                              : 'bg-amber-500/20 text-amber-500 border border-amber-500/35'
                          }`}>
                            Статус: {activeTicket.status === 'resolved' ? 'Вирішено' : activeTicket.status === 'processing' ? 'В процесі' : 'Новий'}
                          </span>
                        </div>

                        {/* Thread Replies */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                          {/* Client's initial message description */}
                          <div className="bg-[#121822] border border-[#2a475e]/15 p-3.5 rounded-xl space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                              <span className="font-bold text-slate-300">Опис Клієнта (Ви)</span>
                              <span>Створено: {activeTicket.createdAt}</span>
                            </div>
                            <p className="text-slate-200 text-xs leading-relaxed whitespace-pre-wrap">{activeTicket.initialMessage}</p>
                          </div>

                          {/* Replies */}
                          {activeTicket.replies.map((reply) => (
                            <div
                              key={reply.id}
                              className={`p-3.5 rounded-xl border space-y-1 text-xs/relaxed ${
                                reply.senderRole === 'support'
                                  ? 'bg-[#153444]/60 border-sky-500/15 text-slate-200 ml-4'
                                  : 'bg-slate-900 border-slate-800 text-slate-200 mr-4'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10.5px] font-mono mb-1">
                                <span className={`font-bold ${reply.senderRole === 'support' ? 'text-sky-400' : 'text-slate-300'}`}>
                                  {reply.senderRole === 'support' ? `⚙️ ${reply.senderName} (Технолог Valve)` : reply.senderName}
                                </span>
                                <span className="text-slate-500 text-[10px]">{reply.timestamp}</span>
                              </div>
                              <p className="whitespace-pre-line">{reply.text}</p>
                            </div>
                          ))}

                          {isTicketReplying && (
                            <div className="bg-sky-500/5 border border-sky-400/15 p-3 rounded-lg text-sky-400 text-xs font-mono animate-pulse w-72">
                              🔄 Інженер техпідтримки формує відповідь щодо логів...
                            </div>
                          )}
                        </div>

                        {/* Reply input submission */}
                        <form onSubmit={handleTicketReplySubmit} className="bg-slate-900 p-3 border-t border-[#2a475e]/25 flex gap-2">
                          <input
                            type="text"
                            value={ticketReplyTyped}
                            onChange={(e) => setTicketReplyTyped(e.target.value)}
                            placeholder={
                              activeTicket.status === 'resolved'
                                ? 'Цей тікет закрито, але ви можете додати репліку для перевідкриття...'
                                : 'Відповісти техпідтримці щодо проблеми...'
                            }
                            className="flex-1 bg-[#0f141d] border border-[#2a475e]/30 px-3.5 py-2.5 rounded-lg text-[#acf] text-xs focus:outline-none focus:border-[#66c0f4]"
                          />
                          <button
                            type="submit"
                            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-450 text-white font-bold rounded-lg text-xs tracking-wider transition duration-150 cursor-pointer"
                          >
                            Репліка
                          </button>
                        </form>
                      </>
                    );
                  } else {
                    return (
                      <div className="flex-grow flex flex-col justify-center items-center h-full p-8 text-center text-slate-500 space-y-2">
                        <Gamepad2 className="w-12 h-12 text-[#2a475e]/50 mb-2 animate-spin [animation-duration:10s]" />
                        <h3 className="text-white font-display text-base font-bold">Оберіть Тікет Підтримки</h3>
                        <p className="text-slate-400 text-xs max-w-xs leading-normal">
                          Або створіть абсолютно новий тікет за допомогою кнопки "Служба Тікетів" зліва!
                        </p>
                      </div>
                    );
                  }
                })()}
              </div>
            </motion.div>
          )}

        </AnimatePresence>

      </main>

      {/* PERSISTENT FOOTER LABEL */}
      <footer className="bg-[#171a21]/90 border-t border-[#2a475e]/20 py-4 px-4 text-center text-slate-500 font-mono text-[10px] mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>© 1996 - 2026 Valve Corporation. Усі права захищено. Торговельні марки Vapor та Steam UA є копіями для AI Studio.</span>
          <span className="text-[#6c3] font-mono tracking-widest font-semibold uppercase">VAPOR STREAM CORE v2.91 • KYIV NODE ACTIVE</span>
        </div>
      </footer>

      {/* CREATE NEW SUPPORT INCIDENT MODAL PRESET */}
      {showCreateTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1b2838] border-2 border-[#66c0f4]/50 p-6 rounded-2xl w-full max-w-lg shadow-2xl relative"
          >
            <h3 className="font-display font-bold text-lg text-white mb-1">Створити Новий Офіційний Тікет</h3>
            <p className="text-slate-400 text-xs mb-4">Опишіть ситуацію — інженери підтримки Valve UA дадуть детальну відповідь!</p>
            <form onSubmit={handleCreateTicketSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider font-mono font-bold block">Тема звернення (Subject)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Як увімкнути стрімінг або гра лагає"
                  value={newTicketSubject}
                  onChange={(e) => setNewTicketSubject(e.target.value)}
                  className="w-full bg-[#0f141d] border border-[#2a475e]/30 p-2.5 rounded-lg text-xs text-white focus:outline-none focus:border-[#66c0f4]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider font-mono font-bold block">Категорія Питання</label>
                <select
                  value={newTicketCategory}
                  onChange={(e) => setNewTicketCategory(e.target.value as any)}
                  className="w-full bg-[#0f141d] border border-[#2a475e]/30 p-2.5 rounded-lg text-xs text-white focus:outline-none focus:border-[#66c0f4] cursor-pointer animate-none bg-[#111622]"
                >
                  <option value="technical">Технічні негаразди / Стрімінг</option>
                  <option value="billing">Покупка ігор / Фінансовий кабінет</option>
                  <option value="account">Безпека облікового запису</option>
                  <option value="gabe_ Newell">Особисті скарги Габену</option>
                  <option value="other">Інше питання</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-wider font-mono font-bold block">Детальний опис Проблеми</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Вкажіть вашу проблему, крок за кроком для аналізу логів..."
                  value={newTicketMessage}
                  onChange={(e) => setNewTicketMessage(e.target.value)}
                  className="w-full bg-[#0f141d] border border-[#2a475e]/30 p-2.5 rounded-lg text-xs text-white focus:outline-none focus:border-[#66c0f4]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateTicketModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-400 font-bold rounded-lg text-xs uppercase cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#66c0f4] hover:bg-[#7bc8f5] text-[#111622] font-black rounded-lg text-xs uppercase cursor-pointer"
                >
                  Подати тікет
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
