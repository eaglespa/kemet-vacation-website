import Navigation from '@/components/Navigation';
import Footer from '@/sections/Footer';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hello KEMET VACATION!\nName: ${name || 'Guest'}\nEmail: ${email || 'N/A'}\n\n${message}`;
    window.open(`https://wa.me/201224278490?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kemetvacation.com/' },
      { '@type': 'ListItem', position: 2, name: 'Contact', item: 'https://kemetvacation.com/contact' },
    ],
  };

  return (
    <div className="min-h-screen bg-navy text-ink">
      <Helmet>
        <title>Contact KEMET VACATION | Reservations &amp; VIP Concierge in Egypt</title>
        <meta
          name="description"
          content="Contact KEMET VACATION in Hurghada, Egypt. Reach our 24/7 VIP concierge by WhatsApp, phone, or email at hello@kemetvacation.com."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://kemetvacation.com/contact" />
        <meta property="og:title" content="Contact KEMET VACATION | VIP Egypt Concierge" />
        <meta property="og:description" content="24/7 reservations and luxury travel concierge at Hurghada Marina Boulevard, Egypt." />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KEMET VACATION" />
        <meta property="og:url" content="https://kemetvacation.com/contact" />
        <meta property="og:image" content="https://kemetvacation.com/logo.jpg" />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <Navigation />

      <main id="main-content" className="pt-32 pb-24 section-padding">
        <div className="max-w-5xl mx-auto space-y-8">
          <nav aria-label="Breadcrumb" className="text-sm text-ink/60 flex items-center gap-2">
            <Link to="/" className="hover:text-gold transition-colors">Home</Link>
            <span>/</span>
            <span className="text-ink font-medium">Contact</span>
          </nav>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="glass-strong p-8 rounded-3xl border border-ink/10 space-y-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold mb-3">Contact KEMET VACATION</h1>
                <p className="text-ink/70 leading-relaxed">
                  Reach our Hurghada Marina reservations desk 24/7 for private tours, Nile cruises,
                  Red Sea yacht charters, and airport transfers.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Headquarters</p>
                    <p className="text-ink/70">Hurghada Marina Boulevard, Hurghada, Red Sea Governorate 84511, Egypt</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Sales &amp; VIP Concierge</p>
                    <a href="tel:+201224278490" className="text-gold hover:underline">+20 122 427 8490</a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Reservations &amp; Support</p>
                    <a href="tel:+201133619446" className="text-gold hover:underline">+20 113 36 19 446</a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Email</p>
                    <a href="mailto:hello@kemetvacation.com" className="text-gold hover:underline">
                      hello@kemetvacation.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Operating Hours</p>
                    <p className="text-ink/70">Monday – Sunday, 00:00 – 24:00 (EET)</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="https://wa.me/201224278490"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Concierge
                </a>
                <a
                  href="https://wa.me/201133619446"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-ink/20 hover:border-gold text-ink font-semibold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-gold" />
                  WhatsApp Support
                </a>
              </div>
            </div>

            <form onSubmit={handleWhatsAppSubmit} className="glass-strong p-8 rounded-3xl border border-ink/10 space-y-5">
              <h2 className="text-2xl font-bold">Send an Inquiry</h2>
              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium mb-1.5">Full Name</label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-4 py-3 rounded-xl bg-ink/5 border border-ink/15 text-ink focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium mb-1.5">Email Address</label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-ink/5 border border-ink/15 text-ink focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium mb-1.5">Trip Details or Question</label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Destinations, dates, number of travelers..."
                  className="w-full px-4 py-3 rounded-xl bg-ink/5 border border-ink/15 text-ink focus:outline-none focus:border-gold"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gold-gradient text-white font-bold hover:shadow-luxury-gold transition-all"
              >
                Send via WhatsApp
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
