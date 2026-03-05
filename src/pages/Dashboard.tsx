import { useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts'

// ── Types ──────────────────────────────────────────────────────────────────
interface MonthlyPoint { month: string; inntekter: number; kostnader: number }
interface Integration { id: string; direction: string; category: string }

interface OnboardingData {
  bedriftsnavn: string
  orgNr: string
  kontaktperson: string
  accountingSystem: string
  selectedIntegrations: Integration[]
  fileSummary: { rows: number; columns: number; dateRange: string } | null
  monthlyData: MonthlyPoint[]
}

type ViewType = 'home' | 'integrations'

// ── Integration metadata ───────────────────────────────────────────────────
interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT'
  path: string
  description: string
}

interface ApiDoc {
  type: 'webhook' | 'rest'
  summary: string
  authMethod: string
  baseUrl?: string
  setupSteps: string[]
  endpoints?: ApiEndpoint[]
  exampleCode: string
  exampleLabel: string
}

interface IntegrationMeta {
  name: string
  icon: string
  tagline: string
  apiDoc?: ApiDoc
}

const INTEGRATION_META: Record<string, IntegrationMeta> = {
  woocommerce: {
    name: 'WooCommerce',
    icon: '🛒',
    tagline: 'Ordrer, refusjoner og kundeinformasjon importeres automatisk',
  },
  stripe: {
    name: 'Stripe',
    icon: '💳',
    tagline: 'Betalinger og transaksjoner synkroniseres i sanntid',
  },
  slack: {
    name: 'Slack',
    icon: '💬',
    tagline: 'Tripletex varsler Slack-kanalen din om fakturaer, utbetalinger og frister',
    apiDoc: {
      type: 'webhook',
      summary: 'Tripletex sender JSON-payloads til Slack via Incoming Webhook. Du trenger kun å opprette en webhook i Slack og lime inn URL-en i Tripletex.',
      authMethod: 'Slack Incoming Webhook URL',
      setupSteps: [
        'Gå til api.slack.com/apps og opprett en ny Slack App',
        'Aktiver "Incoming Webhooks" under Features',
        'Klikk "Add New Webhook to Workspace" og velg kanal',
        'Kopier webhook-URL (https://hooks.slack.com/services/…)',
        'Lim inn URL under Tripletex → Innstillinger → Integrasjoner → Slack',
      ],
      exampleLabel: 'Eksempel – JSON Tripletex sender til Slack ved fakturagodkjenning',
      exampleCode: `POST https://hooks.slack.com/services/{WEBHOOK_ID}
Content-Type: application/json

{
  "text": "Faktura #26-1847 godkjent",
  "blocks": [
    {
      "type": "header",
      "text": { "type": "plain_text", "text": "Faktura godkjent" }
    },
    {
      "type": "section",
      "fields": [
        { "type": "mrkdwn", "text": "*Kunde:*\\nNorgesGruppen" },
        { "type": "mrkdwn", "text": "*Beløp:*\\nkr 10 800 000" },
        { "type": "mrkdwn", "text": "*Fakturanr:*\\n#26-1847" },
        { "type": "mrkdwn", "text": "*Forfall:*\\n2026-04-05" }
      ]
    }
  ]
}`,
    },
  },
  sap: {
    name: 'SAP ERP',
    icon: '🏭',
    tagline: 'Toveis ERP-integrasjon for konsolidert konsernregnskap',
    apiDoc: {
      type: 'rest',
      summary: 'SAP henter økonomidata fra Tripletex REST API. Denne integrasjonen settes opp av Tripletex-konsulenten din og krever konfigurasjon på SAP-siden.',
      authMethod: 'OAuth 2.0 – Client Credentials',
      baseUrl: 'https://api.tripletex.no/v2',
      setupSteps: [
        'Konsulenten din oppretter en dedikert API-bruker i Tripletex',
        'Client ID og Client Secret genereres og leveres til SAP-administrator',
        'SAP-siden konfigurerer RFC-destinasjon mot Tripletex API',
        'Datamodell og feltkartlegging (field mapping) gjennomgås av konsulenten',
        'Testsynkronisering kjøres i staging-miljø før produksjonssetting',
      ],
      endpoints: [
        { method: 'GET', path: '/ledger/account', description: 'Kontoplan og saldoer for alle kontoer' },
        { method: 'GET', path: '/ledger/transaction', description: 'Alle regnskapstransaksjoner (støtter datofiltrering)' },
        { method: 'GET', path: '/supplier/invoice', description: 'Leverandørfakturaer og status' },
        { method: 'POST', path: '/ledger/voucher', description: 'Bokfør bilag fra SAP til Tripletex' },
        { method: 'GET', path: '/employee', description: 'Ansattdata inkl. lønnskostnader' },
      ],
      exampleLabel: 'Eksempel – GET /ledger/transaction (OAuth)',
      exampleCode: `GET https://api.tripletex.no/v2/ledger/transaction
Authorization: Bearer {ACCESS_TOKEN}
Content-Type: application/json

Query params:
  from=2026-01-01
  to=2026-03-06
  count=100

// Response
{
  "fullResultSize": 532,
  "from": 0,
  "count": 100,
  "values": [
    {
      "id": 194021,
      "date": "2026-03-05",
      "description": "Salgsinntekt varer",
      "amount": 10800000,
      "account": { "id": 3000, "name": "Salgsinntekter" },
      "currency": { "code": "NOK" }
    }
  ]
}`,
    },
  },
  shopify: {
    name: 'Shopify',
    icon: '🛍️',
    tagline: 'Ordrer, returer og avgiftsberegninger fra nettbutikk',
    apiDoc: {
      type: 'webhook',
      summary: 'Shopify sender ordre- og betalingsdata til Tripletex via webhook. Sett opp webhook i Shopify Admin og pek mot Tripletex sin inngang-URL.',
      authMethod: 'HMAC-signatur (Shopify Webhook Secret)',
      setupSteps: [
        'Gå til Shopify Admin → Innstillinger → Varsler',
        'Legg til webhook for "Ordre opprettet", "Ordre betalt" og "Refusjon opprettet"',
        'Endpoint URL: https://api.tripletex.no/v2/webhook/shopify/{COMPANY_TOKEN}',
        'Kopier Secret-nøkkelen fra Tripletex → Innstillinger → Integrasjoner → Shopify',
        'Verifiser webhook med testbestilling',
      ],
      exampleLabel: 'Eksempel – Shopify webhook payload til Tripletex',
      exampleCode: `POST https://api.tripletex.no/v2/webhook/shopify/{TOKEN}
X-Shopify-Hmac-Sha256: {SIGNATURE}
Content-Type: application/json

{
  "id": 820982911946154508,
  "order_number": 1001,
  "financial_status": "paid",
  "total_price": "45900.00",
  "currency": "NOK",
  "line_items": [
    {
      "title": "Kraftfôr Premium 25kg",
      "quantity": 3,
      "price": "15300.00",
      "sku": "KF-25-PREM"
    }
  ],
  "customer": {
    "email": "innkjop@nortura.no",
    "company": "Nortura SA"
  }
}`,
    },
  },
  hubspot: {
    name: 'HubSpot CRM',
    icon: '🧡',
    tagline: 'Faktureringsgrunnlag og kontaktinfo ved deal-lukking',
    apiDoc: {
      type: 'webhook',
      summary: 'HubSpot sender deal-data til Tripletex når en deal lukkes og merkes som "Closed Won". Tripletex oppretter automatisk et faktureringsgrunnlag.',
      authMethod: 'HubSpot Private App Token',
      setupSteps: [
        'Opprett en Private App i HubSpot → Innstillinger → Integrasjoner → API-nøkler',
        'Gi appen tilgang til Contacts, Deals og Invoices',
        'Opprett en HubSpot Workflow triggered by "Deal stage = Closed Won"',
        'Legg til webhook-aksjon med Tripletex-endepunkt og API-token',
        'Mapper HubSpot-felt til Tripletex fakturafelt (kunde, beløp, produkt)',
      ],
      exampleLabel: 'Eksempel – HubSpot workflow webhook til Tripletex',
      exampleCode: `POST https://api.tripletex.no/v2/invoice
Authorization: Bearer {API_TOKEN}
Content-Type: application/json

{
  "customer": {
    "name": "Grieg Seafood",
    "organizationNumber": "911432832"
  },
  "invoiceDate": "2026-03-06",
  "invoiceDueDate": "2026-04-05",
  "currency": { "code": "NOK" },
  "orders": [
    {
      "orderLines": [
        {
          "description": "Enterprise-lisens Q2 2026",
          "unitPriceExcludingVatCurrency": 250000,
          "count": 1
        }
      ]
    }
  ]
}`,
    },
  },
  zendesk: {
    name: 'Zendesk',
    icon: '🎧',
    tagline: 'Refusjoner og kreditnotaer initiert i kundeservice bokføres i Tripletex',
  },
  amazon: {
    name: 'Amazon Seller Central',
    icon: '📦',
    tagline: 'Utbetalingsrapporter med salg, gebyrer og returer importeres strukturert',
  },
  powerbi: {
    name: 'Power BI',
    icon: '📊',
    tagline: 'Ledelsen får sanntids dashboards med KPI-er, likviditet og budsjett vs. regnskap',
    apiDoc: {
      type: 'rest',
      summary: 'Power BI poller Tripletex REST API via en Power Query (M)-kobling. Bygges én gang i Power BI Desktop og publiseres til Power BI Service for automatisk oppdatering.',
      authMethod: 'API-token (Bearer) – Basic Auth via sessionToken',
      baseUrl: 'https://api.tripletex.no/v2',
      setupSteps: [
        'Generer API-token i Tripletex → Innstillinger → API-tilgang',
        'Åpne Power BI Desktop → Hent data → Tom spørring',
        'Lim inn Power Query M-koden (se eksempel under)',
        'Erstatt {API_TOKEN} med token fra steg 1',
        'Publiser rapporten til Power BI Service og sett opp planlagt oppdatering',
      ],
      endpoints: [
        { method: 'GET', path: '/ledger/account', description: 'Kontoplan med saldoer' },
        { method: 'GET', path: '/ledger/transaction', description: 'Transaksjonslogg (paginert, maks 1000/kall)' },
        { method: 'GET', path: '/budget', description: 'Budsjett per konto og periode' },
        { method: 'GET', path: '/project', description: 'Prosjektkostnader og timeforbruk' },
      ],
      exampleLabel: 'Eksempel – Power Query M (Power BI Desktop)',
      exampleCode: `let
  BaseUrl = "https://api.tripletex.no/v2",
  Token   = "{API_TOKEN}",  // Erstatt med ditt token

  // Hent transaksjoner for inneværende år
  Response = Json.Document(
    Web.Contents(BaseUrl & "/ledger/transaction", [
      Headers = [Authorization = "Bearer " & Token],
      Query   = [
        from  = "2026-01-01",
        to    = "2026-03-06",
        count = "1000"
      ]
    ])
  ),

  // Konverter til tabell
  Transactions = Table.FromList(
    Response[values],
    Splitter.SplitByNothing()
  ),
  Expanded = Table.ExpandRecordColumn(
    Transactions, "Column1",
    {"id", "date", "description", "amount", "account"}
  )
in
  Expanded`,
    },
  },
  salesforce: {
    name: 'Salesforce',
    icon: '⚡',
    tagline: 'Selgere ser kundesaldo og fakturastatus direkte i Salesforce CRM',
    apiDoc: {
      type: 'rest',
      summary: 'Salesforce henter kunde- og fakturadata fra Tripletex via en Apex-klasse eller ekstern tjeneste. Tripletex er master for fakturastatus; Salesforce er read-only klient.',
      authMethod: 'OAuth 2.0 – JWT Bearer Flow (anbefalt for server-til-server)',
      baseUrl: 'https://api.tripletex.no/v2',
      setupSteps: [
        'Opprett en Connected App i Salesforce Setup med JWT Bearer aktivert',
        'Generer API-token i Tripletex og lagre i Salesforce Custom Settings',
        'Opprett en Apex-klasse (se kodeeksempel) som kaller Tripletex API',
        'Legg til Remote Site Setting for api.tripletex.no i Salesforce Setup',
        'Vis data via Lightning Component på Account/Opportunity-siden',
      ],
      endpoints: [
        { method: 'GET', path: '/customer', description: 'Kundeinfo inkl. utestående saldo og kreditgrense' },
        { method: 'GET', path: '/invoice', description: 'Fakturaer per kunde med status og forfall' },
        { method: 'GET', path: '/payment', description: 'Betalingshistorikk per kunde' },
      ],
      exampleLabel: 'Eksempel – Apex HTTP callout til Tripletex',
      exampleCode: `public class TripletexService {
  static final String BASE_URL =
    'https://api.tripletex.no/v2';
  static final String TOKEN =
    CustomSettings__c.getInstance().API_Token__c;

  public static Map<String, Object> getCustomerBalance(
    String orgNr
  ) {
    HttpRequest req = new HttpRequest();
    req.setEndpoint(
      BASE_URL + '/customer?organizationNumber=' + orgNr
    );
    req.setMethod('GET');
    req.setHeader('Authorization', 'Bearer ' + TOKEN);
    req.setHeader('Content-Type', 'application/json');

    Http http = new Http();
    HttpResponse res = http.send(req);

    return (Map<String, Object>)
      JSON.deserializeUntyped(res.getBody());
  }
}`,
    },
  },
  planday: {
    name: 'Planday',
    icon: '📅',
    tagline: 'Lønnskostnader og timeoversikter fra Tripletex til bemanningsoptimering',
    apiDoc: {
      type: 'rest',
      summary: 'Planday henter lønns- og ansattdata fra Tripletex for å optimalisere bemanning og kostnadsbudsjettering. Kobles via Tripletex REST API.',
      authMethod: 'API-token (Bearer)',
      baseUrl: 'https://api.tripletex.no/v2',
      setupSteps: [
        'Generer API-token i Tripletex → Innstillinger → API-tilgang',
        'I Planday: Innstillinger → Integrasjoner → Regnskap → Legg til Tripletex',
        'Lim inn API-token og velg hvilke avdelinger som skal synkroniseres',
        'Velg synkroniseringsfrekvens (anbefalt: daglig)',
        'Kjør første synkronisering og verifiser lønnsdata i Planday',
      ],
      endpoints: [
        { method: 'GET', path: '/employee', description: 'Ansattliste med stilling og avdeling' },
        { method: 'GET', path: '/salary/payment', description: 'Lønnsutbetalinger per ansatt og periode' },
        { method: 'GET', path: '/timesheet/entry', description: 'Timeregistreringer og overtid' },
      ],
      exampleLabel: 'Eksempel – GET /salary/payment',
      exampleCode: `GET https://api.tripletex.no/v2/salary/payment
Authorization: Bearer {API_TOKEN}

Query params:
  from=2026-02-01
  to=2026-02-28

// Response
{
  "fullResultSize": 325,
  "values": [
    {
      "id": 88421,
      "employee": {
        "id": 1042,
        "firstName": "Kari",
        "lastName": "Hansen",
        "department": "Logistikk"
      },
      "amount": 48500,
      "paymentDate": "2026-02-20",
      "taxDeduction": 16975,
      "netAmount": 31525
    }
  ]
}`,
    },
  },
  asana: {
    name: 'Asana',
    icon: '📌',
    tagline: 'Prosjektledere ser budsjettforbruk og kostnader direkte i Asana',
    apiDoc: {
      type: 'rest',
      summary: 'Asana henter prosjektkostnader fra Tripletex via en automatisert regel eller Asana-integrasjon. Prosjektledere ser oppdaterte tall i prosjektvisningen.',
      authMethod: 'Personal Access Token (PAT) + Tripletex API-token',
      baseUrl: 'https://api.tripletex.no/v2',
      setupSteps: [
        'Generer API-token i Tripletex og Asana PAT i Asana My Profile Settings',
        'Bruk en serverless funksjon (Zapier, Make, eller AWS Lambda) som mellomledd',
        'Funksjonen poller Tripletex /project daglig og oppdaterer Asana custom fields',
        'Kartlegg Tripletex prosjekt-ID mot Asana prosjekt-GID i konfigurasjonsfil',
        'Sett opp overvåking for feilede synkroniseringer',
      ],
      endpoints: [
        { method: 'GET', path: '/project', description: 'Alle prosjekter med kostnader og budsjett' },
        { method: 'GET', path: '/project/{id}/hourly-rates', description: 'Timepris og timeforbruk per prosjekt' },
        { method: 'GET', path: '/order', description: 'Ordrer knyttet til prosjekt' },
      ],
      exampleLabel: 'Eksempel – GET /project (prosjektkostnader)',
      exampleCode: `GET https://api.tripletex.no/v2/project
Authorization: Bearer {API_TOKEN}

Query params:
  isInternal=false
  count=50

// Response
{
  "values": [
    {
      "id": 3201,
      "name": "Lagerautomatisering 2026",
      "budget": 4500000,
      "invoicedAmount": 1200000,
      "hourlyRate": 1450,
      "hoursWorked": 847,
      "costToDate": 1228150,
      "budgetStatus": "ON_TRACK"
    }
  ]
}`,
    },
  },
}

