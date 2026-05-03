import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface Option {
  id: string;
  name: string;
  icon?: React.ReactNode;
}

interface CustomSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

const CustomSelect: React.FC<CustomSelectProps> = ({ options, value, onChange, placeholder, label }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.id === value);

  return (
    <div className="relative group" ref={ref}>
      {label && (
        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 block px-1 group-focus-within:text-accent-blue transition-colors">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between bg-surface-100 border rounded-xl py-3.5 px-4 text-white hover:bg-surface-200 transition-all focus:outline-none ${
          isOpen ? 'border-accent-blue ring-2 ring-accent-blue/50' : 'border-surface-300'
        }`}
      >
        <div className="flex items-center gap-3">
          {selectedOption?.icon}
          <span className={selectedOption ? 'text-white' : 'text-gray-500'}>
            {selectedOption ? selectedOption.name : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#0A0A0F] border border-surface-300 rounded-xl shadow-2xl p-1 z-50 backdrop-blur-3xl max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                onChange(option.id);
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-lg cursor-pointer transition-colors ${
                value === option.id 
                  ? 'bg-accent-blue/20 text-accent-blue' 
                  : 'hover:bg-surface-200 text-gray-300 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                {option.icon}
                <span className="text-sm font-medium">{option.name}</span>
              </div>
              {value === option.id && <Check className="w-4 h-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomSelect;
