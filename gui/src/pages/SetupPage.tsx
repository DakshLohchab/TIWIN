import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Settings, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

const SetupPage = () => {
  const [provider, setProvider] = useState('openai');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o');
  const [isValidating, setIsValidating] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const { setConfigured } = useAuth();
  const navigate = useNavigate();

  const handleValidateAndSave = async () => {
    setIsValidating(true);
    setStatus('idle');
    try {
      // 1. Validate key via backend
      const valResp = await axios.post('http://127.0.0.1:8000/validate-key', {
        provider,
        api_key: apiKey,
        model
      });

      if (valResp.data.valid) {
        // 2. Save config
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
    <div className="flex items-center justify-center min-h-screen bg-dark-900">
      <div className="w-full max-w-xl p-10 glass rounded-3xl shadow-2xl border border-white/5">
        <div className="flex items-center space-x-4 mb-8">
          <div className="p-3 bg-accent-primary/20 rounded-2xl">
            <Settings className="w-8 h-8 text-accent-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">LLM Configuration</h2>
            <p className="text-gray-400 text-sm">Configure your agent's brain</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Provider</label>
              <select
                className="w-full bg-dark-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-accent-primary focus:outline-none transition-all"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              >
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="google">Google Gemini</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Model Name</label>
              <input
                type="text"
                className="w-full bg-dark-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-accent-primary focus:outline-none transition-all"
                placeholder="e.g. gpt-4o"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">API Key</label>
            <input
              type="password"
              className="w-full bg-dark-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-accent-primary focus:outline-none transition-all"
              placeholder="sk-..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>

          <div className="pt-4">
            <button
              onClick={handleValidateAndSave}
              disabled={isValidating || !apiKey}
              className={`w-full py-4 rounded-2xl font-bold text-white transition-all flex items-center justify-center space-x-2 ${
                status === 'success' 
                  ? 'bg-green-600' 
                  : status === 'error'
                  ? 'bg-red-600'
                  : 'bg-accent-primary hover:bg-accent-primary/80'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isValidating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Validating...</span>
                </>
              ) : status === 'success' ? (
                <>
                  <CheckCircle className="w-5 h-5" />
                  <span>Configured!</span>
                </>
              ) : status === 'error' ? (
                <>
                  <AlertCircle className="w-5 h-5" />
                  <span>Validation Failed</span>
                </>
              ) : (
                <span>Initialize Agent</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetupPage;
