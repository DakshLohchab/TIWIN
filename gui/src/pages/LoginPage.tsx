import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Loader2, ArrowRight } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';

const LoginPage = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const { error } = isSignUp 
        ? await signUp(email, password) 
        : await signIn(email, password);

      if (error) {
        setError(error.message);
      } else {
        if (isSignUp) {
          setError('Check your email for confirmation link!');
        } else {
          navigate('/setup');
        }
      }
    } catch (err: any) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout currentStep={1}>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center md:text-left">
          <h2 className="text-4xl font-bold text-white tracking-tight mb-3">
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="text-text-secondary text-sm">
            {isSignUp 
              ? 'Join the high-performance automation ecosystem.' 
              : 'Secure access to your Automation Agent environment.'}
          </p>
        </div>

        <div className="space-y-6">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-surface-100 hover:bg-surface-200 border border-surface-300 rounded-2xl text-white font-semibold transition-all duration-300 hover:-translate-y-0.5 group"
          >
            <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-4 my-8">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-surface-300 to-transparent" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600">OR CONTINUE WITH</span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-surface-300 to-transparent" />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="relative group">
              <input
                type="email"
                required
                className="w-full bg-surface-100 border border-surface-300 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-600 focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue/50 focus:outline-none transition-all peer"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-accent-blue transition-colors" />
            </div>

            <div className="relative group">
              <input
                type="password"
                required
                className="w-full bg-surface-100 border border-surface-300 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-600 focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue/50 focus:outline-none transition-all peer"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-accent-blue transition-colors" />
            </div>

            {error && (
              <div className={`p-4 rounded-xl text-xs font-semibold text-center animate-in zoom-in-95 duration-300 ${
                error.includes('confirmation') 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-4 px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-white font-bold transition-all disabled:opacity-50 active:scale-[0.98]"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-accent-blue" />
              ) : (
                <>
                  <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-4">
            <button
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs font-bold text-gray-500 uppercase tracking-widest hover:text-accent-blue transition-colors"
            >
              {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
