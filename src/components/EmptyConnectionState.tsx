import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ShieldCheck } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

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
    <Card padding="lg" className="text-center max-w-3xl mx-auto py-10 px-6 sm:px-10">
      <div className="w-12 h-12 rounded-xl bg-[#176B52]/10 border border-[#176B52]/20 text-[#176B52] flex items-center justify-center mx-auto mb-4">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-bold text-[var(--fm-text)]">{title ?? t.empty.title}</h2>
      <p className="text-sm text-[var(--fm-text-secondary)] mt-2 leading-relaxed">
        {subtitle ?? t.empty.subtitle}
      </p>
      <div className="mt-5 flex justify-center">
        <Button
          onClick={() => navigate('/add-connection')}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {t.empty.cta}
        </Button>
      </div>
    </Card>
  );
};
