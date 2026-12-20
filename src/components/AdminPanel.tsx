import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {ArrowLeft, Eye, EyeOff, Plus, Trash2} from 'lucide-react';
import type {
  BlogPost,
  ContactMessage,
  HeroSettings,
  ProjectCategory,
  ProjectItem,
  SiteContent,
  VisualKey,
} from '../lib/siteTypes';
import {ProjectArtwork} from './Icons';

type AdminTab = 'Messages' | 'Homepage' | 'Portfolio' | 'Blog' | 'Account';

const ADMIN_TABS: AdminTab[] = ['Messages', 'Homepage', 'Portfolio', 'Blog', 'Account'];
const CATEGORIES: Exclude<ProjectCategory, 'All'>[] = ['Web Design', 'Illustration', 'Identity'];
const VISUAL_KEYS: {key: VisualKey; label: string}[] = [
  {key: 'fieldnotes', label: 'Editorial page'},
  {key: 'kanso', label: 'Minimal emblem'},
  {key: 'sketchbook', label: 'Line sketch'},
  {key: 'paperline', label: 'Layered cards'},
];

interface AdminPanelProps {
  siteContent: SiteContent;
  onSiteContentChange: (next: SiteContent) => void;
  onBackToSite: () => void;
}

export function AdminPanel({
  siteContent,
  onSiteContentChange,
  onBackToSite,
}: AdminPanelProps) {
  // Token stays strictly in React memory (never persisted to localStorage or sessionStorage).
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState('');
  const [authSource, setAuthSource] = useState<'env' | 'setup'>('setup');
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('Messages');
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  // Hero form state
  const [heroForm, setHeroForm] = useState<HeroSettings>(siteContent.hero);
  const [savingHero, setSavingHero] = useState(false);

  // Project editor state
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectDraft, setProjectDraft] = useState<{
    title: string;
    category: Exclude<ProjectCategory, 'All'>;
    year: string;
    client: string;
    summary: string;
    role: string;
    detailsText: string;
    visualKey: VisualKey;
  }>({
    title: '',
    category: 'Web Design',
    year: String(new Date().getFullYear()),
    client: '',
    summary: '',
    role: '',
    detailsText: '',
    visualKey: 'fieldnotes',
  });
  const [savingProject, setSavingProject] = useState(false);

  // Post editor state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postDraft, setPostDraft] = useState({
    title: '',
    date: '',
    readTime: '',
    excerpt: '',
    bodyText: '',
  });
  const [savingPost, setSavingPost] = useState(false);

  // Account credentials state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingCreds, setSavingCreds] = useState(false);

  // Firebase status state
  const [firebaseStatus, setFirebaseStatus] = useState<{
    loading: boolean;
    connected: boolean;
    projectId: string;
    message: string;
  }>({
    loading: false,
    connected: false,
    projectId: 'project-aaab9',
    message: '',
  });
  const [seedingDb, setSeedingDb] = useState(false);

  const showNotice = (text: string) => {
    setActionError('');
    setNotice(text);
    window.setTimeout(() => {
      setNotice((prev) => (prev === text ? '' : prev));
    }, 3000);
  };

  useEffect(() => {
    setHeroForm(siteContent.hero);
  }, [siteContent.hero]);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (!res.ok) {
          throw new Error('status failed');
        }
        const data = (await res.json()) as {configured?: boolean};
        if (active) {
          setConfigured(Boolean(data.configured));
        }
      } catch {
        if (active) {
          setConfigured(true);
        }
      } finally {
        if (active) {
          setStatusLoading(false);
        }
      }
    };
    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, {...init, headers});
      if (res.status === 401) {
        setToken(null);
        setAdminUser('');
        setAuthError('Your session expired. Please sign in again.');
      }
      return res;
    },
    [token],
  );

  const fetchMessages = useCallback(async () => {
    if (!token) {
      return;
    }
    setMessagesLoading(true);
    try {
      const res = await authFetch('/api/admin/messages');
      const data = (await res.json().catch(() => ({}))) as {
        messages?: ContactMessage[];
        error?: string;
      };
      if (res.ok) {
        setMessages(Array.isArray(data.messages) ? data.messages : []);
      } else if (data.error) {
        setActionError(data.error);
      }
    } finally {
      setMessagesLoading(false);
    }
  }, [token, authFetch]);

  const checkFirebaseStatus = useCallback(async () => {
    if (!token) {
      return;
    }
    setFirebaseStatus((prev) => ({...prev, loading: true}));
    try {
      const res = await authFetch('/api/admin/firebase-status');
      const data = (await res.json().catch(() => ({}))) as {
        connected?: boolean;
        projectId?: string;
        message?: string;
      };
      if (res.ok) {
        setFirebaseStatus({
          loading: false,
          connected: Boolean(data.connected),
          projectId: data.projectId || 'project-aaab9',
          message: data.message || '',
        });
      } else {
        setFirebaseStatus((prev) => ({
          ...prev,
          loading: false,
          connected: false,
          message: 'Could not check Firestore status.',
        }));
      }
    } catch {
      setFirebaseStatus((prev) => ({
        ...prev,
        loading: false,
        connected: false,
        message: 'Network error while checking Firestore.',
      }));
    }
  }, [token, authFetch]);

  const handleSeedDatabase = async () => {
    setSeedingDb(true);
    setActionError('');
    try {
      const res = await authFetch('/api/admin/seed', {method: 'POST'});
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        hero?: HeroSettings;
        projects?: ProjectItem[];
        posts?: BlogPost[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setActionError(data.error || 'Could not save starter content to Firestore.');
        return;
      }
      if (data.hero && Array.isArray(data.projects) && Array.isArray(data.posts)) {
        onSiteContentChange({
          hero: data.hero,
          projects: data.projects,
          posts: data.posts,
        });
      }
      showNotice('Starter content saved to Firestore.');
      checkFirebaseStatus();
    } finally {
      setSeedingDb(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMessages();
      checkFirebaseStatus();
    }
  }, [token, fetchMessages, checkFirebaseStatus]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    if (!usernameInput.trim() || !passwordInput) {
      setAuthError('Please enter both username and password.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        authSource?: 'env' | 'setup';
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid username or password.');
        return;
      }
      setToken(data.token);
      setAdminUser(data.username || usernameInput.trim());
      setAuthSource(data.authSource || 'setup');
      setNewUsername(data.username || usernameInput.trim());
      setUsernameInput('');
      setPasswordInput('');
    } catch {
      setAuthError('Network error while signing in. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSetup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    if (usernameInput.trim().length < 3) {
      setAuthError('Username must be at least 3 characters.');
      return;
    }
    if (passwordInput.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
          confirmPassword: confirmPasswordInput,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        authSource?: 'env' | 'setup';
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not create admin account.');
        return;
      }
      setConfigured(true);
      setToken(data.token);
      setAdminUser(data.username || usernameInput.trim());
      setAuthSource(data.authSource || 'setup');
      setNewUsername(data.username || usernameInput.trim());
      setUsernameInput('');
      setPasswordInput('');
      setConfirmPasswordInput('');
      showNotice('Admin account created.');
    } catch {
      setAuthError('Network error during setup. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await authFetch('/api/admin/logout', {method: 'POST'});
      }
    } finally {
      setToken(null);
      setAdminUser('');
      setMessages([]);
      setNotice('');
      setActionError('');
      setAuthError('');
    }
  };

  const handleToggleMessageRead = async (item: ContactMessage) => {
    const res = await authFetch(`/api/admin/messages/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({read: !item.read}),
    });
    if (res.ok) {
      const data = (await res.json()) as {message: ContactMessage};
      setMessages((prev) => prev.map((m) => (m.id === item.id ? data.message : m)));
    }
  };

  const handleDeleteMessage = async (id: string) => {
    const res = await authFetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showNotice('Message deleted.');
    }
  };

  const handleSaveHero = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingHero(true);
    setActionError('');
    try {
      const res = await authFetch('/api/admin/hero', {
        method: 'PUT',
        body: JSON.stringify(heroForm),
      });
      const data = (await res.json().catch(() => ({}))) as {hero?: HeroSettings; error?: string};
      if (!res.ok || !data.hero) {
        setActionError(data.error || 'Could not save homepage settings.');
        return;
      }
      onSiteContentChange({...siteContent, hero: data.hero});
      showNotice('Homepage updated.');
    } finally {
      setSavingHero(false);
    }
  };

  const resetProjectDraft = () => {
    setEditingProjectId(null);
    setProjectDraft({
      title: '',
      category: 'Web Design',
      year: String(new Date().getFullYear()),
      client: '',
      summary: '',
      role: '',
      detailsText: '',
      visualKey: 'fieldnotes',
    });
  };

  const startEditProject = (project: ProjectItem) => {
    setEditingProjectId(project.id);
    setProjectDraft({
      title: project.title,
      category: project.category,
      year: project.year,
      client: project.client,
      summary: project.summary,
      role: project.role,
      detailsText: project.details.join('\n'),
      visualKey: project.visualKey,
    });
    setActionError('');
  };

  const handleSaveProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingProject(true);
    setActionError('');
    const details = projectDraft.detailsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      title: projectDraft.title,
      category: projectDraft.category,
      year: projectDraft.year,
      client: projectDraft.client,
      summary: projectDraft.summary,
      role: projectDraft.role,
      visualKey: projectDraft.visualKey,
      details,
    };

    try {
      const url = editingProjectId
        ? `/api/admin/projects/${encodeURIComponent(editingProjectId)}`
        : '/api/admin/projects';
      const method = editingProjectId ? 'PUT' : 'POST';
      const res = await authFetch(url, {method, body: JSON.stringify(payload)});
      const data = (await res.json().catch(() => ({}))) as {project?: ProjectItem; error?: string};
      if (!res.ok || !data.project) {
        setActionError(data.error || 'Could not save project.');
        return;
      }
      const nextProjects = editingProjectId
        ? siteContent.projects.map((p) => (p.id === editingProjectId ? data.project! : p))
        : [data.project, ...siteContent.projects];
      onSiteContentChange({...siteContent, projects: nextProjects});
      resetProjectDraft();
      showNotice(editingProjectId ? 'Project updated.' : 'Project added.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    const res = await authFetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onSiteContentChange({
        ...siteContent,
        projects: siteContent.projects.filter((p) => p.id !== id),
      });
      if (editingProjectId === id) {
        resetProjectDraft();
      }
      showNotice('Project deleted.');
    }
  };

  const resetPostDraft = () => {
    setEditingPostId(null);
    setPostDraft({
      title: '',
      date: '',
      readTime: '',
      excerpt: '',
      bodyText: '',
    });
  };

  const startEditPost = (post: BlogPost) => {
    setEditingPostId(post.id);
    setPostDraft({
      title: post.title,
      date: post.date,
      readTime: post.readTime,
      excerpt: post.excerpt,
      bodyText: post.body.join('\n\n'),
    });
    setActionError('');
  };

  const handleSavePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPost(true);
    setActionError('');
    const body = postDraft.bodyText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const payload = {
      title: postDraft.title,
      date: postDraft.date,
      readTime: postDraft.readTime,
      excerpt: postDraft.excerpt,
      body,
    };

    try {
      const url = editingPostId
        ? `/api/admin/posts/${encodeURIComponent(editingPostId)}`
        : '/api/admin/posts';
      const method = editingPostId ? 'PUT' : 'POST';
      const res = await authFetch(url, {method, body: JSON.stringify(payload)});
      const data = (await res.json().catch(() => ({}))) as {post?: BlogPost; error?: string};
      if (!res.ok || !data.post) {
        setActionError(data.error || 'Could not save post.');
        return;
      }
      const nextPosts = editingPostId
        ? siteContent.posts.map((p) => (p.id === editingPostId ? data.post! : p))
        : [data.post, ...siteContent.posts];
      onSiteContentChange({...siteContent, posts: nextPosts});
      resetPostDraft();
      showNotice(editingPostId ? 'Post updated.' : 'Post published.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    const res = await authFetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onSiteContentChange({
        ...siteContent,
        posts: siteContent.posts.filter((p) => p.id !== id),
      });
      if (editingPostId === id) {
        resetPostDraft();
      }
      showNotice('Post deleted.');
    }
  };

  const handleUpdateCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingCreds(true);
    setActionError('');
    try {
      const res = await authFetch('/api/admin/credentials', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim(),
          newPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {username?: string; error?: string};
      if (!res.ok) {
        setActionError(data.error || 'Could not update credentials.');
        return;
      }
      if (data.username) {
        setAdminUser(data.username);
        setNewUsername(data.username);
      }
      setCurrentPassword('');
      setNewPassword('');
      showNotice('Admin login details updated.');
    } finally {
      setSavingCreds(false);
    }
  };

  const unreadCount = messages.filter((item) => !item.read).length;

  // Unauthenticated view: either one-time setup or sign in
  if (!token) {
    return (
      <div className="min-h-screen w-full bg-[#EFEFEF] flex items-center justify-center p-4 sm:p-8 lg:p-14">
        <main className="view-enter w-full max-w-[460px] bg-white rounded-[28px] p-8 sm:p-10">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-[13.5px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer mb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to site
          </button>

          {statusLoading ? (
            <p className="text-[14.5px] text-[#767676] py-8">Checking access...</p>
          ) : !configured ? (
            <div>
              <h1
                className="text-3xl font-bold tracking-[-0.03em] text-[#111111]"
                style={{fontFamily: 'var(--font-display)'}}
              >
                Create admin login
              </h1>
              <p className="mt-2 text-[14.5px] text-[#555555] leading-relaxed">
                Choose a username and password for your first sign-in. Credentials are hashed and kept on the server.
              </p>

              <form onSubmit={handleSetup} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="setup-username" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Admin username
                  </label>
                  <input
                    id="setup-username"
                    type="text"
                    autoComplete="username"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="Choose a username"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="setup-password" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="setup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 pr-11 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#111111] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="setup-confirm" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Confirm password
                  </label>
                  <input
                    id="setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                {authError && (
                  <p className="text-[13px] text-[#B91C1C]" role="alert">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="mt-2 inline-flex h-[44px] w-full items-center justify-center rounded-full border border-[#1A1A1A] bg-[#111111] px-8 text-[14.5px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {authSubmitting ? 'Saving...' : 'Create admin account'}
                </button>
              </form>
            </div>
          ) : (
            <div>
              <h1
                className="text-3xl font-bold tracking-[-0.03em] text-[#111111]"
                style={{fontFamily: 'var(--font-display)'}}
              >
                Admin sign in
              </h1>
              <p className="mt-2 text-[14.5px] text-[#555555] leading-relaxed">
                Enter your username and password to manage site content and messages.
              </p>

              <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="admin-username" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Username
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="Enter username"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 pr-11 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#111111] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-[13px] text-[#B91C1C]" role="alert">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="mt-2 inline-flex h-[44px] w-full items-center justify-center rounded-full border border-[#1A1A1A] bg-[#111111] px-8 text-[14.5px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {authSubmitting ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#EFEFEF] flex items-start justify-center p-4 sm:p-8 lg:p-14">
      <main className="view-enter w-full max-w-[1090px] bg-white rounded-[24px] sm:rounded-[28px] overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-12 pt-7 pb-5 border-b border-neutral-200">
          <div className="flex items-center gap-6">
            <h1
              className="text-[20px] font-bold tracking-[-0.02em] text-[#111111] whitespace-nowrap shrink-0"
              style={{fontFamily: 'var(--font-display)'}}
            >
              Admin
            </h1>
            <nav className="flex flex-wrap items-center gap-4 sm:gap-6" aria-label="Admin sections">
              {ADMIN_TABS.map((tab) => {
                const isActive = activeTab === tab;
                const label = tab === 'Messages' && unreadCount > 0 ? `Messages (${unreadCount})` : tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab);
                      setActionError('');
                    }}
                    className={`text-[14px] whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded ${
                      isActive ? 'text-[#111111] font-medium' : 'text-[#8C8C8C] hover:text-[#111111]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="text-[13.5px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              View site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-[#222222] bg-white px-5 py-1.5 text-[13.5px] font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Sign out
            </button>
          </div>
        </header>

        <div className="px-6 sm:px-12 py-8 sm:py-10">
          {notice && (
            <p className="mb-6 text-[13.5px] font-medium text-[#111111]" role="status">
              {notice}
            </p>
          )}
          {actionError && (
            <p className="mb-6 text-[13.5px] text-[#B91C1C]" role="alert">
              {actionError}
            </p>
          )}

          {activeTab === 'Messages' && (
            <section aria-label="Contact messages">
              <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-neutral-200">
                <div>
                  <h2
                    className="text-2xl font-bold tracking-[-0.025em] text-[#111111]"
                    style={{fontFamily: 'var(--font-display)'}}
                  >
                    Messages
                  </h2>
                  <p className="mt-1 text-[14px] text-[#666666]">
                    Notes sent through the Say hey! contact form.
                  </p>
                </div>
                <span className="text-[13px] text-[#767676] tabular-nums shrink-0">
                  {messages.length} total
                </span>
              </div>

              {messagesLoading ? (
                <p className="py-10 text-[14.5px] text-[#767676]">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="py-10 text-[14.5px] text-[#767676]">
                  No messages yet. Submissions from the contact form will appear here.
                </p>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {messages.map((item) => (
                    <div key={item.id} className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="max-w-2xl">
                        <p className="text-[13px] text-[#767676]">
                          <span className={item.read ? 'text-[#767676]' : 'font-semibold text-[#111111]'}>
                            {item.read ? 'Read' : 'Unread'}
                          </span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{item.name}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{item.email}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="tabular-nums">
                            {new Date(item.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </p>
                        <p className="mt-2.5 text-[15px] text-[#222222] leading-relaxed whitespace-pre-wrap">
                          {item.message}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleMessageRead(item)}
                          className="text-[13px] text-[#666666] hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {item.read ? 'Mark unread' : 'Mark read'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(item.id)}
                          aria-label={`Delete message from ${item.name}`}
                          className="p-2 text-[#888888] hover:text-[#B91C1C] transition-colors cursor-pointer rounded-full hover:bg-[#F5F5F5]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'Homepage' && (
            <section aria-label="Homepage settings" className="max-w-xl">
              <h2
                className="text-2xl font-bold tracking-[-0.025em] text-[#111111]"
                style={{fontFamily: 'var(--font-display)'}}
              >
                Homepage copy
              </h2>
              <p className="mt-1 text-[14px] text-[#666666]">
                Changes update the public Say hello! page immediately.
              </p>

              <form onSubmit={handleSaveHero} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="hero-heading" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Heading
                  </label>
                  <input
                    id="hero-heading"
                    type="text"
                    value={heroForm.heading}
                    onChange={(e) => setHeroForm((prev) => ({...prev, heading: e.target.value}))}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="hero-body" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Intro paragraph
                  </label>
                  <textarea
                    id="hero-body"
                    rows={3}
                    value={heroForm.body}
                    onChange={(e) => setHeroForm((prev) => ({...prev, body: e.target.value}))}
                    className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="hero-btn" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                      Button label
                    </label>
                    <input
                      id="hero-btn"
                      type="text"
                      value={heroForm.buttonLabel}
                      onChange={(e) => setHeroForm((prev) => ({...prev, buttonLabel: e.target.value}))}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="hero-dribbble" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                      Dribbble handle
                    </label>
                    <input
                      id="hero-dribbble"
                      type="text"
                      value={heroForm.dribbbleHandle}
                      onChange={(e) => setHeroForm((prev) => ({...prev, dribbbleHandle: e.target.value}))}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="hero-email" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                    Contact email
                  </label>
                  <input
                    id="hero-email"
                    type="email"
                    value={heroForm.contactEmail}
                    onChange={(e) => setHeroForm((prev) => ({...prev, contactEmail: e.target.value}))}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingHero}
                  className="rounded-full border border-[#1A1A1A] bg-[#111111] px-8 py-2.5 text-[14px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {savingHero ? 'Saving...' : 'Save changes'}
                </button>
              </form>
            </section>
          )}

          {activeTab === 'Portfolio' && (
            <section aria-label="Manage portfolio" className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7">
                <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                  <h2
                    className="text-2xl font-bold tracking-[-0.025em] text-[#111111]"
                    style={{fontFamily: 'var(--font-display)'}}
                  >
                    Projects
                  </h2>
                  <button
                    type="button"
                    onClick={resetProjectDraft}
                    className="inline-flex items-center gap-1.5 text-[13.5px] text-[#555555] hover:text-[#111111] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    New project
                  </button>
                </div>

                <div className="divide-y divide-neutral-200">
                  {siteContent.projects.map((project) => (
                    <div key={project.id} className="py-5 flex items-center gap-4">
                      <div className="w-24 aspect-[16/10] rounded-lg border border-neutral-200 overflow-hidden shrink-0">
                        <ProjectArtwork visualKey={project.visualKey} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-[#111111] truncate">{project.title}</p>
                        <p className="text-[13px] text-[#767676] truncate">
                          {project.category} / {project.client} · {project.year}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditProject(project)}
                          className="text-[13px] text-[#555555] hover:text-[#111111] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(project.id)}
                          aria-label={`Delete ${project.title}`}
                          className="p-1.5 text-[#888888] hover:text-[#B91C1C] cursor-pointer rounded-full hover:bg-[#F5F5F5]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSaveProject} className="lg:col-span-5 space-y-4">
                <h3
                  className="text-lg font-bold tracking-[-0.02em] text-[#111111]"
                  style={{fontFamily: 'var(--font-display)'}}
                >
                  {editingProjectId ? 'Edit project' : 'Add project'}
                </h3>

                <input
                  type="text"
                  placeholder="Project title"
                  value={projectDraft.title}
                  onChange={(e) => setProjectDraft((prev) => ({...prev, title: e.target.value}))}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={projectDraft.category}
                    onChange={(e) =>
                      setProjectDraft((prev) => ({
                        ...prev,
                        category: e.target.value as Exclude<ProjectCategory, 'All'>,
                      }))
                    }
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[14px] text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Year"
                    value={projectDraft.year}
                    onChange={(e) => setProjectDraft((prev) => ({...prev, year: e.target.value}))}
                    className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Client"
                    value={projectDraft.client}
                    onChange={(e) => setProjectDraft((prev) => ({...prev, client: e.target.value}))}
                    className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                  />
                  <select
                    value={projectDraft.visualKey}
                    onChange={(e) =>
                      setProjectDraft((prev) => ({...prev, visualKey: e.target.value as VisualKey}))
                    }
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[14px] text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    {VISUAL_KEYS.map((item) => (
                      <option key={item.key} value={item.key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  placeholder="Role (e.g. UI design, illustration)"
                  value={projectDraft.role}
                  onChange={(e) => setProjectDraft((prev) => ({...prev, role: e.target.value}))}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                />

                <textarea
                  rows={2}
                  placeholder="Short summary"
                  value={projectDraft.summary}
                  onChange={(e) => setProjectDraft((prev) => ({...prev, summary: e.target.value}))}
                  className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                />

                <textarea
                  rows={4}
                  placeholder="Detail points (one per line)"
                  value={projectDraft.detailsText}
                  onChange={(e) => setProjectDraft((prev) => ({...prev, detailsText: e.target.value}))}
                  className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                />

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={savingProject}
                    className="rounded-full border border-[#1A1A1A] bg-[#111111] px-6 py-2 text-[14px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {savingProject ? 'Saving...' : editingProjectId ? 'Update project' : 'Add project'}
                  </button>
                  {editingProjectId && (
                    <button
                      type="button"
                      onClick={resetProjectDraft}
                      className="text-[13.5px] text-[#767676] hover:text-[#111111] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}

          {activeTab === 'Blog' && (
            <section aria-label="Manage blog posts" className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                  <h2
                    className="text-2xl font-bold tracking-[-0.025em] text-[#111111]"
                    style={{fontFamily: 'var(--font-display)'}}
                  >
                    Blog posts
                  </h2>
                  <button
                    type="button"
                    onClick={resetPostDraft}
                    className="inline-flex items-center gap-1.5 text-[13.5px] text-[#555555] hover:text-[#111111] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    New post
                  </button>
                </div>

                <div className="divide-y divide-neutral-200">
                  {siteContent.posts.map((post) => (
                    <div key={post.id} className="py-5 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#111111]">{post.title}</p>
                        <p className="mt-0.5 text-[13px] text-[#767676]">
                          {post.date} · {post.readTime}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditPost(post)}
                          className="text-[13px] text-[#555555] hover:text-[#111111] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          aria-label={`Delete ${post.title}`}
                          className="p-1.5 text-[#888888] hover:text-[#B91C1C] cursor-pointer rounded-full hover:bg-[#F5F5F5]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSavePost} className="lg:col-span-6 space-y-4">
                <h3
                  className="text-lg font-bold tracking-[-0.02em] text-[#111111]"
                  style={{fontFamily: 'var(--font-display)'}}
                >
                  {editingPostId ? 'Edit post' : 'Write a post'}
                </h3>

                <input
                  type="text"
                  placeholder="Article title"
                  value={postDraft.title}
                  onChange={(e) => setPostDraft((prev) => ({...prev, title: e.target.value}))}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Date (optional)"
                    value={postDraft.date}
                    onChange={(e) => setPostDraft((prev) => ({...prev, date: e.target.value}))}
                    className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Read time (optional)"
                    value={postDraft.readTime}
                    onChange={(e) => setPostDraft((prev) => ({...prev, readTime: e.target.value}))}
                    className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Short excerpt"
                  value={postDraft.excerpt}
                  onChange={(e) => setPostDraft((prev) => ({...prev, excerpt: e.target.value}))}
                  className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                />

                <textarea
                  rows={7}
                  placeholder="Article body (separate paragraphs with a blank line)"
                  value={postDraft.bodyText}
                  onChange={(e) => setPostDraft((prev) => ({...prev, bodyText: e.target.value}))}
                  className="w-full resize-y rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none leading-relaxed"
                />

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={savingPost}
                    className="rounded-full border border-[#1A1A1A] bg-[#111111] px-6 py-2 text-[14px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {savingPost ? 'Saving...' : editingPostId ? 'Update post' : 'Publish post'}
                  </button>
                  {editingPostId && (
                    <button
                      type="button"
                      onClick={resetPostDraft}
                      className="text-[13.5px] text-[#767676] hover:text-[#111111] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}

          {activeTab === 'Account' && (
            <section aria-label="Account settings" className="max-w-lg space-y-10">
              <div>
                <h2
                  className="text-2xl font-bold tracking-[-0.025em] text-[#111111]"
                  style={{fontFamily: 'var(--font-display)'}}
                >
                  Admin account
                </h2>
                <p className="mt-1.5 text-[14px] text-[#666666]">
                  Signed in as <span className="font-medium text-[#111111]">{adminUser}</span>.
                </p>

                {authSource === 'env' ? (
                  <p className="mt-5 text-[14.5px] text-[#4A4A4A] leading-relaxed">
                    Your login credentials are controlled by the <code className="text-[13.5px] font-medium">ADMIN_USERNAME</code> and <code className="text-[13.5px] font-medium">ADMIN_PASSWORD</code> environment secrets. Update them in your project settings to change your password.
                  </p>
                ) : (
                  <form onSubmit={handleUpdateCredentials} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="acc-user" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                        New username
                      </label>
                      <input
                        id="acc-user"
                        type="text"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="acc-curr" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                        Current password
                      </label>
                      <input
                        id="acc-curr"
                        type="password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="acc-new" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                        New password (leave blank to keep current)
                      </label>
                      <input
                        id="acc-new"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingCreds}
                      className="rounded-full border border-[#1A1A1A] bg-[#111111] px-7 py-2.5 text-[14px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {savingCreds ? 'Updating...' : 'Update login'}
                    </button>
                  </form>
                )}
              </div>

              <div className="pt-8 border-t border-neutral-200">
                <h3
                  className="text-xl font-bold tracking-[-0.02em] text-[#111111]"
                  style={{fontFamily: 'var(--font-display)'}}
                >
                  Firebase database
                </h3>
                <p className="mt-1.5 text-[13.5px] text-[#767676]">
                  Project <span className="font-medium text-[#111111]">{firebaseStatus.projectId}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className={firebaseStatus.connected ? 'font-medium text-[#111111]' : 'text-[#767676]'}>
                    {firebaseStatus.loading
                      ? 'Checking connection...'
                      : firebaseStatus.connected
                        ? 'Connected'
                        : 'Action needed'}
                  </span>
                </p>
                {firebaseStatus.message && (
                  <p className="mt-2.5 text-[14px] text-[#4A4A4A] leading-relaxed">
                    {firebaseStatus.message}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSeedDatabase}
                    disabled={seedingDb}
                    className="rounded-full border border-[#1A1A1A] bg-[#111111] px-6 py-2 text-[13.5px] font-medium text-white hover:bg-white hover:text-[#111111] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {seedingDb ? 'Saving...' : 'Save starter content to Firestore'}
                  </button>
                  <button
                    type="button"
                    onClick={checkFirebaseStatus}
                    disabled={firebaseStatus.loading}
                    className="px-4 py-2 text-[13.5px] text-[#666666] hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Refresh status
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
