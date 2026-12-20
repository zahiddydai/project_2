import {useState} from 'react';
import {X} from 'lucide-react';
import {type ProjectCategory, type ProjectItem} from '../lib/siteTypes';
import {ProjectArtwork} from './Icons';

const CATEGORIES: ProjectCategory[] = ['All', 'Web Design', 'Illustration', 'Identity'];

export function PortfolioView({
  projects,
  onOpenContact
}: {
  projects: ProjectItem[];
  onOpenContact: () => void;
}) {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const filtered =
    activeCategory === 'All'
      ? projects
      : projects.filter((project) => project.category === activeCategory);

  return (
    <div className="view-enter px-8 sm:px-14 lg:px-16 pb-20 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 pb-8 border-b border-neutral-200">
        <div>
          <h1
            className="text-4xl sm:text-[46px] font-bold tracking-[-0.03em] text-[#111111] leading-tight"
            style={{fontFamily: 'var(--font-display)'}}
          >
            Portfolio
          </h1>
          <p className="mt-2.5 text-[15px] text-[#555555] max-w-md leading-relaxed">
            Selected websites, black-and-white drawings, and calm brand systems from the past few years.
          </p>
        </div>

        <div className="flex items-center gap-1 self-start sm:self-auto" role="tablist" aria-label="Filter projects">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 text-[13px] rounded-full transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                  isActive
                    ? 'bg-[#111111] text-white font-medium'
                    : 'text-[#767676] hover:text-[#111111]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-12 pt-10">
        {filtered.map((project) => (
          <button
            key={project.id}
            type="button"
            onClick={() => setSelectedProject(project)}
            className="group text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded-2xl cursor-pointer"
          >
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-[#F8F8F8] transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
              <ProjectArtwork visualKey={project.visualKey} />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-4">
              <h2
                className="text-[19px] font-bold tracking-[-0.02em] text-[#111111] group-hover:opacity-70 transition-opacity"
                style={{fontFamily: 'var(--font-display)'}}
              >
                {project.title}
              </h2>
              <span className="text-[13px] text-[#767676] tabular-nums shrink-0">
                {project.year}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[#767676]">
              <span>{project.category}</span>
              <span aria-hidden="true" className="mx-1.5">/</span>
              <span>{project.client}</span>
            </p>
            <p className="mt-2 text-[14px] text-[#4A4A4A] leading-relaxed">
              {project.summary}
            </p>
          </button>
        ))}
      </div>

      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-6"
          onClick={() => setSelectedProject(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <div
            className="view-enter relative w-full max-w-xl rounded-[24px] bg-white p-7 sm:p-9 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Close project details"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#EFEFEF] text-[#333333] hover:bg-[#E2E2E2] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-[#F8F8F8] mb-6">
              <ProjectArtwork visualKey={selectedProject.visualKey} />
            </div>

            <p className="text-[13px] text-[#767676]">
              <span>{selectedProject.category}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{selectedProject.client}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="tabular-nums">{selectedProject.year}</span>
            </p>

            <h2
              id="project-modal-title"
              className="mt-2 text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111111]"
              style={{fontFamily: 'var(--font-display)'}}
            >
              {selectedProject.title}
            </h2>

            <p className="mt-3 text-[15px] text-[#444444] leading-relaxed">
              {selectedProject.summary}
            </p>

            <div className="mt-5 pt-5 border-t border-neutral-200">
              <p className="text-[13px] font-medium text-[#111111]">Role</p>
              <p className="mt-1 text-[14px] text-[#555555]">{selectedProject.role}</p>
            </div>

            <div className="mt-5 space-y-2.5">
              {selectedProject.details.map((line, index) => (
                <p key={index} className="text-[14px] text-[#4A4A4A] leading-relaxed">
                  {line}
                </p>
              ))}
            </div>

            <div className="mt-7 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedProject(null);
                  onOpenContact();
                }}
                className="rounded-full border border-[#1A1A1A] bg-white px-7 py-2.5 text-[14px] font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
              >
                Ask about this project
              </button>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="px-4 py-2.5 text-[14px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