function getIntegrationMeta(id: string): IntegrationMeta {
  return INTEGRATION_META[id] ?? { name: id, icon: '🔌', tagline: '' }
}

// ── Fallback data ──────────────────────────────────────────────────────────
const FALLBACK_MONTHLY: MonthlyPoint[] = [
  { month: '2024-01', inntekter: 11200000, kostnader: 8100000 },
  { month: '2024-02', inntekter: 10800000, kostnader: 7900000 },
  { month: '2024-03', inntekter: 12400000, kostnader: 8600000 },
  { month: '2024-04', inntekter: 13100000, kostnader: 9200000 },
  { month: '2024-05', inntekter: 14200000, kostnader: 9800000 },
  { month: '2024-06', inntekter: 13700000, kostnader: 9500000 },
  { month: '2024-07', inntekter: 12900000, kostnader: 9100000 },
  { month: '2024-08', inntekter: 13400000, kostnader: 9300000 },
  { month: '2024-09', inntekter: 14800000, kostnader: 10200000 },
  { month: '2024-10', inntekter: 15100000, kostnader: 10600000 },
  { month: '2024-11', inntekter: 14600000, kostnader: 10100000 },
  { month: '2024-12', inntekter: 16200000, kostnader: 11300000 },
  { month: '2025-01', inntekter: 12100000, kostnader: 8400000 },
  { month: '2025-02', inntekter: 11600000, kostnader: 8100000 },
  { month: '2025-03', inntekter: 13200000, kostnader: 9100000 },
  { month: '2025-04', inntekter: 14000000, kostnader: 9600000 },
  { month: '2025-05', inntekter: 15300000, kostnader: 10500000 },
  { month: '2025-06', inntekter: 14700000, kostnader: 10100000 },
  { month: '2025-07', inntekter: 13800000, kostnader: 9500000 },
  { month: '2025-08', inntekter: 14400000, kostnader: 9900000 },
  { month: '2025-09', inntekter: 15900000, kostnader: 10900000 },
  { month: '2025-10', inntekter: 16300000, kostnader: 11200000 },
  { month: '2025-11', inntekter: 15700000, kostnader: 10800000 },
  { month: '2025-12', inntekter: 17400000, kostnader: 12100000 },
  { month: '2026-01', inntekter: 13200000, kostnader: 9100000 },
  { month: '2026-02', inntekter: 12800000, kostnader: 8900000 },
  { month: '2026-03', inntekter: 9400000, kostnader: 6500000 },
]

