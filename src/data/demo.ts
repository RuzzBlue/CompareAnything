import type { ComparisonDoc, Criterion, OptionItem } from '../types';
import { uid } from '../lib/id';

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, ' ').trim())}`;
}

const NIMBUS_COVER = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6C8AB"/><stop offset="1" stop-color="#E99870"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E8613A"/><stop offset="1" stop-color="#C9532F"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <circle cx="552" cy="42" r="126" fill="#FCE6D7" opacity=".55"/>
  <circle cx="40" cy="342" r="150" fill="#D77B54" opacity=".42"/>
  <path d="M0 286 C120 246 190 322 306 288 C420 254 520 312 640 262 L640 360 L0 360 Z" fill="#E58D63" opacity=".55"/>
  <g transform="translate(136 74) rotate(-2.5 186 124)">
    <rect x="8" y="12" width="372" height="246" rx="22" fill="#8F3F24" opacity=".28"/>
    <rect width="372" height="246" rx="22" fill="#FFF9F1"/>
    <rect x="18" y="18" width="72" height="210" rx="14" fill="#F7E8D9"/>
    <circle cx="40" cy="42" r="9" fill="#D8542F"/>
    <rect x="30" y="64" width="44" height="6" rx="3" fill="#D9C4B0"/>
    <rect x="30" y="80" width="32" height="6" rx="3" fill="#E8D8C7"/>
    <rect x="30" y="96" width="38" height="6" rx="3" fill="#E8D8C7"/>
    <rect x="30" y="126" width="48" height="34" rx="10" fill="#FFF9F1"/>
    <rect x="38" y="136" width="26" height="5" rx="2.5" fill="#D8542F"/>
    <rect x="38" y="147" width="18" height="4" rx="2" fill="#D9C4B0"/>
    <rect x="30" y="172" width="38" height="6" rx="3" fill="#E8D8C7"/>
    <rect x="30" y="188" width="30" height="6" rx="3" fill="#E8D8C7"/>
    <rect x="106" y="30" width="118" height="10" rx="5" fill="#D9C4B0"/>
    <rect x="106" y="47" width="70" height="7" rx="3.5" fill="#EADBCB"/>
    <rect x="316" y="28" width="38" height="16" rx="8" fill="#2E6A58"/>
    <circle cx="346" cy="36" r="4.5" fill="#FFF9F1"/>
    <rect x="106" y="74" width="72" height="154" rx="12" fill="#F8ECDF"/>
    <rect x="116" y="86" width="36" height="6" rx="3" fill="#C9B39E"/>
    <rect x="114" y="102" width="56" height="34" rx="8" fill="#FFF9F1"/>
    <rect x="120" y="110" width="24" height="5" rx="2.5" fill="#D8542F"/>
    <rect x="120" y="121" width="38" height="4" rx="2" fill="#E4D4C3"/>
    <rect x="114" y="144" width="56" height="34" rx="8" fill="#FFF9F1"/>
    <rect x="120" y="152" width="30" height="5" rx="2.5" fill="#E8A33D"/>
    <rect x="120" y="163" width="22" height="4" rx="2" fill="#E4D4C3"/>
    <rect x="114" y="186" width="56" height="28" rx="8" fill="#FCE9DB"/>
    <rect x="186" y="74" width="72" height="154" rx="12" fill="#F8ECDF"/>
    <rect x="196" y="86" width="30" height="6" rx="3" fill="#C9B39E"/>
    <rect x="194" y="102" width="56" height="40" rx="8" fill="url(#bar)"/>
    <rect x="200" y="112" width="28" height="5" rx="2.5" fill="#FFF9F1"/>
    <rect x="200" y="123" width="20" height="4" rx="2" fill="#FFD9C7"/>
    <rect x="194" y="150" width="56" height="34" rx="8" fill="#FFF9F1"/>
    <rect x="200" y="158" width="32" height="5" rx="2.5" fill="#2E6A58"/>
    <rect x="200" y="169" width="24" height="4" rx="2" fill="#E4D4C3"/>
    <rect x="194" y="192" width="56" height="24" rx="8" fill="#FFF9F1" opacity=".7"/>
    <rect x="266" y="74" width="72" height="154" rx="12" fill="#F8ECDF"/>
    <rect x="276" y="86" width="40" height="6" rx="3" fill="#C9B39E"/>
    <rect x="274" y="102" width="56" height="34" rx="8" fill="#FFF9F1"/>
    <rect x="280" y="110" width="26" height="5" rx="2.5" fill="#2E6A58"/>
    <rect x="280" y="121" width="36" height="4" rx="2" fill="#E4D4C3"/>
    <rect x="274" y="144" width="56" height="44" rx="8" fill="#FFF9F1"/>
    <rect x="280" y="152" width="34" height="5" rx="2.5" fill="#D8542F"/>
    <rect x="280" y="163" width="24" height="4" rx="2" fill="#E4D4C3"/>
    <rect x="280" y="172" width="30" height="4" rx="2" fill="#E4D4C3"/>
  </g>
  <g transform="translate(448 210) rotate(6)">
    <rect x="4" y="7" width="128" height="86" rx="18" fill="#7A3A23" opacity=".24"/>
    <rect width="128" height="86" rx="18" fill="#2E6A58"/>
    <circle cx="28" cy="30" r="12" fill="#FCE6D7"/>
    <path d="M22 30l4.5 4.5 8-9" stroke="#2E6A58" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="48" y="22" width="54" height="7" rx="3.5" fill="#FFF9F1"/>
    <rect x="48" y="36" width="36" height="6" rx="3" fill="#8FB9A8"/>
    <rect x="18" y="58" width="86" height="6" rx="3" fill="#8FB9A8"/>
    <rect x="18" y="70" width="58" height="6" rx="3" fill="#5E8E7D"/>
  </g>
  <g fill="#FFF3E8" opacity=".86" transform="translate(54 56)">
    <circle cx="20" cy="26" r="15"/><circle cx="40" cy="18" r="20"/><circle cx="62" cy="28" r="13"/>
    <rect x="18" y="24" width="46" height="17" rx="8"/>
  </g>
</svg>
`);

