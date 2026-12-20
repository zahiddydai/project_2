import {useState} from 'react';
import {ArrowLeft} from 'lucide-react';
import {type BlogPost} from '../lib/siteTypes';

export function BlogView({posts}: {posts: BlogPost[]}) {
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  if (activePost) {
    return (
      <article className="view-enter px-8 sm:px-14 lg:px-16 pb-20 pt-2 max-w-2xl">
        <button
          type="button"
          onClick={() => setActivePost(null)}
          className="inline-flex items-center gap-2 text-[14px] text-[#767676] hover:text-[#111111] transition-colors cursor-pointer mb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Blog
        </button>

        <p className="text-[13px] text-[#767676]">
          <span>{activePost.date}</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{activePost.readTime}</span>
        </p>

        <h1
          className="mt-3 text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#111111] leading-tight text-balance"
          style={{fontFamily: 'var(--font-display)'}}
        >
          {activePost.title}
        </h1>

        <div className="mt-8 space-y-5 text-[16px] text-[#3A3A3A] leading-[1.75]">
          {activePost.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </article>
    );
  }

  return (
    <div className="view-enter px-8 sm:px-14 lg:px-16 pb-20 pt-2">
      <div className="pb-8 border-b border-neutral-200">
        <h1
          className="text-4xl sm:text-[46px] font-bold tracking-[-0.03em] text-[#111111] leading-tight"
          style={{fontFamily: 'var(--font-display)'}}
        >
          Blog
        </h1>
        <p className="mt-2.5 text-[15px] text-[#555555] max-w-md leading-relaxed">
          Short notes on sketching, quiet interfaces, and writing clear words for the web.
        </p>
      </div>

      <div className="divide-y divide-neutral-200">
        {posts.length === 0 ? (
          <p className="py-10 text-[14.5px] text-[#767676]">No posts published yet.</p>
        ) : (
          posts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => setActivePost(post)}
              className="group block w-full py-8 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] rounded-lg cursor-pointer"
            >
              <p className="text-[13px] text-[#767676]">
                <span>{post.date}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{post.readTime}</span>
              </p>
              <h2
                className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#111111] group-hover:opacity-70 transition-opacity"
                style={{fontFamily: 'var(--font-display)'}}
              >
                {post.title}
              </h2>
              <p className="mt-2 text-[15px] text-[#4E4E4E] max-w-xl leading-relaxed">
                {post.excerpt}
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
