import { MessageCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

const reviews = [
  {
    id: 1,
    name: "Choose Your Trip",
    country: "52 trips across Egypt",
    text: "Browse Cairo, Luxor, Aswan, Alexandria and Red Sea trips with the price, duration, highlights and what is included shown on every trip page.",
    trip: "Step 1 · Explore",
    platform: "Website",
    avatar: "01",
    date: "Step 1"
  },
  {
    id: 2,
    name: "Ask RAM or WhatsApp",
    country: "Real answers before you commit",
    text: "Ask RAM, our AI concierge, or message us on WhatsApp at +20 113 131 2402 with your date, number of guests and hotel name.",
    trip: "Step 2 · Ask",
    platform: "WhatsApp",
    avatar: "02",
    date: "Step 2"
  },
  {
    id: 3,
    name: "We Check Availability",
    country: "No instant-confirmation promises",
    text: "Our team checks real availability for your date and confirms the final price with you on WhatsApp before anything is booked.",
    trip: "Step 3 · Confirm",
    platform: "WhatsApp",
    avatar: "03",
    date: "Step 3"
  },
  {
    id: 4,
    name: "Pickup Details Shared",
    country: "As listed on your trip",
    text: "Once confirmed, we share your pickup time and meeting details. Hotel pickup is included where your trip page says it is included.",
    trip: "Step 4 · Prepare",
    platform: "WhatsApp",
    avatar: "04",
    date: "Step 4"
  },
  {
    id: 5,
    name: "Enjoy Your Day",
    country: "Guides and transfers as booked",
    text: "Travel with the guide, transfers, entrance tickets and meals exactly as listed in the included section of the trip you booked.",
    trip: "Step 5 · Travel",
    platform: "On Trip",
    avatar: "05",
    date: "Step 5"
  },
  {
    id: 6,
    name: "Clear Terms",
    country: "Read before you book",
    text: "Booking, cancellation and payment terms are published in our Terms of Service, and our team will explain anything you ask about on WhatsApp.",
    trip: "Step 6 · Terms",
    platform: "Terms",
    avatar: "06",
    date: "Step 6"
  }
];

const platformColorClasses: Record<string, string> = {
  'Website': 'text-[#4285F4] bg-[#4285F4]/10 border-[#4285F4]/30',
  'WhatsApp': 'text-[#25D366] bg-[#25D366]/10 border-[#25D366]/30',
  'On Trip': 'text-[#006CE4] bg-[#006CE4]/10 border-[#006CE4]/30',
  'Terms': 'text-[#FF5533] bg-[#FF5533]/10 border-[#FF5533]/30',
};

export default function GoogleReviews() {
  return (
    <section className="section-padding py-24 relative overflow-hidden bg-slate-950">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 -right-40 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[160px] pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 -left-40 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[160px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-bold uppercase tracking-widest mb-4 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Clear Steps, No Surprises</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-5 tracking-tight drop-shadow-lg"
          >
            How Booking <span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent">Works</span>
          </motion.h2>

          {/* Aggregate rating row */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="flex flex-wrap items-center justify-center gap-6 mt-6"
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span className="text-white font-black text-lg">52</span>
              <span className="text-white/60 text-xs">trips across Egypt</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-white/20" />
            <span className="text-slate-300 text-sm font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Price &amp; availability confirmed on WhatsApp first
            </span>
            <div className="hidden sm:block w-px h-6 bg-white/20" />
            <div className="flex gap-2 items-center flex-wrap justify-center">
              {['Cairo & Giza', 'Luxor & Aswan', 'Red Sea', 'Alexandria'].map(p => (
                <span
                  key={p}
                  className="text-[10px] font-extrabold px-3 py-1 rounded-xl border backdrop-blur-sm shadow-sm text-amber-300 bg-amber-400/10 border-amber-400/30"
                >
                  {p}
                </span>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Review Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {reviews.map((review, i) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.6 }}
              whileHover={{ y: -6, scale: 1.01 }}
              className="group relative p-7 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/10 hover:border-amber-400/50 transition-all duration-500 flex flex-col justify-between shadow-2xl hover:shadow-[0_20px_45px_-10px_rgba(245,158,11,0.25)] overflow-hidden cursor-pointer"
            >
              {/* Top Animated Color Bar */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 transform scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 ease-out" />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400">{review.date}</span>
                  <CheckCircle2 className="w-6 h-6 text-amber-400/30 group-hover:text-amber-400/60 transition-colors" />
                </div>

                {/* Review text */}
                <p className="text-slate-200 text-sm leading-relaxed mb-5 font-normal">
                  {review.text}
                </p>

                {/* Trip badge */}
                <div className="mb-5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20">
                    {review.trip}
                  </span>
                </div>
              </div>

              {/* Author */}
              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 flex items-center justify-center text-xs font-black shadow-lg group-hover:scale-105 transition-transform">
                    {review.avatar}
                  </div>
                  <div>
                    <p className="text-white font-bold text-sm">{review.name}</p>
                    <p className="text-slate-400 text-xs">{review.country}</p>
                  </div>
                </div>
                <span
                  className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border ${platformColorClasses[review.platform]}`}
                >
                  {review.platform}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* CTA to ask on WhatsApp */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mt-14"
        >
          <a
            href="https://wa.me/201131312402"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/20 text-white hover:text-amber-300 hover:border-amber-400/50 transition-all duration-300 text-sm font-bold shadow-xl hover:scale-105"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ask a Question on WhatsApp</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
