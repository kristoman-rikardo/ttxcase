import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Upload,
  Download,
  Building2,
  Settings2,
  FileUp,
  ClipboardList,
  Loader2,
  ShoppingCart,
  CreditCard,
  MessageSquare,
  Server,
  ShoppingBag,
  Users,
  Headphones,
  Package,
  BarChart2,
  Zap,
  Calendar,
  LayoutGrid,
} from 'lucide-react'

/* -------------------------------------------------------------------------
   Constants
------------------------------------------------------------------------- */

const ACCOUNTING_SYSTEMS = [
  'Visma Business',
  'PowerOffice Go',
  'Xledger',
  'SAP Business One',
  'Fiken',
  'Mamut',
  'Uni Economy',
  'Andre',
]

interface Integration {
  id: string
  name: string
  direction: 'inbound' | 'outbound'
  category: 'auto' | 'docs' | 'escalated'
  icon: React.ReactNode
  description: string
}

const INTEGRATIONS: Integration[] = [
  // ── Inngående (inn til Tripletex) ──────────────────────────────────────
  {
    id: 'woocommerce',
    name: 'WooCommerce',
    direction: 'inbound',
    category: 'auto',
    icon: <ShoppingCart size={18} className="text-purple-500" />,
    description: 'Ordrer, lagerstatus og kundeinformasjon pushes automatisk',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    direction: 'inbound',
    category: 'auto',
    icon: <CreditCard size={18} className="text-indigo-500" />,
    description: 'Betalinger, refusjoner og transaksjoner synkroniseres',
  },
  {
    id: 'shopify',
    name: 'Shopify',
    direction: 'inbound',
    category: 'docs',
    icon: <ShoppingBag size={18} className="text-green-600" />,
    description: 'Ordrer, returer og avgiftsberegninger fra nettbutikk',
  },
  {
    id: 'hubspot',
    name: 'HubSpot CRM',
    direction: 'inbound',
    category: 'docs',
    icon: <Users size={18} className="text-orange-500" />,
    description: 'Faktureringsgrunnlag og kontaktinfo ved deal-lukking',
  },
  {
    id: 'zendesk',
    name: 'Zendesk',
    direction: 'inbound',
    category: 'escalated',
    icon: <Headphones size={18} className="text-teal-500" />,
    description: 'Refusjoner og kreditnotaer initiert i kundeservice',
  },
  {
    id: 'amazon',
    name: 'Amazon Seller Central',
    direction: 'inbound',
    category: 'escalated',
    icon: <Package size={18} className="text-amber-600" />,
    description: 'Utbetalingsrapporter med salg, gebyrer og returer',
  },
  // ── Utgående (ut fra Tripletex) ────────────────────────────────────────
  {
    id: 'slack',
    name: 'Slack',
    direction: 'outbound',
    category: 'docs',
    icon: <MessageSquare size={18} className="text-green-500" />,
    description: 'Varsler og regnskapsrapporter sendes til relevante kanaler',
  },
  {
    id: 'sap',
    name: 'SAP ERP',
    direction: 'outbound',
    category: 'escalated',
    icon: <Server size={18} className="text-blue-600" />,
    description: 'ERP-data og forretningsprosesser integreres',
  },
  {
    id: 'powerbi',
    name: 'Power BI',
    direction: 'outbound',
    category: 'docs',
    icon: <BarChart2 size={18} className="text-yellow-500" />,
    description: 'Sanntids regnskapsdata, KPI-er og budsjett vs. regnskap',
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    direction: 'outbound',
    category: 'docs',
    icon: <Zap size={18} className="text-sky-500" />,
    description: 'Kundesaldo, fakturastatus og betalingshistorikk i CRM',
  },
  {
    id: 'planday',
    name: 'Planday',
    direction: 'outbound',
    category: 'docs',
    icon: <Calendar size={18} className="text-rose-500" />,
    description: 'Lønnskostnader og timeoversikter for bemanningsoptimering',
  },
  {
    id: 'asana',
    name: 'Asana',
    direction: 'outbound',
    category: 'docs',
    icon: <LayoutGrid size={18} className="text-pink-500" />,
    description: 'Prosjektkostnader og budsjettforbruk per prosjekt',
  },
]

const PROCESSING_STEPS = [
  'Analyserer regnskapsdata…',
  'Mapper kontoplan til Tripletex…',
  'Identifiserer integrasjoner…',
  'Setter opp automatiske integrasjoner…',
  'Genererer API-dokumentasjon for utgående integrasjoner…',
  'Klargjør dashboardet ditt…',
]

// Base duration (ms) each step stays "active" before completing, plus random variance
const STEP_TIMINGS = [
  { base: 3200, variance: 900 },  // Analyserer – AI-drevet
  { base: 3000, variance: 800 },  // Mapper kontoplan – AI-drevet
  { base: 2400, variance: 700 },  // Identifiserer – AI-drevet
  { base: 2600, variance: 600 },  // Setter opp integrasjoner
  { base: 4500, variance: 1200 }, // Genererer API-docs – tyngst AI-steg
  { base: 1800, variance: 500 },  // Klargjør dashboardet
]

