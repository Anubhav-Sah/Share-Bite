import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Heart, ShieldCheck, Clock, Users } from 'lucide-react';

export default function Home() {
  const { user, profile } = useAuth();

  return (
    <div className="space-y-24 py-16">
      {/* Hero Section */}
      <section className="text-center space-y-8 max-w-4xl mx-auto px-6">
        <motion.div
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8, ease: "circOut" }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-widest mb-6 border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Join the movement
          </div>
          <h1 className="text-6xl md:text-8xl font-black text-slate-900 tracking-tight leading-[0.9]">
            Share Food. <br /> 
            <span className="text-emerald-600 italic">Save Planet.</span>
          </h1>
          <p className="text-xl text-slate-500 mt-8 max-w-2xl mx-auto leading-relaxed font-medium">
            ShareBite connects surplus food donors with the community in real-time. Join thousands reducing waste and building local resilience.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex flex-wrap justify-center gap-4 pt-6"
        >
          <Link 
            to="/browse" 
            className="px-10 py-5 bg-slate-900 text-white rounded-2xl text-lg font-bold hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-95"
          >
            Browse Nearby
          </Link>
          {!user && (
            <Link 
              to="/register" 
              className="px-10 py-5 bg-white border-2 border-slate-200 text-slate-700 rounded-2xl text-lg font-bold hover:bg-slate-50 transition-all active:scale-95"
            >
              Start Donating
            </Link>
          )}
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 px-6">
        {[
          {
            icon: Heart,
            title: "Zero Waste",
            desc: "Redistribute surplus food efficiently to minimize local environmental impact."
          },
          {
            icon: ShieldCheck,
            title: "Secure Claims",
            desc: "Role-based terminal handles atomic transactions to ensure item availability."
          },
          {
            icon: Clock,
            title: "Live Monitoring",
            desc: "Real-time sync engine provides instant inventory updates for donors."
          },
          {
            icon: Users,
            title: "Community Trust",
            desc: "Integrated rating and strike system ensures protocol compliance."
          }
        ].map((feature, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-10 rounded-[32px] border border-slate-200 hover:border-emerald-200 hover:shadow-2xl hover:shadow-emerald-100 transition-all group"
          >
            <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mb-8 group-hover:bg-emerald-50 transition-colors">
              <feature.icon className="w-6 h-6 text-slate-400 group-hover:text-emerald-600 transition-colors" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-4 tracking-tight">{feature.title}</h3>
            <p className="text-slate-500 text-sm leading-relaxed font-medium">{feature.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* Stats/Mission Section */}
      <section className="px-6">
        <div className="bg-slate-900 rounded-[48px] overflow-hidden shadow-2xl relative">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-emerald-600/10 skew-x-[-20deg] translate-x-12"></div>
          <div className="grid md:grid-cols-2 items-center relative z-10">
            <div className="p-16 md:p-24 space-y-8">
              <h2 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-tight">
                Our System is <br />
                <span className="text-emerald-400 italic">Built for Impact.</span>
              </h2>
              <p className="text-lg text-slate-400 leading-relaxed font-medium">
                We empower donors with a robust inventory terminal and receivers with transparent, real-time access. Every transaction is a step towards a zero-waste future.
              </p>
              
              <div className="grid grid-cols-2 gap-8 pt-8">
                <div className="space-y-1">
                  <div className="text-4xl font-black text-white">42k+</div>
                  <div className="text-xs font-bold uppercase tracking-widest text-emerald-400">Meals Salvaged</div>
                </div>
                <div className="space-y-1">
                  <div className="text-4xl font-black text-white">1.2m</div>
                  <div className="text-xs font-bold uppercase tracking-widest text-emerald-400">CO₂ Saved (g)</div>
                </div>
              </div>
            </div>
            <div className="hidden md:block h-full min-h-[500px] bg-[url('https://images.unsplash.com/photo-1593113598332-cd288d649433?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80')] bg-cover bg-center grayscale contrast-125 hover:grayscale-0 transition-all duration-700">
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
