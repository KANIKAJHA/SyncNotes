// FILE: src/App.jsx | PURPOSE: Top-level router and state coordinator connecting LandingPage, Join modal, and Workspace | USED BY: main.jsx

import React, { useCallback, useEffect, useState } from 'react';
import { CollaborativeEditor } from './components/editor/CollaborativeEditor.jsx';
import { EditorToolbar } from './components/editor/EditorToolbar.jsx';
import { VersionPreview } from './components/history/VersionPreview.jsx';
import { VersionTimeline } from './components/history/VersionTimeline.jsx';
import { JoinRoomModal } from './components/landing/JoinRoomModal.jsx';
import { LandingPage } from './components/landing/LandingPage.jsx';
import { Header } from './components/layout/Header.jsx';
import { MainLayout } from './components/layout/MainLayout.jsx';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { PresenceBar } from './components/presence/PresenceBar.jsx';
import { SimulationPanel } from './components/simulation/SimulationPanel.jsx';
import { STORAGE_KEYS, USER_PROFILE, USER_SITE_ID } from './constants.js';
import { useCollaborativeDoc } from './hooks/useCollaborativeDoc.js';
import { useVersionHistory } from './hooks/useVersionHistory.js';
import { NotesProvider, useNotes } from './state/NotesContext.jsx';
import { loadFromStorage, saveToStorage } from './state/storage.js';
import {
  buildRoomUrl,
  createCustomCollaboratorProfile,
  getRoomIdFromPath,
  getTabRoomIdentity,
  saveTabRoomIdentity,
} from './utils/roomUtils.js';

// ===== WORKSPACE ROUTE VIEW =====

/**
 * Collaborative multi-pane workspace rendered when visiting `/room/[unique-id]`.
 */
