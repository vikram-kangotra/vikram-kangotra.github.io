export const projectEvidence = {
  wirebyte: {
    caption: 'A capture open in Wirebyte',
    regions: [
      { label: 'Packet list', box: [2, 18, 95, 44], description: 'One row per packet. The list summarizes endpoints, protocol, and packet length.' },
      { label: 'Decoded fields', box: [2, 62, 51, 23], description: 'The selected packet opens as a tree of layers and fields below the capture list.' },
      { label: 'Raw bytes', box: [53, 62, 45, 24], description: 'The hex view shows the same packet’s bytes beside its decoded fields.' },
    ],
  },
  'sudoku-solver': {
    caption: 'Sudoku Solver with a completed grid',
    regions: [
      { label: 'Puzzle grid', box: [28, 13, 60, 71], description: 'The board sits beside the About panel in this capture. Each cell holds a value from one to nine.' },
      { label: 'Solver controls', box: [30, 84, 58, 12], description: 'Generate Solution asks the solver to complete the grid. Reset lets you start over.' },
    ],
    note: {
      title: 'From an algorithm to an app',
      text: 'A college friend and I paired a Wave Function Collapse solver with a GTK4 interface, then packaged the result as a Flatpak. The write-up tells the story of getting those pieces into one app.',
    },
  },
  zenos: {
    caption: 'The ZenOS shell after startup',
    note: {
      title: 'Run a module from the shell',
      text: 'The shell can load a WebAssembly module from the filesystem and hand it to the runtime. The boot screen shows the earlier work the OS has to do before a command can run.',
    },
  },
  lamp: {
    caption: 'Rust source alongside training output',
    note: {
      title: 'A small example end to end',
      text: 'The repository includes an XOR example. It gives readers a small problem to follow through the library rather than starting with a large model.',
    },
  },
  'the-chinar-engine': {
    caption: 'Engine source, build output, and a running scene',
    note: {
      title: 'The engine and the scene',
      text: 'The repository separates the engine from its examples. This screenshot shows both sides of that boundary: the code in an editor and a minimal scene running in its own window.',
    },
  },
};
