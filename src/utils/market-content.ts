import type { Market } from '../data/markets';
import {
  categoryLabels,
  formatDuration,
  getAdjacentMarkets,
  getChronologicalNeighbors,
  getConcurrentWindowMarkets,
  getFamilySeriesMarkets,
  getSessionStats,
  getTimeRange,
  toSortMinutes,
} from '../data/markets';
import { getAllPannaGroups, getSampleNotationExample } from './panna-math';

export interface MarketFaq {
  question: string;
  answer: string;
}

export interface NeighborDelta {
  market: Market;
  relation: string;
  gapMinutes: number;
  durationDiff: string;
}

export interface MarketUniqueAnalysis {
  overviewHeading: string;
  scheduleHeading: string;
  notationHeading: string;
  sessionNote: string;
  timingAnalysis: string;
  familyAnalysis: string;
  chartAnalysis: string;
  notationWalkthrough: string;
  durationComparison: string;
  referenceAnk: number;
  referenceCutAnk: number;
  referenceSinglePannas: string[];
  faqs: MarketFaq[];
  rankAll: number;
  rankCategory: number;
  categoryTotal: number;
  concurrentMarkets: Market[];
  familyMarkets: Market[];
  prevNeighbors: Market[];
  nextNeighbors: Market[];
  neighborDeltas: NeighborDelta[];
}

function formatMinuteGap(a: Market, b: Market): number {
  return Math.abs(toSortMinutes(a.openTime) - toSortMinutes(b.openTime));
}

function describeDurationDiff(base: Market, peer: Market): string {
  const diff = base.durationMinutes - peer.durationMinutes;
  if (diff === 0) return 'Same window';
  return diff > 0 ? `+${diff} min longer` : `${Math.abs(diff)} min shorter`;
}

