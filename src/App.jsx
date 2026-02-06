import React, { useState } from 'react';
import { PlusCircle, History, Dumbbell, LogOut } from 'lucide-react';
import InputScreen from './components/InputScreen';
import HistoryScreen from './components/HistoryScreen';
import LoginScreen from './components/LoginScreen';
import { useExerciseData } from './hooks/useExerciseData';

function App() {
  const [activeTab, setActiveTab] = useState('input');
  const [userCredentials, setUserCredentials] = useState(() => {
    const saved = localStorage.getItem('gym_credentials');
    return saved ? JSON.parse(saved) : null;
  });

  const { history, addExercise, updateExercise, routineTypes, addRoutineType } = useExerciseData();

  const handleLogin = (credentials) => {
    setUserCredentials(credentials);
    localStorage.setItem('gym_credentials', JSON.stringify(credentials));
  };

  const handleLogout = () => {
    setUserCredentials(null);
    localStorage.removeItem('gym_credentials');
    localStorage.removeItem('gym_exercises_cache');
  };

  if (!userCredentials) {
    return (
      <div className="min-h-screen bg-slate-950 flex justify-center text-slate-100 overflow-hidden font-sans selection:bg-blue-500/30">
        <div className="w-full max-w-md h-[100dvh] flex flex-col relative bg-slate-900/50 shadow-2xl overflow-hidden ring-1 ring-white/5">
          <LoginScreen onLogin={handleLogin} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex justify-center text-slate-100 overflow-hidden font-sans selection:bg-blue-500/30">
      <div className="w-full max-w-md h-[100dvh] flex flex-col relative bg-slate-900/50 shadow-2xl overflow-hidden ring-1 ring-white/5">

        {/* Header */}
        <header className="px-6 py-5 bg-slate-900/80 backdrop-blur-xl border-b border-white/5 z-20 flex items-center justify-between sticky top-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20">
              <Dumbbell className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Gym Tracker</h1>
              <p className="text-xs text-slate-400 font-medium">{new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white hover:bg-red-500/20 transition-all border border-slate-700"
            title="Cerrar Sesión"
          >
            <LogOut size={16} />
          </button>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto pb-24 scrollbar-hide relative">

          {/* Background Gradient Blurs */}
          <div className="fixed top-20 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -z-10 mix-blend-screen"></div>
          <div className="fixed bottom-20 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none -z-10 mix-blend-screen"></div>

          <div className="p-5">
            {activeTab === 'input' ? (
              <InputScreen
                routineTypes={routineTypes}
                addRoutineType={addRoutineType}
                addExercise={addExercise}
                history={history}
                userCredentials={userCredentials}
              />
            ) : (
              <HistoryScreen
                history={history}
                updateExercise={updateExercise}
                userCredentials={userCredentials}
              />
            )}
          </div>
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-sm glass rounded-2xl flex justify-around p-1 shadow-2xl z-30 ring-1 ring-white/10">
          <button
            onClick={() => setActiveTab('input')}
            className={`flex-1 flex flex-col items-center justify-center py-3 rounded-xl transition-all duration-300 ${activeTab === 'input'
              ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25 scale-105'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
          >
            <PlusCircle size={24} strokeWidth={activeTab === 'input' ? 2.5 : 2} />
            <span className={`text-[10px] mt-1 font-medium transition-all ${activeTab === 'input' ? 'opacity-100' : 'opacity-0 h-0 hidden'}`}>Nueva Rutina</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex flex-col items-center justify-center py-3 rounded-xl transition-all duration-300 ${activeTab === 'history'
              ? 'bg-purple-600/90 text-white shadow-lg shadow-purple-500/25 scale-105'
              : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
          >
            <History size={24} strokeWidth={activeTab === 'history' ? 2.5 : 2} />
            <span className={`text-[10px] mt-1 font-medium transition-all ${activeTab === 'history' ? 'opacity-100' : 'opacity-0 h-0 hidden'}`}>Entrenamientos</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export default App;
