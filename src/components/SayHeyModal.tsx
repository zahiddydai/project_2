import {useEffect, useState, type FormEvent} from 'react';
import {Check, Copy, X} from 'lucide-react';

interface SayHeyModalProps {
  isOpen: boolean;
  contactEmail: string;
  onClose: () => void;
}

export function SayHeyModal({isOpen, contactEmail, onClose}: SayHeyModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setError('Please fill in your name, email, and message.');
      return;
    }
    if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {error?: string};
      if (!response.ok) {
        setError(result.error || 'Could not send message. Please try again.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Network error while sending your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setName('');
    setEmail('');
    setMessage('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-6"
      onClick={handleResetAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="say-hey-title"
    >
      <div
        className="view-enter relative w-full max-w-[460px] rounded-[24px] bg-white p-7 sm:p-9 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleResetAndClose}
          aria-label="Close contact form"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#EFEFEF] text-[#333333] hover:bg-[#E2E2E2] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="py-4 text-left">
            <h2
              id="say-hey-title"
              className="text-3xl font-bold tracking-[-0.03em] text-[#111111]"
              style={{fontFamily: 'var(--font-display)'}}
            >
              Thanks, {name.trim()}!
            </h2>
            <p className="mt-3 text-[15px] text-[#4A4A4A] leading-relaxed">
              Your message has been delivered to the inbox. You can also reach out directly at{' '}
              <span className="font-medium text-[#111111]">{contactEmail}</span>.
            </p>
            <div className="mt-7 flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="rounded-full border border-[#1A1A1A] bg-[#111111] px-7 py-2.5 text-[14px] font-medium text-white hover:bg-white hover:text-[#111111] transition-colors cursor-pointer"
              >
                Back to page
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="px-4 py-2.5 text-[14px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer"
              >
                Send another
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2
              id="say-hey-title"
              className="text-3xl font-bold tracking-[-0.03em] text-[#111111]"
              style={{fontFamily: 'var(--font-display)'}}
            >
              Say hey!
            </h2>
            <p className="mt-2 text-[14.5px] text-[#555555] leading-relaxed">
              Drop a quick note below, or copy the email address directly.
            </p>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="mt-4 inline-flex items-center gap-2 text-[13.5px] text-[#444444] hover:text-[#111111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded"
            >
              <span>{contactEmail}</span>
              {copied ? (
                <span className="inline-flex items-center gap-1 text-[#111111] font-medium">
                  <Check className="w-3.5 h-3.5" />
                  Copied
                </span>
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#888888]" />
              )}
            </button>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="contact-name" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-[13px] font-medium text-[#222222] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What are you working on?"
                  className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-[14.5px] text-[#111111] placeholder:text-[#A3A3A3] focus:border-[#111111] focus:outline-none transition-colors"
                />
              </div>

              {error && (
                <p className="text-[13px] text-[#B91C1C]" role="alert">
                  {error}
                </p>
              )}

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full border border-[#1A1A1A] bg-white px-8 py-2.5 text-[14px] font-medium text-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-50 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Sending...' : 'Send message'}
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-4 py-2.5 text-[14px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
