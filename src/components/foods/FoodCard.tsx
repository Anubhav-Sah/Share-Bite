import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FoodListing, UserProfile } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Clock, Info, ShieldCheck, Utensils, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { db } from '../../lib/firebase';
import { doc, runTransaction, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { handleFirestoreError } from '../../lib/error-handler';
import { cn } from '../../lib/utils';

interface FoodCardProps {
  food: FoodListing;
}

export default function FoodCard({ food }: FoodCardProps) {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const handleReserve = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!profile) {
      navigate('/register');
      return;
    }
    if (profile.role !== 'receiver') {
      setError('Only receivers can claim food.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await runTransaction(db, async (transaction) => {
        const foodRef = doc(db, 'foods', food.id);
        const userRef = doc(db, 'users', user.uid);
        
        const [foodDoc, userDoc] = await Promise.all([
          transaction.get(foodRef),
          transaction.get(userRef)
        ]);

        if (!foodDoc.exists()) throw new Error('Listing does not exist.');
        const foodData = foodDoc.data() as FoodListing;

        if (foodData.status !== 'ACTIVE') throw new Error('Listing is no longer active.');
        if (foodData.quantityAvailable < 1) throw new Error('No more servings available.');

        const userData = userDoc.data() as UserProfile;
        if (userData.activeReservationsCount >= 2) {
          throw new Error('You already have 2 active reservations. Please complete them before claiming more.');
        }

        // Update food quantity
        const newQtyAvailable = foodData.quantityAvailable - 1;
        transaction.update(foodRef, {
          quantityAvailable: newQtyAvailable,
          status: newQtyAvailable === 0 ? 'FULL' : 'ACTIVE',
          updatedAt: serverTimestamp()
        });

        // Update user counter
        transaction.update(userRef, {
          activeReservationsCount: userData.activeReservationsCount + 1
        });

        // Create reservation
        const resRef = doc(collection(db, 'reservations'));
        transaction.set(resRef, {
          foodId: food.id,
          donorId: food.donorId,
          receiverId: user.uid,
          quantity: 1,
          status: 'PENDING',
          reservedAt: serverTimestamp()
        });
      });

      setSuccess(true);
    } catch (err: any) {
      try {
        handleFirestoreError(err, 'write', 'transaction:reserve');
      } catch (e: any) {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl transition-all h-full"
    >
      <div className="relative h-48 bg-slate-100 flex items-center justify-center overflow-hidden">
        <div className="absolute top-4 left-4 z-10">
          <span className={cn(
            "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest backdrop-blur bg-white/90 shadow-sm flex items-center gap-1.5",
            food.status === 'ACTIVE' ? "text-emerald-700" : "text-slate-500"
          )}>
            {food.status === 'ACTIVE' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>}
            {food.status}
          </span>
        </div>
        
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          <button 
            onClick={() => {/* Implement reporting */}}
            className="p-2 bg-white/90 backdrop-blur rounded-full text-slate-400 hover:text-red-500 transition-colors shadow-sm"
            title="Report Listing"
          >
            <AlertCircle className="w-4 h-4" />
          </button>
        </div>

        {food.imageUrl ? (
          <img 
            src={food.imageUrl} 
            alt={food.title} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
          />
        ) : (
          <Utensils className="w-16 h-16 text-slate-200 group-hover:scale-110 transition-transform duration-500" />
        )}
        
        <div className="absolute bottom-4 left-4 text-xs font-bold text-white bg-slate-900/40 backdrop-blur px-3 py-1 rounded-lg">
          {food.foodType.toUpperCase()}
        </div>
      </div>

      <div className="p-6 flex-grow flex flex-col">
        <div className="mb-4">
          <h3 className="text-xl font-bold text-slate-800 leading-tight mb-2 group-hover:text-emerald-600 transition-colors">{food.title}</h3>
          <p className="text-slate-500 line-clamp-2 text-sm leading-relaxed">{food.description}</p>
        </div>

        <div className="mb-6 border-y border-slate-100 py-3 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-tight">Available</span>
            <span className="text-emerald-600 font-bold text-lg leading-tight">{food.quantityAvailable.toString().padStart(2, '0')} Left</span>
          </div>
        </div>

        <div className="space-y-2 mb-6">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {food.location}
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Ends: {format(food.pickupEnd.toDate(), 'HH:mm')}
          </div>
        </div>

        <div className="mt-auto pt-2">
          <AnimatePresence mode="wait">
            {success ? (
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full py-3 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center gap-2 font-bold text-sm shadow-inner"
              >
                <ShieldCheck className="w-5 h-5" /> Reserved Successfully
              </motion.div>
            ) : (
              <div className="space-y-4">
                {error && <p className="text-[10px] text-red-600 text-center font-bold px-2">{error}</p>}
                <button
                  onClick={handleReserve}
                  disabled={loading || food.quantityAvailable === 0 || (profile && profile.role !== 'receiver')}
                  className={cn(
                    "w-full py-3 rounded-xl font-bold text-sm transition-all shadow-md active:scale-[0.98] disabled:shadow-none disabled:active:scale-100",
                    food.quantityAvailable === 0 
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-slate-900 text-white hover:bg-slate-800 shadow-slate-200"
                  )}
                >
                  {loading ? 'Confirming...' : food.quantityAvailable === 0 ? 'Waitlist Only' : 'Reserve Now'}
                </button>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
