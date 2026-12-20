import {useEffect, useState} from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {db} from './lib/firebase';
import {
  BLOG_POSTS,
  DEFAULT_HERO,
  PROJECTS,
  type BlogPost,
  type NavTab,
  type ProjectCategory,
  type ProjectItem,
  type SiteContent,
  type VisualKey,
} from './lib/siteTypes';
import {AdminPanel} from './components/AdminPanel';
import {BlogView} from './components/BlogView';
import {DribbbleModal} from './components/DribbbleModal';
import {DribbbleIcon, MailOutlineIcon, UpArrowIcon} from './components/Icons';
import {PortfolioView} from './components/PortfolioView';
import {SayHeyModal} from './components/SayHeyModal';

const NAV_ITEMS: NavTab[] = ['Portfolio', 'Blog', 'About'];
const ALLOWED_CATEGORIES: Exclude<ProjectCategory, 'All'>[] = ['Web Design', 'Illustration', 'Identity'];
const ALLOWED_VISUALS: VisualKey[] = ['fieldnotes', 'kanso', 'sketchbook', 'paperline'];

function isAdminPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '');
  return normalized === '/admin';
}

export default function App() {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminPath(window.location.pathname) : false,
  );
  const [activeTab, setActiveTab] = useState<NavTab>('About');
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isDribbbleOpen, setIsDribbbleOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [siteContent, setSiteContent] = useState<SiteContent>({
    hero: DEFAULT_HERO,
    projects: PROJECTS,
    posts: BLOG_POSTS,
  });

  useEffect(() => {
    const handlePopState = () => {
      setRouteIsAdmin(isAdminPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const unsubHero = onSnapshot(
      doc(db, 'site', 'hero'),
      (snap) => {
        if (!snap.exists()) {
          return;
        }
        const raw = snap.data() as Record<string, unknown>;
        setSiteContent((prev) => ({
          ...prev,
          hero: {
            heading: typeof raw.heading === 'string' && raw.heading.trim() ? raw.heading : DEFAULT_HERO.heading,
            body: typeof raw.body === 'string' && raw.body.trim() ? raw.body : DEFAULT_HERO.body,
            buttonLabel:
              typeof raw.buttonLabel === 'string' && raw.buttonLabel.trim()
                ? raw.buttonLabel
                : DEFAULT_HERO.buttonLabel,
            contactEmail:
              typeof raw.contactEmail === 'string' && raw.contactEmail.trim()
                ? raw.contactEmail
                : DEFAULT_HERO.contactEmail,
            dribbbleHandle:
              typeof raw.dribbbleHandle === 'string' && raw.dribbbleHandle.trim()
                ? raw.dribbbleHandle
                : DEFAULT_HERO.dribbbleHandle,
          },
        }));
      },
      () => {
        // Keep current hero state if live listener is blocked by rules or offline
      },
    );

    const unsubProjects = onSnapshot(
      query(collection(db, 'projects'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        if (snap.empty) {
          return;
        }
        const projects: ProjectItem[] = snap.docs.map((item) => {
          const raw = item.data() as Record<string, unknown>;
          const category = raw.category as Exclude<ProjectCategory, 'All'>;
          const visual = raw.visualKey as VisualKey;
          return {
            id: item.id,
            title: typeof raw.title === 'string' ? raw.title : 'Untitled Project',
            category: ALLOWED_CATEGORIES.includes(category) ? category : 'Web Design',
            year: typeof raw.year === 'string' ? raw.year : '',
            client: typeof raw.client === 'string' ? raw.client : '',
            summary: typeof raw.summary === 'string' ? raw.summary : '',
            role: typeof raw.role === 'string' ? raw.role : '',
            details: Array.isArray(raw.details)
              ? raw.details.filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
              : [],
            visualKey: ALLOWED_VISUALS.includes(visual) ? visual : 'fieldnotes',
            createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
          };
        });
        setSiteContent((prev) => ({...prev, projects}));
      },
      () => {
        // Keep current projects state if live listener is blocked or offline
      },
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        if (snap.empty) {
          return;
        }
        const posts: BlogPost[] = snap.docs.map((item) => {
          const raw = item.data() as Record<string, unknown>;
          return {
            id: item.id,
            title: typeof raw.title === 'string' ? raw.title : 'Untitled Post',
            date: typeof raw.date === 'string' ? raw.date : '',
            readTime: typeof raw.readTime === 'string' ? raw.readTime : '',
            excerpt: typeof raw.excerpt === 'string' ? raw.excerpt : '',
            body: Array.isArray(raw.body)
              ? raw.body.filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
              : [],
            createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
          };
        });
        setSiteContent((prev) => ({...prev, posts}));
      },
      () => {
        // Keep current posts state if live listener is blocked or offline
      },
    );

    return () => {
      unsubHero();
      unsubProjects();
      unsubPosts();
    };
  }, []);

  const navigateToPublic = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setRouteIsAdmin(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleScrollTop = () => {
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  if (routeIsAdmin) {
    return (
      <AdminPanel
        siteContent={siteContent}
        onSiteContentChange={setSiteContent}
        onBackToSite={navigateToPublic}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#EFEFEF] flex items-center justify-center p-4 sm:p-8 lg:p-14">
      <main
        className={`relative w-full max-w-[1090px] bg-white rounded-[24px] sm:rounded-[28px] overflow-hidden flex flex-col transition-all duration-200 ${
          activeTab === 'About' ? 'min-h-[580px] sm:min-h-[620px]' : 'min-h-[620px]'
        }`}
      >
        <header className="relative flex items-center justify-between lg:justify-start px-6 sm:px-12 lg:px-0 pt-7 sm:pt-8 lg:pt-[34px] pb-4 z-10">
          <nav
            className="flex items-center gap-6 sm:gap-8 lg:ml-[50%]"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleSelectTab(item)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`text-[14px] sm:text-[14.5px] leading-none whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded ${
                    isActive
                      ? 'text-[#111111] font-medium'
                      : 'text-[#8C8C8C] hover:text-[#111111] font-normal'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3.5 lg:ml-auto lg:mr-[7.5%] shrink-0">
            <button
              type="button"
              onClick={() => setIsDribbbleOpen(true)}
              aria-label="View recent Dribbble shots"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#C4C4C4] hover:text-[#111111] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              <DribbbleIcon className="w-[17px] h-[17px]" />
            </button>
            <button
              type="button"
              onClick={() => setIsContactOpen(true)}
              aria-label="Open contact form"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#C4C4C4] hover:text-[#111111] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              <MailOutlineIcon className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {activeTab === 'About' && (
          <section
            aria-label="Introduction"
            className="view-enter relative flex-1 flex flex-col-reverse md:flex-row items-center md:items-center pt-4 pb-20 md:pt-0 md:pb-8"
          >
            <div className="w-full md:w-[46%] flex items-center justify-start pt-8 md:pt-0 md:pl-2 lg:pl-1.5">
              {!imageError ? (
                <img
                  src="/assets/say-hello-character.png"
                  alt="Line drawing of a smiling woman giving a peace sign"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-[245px] sm:w-[285px] lg:w-[322px] h-auto select-none object-contain mix-blend-multiply ml-2 sm:ml-4 md:ml-0"
                />
              ) : (
                <div className="ml-6 flex h-[280px] w-[260px] items-center justify-center rounded-2xl bg-[#F8F8F8] text-[#767676] text-sm">
                  Illustration unavailable
                </div>
              )}
            </div>

            <div className="w-full md:w-[50%] md:ml-[4%] lg:ml-0 lg:absolute lg:left-[50%] px-6 sm:px-12 md:px-0 md:pr-12 pt-6 md:pt-0">
              <h1
                className="text-[44px] sm:text-[54px] lg:text-[58px] font-bold tracking-[-0.03em] leading-[1.08] text-[#0A0A0A]"
                style={{fontFamily: 'var(--font-display)'}}
              >
                {siteContent.hero.heading}
              </h1>

              <p className="mt-5 text-[15.5px] sm:text-[16px] text-[#333333] leading-[1.7] max-w-[305px]">
                {siteContent.hero.body}
              </p>

              <button
                type="button"
                onClick={() => setIsContactOpen(true)}
                className="mt-9 inline-flex h-[44px] min-w-[174px] items-center justify-center rounded-full border border-[#222222] bg-white px-8 text-[14.5px] font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#111111]"
              >
                {siteContent.hero.buttonLabel}
              </button>
            </div>
          </section>
        )}

        {activeTab === 'Portfolio' && (
          <section aria-label="Portfolio" className="flex-1 pt-8">
            <PortfolioView
              projects={siteContent.projects}
              onOpenContact={() => setIsContactOpen(true)}
            />
          </section>
        )}

        {activeTab === 'Blog' && (
          <section aria-label="Blog" className="flex-1 pt-8">
            <BlogView posts={siteContent.posts} />
          </section>
        )}

        <button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll to top"
          className="absolute bottom-7 right-6 sm:bottom-11 sm:right-12 lg:bottom-[72px] lg:right-[7.8%] flex h-10 w-10 items-center justify-center rounded-full bg-[#EFEFEF] text-[#555555] hover:bg-[#E2E2E2] hover:text-[#111111] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
        >
          <UpArrowIcon className="w-[16px] h-[16px]" />
        </button>
      </main>

      <SayHeyModal
        isOpen={isContactOpen}
        contactEmail={siteContent.hero.contactEmail}
        onClose={() => setIsContactOpen(false)}
      />
      <DribbbleModal
        isOpen={isDribbbleOpen}
        dribbbleHandle={siteContent.hero.dribbbleHandle}
        projects={siteContent.projects}
        onClose={() => setIsDribbbleOpen(false)}
        onViewPortfolio={() => handleSelectTab('Portfolio')}
      />
    </div>
  );
}
