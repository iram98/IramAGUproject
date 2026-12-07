// The poem's voice, one block per soil mode.
// EVERYTHING in `lines` is a placeholder sketch. Replace it with your own lines;
// the site picks one line per month from the bank of that month's mode,
// and starts a new stanza whenever the mode changes.
// `{month}` and `{year}` in a line are filled in with the real month and year.
window.VOICES = {
  "Cold, wet soil": {
    mood: "Dormant patience",
    speaker: "The soil itself, holding water like a held breath; a seed waiting under snow.",
    tone: "Hushed, inward, certain that spring will come.",
    form: "Short present-tense lines, long pauses.",
    lines: [
      "Water, kept. Not yet.",
      "Under the snow, a held breath.",
      "{month}: the ground waits.",
      "Nothing moves. Everything is ready."
    ]
  },
  "Cold, dry soil": {
    mood: "Bare stillness",
    speaker: "An empty field or a fence post: a witness, not an actor.",
    tone: "Spare, matter-of-fact, a little lonely.",
    form: "Fragments, few verbs, lots of silence.",
    lines: [
      "Wire. Wind. Dust.",
      "A small leak of breath.",
      "{month}. Bare.",
      "Nothing stored."
    ]
  },
  "Mild, wet soil": {
    mood: "Awakening hope",
    speaker: "The grass, or the rancher noticing the first green.",
    tone: "Tentative, then growing in confidence.",
    form: "Lines that lengthen; verbs of beginning.",
    lines: [
      "Something green begins, then begins again.",
      "The thaw runs down to the roots and the roots say yes.",
      "In {month} the field remembers how to drink the air.",
      "First a blade, then a hillside, then the whole slope breathing in."
    ]
  },
  "Mild, dry soil": {
    mood: "Fading, letting go",
    speaker: "The land looking back on the summer, an elder.",
    tone: "Wistful, accepting, a little tired.",
    form: "Past tense, trailing lines, falling rhythm.",
    lines: [
      "It was green here, once, in the long light, and then",
      "The seed heads went pale and the breath went out of",
      "We gave back what we had taken, a little at a time",
      "{month} and the field was already"
    ]
  },
  "Hot, wet soil": {
    mood: "Abundance, fullness",
    speaker: "The whole prairie as a chorus: “we”, not “I”.",
    tone: "Generous, celebratory, aware it is rare and won't last.",
    form: "Long flowing lines, lists and plenty.",
    lines: [
      "We drink and grow and drink and grow, and the sky comes down into the roots of us.",
      "Brome and wheatgrass and clover, all of us breathing in at once.",
      "In {month} we hold more than we can say, carbon folded into every leaf.",
      "Rain on the hills, green to the fence lines, and still we reach for more."
    ]
  },
  "Hot, dry soil": {
    mood: "Strain, growing while losing",
    speaker: "Plants working hard; a worker who isn't getting paid.",
    tone: "Tense, stubborn, ironic: still growing, still losing.",
    form: "Contradictions (“and yet”, “still”), short breaths.",
    lines: [
      "Still growing. Still losing.",
      "We reach up, and yet the ground lets go.",
      "{month}: green on top, and the ledger running red.",
      "Thirst. Work. Thirst. And yet."
    ]
  }
};