// Eksempel regnskapsdata – norsk kontoplan 2023-01-05 til 2026-03-05
const SAMPLE_CSV = `Dato,Bilagsnr,Kontonr,Beskrivelse,Debet,Kredit
2023-01-05,B2023-0101,1500,Kundefordring Nortura SA,8200000,
2023-01-05,B2023-0101,3000,Salgsinntekt varer,,8200000
2023-01-08,B2023-0102,1500,Kundefordring NorgesGruppen,4900000,
2023-01-08,B2023-0102,3000,Salgsinntekt varer,,4900000
2023-01-12,B2023-0103,4300,Varekjøp korn og kraftfôr,4760000,
2023-01-12,B2023-0103,2400,Leverandørgjeld Yara International,,4760000
2023-01-15,B2023-0104,4300,Varekjøp gjødsel og plantevernmidler,2100000,
2023-01-15,B2023-0104,2400,Leverandørgjeld BASF Norway AS,,2100000
2023-01-20,B2023-0105,5000,Lønnskostnad januar 312 ansatte,3200000,
2023-01-20,B2023-0105,1900,Bank,,3200000
2023-01-22,B2023-0106,6300,Husleie kontorlokaler januar,450000,
2023-01-22,B2023-0106,1900,Bank,,450000
2023-01-28,B2023-0107,7700,Avskrivning driftsmateriell,195000,
2023-01-28,B2023-0107,1200,Akkumulert avskrivning,,195000
2023-02-05,B2023-0201,1500,Kundefordring TINE SA,7600000,
2023-02-05,B2023-0201,3000,Salgsinntekt varer,,7600000
2023-02-08,B2023-0202,1500,Kundefordring Grieg Seafood,4300000,
2023-02-08,B2023-0202,3000,Salgsinntekt varer,,4300000
2023-02-12,B2023-0203,4300,Varekjøp gjødsel og plantevernmidler,4410000,
2023-02-12,B2023-0203,2400,Leverandørgjeld BASF Norway AS,,4410000
2023-02-15,B2023-0204,4300,Varekjøp kraftfôr tilleggsprodukter,1900000,
2023-02-15,B2023-0204,2400,Leverandørgjeld Lantmännen,,1900000
2023-02-20,B2023-0205,5000,Lønnskostnad februar 312 ansatte,3200000,
2023-02-20,B2023-0205,1900,Bank,,3200000
2023-02-22,B2023-0206,6300,Husleie kontorlokaler februar,450000,
2023-02-22,B2023-0206,1900,Bank,,450000
2023-02-28,B2023-0207,7700,Avskrivning driftsmateriell,195000,
2023-02-28,B2023-0207,1200,Akkumulert avskrivning,,195000
2023-03-05,B2023-0301,1500,Kundefordring NorgesGruppen,9300000,
2023-03-05,B2023-0301,3000,Salgsinntekt varer,,9300000
2023-03-08,B2023-0302,1500,Kundefordring Nortura SA,5200000,
2023-03-08,B2023-0302,3000,Salgsinntekt varer,,5200000
2023-03-12,B2023-0303,4300,Varekjøp kraftfôr og såvare,5400000,
2023-03-12,B2023-0303,2400,Leverandørgjeld Lantmännen,,5400000
2023-03-15,B2023-0304,4300,Varekjøp korn tilleggsordre,2400000,
2023-03-15,B2023-0304,2400,Leverandørgjeld Yara International,,2400000
2023-03-20,B2023-0305,5000,Lønnskostnad mars 312 ansatte,3200000,
2023-03-20,B2023-0305,1900,Bank,,3200000
2023-03-22,B2023-0306,6300,Husleie kontorlokaler mars,450000,
2023-03-22,B2023-0306,1900,Bank,,450000
2023-03-28,B2023-0307,7700,Avskrivning driftsmateriell,195000,
2023-03-28,B2023-0307,1200,Akkumulert avskrivning,,195000
2023-04-05,B2023-0401,1500,Kundefordring Grieg Seafood,10100000,
2023-04-05,B2023-0401,3000,Salgsinntekt varer,,10100000
2023-04-08,B2023-0402,1500,Kundefordring TINE SA,5700000,
2023-04-08,B2023-0402,3000,Salgsinntekt varer,,5700000
2023-04-12,B2023-0403,4300,Varekjøp fôr og tilskuddsstoff,5860000,
2023-04-12,B2023-0403,2400,Leverandørgjeld Cargill AS,,5860000
2023-04-15,B2023-0404,4300,Varekjøp gjødsel tilleggsordre,2600000,
2023-04-15,B2023-0404,2400,Leverandørgjeld BASF Norway AS,,2600000
2023-04-20,B2023-0405,5000,Lønnskostnad april 312 ansatte,3200000,
2023-04-20,B2023-0405,1900,Bank,,3200000
2023-04-22,B2023-0406,6300,Husleie kontorlokaler april,450000,
2023-04-22,B2023-0406,1900,Bank,,450000
2023-04-28,B2023-0407,7700,Avskrivning driftsmateriell,195000,
2023-04-28,B2023-0407,1200,Akkumulert avskrivning,,195000
2023-05-05,B2023-0501,1500,Kundefordring Nortura SA,11800000,
2023-05-05,B2023-0501,3000,Salgsinntekt varer,,11800000
2023-05-08,B2023-0502,1500,Kundefordring NorgesGruppen,6600000,
2023-05-08,B2023-0502,3000,Salgsinntekt varer,,6600000
2023-05-12,B2023-0503,4300,Varekjøp korn og kraftfôr,6850000,
2023-05-12,B2023-0503,2400,Leverandørgjeld Yara International,,6850000
2023-05-15,B2023-0504,4300,Varekjøp såvarer sesong,3000000,
2023-05-15,B2023-0504,2400,Leverandørgjeld Lantmännen,,3000000
2023-05-20,B2023-0505,5000,Lønnskostnad mai 312 ansatte,3200000,
2023-05-20,B2023-0505,1900,Bank,,3200000
2023-05-22,B2023-0506,6300,Husleie kontorlokaler mai,450000,
2023-05-22,B2023-0506,1900,Bank,,450000
2023-05-28,B2023-0507,7700,Avskrivning driftsmateriell,195000,
2023-05-28,B2023-0507,1200,Akkumulert avskrivning,,195000
2023-06-05,B2023-0601,1500,Kundefordring TINE SA,13400000,
2023-06-05,B2023-0601,3000,Salgsinntekt varer,,13400000
2023-06-08,B2023-0602,1500,Kundefordring Grieg Seafood,7500000,
2023-06-08,B2023-0602,3000,Salgsinntekt varer,,7500000
2023-06-12,B2023-0603,4300,Varekjøp gjødsel og plantevernmidler,7770000,
2023-06-12,B2023-0603,2400,Leverandørgjeld BASF Norway AS,,7770000
2023-06-15,B2023-0604,4300,Varekjøp fôr tillegg,3400000,
2023-06-15,B2023-0604,2400,Leverandørgjeld Cargill AS,,3400000
2023-06-20,B2023-0605,5000,Lønnskostnad juni 312 ansatte,3200000,
2023-06-20,B2023-0605,1900,Bank,,3200000
2023-06-22,B2023-0606,6300,Husleie kontorlokaler juni,450000,
2023-06-22,B2023-0606,1900,Bank,,450000
2023-06-28,B2023-0607,7700,Avskrivning driftsmateriell,195000,
2023-06-28,B2023-0607,1200,Akkumulert avskrivning,,195000
2023-07-05,B2023-0701,1500,Kundefordring NorgesGruppen,12900000,
2023-07-05,B2023-0701,3000,Salgsinntekt varer,,12900000
2023-07-08,B2023-0702,1500,Kundefordring Nortura SA,7200000,
2023-07-08,B2023-0702,3000,Salgsinntekt varer,,7200000
2023-07-12,B2023-0703,4300,Varekjøp kraftfôr og såvare,7480000,
2023-07-12,B2023-0703,2400,Leverandørgjeld Lantmännen,,7480000
2023-07-15,B2023-0704,4300,Varekjøp korn tilleggsordre,3300000,
2023-07-15,B2023-0704,2400,Leverandørgjeld Yara International,,3300000
2023-07-20,B2023-0705,5000,Lønnskostnad juli 312 ansatte,3200000,
2023-07-20,B2023-0705,1900,Bank,,3200000
2023-07-22,B2023-0706,6300,Husleie kontorlokaler juli,450000,
2023-07-22,B2023-0706,1900,Bank,,450000
2023-07-28,B2023-0707,7700,Avskrivning driftsmateriell,195000,
2023-07-28,B2023-0707,1200,Akkumulert avskrivning,,195000
2023-08-05,B2023-0801,1500,Kundefordring Grieg Seafood,14100000,
2023-08-05,B2023-0801,3000,Salgsinntekt varer,,14100000
2023-08-08,B2023-0802,1500,Kundefordring TINE SA,7900000,
2023-08-08,B2023-0802,3000,Salgsinntekt varer,,7900000
2023-08-12,B2023-0803,4300,Varekjøp fôr og tilskuddsstoff,8180000,
2023-08-12,B2023-0803,2400,Leverandørgjeld Cargill AS,,8180000
2023-08-15,B2023-0804,4300,Varekjøp gjødsel sesongkjøp,3600000,
2023-08-15,B2023-0804,2400,Leverandørgjeld BASF Norway AS,,3600000
2023-08-20,B2023-0805,5000,Lønnskostnad august 312 ansatte,3200000,
2023-08-20,B2023-0805,1900,Bank,,3200000
2023-08-22,B2023-0806,6300,Husleie kontorlokaler august,450000,
2023-08-22,B2023-0806,1900,Bank,,450000
2023-08-28,B2023-0807,7700,Avskrivning driftsmateriell,195000,
2023-08-28,B2023-0807,1200,Akkumulert avskrivning,,195000
2023-09-05,B2023-0901,1500,Kundefordring Nortura SA,14800000,
2023-09-05,B2023-0901,3000,Salgsinntekt varer,,14800000
2023-09-08,B2023-0902,1500,Kundefordring NorgesGruppen,8300000,
2023-09-08,B2023-0902,3000,Salgsinntekt varer,,8300000
2023-09-12,B2023-0903,4300,Varekjøp korn og kraftfôr,8580000,
2023-09-12,B2023-0903,2400,Leverandørgjeld Yara International,,8580000
2023-09-15,B2023-0904,4300,Varekjøp kraftfôr tillegg,3800000,
2023-09-15,B2023-0904,2400,Leverandørgjeld Lantmännen,,3800000
2023-09-20,B2023-0905,5000,Lønnskostnad september 312 ansatte,3200000,
2023-09-20,B2023-0905,1900,Bank,,3200000
2023-09-22,B2023-0906,6300,Husleie kontorlokaler september,450000,
2023-09-22,B2023-0906,1900,Bank,,450000
2023-09-28,B2023-0907,7700,Avskrivning driftsmateriell,195000,
2023-09-28,B2023-0907,1200,Akkumulert avskrivning,,195000
2023-10-05,B2023-1001,1500,Kundefordring TINE SA,13300000,
2023-10-05,B2023-1001,3000,Salgsinntekt varer,,13300000
2023-10-08,B2023-1002,1500,Kundefordring Grieg Seafood,7500000,
2023-10-08,B2023-1002,3000,Salgsinntekt varer,,7500000
2023-10-12,B2023-1003,4300,Varekjøp gjødsel og plantevernmidler,7720000,
2023-10-12,B2023-1003,2400,Leverandørgjeld BASF Norway AS,,7720000
2023-10-15,B2023-1004,4300,Varekjøp såvarer høst,3400000,
2023-10-15,B2023-1004,2400,Leverandørgjeld Cargill AS,,3400000
2023-10-20,B2023-1005,5000,Lønnskostnad oktober 312 ansatte,3200000,
2023-10-20,B2023-1005,1900,Bank,,3200000
2023-10-22,B2023-1006,6300,Husleie kontorlokaler oktober,450000,
2023-10-22,B2023-1006,1900,Bank,,450000
2023-10-28,B2023-1007,7700,Avskrivning driftsmateriell,195000,
2023-10-28,B2023-1007,1200,Akkumulert avskrivning,,195000
2023-11-05,B2023-1101,1500,Kundefordring NorgesGruppen,11600000,
2023-11-05,B2023-1101,3000,Salgsinntekt varer,,11600000
2023-11-08,B2023-1102,1500,Kundefordring Nortura SA,6500000,
2023-11-08,B2023-1102,3000,Salgsinntekt varer,,6500000
2023-11-12,B2023-1103,4300,Varekjøp kraftfôr og såvare,6730000,
2023-11-12,B2023-1103,2400,Leverandørgjeld Lantmännen,,6730000
2023-11-15,B2023-1104,4300,Varekjøp korn tilleggsordre,2900000,
2023-11-15,B2023-1104,2400,Leverandørgjeld Yara International,,2900000
2023-11-20,B2023-1105,5000,Lønnskostnad november 312 ansatte,3200000,
2023-11-20,B2023-1105,1900,Bank,,3200000
2023-11-22,B2023-1106,6300,Husleie kontorlokaler november,450000,
2023-11-22,B2023-1106,1900,Bank,,450000
2023-11-28,B2023-1107,7700,Avskrivning driftsmateriell,195000,
2023-11-28,B2023-1107,1200,Akkumulert avskrivning,,195000
2023-12-05,B2023-1201,1500,Kundefordring Grieg Seafood,10200000,
2023-12-05,B2023-1201,3000,Salgsinntekt varer,,10200000
2023-12-08,B2023-1202,1500,Kundefordring TINE SA,5700000,
2023-12-08,B2023-1202,3000,Salgsinntekt varer,,5700000
2023-12-12,B2023-1203,4300,Varekjøp fôr og tilskuddsstoff,5920000,
2023-12-12,B2023-1203,2400,Leverandørgjeld Cargill AS,,5920000
2023-12-15,B2023-1204,4300,Varekjøp gjødsel årsavslutning,2600000,
2023-12-15,B2023-1204,2400,Leverandørgjeld BASF Norway AS,,2600000
2023-12-20,B2023-1205,5000,Lønnskostnad desember 312 ansatte,3200000,
2023-12-20,B2023-1205,1900,Bank,,3200000
2023-12-22,B2023-1206,6300,Husleie kontorlokaler desember,450000,
2023-12-22,B2023-1206,1900,Bank,,450000
2023-12-28,B2023-1207,7700,Avskrivning driftsmateriell årsavslutning,195000,
2023-12-28,B2023-1207,1200,Akkumulert avskrivning,,195000
2024-01-05,B2024-0101,1500,Kundefordring Nortura SA,8690000,
2024-01-05,B2024-0101,3000,Salgsinntekt varer,,8690000
2024-01-08,B2024-0102,1500,Kundefordring NorgesGruppen,4900000,
2024-01-08,B2024-0102,3000,Salgsinntekt varer,,4900000
2024-01-12,B2024-0103,4300,Varekjøp korn og kraftfôr,5050000,
2024-01-12,B2024-0103,2400,Leverandørgjeld Yara International,,5050000
2024-01-15,B2024-0104,4300,Varekjøp gjødsel tilleggsordre,2200000,
2024-01-15,B2024-0104,2400,Leverandørgjeld BASF Norway AS,,2200000
2024-01-20,B2024-0105,5000,Lønnskostnad januar 318 ansatte,3300000,
2024-01-20,B2024-0105,1900,Bank,,3300000
2024-01-22,B2024-0106,6300,Husleie kontorlokaler januar,465000,
2024-01-22,B2024-0106,1900,Bank,,465000
2024-01-28,B2024-0107,7700,Avskrivning driftsmateriell,200000,
2024-01-28,B2024-0107,1200,Akkumulert avskrivning,,200000
2024-02-05,B2024-0201,1500,Kundefordring TINE SA,8060000,
2024-02-05,B2024-0201,3000,Salgsinntekt varer,,8060000
2024-02-08,B2024-0202,1500,Kundefordring Grieg Seafood,4500000,
2024-02-08,B2024-0202,3000,Salgsinntekt varer,,4500000
2024-02-12,B2024-0203,4300,Varekjøp gjødsel og plantevernmidler,4680000,
2024-02-12,B2024-0203,2400,Leverandørgjeld BASF Norway AS,,4680000
2024-02-15,B2024-0204,4300,Varekjøp kraftfôr tillegg,2000000,
2024-02-15,B2024-0204,2400,Leverandørgjeld Lantmännen,,2000000
2024-02-20,B2024-0205,5000,Lønnskostnad februar 318 ansatte,3300000,
2024-02-20,B2024-0205,1900,Bank,,3300000
2024-02-22,B2024-0206,6300,Husleie kontorlokaler februar,465000,
2024-02-22,B2024-0206,1900,Bank,,465000
2024-02-28,B2024-0207,7700,Avskrivning driftsmateriell,200000,
2024-02-28,B2024-0207,1200,Akkumulert avskrivning,,200000
2024-03-05,B2024-0301,1500,Kundefordring NorgesGruppen,9860000,
2024-03-05,B2024-0301,3000,Salgsinntekt varer,,9860000
2024-03-08,B2024-0302,1500,Kundefordring Nortura SA,5500000,
2024-03-08,B2024-0302,3000,Salgsinntekt varer,,5500000
2024-03-12,B2024-0303,4300,Varekjøp kraftfôr og såvare,5720000,
2024-03-12,B2024-0303,2400,Leverandørgjeld Lantmännen,,5720000
2024-03-15,B2024-0304,4300,Varekjøp korn tilleggsordre,2500000,
2024-03-15,B2024-0304,2400,Leverandørgjeld Yara International,,2500000
2024-03-20,B2024-0305,5000,Lønnskostnad mars 318 ansatte,3300000,
2024-03-20,B2024-0305,1900,Bank,,3300000
2024-03-22,B2024-0306,6300,Husleie kontorlokaler mars,465000,
2024-03-22,B2024-0306,1900,Bank,,465000
2024-03-28,B2024-0307,7700,Avskrivning driftsmateriell,200000,
2024-03-28,B2024-0307,1200,Akkumulert avskrivning,,200000
2024-04-05,B2024-0401,1500,Kundefordring Grieg Seafood,10710000,
2024-04-05,B2024-0401,3000,Salgsinntekt varer,,10710000
2024-04-08,B2024-0402,1500,Kundefordring TINE SA,6000000,
2024-04-08,B2024-0402,3000,Salgsinntekt varer,,6000000
2024-04-12,B2024-0403,4300,Varekjøp fôr og tilskuddsstoff,6210000,
2024-04-12,B2024-0403,2400,Leverandørgjeld Cargill AS,,6210000
2024-04-15,B2024-0404,4300,Varekjøp gjødsel tilleggsordre,2700000,
2024-04-15,B2024-0404,2400,Leverandørgjeld BASF Norway AS,,2700000
2024-04-20,B2024-0405,5000,Lønnskostnad april 318 ansatte,3300000,
2024-04-20,B2024-0405,1900,Bank,,3300000
2024-04-22,B2024-0406,6300,Husleie kontorlokaler april,465000,
2024-04-22,B2024-0406,1900,Bank,,465000
2024-04-28,B2024-0407,7700,Avskrivning driftsmateriell,200000,
2024-04-28,B2024-0407,1200,Akkumulert avskrivning,,200000
2024-05-05,B2024-0501,1500,Kundefordring Nortura SA,12510000,
2024-05-05,B2024-0501,3000,Salgsinntekt varer,,12510000
2024-05-08,B2024-0502,1500,Kundefordring NorgesGruppen,7000000,
2024-05-08,B2024-0502,3000,Salgsinntekt varer,,7000000
2024-05-12,B2024-0503,4300,Varekjøp korn og kraftfôr,7260000,
2024-05-12,B2024-0503,2400,Leverandørgjeld Yara International,,7260000
2024-05-15,B2024-0504,4300,Varekjøp såvarer sesong,3200000,
2024-05-15,B2024-0504,2400,Leverandørgjeld Lantmännen,,3200000
2024-05-20,B2024-0505,5000,Lønnskostnad mai 318 ansatte,3300000,
2024-05-20,B2024-0505,1900,Bank,,3300000
2024-05-22,B2024-0506,6300,Husleie kontorlokaler mai,465000,
2024-05-22,B2024-0506,1900,Bank,,465000
2024-05-28,B2024-0507,7700,Avskrivning driftsmateriell,200000,
2024-05-28,B2024-0507,1200,Akkumulert avskrivning,,200000
2024-06-05,B2024-0601,1500,Kundefordring TINE SA,14200000,
2024-06-05,B2024-0601,3000,Salgsinntekt varer,,14200000
2024-06-08,B2024-0602,1500,Kundefordring Grieg Seafood,7900000,
2024-06-08,B2024-0602,3000,Salgsinntekt varer,,7900000
2024-06-12,B2024-0603,4300,Varekjøp gjødsel og plantevernmidler,8240000,
2024-06-12,B2024-0603,2400,Leverandørgjeld BASF Norway AS,,8240000
2024-06-15,B2024-0604,4300,Varekjøp fôr tillegg,3600000,
2024-06-15,B2024-0604,2400,Leverandørgjeld Cargill AS,,3600000
2024-06-20,B2024-0605,5000,Lønnskostnad juni 318 ansatte,3300000,
2024-06-20,B2024-0605,1900,Bank,,3300000
2024-06-22,B2024-0606,6300,Husleie kontorlokaler juni,465000,
2024-06-22,B2024-0606,1900,Bank,,465000
2024-06-28,B2024-0607,7700,Avskrivning driftsmateriell,200000,
2024-06-28,B2024-0607,1200,Akkumulert avskrivning,,200000
2024-07-05,B2024-0701,1500,Kundefordring NorgesGruppen,13670000,
2024-07-05,B2024-0701,3000,Salgsinntekt varer,,13670000
2024-07-08,B2024-0702,1500,Kundefordring Nortura SA,7600000,
2024-07-08,B2024-0702,3000,Salgsinntekt varer,,7600000
2024-07-12,B2024-0703,4300,Varekjøp kraftfôr og såvare,7930000,
2024-07-12,B2024-0703,2400,Leverandørgjeld Lantmännen,,7930000
2024-07-15,B2024-0704,4300,Varekjøp korn tilleggsordre,3500000,
2024-07-15,B2024-0704,2400,Leverandørgjeld Yara International,,3500000
2024-07-20,B2024-0705,5000,Lønnskostnad juli 318 ansatte,3300000,
2024-07-20,B2024-0705,1900,Bank,,3300000
2024-07-22,B2024-0706,6300,Husleie kontorlokaler juli,465000,
2024-07-22,B2024-0706,1900,Bank,,465000
2024-07-28,B2024-0707,7700,Avskrivning driftsmateriell,200000,
2024-07-28,B2024-0707,1200,Akkumulert avskrivning,,200000
2024-08-05,B2024-0801,1500,Kundefordring Grieg Seafood,14950000,
2024-08-05,B2024-0801,3000,Salgsinntekt varer,,14950000
2024-08-08,B2024-0802,1500,Kundefordring TINE SA,8300000,
2024-08-08,B2024-0802,3000,Salgsinntekt varer,,8300000
2024-08-12,B2024-0803,4300,Varekjøp fôr og tilskuddsstoff,8670000,
2024-08-12,B2024-0803,2400,Leverandørgjeld Cargill AS,,8670000
2024-08-15,B2024-0804,4300,Varekjøp gjødsel sesongkjøp,3800000,
2024-08-15,B2024-0804,2400,Leverandørgjeld BASF Norway AS,,3800000
2024-08-20,B2024-0805,5000,Lønnskostnad august 318 ansatte,3300000,
2024-08-20,B2024-0805,1900,Bank,,3300000
2024-08-22,B2024-0806,6300,Husleie kontorlokaler august,465000,
2024-08-22,B2024-0806,1900,Bank,,465000
2024-08-28,B2024-0807,7700,Avskrivning driftsmateriell,200000,
2024-08-28,B2024-0807,1200,Akkumulert avskrivning,,200000
2024-09-05,B2024-0901,1500,Kundefordring Nortura SA,15690000,
2024-09-05,B2024-0901,3000,Salgsinntekt varer,,15690000
2024-09-08,B2024-0902,1500,Kundefordring NorgesGruppen,8700000,
2024-09-08,B2024-0902,3000,Salgsinntekt varer,,8700000
2024-09-12,B2024-0903,4300,Varekjøp korn og kraftfôr,9100000,
2024-09-12,B2024-0903,2400,Leverandørgjeld Yara International,,9100000
2024-09-15,B2024-0904,4300,Varekjøp kraftfôr tillegg,4000000,
2024-09-15,B2024-0904,2400,Leverandørgjeld Lantmännen,,4000000
2024-09-20,B2024-0905,5000,Lønnskostnad september 318 ansatte,3300000,
2024-09-20,B2024-0905,1900,Bank,,3300000
2024-09-22,B2024-0906,6300,Husleie kontorlokaler september,465000,
2024-09-22,B2024-0906,1900,Bank,,465000
2024-09-28,B2024-0907,7700,Avskrivning driftsmateriell,200000,
2024-09-28,B2024-0907,1200,Akkumulert avskrivning,,200000
2024-10-05,B2024-1001,1500,Kundefordring TINE SA,14100000,
2024-10-05,B2024-1001,3000,Salgsinntekt varer,,14100000
2024-10-08,B2024-1002,1500,Kundefordring Grieg Seafood,7900000,
2024-10-08,B2024-1002,3000,Salgsinntekt varer,,7900000
2024-10-12,B2024-1003,4300,Varekjøp gjødsel og plantevernmidler,8180000,
2024-10-12,B2024-1003,2400,Leverandørgjeld BASF Norway AS,,8180000
2024-10-15,B2024-1004,4300,Varekjøp såvarer høst,3600000,
2024-10-15,B2024-1004,2400,Leverandørgjeld Cargill AS,,3600000
2024-10-20,B2024-1005,5000,Lønnskostnad oktober 318 ansatte,3300000,
2024-10-20,B2024-1005,1900,Bank,,3300000
2024-10-22,B2024-1006,6300,Husleie kontorlokaler oktober,465000,
2024-10-22,B2024-1006,1900,Bank,,465000
2024-10-28,B2024-1007,7700,Avskrivning driftsmateriell,200000,
2024-10-28,B2024-1007,1200,Akkumulert avskrivning,,200000
2024-11-05,B2024-1101,1500,Kundefordring NorgesGruppen,12300000,
2024-11-05,B2024-1101,3000,Salgsinntekt varer,,12300000
2024-11-08,B2024-1102,1500,Kundefordring Nortura SA,6900000,
2024-11-08,B2024-1102,3000,Salgsinntekt varer,,6900000
2024-11-12,B2024-1103,4300,Varekjøp kraftfôr og såvare,7130000,
2024-11-12,B2024-1103,2400,Leverandørgjeld Lantmännen,,7130000
2024-11-15,B2024-1104,4300,Varekjøp korn tilleggsordre,3100000,
2024-11-15,B2024-1104,2400,Leverandørgjeld Yara International,,3100000
2024-11-20,B2024-1105,5000,Lønnskostnad november 318 ansatte,3300000,
2024-11-20,B2024-1105,1900,Bank,,3300000
2024-11-22,B2024-1106,6300,Husleie kontorlokaler november,465000,
2024-11-22,B2024-1106,1900,Bank,,465000
2024-11-28,B2024-1107,7700,Avskrivning driftsmateriell,200000,
2024-11-28,B2024-1107,1200,Akkumulert avskrivning,,200000
2024-12-05,B2024-1201,1500,Kundefordring Grieg Seafood,10810000,
2024-12-05,B2024-1201,3000,Salgsinntekt varer,,10810000
2024-12-08,B2024-1202,1500,Kundefordring TINE SA,6000000,
2024-12-08,B2024-1202,3000,Salgsinntekt varer,,6000000
2024-12-12,B2024-1203,4300,Varekjøp fôr og tilskuddsstoff,6270000,
2024-12-12,B2024-1203,2400,Leverandørgjeld Cargill AS,,6270000
2024-12-15,B2024-1204,4300,Varekjøp gjødsel årsavslutning,2700000,
2024-12-15,B2024-1204,2400,Leverandørgjeld BASF Norway AS,,2700000
2024-12-20,B2024-1205,5000,Lønnskostnad desember 318 ansatte,3300000,
2024-12-20,B2024-1205,1900,Bank,,3300000
2024-12-22,B2024-1206,6300,Husleie kontorlokaler desember,465000,
2024-12-22,B2024-1206,1900,Bank,,465000
2024-12-28,B2024-1207,7700,Avskrivning driftsmateriell årsavslutning,200000,
2024-12-28,B2024-1207,1200,Akkumulert avskrivning,,200000
2025-01-05,B2025-0101,1500,Kundefordring Nortura SA,9180000,
2025-01-05,B2025-0101,3000,Salgsinntekt varer,,9180000
2025-01-08,B2025-0102,1500,Kundefordring NorgesGruppen,5100000,
2025-01-08,B2025-0102,3000,Salgsinntekt varer,,5100000
2025-01-12,B2025-0103,4300,Varekjøp korn og kraftfôr,5330000,
2025-01-12,B2025-0103,2400,Leverandørgjeld Yara International,,5330000
2025-01-15,B2025-0104,4300,Varekjøp gjødsel tilleggsordre,2300000,
2025-01-15,B2025-0104,2400,Leverandørgjeld BASF Norway AS,,2300000
2025-01-20,B2025-0105,5000,Lønnskostnad januar 325 ansatte,3400000,
2025-01-20,B2025-0105,1900,Bank,,3400000
2025-01-22,B2025-0106,6300,Husleie kontorlokaler januar,480000,
2025-01-22,B2025-0106,1900,Bank,,480000
2025-01-28,B2025-0107,7700,Avskrivning driftsmateriell,210000,
2025-01-28,B2025-0107,1200,Akkumulert avskrivning,,210000
2025-02-05,B2025-0201,1500,Kundefordring TINE SA,8510000,
2025-02-05,B2025-0201,3000,Salgsinntekt varer,,8510000
2025-02-08,B2025-0202,1500,Kundefordring Grieg Seafood,4700000,
2025-02-08,B2025-0202,3000,Salgsinntekt varer,,4700000
2025-02-12,B2025-0203,4300,Varekjøp gjødsel og plantevernmidler,4940000,
2025-02-12,B2025-0203,2400,Leverandørgjeld BASF Norway AS,,4940000
2025-02-15,B2025-0204,4300,Varekjøp kraftfôr tillegg,2100000,
2025-02-15,B2025-0204,2400,Leverandørgjeld Lantmännen,,2100000
2025-02-20,B2025-0205,5000,Lønnskostnad februar 325 ansatte,3400000,
2025-02-20,B2025-0205,1900,Bank,,3400000
2025-02-22,B2025-0206,6300,Husleie kontorlokaler februar,480000,
2025-02-22,B2025-0206,1900,Bank,,480000
2025-02-28,B2025-0207,7700,Avskrivning driftsmateriell,210000,
2025-02-28,B2025-0207,1200,Akkumulert avskrivning,,210000
2025-03-05,B2025-0301,1500,Kundefordring NorgesGruppen,10420000,
2025-03-05,B2025-0301,3000,Salgsinntekt varer,,10420000
2025-03-08,B2025-0302,1500,Kundefordring Nortura SA,5800000,
2025-03-08,B2025-0302,3000,Salgsinntekt varer,,5800000
2025-03-12,B2025-0303,4300,Varekjøp kraftfôr og såvare,6040000,
2025-03-12,B2025-0303,2400,Leverandørgjeld Lantmännen,,6040000
2025-03-15,B2025-0304,4300,Varekjøp korn tilleggsordre,2600000,
2025-03-15,B2025-0304,2400,Leverandørgjeld Yara International,,2600000
2025-03-20,B2025-0305,5000,Lønnskostnad mars 325 ansatte,3400000,
2025-03-20,B2025-0305,1900,Bank,,3400000
2025-03-22,B2025-0306,6300,Husleie kontorlokaler mars,480000,
2025-03-22,B2025-0306,1900,Bank,,480000
2025-03-28,B2025-0307,7700,Avskrivning driftsmateriell,210000,
2025-03-28,B2025-0307,1200,Akkumulert avskrivning,,210000
2025-04-05,B2025-0401,1500,Kundefordring Grieg Seafood,11310000,
2025-04-05,B2025-0401,3000,Salgsinntekt varer,,11310000
2025-04-08,B2025-0402,1500,Kundefordring TINE SA,6300000,
2025-04-08,B2025-0402,3000,Salgsinntekt varer,,6300000
2025-04-12,B2025-0403,4300,Varekjøp fôr og tilskuddsstoff,6560000,
2025-04-12,B2025-0403,2400,Leverandørgjeld Cargill AS,,6560000
2025-04-15,B2025-0404,4300,Varekjøp gjødsel tilleggsordre,2900000,
2025-04-15,B2025-0404,2400,Leverandørgjeld BASF Norway AS,,2900000
2025-04-20,B2025-0405,5000,Lønnskostnad april 325 ansatte,3400000,
2025-04-20,B2025-0405,1900,Bank,,3400000
2025-04-22,B2025-0406,6300,Husleie kontorlokaler april,480000,
2025-04-22,B2025-0406,1900,Bank,,480000
2025-04-28,B2025-0407,7700,Avskrivning driftsmateriell,210000,
2025-04-28,B2025-0407,1200,Akkumulert avskrivning,,210000
2025-05-05,B2025-0501,1500,Kundefordring Nortura SA,13220000,
2025-05-05,B2025-0501,3000,Salgsinntekt varer,,13220000
2025-05-08,B2025-0502,1500,Kundefordring NorgesGruppen,7400000,
2025-05-08,B2025-0502,3000,Salgsinntekt varer,,7400000
2025-05-12,B2025-0503,4300,Varekjøp korn og kraftfôr,7670000,
2025-05-12,B2025-0503,2400,Leverandørgjeld Yara International,,7670000
2025-05-15,B2025-0504,4300,Varekjøp såvarer sesong,3400000,
2025-05-15,B2025-0504,2400,Leverandørgjeld Lantmännen,,3400000
2025-05-20,B2025-0505,5000,Lønnskostnad mai 325 ansatte,3400000,
2025-05-20,B2025-0505,1900,Bank,,3400000
2025-05-22,B2025-0506,6300,Husleie kontorlokaler mai,480000,
2025-05-22,B2025-0506,1900,Bank,,480000
2025-05-28,B2025-0507,7700,Avskrivning driftsmateriell,210000,
2025-05-28,B2025-0507,1200,Akkumulert avskrivning,,210000
2025-06-05,B2025-0601,1500,Kundefordring TINE SA,15010000,
2025-06-05,B2025-0601,3000,Salgsinntekt varer,,15010000
2025-06-08,B2025-0602,1500,Kundefordring Grieg Seafood,8400000,
2025-06-08,B2025-0602,3000,Salgsinntekt varer,,8400000
2025-06-12,B2025-0603,4300,Varekjøp gjødsel og plantevernmidler,8710000,
2025-06-12,B2025-0603,2400,Leverandørgjeld BASF Norway AS,,8710000
2025-06-15,B2025-0604,4300,Varekjøp fôr tillegg,3800000,
2025-06-15,B2025-0604,2400,Leverandørgjeld Cargill AS,,3800000
2025-06-20,B2025-0605,5000,Lønnskostnad juni 325 ansatte,3400000,
2025-06-20,B2025-0605,1900,Bank,,3400000
2025-06-22,B2025-0606,6300,Husleie kontorlokaler juni,480000,
2025-06-22,B2025-0606,1900,Bank,,480000
2025-06-28,B2025-0607,7700,Avskrivning driftsmateriell,210000,
2025-06-28,B2025-0607,1200,Akkumulert avskrivning,,210000
2025-07-05,B2025-0701,1500,Kundefordring NorgesGruppen,14450000,
2025-07-05,B2025-0701,3000,Salgsinntekt varer,,14450000
2025-07-08,B2025-0702,1500,Kundefordring Nortura SA,8000000,
2025-07-08,B2025-0702,3000,Salgsinntekt varer,,8000000
2025-07-12,B2025-0703,4300,Varekjøp kraftfôr og såvare,8380000,
2025-07-12,B2025-0703,2400,Leverandørgjeld Lantmännen,,8380000
2025-07-15,B2025-0704,4300,Varekjøp korn tilleggsordre,3700000,
2025-07-15,B2025-0704,2400,Leverandørgjeld Yara International,,3700000
2025-07-20,B2025-0705,5000,Lønnskostnad juli 325 ansatte,3400000,
2025-07-20,B2025-0705,1900,Bank,,3400000
2025-07-22,B2025-0706,6300,Husleie kontorlokaler juli,480000,
2025-07-22,B2025-0706,1900,Bank,,480000
2025-07-28,B2025-0707,7700,Avskrivning driftsmateriell,210000,
2025-07-28,B2025-0707,1200,Akkumulert avskrivning,,210000
2025-08-05,B2025-0801,1500,Kundefordring Grieg Seafood,15790000,
2025-08-05,B2025-0801,3000,Salgsinntekt varer,,15790000
2025-08-08,B2025-0802,1500,Kundefordring TINE SA,8800000,
2025-08-08,B2025-0802,3000,Salgsinntekt varer,,8800000
2025-08-12,B2025-0803,4300,Varekjøp fôr og tilskuddsstoff,9160000,
2025-08-12,B2025-0803,2400,Leverandørgjeld Cargill AS,,9160000
2025-08-15,B2025-0804,4300,Varekjøp gjødsel sesongkjøp,4000000,
2025-08-15,B2025-0804,2400,Leverandørgjeld BASF Norway AS,,4000000
2025-08-20,B2025-0805,5000,Lønnskostnad august 325 ansatte,3400000,
2025-08-20,B2025-0805,1900,Bank,,3400000
2025-08-22,B2025-0806,6300,Husleie kontorlokaler august,480000,
2025-08-22,B2025-0806,1900,Bank,,480000
2025-08-28,B2025-0807,7700,Avskrivning driftsmateriell,210000,
2025-08-28,B2025-0807,1200,Akkumulert avskrivning,,210000
2025-09-05,B2025-0901,1500,Kundefordring Nortura SA,16580000,
2025-09-05,B2025-0901,3000,Salgsinntekt varer,,16580000
2025-09-08,B2025-0902,1500,Kundefordring NorgesGruppen,9200000,
2025-09-08,B2025-0902,3000,Salgsinntekt varer,,9200000
2025-09-12,B2025-0903,4300,Varekjøp korn og kraftfôr,9620000,
2025-09-12,B2025-0903,2400,Leverandørgjeld Yara International,,9620000
2025-09-15,B2025-0904,4300,Varekjøp kraftfôr tillegg,4200000,
2025-09-15,B2025-0904,2400,Leverandørgjeld Lantmännen,,4200000
2025-09-20,B2025-0905,5000,Lønnskostnad september 325 ansatte,3400000,
2025-09-20,B2025-0905,1900,Bank,,3400000
2025-09-22,B2025-0906,6300,Husleie kontorlokaler september,480000,
2025-09-22,B2025-0906,1900,Bank,,480000
2025-09-28,B2025-0907,7700,Avskrivning driftsmateriell,210000,
2025-09-28,B2025-0907,1200,Akkumulert avskrivning,,210000
2025-10-05,B2025-1001,1500,Kundefordring TINE SA,14900000,
2025-10-05,B2025-1001,3000,Salgsinntekt varer,,14900000
2025-10-08,B2025-1002,1500,Kundefordring Grieg Seafood,8300000,
2025-10-08,B2025-1002,3000,Salgsinntekt varer,,8300000
2025-10-12,B2025-1003,4300,Varekjøp gjødsel og plantevernmidler,8640000,
2025-10-12,B2025-1003,2400,Leverandørgjeld BASF Norway AS,,8640000
2025-10-15,B2025-1004,4300,Varekjøp såvarer høst,3800000,
2025-10-15,B2025-1004,2400,Leverandørgjeld Cargill AS,,3800000
2025-10-20,B2025-1005,5000,Lønnskostnad oktober 325 ansatte,3400000,
2025-10-20,B2025-1005,1900,Bank,,3400000
2025-10-22,B2025-1006,6300,Husleie kontorlokaler oktober,480000,
2025-10-22,B2025-1006,1900,Bank,,480000
2025-10-28,B2025-1007,7700,Avskrivning driftsmateriell,210000,
2025-10-28,B2025-1007,1200,Akkumulert avskrivning,,210000
2025-11-05,B2025-1101,1500,Kundefordring NorgesGruppen,12990000,
2025-11-05,B2025-1101,3000,Salgsinntekt varer,,12990000
2025-11-08,B2025-1102,1500,Kundefordring Nortura SA,7200000,
2025-11-08,B2025-1102,3000,Salgsinntekt varer,,7200000
2025-11-12,B2025-1103,4300,Varekjøp kraftfôr og såvare,7530000,
2025-11-12,B2025-1103,2400,Leverandørgjeld Lantmännen,,7530000
2025-11-15,B2025-1104,4300,Varekjøp korn tilleggsordre,3300000,
2025-11-15,B2025-1104,2400,Leverandørgjeld Yara International,,3300000
2025-11-20,B2025-1105,5000,Lønnskostnad november 325 ansatte,3400000,
2025-11-20,B2025-1105,1900,Bank,,3400000
2025-11-22,B2025-1106,6300,Husleie kontorlokaler november,480000,
2025-11-22,B2025-1106,1900,Bank,,480000
2025-11-28,B2025-1107,7700,Avskrivning driftsmateriell,210000,
2025-11-28,B2025-1107,1200,Akkumulert avskrivning,,210000
2025-12-05,B2025-1201,1500,Kundefordring Grieg Seafood,11420000,
2025-12-05,B2025-1201,3000,Salgsinntekt varer,,11420000
2025-12-08,B2025-1202,1500,Kundefordring TINE SA,6400000,
2025-12-08,B2025-1202,3000,Salgsinntekt varer,,6400000
2025-12-12,B2025-1203,4300,Varekjøp fôr og tilskuddsstoff,6630000,
2025-12-12,B2025-1203,2400,Leverandørgjeld Cargill AS,,6630000
2025-12-15,B2025-1204,4300,Varekjøp gjødsel årsavslutning,2900000,
2025-12-15,B2025-1204,2400,Leverandørgjeld BASF Norway AS,,2900000
2025-12-20,B2025-1205,5000,Lønnskostnad desember 325 ansatte,3400000,
2025-12-20,B2025-1205,1900,Bank,,3400000
2025-12-22,B2025-1206,6300,Husleie kontorlokaler desember,480000,
2025-12-22,B2025-1206,1900,Bank,,480000
2025-12-28,B2025-1207,7700,Avskrivning driftsmateriell årsavslutning,210000,
2025-12-28,B2025-1207,1200,Akkumulert avskrivning,,210000
2026-01-05,B2026-0101,1500,Kundefordring Nortura SA,9700000,
2026-01-05,B2026-0101,3000,Salgsinntekt varer,,9700000
2026-01-08,B2026-0102,1500,Kundefordring NorgesGruppen,5400000,
2026-01-08,B2026-0102,3000,Salgsinntekt varer,,5400000
2026-01-12,B2026-0103,4300,Varekjøp korn og kraftfôr,5630000,
2026-01-12,B2026-0103,2400,Leverandørgjeld Yara International,,5630000
2026-01-15,B2026-0104,4300,Varekjøp gjødsel tilleggsordre,2400000,
2026-01-15,B2026-0104,2400,Leverandørgjeld BASF Norway AS,,2400000
2026-01-20,B2026-0105,5000,Lønnskostnad januar 332 ansatte,3500000,
2026-01-20,B2026-0105,1900,Bank,,3500000
2026-01-22,B2026-0106,6300,Husleie kontorlokaler januar,495000,
2026-01-22,B2026-0106,1900,Bank,,495000
2026-01-28,B2026-0107,7700,Avskrivning driftsmateriell,215000,
2026-01-28,B2026-0107,1200,Akkumulert avskrivning,,215000
2026-02-05,B2026-0201,1500,Kundefordring TINE SA,9200000,
2026-02-05,B2026-0201,3000,Salgsinntekt varer,,9200000
2026-02-08,B2026-0202,1500,Kundefordring Grieg Seafood,5100000,
2026-02-08,B2026-0202,3000,Salgsinntekt varer,,5100000
2026-02-12,B2026-0203,4300,Varekjøp gjødsel og plantevernmidler,5340000,
2026-02-12,B2026-0203,2400,Leverandørgjeld BASF Norway AS,,5340000
2026-02-15,B2026-0204,4300,Varekjøp kraftfôr tillegg,2300000,
2026-02-15,B2026-0204,2400,Leverandørgjeld Lantmännen,,2300000
2026-02-20,B2026-0205,5000,Lønnskostnad februar 332 ansatte,3500000,
2026-02-20,B2026-0205,1900,Bank,,3500000
2026-02-22,B2026-0206,6300,Husleie kontorlokaler februar,495000,
2026-02-22,B2026-0206,1900,Bank,,495000
2026-02-28,B2026-0207,7700,Avskrivning driftsmateriell,215000,
2026-02-28,B2026-0207,1200,Akkumulert avskrivning,,215000
2026-03-05,B2026-0301,1500,Kundefordring NorgesGruppen,10800000,
2026-03-05,B2026-0301,3000,Salgsinntekt varer,,10800000
2026-03-05,B2026-0302,4300,Varekjøp kraftfôr og såvare,6260000,
2026-03-05,B2026-0302,2400,Leverandørgjeld Lantmännen,,6260000`

