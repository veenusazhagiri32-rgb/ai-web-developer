import React from 'react';
import type { GeneratedWebsiteData, VisualArchetypeId } from '../types/website';
import { DesignBlueprintView } from './DesignBlueprintView';

interface DesignBlueprintModalProps {
  site: GeneratedWebsiteData;
  isOpen: boolean;
  onClose: () => void;
  onApplyArchetype: (archetypeId: VisualArchetypeId) => void;
  onRerunVerification: () => void;
}

export function DesignBlueprintModal({
  site,
  isOpen,
  onClose,
  onApplyArchetype,
  onRerunVerification,
}: DesignBlueprintModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Design Blueprint Specification"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl">
        <DesignBlueprintView
          site={site}
          onApplyArchetype={onApplyArchetype}
          onRerunVerification={onRerunVerification}
          onClose={onClose}
          variant="standalone"
        />
      </div>
    </div>
  );
}

