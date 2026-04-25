import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../lib/firebase';
import { collection, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { handleFirestoreError } from '../../lib/error-handler';

export default function AddFood() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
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
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { // 500KB limit for base64 storage
        setError('Image too large. Please use a photo under 500KB.');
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
    if (!user) return;

    setLoading(true);
    setError(null);
    try {
      const foodData = {
        ...formData,
        donorId: user.uid,
        quantityAvailable: formData.quantityTotal,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        pickupStart: Timestamp.fromDate(new Date(formData.pickupStart)),
        pickupEnd: Timestamp.fromDate(new Date(formData.pickupEnd)),
        expiryTime: Timestamp.fromDate(new Date(formData.expiryTime)),
      };

      await addDoc(collection(db, 'foods'), foodData);
      navigate('/donor');
    } catch (err: any) {
      try {
        handleFirestoreError(err, 'write', 'foods');
      } catch (e: any) {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-16 px-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-12 rounded-[40px] shadow-2xl shadow-slate-200 border border-slate-100 space-y-12"
      >
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
            Node publishing
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Create Listing</h1>
          <p className="text-slate-400 font-medium">Define parameters for your surplus inventory redistribution.</p>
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
                <p className="text-[10px] text-slate-400 font-medium italic">Supports JPG, PNG up to 500KB</p>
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-slate-900 text-white rounded-xl font-bold text-lg hover:bg-slate-800 transition-all disabled:opacity-50 shadow-xl shadow-slate-200 active:scale-[0.98]"
          >
            {loading ? 'Transmitting Data...' : 'Broadcast Listing'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
