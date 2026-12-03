import type { ToolConfig } from '@itsjust/core';

const toolConfig = {
  id: 'shape-generator',
  name: 'Shape Generator',
  description:
    'Generate crisp geometric shapes with adjustable size, stroke, and colors. Preview instantly, export as SVG/PNG/PDF, and share via URL — 100% client-side.',
  version: '1.0.0',
  exportFormats: ['png', 'jpeg', 'webp', 'pdf', 'json'],
  features: {
    export: true,
    autoSave: true,
    undoRedo: true,
    sidebar: true,
    statusBar: true,
    darkMode: true,
  },
  theme: {
    accent: '#0d9488',
    accentHover: '#0f766e',
    accentSubtle: 'rgba(13, 148, 136, 0.12)',
    brand: 'Shape Generator',
    icon: '⬢',
  },
  shortcuts: [
    {
      title: 'Shape Generator',
      shortcuts: [
        { keys: 'C', label: 'Circle', description: 'generate a circle' },
        { keys: 'S', label: 'Square', description: 'generate a square' },
        { keys: 'T', label: 'Triangle', description: 'generate a triangle' },
        { keys: 'N', label: 'Star', description: 'generate a star' },
        { keys: 'X', label: 'Hexagon', description: 'generate a hexagon' },
        { keys: 'V', label: 'Pentagon', description: 'generate a pentagon' },
        {
          keys: '[ / ]',
          label: 'Stroke width',
          description: 'decrease / increase stroke width',
        },
        {
          keys: ', / .',
          label: 'Fill opacity',
          description: 'decrease / increase fill opacity',
        },
        { keys: 'R', label: 'Randomize', description: 'randomize shape, colors and size' },
        {
          keys: 'Delete',
          label: 'Remove shape',
          description: 'remove the generated shape',
        },
      ],
    },
  ],
} satisfies ToolConfig;

export default toolConfig;
