import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../utils/supabase';
import { 
  Bus, MapPin, Calendar, Clock, Search, RefreshCw, QrCode, 
  CheckCircle2, CreditCard, User as UserIcon, Camera, Plus, LogOut, Ticket as TicketIcon 
} from 'lucide-react';
import { Booking, SeatLock, Ticket } from 'shared-types';

interface PassengerDashboardProps {
  currentUser: { userId: string; email: string; role: string };
  buses: any[];
  addLog: (service: string, type: 'info' | 'error', msg: string, traceId?: string) => void;
}

export const PassengerDashboard: React.FC<PassengerDashboardProps> = ({ 
  currentUser, 
  buses, 
  addLog 
}) => {
  const [subTab, setSubTab] = useState<'routes' | 'tickets' | 'profile'>('routes');
  
  // Passenger booking states
  const [searchFrom, setSearchFrom] = useState('Bangalore');
  const [searchTo, setSearchTo] = useState('Chennai');
  const [searchDate, setSearchDate] = useState('2026-06-25');
  const [selectedBus, setSelectedBus] = useState<any | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [seatLocks, setSeatLocks] = useState<SeatLock[]>([]);
  const [lockTimer, setLockTimer] = useState<number>(0);
  const [bookingStep, setBookingStep] = useState<'select-bus' | 'select-seats' | 'payment' | 'ticket'>('select-bus');
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'UPI' | 'WALLET'>('UPI');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [generatedTicket, setGeneratedTicket] = useState<Ticket | null>(null);
  const [myTickets, setMyTickets] = useState<Ticket[]>([]);

  // Profile Avatar Upload states
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Seat layout matrix
  const SEAT_ROWS = ['A', 'B', 'C', 'D'];
  const SEAT_COLS = Array.from({ length: 10 }, (_, i) => i + 1);

  // Load avatar and tickets
  useEffect(() => {
    fetchAvatar();
  }, [currentUser]);

  const fetchAvatar = async () => {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (data?.user?.user_metadata?.avatar_url) {
        setAvatarUrl(data.user.user_metadata.avatar_url);
      }
    } catch (err) {
      // Offline / Mock fallback check
      const saved = localStorage.getItem(`avatar_${currentUser.userId}`);
      if (saved) setAvatarUrl(saved);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser.userId}_avatar.${fileExt}`;
      const filePath = `${fileName}`;

      addLog('storage-service', 'info', `Uploading file ${fileName} to Supabase Storage Bucket: avatars`);

      // Try uploading to Supabase bucket
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const publicUrl = data.publicUrl;

      // Save in auth metadata
      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      });

      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      addLog('storage-service', 'info', `Successfully uploaded avatar. URL: ${publicUrl}`);
    } catch (error: any) {
      const msg = error.message || 'Avatar upload failed.';
      addLog('storage-service', 'error', `Supabase Storage error: ${msg}`);

      // Offline / Mock fallback: Save locally as Base64 data URL
      const file = event.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Url = reader.result as string;
          localStorage.setItem(`avatar_${currentUser.userId}`, base64Url);
          setAvatarUrl(base64Url);
          addLog('storage-service', 'info', 'Saved avatar image to Offline LocalStorage cache.');
        };
        reader.readAsDataURL(file);
      }
    } finally {
      setUploading(false);
    }
  };

  // Lock expiry timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (lockTimer > 0) {
      interval = setInterval(() => {
        setLockTimer(t => {
          if (t <= 1) {
            setSeatLocks([]);
            setSelectedSeats([]);
            addLog('booking-service', 'error', 'Redis seat locks expired after 300s timeout.');
            if (bookingStep === 'payment') {
              setBookingStep('select-seats');
              alert('Your seat reservation lock has expired. Please reserve again.');
            }
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [lockTimer, bookingStep]);

  const handleSeatClick = async (seatNum: string) => {
    const isSelected = selectedSeats.includes(seatNum);
    const traceId = `tr-lock-${Math.random().toString(36).substring(2, 9)}`;

    if (isSelected) {
      setSelectedSeats(prev => prev.filter(s => s !== seatNum));
      setSeatLocks(prev => prev.filter(l => l.seatNumber !== seatNum));
      addLog('booking-service', 'info', `Released Redis seat lock for ${seatNum}`, traceId);
      if (selectedSeats.length <= 1) {
        setLockTimer(0);
      }
    } else {
      addLog('booking-service', 'info', `Acquiring seat lock in Redis for ${seatNum}`, traceId);
      
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
      const newLock: SeatLock = {
        seatNumber: seatNum,
        scheduleId: selectedBus?.id || 'sch-1',
        lockedBy: currentUser.userId,
        lockedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString()
      };

      setSeatLocks(prev => [...prev, newLock]);
      setSelectedSeats(prev => [...prev, seatNum]);
      setLockTimer(300);
      
      addLog('booking-service', 'info', `[Redis Locked] Leased lock for seat ${seatNum}`, traceId);
    }
  };

  const handlePaymentSubmit = async () => {
    if (!selectedBus || selectedSeats.length === 0) return;
    setIsProcessingPayment(true);
    const traceId = `tr-pay-${Math.random().toString(36).substring(2, 9)}`;
    addLog('payment-service', 'info', `Charging $${(selectedBus.price * selectedSeats.length).toFixed(2)} via ${paymentMethod}`, traceId);

    setTimeout(() => {
      setIsProcessingPayment(false);
      
      const bookingId = `bk-${Math.random().toString(36).substring(2, 8)}`;
      const newBooking: Booking = {
        id: bookingId,
        userId: currentUser.userId,
        scheduleId: selectedBus.id,
        seatNumbers: selectedSeats,
        totalPrice: selectedBus.price * selectedSeats.length,
        status: 'CONFIRMED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setConfirmedBooking(newBooking);

      const ticketId = `tkt-${Math.random().toString(36).substring(2, 8)}`;
      const qrPayload = {
        ticketId,
        bookingId,
        userId: currentUser.userId,
        seatNumber: selectedSeats.join(', '),
        scheduleId: selectedBus.id,
        timestamp: Date.now()
      };

      const newTicket: Ticket = {
        id: ticketId,
        bookingId,
        userId: currentUser.userId,
        passengerName: currentUser.email.split('@')[0].toUpperCase(),
        seatNumber: selectedSeats.join(', '),
        scheduleId: selectedBus.id,
        qrCodeData: JSON.stringify(qrPayload),
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setGeneratedTicket(newTicket);
      setMyTickets(prev => [newTicket, ...prev]);
      setBookingStep('ticket');

      // Clear locks
      setSeatLocks([]);
      setLockTimer(0);

      addLog('payment-service', 'info', `Payment success. Locks resolved in Redis. Booking ID: ${bookingId}`, traceId);
      addLog('ticket-service', 'info', `Persisted ticket metadata record: ${ticketId}`, traceId);
      addLog('notification-worker', 'info', `[EMAIL CONFIRMATION] Dispatched to ${currentUser.email}`, traceId);
    }, 2000);
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Sub menu tabs */}
      <div className="flex gap-4 border-b border-zinc-800 pb-3 mb-6">
        <button
          onClick={() => setSubTab('routes')}
          className={`text-xs font-bold transition-all px-2.5 py-1 rounded-md ${
            subTab === 'routes' ? 'bg-purple-950 text-purple-400 border border-purple-500/20' : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          Book Passenger Seats
        </button>
        <button
          onClick={() => setSubTab('tickets')}
          className={`text-xs font-bold transition-all px-2.5 py-1 rounded-md ${
            subTab === 'tickets' ? 'bg-purple-950 text-purple-400 border border-purple-500/20' : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          My Active Tickets ({myTickets.length})
        </button>
        <button
          onClick={() => setSubTab('profile')}
          className={`text-xs font-bold transition-all px-2.5 py-1 rounded-md ${
            subTab === 'profile' ? 'bg-purple-950 text-purple-400 border border-purple-500/20' : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          Passenger Profile
        </button>
      </div>

      {/* --- A. BOOKING FLOW TAB --- */}
      {subTab === 'routes' && (
        <div className="flex-1 flex flex-col">
          {/* STEP 1: ROUTE SEARCH AND BUS LISTING */}
          {bookingStep === 'select-bus' && (
            <div className="flex-1 flex flex-col">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800 mb-8">
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">Departure Station</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                    <input 
                      type="text" 
                      value={searchFrom}
                      onChange={(e) => setSearchFrom(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none text-zinc-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">Arrival Station</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                    <input 
                      type="text" 
                      value={searchTo}
                      onChange={(e) => setSearchTo(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none text-zinc-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">Journey Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                    <input 
                      type="date" 
                      value={searchDate}
                      onChange={(e) => setSearchDate(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none text-zinc-100"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {buses.map((bus) => (
                  <div 
                    key={bus.id} 
                    className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 hover:border-zinc-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                          {bus.number}
                        </span>
                        <span className="text-xs text-zinc-500">{bus.duration} Journey</span>
                      </div>
                      <h4 className="text-lg font-bold text-zinc-100 mt-1">{bus.route}</h4>
                      <p className="text-xs text-zinc-400 mt-1">Departs: {bus.departure}</p>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-6 pt-4 md:pt-0 border-t border-zinc-850 md:border-t-0">
                      <div className="text-left md:text-right">
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Ticket Fare</p>
                        <p className="text-2xl font-black text-emerald-400">${bus.price.toFixed(2)}</p>
                        <p className="text-xs text-zinc-400">{bus.seatsLeft} Seats Left</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedBus(bus);
                          setBookingStep('select-seats');
                          addLog('booking-service', 'info', `Customer choosing schedule route ${bus.id}`);
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs transition-all"
                      >
                        Reserve Seats
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: SEAT MAP */}
          {bookingStep === 'select-seats' && selectedBus && (
            <div className="flex-1 flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <button 
                    onClick={() => {
                      setSelectedBus(null);
                      setSelectedSeats([]);
                      setSeatLocks([]);
                      setLockTimer(0);
                      setBookingStep('select-bus');
                    }}
                    className="text-xs text-purple-400 hover:underline mb-1 block"
                  >
                    ← Back to schedules
                  </button>
                  <h3 className="text-xl font-bold">{selectedBus.route}</h3>
                </div>

                {lockTimer > 0 && (
                  <div className="bg-red-950/40 border border-red-500/20 text-red-400 px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs font-semibold">
                    <Clock className="h-4 w-4 animate-pulse" />
                    Lease: {Math.floor(lockTimer / 60)}:{(lockTimer % 60).toString().padStart(2, '0')}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-zinc-950/40 p-6 rounded-3xl border border-zinc-800">
                <div className="flex flex-col items-center">
                  <div className="w-full max-w-[280px] bg-zinc-900 border-2 border-zinc-850 rounded-3xl p-6 relative">
                    <div className="flex justify-between items-center mb-8 border-b border-zinc-800 pb-4">
                      <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase">DRIVING COLUMN</span>
                      <span className="text-xs">⚙️</span>
                    </div>

                    <div className="grid grid-cols-4 gap-3 justify-items-center">
                      {SEAT_ROWS.map((row) => (
                        <React.Fragment key={row}>
                          <button
                            onClick={() => handleSeatClick(`${row}1`)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all border ${
                              selectedSeats.includes(`${row}1`)
                                ? 'bg-purple-600 border-purple-500 text-white'
                                : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-400'
                            }`}
                          >
                            {row}1
                          </button>
                          <button
                            onClick={() => handleSeatClick(`${row}2`)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all border ${
                              selectedSeats.includes(`${row}2`)
                                ? 'bg-purple-600 border-purple-500 text-white'
                                : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-400'
                            }`}
                          >
                            {row}2
                          </button>
                          <div className="w-2" />
                          <button
                            onClick={() => handleSeatClick(`${row}3`)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all border ${
                              selectedSeats.includes(`${row}3`)
                                ? 'bg-purple-600 border-purple-500 text-white'
                                : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-400'
                            }`}
                          >
                            {row}3
                          </button>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between h-full py-4">
                  <div className="space-y-4">
                    <h4 className="text-lg font-bold text-zinc-300">Reservation Summary</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Seats Chosen</span>
                        <span className="text-purple-400 font-bold">{selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Total Price</span>
                        <span className="text-emerald-400 font-black">${(selectedBus.price * selectedSeats.length).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={selectedSeats.length === 0}
                    onClick={() => setBookingStep('payment')}
                    className={`w-full font-bold py-3 px-4 rounded-xl transition-all text-xs mt-6 ${
                      selectedSeats.length > 0
                        ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                        : 'bg-zinc-850 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    Proceed to checkout
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PAYMENT */}
          {bookingStep === 'payment' && selectedBus && (
            <div className="flex-1 flex flex-col max-w-md mx-auto w-full py-4">
              <div className="text-center mb-6">
                <h3 className="text-lg font-bold mb-1">Verify Seat Payment</h3>
                <p className="text-xs text-zinc-400">Release seat locks and issue boarding pass details.</p>
              </div>

              <div className="bg-zinc-950/60 border border-zinc-800 rounded-xl p-4 space-y-3 mb-6 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Seats Reserved</span>
                  <span className="font-bold text-zinc-200">{selectedSeats.join(', ')}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-900 pt-3">
                  <span className="text-zinc-300 font-bold">Total Fare Due</span>
                  <span className="text-sm font-black text-emerald-400">${(selectedBus.price * selectedSeats.length).toFixed(2)}</span>
                </div>
              </div>

              {isProcessingPayment ? (
                <div className="flex flex-col items-center py-6">
                  <RefreshCw className="h-6 w-6 text-purple-400 animate-spin mb-3" />
                  <p className="text-xs text-zinc-300">Clearing bank accounts transaction...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={handlePaymentSubmit}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-4 rounded-xl text-xs transition-all"
                  >
                    Authorize & Pay
                  </button>
                  <button
                    onClick={() => setBookingStep('select-seats')}
                    className="w-full bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 font-bold py-2.5 px-4 rounded-xl text-xs transition-all"
                  >
                    Back to seats
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: BOARDING PASS */}
          {bookingStep === 'ticket' && generatedTicket && (
            <div className="flex-1 flex flex-col items-center py-4">
              <div className="text-center mb-6">
                <div className="inline-flex p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full mb-2">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold">Tickets Confirmed!</h3>
                <p className="text-xs text-zinc-400 font-mono">ID: {generatedTicket.id}</p>
              </div>

              <div className="w-full max-w-xs bg-gradient-to-b from-purple-950/20 to-zinc-950 border border-zinc-850 rounded-2xl overflow-hidden relative shadow-xl p-5 text-xs space-y-4">
                <div className="flex justify-between">
                  <div>
                    <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">Passenger</span>
                    <strong className="text-zinc-200">{generatedTicket.passengerName}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">Seat(s)</span>
                    <strong className="text-purple-400">{generatedTicket.seatNumber}</strong>
                  </div>
                </div>

                <div className="border-t border-dashed border-zinc-800 pt-4 flex flex-col items-center">
                  <div className="bg-white p-2.5 rounded-xl mb-2">
                    <QrCode className="h-20 w-20 text-zinc-950" />
                  </div>
                  <span className="text-[10px] text-zinc-400 font-mono text-center max-w-[180px] truncate">{generatedTicket.id}</span>
                </div>
              </div>

              <button
                onClick={() => setBookingStep('select-bus')}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-xl text-xs transition-all mt-6"
              >
                Go Back to Search
              </button>
            </div>
          )}
        </div>
      )}

      {/* --- B. HISTORICAL TICKETS TAB --- */}
      {subTab === 'tickets' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <TicketIcon className="h-5 w-5 text-purple-400" /> Passenger Boarding Passes
          </h3>

          {myTickets.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-xs border border-dashed border-zinc-800 rounded-2xl">
              No ticket orders found. Book a seat ticket to generate passes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myTickets.map((t) => (
                <div key={t.id} className="bg-zinc-950/60 border border-zinc-850 p-5 rounded-2xl flex justify-between items-start gap-4">
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Ticket ID</span>
                      <p className="font-mono text-zinc-300 font-bold">{t.id}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Seats Reserved</span>
                      <p className="text-purple-400 font-bold">{t.seatNumber}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Status</span>
                      <span className="block text-emerald-400 font-bold mt-0.5">{t.status}</span>
                    </div>
                  </div>

                  <div className="bg-white p-2 rounded-xl">
                    <QrCode className="h-16 w-16 text-zinc-950" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- C. PASSENGER PROFILE & AVATAR UPLOAD --- */}
      {subTab === 'profile' && (
        <div className="max-w-md mx-auto w-full py-6">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <UserIcon className="h-5 w-5 text-purple-400" /> Passenger Account Settings
          </h3>

          <div className="bg-zinc-950/60 border border-zinc-800 rounded-3xl p-6 flex flex-col items-center space-y-6">
            
            {/* Avatar section */}
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-2 border-purple-500/30 bg-zinc-900 flex items-center justify-center overflow-hidden relative shadow-lg">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar profile" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="h-10 w-10 text-zinc-600" />
                )}

                {uploading && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <RefreshCw className="h-5 w-5 text-white animate-spin" />
                  </div>
                )}
              </div>
              
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 p-2 bg-purple-600 border border-purple-500 hover:bg-purple-700 text-white rounded-full transition-all shadow-md"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />

            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-zinc-200">{currentUser.email}</p>
              <p className="text-xs text-zinc-500 font-mono">User ID: {currentUser.userId}</p>
            </div>

            <div className="w-full border-t border-zinc-900 pt-4 space-y-3 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Verification Scope</span>
                <span className="text-emerald-400 font-semibold">Active Session</span>
              </div>
              <div className="flex justify-between">
                <span>Supabase Storage Integration</span>
                <span className="text-zinc-200 font-mono">Bucket: avatars</span>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