function Workspace({ roomId, theme, onToggleTheme, onGoHome }) {
  const { activeNote, openOrCreateRoom, updateNoteTitle, updateNoteDoc } = useNotes();
  const [tabIdentity, setTabIdentity] = useState(() => getTabRoomIdentity(roomId));

  // Refresh tabIdentity whenever the route's roomId changes.
  useEffect(() => {
    setTabIdentity(getTabRoomIdentity(roomId));
    if (roomId) {
      openOrCreateRoom(roomId);
    }
  }, [roomId, openOrCreateRoom]);

  const {
    versions,
    previewVersion,
    isPreviewing,
    recordVersion,
    notifyOperationForHistory,
    selectPreviewVersion,
    exitPreview,
  } = useVersionHistory(activeNote);

  const collab = useCollaborativeDoc({
    activeNote,
    tabIdentity,
    updateNoteDoc,
    onOperationForHistory: notifyOperationForHistory,
  });

  const [openPaneSiteIds, setOpenPaneSiteIds] = useState([USER_SITE_ID, 'bot-ava']);
  const [linkCopied, setLinkCopied] = useState(false);

  // If this tab joined with a custom identity, prioritize their editor pane right away.
  useEffect(() => {
    if (tabIdentity && tabIdentity.siteId !== USER_SITE_ID) {
      setOpenPaneSiteIds((prev) => (prev.includes(tabIdentity.siteId) ? prev : [tabIdentity.siteId, USER_SITE_ID]));
    }
  }, [tabIdentity?.siteId]);

  useEffect(() => {
    if (collab.presencePeers.length === 0) return;
    const validIds = new Set(collab.presencePeers.map((p) => p.siteId));
    setOpenPaneSiteIds((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      return filtered.length > 0 ? filtered : [collab.presencePeers[0].siteId];
    });
  }, [collab.presencePeers]);

  const onlineReplicas = collab.replicaStates.filter((r) => r.online);
  const uniqueHashes = new Set(onlineReplicas.map((r) => r.hash));
  const allInSync = onlineReplicas.length > 0 && uniqueHashes.size === 1 && collab.inFlightCount === 0;

  const handleSaveManualSnapshot = () => {
    if (!activeNote) return;
    recordVersion({
      noteId: activeNote.id,
      text: collab.docText,
      authorProfile: tabIdentity || USER_PROFILE,
      label: 'Manual snapshot',
      force: true,
    });
  };

  const handleRestoreVersion = (version) => {
    if (!activeNote || !version) return;
    collab.restoreDocumentFromText(version.text);
    recordVersion({
      noteId: activeNote.id,
      text: version.text,
      authorProfile: tabIdentity || USER_PROFILE,
      label: `Restored (${version.label})`,
      force: true,
    });
    exitPreview();
  };

  const handleCopyRoomLink = async () => {
    const url = buildRoomUrl(roomId || activeNote?.id || '');
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleSelectCollaboratorPane = (siteId) => {
    setOpenPaneSiteIds((prev) => {
      if (prev.includes(siteId)) return prev;
      if (prev.length === 1) return [siteId];
      return [prev[0], siteId];
    });
  };

  const handleConfirmDirectJoin = ({ name, email, color }) => {
    const identity = createCustomCollaboratorProfile({ name, email, color });
    saveTabRoomIdentity(roomId, identity);
    setTabIdentity(identity);
  };

  const editorArea = (
    <div className="editor-card">
      <PresenceBar
        peers={collab.presencePeers}
        openPaneSiteIds={openPaneSiteIds}
        onSelectCollaboratorPane={handleSelectCollaboratorPane}
      />
      <EditorToolbar
        title={activeNote?.title || ''}
        onTitleChange={(nextTitle) => activeNote && updateNoteTitle(activeNote.id, nextTitle)}
        text={collab.docText}
        allInSync={allInSync}
        openPaneCount={openPaneSiteIds.length}
        onSetSinglePane={() => setOpenPaneSiteIds((prev) => [prev[0] || USER_SITE_ID])}
        onSetSplitPane={() => {
          const second = collab.presencePeers.find((p) => p.siteId !== USER_SITE_ID)?.siteId || USER_SITE_ID;
          setOpenPaneSiteIds([tabIdentity?.siteId || USER_SITE_ID, second]);
        }}
        onOpenAllPanes={() => setOpenPaneSiteIds(collab.presencePeers.map((p) => p.siteId))}
        onSaveSnapshot={handleSaveManualSnapshot}
      />

      {isPreviewing ? (
        <VersionPreview
          version={previewVersion}
          currentText={collab.docText}
          onRestore={handleRestoreVersion}
          onClose={exitPreview}
        />
      ) : (
        <div className={`editor-panes-grid editor-panes-grid--cols-${Math.min(openPaneSiteIds.length, 2)}`}>
          {openPaneSiteIds.map((siteId, idx) => (
            <CollaborativeEditor
              key={`pane-${idx}-${siteId}`}
              siteId={siteId}
              text={collab.peerTexts[siteId] ?? collab.docText}
              editVersion={collab.peerEditVersions[siteId]}
              remotePeers={collab.getRemotePeersFor(siteId)}
              allPeers={collab.presencePeers}
              replicaState={collab.replicaStates.find((r) => r.siteId === siteId)}
              canClosePane={openPaneSiteIds.length > 1}
              onSwitchPaneUser={(nextId) => setOpenPaneSiteIds((prev) => prev.map((id, i) => (i === idx ? nextId : id)))}
              onToggleOnline={collab.togglePeerOnline}
              onClosePane={() => setOpenPaneSiteIds((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))}
              onTextChange={collab.handlePeerTextChange}
              onCaretMove={collab.handlePeerCaretMove}
              getRestoredSelection={collab.getRestoredPeerSelection}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <MainLayout
        header={
          <Header
            allInSync={allInSync}
            inFlightCount={collab.inFlightCount}
            statusNotice={collab.statusNotice}
            botsPaused={collab.botsPaused}
            onToggleBots={() => collab.setBotsPaused((prev) => !prev)}
            theme={theme}
            onToggleTheme={onToggleTheme}
            roomId={roomId}
            linkCopied={linkCopied}
            onCopyRoomLink={handleCopyRoomLink}
            onGoHome={onGoHome}
          />
        }
        sidebar={<Sidebar />}
        editorArea={editorArea}
        simulationPanel={
          <SimulationPanel
            botsPaused={collab.botsPaused}
            onToggleBots={() => collab.setBotsPaused((prev) => !prev)}
            speedMultiplier={collab.speedMultiplier}
            onSpeedChange={collab.setSpeedMultiplier}
            minLatencyMs={collab.minLatencyMs}
            maxLatencyMs={collab.maxLatencyMs}
            onLatencyChange={collab.setLatencyRange}
            presencePeers={collab.presencePeers}
            replicaStates={collab.replicaStates}
            inFlightCount={collab.inFlightCount}
            opLog={collab.opLog}
            onTogglePeerOnline={collab.togglePeerOnline}
            onAddUser={(details) => setOpenPaneSiteIds((prev) => [...prev, collab.addCustomCollaborator(details)])}
            onRemoveUser={collab.removeCollaboratorPeer}
            onUpdateProfile={collab.updateCollaboratorProfile}
          />
        }
        timeline={
          <VersionTimeline
            versions={versions}
            previewVersion={previewVersion}
            onSelectPreview={selectPreviewVersion}
            onExitPreview={exitPreview}
            onRestoreVersion={handleRestoreVersion}
          />
        }
      />

      {!tabIdentity && (
        <JoinRoomModal
          roomId={roomId}
          allowCancel={false}
          onConfirm={handleConfirmDirectJoin}
        />
      )}
    </>
  );
}

// ===== CLIENT-SIDE ROUTER SHELL =====

/**
 * Handles client-side routing between `/` (LandingPage) and `/room/[id]` (Workspace).
 */
function AppRouter() {
  const { openOrCreateRoom } = useNotes();
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [theme, setTheme] = useState(() => loadFromStorage(STORAGE_KEYS.THEME, 'light'));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveToStorage(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
    }
  }, []);

  const toggleTheme = useCallback(() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')), []);
  const roomId = getRoomIdFromPath(pathname);

  if (!roomId) {
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onCreateRoom={(id) => openOrCreateRoom(id)}
        onNavigateToRoom={(id) => navigate(`/room/${id}`)}
      />
    );
  }

  return (
    <Workspace
      roomId={roomId}
      theme={theme}
      onToggleTheme={toggleTheme}
      onGoHome={() => navigate('/')}
    />
  );
}

// ===== ROOT APP COMPONENT =====

/**
 * Top-level App wrapper providing global Notes state.
 * @returns {JSX.Element} Root application element.
 */
export default function App() {
  return (
    <NotesProvider>
      <AppRouter />
    </NotesProvider>
  );
}