const FALLBACK_INTEGRATIONS: Integration[] = [
  { id: 'woocommerce', direction: 'inbound', category: 'auto' },
  { id: 'stripe', direction: 'inbound', category: 'auto' },
  { id: 'slack', direction: 'outbound', category: 'docs' },
  { id: 'sap', direction: 'outbound', category: 'escalated' },
]

// ── Helpers ────────────────────────────────────────────────────────────────
function fmtM(val: number) {
  return 'kr ' + (val / 1_000_000).toFixed(1).replace('.', ',') + ' M'
}
function fmtK(val: number) {
  return (val / 1000).toFixed(0) + 'k'
}

function categoryBadge(category: string) {
  if (category === 'auto') return { label: 'Aktiv', className: 'bg-green-100 text-green-700' }
  if (category === 'docs') return { label: 'Docs klar', className: 'bg-blue-100 text-blue-700' }
  return { label: 'Under oppsett', className: 'bg-amber-100 text-amber-700' }
}

// ── Sidebar ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { icon: '★',  label: 'Favoritter',              color: 'text-yellow-400', view: null },
  { icon: '⌂',  label: 'Hjem',                    color: 'text-primary',    view: 'home' as ViewType },
  { icon: '🔗', label: 'Integrasjoner',            color: 'text-teal-500',   view: 'integrations' as ViewType },
  { icon: '⏱',  label: 'Timeliste',               color: 'text-cyan-500',   view: null },
  { icon: '✈',  label: 'Reiser og utlegg',        color: 'text-sky-500',    view: null },
  { icon: '📋', label: 'Bilag',                    color: 'text-orange-400', view: null, badge: 'Bulk' },
  { icon: '🏦', label: 'Cash Management',          color: 'text-emerald-500',view: null },
  { icon: '📊', label: 'Regnskap',                 color: 'text-indigo-500', view: null },
  { icon: '📈', label: 'Rapporter',                color: 'text-violet-500', view: null },
  { icon: '📁', label: 'Prosjekt',                 color: 'text-amber-500',  view: null },
  { icon: '🧾', label: 'Faktura',                  color: 'text-rose-500',   view: null },
  { icon: '👥', label: 'Klienter',                 color: 'text-teal-500',   view: null },
  { icon: '📅', label: 'IFRS / Skatt',             color: 'text-lime-600',   view: null },
  { icon: '💰', label: 'Lønn',                     color: 'text-green-500',  view: null },
  { icon: '✅', label: 'Oppgave',                  color: 'text-blue-400',   view: null },
  { icon: '📦', label: 'Produkt',                  color: 'text-orange-500', view: null },
  { icon: '📄', label: 'Dokument',                 color: 'text-gray-400',   view: null },
  { icon: '🏢', label: 'Konsern (Multi-entity)',   color: 'text-primary',    view: null },
]

