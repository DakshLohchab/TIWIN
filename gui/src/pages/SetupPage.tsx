import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Settings, CheckCircle, AlertCircle, Loader2, LogOut, Key, Globe, Cpu, Zap, Sparkles } from 'lucide-react';
import axios from 'axios';
import AuthLayout from '../components/AuthLayout';
import CustomSelect from '../components/CustomSelect';

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', icon: <Globe className="w-4 h-4 text-emerald-500" /> },
  { id: 'openrouter', name: 'OpenRouter', icon: <Globe className="w-4 h-4 text-purple-500" /> },
  { id: 'anthropic', name: 'Anthropic', icon: <Globe className="w-4 h-4 text-orange-500" /> },
  { id: 'google', name: 'Google Gemini', icon: <Globe className="w-4 h-4 text-blue-500" /> },
];

const OPENROUTER_MODELS = [
  { id: 'meta-llama/llama-3-8b-instruct:free', name: 'Llama 3 8B (Free)', icon: <Cpu className="w-4 h-4" /> },
  { id: 'meta-llama/llama-3-70b-instruct', name: 'Llama 3 70B', icon: <Cpu className="w-4 h-4" /> },
  { id: 'mistralai/mistral-7b-instruct', name: 'Mistral 7B', icon: <Cpu className="w-4 h-4" /> },
  { id: 'mistralai/mixtral-8x7b-instruct', name: 'Mixtral 8x7B', icon: <Cpu className="w-4 h-4" /> },
  { id: 'google/gemma-7b-it:free', name: 'Gemma 7B (Free)', icon: <Cpu className="w-4 h-4" /> },
  { id: 'openrouter/auto', name: 'Auto (Best for task)', icon: <Sparkles className="w-4 h-4 text-accent-teal" /> },
];

const SetupPage = () => {
  const [provider, setProvider] = useState('openai');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o');
  const [isValidating, setIsValidating] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const { setConfigured, signOut } = useAuth();
  const navigate = useNavigate();

  const handleProviderChange = (newProvider: string) => {
    setProvider(newProvider);
    if (newProvider === 'openrouter') {
      setModel(OPENROUTER_MODELS[0].id);
    } else if (newProvider === 'openai') {
      setModel('gpt-4o');
    } else if (newProvider === 'anthropic') {
      setModel('claude-3-5-sonnet-20240620');
    } else if (newProvider === 'google') {
      setModel('gemini-1.5-pro');
    }
  };

  const handleValidateAndSave = async () => {
    setIsValidating(true);
    setStatus('idle');
    try {
      const valResp = await axios.post('http://127.0.0.1:8000/validate-key', {
        provider,
        api_key: apiKey,
        model
      });

      if (valResp.data.valid) {
        await axios.post('http://127.0.0.1:8000/config', {
          provider,
          api_key: apiKey,
          model
        });
        setStatus('success');
        setTimeout(() => {
          setConfigured(true);
          navigate('/');
        }, 1500);
      } else {
        setStatus('error');
      }
    } catch (e) {
      console.error(e);
      setStatus('error');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <AuthLayout currentStep={2}>
      <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight">System Initialization</h2>
            <p className="text-text-secondary text-sm mt-1">Configure your AI backbone to continue</p>
          </div>
          <button 
            onClick={() => signOut()}
            className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomSelect
              label="Provider"
              options={PROVIDERS}
              value={provider}
              onChange={handleProviderChange}
            />
            
            {provider === 'openrouter' ? (
              <CustomSelect
                label="Model Intelligence"
                options={OPENROUTER_MODELS}
                value={model}
                onChange={setModel}
              />
            ) : (
              <div className="space-y-2 group">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block px-1 group-focus-within:text-accent-blue transition-colors">
                  Model Intelligence
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full bg-surface-100 border border-surface-300 rounded-xl px-4 py-3.5 text-white focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue/50 focus:outline-none transition-all placeholder-gray-600"
                    placeholder="e.g. gpt-4o"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  />
                  <Cpu className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 group">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block px-1 group-focus-within:text-accent-blue transition-colors">
              Secret API Key
            </label>
            <div className="relative">
              <input
                type="password"
                className="w-full bg-surface-100 border border-surface-300 rounded-xl px-4 py-3.5 pl-11 text-white focus:ring-2 focus:ring-accent-blue/50 focus:border-accent-blue/50 focus:outline-none transition-all placeholder-gray-600"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-accent-blue transition-colors" />
            </div>
          </div>

          <div className="pt-4">
            <button
              onClick={handleValidateAndSave}
              disabled={isValidating || !apiKey}
              className={`relative w-full py-4.5 rounded-2xl font-bold text-white transition-all overflow-hidden group active:scale-[0.98] shadow-2xl ${
                status === 'success' ? 'bg-emerald-600' : status === 'error' ? 'bg-red-600' : ''
              } disabled:opacity-30 disabled:cursor-not-allowed`}
            >
              {status === 'idle' && (
                <div className="absolute inset-0 bg-premium-btn opacity-90 group-hover:opacity-100 transition-opacity" />
              )}
              
              <div className="relative z-10 flex items-center justify-center gap-3">
                {isValidating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="tracking-wide">Verifying Integrity...</span>
                  </>
                ) : status === 'success' ? (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    <span className="tracking-wide">System Online</span>
                  </>
                ) : status === 'error' ? (
                  <>
                    <AlertCircle className="w-5 h-5" />
                    <span className="tracking-wide">Validation Failure</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-current group-hover:animate-pulse" />
                    <span className="tracking-wide">Connect Agent Core</span>
                  </>
                )}
              </div>
            </button>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};

export default SetupPage;
