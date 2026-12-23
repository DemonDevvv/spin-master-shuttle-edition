/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { EndModal } from './components/EndModal';
import { GameHUD } from './components/GameHUD';
import { TitleScreen } from './components/TitleScreen';
import { UpdateBanner } from './components/UpdateBanner';
import { DrawerTab, UpgradeDrawer } from './components/UpgradeDrawer';
import { SpinMasterEngine } from './game/engine';
import { checkForUpdate, notifyOtaAppReady, RemoteVersionInfo } from './game/updateCheck';
import { HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpinMasterEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('upgrades');
  const [updateInfo, setUpdateInfo] = useState<RemoteVersionInfo | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SpinMasterEngine(canvas, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    notifyOtaAppReady();
    let active = true;
    checkForUpdate(2000).then((remote) => {
      if (active && remote) setUpdateInfo(remote);
    });
    return () => {
      active = false;
    };
  }, []);

  const openUpgrades = (tab: DrawerTab = 'upgrades') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
    if (engineRef.current && hud?.phase === 'playing') {
      engineRef.current.setPaused(true);
    }
  };

  const closeUpgrades = () => {
    setDrawerOpen(false);
    if (engineRef.current && hud?.phase === 'paused') {
      engineRef.current.setPaused(false);
    }
  };

  return (
    <main className="desktop-grid-bg w-full h-full flex items-center justify-center overflow-hidden">
      {/* Discrete remote update banner (non-blocking, silent when offline) */}
      {updateInfo && !updateDismissed && (
        <UpdateBanner info={updateInfo} onDismiss={() => setUpdateDismissed(true)} />
      )}

      {/* Vertical 9:16 arcade cabinet frame (edge-to-edge on mobile, crisp stage on desktop) */}
      <div
        className="relative w-full h-full sm:w-auto sm:h-[calc(100vh-10px)] sm:max-h-[960px] sm:aspect-[9/16] sm:rounded-[24px] sm:border-2 sm:border-sky-400/45 sm:shadow-[0_0_54px_rgba(14,165,233,0.24)] overflow-hidden bg-[#050c1d]"
      >
        {/* Isolated 60 FPS Canvas Layer */}
        <canvas
          ref={canvasRef}
          className="block w-full h-full touch-none select-none cursor-crosshair"
        />

        {/* Title Screen over live animated crystal core */}
        {hud && hud.phase === 'title' && !drawerOpen && (
          <TitleScreen
            hud={hud}
            onSelectMode={(m) => engineRef.current?.setMode(m)}
            onSelectWorld={(w) => engineRef.current?.setWorld(w)}
            onSelectDifficulty={(d) => engineRef.current?.setDifficulty(d)}
            onStart={() => engineRef.current?.startNewRun()}
            onStartFresh={() => engineRef.current?.startNewRun(hud.mode, 1)}
            onOpenTab={(tab) => openUpgrades(tab)}
            onToggleMute={() => engineRef.current?.toggleMute()}
          />
        )}

        {/* Active Gameplay HUD & Fixed Anti-Bug Skill Buttons */}
        {hud && hud.phase !== 'title' && (
          <GameHUD
            hud={hud}
            onSkill={(id) => engineRef.current?.triggerSkill(id)}
            onShuttleBurst={() => engineRef.current?.triggerShuttleBurst()}
            onDash={() => engineRef.current?.triggerDash()}
            onOpenUpgrades={() => openUpgrades('upgrades')}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onTogglePause={() => {
              if (hud.phase === 'playing') engineRef.current?.setPaused(true);
              else if (hud.phase === 'paused') engineRef.current?.setPaused(false);
            }}
            onCycleSpeed={() => engineRef.current?.cycleSpeed()}
          />
        )}

        {/* Pause / Stage Clear / Victory / Game Over Modal */}
        {hud && !drawerOpen && (
          <EndModal
            hud={hud}
            onResume={() => engineRef.current?.setPaused(false)}
            onNextStage={() => engineRef.current?.nextStage()}
            onContinue={() => engineRef.current?.continueRun()}
            onRestart={() => engineRef.current?.startNewRun()}
            onOpenUpgrades={() => openUpgrades('rings')}
            onReturnTitle={() => engineRef.current?.returnToTitle()}
          />
        )}

        {/* Tabbed ULTRA MEGA V3 Workshop Drawer */}
        {hud && (
          <UpgradeDrawer
            open={drawerOpen}
            tab={drawerTab}
            hud={hud}
            onTabChange={setDrawerTab}
            onClose={closeUpgrades}
            onBuyRunUpgrade={(k) => engineRef.current?.buyRunUpgrade(k)}
            onUpgradeCore={() => engineRef.current?.upgradeCoreLevel()}
            onUnlockBlade={(b) => engineRef.current?.unlockBlade(b)}
            onUpgradeBlade={(b) => engineRef.current?.upgradeBladeLevel(b)}
            onUpgradeBladeMulti={(b, n) => engineRef.current?.upgradeBladeLevels(b, n)}
            onApplyRingSynergy={(id) => engineRef.current?.applyRingSynergy(id)}
            onUnlockRing={(idx) => engineRef.current?.unlockRing(idx)}
            onAddBlade={(idx) => engineRef.current?.addBladeToRing(idx)}
            onSetRingBlade={(idx, bt) => engineRef.current?.setRingBladeType(idx, bt)}
            onToggleRingDir={(idx) => engineRef.current?.toggleRingDirection(idx)}
            onSetRotationMode={(m) => engineRef.current?.setRotationMode(m)}
            onBuyPermNode={(id) => engineRef.current?.buyPermNode(id)}
            onToggleOrBuyRelic={(id) => engineRef.current?.toggleOrBuyRelic(id)}
            onClaimAchievement={(id) => engineRef.current?.claimAchievement(id)}
            onClaimDailyMission={(id) => engineRef.current?.claimDailyMission(id)}
            onClaimDailyStreak={() => engineRef.current?.claimDailyStreak()}
            onSelectSkin={(id) => engineRef.current?.selectOrBuySkin(id)}
            onSavePreset={(idx) => engineRef.current?.savePreset(idx)}
            onLoadPreset={(idx) => engineRef.current?.loadPreset(idx)}
            onSetGraphics={(q) => engineRef.current?.setGraphicsQuality(q)}
            onToggleVibration={() => engineRef.current?.toggleVibration()}
            onToggleTrails={() => engineRef.current?.toggleTrails()}
            onExportBackup={() => engineRef.current?.exportBackup() ?? ''}
            onImportBackup={(raw) => engineRef.current?.importBackup(raw) ?? false}
            onResetProgress={() => {
              setDrawerOpen(false);
              engineRef.current?.resetAllProgress();
            }}
            onUpgradeEnhance={(id) => engineRef.current?.upgradeEnhance(id)}
            onConvertGoldToEssence={() => engineRef.current?.convertGoldToEssence()}
            onAscend={() => engineRef.current?.performAscension()}
            onRandomizeChaosBuild={() => engineRef.current?.randomizeChaosBuild()}
          />
        )}
      </div>
    </main>
  );
}
