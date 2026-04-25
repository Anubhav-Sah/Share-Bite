import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { doc, getDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { handleFirestoreError } from '../../lib/error-handler';

export default function EditFood() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    imageUrl: '',
    foodType: 'veg' as 'veg' | 'nonveg',
    quantityTotal: 1,
    location: '',
    pickupStart: '',
    pickupEnd: '',
    expiryTime: '',
    status: 'ACTIVE' as any
  });

  const [foodData, setFoodData] = useState<any>(null);

  useEffect(() => {
    async function fetchFood() {
      if (!id) return;
      try {
        const docRef = doc(db, 'foods', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.donorId !== user?.uid) {
            navigate('/donor');
            return;
          }
          setFoodData(data);

          const formatDate = (ts: Timestamp) => {
            const date = ts.toDate();
            return date.toISOString().slice(0, 16);
          };

          setFormData({
            title: data.title,
            description: data.description || '',
            imageUrl: data.imageUrl || '',
            foodType: data.foodType,
            quantityTotal: data.quantityTotal,
            location: data.location,
            pickupStart: formatDate(data.pickupStart),
            pickupEnd: formatDate(data.pickupEnd),
            expiryTime: formatDate(data.expiryTime),
            status: data.status
          });
        } else {
          setError('Listing not found');
        }
      } catch (err) {
        setError('Failed to fetch listing data');
      } finally {
        setInitialLoading(false);
      }
    }

    if (user) {
      fetchFood();
    }
  }, [id, user, navigate]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2000000) { // 2MB limit
        setError('Image too large. Please use a photo under 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id || !foodData) return;

    setLoading(true);
    setError(null);
    try {
      const foodRef = doc(db, 'foods', id);
      
      const newQuantityTotal = formData.quantityTotal;
      let newQuantityAvailable = foodData.quantityAvailable;

      // If quantity total changed and no reservations yet, update available count too
      if (foodData.quantityAvailable === foodData.quantityTotal) {
        newQuantityAvailable = newQuantityTotal;
      } else {
        // If there are reservations, prevent changing total to less than reserved
        const reservedCount = foodData.quantityTotal - foodData.quantityAvailable;
        if (newQuantityTotal < reservedCount) {
          throw new Error(`Cannot set total less than already reserved quantity (${reservedCount}).`);
        }
        newQuantityAvailable = newQuantityTotal - reservedCount;
      }

      const updateData: any = {
        title: formData.title,
        description: formData.description,
        imageUrl: formData.imageUrl,
        foodType: formData.foodType,
        quantityTotal: newQuantityTotal,
        quantityAvailable: newQuantityAvailable,
        location: formData.location,
        status: formData.status,
        updatedAt: serverTimestamp(),
        pickupStart: Timestamp.fromDate(new Date(formData.pickupStart)),
        pickupEnd: Timestamp.fromDate(new Date(formData.pickupEnd)),
        expiryTime: Timestamp.fromDate(new Date(formData.expiryTime)),
      };

      await updateDoc(foodRef, updateData);
      navigate('/donor');
    } catch (err: any) {
      try {
        handleFirestoreError(err, 'write', `foods/${id}`);
      } catch (e: any) {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center py-32">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-16 px-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-12 rounded-[40px] shadow-2xl shadow-slate-200 border border-slate-100 space-y-12"
      >
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
            Node modification
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Edit Listing</h1>
          <p className="text-slate-400 font-medium">Update parameters for your surplus inventory listing.</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100 mt-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Inventory Title</label>
              <input
                required
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Artisanal Sourdough Batch"
                className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium"
              />
            </div>

            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Status Protocol</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium appearance-none"
              >
                <option value="ACTIVE">ACTIVE (Receiving Reservations)</option>
                <option value="FULL">FULL (No vacancies)</option>
                <option value="EXPIRED">EXPIRED (Not for consumption)</option>
                <option value="CLOSED_BY_DONOR">CLOSED (Manual termination)</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Category Protocol</label>
            <select
              value={formData.foodType}
              onChange={(e) => setFormData({ ...formData, foodType: e.target.value as 'veg' | 'nonveg' })}
              className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium appearance-none"
            >
              <option value="veg">Vegetarian (V)</option>
              <option value="nonveg">Non-Vegetarian (NV)</option>
            </select>
          </div>

          <div className="space-y-4">
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Inventory Description</label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Ingredient list, allergen warnings, or handling instructions..."
              className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium resize-none"
            />
          </div>

          <div className="space-y-4">
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Inventory Visualization (Photo)</label>
            <div className="flex items-center gap-6">
              <div className="flex-shrink-0 w-32 h-32 rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 overflow-hidden flex items-center justify-center">
                {formData.imageUrl ? (
                  <img src={formData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl text-slate-300">📷</span>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  id="food-photo"
                />
                <label 
                  htmlFor="food-photo"
                  className="inline-flex px-6 py-3 bg-white border-2 border-slate-100 rounded-xl text-xs font-bold text-slate-600 cursor-pointer hover:border-emerald-500 hover:text-emerald-600 transition-all shadow-sm"
                >
                  Choose Media
                </label>
                <p className="text-[10px] text-slate-400 font-medium italic">Supports JPG, PNG up to 1MB</p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Units</label>
              <input
                required
                type="number"
                min="1"
                value={formData.quantityTotal}
                onChange={(e) => setFormData({ ...formData, quantityTotal: parseInt(e.target.value) || 0 })}
                className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium"
              />
            </div>
            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Pickup Location</label>
              <input
                required
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Street / Neighborhood"
                className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Pickup Start</label>
              <input
                required
                type="datetime-local"
                value={formData.pickupStart}
                onChange={(e) => setFormData({ ...formData, pickupStart: e.target.value })}
                className="w-full px-6 py-3 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-bold text-xs"
              />
            </div>
            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Pickup End</label>
              <input
                required
                type="datetime-local"
                value={formData.pickupEnd}
                onChange={(e) => setFormData({ ...formData, pickupEnd: e.target.value })}
                className="w-full px-6 py-3 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-bold text-xs"
              />
            </div>
            <div className="space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Expiry Lock</label>
              <input
                required
                type="datetime-local"
                value={formData.expiryTime}
                onChange={(e) => setFormData({ ...formData, expiryTime: e.target.value })}
                className="w-full px-6 py-3 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-bold text-xs"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/donor')}
              className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-xl font-bold text-lg hover:bg-slate-200 transition-all active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-[2] py-5 bg-slate-900 text-white rounded-xl font-bold text-lg hover:bg-slate-800 transition-all disabled:opacity-50 shadow-xl shadow-slate-200 active:scale-[0.98]"
            >
              {loading ? 'Committing Changes...' : 'Save Synchronization'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