function Sidebar({ currentView, onNavigate }: {
  currentView: ViewType
  onNavigate: (v: ViewType) => void
}) {
  return (
    <aside className="fixed top-0 left-0 h-full w-44 bg-white border-r border-gray-100 flex flex-col z-20 overflow-y-auto scrollbar-hide">
      <div className="h-12 flex items-center px-4 border-b border-gray-100 shrink-0">
        <svg width="100" height="22" viewBox="0 0 200 44" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="36" height="36" rx="6" y="4" fill="#1c44ff"/>
          <text x="8" y="28" fontFamily="Rubik,sans-serif" fontSize="22" fontWeight="800" fill="white">T</text>
          <text x="46" y="29" fontFamily="Rubik,sans-serif" fontSize="18" fontWeight="700" fill="#1a1a2e">tripletex</text>
        </svg>
      </div>
      <nav className="flex-1 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive = item.view !== null && item.view === currentView
          return (
            <button
              key={item.label}
              onClick={() => item.view && onNavigate(item.view)}
              className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-xs font-medium transition-colors rounded-none
                ${isActive
                  ? 'bg-secondary text-primary border-r-2 border-primary'
                  : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
              <span className={`text-base leading-none shrink-0 ${item.color}`}>{item.icon}</span>
              <span className="truncate leading-tight">{item.label}</span>
              {item.badge && (
                <span className="ml-auto shrink-0 bg-primary text-white text-[9px] font-bold px-1 py-0.5 rounded">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

// ── TopBar ─────────────────────────────────────────────────────────────────
function TopBar({ bedriftsnavn }: { bedriftsnavn: string }) {
  const initials = bedriftsnavn.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return (
    <header
      className="fixed top-0 left-44 right-0 h-12 border-b border-[#b8d8d8] flex items-center px-4 gap-3 z-10"
      style={{ backgroundColor: '#d4ebeb' }}
    >
      <div className="flex items-center gap-2 bg-secondary rounded px-2.5 py-1 shrink-0">
        <span className="bg-primary text-white text-[11px] font-bold w-6 h-6 rounded flex items-center justify-center leading-none">
          {initials}
        </span>
        <span className="text-xs font-semibold text-anthracite">{bedriftsnavn}</span>
      </div>
      <div className="flex-1 max-w-xl">
        <div className="flex items-center gap-2 bg-white/60 border border-[#b8d8d8] rounded px-3 h-8">
          <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Søk i Tripletex..." className="bg-transparent text-xs text-gray-500 outline-none w-full placeholder-gray-400" />
          <span className="text-[10px] text-gray-400 font-mono shrink-0">⌘K</span>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button className="w-8 h-8 flex items-center justify-center rounded hover:bg-white/40 text-gray-600 relative">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-rose-500 rounded-full" />
        </button>
        <button className="w-8 h-8 flex items-center justify-center rounded hover:bg-white/40 text-gray-600">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center ml-1">
          <span className="text-white text-[10px] font-bold">{initials}</span>
        </div>
      </div>
    </header>
  )
}

// ── Welcome Popover ────────────────────────────────────────────────────────
function WelcomePopover({ integrations, onClose, onGoToIntegrations }: {
  integrations: Integration[]
  onClose: () => void
  onGoToIntegrations: () => void
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 80)
    return () => clearTimeout(t)
  }, [])

  const auto = integrations.filter((i) => i.category === 'auto')
  const docs = integrations.filter((i) => i.category === 'docs')
  const escalated = integrations.filter((i) => i.category === 'escalated')

  const handleClose = () => {
    setVisible(false)
    setTimeout(onClose, 320)
  }
  const handleGoTo = () => {
    setVisible(false)
    setTimeout(onGoToIntegrations, 320)
  }

  return (
    <div className="fixed inset-0 z-30 flex">
      {/* Backdrop */}
      <div
        className="flex-1 transition-opacity duration-300"
        style={{ backgroundColor: visible ? 'rgba(0,0,0,0.18)' : 'transparent' }}
        onClick={handleClose}
      />
      {/* Panel */}
      <div
        className="w-[390px] bg-white h-full shadow-2xl flex flex-col transition-transform duration-300 ease-out"
        style={{ transform: visible ? 'translateX(0)' : 'translateX(100%)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-lg">✅</div>
            <div>
              <h2 className="text-sm font-bold text-anthracite">Onboarding fullført!</h2>
              <p className="text-[11px] text-gray-400 mt-0.5">Her er en oppsummering av hva som er satt opp</p>
            </div>
          </div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Active */}
          {auto.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                Aktive integrasjoner
              </p>
              <div className="space-y-2">
                {auto.map((intg) => {
                  const meta = getIntegrationMeta(intg.id)
                  return (
                    <div key={intg.id} className="flex items-center gap-3 bg-green-50 rounded-md px-3 py-2.5">
                      <span className="text-xl leading-none">{meta.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-anthracite">{meta.name}</p>
                        <p className="text-[10px] text-gray-500 leading-snug truncate">{meta.tagline}</p>
                      </div>
                      <span className="shrink-0 text-[10px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Live</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Docs */}
          {docs.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                API-dokumentasjon generert
              </p>
              <div className="space-y-2">
                {docs.map((intg) => {
                  const meta = getIntegrationMeta(intg.id)
                  return (
                    <div key={intg.id} className="flex items-center gap-3 bg-blue-50 rounded-md px-3 py-2.5">
                      <span className="text-xl leading-none">{meta.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-anthracite">{meta.name}</p>
                        <p className="text-[10px] text-gray-500 leading-snug truncate">{meta.tagline}</p>
                      </div>
                      <span className="shrink-0 text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">Docs klar</span>
                    </div>
                  )
                })}
              </div>
              <p className="text-[11px] text-gray-400 mt-2 leading-snug">
                Se integrasjonssiden for full API-dokumentasjon og oppsettsteg.
              </p>
            </div>
          )}

          {/* Escalated */}
          {escalated.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                Behandles av konsulent
              </p>
              <div className="space-y-2">
                {escalated.map((intg) => {
                  const meta = getIntegrationMeta(intg.id)
                  return (
                    <div key={intg.id} className="flex items-center gap-3 bg-amber-50 rounded-md px-3 py-2.5">
                      <span className="text-xl leading-none">{meta.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-anthracite">{meta.name}</p>
                        <p className="text-[10px] text-gray-500 leading-snug truncate">{meta.tagline}</p>
                      </div>
                      <span className="shrink-0 text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Pågår</span>
                    </div>
                  )
                })}
              </div>
              <p className="text-[11px] text-gray-400 mt-2 leading-snug">
                Tripletex-konsulenten din tar kontakt innen 1 virkedag for å fullføre oppsettet.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex flex-col gap-2">
          <button
            onClick={handleGoTo}
            className="w-full bg-primary hover:bg-primary-hover text-white text-sm font-semibold py-2.5 rounded-md transition-colors"
          >
            Se full integrasjonsoversikt
          </button>
          <button
            onClick={handleClose}
            className="w-full text-gray-400 hover:text-gray-600 text-sm py-2 transition-colors"
          >
            Lukk
          </button>
        </div>
      </div>
    </div>
  )
}

// ── API Doc card (expandable) ──────────────────────────────────────────────
function ApiDocCard({ intg }: { intg: Integration }) {
  const [open, setOpen] = useState(false)
  const meta = getIntegrationMeta(intg.id)
  const doc = meta.apiDoc
  if (!doc) return null

  const methodColors: Record<string, string> = {
    GET: 'bg-green-100 text-green-700',
    POST: 'bg-blue-100 text-blue-700',
    PUT: 'bg-amber-100 text-amber-700',
  }

  return (
    <div className="bg-white border border-gray-100 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <span className="text-2xl leading-none shrink-0">{meta.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-sm font-semibold text-anthracite">{meta.name}</p>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
              {doc.type === 'webhook' ? 'Webhook' : 'REST API'}
            </span>
            <span className="text-[10px] text-gray-400">
              {intg.direction === 'inbound' ? '→ Tripletex' : 'Tripletex →'}
            </span>
          </div>
          <p className="text-xs text-gray-500 truncate">{meta.tagline}</p>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-gray-100 px-5 py-5 space-y-5 bg-gray-50">
          {/* Summary */}
          <div className="bg-white rounded-md border border-gray-100 px-4 py-3">
            <p className="text-xs text-gray-600 leading-relaxed">{doc.summary}</p>
          </div>

          {/* Auth + Base URL */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-md border border-gray-100 px-4 py-3">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Autentisering</p>
              <p className="text-xs font-mono text-anthracite">{doc.authMethod}</p>
            </div>
            {doc.baseUrl && (
              <div className="bg-white rounded-md border border-gray-100 px-4 py-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Base URL</p>
                <p className="text-xs font-mono text-primary break-all">{doc.baseUrl}</p>
              </div>
            )}
          </div>

          {/* Setup steps */}
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Oppsettsteg</p>
            <ol className="space-y-1.5">
              {doc.setupSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs text-gray-600">
                  <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {/* Endpoints */}
          {doc.endpoints && doc.endpoints.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Endepunkter</p>
              <div className="space-y-1.5">
                {doc.endpoints.map((ep) => (
                  <div key={ep.path} className="flex items-center gap-2.5 bg-white rounded border border-gray-100 px-3 py-2">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0 ${methodColors[ep.method] ?? 'bg-gray-100 text-gray-600'}`}>
                      {ep.method}
                    </span>
                    <code className="text-xs text-primary font-mono flex-1">{ep.path}</code>
                    <span className="text-[11px] text-gray-400 shrink-0 text-right max-w-[200px] leading-tight">{ep.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Code example */}
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">{doc.exampleLabel}</p>
            <div className="relative bg-[#1a1a2e] rounded-md overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
                <span className="text-[10px] text-gray-400 font-mono">Eksempel</span>
                <button
                  onClick={() => navigator.clipboard.writeText(doc.exampleCode)}
                  className="text-[10px] text-gray-400 hover:text-white transition-colors flex items-center gap-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Kopier
                </button>
              </div>
              <pre className="text-xs text-gray-200 font-mono p-4 overflow-x-auto leading-relaxed whitespace-pre">
                {doc.exampleCode}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Integrations Page ──────────────────────────────────────────────────────
function IntegrationsPage({ integrations, onNavigateHome }: {
  integrations: Integration[]
  onNavigateHome: () => void
}) {
  const auto = integrations.filter((i) => i.category === 'auto')
  const docs = integrations.filter((i) => i.category === 'docs')
  const escalated = integrations.filter((i) => i.category === 'escalated')

  return (
    <div className="p-6 max-w-[900px]">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-4">
        <button onClick={onNavigateHome} className="hover:text-primary transition-colors">Hjem</button>
        <span>/</span>
        <span className="text-anthracite font-medium">Integrasjoner</span>
      </div>

      {/* Page header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-lg font-bold text-anthracite">Integrasjoner</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Oversikt over alle tilkoblede systemer, API-dokumentasjon og integrasjoner under oppsett.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="bg-green-100 text-green-700 font-semibold px-2.5 py-1 rounded-full">
            {auto.length} aktive
          </span>
          {docs.length > 0 && (
            <span className="bg-blue-100 text-blue-700 font-semibold px-2.5 py-1 rounded-full">
              {docs.length} docs klar
            </span>
          )}
          {escalated.length > 0 && (
            <span className="bg-amber-100 text-amber-700 font-semibold px-2.5 py-1 rounded-full">
              {escalated.length} under oppsett
            </span>
          )}
        </div>
      </div>

      {/* Section 1: Active */}
      {auto.length > 0 && (
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <h2 className="text-sm font-bold text-anthracite">Aktive integrasjoner</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {auto.map((intg) => {
              const meta = getIntegrationMeta(intg.id)
              return (
                <div key={intg.id} className="bg-white border border-gray-100 rounded-lg p-4 flex items-start gap-3">
                  <span className="text-2xl leading-none mt-0.5 shrink-0">{meta.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-anthracite">{meta.name}</p>
                      <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded-full">Live</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-snug">{meta.tagline}</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-[10px] text-green-600 font-medium">Aktiv integrasjon</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Section 2: API Docs */}
      {docs.length > 0 && (
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base leading-none">📄</span>
            <h2 className="text-sm font-bold text-anthracite">API-dokumentasjon</h2>
          </div>
          <p className="text-xs text-gray-400 mb-3 ml-6">
            Klikk på en integrasjon for å se oppsettveiledning, endepunkter og kodeeksempler.
          </p>
          <div className="space-y-2">
            {docs.map((intg) => (
              <ApiDocCard key={intg.id} intg={intg} />
            ))}
          </div>
        </section>
      )}

      {/* Section 3: Escalated */}
      {escalated.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base leading-none">⏳</span>
            <h2 className="text-sm font-bold text-anthracite">Behandles av konsulent</h2>
          </div>
          <div className="space-y-3">
            {escalated.map((intg) => {
              const meta = getIntegrationMeta(intg.id)
              return (
                <div key={intg.id} className="bg-white border border-gray-100 rounded-lg p-4 flex items-start gap-4">
                  <span className="text-2xl leading-none mt-0.5 shrink-0">{meta.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-anthracite">{meta.name}</p>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full">Pågår</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-snug mb-3">{meta.tagline}</p>
                    <div className="bg-amber-50 border border-amber-100 rounded-md px-3 py-2.5">
                      <p className="text-[11px] text-amber-800 font-medium mb-1">Neste steg</p>
                      <p className="text-[11px] text-amber-700 leading-snug">
                        Tripletex-konsulenten din tar kontakt innen 1 virkedag for å starte oppsett av denne integrasjonen.
                        Kompleksiteten krever tilpasninger på tvers av systemer.
                      </p>
                    </div>
                    {meta.apiDoc && (
                      <div className="mt-3">
                        <ApiDocCard intg={intg} />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

// ── Home page cards ────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, icon, color }: {
  label: string; value: string | number; sub?: string; icon: string; color: string
}) {
  return (
    <div className="bg-white rounded border border-gray-100 p-4 flex items-start gap-3">
      <div className={`w-9 h-9 rounded flex items-center justify-center text-lg shrink-0 ${color}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 leading-tight">{label}</p>
        <p className="text-2xl font-bold text-anthracite leading-tight mt-0.5">{value}</p>
        {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

const DONUT_DATA = [
  { name: 'Forfalte >30d', value: 4200000, color: '#ef4444' },
  { name: 'Forfalte 1–30d', value: 8700000, color: '#f97316' },
  { name: 'Ikke forfalt', value: 23400000, color: '#22c55e' },
  { name: 'Utestående ordrer', value: 11800000, color: '#a3a3a3' },
]

const CUSTOM_TOOLTIP = ({ active, payload }: { active?: boolean; payload?: { name: string; value: number }[] }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-gray-200 rounded shadow-sm px-3 py-2 text-xs">
        <p className="font-medium text-anthracite">{payload[0].name}</p>
        <p className="text-gray-600">{fmtM(payload[0].value)}</p>
      </div>
    )
  }
  return null
}

function FakturaoversiktCard() {
  const total = DONUT_DATA.reduce((s, d) => s + d.value, 0)
  return (
    <div className="bg-white rounded border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-anthracite">Fakturaoversikt</h3>
        <button className="text-[11px] text-primary hover:underline">Se alle</button>
      </div>
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <PieChart width={120} height={120}>
            <Pie data={DONUT_DATA} cx={55} cy={55} innerRadius={36} outerRadius={54} dataKey="value" strokeWidth={0}>
              {DONUT_DATA.map((entry, i) => <Cell key={i} fill={entry.color} />)}
            </Pie>
            <Tooltip content={<CUSTOM_TOOLTIP />} />
          </PieChart>
        </div>
        <div className="flex-1 space-y-1.5">
          {DONUT_DATA.map((d) => (
            <div key={d.name} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                <span className="text-[11px] text-gray-500 truncate">{d.name}</span>
              </div>
              <span className="text-[11px] font-medium text-anthracite shrink-0">{fmtM(d.value)}</span>
            </div>
          ))}
          <div className="pt-1 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-anthracite">Totalt</span>
            <span className="text-[11px] font-bold text-anthracite">{fmtM(total)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const LONN_DATA = [
  { name: 'Bruttolønn', value: 3240000 },
  { name: 'Arbeidsgiveravgift', value: 456840 },
  { name: 'Skattetrekk', value: 1134000 },
]

function LonnCard() {
  return (
    <div className="bg-white rounded border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-anthracite">Lønn</h3>
        <button className="text-[11px] text-primary hover:underline">Detaljer</button>
      </div>
      <p className="text-[11px] text-gray-400 mb-3">Ansatte i forrige lønnsutbetaling: <span className="font-semibold text-anthracite">312</span></p>
      <div className="space-y-1.5 mb-3">
        {LONN_DATA.map((d) => (
          <div key={d.name} className="flex items-center justify-between">
            <span className="text-[11px] text-gray-500">{d.name}</span>
            <span className="text-[11px] font-medium text-anthracite">{fmtM(d.value)}</span>
          </div>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={64}>
        <BarChart data={LONN_DATA} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" hide />
          <Bar dataKey="value" radius={[0, 3, 3, 0]}>
            {LONN_DATA.map((_, i) => <Cell key={i} fill={['#1c44ff', '#6b7280', '#94a3b8'][i]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const YEAR_OPTIONS = ['2024', '2025', '2026']

function InntekterKostnaderCard({ monthlyData }: { monthlyData: MonthlyPoint[] }) {
  const [year, setYear] = useState('2025')
  const filtered = monthlyData.filter((d) => d.month.startsWith(year))
  const chartData = filtered.map((d) => ({
    month: d.month.slice(5),
    Inntekter: d.inntekter,
    Kostnader: d.kostnader,
  }))
  return (
    <div className="bg-white rounded border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-anthracite">Inntekter og kostnader</h3>
        <div className="flex items-center gap-2">
          <div className="flex rounded overflow-hidden border border-gray-200">
            {YEAR_OPTIONS.map((y) => (
              <button key={y} onClick={() => setYear(y)}
                className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${year === y ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-50'}`}
              >{y}</button>
            ))}
          </div>
          <button className="text-[11px] text-primary hover:underline whitespace-nowrap">Se detaljert rapport</button>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={fmtK} width={42} />
          <Tooltip formatter={(v: number) => fmtM(v)} contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line type="monotone" dataKey="Inntekter" stroke="#1c44ff" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="Kostnader" stroke="#f59e0b" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

const SUBSIDIARIES = [
  { name: 'Felleskjøpet Agri AS', orgnr: '920 628 943' },
  { name: 'FK Rogaland og Agder AS', orgnr: '915 442 807' },
  { name: 'FK Distribusjon AS', orgnr: '931 174 629' },
]

function KonsernCard() {
  const [active, setActive] = useState(0)
  return (
    <div className="bg-white rounded border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-anthracite">Konsern (Multi-entity)</h3>
        <span className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded font-medium">Konsolidert</span>
      </div>
      <div className="space-y-1.5">
        {SUBSIDIARIES.map((s, i) => (
          <button key={s.name} onClick={() => setActive(i)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-left transition-colors ${active === i ? 'bg-secondary' : 'hover:bg-gray-50'}`}
          >
            <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-medium truncate ${active === i ? 'text-primary' : 'text-anthracite'}`}>{s.name}</p>
              <p className="text-[10px] text-gray-400">{s.orgnr}</p>
            </div>
            <span className="text-[10px] text-green-600 font-medium shrink-0">✓</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function IntegrasjonerCard({ integrations, onGoToIntegrations }: {
  integrations: Integration[]
  onGoToIntegrations: () => void
}) {
  return (
    <div className="bg-white rounded border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-anthracite">Integrasjoner</h3>
        <button onClick={onGoToIntegrations} className="text-[11px] text-primary hover:underline">Administrer</button>
      </div>
      <div className="space-y-2">
        {integrations.map((intg) => {
          const badge = categoryBadge(intg.category)
          const meta = getIntegrationMeta(intg.id)
          return (
            <div key={intg.id} className="flex items-center gap-2.5">
              <span className="text-lg leading-none w-7 text-center shrink-0">{meta.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-anthracite">{meta.name}</p>
                <p className="text-[10px] text-gray-400">
                  {intg.direction === 'inbound' ? 'Inngående → Tripletex' : 'Utgående fra Tripletex'}
                </p>
              </div>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${badge.className}`}>
                {badge.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function FristerCard() {
  return (
    <div className="bg-white rounded border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-anthracite">Frister</h3>
        <button className="text-[11px] text-primary hover:underline">Kalender</button>
      </div>
      <div className="flex flex-col items-center justify-center py-4 gap-1">
        <svg className="w-8 h-8 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-xs text-gray-400 text-center">Ingen frister de neste 10 dagene</p>
      </div>
    </div>
  )
}

function BulkBanner() {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div className="bg-primary/5 border border-primary/20 rounded p-3 flex items-center gap-3 mb-4">
      <span className="text-primary text-base">📋</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-anthracite">18 bilag venter på attestering</p>
        <p className="text-[11px] text-gray-500">Bruk massehåndtering for å effektivisere godkjenningen</p>
      </div>
      <button className="shrink-0 bg-primary text-white text-xs font-semibold px-3 py-1.5 rounded hover:bg-primary-hover transition-colors">
        Bulk attestering
      </button>
      <button onClick={() => setDismissed(true)} className="shrink-0 text-gray-400 hover:text-gray-600 ml-1">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

// ── Main Dashboard ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const [data, setData] = useState<OnboardingData | null>(null)
  const [currentView, setCurrentView] = useState<ViewType>('home')
  const [showPopover, setShowPopover] = useState(false)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('enterpriseOnboarding')
      if (raw) setData(JSON.parse(raw))
      const seen = sessionStorage.getItem('dashboardWelcomeSeen')
      if (!seen) setShowPopover(true)
    } catch {
      // ignore
    }
  }, [])

  const handleClosePopover = () => {
    setShowPopover(false)
    try { sessionStorage.setItem('dashboardWelcomeSeen', 'true') } catch { /* ignore */ }
  }

  const handleGoToIntegrations = () => {
    setCurrentView('integrations')
    handleClosePopover()
  }

  const bedriftsnavn = data?.bedriftsnavn || 'Felleskjøpet'
  const integrations = data?.selectedIntegrations?.length ? data.selectedIntegrations : FALLBACK_INTEGRATIONS
  const monthlyData: MonthlyPoint[] = data?.monthlyData?.length ? data.monthlyData : FALLBACK_MONTHLY
  const activeIntegrations = integrations.filter((i) => i.category === 'auto').length

  return (
    <div className="min-h-screen bg-app-bg">
      <Sidebar currentView={currentView} onNavigate={setCurrentView} />
      <TopBar bedriftsnavn={bedriftsnavn} />

      {showPopover && (
        <WelcomePopover
          integrations={integrations}
          onClose={handleClosePopover}
          onGoToIntegrations={handleGoToIntegrations}
        />
      )}

      <main className="ml-44 pt-12 min-h-screen">
        {currentView === 'integrations' ? (
          <IntegrationsPage
            integrations={integrations}
            onNavigateHome={() => setCurrentView('home')}
          />
        ) : (
          <div className="p-5 max-w-[1200px]">
            {/* Page header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-base font-bold text-anthracite">Hjem</h1>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Velkommen tilbake — {new Date().toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-1.5 border border-gray-200 bg-white text-xs font-medium text-gray-600 px-3 py-1.5 rounded hover:bg-gray-50 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Ny transaksjon
                </button>
                <button className="flex items-center gap-1.5 bg-primary text-white text-xs font-semibold px-3 py-1.5 rounded hover:bg-primary-hover transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Nytt bilag
                </button>
              </div>
            </div>

            <BulkBanner />

            {/* KPI grid */}
            <div className="grid grid-cols-4 gap-3 mb-4">
              <KpiCard label="Bilagsmottak" value={247} sub="siste 30 dager" icon="📋" color="bg-orange-50" />
              <KpiCard label="Til attestering" value={18} sub="venter på godkjenning" icon="⏳" color="bg-amber-50" />
              <KpiCard label="Automatisert (30d)" value="94 %" sub="AI-behandlet uten manuelt arbeid" icon="✨" color="bg-blue-50" />
              <KpiCard label="Aktive integrasjoner" value={activeIntegrations} sub="tilkoblede systemer" icon="🔌" color="bg-emerald-50" />
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <FakturaoversiktCard />
              <LonnCard />
            </div>

            {/* Row 3 */}
            <div className="mb-3">
              <InntekterKostnaderCard monthlyData={monthlyData} />
            </div>

            {/* Row 4 */}
            <div className="grid grid-cols-3 gap-3">
              <KonsernCard />
              <IntegrasjonerCard integrations={integrations} onGoToIntegrations={handleGoToIntegrations} />
              <FristerCard />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
