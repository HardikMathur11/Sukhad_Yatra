import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Shield } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

interface EmptyConnectionStateProps {
  title?: string;
  subtitle?: string;
}

export const EmptyConnectionState: React.FC<EmptyConnectionStateProps> = ({
  title,
  subtitle,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto">
      <div className="w-12 h-12 rounded-xl bg-[#FDF0ED] border border-[#F5C6BD] text-[#EB5E4C] flex items-center justify-center mx-auto mb-4">
        <Shield className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-bold text-[#1E2022]">{title ?? t.empty.title}</h2>
      <p className="text-sm text-[#757982] mt-2 leading-relaxed">
        {subtitle ?? t.empty.subtitle}
      </p>
      <button
        type="button"
        onClick={() => navigate('/add-connection')}
        className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>{t.empty.cta}</span>
      </button>
    </div>
  );
};
