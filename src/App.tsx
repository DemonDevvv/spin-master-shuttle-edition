/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { CardDraftModal } from './components/CardDraftModal';
import { EndModal } from './components/EndModal';
import { FnfSecretModal } from './components/FnfSecretModal';
import { GameHUD } from './components/GameHUD';
import { HowToPlayModal } from './components/HowToPlayModal';
import { StoryCutsceneState, StoryModal } from './components/StoryModal';
import { TitleScreen } from './components/TitleScreen';
import { UpdateBanner } from './components/UpdateBanner';
import { DrawerTab, UpgradeDrawer } from './components/UpgradeDrawer';
import { WheelModal } from './components/WheelModal';
import { SpinMasterEngine } from './game/engine';
import { STORY_CHAPTERS } from './game/story';
import { checkForUpdate, notifyOtaAppReady, RemoteVersionInfo } from './game/updateCheck';
import { HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpinMasterEngine | null>(null);
  const autoGuideShownRef = useRef(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('upgrades');
  const [storyHubOpen, setStoryHubOpen] = useState(false);
  const [storyCutscene, setStoryCutscene] = useState<StoryCutsceneState | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [fnfOpen, setFnfOpen] = useState(false);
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
    if (hud && hud.phase === 'title' && !hud.tutorialSeen && !autoGuideShownRef.current) {
      autoGuideShownRef.current = true;
      setGuideOpen(true);
    }
  }, [hud]);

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
        {hud && hud.phase === 'title' && !drawerOpen && !storyHubOpen && !storyCutscene && !guideOpen && !wheelOpen && !fnfOpen && (
          <TitleScreen
            hud={hud}
            onSelectMode={(m) => engineRef.current?.setMode(m)}
            onSelectWorld={(w) => engineRef.current?.setWorld(w)}
            onSelectDifficulty={(d) => engineRef.current?.setDifficulty(d)}
            onStart={() => engineRef.current?.startNewRun()}
            onStartFresh={() => engineRef.current?.startNewRun(hud.mode, 1)}
            onOpenStory={() => setStoryHubOpen(true)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenWheel={() => setWheelOpen(true)}
            onUnlockFnf={() => engineRef.current?.unlockFnfSecret()}
            onOpenFnf={() => setFnfOpen(true)}
            onToggleAutoSkills={() => engineRef.current?.toggleAutoSkills()}
            onOpenTab={(tab) => openUpgrades(tab)}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onSetLang={(lang) => engineRef.current?.setLanguage(lang)}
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
            onToggleAutoSkills={() => engineRef.current?.toggleAutoSkills()}
            onSetRingSpread={(s) => engineRef.current?.setRingSpread(s)}
            onToggleShowHitboxes={() => engineRef.current?.toggleShowHitboxes()}
          />
        )}

        {/* Tactical Omega Card Draft Modal (Horde wave clear & boss kills) */}
        {hud && !drawerOpen && !storyCutscene && !storyHubOpen && (
          <CardDraftModal
            hud={hud}
            onPickCard={(card) => engineRef.current?.pickTacticalCard(card)}
          />
        )}

        {/* Pause / Stage Clear / Victory / Game Over Modal */}
        {hud && !drawerOpen && !storyCutscene && !storyHubOpen && (
          <EndModal
            hud={hud}
            onResume={() => engineRef.current?.setPaused(false)}
            onNextStage={() => engineRef.current?.nextStage()}
            onContinue={() => engineRef.current?.continueRun()}
            onRestart={() => engineRef.current?.startNewRun()}
            onOpenUpgrades={() => openUpgrades('rings')}
            onReturnTitle={() => engineRef.current?.returnToTitle()}
            onStoryOutro={(chapterId) => setStoryCutscene({ chapterId, kind: 'outro' })}
          />
        )}

        {/* Beginner 3-Step Guide Modal */}
        {hud && (
          <HowToPlayModal
            open={guideOpen}
            hud={hud}
            onClose={() => setGuideOpen(false)}
            onMarkSeen={() => engineRef.current?.markTutorialSeen()}
            onToggleAutoSkills={() => engineRef.current?.toggleAutoSkills()}
          />
        )}

        {/* Daily Cosmic Lucky Wheel Modal */}
        {hud && (
          <WheelModal
            open={wheelOpen}
            hud={hud}
            onClose={() => setWheelOpen(false)}
            onSpinWheel={(useFree) => engineRef.current?.spinLuckyWheel(useFree) ?? null}
          />
        )}

        {/* V5 Secret Friday Night Funkin' Mode */}
        {hud && (
          <FnfSecretModal
            open={fnfOpen}
            hud={hud}
            onClose={() => setFnfOpen(false)}
            onComplete={(res) =>
              engineRef.current?.recordFnfReward(res.score, res.coinsEarned, res.crystalsEarned, res.essenceEarned)
            }
          />
        )}

        {/* Story Mode Hub & Cutscene Dialogues (60 Chapters / 12 Acts) */}
        {hud && (
          <StoryModal
            open={storyHubOpen}
            hud={hud}
            cutscene={storyCutscene}
            onClose={() => setStoryHubOpen(false)}
            onSelectChapter={(chapterId) => {
              setStoryHubOpen(false);
              setStoryCutscene({ chapterId, kind: 'intro' });
            }}
            onClaimMilestone={(chapters) => engineRef.current?.claimStoryMilestone(chapters)}
            onCutsceneFinish={(chapterId, kind) => {
              setStoryCutscene(null);
              if (kind === 'intro') {
                engineRef.current?.startStoryChapter(chapterId);
              } else if (chapterId < STORY_CHAPTERS.length) {
                setStoryCutscene({ chapterId: chapterId + 1, kind: 'intro' });
              } else {
                engineRef.current?.returnToTitle();
                setStoryHubOpen(true);
              }
            }}
          />
        )}

        {/* Tabbed ULTRA MEGA V4.0 PLUS Workshop Drawer */}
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
            onToggleOrBuyDrone={(id) => engineRef.current?.toggleOrBuyDrone(id)}
            onUpgradeDrone={(id) => engineRef.current?.upgradeDrone(id)}
            onSetLang={(lang) => engineRef.current?.setLanguage(lang)}
            onOptimizeRings={() => engineRef.current?.optimizeRings()}
            onToggleAutoSkills={() => engineRef.current?.toggleAutoSkills()}
            onSetRingSpread={(s) => engineRef.current?.setRingSpread(s)}
            onToggleShowHitboxes={() => engineRef.current?.toggleShowHitboxes()}
          />
        )}
      </div>
    </main>
  );
}

