import React, { useMemo } from 'react';
import { MathVisual, SubjectId } from '../types';
import { mathVisualToDataUrl } from '../utils/mathVisualRenderer';

interface MathVisualFigureProps {
  subjectId: SubjectId;
  visual?: MathVisual;
  compact?: boolean;
}

export const MathVisualFigure: React.FC<MathVisualFigureProps> = ({
  subjectId,
  visual,
  compact = false,
}) => {
  const dataUrl = useMemo(() => {
    if (subjectId !== 'matematika' || !visual) return null;
    return mathVisualToDataUrl(visual);
  }, [subjectId, visual]);

  if (subjectId !== 'matematika' || !visual || !dataUrl) {
    return null;
  }

  return (
    <figure className={compact ? 'mt-3 max-w-md' : 'mt-4'}>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <img
          src={dataUrl}
          alt={visual.caption || 'Ilustrasi gambar soal Matematika'}
          referrerPolicy="no-referrer"
          className={`w-full object-contain ${compact ? 'max-h-48' : 'max-h-64'}`}
        />
      </div>
    </figure>
  );
};