const RELAY_COVER = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2A5A4B"/><stop offset="1" stop-color="#16352C"/>
    </linearGradient>
    <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#FFF6E9" opacity=".16"/>
    </pattern>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <rect width="640" height="360" fill="url(#dots)"/>
  <circle cx="76" cy="64" r="88" fill="#F0A44A"/>
  <circle cx="76" cy="64" r="60" fill="#F6BC6D" opacity=".6"/>
  <circle cx="560" cy="320" r="160" fill="#3D7462" opacity=".55"/>
  <path d="M148 98 C238 98 248 66 334 66 C420 66 430 98 512 98" stroke="#F6BC6D" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 14"/>
  <g transform="translate(350 70) rotate(2.5 140 118)">
    <rect x="7" y="10" width="292" height="226" rx="22" fill="#081A15" opacity=".35"/>
    <rect width="292" height="226" rx="22" fill="#FFF9F1"/>
    <rect x="22" y="22" width="58" height="22" rx="11" fill="#173A30"/>
    <rect x="32" y="30" width="38" height="6" rx="3" fill="#FFF9F1"/>
    <circle cx="250" cy="33" r="11" fill="#F1E4D3"/>
    <circle cx="250" cy="33" r="4" fill="#C9B7A3"/>
    <rect x="22" y="62" width="248" height="42" rx="12" fill="#F6ECDF"/>
    <circle cx="44" cy="83" r="11" fill="#2E6A58"/>
    <path d="M39 83l3.6 3.6 6-6.6" stroke="#FFF9F1" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="64" y="75" width="92" height="7" rx="3.5" fill="#3B342D"/>
    <rect x="64" y="88" width="56" height="6" rx="3" fill="#CDBCA8"/>
    <rect x="212" y="76" width="44" height="16" rx="8" fill="#DCEBE3"/>
    <rect x="22" y="112" width="248" height="42" rx="12" fill="#FAF4EC"/>
    <circle cx="44" cy="133" r="11" fill="#E5973F"/>
    <circle cx="44" cy="133" r="3.5" fill="#FFF9F1"/>
    <rect x="64" y="125" width="110" height="7" rx="3.5" fill="#3B342D"/>
    <rect x="64" y="138" width="42" height="6" rx="3" fill="#CDBCA8"/>
    <rect x="212" y="126" width="44" height="16" rx="8" fill="#F6E3C8"/>
    <rect x="22" y="162" width="248" height="42" rx="12" fill="#FAF4EC" opacity=".75"/>
    <circle cx="44" cy="183" r="11" fill="#E8DAC9"/>
    <rect x="64" y="175" width="82" height="7" rx="3.5" fill="#8C7E70"/>
    <rect x="64" y="188" width="62" height="6" rx="3" fill="#D7C8B7"/>
  </g>
  <g>
    <circle cx="120" cy="236" r="34" fill="#FFF9F1"/>
    <path d="M120 220v32M104 236h32" stroke="#2E6A58" stroke-width="5" stroke-linecap="round"/>
    <circle cx="196" cy="284" r="22" fill="#F0A44A"/>
    <path d="M187 284l6 6 11-12" stroke="#16352C" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M154 236 C166 248 162 262 176 272" stroke="#F6BC6D" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="1 9"/>
  </g>
  <g transform="translate(36 168)">
    <rect width="108" height="30" rx="15" fill="#FFF6E9" opacity=".16"/>
    <circle cx="18" cy="15" r="4" fill="#F6BC6D"/>
    <rect x="30" y="11" width="58" height="7" rx="3.5" fill="#FFF6E9" opacity=".8"/>
  </g>
