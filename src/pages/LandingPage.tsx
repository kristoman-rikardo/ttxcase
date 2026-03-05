import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import {
  ArrowRight,
  Check,
  Zap,
  Shield,
  BarChart3,
  Globe,
  Users,
  Building2,
  Rocket,
  Sprout,
  BookOpen,
  ChevronRight,
} from 'lucide-react'

/* -------------------------------------------------------------------------
   Hero section – 50/50 split: SMB (left) vs Enterprise (right)
------------------------------------------------------------------------- */
function HeroSection() {
  const navigate = useNavigate()

  return (
    <section className="flex flex-col lg:flex-row min-h-[680px]">

      {/* ── LEFT: SMB ────────────────────────────────────────────────── */}
      <div className="relative flex-1 flex flex-col overflow-hidden bg-[#f0f2ff] group">
        {/* Image – top portion */}
        <div className="relative h-[42%] min-h-[220px] overflow-hidden">
          <img
            src="/smb.jpg"
            alt="Gård og natur – Tripletex for enkeltpersonforetak og SMB"
            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
          />
          {/* Soft gradient overlay fading into panel background */}
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#f0f2ff] to-transparent" />
        </div>

        {/* Text content */}
        <div className="flex-1 flex flex-col px-10 pt-6 pb-10 xl:px-14">
          <div className="flex-1">
            {/* Segment badge */}
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-primary bg-secondary px-3 py-1 rounded-full mb-5">
              For enkeltpersoner og små bedrifter
            </span>

            <h1 className="text-4xl xl:text-5xl font-extrabold text-anthracite leading-tight mb-4">
              Enkelt som standard.
            </h1>
            <p className="text-base text-gray-600 leading-relaxed mb-3 max-w-md">
              Tripletex leser bilagene dine og bokfører dem automatisk – så du
              slipper. Spar tid på faktura, lønn og MVA, og få mer tid til det
              som faktisk betyr noe.
            </p>
            <p className="text-sm font-semibold text-anthracite mb-7">
              Prøv gratis i 30 dager – ingen kredittkort.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary-hover text-white font-semibold rounded-lg transition-colors shadow-md shadow-primary/20">
              Kom gratis i gang
              <ArrowRight size={16} />
            </button>
            <button className="inline-flex items-center justify-center gap-2 px-5 py-3 text-primary font-semibold hover:underline text-sm">
              Se prisene
            </button>
          </div>

          {/* Mini feature strip */}
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {['Bilagsautomatisering', 'Fakturering', 'Lønn', 'Bank­integrasjon'].map((f) => (
              <span key={f} className="flex items-center gap-1.5 text-xs text-gray-500">
                <Check size={12} className="text-emerald-500" strokeWidth={3} />
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Divider line (desktop) */}
      <div className="hidden lg:block w-px bg-gray-200 self-stretch" />

      {/* ── RIGHT: ENTERPRISE ────────────────────────────────────────── */}
      <div className="relative flex-1 flex flex-col overflow-hidden bg-[#0b1638] group">
        {/* Image – top portion */}
        <div className="relative h-[42%] min-h-[220px] overflow-hidden">
          <img
            src="/enterprise.jpg"
            alt="Enterprise-team – Tripletex for mellomstore og store bedrifter"
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
          />
          {/* Gradient overlay from dark background color */}
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0b1638] to-transparent" />

          {/* "Enterprise" badge floating over image */}
          <div className="absolute top-5 left-10 xl:left-14">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/90 border border-blue-400/30 text-white text-xs font-bold tracking-wide backdrop-blur-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
              Tripletex Enterprise
            </span>
          </div>
        </div>

        {/* Text content */}
        <div className="flex-1 flex flex-col px-10 pt-6 pb-10 xl:px-14">
          <div className="flex-1">
            {/* Invisible spacer matching the SMB badge height on the left panel */}
            <div className="invisible inline-block text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-5">
              placeholder
            </div>
            <h2 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight mb-4">
              Avansert når det trengs.
            </h2>
            <p className="text-base text-blue-200 leading-relaxed mb-6 max-w-md">
              Kraftige integrasjoner, sømløs datamigrering og en dedikert
              onboardingskonsulent. Tripletex Enterprise er ERP-løsningen for
              selskaper med komplekse behov.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate('/enterprise/onboarding')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg transition-all shadow-lg shadow-primary/30 hover:shadow-primary/50"
            >
              Til Enterprise
              <ArrowRight size={16} />
            </button>
          </div>

          {/* Mini feature strip */}
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {['Integrasjoner', 'Datamigrering', 'Skalerbarhet', 'Dedikert konsulent'].map((f) => (
              <span key={f} className="flex items-center gap-1.5 text-xs text-blue-300">
                <Check size={12} className="text-cyan-400" strokeWidth={3} />
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   Trust logos strip
------------------------------------------------------------------------- */
function LogosStrip() {
  const logos = [
    { name: 'tise', style: "font-serif italic text-2xl font-bold text-gray-800 tracking-tight" },
    { name: 'Sprint', style: "text-xl font-semibold text-gray-500 tracking-wider uppercase" },
    { name: 'Kampanje.com', style: "text-lg font-bold text-gray-700" },
    { name: 'Ferner Jacobsen', style: "text-sm font-semibold tracking-widest uppercase text-gray-600" },
    { name: 'RECO', style: "text-2xl font-black tracking-wider text-[#1c44ff]" },
  ]

  return (
    <section className="bg-white py-12 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between gap-8 flex-wrap">
          {logos.map((logo) => (
            <span key={logo.name} className={logo.style}>
              {logo.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   "Tripletex passer for bedrifter i alle faser"
------------------------------------------------------------------------- */
const bedriftskort = [
  {
    icon: <Sprout size={32} className="text-emerald-500" strokeWidth={1.5} />,
    title: 'For små bedrifter',
    desc: 'Enkeltpersonsforetak og små AS med 0–10 ansatte',
  },
  {
    icon: <Rocket size={32} className="text-blue-500" strokeWidth={1.5} />,
    title: 'For bedrifter i vekst',
    desc: 'Bedrifter med 10–50 ansatte i vekst',
  },
  {
    icon: <Building2 size={32} className="text-violet-500" strokeWidth={1.5} />,
    title: 'For etablerte selskaper',
    desc: 'Etablerte selskaper med 50+ ansatte',
  },
  {
    icon: <BookOpen size={32} className="text-orange-400" strokeWidth={1.5} />,
    title: 'For regnskapsførere',
    desc: 'Regnskapsbyrå og rådgivere med flere klienter',
  },
]

function BedriftsFaserSection() {
  return (
    <section className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-extrabold text-anthracite text-center mb-12">
          Tripletex passer for bedrifter i alle faser
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bedriftskort.map((kort) => (
            <div
              key={kort.title}
              className="border border-gray-200 rounded-xl p-6 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group"
            >
              <div className="mb-4">{kort.icon}</div>
              <h3 className="text-base font-bold text-anthracite mb-2">{kort.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{kort.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   Features section (replicating "Hva er Tripletex?" area)
------------------------------------------------------------------------- */
const features = [
  {
    icon: <Zap size={24} className="text-primary" />,
    title: 'Bilagsautomatisering',
    desc: 'Last opp bilag og la Tripletex bokføre dem automatisk med AI-drevet gjenkjenning.',
  },
  {
    icon: <BarChart3 size={24} className="text-emerald-500" />,
    title: 'Sanntids regnskap',
    desc: 'Se oppdaterte tall med det samme. Ingen ventetid, ingen overraskelser.',
  },
  {
    icon: <Users size={24} className="text-violet-500" />,
    title: 'Lønn og HR',
    desc: 'Enkel lønnskjøring og ansattadministrasjon i samme system.',
  },
  {
    icon: <Globe size={24} className="text-orange-400" />,
    title: '180+ integrasjoner',
    desc: 'Koble til CRM, nettbutikk, bank og alle systemene du allerede bruker.',
  },
  {
    icon: <Shield size={24} className="text-blue-400" />,
    title: 'Trygt og sikkert',
    desc: 'Norskutviklet, GDPR-kompatibelt og med bankgradert sikkerhet.',
  },
  {
    icon: <BookOpen size={24} className="text-pink-500" />,
    title: 'Alltid oppdatert',
    desc: 'Automatiske oppdateringer sikrer at du alltid følger gjeldende lovverk.',
  },
]

function FeaturesSection() {
  return (
    <section className="bg-app-bg py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-anthracite mb-4">
            Alt du trenger i ett system
          </h2>
          <p className="text-lg text-gray-500 max-w-xl mx-auto">
            Fra faktura til årsoppgjør. Tripletex er det komplette regnskapssystemet
            for norske bedrifter.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-lg bg-app-bg flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-anthracite mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   Pricing teaser section
------------------------------------------------------------------------- */
const plans = [
  {
    name: 'Basis',
    price: '299',
    desc: 'For enkeltpersonsforetak og små AS',
    features: ['Fakturering', 'Regnskap', 'Bilagsscanning', 'Banktilkobling'],
    primary: false,
  },
  {
    name: 'Pluss',
    price: '499',
    desc: 'For voksende bedrifter',
    features: ['Alt i Basis', 'Lønn', 'Prosjektregnskap', 'Prioritert support'],
    primary: true,
    badge: 'Mest populær',
  },
  {
    name: 'Premium',
    price: '799',
    desc: 'For etablerte selskaper',
    features: ['Alt i Pluss', 'Konsernstyring', 'Avansert rapportering', 'API-tilgang'],
    primary: false,
  },
]

function PricingSection() {
  return (
    <section className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-anthracite mb-4">Enkle, transparente priser</h2>
          <p className="text-gray-500 text-lg">Ingen bindingstid. Avbestill når som helst.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-xl p-6 border-2 transition-all ${
                plan.primary
                  ? 'border-primary shadow-lg shadow-primary/10'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {plan.badge && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full">
                  {plan.badge}
                </span>
              )}
              <h3 className="text-lg font-bold text-anthracite mb-1">{plan.name}</h3>
              <p className="text-sm text-gray-500 mb-4">{plan.desc}</p>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-anthracite">kr {plan.price}</span>
                <span className="text-gray-400 text-sm">/mnd</span>
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check size={15} className="text-emerald-500 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                  plan.primary
                    ? 'bg-primary text-white hover:bg-primary-hover'
                    : 'bg-secondary text-primary hover:bg-secondary-hover'
                }`}
              >
                Prøv gratis
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   Enterprise section – OUR ADDITION, clearly distinct
------------------------------------------------------------------------- */
const enterpriseFeatures = [
  'Migrering av historiske data fra eksisterende system',
  'Automatisk integrasjonsoppsett (Salesforce, SAP, Shopify og mer)',
  'Genererte API-dokumenter for utgående integrasjoner',
  'Dedikert onboardingskonsulent (Tripletex Flyttehjelp)',
  'SLA-avtaler og prioritert enterprise-support',
  'Avansert konsernstyring og rollestyring',
]

function EnterpriseSection() {
  const navigate = useNavigate()
  return (
    <section className="relative bg-[#0d1b4b] py-24 overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6">
        {/* Badge */}
        <div className="flex justify-center mb-8">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/20 border border-primary/40 text-primary text-sm font-semibold">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Tripletex Enterprise
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left: text content */}
          <div>
            <h2 className="text-4xl font-extrabold text-white leading-tight mb-6">
              For bedrifter som stiller{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                større krav
              </span>
            </h2>
            <p className="text-blue-200 text-lg leading-relaxed mb-8">
              Tripletex Enterprise er laget for mellomstore og store selskaper som
              trenger skreddersydd onboarding, kraftige integrasjoner og en dedikert
              partner som kjenner bedriften din fra dag én.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate('/enterprise/onboarding')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg transition-all shadow-lg shadow-primary/30 hover:shadow-primary/50"
              >
                Kom i gang som Enterprise
                <ArrowRight size={18} />
              </button>
              <button className="inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-white/20 hover:border-white/40 text-white font-semibold rounded-lg transition-colors">
                Snakk med salg
              </button>
            </div>
          </div>

          {/* Right: feature list + differentiator */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
            <p className="text-sm font-semibold text-blue-300 uppercase tracking-widest mb-6">
              Inkludert i Enterprise
            </p>
            <ul className="space-y-4">
              {enterpriseFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-3">
                  <div className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center">
                    <Check size={11} className="text-blue-300" strokeWidth={3} />
                  </div>
                  <span className="text-blue-100 text-sm leading-relaxed">{feat}</span>
                </li>
              ))}
            </ul>

            {/* Skille-kort */}
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-blue-400 uppercase tracking-wide font-semibold mb-1">SMB</p>
                <p className="text-white/60 text-sm">Selvbetjening, standard onboarding</p>
              </div>
              <div>
                <p className="text-xs text-cyan-300 uppercase tracking-wide font-semibold mb-1">Enterprise</p>
                <p className="text-white text-sm font-medium">Dedikert konsulent + AI-drevet oppsett</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   Testimonials / social proof
------------------------------------------------------------------------- */
const testimonials = [
  {
    quote: 'Vi brukte to uker på å flytte over fra Visma. Med Tripletex tok det en dag.',
    name: 'Maria Andersen',
    title: 'Økonomisjef, Nordic Retail AS',
    initials: 'MA',
    color: 'bg-violet-100 text-violet-700',
  },
  {
    quote: 'Bilagsautomatiseringen alene sparer oss for 5–6 timer per uke.',
    name: 'Tor Henriksen',
    title: 'Daglig leder, Henriksen Bygg AS',
    initials: 'TH',
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    quote: 'Integrasjonen mot Shopify var oppe på 20 minutter. Imponerende.',
    name: 'Silje Nygaard',
    title: 'CTO, Nettbutikk Norge',
    initials: 'SN',
    color: 'bg-orange-100 text-orange-700',
  },
]

function TestimonialsSection() {
  return (
    <section className="bg-app-bg py-20">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-extrabold text-anthracite text-center mb-12">
          Over 80 000 bedrifter stoler på Tripletex
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div key={t.name} className="bg-white rounded-xl p-6 shadow-sm">
              <p className="text-gray-600 text-sm leading-relaxed mb-6 italic">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${t.color}`}>
                  {t.initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-anthracite">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.title}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   CTA banner
------------------------------------------------------------------------- */
function CTABanner() {
  return (
    <section className="bg-white py-20">
      <div className="max-w-3xl mx-auto px-6 text-center">
        <h2 className="text-4xl font-extrabold text-anthracite mb-4">
          Klar til å komme i gang?
        </h2>
        <p className="text-gray-500 text-lg mb-8">
          Prøv Tripletex gratis i 30 dager. Ingen kredittkort kreves.
        </p>
        <div className="flex items-center justify-center gap-4">
          <button className="inline-flex items-center gap-2 px-8 py-3.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg transition-colors shadow-lg shadow-primary/20">
            Start gratis nå
            <ChevronRight size={18} />
          </button>
          <button className="inline-flex items-center gap-2 px-6 py-3.5 text-primary font-semibold hover:underline">
            Se en demo
          </button>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------
   Footer
------------------------------------------------------------------------- */
function Footer() {
  const cols = [
    {
      heading: 'Produkt',
      links: ['Fakturering', 'Regnskap', 'Lønn', 'Prosjekt', 'Integrasjoner'],
    },
    {
      heading: 'Selskapet',
      links: ['Om oss', 'Karriere', 'Presse', 'Partner', 'Kontakt'],
    },
    {
      heading: 'Ressurser',
      links: ['Hjelp og læring', 'API-dokumentasjon', 'Statusside', 'Personvern', 'Vilkår'],
    },
  ]

  return (
    <footer className="bg-anthracite text-white py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          <div>
            <div className="flex items-center mb-4">
              <img src="/logo.svg" alt="Tripletex" className="h-6 w-auto brightness-0 invert" />
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Norges ledende regnskaps­system for bedrifter i alle størrelser.
            </p>
          </div>
          {cols.map((col) => (
            <div key={col.heading}>
              <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
                {col.heading}
              </h4>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-sm">© 2025 Tripletex AS. Alle rettigheter forbeholdt.</p>
          <p className="text-gray-600 text-xs">Org.nr. 913 838 927 MVA</p>
        </div>
      </div>
    </footer>
  )
}

/* -------------------------------------------------------------------------
   Page assembly
------------------------------------------------------------------------- */
export default function LandingPage() {
  return (
    <div className="min-h-screen font-sans">
      <Navbar />
      <HeroSection />
      <LogosStrip />
      <BedriftsFaserSection />
      <FeaturesSection />
      <PricingSection />
      <EnterpriseSection />
      <TestimonialsSection />
      <CTABanner />
      <Footer />
    </div>
  )
}
