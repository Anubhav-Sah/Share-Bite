import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { auth } from '../../lib/firebase';
import { LogOut, User, PlusCircle, LayoutDashboard, Search, Calendar, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

export default function Navbar() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
            <Utensils className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-800">ShareBite</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          <Link to="/browse" className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50">
            <Search className="w-4 h-4" /> Browse Nearby
          </Link>

          {profile?.role === 'donor' && (
            <>
              <Link to="/donor" className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50">
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Link>
              <Link to="/donor/add" className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50">
                <PlusCircle className="w-4 h-4" /> Donate Food
              </Link>
            </>
          )}

          {profile?.role === 'receiver' && (
            <Link to="/my-reservations" className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50">
              <Calendar className="w-4 h-4" /> My Reservations
            </Link>
          )}
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              {!profile ? (
                <Link 
                  to="/register" 
                  className="text-xs font-bold px-4 py-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-all border border-amber-200"
                >
                  Complete Setup
                </Link>
              ) : (
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-sm font-bold text-slate-800">{profile.name}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{profile.role}</span>
                </div>
              )}
              <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5 text-slate-600" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="text-sm font-bold text-slate-600 px-4 py-2 hover:bg-slate-50 rounded-lg transition-all">
                Login
              </Link>
              <Link 
                to="/register" 
                className="text-sm font-bold px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100"
              >
                Join Now
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
