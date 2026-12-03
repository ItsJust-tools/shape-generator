import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';

const { shapeState } = vi.hoisted(() => ({
  shapeState: {
    shape: 'circle',
    size: 320,
    strokeWidth: 8,
    fillOpacity: 0.85,
    fillColor: '#10b981',
    strokeColor: '#047857',
    isEmpty: false,
  },
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();
const mockToolbarActions = { canUndo: true, canRedo: true, onUndo: vi.fn(), onRedo: vi.fn() };

vi.mock('@itsjust/core', () => ({
  ToolShell: ({ toolbar, sidebar, canvas, statusBar }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
    </div>
  ),
  ImportExport: ({ onShare }: { onShare?: () => void }) => (
    <button type="button" onClick={onShare}>
      trigger-share
    </button>
  ),
  useTool: () => ({
    state: {
      data: { ...shapeState },
      setData: mockSetData,
      isDirty: false,
      lastSaved: 'just now',
      canUndo: true,
      canRedo: true,
      undo: vi.fn(),
      redo: vi.fn(),
    },
    toast: mockToast,
    supportedFormats: ['json'],
    handleExport: mockHandleExport,
    importFromFile: mockImport,
    isImporting: false,
    toolbarActions: mockToolbarActions,
  }),
}));

vi.mock('@/tool', () => ({
  toolConfig: {
    id: 'shape-generator',
    name: 'Shape Generator',
    version: '1.0.0',
    features: { sidebar: true },
    theme: { brand: 'Shape Generator' },
  },
  templateBaseVersion: '1.4.0',
  Canvas: ({ state }: { state: Record<string, unknown> }) => (
    <div>canvas:{String(state.shape)}</div>
  ),
  Toolbar: () => <div>toolbar</div>,
  Sidebar: () => <div>sidebar</div>,
  shapeGeneratorTool: {
    initialState: shapeState,
    serialize: (s: unknown) => JSON.stringify(s),
    deserialize: () => ({ success: true, data: shapeState }),
  },
  applyShortcut: (s: unknown, action: { type: string }) => ({
    ...(s as object),
    __action: action.type,
  }),
  shortcutAction: () => null,
  randomState: () => shapeState,
  summaryText: () => 'summary',
  renderSvg: () => '<svg></svg>',
}));

describe('app client and help page', () => {
  beforeEach(() => {
    mockSetData.mockReset();
    mockToast.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    Object.defineProperty(navigator, 'share', {
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    window.history.replaceState(null, '', 'http://localhost:3000/?state=e30%3D');
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('renders the tool shell with toolbar, sidebar and canvas', () => {
    render(<ToolClient />);
    expect(screen.getByText('toolbar')).toBeInTheDocument();
    expect(screen.getByText('sidebar')).toBeInTheDocument();
    expect(screen.getByText('canvas:circle')).toBeInTheDocument();
  });

  it('handles share flow in tool client', async () => {
    render(<ToolClient />);

    expect(screen.getByText('toolbar')).toBeInTheDocument();
    fireEvent.click(screen.getByText('trigger-share'));

    expect(mockToast).toHaveBeenCalled();
  });

  it('registers a window keyboard handler that is cleaned up on unmount', () => {
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<ToolClient />);
    expect(addSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