export function buildMarketUniqueAnalysis(market: Market): MarketUniqueAnalysis {
  const dur = formatDuration(market.durationMinutes);
  const timeRange = getTimeRange(market);
  const catLabel = categoryLabels[market.category];
  const catStats = getSessionStats(market.category);
  const chrono = getChronologicalNeighbors(market.slug, 2);
  const concurrent = getConcurrentWindowMarkets(market, 35, 4);
  const family = getFamilySeriesMarkets(market, 6);
  const { prev, next } = getAdjacentMarkets(market.slug);
  const example = getSampleNotationExample(market);
  const pannaGroups = getAllPannaGroups();
  const refGroup =
    pannaGroups.find((g) => g.ank === example.openAnk) || pannaGroups[0];

  const variant = market.sourceOrder % 4;
  const overviewHeadings = [
    `${market.name} Satta Matka Draw Overview & Timing Profile`,
    `Inside ${market.name} Daily Result & Schedule Mechanics`,
    `${market.name} IST Schedule Context & Neighbor Comparison`,
    `Understanding ${market.name} Session Flow & Chart Structure`,
  ];
  const scheduleHeadings = [
    `${market.name} Schedule & Chronological Gaps`,
    `${market.name} Draw Specs & Session Rank`,
    `${market.name} Open & Close Window Data`,
    `${market.name} IST Timing Breakdown`,
  ];
  const notationHeadings = [
    `Sample Panna, Ank & Jodi Formula for ${market.name}`,
    `How ${market.name} Open Panna & Close Patti Combine`,
    `${market.name} Mathematical Result Notation Guide`,
    `Decoding ${market.name} Panna, Cut Ank & Final Jodi`,
  ];

  const tierDesc = market.featured
    ? 'high-demand flagship market'
    : 'regular daily market';

  const durationProfile =
    market.durationMinutes <= 60
      ? `a rapid ${dur} (${market.durationMinutes}-minute) cycle`
      : market.durationMinutes >= 150
      ? `an extended ${dur} (${market.durationMinutes}-minute) span`
      : `a ${dur} (${market.durationMinutes}-minute) draw window`;

  const durationComparison =
    market.durationMinutes === catStats.shortestDuration
      ? `${market.name} shares the fastest ${market.durationMinutes}-minute turnaround inside the ${catLabel.toLowerCase()} block.`
      : market.durationMinutes === catStats.longestDuration
      ? `${market.name} runs across the longest ${formatDuration(catStats.longestDuration)} interval seen in the ${catLabel.toLowerCase()} group.`
      : `Within the ${catLabel.toLowerCase()} bracket (which spans from ${formatDuration(catStats.shortestDuration)} up to ${formatDuration(catStats.longestDuration)}), ${market.name} sits at ${dur}.`;

  const sessionNoteByVariant = [
    `${market.name} is a ${tierDesc} ranked #${chrono.rankCategory} of ${chrono.categoryTotal} in ${catLabel} (#${chrono.rankAll} across all 188 IST slots), opening daily at ${market.openTimeDisplay} IST and closing at ${market.closeTimeDisplay} IST.`,
    `Occupying position #${chrono.rankCategory} out of ${chrono.categoryTotal} ${market.category} draws (#${chrono.rankAll} overall daily rank), ${market.name} announces Open results at ${market.openTimeDisplay} IST before wrapping up at ${market.closeTimeDisplay} IST${market.overnight ? ' past midnight on the next IST calendar day' : ''}.`,
    `In the daily 188-market IST sequence, ${market.name} enters at slot #${chrono.rankAll} (#${chrono.rankCategory} in the ${market.category} group). Opening declarations post at ${market.openTimeDisplay} IST and finalize ${dur} later at ${market.closeTimeDisplay} IST.`,
    `Tracked continuously across ${catStats.total} ${market.category} bazars, ${market.name} declares its Opening number around ${market.openTimeDisplay} IST and Closing result at ${market.closeTimeDisplay} IST (${durationProfile}).`,
  ];

  const prevGap = formatMinuteGap(market, prev);
  const nextGap = formatMinuteGap(market, next);
  const concurrentText =
    concurrent.length > 0
      ? `Concurrent draws opening near ${market.openTimeDisplay} IST include ${concurrent
          .map((m) => `${m.name} (${m.openTimeDisplay})`)
          .join(', ')}.`
      : `No overlapping draws open within 35 minutes on either side of ${market.name}.`;

  const timingAnalysis = `${market.name} follows ${durationProfile}: it begins ${prevGap} minutes after ${prev.name} (${prev.openTimeDisplay}) and precedes ${next.name} (${next.openTimeDisplay}) by ${nextGap} minutes. ${durationComparison} ${concurrentText}`;

  const familyAnalysis =
    family.length > 0
      ? `${market.name} forms part of a multi-slot family naming series alongside ${family
          .map((m) => `${m.name} (${m.openTimeDisplay})`)
          .join(', ')}. Tracking sibling sessions clarifies whether readers want the morning, afternoon, or night draw of this series.`
      : `${market.name} operates as an independent single-session market inside the ${catLabel} block rather than splitting across morning/day/night sister bazars.`;

  const chartAnalysis =
    market.hasJodiChart && market.hasPanelChart
      ? `Dedicated weekly ${market.name} Jodi Chart (00–99 pairs) and ${market.name} Panel Chart (3-digit Open and Close Patti columns) archives are linked for historical Monday-to-Sunday lookup.`
      : `${market.name} prioritizes real-time daily declaration tracking over the ${timeRange} IST window, as upstream chart tables are not published separately for this title.`;

  const sampleListStr = refGroup.single.slice(0, 6).join(', ');
  const notationWalkthroughByVariant = [
    `For format reference only: an illustrative ${market.name} entry written as ${example.fullFormat} breaks down into Open Panna ${example.openPanna} (${example.openDigits} = ${example.openRawSum} → Ank ${example.openAnk}), partial live display ${example.partialFormat} after ${market.openTimeDisplay} IST, and Close Panna ${example.closePanna} (${example.closeDigits} = ${example.closeRawSum} → Ank ${example.closeAnk}) creating Jodi ${example.jodi}.`,
    `In standard Matka notation illustrated by sample ${example.fullFormat}, summing Open digits ${example.openDigits} equals ${example.openRawSum} (Open Ank ${example.openAnk}), matching common Ank-${example.openAnk} Single Pannas like ${sampleListStr}. Close digits ${example.closeDigits} sum to ${example.closeRawSum} (Close Ank ${example.closeAnk}), completing pair ${example.jodi}.`,
    `During the live window between ${market.openTimeDisplay} and ${market.closeTimeDisplay} IST, ${market.name} transitions from unannounced (***-**-***) to open-declared (e.g., ${example.partialFormat}) and finally full close format (${example.fullFormat}), pairing Open Ank ${example.openAnk} (Cut ${refGroup.cutAnk}) with Close Ank ${example.closeAnk}.`,
    `Each complete ${market.name} Panel line holds eight digits (${example.fullFormat}): left Panna ${example.openPanna} (modulo-10 sum ${example.openAnk}), middle Jodi ${example.jodi}, and right Panna ${example.closePanna} (sum ${example.closeAnk}). Open Ank ${example.openAnk} pairs mathematically with Cut Ank ${refGroup.cutAnk}.`,
  ];

  const neighborDeltas: NeighborDelta[] = [
    ...chrono.prev.map((m, i) => ({
      market: m,
      relation: i === 0 ? 'Immediately Before' : 'Earlier Draw (-2)',
      gapMinutes: formatMinuteGap(market, m),
      durationDiff: describeDurationDiff(market, m),
    })),
    ...chrono.next.map((m, i) => ({
      market: m,
      relation: i === 0 ? 'Immediately After' : 'Later Draw (+2)',
      gapMinutes: formatMinuteGap(market, m),
      durationDiff: describeDurationDiff(market, m),
    })),
  ];

  const faqsByVariant: MarketFaq[][] = [
    [
      {
        question: `What are ${market.name} open and close result timings in IST?`,
        answer: `${market.name} opens at ${market.openTimeDisplay} IST and closes at ${market.closeTimeDisplay} IST (${dur}${market.overnight ? ', overnight next-day close' : ''}). Live verification checks sources every 60 seconds.`,
      },
      {
        question: `How does ${market.name} Ank ${example.openAnk} and Jodi ${example.jodi} calculation work?`,
        answer: `Sum the 3-digit Open Panna modulo 10 for the first Jodi digit (e.g. ${example.openPanna} → ${example.openAnk}), then repeat with Close Panna at ${market.closeTimeDisplay} IST (${example.closePanna} → ${example.closeAnk}) for Jodi ${example.jodi}.`,
      },
      {
        question: `Where can visitors inspect historical ${market.name} charts?`,
        answer:
          market.hasJodiChart && market.hasPanelChart
            ? `Use the ${market.name} Jodi Chart and Panel Chart buttons above to review past Monday–Sunday weekly outcomes.`
            : `${market.name} updates live during ${timeRange} IST directly on this page alongside ${catLabel.toLowerCase()} neighbors.`,
      },
    ],
    [
      {
        question: `When is today's ${market.name} Open Panna announced?`,
        answer: `${market.name} sits #${chrono.rankAll} in daily IST order with Open declarations scheduled around ${market.openTimeDisplay} IST (${prevGap} min after ${prev.name}).`,
      },
      {
        question: `What is the gap between ${market.name} open and close draws?`,
        answer: `The ${market.name} market stays active for ${market.durationMinutes} minutes (${dur}) until its closing Panna posts around ${market.closeTimeDisplay} IST.`,
      },
      {
        question: `Does ${market.name} include linked Jodi and Panel archives?`,
        answer:
          market.hasJodiChart && market.hasPanelChart
            ? `Yes, both 2-digit Jodi records and 3-digit Panel Patti tables are linked from this page.`
            : `Upstream archives focus on live synchronization for ${market.name}; browse related ${catLabel} pages for full chart directories.`,
      },
    ],
    [
      {
        question: `How do I verify ${market.name} live status vs stale numbers?`,
        answer: `Pages show Live only after ${market.openTimeDisplay} Open posts (${example.partialFormat}), Declared once ${market.closeTimeDisplay} Close finalizes, and Waiting (***-**-***) before draw time.`,
      },
      {
        question: `Which markets announce right around ${market.name}?`,
        answer: `Preceded by ${prev.name} (${prev.openTimeDisplay}) and followed by ${next.name} (${next.openTimeDisplay}), ${market.name} anchors slot #${chrono.rankCategory} of ${chrono.categoryTotal} in ${catLabel}.`,
      },
      {
        question: `How many Pannas belong to sample Ank ${example.openAnk} in Matka math?`,
        answer: `Every Ank (0–9) owns 22 mathematical Pannas (12 Single, 9 Double, 1 Triple); Ank ${example.openAnk} opens with Single Pannas such as ${sampleListStr} and Cut Ank ${refGroup.cutAnk}.`,
      },
    ],
    [
      {
        question: `What session category covers ${market.name} Result Today?`,
        answer: `${market.name} is classified under ${catLabel}, drawing across ${timeRange} IST with ${market.hasJodiChart ? 'full Jodi and Panel chart links' : 'live open/close updates'}.`,
      },
      {
        question: `Why does ${market.name} show ${example.partialFormat} mid-session?`,
        answer: `Between ${market.openTimeDisplay} and ${market.closeTimeDisplay} IST, the Open Panna and Open Ank are confirmed while closing digits await final declaration.`,
      },
      {
        question: `Are ${market.name} timing entries updated automatically?`,
        answer: `Yes. Cloudflare Edge HTMLRewriter injects fresh synchronized results on request alongside 60-second background updates.`,
      },
    ],
  ];

  return {
    overviewHeading: overviewHeadings[variant],
    scheduleHeading: scheduleHeadings[variant],
    notationHeading: notationHeadings[variant],
    sessionNote: sessionNoteByVariant[variant],
    timingAnalysis,
    familyAnalysis,
    chartAnalysis,
    notationWalkthrough: notationWalkthroughByVariant[variant],
    durationComparison,
    referenceAnk: refGroup.ank,
    referenceCutAnk: refGroup.cutAnk,
    referenceSinglePannas: refGroup.single,
    faqs: faqsByVariant[variant],
    rankAll: chrono.rankAll,
    rankCategory: chrono.rankCategory,
    categoryTotal: chrono.categoryTotal,
    concurrentMarkets: concurrent,
    familyMarkets: family,
    prevNeighbors: chrono.prev,
    nextNeighbors: chrono.next,
    neighborDeltas,
  };
}

