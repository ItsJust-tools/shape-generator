'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { ToolShell, useTool, ImportExport } from '@itsjust/core';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import {
  toolConfig,
  templateBaseVersion,
  Canvas,
  Toolbar,
  Sidebar,
  shapeGeneratorTool,
  applyShortcut,
  shortcutAction,
  randomState,
  summaryText,
  renderSvg,
} from '@/tool';
import type { ToolState, ShortcutAction } from '@/tool';
import type { ToolbarActions } from '@itsjust/core';

export default function ToolClient() {
  const ToolShellCompat = ToolShell as unknown as ComponentType<Record<string, unknown>> & {
    Toolbar?: ComponentType<{ children?: ReactNode }>;
    Body?: ComponentType<{ children?: ReactNode }>;
    Sidebar?: ComponentType<{ children?: ReactNode }>;
    Canvas?: ComponentType<{ children?: ReactNode }>;
    StatusBar?: ComponentType<{ children?: ReactNode }>;
  };
  const canvasRef = useRef<HTMLDivElement>(null);
  const tool = useTool<ToolState>(shapeGeneratorTool, canvasRef);
  const setToolData = tool.state.setData;
  const showToast = tool.toast;
  const [isSharing, setIsSharing] = useState(false);
  const hasLoadedSharedState = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth > 768 && toolConfig.features.sidebar
  );

  const title = toolConfig.name;
  const state = tool.state.data;
  const { canUndo, canRedo, undo, redo } = tool.state;

  const doRandomize = useCallback(() => {
    setToolData(randomState());
  }, [setToolData]);

  const doCopySvg = useCallback(async () => {
    if (state.isEmpty) {
      showToast('Nothing to copy — generate a shape first', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(renderSvg(state));
      showToast('SVG markup copied to clipboard', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to copy SVG';
      showToast(message, 'error');
    }
  }, [showToast, state]);

  // ── Real keyboard shortcut handlers (no fake hotkeys) ─────────────────────
  // Latest values are mirrored into refs so a single stable window listener can
  // react to every key without re-subscribing on each render.
  const stateRef = useRef(state);
  const doRandomizeRef = useRef(doRandomize);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    doRandomizeRef.current = doRandomize;
  }, [doRandomize]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const action: ShortcutAction | null = shortcutAction(event);
      if (!action) return;
      event.preventDefault();
      if (action.type === 'randomize') {
        doRandomizeRef.current();
      } else {
        setToolData((prev) => applyShortcut(prev, action));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setToolData]);

  // ── Shared-URL hydration ──────────────────────────────────────────────────
  useEffect(() => {
    if (hasLoadedSharedState.current) return;
    hasLoadedSharedState.current = true;
    const params = new URLSearchParams(window.location.search);
    const encodedState = params.get('state');
    if (!encodedState) return;
    try {
      const serialized = decompressFromEncodedURIComponent(encodedState);
      if (!serialized) throw new Error('Invalid shared URL');
      const parsed: unknown = JSON.parse(serialized);
      const deserialized = shapeGeneratorTool.deserialize(parsed);
      if (!deserialized.success) throw new Error(deserialized.error);
      setToolData(deserialized.data);
      showToast('Loaded shape from shared URL', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load shared URL';
      showToast(message, 'error');
    }
  }, [setToolData, showToast]);

  const handleShare = useCallback(async () => {
    setIsSharing(true);
    try {
      const serialized = shapeGeneratorTool.serialize(stateRef.current);
      const encodedState = compressToEncodedURIComponent(serialized);
      if (!encodedState) throw new Error('Failed to encode state for URL');
      const url = new URL(window.location.href);
      url.searchParams.set('state', encodedState);
      url.searchParams.set('tool', toolConfig.id);
      window.history.replaceState(null, '', url.toString());

      const shareUrl = url.toString();
      if (navigator.share) {
        try {
          await navigator.share({ title, url: shareUrl });
          showToast('Shared URL ready', 'success');
          return;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return;
        }
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast('Share URL copied to clipboard', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create share URL';
      showToast(message, 'error');
    } finally {
      setIsSharing(false);
    }
  }, [showToast, title]);

  const toolbarActions = useMemo<ToolbarActions>(
    () => ({
      onUndo: canUndo ? undo : undefined,
      onRedo: canRedo ? redo : undefined,
      canUndo,
      canRedo,
      onExport: tool.handleExport,
      onReset: () => setToolData({ ...shapeGeneratorTool.initialState }),
      supportedFormats: tool.supportedFormats,
    }),
    [canUndo, canRedo, undo, redo, tool.handleExport, tool.supportedFormats, setToolData]
  );

  const toolbarContent = (
    <>
      <Toolbar
        state={state}
        onChange={(next) => setToolData(() => next)}
        onRandomize={doRandomize}
        onCopy={() => void doCopySvg()}
        onRemove={() => setToolData((prev) => ({ ...prev, isEmpty: true }))}
        onClear={() => setToolData(() => ({ ...shapeGeneratorTool.initialState }))}
        isEmpty={state.isEmpty}
      />
      <ImportExport
        formats={tool.supportedFormats}
        onExport={tool.handleExport}
        onImport={tool.importFromFile}
        isImporting={tool.isImporting}
        onShare={handleShare}
        isSharing={isSharing}
      />
    </>
  );

  const sidebarContent = (
    <Sidebar state={state} isEmpty={state.isEmpty} onCopySvg={() => void doCopySvg()} />
  );

  const canvasContent = (
    <div ref={canvasRef} className="h-full min-h-0">
      <Canvas state={state} onChange={(next) => setToolData(() => next)} isEmpty={state.isEmpty} />
    </div>
  );

  const statusBarContent = (
    <>
      <span
        className={`status-slot status-slot-state ${
          tool.state.isDirty ? 'status-unsaved' : 'status-saved'
        }`}
      >
        {tool.state.isDirty ? (
          <>
            <span className="status-saving-dot" />
            Unsaved
          </>
        ) : tool.state.lastSaved ? (
          <>Saved {tool.state.lastSaved}</>
        ) : (
          'Ready'
        )}
      </span>
      <span className="status-slot status-slot-summary">{summaryText(state)}</span>
      <span className="status-slot status-slot-tool-version">Tool v{toolConfig.version}</span>
      <span className="status-slot status-slot-template-version">
        Template v{templateBaseVersion}
      </span>
    </>
  );

  const hasLegacySections = Boolean(
    ToolShellCompat.Toolbar &&
    ToolShellCompat.Body &&
    ToolShellCompat.Sidebar &&
    ToolShellCompat.Canvas &&
    ToolShellCompat.StatusBar
  );

  return (
    <ToolShellCompat
      config={toolConfig}
      actions={toolbarActions}
      sidebarOpen={sidebarOpen}
      onSidebarChange={setSidebarOpen}
      toolbar={toolbarContent}
      sidebar={sidebarContent}
      canvas={canvasContent}
      statusBar={statusBarContent}
    >
      {hasLegacySections
        ? (() => {
            const ToolbarSection = ToolShellCompat.Toolbar as ComponentType<{
              children?: ReactNode;
            }>;
            const BodySection = ToolShellCompat.Body as ComponentType<{ children?: ReactNode }>;
            const SidebarSection = ToolShellCompat.Sidebar as ComponentType<{
              children?: ReactNode;
            }>;
            const CanvasSection = ToolShellCompat.Canvas as ComponentType<{
              children?: ReactNode;
            }>;
            const StatusBarSection = ToolShellCompat.StatusBar as ComponentType<{
              children?: ReactNode;
            }>;
            return (
              <>
                <ToolbarSection>{toolbarContent}</ToolbarSection>
                <BodySection>
                  <SidebarSection>{sidebarContent}</SidebarSection>
                  <CanvasSection>{canvasContent}</CanvasSection>
                </BodySection>
                <StatusBarSection>{statusBarContent}</StatusBarSection>
              </>
            );
          })()
        : null}
    </ToolShellCompat>
  );
}
