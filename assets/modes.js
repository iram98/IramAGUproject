// The six soil modes. Numbers come from rangestar/modes/grid_mode_ranges.csv.
// `voice` holds the poetic-character directions drafted so far; replace them with your own choices.
window.MODES = [
  { id: 1, name: "Cold, wet soil", mood: "Dormant patience", share: 19.3, months: "Feb, Jan, Dec",
    why: "Almost no growth. The soil holds water but cannot use it yet.",
    rhythm: "Slow, few and short lines", gpp: 0.02, nee: 0.06, storing: 2,
    voice: "The soil itself, holding water like a held breath; hushed, certain that spring will come." },
  { id: 2, name: "Cold, dry soil", mood: "Bare stillness", share: 9.0, months: "Dec, Jan, Nov",
    why: "Near-zero growth and nothing stored, only a quiet, small leak of carbon.",
    rhythm: "Sparse, clipped, lots of space", gpp: 0.02, nee: 0.06, storing: 1,
    voice: "An empty field or a fence post: a witness, spare and a little lonely." },
  { id: 3, name: "Mild, wet soil", mood: "Awakening hope", share: 24.4, months: "Apr, May, Mar",
    why: "Growth switches on, and growing and storing move together more closely than anywhere else.",
    rhythm: "Building, lines lengthening", gpp: 0.55, nee: -0.05, storing: 59,
    voice: "The grass, or the rancher noticing the first green; tentative, then sure." },
  { id: 4, name: "Mild, dry soil", mood: "Fading, letting go", share: 19.6, months: "Oct, Nov, Sep",
    why: "Growth is winding down, and the land is mostly giving carbon back.",
    rhythm: "Uneven, trailing off", gpp: 0.26, nee: 0.13, storing: 19,
    voice: "The land looking back on summer, an elder; wistful and accepting." },
  { id: 5, name: "Hot, wet soil", mood: "Abundance, fullness", share: 6.6, months: "Jun, Jul, Aug",
    why: "Peak growth and the most carbon stored. It almost never loses carbon, and it is rare.",
    rhythm: "Long, full, flowing lines", gpp: 2.33, nee: -0.66, storing: 88,
    voice: "The whole prairie as a chorus, “we” not “I”; generous, and aware it won't last." },
  { id: 6, name: "Hot, dry soil", mood: "Strain, growing while losing", share: 21.1, months: "Aug, Jul, Sep",
    why: "Plants still grow, yet in most of these months the land leaks carbon.",
    rhythm: "Tense, uneven, strained", gpp: 0.94, nee: 0.26, storing: 24,
    voice: "Plants working hard, a worker who isn't paid; stubborn: still growing, still losing." }
];
