import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { UserRole } from '../types';
import { handleFirestoreError } from '../lib/error-handler';
import { cn } from '../lib/utils';

export default function Register() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!role || !name) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      let currentUser = auth.currentUser;
      
      if (!currentUser) {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        currentUser = result.user;
      }
      
      const userRef = doc(db, 'users', currentUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        navigate('/');
        return;
      }

      await setDoc(userRef, {
        name,
        email: currentUser.email,
        phone,
        role,
        verified: true, // Verification bypass as requested
        rating: 5.0,
        strikeCount: 0,
        activeReservationsCount: 0,
        createdAt: serverTimestamp(),
      });
      
      navigate('/');
    } catch (err: any) {
      try {
        const path = auth.currentUser ? `users/${auth.currentUser.uid}` : 'auth/signup';
        handleFirestoreError(err, 'write', path);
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
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest border border-emerald-100 mb-2">
            Protocol onboarding
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Onboarding</h1>
          <p className="text-slate-400 font-medium max-w-xs mx-auto">Define your operational role within the ShareBite network.</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <button
            onClick={() => setRole('donor')}
            className={`p-10 rounded-2xl border-2 transition-all text-left space-y-6 ${
              role === 'donor' ? 'border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-100' : 'border-slate-100 hover:border-slate-300 bg-slate-50'
            }`}
          >
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm transition-colors",
              role === 'donor' ? "bg-white text-emerald-600" : "bg-white text-slate-400"
            )}>🍎</div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl tracking-tight">Donor</h3>
              <p className="text-xs text-slate-500 mt-2 font-medium leading-relaxed">Publish surplus inventory for local community redistribution.</p>
            </div>
          </button>

          <button
            onClick={() => setRole('receiver')}
            className={`p-10 rounded-2xl border-2 transition-all text-left space-y-6 ${
              role === 'receiver' ? 'border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-100' : 'border-slate-100 hover:border-slate-300 bg-slate-50'
            }`}
          >
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm transition-colors",
              role === 'receiver' ? "bg-white text-emerald-600" : "bg-white text-slate-400"
            )}>🥣</div>
            <div>
              <h3 className="font-bold text-slate-800 text-xl tracking-tight">Receiver</h3>
              <p className="text-xs text-slate-500 mt-2 font-medium leading-relaxed">Access real-time listings for local food claiming and pickup.</p>
            </div>
          </button>
        </div>

        {role && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8 pt-8 border-t border-slate-50"
          >
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Official Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name or entity"
                  className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium"
                />
              </div>
              
              <div className="space-y-4">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Contact Protocol (Phone)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-6 py-4 rounded-xl bg-slate-50 border-2 border-slate-50 focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium"
                />
              </div>
            </div>

            <button
              onClick={handleRegister}
              disabled={loading}
              className="w-full py-5 bg-slate-900 text-white rounded-xl font-bold text-lg hover:bg-slate-800 transition-all disabled:opacity-50 shadow-xl shadow-slate-200 active:scale-[0.98]"
            >
              {loading ? 'Authorizing...' : 'Initialize Profile'}
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