/* -------------------------------------------------------------------------
   Types
------------------------------------------------------------------------- */

type WizardStep = 1 | 2 | 3 | 4 | 'processing'

interface BusinessInfo {
  bedriftsnavn: string
  orgNr: string
  kontaktperson: string
  epost: string
  hjemmeside: string
}

interface FileSummary {
  transactions: number
  period: string
  accounts: string[]
  fileName: string
}

interface MonthlyPoint {
  month: string
  inntekter: number
  kostnader: number
}

/* -------------------------------------------------------------------------
   Session helpers
------------------------------------------------------------------------- */

function computeMonthlyData(rows: Record<string, string>[]): MonthlyPoint[] {
  const map: Record<string, { inntekter: number; kostnader: number }> = {}
  for (const row of rows) {
    const date = row['Dato'] || row['date'] || row['Date']
    if (!date || date.length < 7) continue
    const month = date.substring(0, 7)
    if (!map[month]) map[month] = { inntekter: 0, kostnader: 0 }
    const kontonr = row['Kontonr'] || row['account'] || ''
    const kredit = parseFloat(row['Kredit'] || '0') || 0
    const debet = parseFloat(row['Debet'] || '0') || 0
    if (kontonr === '3000' || kontonr === '3100') map[month].inntekter += kredit
    if (['4300', '5000', '6300', '6540', '7700'].includes(kontonr)) map[month].kostnader += debet
  }
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month, ...v }))
}

