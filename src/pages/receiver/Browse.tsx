import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { FoodListing } from '../../types';
import FoodCard from '../../components/foods/FoodCard';
import { motion } from 'motion/react';
import { Search, Filter } from 'lucide-react';
import { handleFirestoreError } from '../../lib/error-handler';

export default function Browse() {
  const [foods, setFoods] = useState<FoodListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'veg' | 'nonveg'>('all');

  useEffect(() => {
    setError(null);
    const q = query(
      collection(db, 'foods'),
      where('status', '==', 'ACTIVE'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const foodsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FoodListing));
      setFoods(foodsData);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, 'list', 'foods');
      } catch (e: any) {
        setError(e.message);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredFoods = foods.filter(food => {
    const matchesSearch = food.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          food.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || food.foodType === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Syncing live
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tight">Available Meals</h1>
          <div className="flex items-center gap-3">
            <p className="text-slate-500 font-medium max-w-xl">Real-time surplus listings matching your terminal criteria.</p>
            <span className="h-4 w-[1px] bg-slate-200"></span>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-amber-100">
              Protocol Limit: 2 active meals/user
            </div>
          </div>
        </div>

        <div className="flex bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
          {['all', 'veg', 'nonveg'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                filter === f ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      
      {error && (
        <div className="p-6 bg-red-50 text-red-600 rounded-3xl border-2 border-red-100 font-bold text-sm shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-xl shadow-sm">⚠️</div>
          <div>
            <p>{error}</p>
          </div>
        </div>
      )}

      <div className="relative w-full md:max-w-2xl">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
        <input
          type="text"
          placeholder="Search location or meal title..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-14 pr-6 py-5 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 outline-none transition-all bg-white shadow-sm font-medium"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="h-96 bg-slate-100 animate-pulse rounded-2xl"></div>
          ))}
        </div>
      ) : filteredFoods.length > 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {filteredFoods.map((food) => (
            <div key={food.id}>
              <FoodCard food={food} />
            </div>
          ))}
        </motion.div>
      ) : (
        <div className="text-center py-32 space-y-6 bg-white rounded-[48px] border border-slate-100">
          <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
            <Filter className="w-10 h-10 text-slate-300" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-slate-800 tracking-tight">No match found</h3>
            <p className="text-slate-400 font-medium">Try adjusting your search or filters.</p>
          </div>
        </div>
      )}
    </div>
  );
}
