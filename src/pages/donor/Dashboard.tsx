import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc, getDoc, runTransaction, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { FoodListing, Reservation, UserProfile } from '../../types';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { Plus, Check, Clock, AlertCircle, MapPin, Edit2, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { handleFirestoreError } from '../../lib/error-handler';
import { cn } from '../../lib/utils';

export default function DonorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState<FoodListing[]>([]);
  const [reservations, setReservations] = useState<Record<string, (Reservation & { receiver?: UserProfile })[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setError(null);

    // 1. Listen to Food Listings
    const qListings = query(
      collection(db, 'foods'),
      where('donorId', '==', user.uid)
    );

    const unsubscribeListings = onSnapshot(qListings, (snapshot) => {
      const foodsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FoodListing));
      // Sort in memory to avoid index requirements, handle potential null timestamps during local sync
      foodsData.sort((a, b) => {
        const timeA = a.createdAt?.toMillis() || Date.now();
        const timeB = b.createdAt?.toMillis() || Date.now();
        return timeB - timeA;
      });
      setListings(foodsData);
      setLoading(false);
    }, (err) => {
      console.error('Listings error:', err);
      setError(`Listings Error: ${err.message}`);
      setLoading(false);
    });

    // 2. Listen to Reservations
    const qReservations = query(
      collection(db, 'reservations'),
      where('donorId', '==', user.uid)
    );

    const receiverCache: Record<string, UserProfile> = {};

    const unsubscribeReservations = onSnapshot(qReservations, async (snapshot) => {
      const resData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Reservation));
      // Sort in memory, handle null timestamps
      resData.sort((a, b) => {
        const timeA = a.reservedAt?.toMillis() || Date.now();
        const timeB = b.reservedAt?.toMillis() || Date.now();
        return timeB - timeA;
      });
      
      const groupReservations = (currentCache: Record<string, UserProfile>) => {
        const resMap: Record<string, (Reservation & { receiver?: UserProfile })[]> = {};
        resData.forEach(r => {
          if (!resMap[r.foodId]) resMap[r.foodId] = [];
          resMap[r.foodId].push({
            ...r,
            receiver: currentCache[r.receiverId]
          });
        });
        return resMap;
      };

      // 1. Initial regroup with existing cache
      setReservations(groupReservations(receiverCache));

      // 2. Fetch missing receiver profiles in parallel
      const missingIds = Array.from(new Set(resData.map(r => r.receiverId).filter(id => !receiverCache[id])));
      if (missingIds.length > 0) {
        await Promise.all(missingIds.map(async (rid) => {
          try {
            const uSnap = await getDoc(doc(db, 'users', rid));
            if (uSnap.exists()) {
              receiverCache[rid] = { uid: uSnap.id, ...uSnap.data() } as UserProfile;
            }
          } catch (e) {
            console.warn('Profile fetch failed', e);
          }
        }));
        
        // 3. Final regroup with new cache
        setReservations(groupReservations(receiverCache));
      }
    }, (err) => {
      console.error('Reservations error:', err);
      // Don't show blocking error for sync if profiles fail
    });

    return () => {
      unsubscribeListings();
      unsubscribeReservations();
    };
  }, [user]);

  const handleMarkPicked = async (resId: string, receiverId: string) => {
    setError(null);
    try {
      await runTransaction(db, async (transaction) => {
        const resRef = doc(db, 'reservations', resId);
        const userRef = doc(db, 'users', receiverId);

        const [resSnap, userSnap] = await Promise.all([
          transaction.get(resRef),
          transaction.get(userRef)
        ]);

        if (!resSnap.exists()) throw new Error('Reservation not found');
        if (resSnap.data().status !== 'PENDING') throw new Error('Reservation already processed');

        const userData = userSnap.data() as UserProfile;

        transaction.update(resRef, { 
          status: 'PICKED',
          pickedAt: serverTimestamp()
        });

        if (userSnap.exists()) {
          const count = userData.activeReservationsCount || 0;
          transaction.update(userRef, {
            activeReservationsCount: Math.max(0, count - 1)
          });
        }
      });
    } catch (err) {
      try {
        handleFirestoreError(err, 'write', `transaction:picked:${resId}`);
      } catch (e: any) {
        setError(e.message);
      }
    }
  };

  const handleDeleteListing = async (foodId: string) => {
    if (!window.confirm('Are you sure you want to delete this listing? This action cannot be undone.')) return;
    setError(null);
    try {
      await deleteDoc(doc(db, 'foods', foodId));
    } catch (err) {
      try {
        handleFirestoreError(err, 'delete', `foods/${foodId}`);
      } catch (e: any) {
        setError(e.message);
      }
    }
  };

  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
            Donor Terminal
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tight">Impact Dashboard</h1>
          <p className="text-slate-500 font-medium">Manage your community surplus and active reservations.</p>
        </div>
        <Link 
          to="/donor/add"
          className="flex items-center gap-2 px-8 py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 shadow-xl shadow-slate-200 transition-all active:scale-95"
        >
          <Plus className="w-5 h-5" /> Publish New Listing
        </Link>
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
      ) : listings.length > 0 ? (
        <div className="space-y-8">
          {listings.map((food) => (
            <motion.div 
              key={food.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="p-8 md:p-12 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start gap-8 bg-slate-50/50">
                <div className="flex flex-col md:flex-row items-center gap-8 flex-grow">
                  {food.imageUrl ? (
                    <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-sm shrink-0 border border-slate-200">
                      <img src={food.imageUrl} alt={food.title} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center text-4xl shrink-0 shadow-sm border border-slate-100">🍎</div>
                  )}
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border",
                        food.status === 'ACTIVE' ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-100 text-slate-500 border-slate-200"
                      )}>
                        {food.status}
                      </span>
                      <span className="text-xs font-bold text-slate-400 capitalize tracking-tighter">Sync: {format(food.createdAt.toDate(), 'HH:mm • MMM d')}</span>
                      
                      <div className="flex items-center gap-2 ml-4">
                        <button 
                          onClick={() => navigate(`/donor/edit/${food.id}`)}
                          className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                          title="Edit Listing"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteListing(food.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">{food.title}</h2>
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-500 uppercase tracking-widest">
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/> {food.location}</span>
                      <span className="h-3 w-[1px] bg-slate-200"></span>
                      <span>{food.foodType}</span>
                    </div>
                  </div>
                </div>
                <div className="text-center p-6 bg-white rounded-2xl border border-slate-100 shadow-inner min-w-[120px]">
                  <div className="text-4xl font-black text-emerald-600 leading-none mb-1">
                    {food.quantityAvailable.toString().padStart(2, '0')}
                  </div>
                  <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">Hold: {food.quantityTotal}</p>
                </div>
              </div>

              <div className="p-8 md:p-12 bg-white">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Live Node Reservations
                  </h3>
                  <span className="text-xs font-bold text-slate-400">{reservations[food.id]?.length || 0} Total</span>
                </div>
                
                {reservations[food.id]?.length > 0 ? (
                  <div className="grid gap-4">
                    {reservations[food.id].map((res) => (
                      <div key={res.id} className="flex flex-col sm:flex-row items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-emerald-200 transition-colors">
                        <div className="flex items-center gap-5">
                          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-lg shadow-sm border border-slate-100">
                            {res.receiver?.name ? res.receiver.name[0].toUpperCase() : '👤'}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800">{res.receiver?.name || 'Anonymous Receiver'}</div>
                            <div className="text-xs text-emerald-600 font-bold">{res.receiver?.phone || 'No Phone Protocol'}</div>
                            <div className="text-[10px] font-bold text-slate-400 mt-1">Quantity: {res.quantity} units</div>
                          </div>
                        </div>
                        
                        <div className="mt-4 sm:mt-0 flex items-center gap-6">
                          <span className={cn(
                            "text-[10px] font-bold px-4 py-1.5 rounded-full uppercase tracking-widest",
                             res.status === 'PICKED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          )}>
                            {res.status}
                          </span>
                          {res.status === 'PENDING' && (
                            <button
                              onClick={() => handleMarkPicked(res.id, res.receiverId)}
                              className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 active:scale-95"
                            >
                              Finalize Pickup
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No active reservation sessions</p>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-32 bg-white rounded-[40px] border border-dashed border-slate-200">
          <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">System Idle</h2>
          <p className="text-slate-400 font-medium mt-2">Publish your first surplus listing to begin impact tracking.</p>
        </div>
      )}
    </div>
  );
}
