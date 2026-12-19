import { imageSrcSet } from '@/lib/images';
import Navigation from '@/components/Navigation';
import Footer from '@/sections/Footer';
import { blogPosts } from '@/data/tripsMeta';
import { Calendar, ArrowLeft, BookOpen } from 'lucide-react';
import { Helmet } from '@/lib/head';
import { Link, useParams } from '@/lib/router';

export function slugifyBlogTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function BlogPage() {
  const { slug } = useParams();
  const activePost = slug
    ? blogPosts.find((p: any) => p.slug === slug || slugifyBlogTitle(p.title) === slug || String(p.id) === slug)
    : undefined;

  if (slug && activePost) {
    const postUrl = `https://kemetvacation.com/blog/${(activePost as any).slug || slugifyBlogTitle(activePost.title)}`;
    const articleSchema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: activePost.title,
      description: activePost.excerpt,
      image: `https://kemetvacation.com${activePost.image}`,
      datePublished: activePost.date,
      author: { '@type': 'Organization', name: 'KEMET VACATION' },
      publisher: {
        '@type': 'Organization',
        name: 'KEMET VACATION',
        logo: { '@type': 'ImageObject', url: 'https://kemetvacation.com/logo.jpg' },
      },
      mainEntityOfPage: postUrl,
    };

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kemetvacation.com/' },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://kemetvacation.com/blog' },
        { '@type': 'ListItem', position: 3, name: activePost.title, item: postUrl },
      ],
    };

    return (
      <div className="min-h-screen bg-navy text-ink">
        <Helmet>
          <title>{activePost.title} | KEMET VACATION</title>
          <meta name="description" content={activePost.excerpt} />
          <meta name="robots" content="index, follow" />
          <link rel="canonical" href={postUrl} />
          <meta property="og:title" content={`${activePost.title} | KEMET VACATION`} />
          <meta property="og:description" content={activePost.excerpt} />
          <meta property="og:type" content="article" />
          <meta property="og:site_name" content="KEMET VACATION" />
          <meta property="og:url" content={postUrl} />
          <meta property="og:image" content={`https://kemetvacation.com${activePost.image}`} />
          <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
          <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
          {(activePost as any).faqs?.length ? <script type="application/ld+json">{JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:(activePost as any).faqs.map(([q,a]: string[])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))})}</script> : null}
        </Helmet>

        <Navigation />

        <main id="main-content" className="pt-32 pb-24 section-padding">
          <article className="max-w-3xl mx-auto space-y-6">
            <nav aria-label="Breadcrumb" className="text-sm text-ink/60 flex items-center gap-2">
              <Link to="/" className="hover:text-gold transition-colors">Home</Link>
              <span>/</span>
              <Link to="/blog" className="hover:text-gold transition-colors">Travel Insights</Link>
              <span>/</span>
              <span className="text-ink font-medium truncate">{activePost.title}</span>
            </nav>

            <div className="glass-strong p-8 md:p-10 rounded-3xl border border-ink/10 space-y-6">
              <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-gold">
                <span>{activePost.category}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {activePost.date}
                </span>
              </div>

              <h1 className="text-3xl md:text-4xl font-bold leading-tight">{activePost.title}</h1>

              <img
                src={activePost.image}
                srcSet={imageSrcSet(activePost.image)}
                sizes="(max-width: 768px) 100vw, 896px"
                alt={activePost.title}
                width={1200}
                height={800}
                fetchPriority="high"
                decoding="async"
                className="w-full h-72 md:h-96 object-cover rounded-2xl"
              />

              <p className="text-ink/80 text-lg leading-relaxed">{activePost.excerpt}</p>
              {((activePost as any).sections || []).map(([h, body]: string[]) => (
                <section key={h} className="space-y-3">
                  <h2 className="text-2xl font-bold">{h}</h2>
                  <p className="text-ink/80 leading-relaxed">{body}</p>
                </section>
              ))}
              {(activePost as any).table?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border border-ink/10">
                    <thead><tr>{(activePost as any).table[0].map((c: string) => <th key={c} className="p-3 border-b border-ink/10 text-gold">{c}</th>)}</tr></thead>
                    <tbody>{(activePost as any).table.slice(1).map((row: string[]) => (
                      <tr key={row.join('|')}>{row.map((c, i) => <td key={i} className="p-3 border-b border-ink/10 text-ink/80">{i === row.length - 1 && (c.startsWith('/') || c.startsWith('http')) ? <Link to={c} className="text-gold hover:underline">View</Link> : c}</td>)}</tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : null}
              {(activePost as any).faqs?.length ? (
                <section className="space-y-4">
                  <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
                  {(activePost as any).faqs.map(([q, a]: string[]) => (
                    <div key={q}><h3 className="font-bold">{q}</h3><p className="text-ink/80 leading-relaxed">{a}</p></div>
                  ))}
                </section>
              ) : null}
              {(activePost as any).related?.length ? (
                <nav aria-label="Related guides" className="flex flex-wrap gap-3">
                  {(activePost as any).related.map(([href, label]: string[]) => <Link key={href} to={href} className="text-sm font-semibold text-gold hover:underline">{label}</Link>)}
                </nav>
              ) : null}
              <p className="text-ink/70 text-sm">KEMET VACATION, El Kawthar, Front of Sindbad Hotel, 1st Floor, Hurghada, Red Sea Governorate, Egypt. WhatsApp <a className="text-gold hover:underline" href="https://wa.me/201131312402">+20 113 131 2402</a>.</p>

              <div className="pt-4 border-t border-ink/10 flex flex-wrap items-center justify-between gap-4">
                <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-gold hover:underline">
                  <ArrowLeft className="w-4 h-4" />
                  Back to All Guides
                </Link>
                <div className="flex gap-3">
                  <Link to="/city/hurghada" className="text-sm text-ink/70 hover:text-gold">Hurghada Tours</Link>
                  <Link to="/city/cairo" className="text-sm text-ink/70 hover:text-gold">Cairo Tours</Link>
                  <Link to="/city/luxor" className="text-sm text-ink/70 hover:text-gold">Luxor Tours</Link>
                </div>
              </div>
            </div>
          </article>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy text-ink">
      <Helmet>
        <title>Egypt Travel Guides &amp; Insights | KEMET VACATION</title>
        <meta
          name="description"
          content="Read KEMET VACATION travel guides covering Hurghada weather, Egypt visas, Red Sea diving, Cairo itineraries, and Nile cruises."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://kemetvacation.com/blog" />
        <meta property="og:title" content="Egypt Travel Guides & Insights | KEMET VACATION" />
        <meta property="og:description" content="Expert guides for Hurghada, Cairo, Luxor, Aswan, and the Red Sea." />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KEMET VACATION" />
        <meta property="og:url" content="https://kemetvacation.com/blog" />
        <meta property="og:image" content="https://kemetvacation.com/logo.jpg" />
      </Helmet>

      <Navigation />

      <main id="main-content" className="pt-32 pb-24 section-padding">
        <div className="max-w-6xl mx-auto space-y-8">
          <nav aria-label="Breadcrumb" className="text-sm text-ink/60 flex items-center gap-2">
            <Link to="/" className="hover:text-gold transition-colors">Home</Link>
            <span>/</span>
            <span className="text-ink font-medium">Travel Insights</span>
          </nav>

          <div className="flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-gold" />
            <h1 className="text-3xl md:text-5xl font-bold">Travel Insights &amp; Guides</h1>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogPosts.map((post) => {
              const postSlug = (post as any).slug || slugifyBlogTitle(post.title);
              return (
                <Link
                  key={post.id}
                  to={`/blog/${postSlug}`}
                  className="glass-strong rounded-2xl border border-ink/10 overflow-hidden hover:border-gold/50 transition-all flex flex-col"
                >
                  <img src={post.image} srcSet={imageSrcSet(post.image)} sizes="(max-width: 768px) 100vw, 400px" alt={post.title} loading="lazy" decoding="async" width={800} height={450} className="w-full h-48 object-cover" />
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-gold">{post.category}</span>
                      <h2 className="text-lg font-bold mt-1">{post.title}</h2>
                      <p className="text-sm text-ink/70 mt-2 line-clamp-3">{post.excerpt}</p>
                    </div>
                    <span className="text-xs text-ink/50">{post.date}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