</svg>
`);

const PILOT_COVER = svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#D5E4F0"/><stop offset="1" stop-color="#AAC8E0"/>
    </linearGradient>
    <linearGradient id="plane" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#F4E8D6"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <circle cx="560" cy="60" r="140" fill="#EAF3FA" opacity=".7"/>
  <circle cx="40" cy="340" r="170" fill="#8FB3D0" opacity=".4"/>
  <path d="M60 286 C120 190 186 256 266 200 C330 156 320 104 404 112" stroke="#2C4C66" stroke-width="3" stroke-dasharray="2 12" fill="none" stroke-linecap="round" opacity=".55"/>
  <g transform="translate(82 82) rotate(-3 150 114)">
    <rect x="8" y="11" width="300" height="228" rx="22" fill="#3C5D79" opacity=".24"/>
    <rect width="300" height="228" rx="22" fill="#FFF9F1"/>
    <circle cx="26" cy="25" r="6" fill="#D8542F"/><circle cx="44" cy="25" r="6" fill="#F0B14A"/><circle cx="62" cy="25" r="6" fill="#7FA88F"/>
    <rect x="86" y="20" width="108" height="10" rx="5" fill="#EADCCB"/>
    <rect x="22" y="52" width="120" height="14" rx="7" fill="#2C4C66"/>
    <rect x="22" y="76" width="76" height="8" rx="4" fill="#D4C2AE"/>
    <rect x="22" y="102" width="120" height="98" rx="14" fill="#EDF3F8"/>
    <rect x="34" y="116" width="38" height="7" rx="3.5" fill="#7E9DB7"/>
    <rect x="34" y="134" width="60" height="16" rx="6" fill="#2C4C66"/>
    <path d="M34 180 L56 164 L74 170 L96 150 L118 156 L130 146" stroke="#D8542F" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="130" cy="146" r="5" fill="#D8542F"/>
    <rect x="158" y="102" width="120" height="46" rx="12" fill="#F7ECDD"/>
    <circle cx="176" cy="125" r="9" fill="#E3A045"/>
    <rect x="194" y="117" width="52" height="6" rx="3" fill="#D5C2AC"/>
    <rect x="194" y="129" width="32" height="6" rx="3" fill="#E7D8C6"/>
    <rect x="158" y="156" width="120" height="44" rx="12" fill="#F7ECDD"/>
    <circle cx="176" cy="178" r="9" fill="#7FA88F"/>
    <rect x="194" y="170" width="42" height="6" rx="3" fill="#D5C2AC"/>
    <rect x="194" y="182" width="56" height="6" rx="3" fill="#E7D8C6"/>
  </g>
  <g transform="translate(372 76) rotate(-8)">
    <path d="M0 88 L216 0 L120 146 L92 92 Z" fill="#3C5D79" opacity=".25" transform="translate(8 12)"/>
    <path d="M0 88 L216 0 L120 146 L92 92 Z" fill="url(#plane)"/>
    <path d="M216 0 L92 92 L120 146 Z" fill="#EBDCC8"/>
    <path d="M0 88 L92 92 L216 0 Z" fill="#FFFDF8"/>
    <path d="M92 92 L120 146 L104 112 Z" fill="#C9B499"/>
  </g>
  <g transform="translate(472 268)">
    <circle r="28" fill="#2C4C66"/>
    <path d="M-11 0l8 8 15-17" stroke="#FFF9F1" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g fill="#FFF9F1" opacity=".75">
    <circle cx="580" cy="168" r="5"/><circle cx="604" cy="190" r="3"/><circle cx="556" cy="196" r="3"/>
  </g>
</svg>
`);