export interface ChartUniqueAnalysis {
  headingMain: string;
  summaryIntro: string;
  readingGuide: string;
  structureNotes: string;
  faqs: MarketFaq[];
  example: ReturnType<typeof getSampleNotationExample>;
  chronoRank: number;
  categoryRank: number;
  categoryTotal: number;
  cutAnk: number;
  singleSubset: string[];
}

export function buildChartUniqueAnalysis(
  market: Market,
  type: 'jodi' | 'panel'
): ChartUniqueAnalysis {
  const dur = formatDuration(market.durationMinutes);
  const timeRange = getTimeRange(market);
  const catLabel = categoryLabels[market.category];
  const chrono = getChronologicalNeighbors(market.slug, 1);
  const { prev, next } = getAdjacentMarkets(market.slug);
  const example = getSampleNotationExample(market);
  const groups = getAllPannaGroups();
  const refGroup =
    groups.find((g) => g.ank === (type === 'jodi' ? example.openAnk : example.closeAnk)) ||
    groups[0];
  const variant = market.sourceOrder % 3;

  if (type === 'jodi') {
    const headings = [
      `How to Read & Verify ${market.name} Jodi Chart Records`,
      `${market.name} Weekly Jodi Pair Format (${timeRange} IST)`,
      `Understanding Two-Digit ${market.name} Jodi Columns`,
    ];
    return {
      headingMain: headings[variant],
      chronoRank: chrono.rankAll,
      categoryRank: chrono.rankCategory,
      categoryTotal: chrono.categoryTotal,
      cutAnk: refGroup.cutAnk,
      singleSubset: refGroup.single.slice(0, 6),
      example,
      summaryIntro: `${market.name} Jodi Chart archives weekly two-digit pair results (00–99) generated across the ${timeRange} IST ${catLabel.toLowerCase()} slot (#${chrono.rankCategory} of ${chrono.categoryTotal} in session; #${chrono.rankAll} overall).`,
      readingGuide: `Every Monday–Sunday cell in the ${market.name} Jodi table pairs the Open Ank (${market.openTimeDisplay} IST sum mod 10, e.g. ${example.openAnk} from ${example.openPanna}) on the left with the Close Ank (${market.closeTimeDisplay} IST sum mod 10, e.g. ${example.closeAnk} from ${example.closePanna}) on the right, forming Jodi ${example.jodi}.`,
      structureNotes: `Positioned between ${prev.name} (${prev.openTimeDisplay}) and ${next.name} (${next.openTimeDisplay}), ${market.name} wraps up in ${dur}. Paired digits with Cut Ank ${refGroup.cutAnk} and Single Pannas such as ${refGroup.single.slice(0, 4).join(', ')} appear cleanly when expanding into the full Panel table.`,
      faqs: [
        {
          question: `What do the two digits inside ${market.name} Jodi Chart cells indicate?`,
          answer: `Left digit = Open Ank declared around ${market.openTimeDisplay} IST; right digit = Close Ank finalized at ${market.closeTimeDisplay} IST.`,
        },
        {
          question: `How does ${market.name} Jodi compare to its Panel archive?`,
          answer: `The ${market.name} Jodi view highlights compact 2-digit outcomes (${example.jodi}), whereas the ${market.name} Panel view preserves complete 3-digit Opening and Closing Pannas (${example.fullFormat}).`,
        },
      ],
    };
  }

  const panelHeadings = [
    `How to Read the ${market.name} Panel & Patti Chart`,
    `${market.name} Open & Close Panna Column Layout (${dur})`,
    `Weekly ${market.name} Patti Archive Structure Explained`,
  ];

  return {
    headingMain: panelHeadings[variant],
    chronoRank: chrono.rankAll,
    categoryRank: chrono.rankCategory,
    categoryTotal: chrono.categoryTotal,
    cutAnk: refGroup.cutAnk,
    singleSubset: refGroup.single.slice(0, 6),
    example,
    summaryIntro: `${market.name} Panel Chart (also referenced as ${market.name} Patti or Panna Chart) documents historical weekly Panna & Jodi tables across the ${dur} ${catLabel.toLowerCase()} session (${timeRange} IST).`,
    readingGuide: `Inside each weekly ${market.name} Panel row, three parts capture every active weekday: vertical Open Panna announced at ${market.openTimeDisplay} IST (sample ${example.openPanna}), bold central Jodi (${example.jodi}), and vertical Close Panna finalized at ${market.closeTimeDisplay} IST (sample ${example.closePanna}).`,
    structureNotes: `Running ${market.durationMinutes} minutes between ${prev.name} and ${next.name}, ${market.name} entries follow standard 220-Patti ordering where digits like ${refGroup.single.slice(0, 5).join(', ')} correspond to Ank ${refGroup.ank} (Cut Ank ${refGroup.cutAnk}).`,
    faqs: [
      {
        question: `What distinguishes ${market.name} Panel Chart from ${market.name} Jodi Chart?`,
        answer: `The ${market.name} Panel record retains both vertical 3-digit Opening and Closing Pannas around each Jodi (${example.fullFormat}), while the Jodi archive lists only 2-digit pairs (${example.jodi}).`,
      },
      {
        question: `When do today's ${market.name} Panna digits enter historical charts?`,
        answer: `Live numbers synchronize at ${market.openTimeDisplay} (Open) and ${market.closeTimeDisplay} IST${market.overnight ? ' next calendar morning' : ' (Close)'} on the ${market.name} Result page before joining weekly Panel archives.`,
      },
    ],
  };
}
