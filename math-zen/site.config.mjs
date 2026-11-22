// Site copy and the mapping from the 3×3 illustration to the wiki's routes.
// Titles, page lists, and counts come from the wiki itself; this file only
// holds what the wiki does not: voice, short names, and which gesture goes where.

export const site = {
  name: 'Math Zen',
  url: 'https://mathzen.me',
  description:
    'Math Zen is a gentle space to explore mathematics and AI. Follow ideas, read papers, and find the joy in figuring things out.',
  sourceRepo: 'https://github.com/yifanxuaaa/ai-study-note',
};

// Tiles are cut from assets/zen-grid.png, left to right, top to bottom.
export const tiles = {
  flute: 'The boy playing a bamboo flute while his panda listens.',
  meditate: 'The boy meditating cross-legged beside his panda in the bamboo grove.',
  hug: 'The boy hugging his panda, a small heart floating above them.',
  rest: 'The boy resting against a mossy rock, his panda napping below.',
  smile: 'The boy smiling with his eyes closed as petals drift past.',
  tea: 'The boy and his panda each holding a cup of tea.',
  listen: 'The boy holding his flute and glancing at the panda beside him.',
  meadow: 'The boy and his panda lying in a meadow of small white flowers.',
  bamboo: 'The boy holding a bamboo stalk, eyes closed, his panda leaning in.',
};

// Order follows the wiki's own topic table.
export const topics = [
  {
    slug: 'mathematics',
    name: 'Math & Statistics',
    tone: 'math',
    tile: 'meditate',
    gesture: 'Sit still with the foundations.',
    blurb: 'The ideas underneath it all. Get comfortable with change, patterns, and a little uncertainty.',
    start: true,
  },
  {
    slug: 'machine-learning',
    name: 'Machine Learning',
    tone: 'machine',
    tile: 'tea',
    gesture: 'Learn by example, one sip at a time.',
    blurb: 'How can a computer learn from examples? Follow the path from a guess to a better prediction.',
  },
  {
    slug: 'deep-learning',
    name: 'Deep Learning',
    tone: 'deep',
    tile: 'rest',
    gesture: 'Go deep. Let the layers settle.',
    blurb: 'Small building blocks, surprising abilities. See how neural networks learn, layer by layer.',
  },
  {
    slug: 'generative-models',
    name: 'Generative Models',
    tone: 'generative',
    tile: 'meadow',
    gesture: 'Something new is always blooming.',
    blurb: 'What does it mean to create something new? Explore the math behind learning to imagine.',
  },
  {
    slug: 'language-models',
    name: 'Language Models',
    tone: 'language',
    tile: 'flute',
    gesture: 'One note after another, like words.',
    blurb: 'From words to meaning. Unpack the ideas that help machines read, pay attention, and write.',
  },
  {
    slug: 'reinforcement-learning',
    name: 'Reinforcement Learning',
    tone: 'reinforcement',
    tile: 'listen',
    gesture: 'Try a note. Listen. Try again.',
    blurb: 'Try, learn, try again. Discover how rewards help an agent work out what to do next.',
  },
];

// The three remaining gestures lead into the three reading series.
export const series = [
  { slug: 'from-word-vectors-to-attention', short: 'Word vectors to attention', tile: 'hug', gesture: 'Attention, the gentle kind.' },
  { slug: 'understanding-vae', short: 'Understanding VAEs', tile: 'smile', gesture: 'Picture it, then draw it again.' },
  { slug: 'understanding-policy-optimization', short: 'Policy optimization', tile: 'bamboo', gesture: 'Small, steady steps.' },
];

// Reading order of the hero grid: the illustration as it was drawn.
export const gridOrder = ['flute', 'meditate', 'hug', 'rest', 'smile', 'tea', 'listen', 'meadow', 'bamboo'];