export function createDemoDoc(): ComparisonDoc {
  const criteria: Criterion[] = [
    { id: 'crit-setup', name: 'Setup time', type: 'number', unit: 'days', higherIsBetter: false },
    { id: 'crit-ease', name: 'Ease of use', type: 'rating', unit: '', higherIsBetter: true },
    { id: 'crit-integrations', name: 'Integrations', type: 'number', unit: 'apps', higherIsBetter: true },
    { id: 'crit-trial', name: 'Free trial', type: 'boolean', unit: '', higherIsBetter: true },
    { id: 'crit-support', name: 'Support', type: 'text', unit: '', higherIsBetter: true },
    { id: 'crit-best-for', name: 'Best for', type: 'text', unit: '', higherIsBetter: true },
  ];

  const options: OptionItem[] = [
    {
      id: 'opt-nimbus',
      name: 'Nimbus',
      tagline: 'All-in-one CRM suite',
      price: '49',
      currency: '$',
      billing: 'per user / month',
      link: 'https://nimbus.example.com',
      description:
        'An all-in-one platform that brings marketing, sales and support together. Generous automation and a large app marketplace make it a safe choice for growing teams.',
      image: NIMBUS_COVER,
      cover: null,
      values: {
        'crit-setup': '14',
        'crit-ease': 4,
        'crit-integrations': '900',
        'crit-trial': true,
        'crit-support': '24/7 chat, phone & email',
        'crit-best-for': 'Scaling teams that want everything in one place',
      },
    },
    {
      id: 'opt-relay',
      name: 'Relay',
      tagline: 'Sales automation, simplified',
      price: '29',
      currency: '$',
      billing: 'per user / month',
      link: 'https://relay.example.com',
      description:
        'A focused pipeline tool built around automation and follow-ups. Sales reps get a clean daily to-do list, while managers see forecasts at a glance.',
      image: RELAY_COVER,
      cover: null,
      values: {
        'crit-setup': '3',
        'crit-ease': 5,
        'crit-integrations': '250',
        'crit-trial': true,
        'crit-support': 'Chat & email, 24/5',
        'crit-best-for': 'Fast-moving sales teams',
      },
    },
    {
      id: 'opt-pilot',
      name: 'Pilot',
      tagline: 'A lean CRM for small teams',
      price: '19',
      currency: '$',
      billing: 'per user / month',
      link: 'https://pilot.example.com',
      description:
        'A refreshingly simple CRM for teams making their first sales hire. Covers the essentials — contacts, deals and tasks — without the admin overhead.',
      image: PILOT_COVER,
      cover: null,
      values: {
        'crit-setup': '7',
        'crit-ease': 4,
        'crit-integrations': '120',
        'crit-trial': false,
        'crit-support': 'Email support, next business day',
        'crit-best-for': 'Budget-conscious teams getting started',
      },
    },
  ];

  const now = Date.now();
  return {
    version: 1,
    id: uid('cmp'),
    createdAt: now,
    title: 'CRM Platform Shortlist',
    subtitle:
      'Finding a CRM our 12-person sales team will actually enjoy using — and that can grow with us.',
    company: 'Aster & Co.',
    notes:
      'Leaning toward Relay: it is the quickest to set up and the team picked it up in a single afternoon.\n\nBefore we commit, ask Nimbus about onboarding support for our size, and confirm Pilot can export our data if we outgrow it.',
    options,
    criteria,
    updatedAt: now,
  };
}

export function createBlankOption(id = uid('opt')): OptionItem {
  return {
    id,
    name: '',
    tagline: '',
    price: '',
    currency: '$',
    billing: 'per month',
    link: '',
    description: '',
    image: null,
    cover: null,
    values: {},
  };
}

export function createBlankDoc(): ComparisonDoc {
  const now = Date.now();
  return {
    version: 1,
    id: uid('cmp'),
    createdAt: now,
    title: '',
    subtitle: '',
    company: '',
    notes: '',
    options: [],
    criteria: [],
    updatedAt: now,
  };
}
