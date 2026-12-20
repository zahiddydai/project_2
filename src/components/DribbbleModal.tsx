import {useEffect} from 'react';
import {X} from 'lucide-react';
import {type ProjectItem} from '../lib/siteTypes';
import {DribbbleIcon, ProjectArtwork} from './Icons';

interface DribbbleModalProps {
  isOpen: boolean;
  dribbbleHandle: string;
  projects: ProjectItem[];
  onClose: () => void;
  onViewPortfolio: () => void;
}

export function DribbbleModal({
  isOpen,
  dribbbleHandle,
  projects,
  onClose,
  onViewPortfolio
}: DribbbleModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dribbble-modal-title"
    >
      <div
        className="view-enter relative w-full max-w-[460px] rounded-[24px] bg-white p-7 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close shots preview"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#EFEFEF] text-[#333333] hover:bg-[#E2E2E2] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 text-[#111111]">
          <DribbbleIcon className="w-5 h-5" />
          <h2
            id="dribbble-modal-title"
            className="text-xl font-bold tracking-[-0.02em]"
            style={{fontFamily: 'var(--font-display)'}}
          >
            Recent shots
          </h2>
        </div>

        <p className="mt-1.5 text-[14px] text-[#666666]">{dribbbleHandle}</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {projects.slice(0, 4).map((project) => (
            <div
              key={project.id}
              className="aspect-[16/10] overflow-hidden rounded-xl border border-neutral-200 bg-[#F8F8F8]"
            >
              <ProjectArtwork visualKey={project.visualKey} />
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewPortfolio();
            }}
            className="rounded-full border border-[#1A1A1A] bg-white px-6 py-2 text-[14px] font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Portfolio
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[14px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
