import React from 'react';
import { CheckCircle2, Circle, Zap } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
  currentStep: 1 | 2;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children, currentStep }) => {
  return (
    <div className="bg-background min-h-screen flex text-gray-100 antialiased selection:bg-accent-blue/30 overflow-hidden relative">
      {/* Animated Mesh Background */}
      <div className="absolute inset-0 bg-mesh-gradient opacity-60 pointer-events-none" />

      {/* Sidebar */}
      <div className="w-80 border-r border-surface-300 bg-surface-100 backdrop-blur-2xl p-8 flex flex-col justify-between relative z-10 hidden md:flex">
        <div>
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 rounded-xl bg-premium-btn flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.3)]">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">Automation Agent</span>
          </div>

          <nav className="space-y-12">
            <div className={`flex items-center gap-4 transition-all duration-500 ${currentStep >= 1 ? 'text-accent-blue' : 'text-gray-500'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${currentStep >= 1 ? 'bg-accent-blue/20 ring-1 ring-accent-blue/50' : 'bg-surface-200 border border-surface-300'}`}>
                {currentStep > 1 ? <CheckCircle2 className="w-6 h-6" /> : <Circle className={`w-3 h-3 ${currentStep >= 1 ? 'fill-current' : ''}`} />}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-widest opacity-50">Step 1</span>
                <span className={`text-sm font-semibold ${currentStep === 1 ? 'text-white' : ''}`}>Authentication</span>
              </div>
            </div>

            <div className="relative">
              <div className="absolute left-5 -top-10 w-px h-10 bg-surface-300" />
              <div className={`flex items-center gap-4 transition-all duration-500 ${currentStep >= 2 ? 'text-accent-blue' : 'text-gray-500'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${currentStep >= 2 ? 'bg-accent-blue/20 ring-1 ring-accent-blue/50' : 'bg-surface-200 border border-surface-300'}`}>
                  {currentStep > 2 ? <CheckCircle2 className="w-6 h-6" /> : <Circle className={`w-3 h-3 ${currentStep >= 2 ? 'fill-current' : ''}`} />}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold uppercase tracking-widest opacity-50">Step 2</span>
                  <span className={`text-sm font-semibold ${currentStep === 2 ? 'text-white' : ''}`}>Initialization</span>
                </div>
              </div>
            </div>
          </nav>
        </div>

        <div className="space-y-4">
           <div className="p-4 bg-surface-100 rounded-2xl border border-surface-300">
             <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Status</p>
             <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
               <span className="text-xs font-medium text-white">System Ready</span>
             </div>
           </div>
           <div className="text-[10px] text-gray-600 font-medium px-2">
             v1.0.0 • Secure Operator Channel
           </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-10 overflow-y-auto">
        <div className="w-full max-w-md py-12">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
