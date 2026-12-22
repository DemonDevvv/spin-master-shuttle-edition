/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { EndModal } from './components/EndModal';
import { GameHUD } from './components/GameHUD';
import { TitleScreen } from './components/TitleScreen';
import { DrawerTab, UpgradeDrawer } from './components/UpgradeDrawer';
import { SpinMasterEngine } from './game/engine';
import { HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpinMasterEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('upgrades');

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
      {/* Vertical 9:16 arcade cabinet frame (edge-to-edge on mobile, bigger crisp stage on desktop) */}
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

        {/* Tabbed Upgrades, Rings, Blades, Skins & Presets Drawer */}
        {hud && (
          <UpgradeDrawer
            open={drawerOpen}
            tab={drawerTab}
            hud={hud}
            onTabChange={setDrawerTab}
            onClose={closeUpgrades}
            onBuyRunUpgrade={(k) => engineRef.current?.buyRunUpgrade(k)}
            onUpgradeCore={() => engineRef.current?.upgradeCoreLevel()}
            onUpgradeBlade={(b) => engineRef.current?.upgradeBladeLevel(b)}
            onUnlockRing={(idx) => engineRef.current?.unlockRing(idx)}
            onAddBlade={(idx) => engineRef.current?.addBladeToRing(idx)}
            onSetRingBlade={(idx, bt) => engineRef.current?.setRingBladeType(idx, bt)}
            onToggleRingDir={(idx) => engineRef.current?.toggleRingDirection(idx)}
            onSetRotationMode={(m) => engineRef.current?.setRotationMode(m)}
            onBuyPermNode={(id) => engineRef.current?.buyPermNode(id)}
            onSelectSkin={(id) => engineRef.current?.selectOrBuySkin(id)}
            onSavePreset={(idx) => engineRef.current?.savePreset(idx)}
            onLoadPreset={(idx) => engineRef.current?.loadPreset(idx)}
            onToggleVibration={() => engineRef.current?.toggleVibration()}
            onToggleTrails={() => engineRef.current?.toggleTrails()}
            onResetProgress={() => {
              setDrawerOpen(false);
              engineRef.current?.resetAllProgress();
            }}
          />
        )}
      </div>
    </main>
  );
}
