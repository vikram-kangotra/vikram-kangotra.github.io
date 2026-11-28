import { projectImages } from './siteImages';
const projects = [
  {
    name: 'Proto-rs',
    slug: 'proto-rs',
    category: 'Languages',
    label: 'COMPILER DESIGN',
    tags: ['Rust', 'LLVM'],
    description:
      'From source code to LLVM IR. A compiler built in Rust to explore how programming languages work underneath.',
    detail:
      'I wrote a small compiler in Rust to follow an expression from source text to LLVM IR. My frontend handles the language. LLVM handles the machine code.',
    href: 'https://github.com/vikram-kangotra/Proto-rs',
    imageSrc: projectImages['proto-rs'],
    imageAlt:
      'Editor windows showing Rust compiler source, the Proto grammar, and a small sample program.',
    imageCaption: 'Compiler source, grammar, and a sample Proto program',
    visual: 'compiler',
  },
  {
    name: 'Wirebyte',
    slug: 'wirebyte',
    category: 'Systems',
    label: 'NETWORK ANALYSIS',
    tags: ['Rust', 'Networking'],
    description:
      'Making network traffic legible. A protocol analyzer for decoding packets and exploring what travels over the wire.',
    detail:
      'A Rust packet analyzer that puts the capture list, decoded fields, and raw bytes in one window.',
    href: 'https://github.com/vikram-kangotra/Wirebyte',
    imageSrc: projectImages.wirebyte,
    imageAlt: 'Wirebyte interface with a table of captured packets and details for the selected packet.',
    visual: 'network',
  },
  {
    name: 'ZenOS',
    slug: 'zenos',
    category: 'Systems',
    label: 'OPERATING SYSTEMS',
    tags: ['WebAssembly', 'Systems'],
    description:
      'An operating system with native WebAssembly support. An experiment in what a different foundation could look like.',
    detail:
      'ZenOS explores operating system design with WebAssembly as a native part of the system. A project driven by curiosity about runtimes and the foundations that applications depend on.',
    href: 'https://github.com/vikram-kangotra/ZenOS',
    imageSrc: projectImages.zenos,
    imageAlt: 'The ZenOS boot console showing the project name and startup output.',
    visual: 'os',
  },
  {
    name: 'Lamp',
    slug: 'lamp',
    category: 'Libraries',
    label: 'MACHINE LEARNING',
    tags: ['Rust', 'Machine learning'],
    description:
      'Learning machine learning from the inside out. An educational, PyTorch-inspired library written in Rust.',
    detail:
      'Lamp is an attempt to build a PyTorch-like library in Rust for educational purposes. I am building it to understand how tensor operations and automatic differentiation work.',
    href: 'https://github.com/vikram-kangotra/lamp',
    imageSrc: projectImages.lamp,
    visual: 'library',
  },
  {
    name: 'Sudoku Solver',
    slug: 'sudoku-solver',
    category: 'Applications',
    label: 'DESKTOP APPLICATION',
    tags: ['GTK4', 'Algorithms'],
    description:
      'A native desktop take on a classic puzzle, powered by the Wave Function Collapse algorithm.',
    detail:
      'A GTK4 and libadwaita application that solves Sudoku using Wave Function Collapse. The project brings algorithm exploration together with a native Linux graphical interface.',
    href: 'https://gitlab.com/cyberphantom52/sudoku-solver',
    imageSrc: projectImages['sudoku-solver'],
    imageAlt: 'Sudoku Solver desktop app with a nine-by-nine puzzle and controls for selecting a puzzle.',
    relatedPost: 'crafting-a-distinctive-path',
    visual: 'sudoku',
  },
  {
    name: 'The Chinar Engine',
    slug: 'the-chinar-engine',
    category: 'Libraries',
    label: 'GAME DEVELOPMENT',
    tags: ['ECS', '2D / 3D'],
    description: 'An entity-component-system approach to building a 2D and 3D game engine.',
    detail:
      'The Chinar Engine explores an entity-component-system architecture for 2D and 3D game development, with a focus on the building blocks of a game engine.',
    href: 'https://github.com/vikram-kangotra/The-Chinar-Engine',
    imageSrc: projectImages.chinar,
    visual: 'engine',
  },
];
export default projects.map(({ imageSrc, ...project }) => ({
  ...project,
  imageSrc: { src: imageSrc.src, width: imageSrc.width, height: imageSrc.height },
  imageSrcSet: imageSrc.srcSet,
}));