/* -------------------------------------------------------------------------
   Step indicator
------------------------------------------------------------------------- */

const STEP_DEFS = [
  { label: 'Bedriftsinformasjon', Icon: Building2 },
  { label: 'Systemer & integrasjoner', Icon: Settings2 },
  { label: 'Filopplasting', Icon: FileUp },
  { label: 'Bekreftelse', Icon: ClipboardList },
]

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-10">
      {STEP_DEFS.map((s, i) => {
        const idx = i + 1
        const done = idx < current
        const active = idx === current
        return (
          <div key={s.label} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                  done
                    ? 'bg-primary text-white'
                    : active
                    ? 'bg-primary text-white ring-4 ring-primary/20'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {done ? <Check size={16} strokeWidth={3} /> : idx}
              </div>
              <span
                className={`text-xs font-medium whitespace-nowrap hidden sm:block ${
                  active ? 'text-primary' : done ? 'text-gray-500' : 'text-gray-400'
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < STEP_DEFS.length - 1 && (
              <div
                className={`w-16 sm:w-24 h-px mx-2 mb-5 transition-colors ${
                  idx < current ? 'bg-primary' : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------
   Step 1 – Business info
------------------------------------------------------------------------- */

function Step1({
  data,
  onChange,
}: {
  data: BusinessInfo
  onChange: (d: BusinessInfo) => void
}) {
  const field = (
    label: string,
    key: keyof BusinessInfo,
    type = 'text',
    placeholder = ''
  ) => (
    <div>
      <label className="block text-sm font-semibold text-anthracite mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={data[key]}
        onChange={(e) => onChange({ ...data, [key]: e.target.value })}
        placeholder={placeholder}
        className="w-full px-4 py-2.5 border border-gray-200 rounded-md text-sm text-anthracite placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
      />
    </div>
  )

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-anthracite mb-1">
          Fortell oss om bedriften din
        </h2>
        <p className="text-sm text-gray-500">
          Vi bruker dette til å sette opp kontoen din og tilpasse onboardingen.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field('Bedriftsnavn', 'bedriftsnavn', 'text', 'Bedrift AS')}
        {field('Org.nummer', 'orgNr', 'text', '912 345 678')}
        {field('Kontaktperson', 'kontaktperson', 'text', 'Ola Nordmann')}
        {field('E-post', 'epost', 'email', 'ola@bedrift.no')}
      </div>

      {field('Hjemmeside', 'hjemmeside', 'url', 'https://www.bedrift.no')}
    </div>
  )
}

/* -------------------------------------------------------------------------
   Step 2 – Systems & integrations
------------------------------------------------------------------------- */

function Step2({
  accountingSystem,
  onSystemChange,
  selectedIntegrations,
  onToggleIntegration,
}: {
  accountingSystem: string
  onSystemChange: (s: string) => void
  selectedIntegrations: string[]
  onToggleIntegration: (id: string) => void
}) {
  const inbound = INTEGRATIONS.filter((i) => i.direction === 'inbound')
  const outbound = INTEGRATIONS.filter((i) => i.direction === 'outbound')

  const IntegrationCard = ({ integ }: { integ: Integration }) => {
    const selected = selectedIntegrations.includes(integ.id)
    return (
      <button
        onClick={() => onToggleIntegration(integ.id)}
        className={`w-full text-left flex items-start gap-3 p-4 rounded-lg border-2 transition-all ${
          selected
            ? 'border-primary bg-secondary'
            : 'border-gray-200 hover:border-gray-300 bg-white'
        }`}
      >
        <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-md bg-white border border-gray-100 flex items-center justify-center shadow-sm">
          {integ.icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold ${selected ? 'text-primary' : 'text-anthracite'}`}>
            {integ.name}
          </p>
          <p className="text-xs text-gray-500 leading-snug mt-0.5">{integ.description}</p>
        </div>
        <div
          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
            selected ? 'border-primary bg-primary' : 'border-gray-300'
          }`}
        >
          {selected && <Check size={11} strokeWidth={3} className="text-white" />}
        </div>
      </button>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-anthracite mb-1">
          Nåværende systemer og integrasjoner
        </h2>
        <p className="text-sm text-gray-500">
          Vi bruker dette til å migrere data og sette opp integrasjonene dine automatisk.
        </p>
      </div>

      <div>
        <label className="block text-sm font-semibold text-anthracite mb-1.5">
          Hvilket regnskapssystem migrerer dere fra?
        </label>
        <select
          value={accountingSystem}
          onChange={(e) => onSystemChange(e.target.value)}
          className="w-full px-4 py-2.5 border border-gray-200 rounded-md text-sm text-anthracite bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
        >
          <option value="">Velg system…</option>
          {ACCOUNTING_SYSTEMS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div>
        <p className="text-sm font-semibold text-anthracite mb-3">
          Hvilke integrasjoner ønsker dere?
        </p>
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
              Inngående → Tripletex
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {inbound.map((i) => <IntegrationCard key={i.id} integ={i} />)}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
              Utgående ← Tripletex
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {outbound.map((i) => <IntegrationCard key={i.id} integ={i} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------
   Step 3 – File upload
------------------------------------------------------------------------- */

function Step3({
  uploadedFile,
  fileSummary,
  parsing,
  onFileUpload,
  onDownloadSample,
}: {
  uploadedFile: File | null
  fileSummary: FileSummary | null
  parsing: boolean
  onFileUpload: (f: File) => void
  onDownloadSample: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFileUpload(file)
  }

  const dropZoneState = dragging
    ? 'border-primary bg-secondary'
    : parsing
    ? 'border-primary/40 bg-blue-50'
    : uploadedFile
    ? 'border-emerald-400 bg-emerald-50'
    : 'border-gray-300 hover:border-primary/50 hover:bg-gray-50'

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-anthracite mb-1">
          Last opp historiske regnskapsdata
        </h2>
        <p className="text-sm text-gray-500">
          Vi importerer og mapper dataene automatisk til Tripletex sin kontoplan.
        </p>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !parsing && inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-lg p-10 text-center transition-all ${
          parsing ? 'cursor-default' : 'cursor-pointer'
        } ${dropZoneState}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onFileUpload(file)
          }}
        />
        {parsing ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={36} className="text-primary animate-spin" />
            <div>
              <p className="font-semibold text-anthracite">Analyserer filen…</p>
              <p className="text-xs text-gray-400 mt-1">Leser og kartlegger transaksjoner</p>
            </div>
          </div>
        ) : uploadedFile && fileSummary ? (
          <div className="flex flex-col items-center gap-2">
            <CheckCircle2 size={40} className="text-emerald-500" />
            <p className="font-semibold text-anthracite">{uploadedFile.name}</p>
            <p className="text-xs text-gray-400">
              {(uploadedFile.size / 1024).toFixed(1)} KB · Klikk for å bytte fil
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Upload size={36} className="text-gray-400" />
            <div>
              <p className="font-semibold text-anthracite">
                Dra og slipp filen hit, eller klikk for å velge
              </p>
              <p className="text-xs text-gray-400 mt-1">Støtter CSV, XLSX og XLS</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-blue-50 rounded-md border border-blue-100">
        <div>
          <p className="text-sm font-semibold text-anthracite">Trenger du en eksempelfil?</p>
          <p className="text-xs text-gray-500 mt-0.5">
            Last ned eksempelfil i norsk regnskapsformat (CSV)
          </p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onDownloadSample() }}
          className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-primary hover:bg-blue-100 rounded-md transition-colors"
        >
          <Download size={15} />
          Last ned
        </button>
      </div>

      {fileSummary && !parsing && (
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
            Analyse av opplastet fil
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-2xl font-extrabold text-anthracite">
                {fileSummary.transactions}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">Transaksjoner</p>
            </div>
            <div className="col-span-2">
              <p className="text-sm font-semibold text-anthracite truncate">
                {fileSummary.period || '–'}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">Tidsperiode</p>
            </div>
          </div>
          {fileSummary.accounts.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-2">Gjenkjente kontoer</p>
              <div className="flex flex-wrap gap-1.5">
                {fileSummary.accounts.map((a) => (
                  <span
                    key={a}
                    className="px-2 py-0.5 bg-gray-100 text-anthracite text-xs rounded font-mono"
                  >
                    {a}
                  </span>
                ))}
                {fileSummary.accounts.length >= 6 && (
                  <span className="px-2 py-0.5 text-gray-400 text-xs">og flere…</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------
   Step 4 – Summary & confirm
------------------------------------------------------------------------- */

function Step4({
  businessInfo,
  accountingSystem,
  selectedIntegrations,
  fileSummary,
}: {
  businessInfo: BusinessInfo
  accountingSystem: string
  selectedIntegrations: string[]
  fileSummary: FileSummary | null
}) {
  const chosenIntegrations = INTEGRATIONS.filter((i) =>
    selectedIntegrations.includes(i.id)
  )

  const categoryStyle = {
    auto: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    docs: 'text-blue-600 bg-blue-50 border-blue-200',
    escalated: 'text-orange-600 bg-orange-50 border-orange-200',
  }
  const categoryLabel = {
    auto: 'Settes opp automatisk',
    docs: 'API-docs genereres',
    escalated: 'Håndteres av konsulent',
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-anthracite mb-1">
          Bekreft og start prosessering
        </h2>
        <p className="text-sm text-gray-500">
          Sjekk at alt stemmer før vi setter i gang.
        </p>
      </div>

      <div className="bg-gray-50 rounded-lg p-5 space-y-2">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
          Bedriftsinformasjon
        </p>
        {([
          ['Bedrift', businessInfo.bedriftsnavn],
          ['Org.nr', businessInfo.orgNr],
          ['Kontakt', businessInfo.kontaktperson],
          ['E-post', businessInfo.epost],
          ['Hjemmeside', businessInfo.hjemmeside],
          ['Migrerer fra', accountingSystem],
        ] as [string, string][]).map(([k, v]) =>
          v ? (
            <div key={k} className="flex gap-2 text-sm">
              <span className="text-gray-500 w-28 flex-shrink-0">{k}</span>
              <span className="text-anthracite font-medium">{v}</span>
            </div>
          ) : null
        )}
      </div>

      {chosenIntegrations.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
            Integrasjoner ({chosenIntegrations.length})
          </p>
          <div className="space-y-2">
            {chosenIntegrations.map((integ) => (
              <div
                key={integ.id}
                className="flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-md"
              >
                <div className="flex items-center gap-2">
                  {integ.icon}
                  <span className="text-sm font-semibold text-anthracite">{integ.name}</span>
                  <span className="text-xs text-gray-400">
                    {integ.direction === 'inbound' ? '→ Tripletex' : '← Tripletex'}
                  </span>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    categoryStyle[integ.category]
                  }`}
                >
                  {categoryLabel[integ.category]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {fileSummary && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
            Regnskapsdata
          </p>
          <div className="flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-md text-sm flex-wrap gap-2">
            <span className="text-gray-500">{fileSummary.fileName}</span>
            <span className="text-anthracite font-medium">
              {fileSummary.transactions} transaksjoner · {fileSummary.period}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------
   Processing animation – white/neutral
------------------------------------------------------------------------- */

function ProcessingScreen() {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(-1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])

  useEffect(() => {
    const timeouts: ReturnType<typeof setTimeout>[] = []

    const durations = STEP_TIMINGS.map(
      ({ base, variance }) =>
        base + Math.floor((Math.random() - 0.5) * 2 * variance)
    )

    let elapsed = 0
    durations.forEach((duration, i) => {
      timeouts.push(setTimeout(() => setCurrentStep(i), elapsed))
      timeouts.push(
        setTimeout(() => setCompletedSteps((prev) => [...prev, i]), elapsed + duration)
      )
      elapsed += duration + 350
    })

    timeouts.push(setTimeout(() => navigate('/enterprise/dashboard'), elapsed + 700))

    return () => timeouts.forEach(clearTimeout)
  }, [navigate])

  const progress =
    completedSteps.length === 0
      ? 0
      : Math.round((completedSteps.length / PROCESSING_STEPS.length) * 100)

  return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary border border-primary/20 text-primary text-sm font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Tripletex Enterprise
          </div>
          <h1 className="text-2xl font-extrabold text-anthracite mb-2">
            Setter opp kontoen din…
          </h1>
          <p className="text-gray-500 text-sm">
            AI-agentene jobber i bakgrunnen. Dette tar bare et øyeblikk.
          </p>
        </div>

        <div className="mb-8">
          <div className="flex justify-between text-xs text-gray-400 mb-2">
            <span>Progresjon</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-lg overflow-hidden shadow-sm">
          {PROCESSING_STEPS.map((label, i) => {
            const done = completedSteps.includes(i)
            const active = currentStep === i && !done

            return (
              <div
                key={label}
                className={`flex items-center gap-4 px-5 py-3.5 border-b border-gray-100 last:border-b-0 transition-all duration-500 ${
                  active ? 'bg-secondary' : ''
                }`}
              >
                <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                  {done ? (
                    <CheckCircle2 size={18} className="text-emerald-500" />
                  ) : active ? (
                    <Loader2 size={18} className="text-primary animate-spin" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-gray-300" />
                  )}
                </div>
                <span
                  className={`text-sm ${
                    done
                      ? 'text-gray-400 line-through'
                      : active
                      ? 'text-anthracite font-semibold'
                      : 'text-gray-400'
                  }`}
                >
                  {label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------
   Main wizard
------------------------------------------------------------------------- */

export default function Onboarding() {
  const [step, setStep] = useState<WizardStep>(1)

  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>({
    bedriftsnavn: '',
    orgNr: '',
    kontaktperson: '',
    epost: '',
    hjemmeside: '',
  })
  const [accountingSystem, setAccountingSystem] = useState('')
  const [selectedIntegrations, setSelectedIntegrations] = useState<string[]>([])
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [fileSummary, setFileSummary] = useState<FileSummary | null>(null)
  const [parsing, setParsing] = useState(false)
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([])

  const toggleIntegration = (id: string) => {
    setSelectedIntegrations((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const parseFile = (file: File) => {
    setUploadedFile(file)
    setFileSummary(null)
    setParsing(true)

    const ext = file.name.split('.').pop()?.toLowerCase()

    const processParsed = (rows: Record<string, string>[]) => {
      const dates = rows
        .map((r) => r['Dato'] || r['date'] || r['Date'])
        .filter(Boolean)
        .sort()
      const accounts = [
        ...new Set(
          rows.map((r) => r['Kontonr'] || r['account'] || r['Account']).filter(Boolean)
        ),
      ]
      const summary: FileSummary = {
        transactions: rows.length,
        period: dates.length ? `${dates[0]} – ${dates[dates.length - 1]}` : '–',
        accounts: accounts.slice(0, 6),
        fileName: file.name,
      }
      setTimeout(() => {
        setParsedRows(rows)
        setFileSummary(summary)
        setParsing(false)
      }, 1400)
    }

    if (ext === 'csv') {
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (r) => processParsed(r.data),
      })
    } else {
      const reader = new FileReader()
      reader.onload = (e) => {
        const wb = XLSX.read(e.target?.result, { type: 'binary' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        processParsed(XLSX.utils.sheet_to_json<Record<string, string>>(ws))
      }
      reader.readAsBinaryString(file)
    }
  }

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'regnskapseksempel-norsk-format.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const startProcessing = () => {
    // Save onboarding data to sessionStorage for the dashboard to consume
    const monthlyData = computeMonthlyData(parsedRows)
    // Map selected IDs to full integration objects (id + direction + category)
    const fullIntegrations = INTEGRATIONS
      .filter((i) => selectedIntegrations.includes(i.id))
      .map(({ id, direction, category }) => ({ id, direction, category }))
    try {
      // Clear welcome-seen flag so the popover always shows after fresh onboarding
      sessionStorage.removeItem('dashboardWelcomeSeen')
      sessionStorage.setItem(
        'enterpriseOnboarding',
        JSON.stringify({
          bedriftsnavn: businessInfo.bedriftsnavn || 'Felleskjøpet',
          orgNr: businessInfo.orgNr,
          kontaktperson: businessInfo.kontaktperson,
          accountingSystem,
          selectedIntegrations: fullIntegrations,
          fileSummary,
          monthlyData,
        })
      )
    } catch {
      // sessionStorage not available – dashboard falls back to defaults
    }
    setStep('processing')
  }

  const canNext =
    step === 1
      ? !!(
          businessInfo.bedriftsnavn &&
          businessInfo.orgNr &&
          businessInfo.kontaktperson &&
          businessInfo.epost
        )
      : step === 3
      ? !!fileSummary && !parsing
      : true

  if (step === 'processing') return <ProcessingScreen />

  return (
    <div className="min-h-screen bg-app-bg flex flex-col">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <img src="/logo.svg" alt="Tripletex" className="h-6 w-auto" />
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
          Enterprise Onboarding
        </span>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-2xl">
          <StepIndicator current={step as number} />

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-8">
            {step === 1 && (
              <Step1 data={businessInfo} onChange={setBusinessInfo} />
            )}
            {step === 2 && (
              <Step2
                accountingSystem={accountingSystem}
                onSystemChange={setAccountingSystem}
                selectedIntegrations={selectedIntegrations}
                onToggleIntegration={toggleIntegration}
              />
            )}
            {step === 3 && (
              <Step3
                uploadedFile={uploadedFile}
                fileSummary={fileSummary}
                parsing={parsing}
                onFileUpload={parseFile}
                onDownloadSample={downloadSample}
              />
            )}
            {step === 4 && (
              <Step4
                businessInfo={businessInfo}
                accountingSystem={accountingSystem}
                selectedIntegrations={selectedIntegrations}
                fileSummary={fileSummary}
              />
            )}

            <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
              {(step as number) > 1 ? (
                <button
                  onClick={() => setStep(((step as number) - 1) as WizardStep)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:text-anthracite hover:bg-gray-50 rounded-md transition-colors"
                >
                  <ArrowLeft size={16} />
                  Tilbake
                </button>
              ) : (
                <div />
              )}

              {step === 4 ? (
                <button
                  onClick={startProcessing}
                  className="flex items-center gap-2 px-7 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold text-sm rounded-md transition-colors shadow-lg shadow-primary/20"
                >
                  Start prosessering
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  disabled={!canNext}
                  onClick={() => setStep(((step as number) + 1) as WizardStep)}
                  className="flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold text-sm rounded-md transition-colors shadow-md shadow-primary/20 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Neste
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            Steg {step} av 4
          </p>
        </div>
      </main>
    </div>
  )
}
