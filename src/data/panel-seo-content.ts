export interface PanelSeoLink {
  label: string;
  href: string;
}

export interface PanelSeoTable {
  headers: string[];
  rows: string[][];
}

export interface PanelSeoSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: PanelSeoTable;
  links?: PanelSeoLink[];
}

export interface PanelSeoImage {
  src: string;
  src640?: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

export interface PanelSeoArticle {
  focusKeyword: string;
  titleBadge: string;
  intro: string;
  image?: PanelSeoImage;
  sections: PanelSeoSection[];
  regionalHeading: string;
  regionalText: string;
}

export const PANEL_SEO_CONTENT: Record<string, PanelSeoArticle> = {
  kalyan: {
    focusKeyword: 'Kalyan Result',
    titleBadge: 'Complete 2027 Kalyan Guide',
    intro:
      'Kalyan Result Today and the 2027 Kalyan Panel Chart sit together on this single fast page so readers never bounce between separate links. During the 3:45 PM – 5:45 PM IST draw window, the live Open Panna, middle Jodi, and Close Patti update at the top while the chronological Monday–Saturday archive sits directly below.',
    image: {
      src: '/images/panel/kalyan-result.webp?v=2',
      src640: '/images/panel/kalyan-result-640.webp?v=2',
      width: 1200,
      height: 675,
      alt: 'Kalyan Result Today and 2027 Kalyan Panel Chart banner (3:45 PM – 5:45 PM IST)',
      caption:
        'Kalyan Result Today (3:45 PM – 5:45 PM IST, Mon–Sat) — Live Open Panna, Jodi & 2027 Kalyan Panel Chart guide.',
    },
    sections: [
      {
        id: 'kalyan-timing-window',
        heading: 'Kalyan Result Today Timings & Live Status States (IST)',
        paragraphs: [
          'Kalyan is the flagship afternoon draw in India, operating six days a week from Monday to Saturday with Sunday closed. Opening declarations typically post around 3:45 PM IST, followed by closing declarations near 5:45 PM IST—a compact two-hour window.',
          'Each status pill above reflects real draw progression instead of cached placeholder digits. Reading the pill alongside the three-part number confirms whether today’s declaration is still pending, mid-session, or finalized.',
        ],
        table: {
          headers: ['Status Pill', 'Typical Display', 'IST Window', 'What It Means'],
          rows: [
            ['WAITING', '***-**-***', 'Before 3:45 PM', 'No result declared yet for the active Monday–Saturday draw.'],
            ['LIVE', '459-8*-***', '3:45 PM – 5:45 PM', 'Open Panna and Open Ank are confirmed; Close Patti is awaited.'],
            ['DECLARED', '459-80-460', 'After 5:45 PM', 'Full 3-digit Open, 2-digit Jodi, and 3-digit Close are locked for the day.'],
          ],
        },
        links: [
          { label: 'Kalyan Jodi Chart 2027', href: '/jodi-chart/kalyan/' },
          { label: '42-Market IST Time Table', href: '/satta-matka-time-table/' },
        ],
      },
      {
        id: 'kalyan-panel-math',
        heading: 'How to Read Kalyan Panel Chart & Modulo-10 Panna Math',
        paragraphs: [
          'Every weekly row inside the Kalyan Panel Chart contains one date range cell on the left followed by six day blocks (Mon through Sat). Each day block splits into three columns: a vertical 3-digit Open Panna, a bold 2-digit Jodi, and a vertical 3-digit Close Panna.',
          'You can audit any historical cell in seconds using modulo-10 addition (keep only the last digit of the sum). For example, if Open Panna 459 sums to 18, the Open Ank is 8; if Close Panna 460 sums to 10, the Close Ank is 0—forming Jodi 80.',
        ],
        bullets: [
          'Single Panna (120 valid sets): three distinct digits in canonical ascending order with 0 placed last (e.g., 127, 359, 460).',
          'Double Panna (90 valid sets): one repeated digit (e.g., 118, 226, 449) drawn evenly across Ank groups 0–9.',
          'Triple Panna (10 valid sets): all three digits match (000, 111, …, 999); always check the full 220 Patti table when verifying rare triples.',
          'Red Jodi Highlighting: flags double pairs (00, 11, …, 99) and cut/mirror pairs whose digits differ by 5 (05, 50, 16, 61, 27, 72, 38, 83, 49, 94).',
        ],
        links: [
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
          { label: 'How to Read Matka Result', href: '/how-to-read-matka-result/' },
        ],
      },
      {
        id: 'kalyan-series-comparison',
        heading: 'Kalyan vs Kalyan Morning vs Kalyan Night & Rajdhani Comparison',
        paragraphs: [
          'Readers searching for Kalyan Matka frequently mix up three separate markets that carry the Kalyan name, plus the paired night draw Rajdhani Night. Comparing their trading days and IST hours prevents logging an outcome into the wrong chart.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Schedule', 'Session'],
          rows: [
            ['Kalyan Morning', '11:59 AM – 12:59 PM', 'Mon–Sun (7 Days)', 'Morning'],
            ['Kalyan (Flagship)', '3:45 PM – 5:45 PM', 'Mon–Sat (6 Days)', 'Day'],
            ['Kalyan Night', '9:40 PM – 11:40 PM', 'Mon–Fri (5 Days)', 'Night'],
            ['Rajdhani Night', '9:35 PM – 11:45 PM', 'Mon–Fri (5 Days)', 'Night'],
          ],
        },
        links: [
          { label: 'Kalyan Morning Result & Panel', href: '/panel-chart/kalyan-morning/' },
          { label: 'Kalyan Night Result & Panel', href: '/panel-chart/kalyan-night/' },
          { label: 'Kalyan vs Rajdhani Night Chart', href: '/kalyan-chart-vs-rajdhani-night-chart/' },
        ],
      },
      {
        id: 'kalyan-final-ank-cut',
        heading: 'Using Kalyan Final Ank, Golden Ank & Cut Ank (±5) References',
        paragraphs: [
          'When comparing past Kalyan Panel Chart rows, many readers cross-check the latest Final Ank and Cut/Mirror digit ((Ank + 5) mod 10). That arithmetic pair links 0↔5, 1↔6, 2↔7, 3↔8, and 4↔9 across both Jodi and Patti records.',
          'Our daily statistical tools calculate weekday frequency snapshots only—never leaked numbers, paid "fix game" tips, or guaranteed outcomes. Treat every guessing page strictly as an informational pattern reference.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Multilingual Kalyan Search & Chart Access (Hindi & Kannada)',
    regionalText:
      'Readers searching Kalyan Matka Satta, Kalyan Open Matka Satta, DPBoss Kalyan Chart, Kalyan Chart Fix 143, कल्याण रिजल्ट, कल्याण पैनल चार्ट, डीपी बॉस, कल्याण गोल्डन अंक, or Kannada query ಕಲ್ಯಾಣಿ ಓಪನ್ ಚಾರ್ಟ್ can bookmark this unified page for free, login-free 2027 updates. Click "Show Full Chart (Old Years)" anytime inside the table controls to expand older weekly records beyond the default latest-years view.',
  },

  'kalyan-night': {
    focusKeyword: 'Kalyan Night Result',
    titleBadge: '2027 Kalyan Night Guide',
    intro:
      'Kalyan Night Result Today and the 2027 Kalyan Night Panel Chart load together on one mobile-ready page covering the 9:40 PM – 11:40 PM IST Monday–Friday draw. Follow live evening status updates at the top and verify 5-day Open Panna, Jodi, and Close Patti columns directly below.',
    image: {
      src: '/images/panel/kalyan-night-result.webp?v=2',
      src640: '/images/panel/kalyan-night-result-640.webp?v=2',
      width: 1200,
      height: 675,
      alt: 'Kalyan Night Result Today and 2027 Panel Chart banner (9:40 PM – 11:40 PM IST)',
      caption:
        'Kalyan Night Result Today (9:40 PM – 11:40 PM IST, Mon–Fri) — 5-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'kalyan-night-schedule',
        heading: 'Kalyan Night Result Timings & 5-Day Weekly Calendar',
        paragraphs: [
          'Unlike the flagship afternoon Kalyan draw (Monday–Saturday) or Kalyan Morning (Monday–Sunday), Kalyan Night follows a strict five-day Monday–Friday schedule. Both Saturday and Sunday stay closed with no evening declaration.',
          'Open Panna numbers generally appear near 9:40 PM IST, followed by closing Jodi and Close Patti around 11:40 PM IST—just five minutes after Rajdhani Night opens and 20 minutes before Main Bazar begins.',
        ],
        table: {
          headers: ['Comparison Point', 'Kalyan Night', 'Kalyan (Day)', 'Main Bazar'],
          rows: [
            ['Open – Close (IST)', '9:40 PM – 11:40 PM', '3:45 PM – 5:45 PM', '10:00 PM – 12:10 AM (+1d)'],
            ['Draw Length', '120 minutes', '120 minutes', '130 minutes'],
            ['Trading Days', 'Mon–Fri (5 Days)', 'Mon–Sat (6 Days)', 'Mon–Fri (5 Days)'],
            ['Weekend Draws', 'Closed Sat & Sun', 'Closed Sun only', 'Closed Sat & Sun'],
          ],
        },
        links: [
          { label: 'Kalyan Night Jodi Chart 2027', href: '/jodi-chart/kalyan-night/' },
          { label: 'Night Markets Live Hub', href: '/night-markets/' },
        ],
      },
      {
        id: 'kalyan-night-panel-layout',
        heading: 'How to Read the 5-Column Kalyan Night Panel Chart',
        paragraphs: [
          'Because Kalyan Night trades five nights a week, each Panel row carries wider horizontal breathing room than 6-day or 7-day charts. Every row pairs the weekly Monday–Friday date span with five day blocks containing vertical Open Panna, central bold Jodi, and vertical Close Panna.',
          'To confirm arithmetic accuracy, add the three digits of any Open Panna and keep the units digit for the left Jodi numeral, then repeat for Close Panna. Double pairs (00–99 repeats) and ±5 cut pairs render in red so repeated weekly clusters stand out quickly.',
        ],
        bullets: [
          'Use the "Go to Bottom" button above the table to jump straight to the latest 2027 week without long thumb scrolling.',
          'Switch to the companion 2-digit Jodi view when scanning only 00–99 pair repeats or gap cycles.',
          'Click "Show Full Chart (Old Years)" whenever you want the complete multi-year archive loaded into the table.',
        ],
        links: [
          { label: 'Jodi Chart vs Panel Chart', href: '/jodi-chart-vs-panel-chart/' },
          { label: '220 Matka Panna List', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'kalyan-night-neighbors',
        heading: 'Concurrent Night Draws & Series Cross-Checks',
        paragraphs: [
          'Several major night markets run alongside Kalyan Night between 9:35 PM and 12:10 AM IST, including Rajdhani Night (9:35 PM), Old Main Mumbai (9:35 PM), Ratan Khatri (9:40 PM), and Main Bazar (10:00 PM). Checking the exact market label avoids confusing two similarly timed night closes.',
          'Statistical readers comparing same-weekday frequency often review Final Ank 143 and Today Golden Ank alongside afternoon Kalyan closes. All published insights remain strictly informational with zero paid-tip claims.',
        ],
        links: [
          { label: 'Rajdhani Night Result & Panel', href: '/panel-chart/rajdhani-night/' },
          { label: 'Main Bazar Result & Panel', href: '/panel-chart/main-bazar/' },
          { label: 'Final Ank 143 Live Table', href: '/final-ank/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Kalyan Night',
    regionalText:
      'Followers searching Kalyan Night Matka, Kalyan Night Patti Chart, Kalyan Night Final Ank, DPBoss Kalyan Night, कल्याण नाइट रिजल्ट, or कल्याण नाइट पैनल चार्ट can check both tonight’s live draw and historical 5-day archives here free of charge with zero login.',
  },

  'main-bazar': {
    focusKeyword: 'Main Bazar Result',
    titleBadge: '2027 Main Bazar Guide',
    intro:
      'Main Bazar Result Today and the 2027 Main Bazar Panel Chart combine live overnight declarations (10:00 PM – 12:10 AM IST) with clean Monday–Friday Patti archives. Check real-time Open, Jodi, and post-midnight Close numbers directly above the weekly table.',
    image: {
      src: '/images/panel/main-bazar-result.webp?v=2',
      src640: '/images/panel/main-bazar-result-640.webp?v=2',
      width: 1200,
      height: 675,
      alt: 'Main Bazar Result Today and 2027 Panel Chart banner (10:00 PM – 12:10 AM IST)',
      caption:
        'Main Bazar Result Today (10:00 PM – 12:10 AM IST, Mon–Fri overnight) — Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'main-bazar-overnight',
        heading: 'Main Bazar Result Overnight Rollover & 5-Day Schedule',
        paragraphs: [
          'Main Bazar is the classic late-night capstone of the Indian Satta Matka calendar. Its Open Panna posts around 10:00 PM IST and its Close Patti finalizes after midnight at approximately 12:10 AM IST on the following calendar day.',
          'Because Friday night’s closing declaration lands early Saturday morning, readers always log that row under Friday inside the Monday–Friday Panel table. Saturday night and Sunday night do not publish Main Bazar draws.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Days Open', 'Overnight Close'],
          rows: [
            ['Main Bazar (Flagship Night)', '10:00 PM – 12:10 AM', 'Mon–Fri (5d)', 'Yes (+1 day)'],
            ['Main Bazar Day', '3:35 PM – 5:35 PM', 'Mon–Sat (6d)', 'No'],
            ['Main Bazar Night (Early)', '7:00 PM – 8:00 PM', 'Mon–Sun (7d)', 'No'],
            ['MH13 MAIN BAZAR (Manual)', '4:00 PM – 6:00 PM', 'Mon–Sun (7d)', 'No (Lottery 8 PM)'],
          ],
        },
        links: [
          { label: 'Main Bazar Jodi Chart 2027', href: '/jodi-chart/main-bazar/' },
          { label: 'Night Markets Live Hub', href: '/night-markets/' },
        ],
      },
      {
        id: 'main-bazar-reading-guide',
        heading: 'Reading Main Bazar Panel Chart & Verifying Patti Totals',
        paragraphs: [
          'Every weekly Main Bazar Panel Chart line shows a Monday–Friday date range followed by five daily blocks: Open Panna, bold middle Jodi, and Close Panna. Because Main Bazar carries 5 weekday columns, each vertical 3-digit stack stays crisp on compact mobile screens.',
          'Verify any published line using modulo-10 math. For example, Open 128 sums to 11 (Open Ank 1), Close 458 sums to 17 (Close Ank 7), confirming Jodi 17. Red numbers mark double Jodis and ±5 cut pairs such as 05, 16, 27, 38, and 49.',
        ],
        bullets: [
          'Confirm the market badge reads Main Bazar (10:00 PM – 12:10 AM) rather than Main Bazar Day or Main Bazar Night.',
          'During 10:00 PM – 12:10 AM IST, status shows LIVE with a partial Open format (e.g., 128-1*-***).',
          'Use the companion 2-digit Main Bazar Jodi Chart for rapid 00–99 pattern scans across recent weeks.',
        ],
        links: [
          { label: 'How to Read Matka Result', href: '/how-to-read-matka-result/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'main-bazar-cross-links',
        heading: 'Pairing Main Bazar With Afternoon & Late-Night Anchors',
        paragraphs: [
          'Many daily readers track the three-step weekday progression from Kalyan (3:45 PM) to Rajdhani Night (9:35 PM) and finally Main Bazar (10:00 PM). Our free guessing reference and Final Ank board summarize weekday statistical frequencies without login or paid guarantees.',
        ],
        links: [
          { label: 'Kalyan Result & Panel Chart', href: '/panel-chart/kalyan/' },
          { label: 'Rajdhani Night Result & Panel', href: '/panel-chart/rajdhani-night/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Alternate Main Bazar Search Terms',
    regionalText:
      'Whether searching Main Bazar Chart, Main Bazar Night Result, DPBoss Main Bazar Panel, Final Ank Main Bazar, मेन बाजार रिजल्ट, or मेन बाजार पैनल चार्ट, this unified page delivers real-time IST status alongside organized 2027 weekly tables.',
  },

  'milan-day': {
    focusKeyword: 'Milan Day Result',
    titleBadge: '2027 Milan Day Guide',
    intro:
      'Milan Day Result Today and the 2027 Day Milan Panel Chart are unified here for the popular 3:05 PM – 5:05 PM IST Monday–Saturday window. View live afternoon Open, Jodi, and Close Patti updates at the top with full weekly records underneath.',
    image: {
      src: '/images/panel/milan-day-result.webp?v=2',
      src640: '/images/panel/milan-day-result-640.webp?v=2',
      width: 1200,
      height: 675,
      alt: 'Milan Day Result Today and 2027 Panel Chart banner (3:05 PM – 5:05 PM IST)',
      caption:
        'Milan Day Result Today (3:05 PM – 5:05 PM IST, Mon–Sat) — Day Milan Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'milan-day-timing',
        heading: 'Milan Day Result Window & Milan Series Disambiguation',
        paragraphs: [
          'Milan Day opens 40 minutes before flagship Kalyan and closes 40 minutes earlier, creating the busiest afternoon bridge on the Indian Matka schedule. It operates six days a week (Monday–Saturday) and remains closed every Sunday.',
          'Three distinct Milan-branded markets run daily, so matching exact IST hours ensures clean chart lookups across morning, afternoon, and night sessions.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Days', 'Session'],
          rows: [
            ['Milan Morning', '10:30 AM – 11:30 AM', 'Mon–Sun (7 Days)', 'Morning'],
            ['Milan Day (This Page)', '3:05 PM – 5:05 PM', 'Mon–Sat (6 Days)', 'Day'],
            ['Milan Night', '9:05 PM – 11:05 PM', 'Mon–Sat (6 Days)', 'Night'],
          ],
        },
        links: [
          { label: 'Milan Day Jodi Chart 2027', href: '/jodi-chart/milan-day/' },
          { label: 'Milan Night Result & Panel', href: '/panel-chart/milan-night/' },
          { label: 'Milan Morning Result & Panel', href: '/panel-chart/milan-morning/' },
        ],
      },
      {
        id: 'milan-day-chart-guide',
        heading: 'How to Read Day Milan Chart (Open Panna, Jodi & Close Patti)',
        paragraphs: [
          'Inside the 6-column Milan Day Panel Chart, each Monday–Saturday row breaks down into vertical 3-digit Open Panna, central 2-digit Jodi, and vertical 3-digit Close Patti. Every single cell stays aligned across fixed percentage columns for smooth mobile reading.',
          'Apply modulo-10 math to confirm any historical record: Open 138 sums to 12 (Open Ank 2), Close 560 sums to 11 (Close Ank 1), yielding Jodi 21. Red styling spotlights double pairs (00–99 repeats) and ±5 cut pairs.',
        ],
        bullets: [
          'Check the Summary Stats bar above the table for live window span, top repeating Jodis, red-pair percentage, and latest declared pair.',
          'Compare afternoon Milan Day outcomes with Time Bazar (1:05 PM) and Rajdhani Day (3:15 PM) for full Day-session coverage.',
          'Jump straight to the 2-digit Jodi grid when scanning pure 00–99 frequency runs.',
        ],
        links: [
          { label: 'Time Bazar Result & Panel', href: '/panel-chart/time-bazar/' },
          { label: 'Rajdhani Day Result & Panel', href: '/panel-chart/rajdhani-day/' },
          { label: 'Day Markets Live Hub', href: '/day-markets/' },
        ],
      },
      {
        id: 'milan-day-tools',
        heading: 'Daily Golden Ank, Final Ank & OTC Reference Links',
        paragraphs: [
          'Readers inspecting Milan Day Chart patterns regularly verify daily Cut Ank pairs (0↔5, 1↔6, 2↔7, 3↔8, 4↔9) alongside the live Final Ank table and canonical 220 Panna groupings. All tools remain free, transparent, and strictly informational.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Popular Day Milan Chart Search Variants',
    regionalText:
      'Whether searching Day Milan Chart, Day Milan Matka Chart, Milan Chart Day, DPBoss Milan Day, मिलन डे रिजल्ट, or मिलन डे पैनल चार्ट, this unified 2027 page merges live afternoon results with structured Monday–Saturday archives.',
  },

  'rajdhani-night': {
    focusKeyword: 'Rajdhani Night Result',
    titleBadge: '2027 Rajdhani Night Guide',
    intro:
      'Rajdhani Night Result Today and the 2027 Rajdhani Night Panel Chart live together on one fast page for the 9:35 PM – 11:45 PM IST Monday–Friday session. Track live evening Open–Close declarations above and browse organized 5-day Patti archives below.',
    image: {
      src: '/images/panel/rajdhani-night-result.webp?v=2',
      src640: '/images/panel/rajdhani-night-result-640.webp?v=2',
      width: 1200,
      height: 675,
      alt: 'Rajdhani Night Result Today and 2027 Panel Chart banner (9:35 PM – 11:45 PM IST)',
      caption:
        'Rajdhani Night Result Today (9:35 PM – 11:45 PM IST, Mon–Fri) — 5-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'rajdhani-night-timing',
        heading: 'Rajdhani Night Result Schedule & 130-Minute Draw Span',
        paragraphs: [
          'Rajdhani Night runs Monday through Friday on a slightly extended 130-minute window—opening around 9:35 PM IST and closing around 11:45 PM IST. Both Saturday and Sunday stay closed, keeping its weekly grid cleanly aligned with Kalyan Night and Main Bazar.',
          'Readers following both Rajdhani sessions should note that Rajdhani Day runs 3:15 PM – 5:15 PM IST six days a week (Mon–Sat), whereas Rajdhani Night trades five weekday nights only.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Duration', 'Weekly Days'],
          rows: [
            ['Rajdhani Day', '3:15 PM – 5:15 PM', '120 min', 'Mon–Sat (6d)'],
            ['Rajdhani Night (This Page)', '9:35 PM – 11:45 PM', '130 min', 'Mon–Fri (5d)'],
            ['Kalyan Night', '9:40 PM – 11:40 PM', '120 min', 'Mon–Fri (5d)'],
            ['Kalyan (Day Anchor)', '3:45 PM – 5:45 PM', '120 min', 'Mon–Sat (6d)'],
          ],
        },
        links: [
          { label: 'Rajdhani Night Jodi Chart 2027', href: '/jodi-chart/rajdhani-night/' },
          { label: 'Rajdhani Day Result & Panel', href: '/panel-chart/rajdhani-day/' },
          { label: 'Kalyan vs Rajdhani Night Chart', href: '/kalyan-chart-vs-rajdhani-night-chart/' },
        ],
      },
      {
        id: 'rajdhani-night-reading',
        heading: 'How to Read Rajdhani Night Panel Chart & Pair With Kalyan',
        paragraphs: [
          'Because Rajdhani Night draws Monday–Friday, each row aligns side by side with Kalyan Night and Main Bazar week numbers. Vertical 3-digit Open and Close Pannas frame each bold central 2-digit Jodi, while red cells mark doubles and ±5 cut pairs.',
          'When comparing afternoon Kalyan (6-day table) against Rajdhani Night (5-day table), always match explicit calendar dates inside the left date column—never count Saturday columns from Kalyan into Rajdhani rows.',
        ],
        bullets: [
          'Double-check Open Ank modulo-10 math before logging any weekday transition.',
          'Use the companion Rajdhani Night Jodi Chart when checking 00–99 pair repeats on a phone.',
          'Review the live Summary Stats strip above the table for top repeating Jodis and red-pair share.',
        ],
        links: [
          { label: 'Kalyan Result & Panel Chart', href: '/panel-chart/kalyan/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'rajdhani-night-otc',
        heading: 'Final Ank, Cut Ank (±5) & Free Guessing Reference',
        paragraphs: [
          'Weekday statistical patterns across Rajdhani Night link naturally to Today Golden Ank, Final Ank 143, and our free OTC guessing board. Every formula published here reflects arithmetic and historical frequency only—never guaranteed outcomes.',
        ],
        links: [
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Alternate Rajdhani Night Search Terms',
    regionalText:
      'Readers searching Rajdhani Chart, DPBoss Rajdhani Night, Rajdhani Night Patti Record, राजधानी नाइट रिजल्ट, or राजधानी नाइट पैनल चार्ट can check live draws and clean 2027 archives on this single page without popups or login.',
  },

  sridevi: {
    focusKeyword: 'Sridevi Result',
    titleBadge: '2027 Sridevi Guide',
    intro:
      'Sridevi Result Today and the 2027 Sridevi Panel Chart come together here covering the flagship 11:35 AM – 12:35 PM IST 7-day morning session. Watch real-time Open, Jodi, and Close Patti updates at the top and inspect Monday–Sunday archives below.',
    image: {
      src: '/images/panel/sridevi-result.webp?v=2',
      src640: '/images/panel/sridevi-result-640.webp?v=2',
      width: 1200,
      height: 675,
      alt: 'Sridevi Result Today and 2027 Panel Chart banner (11:35 AM – 12:35 PM IST)',
      caption:
        'Sridevi Result Today (11:35 AM – 12:35 PM IST, Mon–Sun) — 7-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'sridevi-series',
        heading: 'Sridevi Result Window & Complete 4-Market Sridevi Series',
        paragraphs: [
          'Sridevi is the core 7-day morning draw running Monday through Sunday with no weekend holidays. Its compact 60-minute cycle—11:35 AM IST Open to 12:35 PM IST Close—bridges early morning openers into the afternoon Day session.',
          'Because four active markets share the Sridevi name, confirming exact IST draw hours ensures you read the right Jodi and Panel archive every time.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Duration', 'Schedule'],
          rows: [
            ['Sridevi Morning', '10:10 AM – 11:10 AM', '60 min', 'Mon–Sun (7d)'],
            ['Sridevi (Flagship)', '11:35 AM – 12:35 PM', '60 min', 'Mon–Sun (7d)'],
            ['Sridevi Day', '1:35 PM – 2:35 PM', '60 min', 'Mon–Sun (7d)'],
            ['Sridevi Night', '7:15 PM – 8:15 PM', '60 min', 'Mon–Sun (7d)'],
          ],
        },
        links: [
          { label: 'Sridevi Jodi Chart 2027', href: '/jodi-chart/sridevi/' },
          { label: 'Sridevi Day Result & Panel', href: '/panel-chart/sridevi-day/' },
          { label: 'Sridevi Night Result & Panel', href: '/panel-chart/sridevi-night/' },
          { label: 'Morning Markets Live Hub', href: '/morning-markets/' },
        ],
      },
      {
        id: 'sridevi-chart-guide',
        heading: 'How to Read the 7-Day Sridevi Panel Chart',
        paragraphs: [
          'Every weekly row inside the Sridevi Panel Chart lists all seven days from Monday through Sunday—no blank weekend breaks. Each day cell displays vertical 3-digit Open Panna, central bold 2-digit Jodi, and vertical 3-digit Close Patti.',
          'Check modulo-10 math quickly: Open 238 sums to 13 (Open Ank 3), Close 470 sums to 11 (Close Ank 1), forming Jodi 31. Red highlights automatically mark double Jodis and ±5 cut pairs across the entire 2027 archive.',
        ],
        bullets: [
          'Because Sridevi wraps in 60 minutes, mid-session LIVE updates turn to DECLARED swiftly after 12:35 PM IST.',
          'Verify whether you need Sridevi (11:35 AM), Sridevi Morning (10:10 AM), or Sridevi Day (1:35 PM) before comparing rows.',
          'Pair the weekly table with the compact 2-digit Sridevi Jodi Chart on smaller mobile screens.',
        ],
        links: [
          { label: 'Sridevi Morning Result & Panel', href: '/panel-chart/sridevi-morning/' },
          { label: 'How to Read Matka Result', href: '/how-to-read-matka-result/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'sridevi-otc-links',
        heading: 'Morning OTC, Golden Ank & Final Ank Cross-Checks',
        paragraphs: [
          'Early-day readers frequently cross-check Sridevi against Karnataka Day (10:00 AM), Milan Morning (10:30 AM), Madhuri (11:45 AM), and Kalyan Morning (11:59 AM), alongside daily Golden Ank and Final Ank 143 references—strictly informational, zero paid tips.',
        ],
        links: [
          { label: 'Kalyan Morning Result & Panel', href: '/panel-chart/kalyan-morning/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Alternate Sridevi Chart Search Terms',
    regionalText:
      'Followers searching Sridevi Chart, Sridevi Matka Chart Panel, Sridevi Day Chart, Sridevi Night Chart, श्रीदेवी रिजल्ट, or श्रीदेवी पैनल चार्ट can view live 7-day updates and chronological 2027 records right here free of charge.',
  },

  'mh13-main-bazar': {
    focusKeyword: 'MH13 MAIN BAZAR Result',
    titleBadge: '2027 MH13 MAIN BAZAR Guide',
    intro:
      'MH13 MAIN BAZAR Result Today and the 2027 MH13 MAIN BAZAR Panel Chart live together on this single page covering the daily 4:00 PM – 6:00 PM IST window plus the 8:00 PM Lottery Tickets draw (000–999). Track live afternoon declarations above and browse 7-day Monday–Sunday Patti records underneath.',
    image: {
      src: '/images/panel/mh13-main-bazar-result.webp',
      src640: '/images/panel/mh13-main-bazar-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'MH13 MAIN BAZAR Result Today and 2027 Panel Chart banner (4:00 PM – 6:00 PM IST)',
      caption:
        'MH13 MAIN BAZAR Result Today (4:00 PM – 6:00 PM IST, Mon–Sun) & 8:00 PM Lottery (000–999) — 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'mh13-schedule-lottery',
        heading: 'MH13 MAIN BAZAR Result Timings & 8:00 PM Lottery Schedule',
        paragraphs: [
          'MH13 MAIN BAZAR operates seven days a week from Monday through Sunday with no weekend off-days. Afternoon Open declarations post around 4:00 PM IST, followed by Close Patti and final 2-digit Jodi around 6:00 PM IST—just 15 minutes after flagship Kalyan opens and wraps.',
          'Unlike automated afternoon bazars that end after Close Patti, MH13 MAIN BAZAR also runs a dedicated daily Lottery Tickets session spanning numbers 000 to 999 at 8:00 PM IST, displayed in the Lottery bar right above the chart table.',
        ],
        table: {
          headers: ['Session Stage', 'Display Format', 'IST Timing', 'Weekly Days'],
          rows: [
            ['Open Draw', '3-digit Panna & 1-digit Ank', '4:00 PM IST', 'Mon–Sun (7 Days)'],
            ['Close Draw', '3-digit Panna & 2-digit Jodi', '6:00 PM IST', 'Mon–Sun (7 Days)'],
            ['Lottery Tickets', '000 to 999 Number bar', '8:00 PM IST', 'Mon–Sun (7 Days)'],
            ['Panel Archive', 'Weekly Mon–Sun Patti row', 'After 6:00 PM', 'Auto-saved daily'],
          ],
        },
        links: [
          { label: 'MH13 MAIN BAZAR Jodi Chart', href: '/jodi-chart/mh13-main-bazar/' },
          { label: 'Day Markets Live Hub', href: '/day-markets/' },
        ],
      },
      {
        id: 'mh13-panel-math',
        heading: 'How to Read the 7-Day MH13 MAIN BAZAR Panel Chart',
        paragraphs: [
          'Each weekly row in the MH13 MAIN BAZAR Panel Chart pairs a left Monday–Sunday date range with seven daily blocks. Every cell displays vertical 3-digit Open Panna on the left, bold central 2-digit Jodi, and vertical 3-digit Close Panna on the right.',
          'Confirm any saved record in seconds using modulo-10 arithmetic (keep the last digit of the sum). For example, Open Panna 249 sums to 15 (Open Ank 5) and Close Panna 368 sums to 17 (Close Ank 7), forming Jodi 57. Red entries highlight doubles (00–99 repeats) and ±5 cut pairs.',
        ],
        bullets: [
          'Live Status States: WAITING (***-**-***) before 4:00 PM, LIVE (249-5*-***) during 4:00–6:00 PM, and DECLARED once Close posts at 6:00 PM IST.',
          '7-Day Continuity: unlike 5-day or 6-day Main Bazar tables, every weekend Saturday and Sunday cell holds a live entry.',
          'One-Tap Switch: move between full 3-digit Panel Patti rows and compact 2-digit Jodi archives with zero login or popup blockers.',
        ],
        links: [
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
          { label: 'How to Read Matka Result', href: '/how-to-read-matka-result/' },
        ],
      },
      {
        id: 'mh13-vs-main-bazar',
        heading: 'MH13 MAIN BAZAR vs Main Bazar Day, Main Bazar Night & Flagship Main Bazar',
        paragraphs: [
          'Four active markets carry the Main Bazar name on this site, so checking exact IST timings prevents comparing the wrong weekly row. MH13 MAIN BAZAR is the 4:00–6:00 PM 7-day Solapur/MH13 edition with a nightly 8:00 PM lottery ticket draw.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Schedule', 'Extra Feature'],
          rows: [
            ['MH13 MAIN BAZAR (This Page)', '4:00 PM – 6:00 PM', 'Mon–Sun (7d)', '8:00 PM Lottery 000–999'],
            ['Main Bazar Day', '3:35 PM – 5:35 PM', 'Mon–Sat (6d)', 'Standard Panel'],
            ['Main Bazar Night', '7:00 PM – 8:00 PM', 'Mon–Sun (7d)', 'Standard Panel'],
            ['Main Bazar (Flagship Night)', '10:00 PM – 12:10 AM', 'Mon–Fri (5d)', 'Overnight Close (+1d)'],
          ],
        },
        links: [
          { label: 'Main Bazar Result & Panel', href: '/panel-chart/main-bazar/' },
          { label: 'Main Bazar Day Result & Panel', href: '/panel-chart/main-bazar-day/' },
          { label: 'Kalyan Result & Panel Chart', href: '/panel-chart/kalyan/' },
        ],
      },
      {
        id: 'mh13-tools',
        heading: 'Golden Ank, Final Ank & Reference Pattern Links',
        paragraphs: [
          'After checking the 6:00 PM close or 8:00 PM Lottery bar, readers frequently cross-check modulo-10 Cut Ank pairs (0↔5, 1↔6, 2↔7, 3↔8, 4↔9) alongside the daily Golden Ank and Final Ank 143 tables. All published references are informational only with zero paid guarantees.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Marathi, Hindi & Search Variants for MH13 MAIN BAZAR',
    regionalText:
      'Readers searching MH13 MAIN BAZAR, MH13 Matka Result, Solapur MH13 Bazar Chart, MH13 Lottery 000 to 999, एमएच13 मेन बाजार रिजल्ट, or एमएच13 पैनल चार्ट can bookmark this unified 2027 page for direct live updates, 7-day weekly records, and daily 8:00 PM lottery ticket results.',
  },

  'milan-night': {
    focusKeyword: 'Milan Night Result',
    titleBadge: '2027 Milan Night Guide',
    intro:
      'Milan Night Result Today and the 2027 Milan Night Panel Chart sit together here for the flagship 9:05 PM – 11:05 PM IST Monday–Saturday session. Follow live evening Open, Jodi, and Close Patti updates at the top and inspect 6-day chronological tables right below.',
    image: {
      src: '/images/panel/milan-night-result.webp',
      src640: '/images/panel/milan-night-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Milan Night Result Today and 2027 Panel Chart banner (9:05 PM – 11:05 PM IST)',
      caption:
        'Milan Night Result Today (9:05 PM – 11:05 PM IST, Mon–Sat) — 6-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'milan-night-schedule',
        heading: 'Milan Night Result Schedule & 6-Day Evening Advantage',
        paragraphs: [
          'Milan Night stands apart from most major night markets by running six evenings a week (Monday through Saturday) instead of five. While Rajdhani Night, Kalyan Night, and Main Bazar close on Saturdays, Milan Night posts a full Saturday draw between 9:05 PM and 11:05 PM IST.',
          'Sunday stays closed every week. Opening numbers generally appear around 9:05 PM IST—ten minutes before Worli Mumbai and 30 minutes ahead of Rajdhani Night—making Milan Night the prime early-night anchor.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Days', 'Saturday Draw'],
          rows: [
            ['Milan Night (This Page)', '9:05 PM – 11:05 PM', 'Mon–Sat (6d)', 'Yes (Open)'],
            ['Milan Day', '3:05 PM – 5:05 PM', 'Mon–Sat (6d)', 'Yes (Open)'],
            ['Rajdhani Night', '9:35 PM – 11:45 PM', 'Mon–Fri (5d)', 'Closed'],
            ['Kalyan Night', '9:40 PM – 11:40 PM', 'Mon–Fri (5d)', 'Closed'],
          ],
        },
        links: [
          { label: 'Milan Night Jodi Chart 2027', href: '/jodi-chart/milan-night/' },
          { label: 'Night Markets Live Hub', href: '/night-markets/' },
        ],
      },
      {
        id: 'milan-night-panel-math',
        heading: 'How to Read Milan Night Panel Chart & Check Patti Sums',
        paragraphs: [
          'Every weekly row inside the Milan Night Panel Chart carries six daily columns (Mon–Sat), each holding vertical 3-digit Open Panna, central bold 2-digit Jodi, and vertical 3-digit Close Patti. Because there is no Sunday column, weekly totals stay tightly aligned with Milan Day.',
          'Audit any historical cell using modulo-10 math: Open Panna 148 sums to 13 (Open Ank 3), Close Panna 259 sums to 16 (Close Ank 6), confirming Jodi 36. Red styling highlights double pairs (00–99 repeats) and ±5 cut/mirror pairs automatically.',
        ],
        bullets: [
          'LIVE State (9:05–11:05 PM IST): shows partial format (e.g., 148-3*-***) until the 11:05 PM Close Patti locks in.',
          'Saturday Check: always verify the sixth column before comparing Saturday Milan Night against 5-day Rajdhani or Main Bazar charts.',
          'Fast Mobile Scroll: tap "Go to Bottom" inside the chart header to jump straight to the latest 2027 week.',
        ],
        links: [
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
          { label: 'Jodi Chart vs Panel Chart', href: '/jodi-chart-vs-panel-chart/' },
        ],
      },
      {
        id: 'milan-series-bridge',
        heading: 'Connecting Milan Morning, Milan Day & Neighboring Night Draws',
        paragraphs: [
          'Tracking the full three-session Milan trio clarifies how morning (10:30 AM), afternoon (3:05 PM), and evening (9:05 PM) schedules hand off each day. Pair Milan Night with Night Time Bazar (8:45 PM) and Worli Mumbai (9:15 PM) when comparing evening frequency snapshots—all free and informational only.',
        ],
        links: [
          { label: 'Milan Day Result & Panel', href: '/panel-chart/milan-day/' },
          { label: 'Milan Morning Result & Panel', href: '/panel-chart/milan-morning/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Milan Night Chart',
    regionalText:
      'Readers searching Milan Night Matka, Milan Chart Night, DPBoss Milan Night Panel, Milan Night Open Close, मिलन नाइट रिजल्ट, or मिलन नाइट पैनल चार्ट can view live 6-day draws and complete 2027 weekly records right here without login.',
  },

  'rajdhani-day': {
    focusKeyword: 'Rajdhani Day Result',
    titleBadge: '2027 Rajdhani Day Guide',
    intro:
      'Rajdhani Day Result Today and the 2027 Rajdhani Day Panel Chart combine live 3:15 PM – 5:15 PM IST afternoon declarations with clean Monday–Saturday Patti tables. Inspect live Open, Jodi, and Close results directly above the weekly grid.',
    image: {
      src: '/images/panel/rajdhani-day-result.webp',
      src640: '/images/panel/rajdhani-day-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Rajdhani Day Result Today and 2027 Panel Chart banner (3:15 PM – 5:15 PM IST)',
      caption:
        'Rajdhani Day Result Today (3:15 PM – 5:15 PM IST, Mon–Sat) — 6-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'rajdhani-day-timing',
        heading: 'Rajdhani Day Result Window & Peak Afternoon Lineup',
        paragraphs: [
          'Rajdhani Day sits right in the heart of India’s busiest afternoon Matka cluster. It opens at 3:15 PM IST—10 minutes after Milan Day and 30 minutes before flagship Kalyan—and closes around 5:15 PM IST across a 120-minute cycle.',
          'Trading runs six days a week from Monday through Saturday with Sunday closed. Note that sister draw Rajdhani Night (9:35 PM – 11:45 PM IST) operates only five weekday nights (Mon–Fri), so Saturday outcomes appear solely on Rajdhani Day.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Days', 'Offset vs Rajdhani Day'],
          rows: [
            ['Milan Day', '3:05 PM – 5:05 PM', 'Mon–Sat (6d)', '10 min earlier'],
            ['Rajdhani Day (This Page)', '3:15 PM – 5:15 PM', 'Mon–Sat (6d)', 'Baseline'],
            ['Main Bazar Day', '3:35 PM – 5:35 PM', 'Mon–Sat (6d)', '20 min later'],
            ['Kalyan (Flagship)', '3:45 PM – 5:45 PM', 'Mon–Sat (6d)', '30 min later'],
          ],
        },
        links: [
          { label: 'Rajdhani Day Jodi Chart 2027', href: '/jodi-chart/rajdhani-day/' },
          { label: 'Rajdhani Night Result & Panel', href: '/panel-chart/rajdhani-night/' },
          { label: 'Day Markets Live Hub', href: '/day-markets/' },
        ],
      },
      {
        id: 'rajdhani-day-reading',
        heading: 'How to Read Rajdhani Day Panel Chart & Verify Panna Math',
        paragraphs: [
          'Each Monday–Saturday row holds six daily three-part blocks: vertical 3-digit Open Panna, central bold 2-digit Jodi, and vertical 3-digit Close Patti. All digits align evenly across desktop and compact phone screens without clipped columns.',
          'Verify any published cell using modulo-10 math. For instance, Open Panna 358 sums to 16 (Open Ank 6), while Close Panna 479 sums to 20 (Close Ank 0), locking Jodi 60. Red cells automatically flag double pairs and ±5 mirror/cut Jodis.',
        ],
        bullets: [
          'Compare afternoon Rajdhani Day rows directly against 6-day Kalyan rows since both share Monday–Saturday columns.',
          'Always align calendar dates when cross-checking against 5-day Rajdhani Night rows.',
          'Tap "Show Full Chart (Old Years)" inside the table bar anytime you want historical archive rows beyond the default view.',
        ],
        links: [
          { label: 'Kalyan Result & Panel Chart', href: '/panel-chart/kalyan/' },
          { label: 'Kalyan vs Rajdhani Night Chart', href: '/kalyan-chart-vs-rajdhani-night-chart/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'rajdhani-day-tools',
        heading: 'OTC Guessing, Final Ank & Golden Ank Reference Links',
        paragraphs: [
          'Afternoon chart readers routinely inspect Cut Ank pairs (0↔5, 1↔6, 2↔7, 3↔8, 4↔9), Final Ank 143, and daily Golden Ank snapshots between Milan Day and Kalyan close times. Every reference on this site is purely statistical and free.',
        ],
        links: [
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Rajdhani Day Chart',
    regionalText:
      'Followers searching Rajdhani Day Matka, DPBoss Rajdhani Day Panel, Rajdhani Day Patti Record, राजधानी डे रिजल्ट, or राजधानी डे पैनल चार्ट can check live 3:15 PM–5:15 PM IST declarations and 2027 archives here with zero login.',
  },

  'time-bazar': {
    focusKeyword: 'Time Bazar Result',
    titleBadge: '2027 Time Bazar Guide',
    intro:
      'Time Bazar Result Today and the 2027 Time Bazar Panel Chart sit together on one lightweight page covering the fast 1:05 PM – 2:05 PM IST Monday–Saturday draw. Check live midday Open, Jodi, and Close Patti updates at the top and review weekly records below.',
    image: {
      src: '/images/panel/time-bazar-result.webp',
      src640: '/images/panel/time-bazar-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Time Bazar Result Today and 2027 Panel Chart banner (1:05 PM – 2:05 PM IST)',
      caption:
        'Time Bazar Result Today (1:05 PM – 2:05 PM IST, Mon–Sat) — 6-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'time-bazar-series',
        heading: 'Time Bazar Result Timing & 4-Market Time Bazar Family',
        paragraphs: [
          'Time Bazar kicks off the classic afternoon Day session on a crisp 60-minute turnaround: Open Panna posts around 1:05 PM IST and Close Patti locks in near 2:05 PM IST, Monday through Saturday (Sunday closed).',
          'Because four active markets share the Time Bazar label across morning, midday, afternoon, and night slots, confirming both the exact IST hour and weekly trading days ensures accurate chart lookups.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Duration', 'Weekly Days'],
          rows: [
            ['Time Bazar Morning', '11:10 AM – 12:10 PM', '60 min', 'Mon–Sun (7d)'],
            ['Time Bazar (This Page)', '1:05 PM – 2:05 PM', '60 min', 'Mon–Sat (6d)'],
            ['Time Bazar Day', '2:45 PM – 4:45 PM', '120 min', 'Mon–Sun (7d)'],
            ['Night Time Bazar', '8:45 PM – 10:45 PM', '120 min', 'Mon–Sat (6d)'],
          ],
        },
        links: [
          { label: 'Time Bazar Jodi Chart 2027', href: '/jodi-chart/time-bazar/' },
          { label: 'Time Bazar Morning Panel', href: '/panel-chart/time-bazar-morning/' },
          { label: 'Time Bazar Day Panel', href: '/panel-chart/time-bazar-day/' },
        ],
      },
      {
        id: 'time-bazar-math',
        heading: 'How to Read the 6-Day Time Bazar Panel Chart',
        paragraphs: [
          'Every weekly Time Bazar row runs Monday to Saturday with six equal daily blocks showing vertical 3-digit Open Panna, bold center Jodi, and vertical 3-digit Close Patti. Because the draw wraps in 60 minutes, mid-session LIVE status transitions rapidly into DECLARED.',
          'Check any saved result with modulo-10 math: Open Panna 167 sums to 14 (Open Ank 4), Close Panna 230 sums to 5 (Close Ank 5; remember 0 ranks last in canonical ascending Panna order), forming Jodi 45. Red styling marks double pairs and ±5 cut pairs.',
        ],
        bullets: [
          'Midday Bridge: Time Bazar bridges morning closers (Kalyan Morning at 12:59 PM) into 1:25–1:35 PM Day draws like Prabhat and Madhur Day.',
          'Column Check: Time Bazar has 6 columns (Mon–Sat); Time Bazar Morning and Time Bazar Day both carry 7 columns (Mon–Sun).',
          'Companion Jodi View: open the 2-digit Time Bazar Jodi Chart for fast 00–99 repeat checks on mobile.',
        ],
        links: [
          { label: 'Night Time Bazar Panel', href: '/panel-chart/night-time-bazar/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
          { label: 'How to Read Matka Result', href: '/how-to-read-matka-result/' },
        ],
      },
      {
        id: 'time-bazar-tools',
        heading: 'Daily OTC Guessing, Golden Ank & Final Ank Access',
        paragraphs: [
          'Readers inspecting midday Time Bazar cycles regularly cross-check Kalyan Morning (11:59 AM), Madhur Day (1:30 PM), and Today Golden Ank alongside the live Final Ank 143 board. All metrics remain informational with zero paid-tip promises.',
        ],
        links: [
          { label: 'Kalyan Morning Result & Panel', href: '/panel-chart/kalyan-morning/' },
          { label: 'Madhur Day Result & Panel', href: '/panel-chart/madhur-day/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Time Bazar',
    regionalText:
      'Readers searching Time Bazar Chart, Time Matka Result, DPBoss Time Bazar Panel, टाइम बाजार रिजल्ट, or टाइम बाजार पैनल चार्ट can view live midday updates and clean 6-day 2027 archives free of charge right here.',
  },

  'sridevi-night': {
    focusKeyword: 'Sridevi Night Result',
    titleBadge: '2027 Sridevi Night Guide',
    intro:
      'Sridevi Night Result Today and the 2027 Sridevi Night Panel Chart merge live 7:15 PM – 8:15 PM IST evening updates with 7-day Monday–Sunday Patti archives. Track the early-night 60-minute draw at the top and verify weekly records right below.',
    image: {
      src: '/images/panel/sridevi-night-result.webp',
      src640: '/images/panel/sridevi-night-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Sridevi Night Result Today and 2027 Panel Chart banner (7:15 PM – 8:15 PM IST)',
      caption:
        'Sridevi Night Result Today (7:15 PM – 8:15 PM IST, Mon–Sun) — 7-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'sridevi-night-timing',
        heading: 'Sridevi Night Result Schedule & Complete 4-Slot Series',
        paragraphs: [
          'Sridevi Night runs seven evenings a week from Monday through Sunday with no weekend holidays. Opening around 7:15 PM IST and closing at 8:15 PM IST, it delivers a crisp 60-minute early-night cycle right between Main Bazar Night (7:00–8:00 PM) and Delhi Bazar (8:10–9:10 PM).',
          'Because the Sridevi brand spans four separate 7-day markets from morning through evening, verifying exact IST hours prevents logging an outcome in the wrong Sridevi table.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Duration', 'Weekly Days'],
          rows: [
            ['Sridevi Morning', '10:10 AM – 11:10 AM', '60 min', 'Mon–Sun (7d)'],
            ['Sridevi (Morning Flagship)', '11:35 AM – 12:35 PM', '60 min', 'Mon–Sun (7d)'],
            ['Sridevi Day', '1:35 PM – 2:35 PM', '60 min', 'Mon–Sun (7d)'],
            ['Sridevi Night (This Page)', '7:15 PM – 8:15 PM', '60 min', 'Mon–Sun (7d)'],
          ],
        },
        links: [
          { label: 'Sridevi Night Jodi Chart 2027', href: '/jodi-chart/sridevi-night/' },
          { label: 'Sridevi Result & Panel Chart', href: '/panel-chart/sridevi/' },
          { label: 'Night Markets Live Hub', href: '/night-markets/' },
        ],
      },
      {
        id: 'sridevi-night-panel',
        heading: 'How to Read the 7-Day Sridevi Night Panel Chart',
        paragraphs: [
          'Every weekly row displays all seven days Monday through Sunday, with vertical 3-digit Open Panna, central bold 2-digit Jodi, and vertical 3-digit Close Patti. Because it is one of the earliest evening draws, readers often use Sridevi Night to warm up evening tracking before 8:30–10:00 PM slots.',
          'Double-check any cell with modulo-10 math: Open Panna 269 sums to 17 (Open Ank 7), Close Panna 346 sums to 13 (Close Ank 3), confirming Jodi 73. Double pairs and ±5 cut pairs render in red across the 2027 archive.',
        ],
        bullets: [
          '60-Minute Turnaround: watch the LIVE status bar between 7:15 PM and 8:15 PM IST before DECLARED locks in.',
          'Full Weekend Data: Saturday and Sunday columns always populate because Sridevi Night runs 7 days weekly.',
          'Early-Night Peers: compare nearby slots like Madhuri Night (6:45 PM) and Main Bazar Night (7:00 PM).',
        ],
        links: [
          { label: 'Sridevi Day Result & Panel', href: '/panel-chart/sridevi-day/' },
          { label: 'Madhuri Night Result & Panel', href: '/panel-chart/madhuri-night/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'sridevi-night-refs',
        heading: 'Evening OTC, Golden Ank & Final Ank Cross-Checks',
        paragraphs: [
          'Readers inspecting Sridevi Night weekly rows frequently check Cut Ank pairs (0↔5, 1↔6, 2↔7, 3↔8, 4↔9), Today Golden Ank, and Final Ank 143 ahead of Madhur Night and Milan Night opens. All tables stay free and strictly informational.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Sridevi Night Chart',
    regionalText:
      'Followers searching Sridevi Night Matka, Sridevi Night Patti Chart, DPBoss Sridevi Night, श्रीदेवी नाइट रिजल्ट, or श्रीदेवी नाइट पैनल चार्ट can check live 7:15–8:15 PM IST results and 7-day 2027 records right here without registration.',
  },

  'madhur-day': {
    focusKeyword: 'Madhur Day Result',
    titleBadge: '2027 Madhur Day Guide',
    intro:
      'Madhur Day Result Today and the 2027 Madhur Day Panel Chart live together here for the popular 1:30 PM – 2:30 PM IST 7-day afternoon session. View live Open, Jodi, and Close Patti updates at the top and inspect Monday–Sunday archives directly below.',
    image: {
      src: '/images/panel/madhur-day-result.webp',
      src640: '/images/panel/madhur-day-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Madhur Day Result Today and 2027 Panel Chart banner (1:30 PM – 2:30 PM IST)',
      caption:
        'Madhur Day Result Today (1:30 PM – 2:30 PM IST, Mon–Sun) — 7-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'madhur-day-timing',
        heading: 'Madhur Day Result Window & 3-Market Madhur Series',
        paragraphs: [
          'Madhur Day runs Monday through Sunday with no weekend off-days, delivering a tight 60-minute midday cycle from 1:30 PM IST Open to 2:30 PM IST Close. It opens five minutes after Prabhat (1:25 PM) and five minutes ahead of Sridevi Day and Supreme Morning (1:35 PM).',
          'Checking all three Madhur-branded markets side by side helps avoid mixing up morning, afternoon, and night schedules—especially on Sundays when Madhur Night is closed.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Duration', 'Weekly Days'],
          rows: [
            ['Madhur Morning', '11:30 AM – 12:30 PM', '60 min', 'Mon–Sun (7d)'],
            ['Madhur Day (This Page)', '1:30 PM – 2:30 PM', '60 min', 'Mon–Sun (7d)'],
            ['Madhur Night', '8:30 PM – 10:30 PM', '120 min', 'Mon–Sat (6d)'],
            ['Prabhat (Nearby Day)', '1:25 PM – 3:05 PM', '100 min', 'Mon–Sat (6d)'],
          ],
        },
        links: [
          { label: 'Madhur Day Jodi Chart 2027', href: '/jodi-chart/madhur-day/' },
          { label: 'Madhur Morning Result & Panel', href: '/panel-chart/madhur-morning/' },
          { label: 'Madhur Night Result & Panel', href: '/panel-chart/madhur-night/' },
        ],
      },
      {
        id: 'madhur-day-math',
        heading: 'How to Read the 7-Day Madhur Day Panel Chart',
        paragraphs: [
          'Every weekly Madhur Day row holds seven daily blocks (Mon–Sun) with vertical 3-digit Open Panna, central bold 2-digit Jodi, and vertical 3-digit Close Patti. Compact horizontal alignment keeps all seven day cells scannable on mobile screens.',
          'Validate any row with modulo-10 math: Open Panna 159 sums to 15 (Open Ank 5), Close Panna 248 sums to 14 (Close Ank 4), confirming Jodi 54. Red digits highlight double Jodis (00–99 repeats) and ±5 cut pairs automatically.',
        ],
        bullets: [
          'Rapid Midday Cycle: LIVE turns to DECLARED quickly after 2:30 PM IST because Madhur Day spans exactly 60 minutes.',
          'Sunday Check: Madhur Day posts every Sunday, unlike 6-day Time Bazar (1:05 PM) and Madhur Night (8:30 PM).',
          'Jodi View Option: switch to the 2-digit Madhur Day Jodi Chart when scanning quick 00–99 gap cycles.',
        ],
        links: [
          { label: 'Time Bazar Result & Panel', href: '/panel-chart/time-bazar/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
          { label: 'Day Markets Live Hub', href: '/day-markets/' },
        ],
      },
      {
        id: 'madhur-day-refs',
        heading: 'Madhur Satta Matka OTC, Final Ank & Cut Ank Tools',
        paragraphs: [
          'Daily readers tracking Madhur Satta Matka cross-reference Cut Ank pairs (0↔5, 1↔6, 2↔7, 3↔8, 4↔9), Today Golden Ank, and Final Ank 143 ahead of 3:05–3:45 PM flagship draws. All published tools are informational only—zero paid game tips.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Madhur Day',
    regionalText:
      'Readers searching Madhur Matka, Madhur Satta Matka, Madhur Day Patti Chart, DPBoss Madhur Day, मधुर डे रिजल्ट, or मधुर डे पैनल चार्ट can check live 7-day 1:30–2:30 PM IST updates and 2027 weekly tables right here.',
  },

  'madhur-night': {
    focusKeyword: 'Madhur Night Result',
    titleBadge: '2027 Madhur Night Guide',
    intro:
      'Madhur Night Result Today and the 2027 Madhur Night Panel Chart combine live 8:30 PM – 10:30 PM IST Monday–Saturday evening draws with clean 6-day Patti archives. Track real-time Open, Jodi, and Close results directly above the weekly table.',
    image: {
      src: '/images/panel/madhur-night-result.webp',
      src640: '/images/panel/madhur-night-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Madhur Night Result Today and 2027 Panel Chart banner (8:30 PM – 10:30 PM IST)',
      caption:
        'Madhur Night Result Today (8:30 PM – 10:30 PM IST, Mon–Sat) — 6-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'madhur-night-timing',
        heading: 'Madhur Night Result Timing & Concurrent 8:30 PM Draws',
        paragraphs: [
          'Madhur Night anchors the mid-evening wave from 8:30 PM IST Open to 10:30 PM IST Close across a full 120-minute window. Unlike 7-day Madhur Morning and Madhur Day, Madhur Night trades six days a week (Monday–Saturday) and stays closed every Sunday.',
          'Exact same-time peer Tara Mumbai Night also opens at 8:30 PM IST (Mon–Fri only), while Supreme Night and Night Time Bazar start 15 minutes later at 8:45 PM IST.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Days', 'Sunday Status'],
          rows: [
            ['Madhur Night (This Page)', '8:30 PM – 10:30 PM', 'Mon–Sat (6d)', 'Closed'],
            ['Tara Mumbai Night', '8:30 PM – 10:30 PM', 'Mon–Fri (5d)', 'Closed'],
            ['Supreme Night', '8:45 PM – 10:45 PM', 'Mon–Sun (7d)', 'Open'],
            ['Night Time Bazar', '8:45 PM – 10:45 PM', 'Mon–Sat (6d)', 'Closed'],
          ],
        },
        links: [
          { label: 'Madhur Night Jodi Chart 2027', href: '/jodi-chart/madhur-night/' },
          { label: 'Madhur Day Result & Panel', href: '/panel-chart/madhur-day/' },
          { label: 'Night Markets Live Hub', href: '/night-markets/' },
        ],
      },
      {
        id: 'madhur-night-math',
        heading: 'How to Read the 6-Day Madhur Night Panel Chart',
        paragraphs: [
          'Every weekly row inside the Madhur Night Panel Chart carries six daily columns (Monday through Saturday). Each day cell separates vertical 3-digit Open Panna, central bold 2-digit Jodi, and vertical 3-digit Close Patti.',
          'Audit any historical record using modulo-10 math: Open Panna 340 sums to 7 (Open Ank 7; 0 placed last in canonical order), Close Panna 128 sums to 11 (Close Ank 1), yielding Jodi 71. Red styling flags double Jodis and ±5 cut pairs.',
        ],
        bullets: [
          'Double-Check the Market Name: Madhur Night (8:30 PM) shares its start time with Tara Mumbai Night (8:30 PM).',
          'Saturday Included: unlike 5-day Tara Mumbai Night and Kalyan Night, Madhur Night posts a full Saturday record.',
          'Jump Fast: tap "Go to Bottom" in the chart toolbar to reach the latest 2027 week instantly.',
        ],
        links: [
          { label: 'Tara Mumbai Night Panel', href: '/panel-chart/tara-mumbai-night/' },
          { label: 'Supreme Night Result & Panel', href: '/panel-chart/supreme-night/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'madhur-night-refs',
        heading: 'Madhur Series Cross-Checks, Golden Ank & Final Ank',
        paragraphs: [
          'Tracking Madhur Morning (11:30 AM), Madhur Day (1:30 PM), and Madhur Night (8:30 PM) alongside Today Golden Ank and Final Ank 143 gives complete same-brand context across all three IST sessions—strictly informational, zero paid guarantees.',
        ],
        links: [
          { label: 'Madhur Morning Result & Panel', href: '/panel-chart/madhur-morning/' },
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Madhur Night Chart',
    regionalText:
      'Readers searching Madhur Night Matka, Madhur Night Patti Record, DPBoss Madhur Night, मधुर नाइट रिजल्ट, or मधुर नाइट पैनल चार्ट can check live 6-day 8:30–10:30 PM IST results and 2027 weekly archives right here free.',
  },

  'supreme-day': {
    focusKeyword: 'Supreme Day Result',
    titleBadge: '2027 Supreme Day Guide',
    intro:
      'Supreme Day Result Today and the 2027 Supreme Day Panel Chart sit together here covering the 7-day 3:35 PM – 5:35 PM IST afternoon draw. Follow live Open, Jodi, and Close Patti updates at the top and inspect Monday–Sunday archives directly below.',
    image: {
      src: '/images/panel/supreme-day-result.webp',
      src640: '/images/panel/supreme-day-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Supreme Day Result Today and 2027 Panel Chart banner (3:35 PM – 5:35 PM IST)',
      caption:
        'Supreme Day Result Today (3:35 PM – 5:35 PM IST, Mon–Sun) — 7-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'supreme-day-timing',
        heading: 'Supreme Day Result Window & 7-Day Afternoon Schedule',
        paragraphs: [
          'Supreme Day is one of the few major late-afternoon markets running all seven days a week (Monday through Sunday). Opening at 3:35 PM IST—the exact same minute as Main Bazar Day and 10 minutes ahead of flagship Kalyan—it closes around 5:35 PM IST.',
          'Because Main Bazar Day and Kalyan both close every Sunday, Supreme Day serves as the primary Sunday afternoon anchor between 3:35 PM and 5:35 PM IST.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Days', 'Sunday Draw'],
          rows: [
            ['Supreme Morning', '1:35 PM – 2:35 PM', 'Mon–Sun (7d)', 'Open'],
            ['Supreme Day (This Page)', '3:35 PM – 5:35 PM', 'Mon–Sun (7d)', 'Open'],
            ['Main Bazar Day', '3:35 PM – 5:35 PM', 'Mon–Sat (6d)', 'Closed'],
            ['Kalyan (Flagship)', '3:45 PM – 5:45 PM', 'Mon–Sat (6d)', 'Closed'],
          ],
        },
        links: [
          { label: 'Supreme Day Jodi Chart 2027', href: '/jodi-chart/supreme-day/' },
          { label: 'Supreme Night Result & Panel', href: '/panel-chart/supreme-night/' },
          { label: 'Day Markets Live Hub', href: '/day-markets/' },
        ],
      },
      {
        id: 'supreme-day-math',
        heading: 'How to Read the 7-Day Supreme Day Panel Chart',
        paragraphs: [
          'Inside the 7-column Supreme Day Panel Chart, each Monday–Sunday row contains seven daily blocks holding vertical 3-digit Open Panna, bold center Jodi, and vertical 3-digit Close Patti. Check exact market headings when comparing against same-time Main Bazar Day (6 columns).',
          'Confirm any saved result via modulo-10 math: Open Panna 279 sums to 18 (Open Ank 8), Close Panna 136 sums to 10 (Close Ank 0), locking Jodi 80. Red cells highlight double pairs (00–99 repeats) and ±5 cut pairs.',
        ],
        bullets: [
          'Full 3-Market Supreme Trio: Supreme Morning (1:35 PM), Supreme Day (3:35 PM), and Supreme Night (8:45 PM) all operate 7 days a week.',
          'Exact Time Check: Supreme Day shares its 3:35 PM – 5:35 PM slot with Main Bazar Day, so match the market title before logging digits.',
          'Clean Jodi Switch: open the 2-digit Supreme Day Jodi Chart for quick weekly pair reviews on compact phones.',
        ],
        links: [
          { label: 'Supreme Morning Panel', href: '/panel-chart/supreme-morning/' },
          { label: 'Main Bazar Day Panel', href: '/panel-chart/main-bazar-day/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'supreme-day-refs',
        heading: 'Afternoon Cross-Checks, Golden Ank & Final Ank',
        paragraphs: [
          'Between Milan Day, Rajdhani Day, Supreme Day, and Kalyan closes, daily readers review Cut Ank pairs (0↔5, 1↔6, 2↔7, 3↔8, 4↔9), Today Golden Ank, and Final Ank 143—strictly informational frequency snapshots with zero paid tips.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Supreme Day Chart',
    regionalText:
      'Followers searching Supreme Day Matka, Supreme Day Patti Chart, DPBoss Supreme Day, सुप्रीम डे रिजल्ट, or सुप्रीम डे पैनल चार्ट can check live 7-day afternoon declarations and 2027 weekly tables right here without login.',
  },

  'supreme-night': {
    focusKeyword: 'Supreme Night Result',
    titleBadge: '2027 Supreme Night Guide',
    intro:
      'Supreme Night Result Today and the 2027 Supreme Night Panel Chart merge live 8:45 PM – 10:45 PM IST 7-day evening declarations with structured Monday–Sunday Patti archives. Follow real-time Open, Jodi, and Close results above the weekly grid.',
    image: {
      src: '/images/panel/supreme-night-result.webp',
      src640: '/images/panel/supreme-night-result-640.webp',
      width: 1200,
      height: 675,
      alt: 'Supreme Night Result Today and 2027 Panel Chart banner (8:45 PM – 10:45 PM IST)',
      caption:
        'Supreme Night Result Today (8:45 PM – 10:45 PM IST, Mon–Sun) — 7-day Open Panna, Jodi & 2027 Panel Chart guide.',
    },
    sections: [
      {
        id: 'supreme-night-timing',
        heading: 'Supreme Night Result Timing & 7-Day Evening Continuity',
        paragraphs: [
          'Supreme Night operates seven evenings a week (Monday–Sunday) on a two-hour 8:45 PM – 10:45 PM IST window. It opens the exact same minute as Night Time Bazar (8:45 PM – 10:45 PM, Mon–Sat), so checking Sunday availability and market titles prevents cross-logging.',
          'Because Milan Night (Mon–Sat), Rajdhani Night (Mon–Fri), Kalyan Night (Mon–Fri), and Main Bazar (Mon–Fri) all close on Sundays, Supreme Night stays one of the key Sunday night anchors.',
        ],
        table: {
          headers: ['Market Name', 'IST Window', 'Weekly Days', 'Sunday Draw'],
          rows: [
            ['Supreme Night (This Page)', '8:45 PM – 10:45 PM', 'Mon–Sun (7d)', 'Open'],
            ['Night Time Bazar', '8:45 PM – 10:45 PM', 'Mon–Sat (6d)', 'Closed'],
            ['Madhur Night', '8:30 PM – 10:30 PM', 'Mon–Sat (6d)', 'Closed'],
            ['Milan Night', '9:05 PM – 11:05 PM', 'Mon–Sat (6d)', 'Closed'],
          ],
        },
        links: [
          { label: 'Supreme Night Jodi Chart 2027', href: '/jodi-chart/supreme-night/' },
          { label: 'Supreme Day Result & Panel', href: '/panel-chart/supreme-day/' },
          { label: 'Night Markets Live Hub', href: '/night-markets/' },
        ],
      },
      {
        id: 'supreme-night-math',
        heading: 'How to Read the 7-Day Supreme Night Panel Chart',
        paragraphs: [
          'Every weekly row inside the Supreme Night Panel Chart presents seven daily blocks (Mon–Sun), pairing vertical 3-digit Open Panna, bold center 2-digit Jodi, and vertical 3-digit Close Patti. All columns scale cleanly on phones without losing digit alignment.',
          'Verify any published record with modulo-10 math: Open Panna 146 sums to 11 (Open Ank 1), Close Panna 257 sums to 14 (Close Ank 4), confirming Jodi 14. Red numbers automatically mark double pairs and ±5 cut pairs.',
        ],
        bullets: [
          'Same-Time Peer Note: verify whether you want 7-day Supreme Night or 6-day Night Time Bazar (both 8:45 PM – 10:45 PM IST).',
          'Full Series Continuity: follow Supreme Morning (1:35 PM) → Supreme Day (3:35 PM) → Supreme Night (8:45 PM) across all seven weekdays.',
          'Mobile Controls: use "Go to Bottom" inside the chart header to reach the newest 2027 week immediately.',
        ],
        links: [
          { label: 'Night Time Bazar Panel', href: '/panel-chart/night-time-bazar/' },
          { label: 'Supreme Morning Panel', href: '/panel-chart/supreme-morning/' },
          { label: '220 Matka Panna Patti Chart', href: '/matka-panna-patti-chart/' },
        ],
      },
      {
        id: 'supreme-night-refs',
        heading: 'Evening Tools: Golden Ank, Final Ank & Jodi Reference',
        paragraphs: [
          'Readers inspecting Supreme Night rows regularly compare weekday frequencies against Today Golden Ank, Final Ank 143, and the free OTC guessing board ahead of 9:35–10:00 PM night opens—strictly informational with zero paid guarantees.',
        ],
        links: [
          { label: 'Today Golden Ank Chart', href: '/golden-ank/' },
          { label: 'Live Final Ank 143 Table', href: '/final-ank/' },
          { label: 'Matka Guessing Today 143', href: '/matka-guessing/' },
        ],
      },
    ],
    regionalHeading: 'Hindi & Search Terms for Supreme Night Chart',
    regionalText:
      'Followers searching Supreme Night Matka, Supreme Night Patti Chart, DPBoss Supreme Night, सुप्रीम नाइट रिजल्ट, or सुप्रीम नाइट पैनल चार्ट can check live 7-day evening updates and 2027 archives right here with zero login.',
  },
};
