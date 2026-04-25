import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, orderBy, doc, runTransaction, serverTimestamp, getDoc } from 'firebase/firestore';
import { Reservation, FoodListing, UserProfile } from '../../types';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { ShoppingBag, XCircle, MapPin, Clock } from 'lucide-react';
import { handleFirestoreError } from '../../lib/error-handler';
import { cn } from '../../lib/utils';

export default function MyReservations() {
  const { user } = useAuth();
  const [reservations, setReservations] = useState<(Reservation & { food?: FoodListing })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setError(null);

    const q = query(
      collection(db, 'reservations'),
      where('receiverId', '==', user.uid),
      orderBy('reservedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const resData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Reservation));
      
      const resWithFood = await Promise.all(resData.map(async (res) => {
        const foodDoc = await getDoc(doc(db, 'foods', res.foodId));
        return { ...res, food: foodDoc.exists() ? { id: foodDoc.id, ...foodDoc.data() } as FoodListing : undefined };
      }));

      setReservations(resWithFood);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, 'list', 'reservations');
      } catch (e: any) {
        setError(e.message);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleCancel = async (resId: string, foodId: string, quantity: number) => {
    if (!confirm('Are you sure you want to cancel this reservation?')) return;
    setError(null);

    try {
      await runTransaction(db, async (transaction) => {
        const resRef = doc(db, 'reservations', resId);
        const foodRef = doc(db, 'foods', foodId);
        const userRef = doc(db, 'users', user.uid);

        const [resSnap, foodSnap, userSnap] = await Promise.all([
          transaction.get(resRef),
          transaction.get(foodRef),
          transaction.get(userRef)
        ]);

        if (resSnap.data()?.status !== 'PENDING') throw new Error('Cannot cancel a non-pending reservation.');

        const foodData = foodSnap.data() as FoodListing;
        const userData = userSnap.data() as UserProfile;

        transaction.update(resRef, { 
          status: 'CANCELLED',
          cancelledAt: serverTimestamp()
        });

        transaction.update(foodRef, {
          quantityAvailable: foodData.quantityAvailable + quantity,
          status: 'ACTIVE',
          updatedAt: serverTimestamp()
        });

        transaction.update(userRef, {
          activeReservationsCount: Math.max(0, userData.activeReservationsCount - 1)
        });
      });
    } catch (err) {
      try {
        handleFirestoreError(err, 'write', 'transaction:cancel');
      } catch (e: any) {
        setError(e.message);
      }
    }
  };

  return (
    <div className="space-y-12 pb-24">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
          Receiver history
        </div>
        <h1 className="text-5xl font-black text-slate-900 tracking-tight">My Reservations</h1>
        <p className="text-slate-500 font-medium max-w-xl">Track your upcoming node pickups and your history of claims within the network.</p>
      </div>

      {error && (
        <div className="p-6 bg-red-50 text-red-600 rounded-3xl border-2 border-red-100 font-bold text-sm shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-xl shadow-sm">⚠️</div>
          <div>
            <p>{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-32 bg-white rounded-3xl border border-slate-100">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-emerald-600"></div>
        </div>
      ) : reservations.length > 0 ? (
        <div className="grid gap-6">
          {reservations.map((res) => (
            <motion.div 
              key={res.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-8 flex flex-col md:flex-row items-center gap-10 hover:shadow-xl transition-all"
            >
              {res.food?.imageUrl ? (
                <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-sm shrink-0 border border-slate-200">
                  <img src={res.food.imageUrl} alt={res.food.title} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-24 h-24 bg-slate-50 rounded-2xl flex items-center justify-center text-4xl shrink-0 shadow-inner">
                  {res.status === 'PICKED' ? '✅' : res.status === 'CANCELLED' ? '❌' : '🍲'}
                </div>
              )}

              <div className="flex-grow space-y-4 text-center md:text-left">
                <div className="flex flex-wrap justify-center md:justify-start gap-3 items-center">
                  <span className={cn(
                    "px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                    res.status === 'PENDING' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                    res.status === 'PICKED' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-500 border-slate-200'
                  )}>
                    {res.status}
                  </span>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Reserved {format(res.reservedAt.toDate(), 'HH:mm • MMM d')}</span>
                </div>
                
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{res.food?.title || 'System Inventory Node'}</h2>
                
                <div className="flex flex-wrap justify-center md:justify-start gap-6 text-xs font-bold text-slate-500 uppercase tracking-widest">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {res.food?.location}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Window: {res.food ? `${format(res.food.pickupStart.toDate(), 'HH:mm')} - ${format(res.food.pickupEnd.toDate(), 'HH:mm')}` : 'OFFLINE'}
                  </div>
                </div>
              </div>

              <div className="shrink-0 w-full md:w-auto">
                {res.status === 'PENDING' && (
                  <button
                    onClick={() => handleCancel(res.id, res.foodId, res.quantity)}
                    className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-white border-2 border-slate-100 text-slate-400 rounded-2xl font-bold hover:text-red-600 hover:border-red-100 hover:bg-red-50 transition-all active:scale-95 shadow-sm"
                  >
                    <XCircle className="w-5 h-5" /> Cancel Request
                  </button>
                )}
                {res.status === 'PICKED' && (
                  <div className="text-center px-8 py-4 bg-emerald-50 text-emerald-700 rounded-2xl font-bold flex items-center justify-center gap-2 border border-emerald-100 shadow-inner">
                    <CheckIcon className="w-5 h-5" /> Pickup Finalized
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-32 bg-white rounded-[48px] border border-dashed border-slate-200">
          <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">No Active Reservations</h2>
          <p className="text-slate-400 font-medium mt-2">Initialize your first claim via the browse terminal.</p>
        </div>
      )}
    </div>
  );
}

function CheckIcon(props: any) {
  return (
    <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}
