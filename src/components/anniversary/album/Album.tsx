"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Character from "../Character";
import type { CharacterId } from "../characters";
import { Bubble, ChatBeat, isRightSide, NarrationBeat, TitleCardBeat } from "./beats";
import {
  clearPosition,
  loadPosition,
  loadStickers,
  nextMoment,
  nextPosition,
  savePosition,
  saveStickers,
  START,
} from "./progress";
import { ClockBeat, ComposeBeat, CourageBeat, JoinBeat, LightsBeat, MoonBeat, PromptBeat, RunBeat, StickerBeat, TreeBeat, UploadBeat } from "./sceneBeats";
import { KickBeat, LapsBeat, PocketBeat, SearchBeat, StatueBeat, TravelBeat } from "./sceneBeats2";
import { BusBeat, CandleBeat, CapsBeat, CinemaBeat, CounterBeat, EnvelopeBeat, PickerBeat, TearBeat } from "./sceneBeats3";
import { LocateBeat, NailsBeat, OpticBeat, PinboardBeat, RankBeat, WiggleBubble } from "./sceneBeats4";
import { ChoiceBeat, DozeBeat, PicnicBeat, SkateBeat, StampBeat, TicketsBeat } from "./sceneBeats5";
import { CalendarBeat, CallBeat, CertificateBeat, ConcertBeat, DaysBeat, DialBeat, EyechartBeat, MatchesBeat, ParkBeat, PhotoBeat, PourBeat, PuzzleBeat, RecordBeat, SeaBeat } from "./sceneBeats6";
import StickerArt from "./StickerArt";
import type { Album as AlbumData, Beat, CastMember, Extra, Position, SceneId, StageAct } from "./types";

type Phase = "cover" | "playing" | "end";

const SCENES: Record<SceneId, string> = {
  night: "linear-gradient(#1b1330, #3a2150 60%, #6b3a5e)",
  indoor: "linear-gradient(#5b3d2e, #7a5340 60%, #8f6650)",
  day: "linear-gradient(#7cc4e8, #b9e2f2 60%, #e8f4e0)",
  school: "linear-gradient(#141029, #2c1d4a 60%, #4a2d5c)",
  roof: "linear-gradient(#0d0b1f, #22183d 55%, #3d2652)",
  rooftop: "linear-gradient(#0f0c24, #261a45 55%, #45295a)",
  bosphorus: "linear-gradient(#0b0a22, #1d1840 50%, #2c2350)",
  library: "linear-gradient(#3b2a22, #4a3328 60%, #5a3e30)",
  classroom: "linear-gradient(#d9cbb0, #cbb994 60%, #bba67f)",
  campus: "linear-gradient(#070915, #111735 60%, #1a2140)",
  street: "linear-gradient(#0a0d1f, #18203f 60%, #232a4a)",
  snow: "linear-gradient(#141a33, #2a3560 60%, #48568a)",
  cinema: "radial-gradient(ellipse at top, #33416e 0%, #120c1c 65%)",
  lawn: "linear-gradient(#8fd0f0, #cfeefa 65%)",
  map: "linear-gradient(90deg, #a9d6e5 0 50%, #e9dcb8 50% 100%)",
  bus: "linear-gradient(#9fc6e0, #d7ecf5 50%, #6b6a78 50%)",
};

/** What the characters stand on. */
const GROUNDS: Record<SceneId, string> = {
  night: "bg-[#4e9a43] shadow-[inset_0_6px_0_#6fbf5a]",
  day: "bg-[#4e9a43] shadow-[inset_0_6px_0_#6fbf5a]",
  school: "bg-[#4e9a43] shadow-[inset_0_6px_0_#6fbf5a]",
  indoor: "bg-[#6b4a35] shadow-[inset_0_6px_0_#8a6247]",
  roof: "bg-[#5d5a66] shadow-[inset_0_6px_0_#7d7a87]",
  rooftop: "bg-[#5d5a66] shadow-[inset_0_6px_0_#7d7a87]",
  bosphorus: "bg-[#5d5a66] shadow-[inset_0_6px_0_#7d7a87]",
  library: "bg-[#6b4a35] shadow-[inset_0_6px_0_#8a6247]",
  classroom: "bg-[#8a6a4f] shadow-[inset_0_6px_0_#a5825f]",
  campus: "bg-[#24331f] shadow-[inset_0_6px_0_#34472c]",
  street: "bg-[#3a3946] shadow-[inset_0_6px_0_#555463]",
  snow: "bg-[#e8eef7] shadow-[inset_0_6px_0_#ffffff]",
  cinema: "bg-[#5a1f27] shadow-[inset_0_6px_0_#7a2a35]",
  lawn: "bg-[#5aa84e] shadow-[inset_0_6px_0_#7cc06a]",
  map: "bg-[#8a8170] shadow-[inset_0_6px_0_#a39a88]",
  bus: "bg-[#4d4c58] shadow-[inset_0_6px_0_#62616e]",
};

const STARS = [
  [8, 12], [18, 30], [27, 8], [35, 22], [44, 14], [52, 34], [61, 6], [69, 26], [77, 12], [86, 30], [93, 10],
];

export default function Album({ album }: { album: AlbumData }) {
  // Rendered only in the browser (see AlbumClient), so localStorage can be read on the first render.
  const [phase, setPhase] = useState<Phase>("cover");
  const [saved] = useState<Position | null>(() => loadPosition(album));
  const [pos, setPos] = useState<Position>(START);
  const [finished, setFinished] = useState(false);
  const [stickers, setStickers] = useState<string[]>(loadStickers);
  const [openExtra, setOpenExtra] = useState<Extra | null>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  // The sparkle that opened the popup gets focus back when it closes
  const extraTrigger = useRef<HTMLElement | null>(null);
  const closeExtra = useCallback(() => {
    setOpenExtra(null);
    requestAnimationFrame(() => extraTrigger.current?.focus({ preventScroll: true }));
  }, []);

  // When a beat finishes, its own button (Gönder, Yükle…) may vanish and take keyboard focus with it:
  // hand focus to the footer's "Devam" instead of leaving it on the page body.
  useEffect(() => {
    if (!finished) return;
    const active = document.activeElement;
    if (!active || active === document.body) primaryRef.current?.focus({ preventScroll: true });
  }, [finished]);
  // Who spoke last on stage; `n` changes on every line so the same speaker can hop again
  const [speaker, setSpeaker] = useState<Speaker | null>(null);
  const onSpeak = useCallback(
    (id: string, act: StageAct = "talk") => setSpeaker((s) => ({ id, act, n: (s?.n ?? 0) + 1 })),
    []
  );

  const earn = useCallback((id: string) => {
    setStickers((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveStickers(next);
      return next;
    });
  }, []);

  const goTo = useCallback((p: Position | null) => {
    setFinished(false);
    setSpeaker(null);
    if (!p) {
      clearPosition();
      setPhase("end");
      return;
    }
    setPos(p);
    savePosition(p);
  }, []);

  const start = (p: Position) => {
    goTo(p);
    setPhase("playing");
  };

  const onFinish = useCallback(() => setFinished(true), []);

  if (phase === "cover" || phase === "end") {
    return (
      <Frame>
        <Cover
          title={album.title}
          ended={phase === "end"}
          canResume={phase === "cover" && saved !== null}
          onOpen={() => start(START)}
          onResume={() => saved && start(saved)}
        />
      </Frame>
    );
  }

  const page = album.pages[pos.page];
  const moment = page.moments[pos.moment];
  const beat = moment.beats[pos.beat];

  const primary = () => {
    if (!finished) setFinished(true);
    else goTo(nextPosition(album, pos));
  };

  return (
    <Frame>
      {/* Header: page and moment */}
      <header className="flex items-start justify-between gap-3 border-b-4 border-[#2b1e1b] bg-[#fff4e8] px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] text-[#2b1e1b]">
        <div className="min-w-0">
          <p className="truncate text-xs uppercase tracking-wider text-[#2b1e1b]/60">
            {page.title} · {page.dateRange}
          </p>
          <AnimatePresence mode="wait">
            <motion.h2
              key={moment.id}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="truncate text-xl"
            >
              {moment.title}
            </motion.h2>
          </AnimatePresence>
        </div>
        {moment.date && <p className="shrink-0 pt-4 text-sm text-[#2b1e1b]/70">{moment.date}</p>}
      </header>

      {/* Stage */}
      <AnimatePresence mode="wait">
        <motion.section
          key={`${pos.page}-${pos.moment}`}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.35 }}
          className="relative h-[34%] shrink-0 overflow-hidden"
          style={{ background: SCENES[moment.scene] }}
        >
          <Backdrop scene={moment.scene} />
          <Cast cast={album.cast} ids={moment.cast ?? []} sprites={moment.sprites} year={page.year} speaker={speaker} />
          <StickerTray ids={stickers} captions={album.stickers ?? {}} />
          {(moment.extras ?? []).map((x) => (
            <motion.button
              key={x.id}
              aria-label={`Gizli: ${x.label}`}
              onClick={(e) => {
                extraTrigger.current = e.currentTarget;
                setOpenExtra(x);
              }}
              animate={{ scale: [1, 1.15, 1], opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="absolute z-10 grid h-10 w-10 cursor-pointer place-items-center text-xl"
              style={{ left: `${x.left}%`, top: `${x.top}%` }}
            >
              {x.icon}
            </motion.button>
          ))}
          <div className={`absolute inset-x-0 bottom-0 h-5 ${GROUNDS[moment.scene]}`} />
        </motion.section>
      </AnimatePresence>

      {/* Beat area: each beat handles its own taps */}
      <section data-scroller className="relative min-h-0 flex-1 overflow-y-auto bg-[#2b1e1b] px-4">
        <BeatView
          key={`${pos.page}-${pos.moment}-${pos.beat}`}
          beat={beat}
          cast={album.cast}
          finished={finished}
          onFinish={onFinish}
          onEarn={earn}
          onNext={() => goTo(nextPosition(album, pos))}
          year={page.year}
          onSpeak={onSpeak}
        />
      </section>

      {/* Controls */}
      <footer className="flex items-center justify-between gap-3 border-t-4 border-[#2b1e1b] bg-[#fff4e8] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <button
          onClick={() => goTo(nextMoment(album, pos))}
          className="cursor-pointer px-2 py-3 text-sm text-[#2b1e1b]/60 underline underline-offset-4 hover:text-[#2b1e1b]"
        >
          Anı geç
        </button>
        <button
          ref={primaryRef}
          onClick={primary}
          className={`min-h-12 min-w-32 cursor-pointer border-4 border-[#2b1e1b] px-5 py-2 text-lg shadow-[3px_3px_0_#2b1e1b] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
            finished ? "bg-[#ff5d8f]" : "bg-[#fff4e8]"
          } text-[#2b1e1b]`}
        >
          {finished ? "Devam ▸" : "Tümünü göster"}
        </button>
      </footer>

      <AnimatePresence>
        {openExtra && <ExtraPopup extra={openExtra} cast={album.cast} onClose={closeExtra} />}
      </AnimatePresence>
    </Frame>
  );
}

function BeatView(props: {
  beat: Beat;
  cast: Record<string, CastMember>;
  finished: boolean;
  onFinish: () => void;
  onEarn: (id: string) => void;
  onNext: () => void;
  year: number;
  onSpeak: (id: string, act?: StageAct) => void;
}) {
  const { beat, ...rest } = props;
  switch (beat.type) {
    case "chat":
      return <ChatBeat beat={beat} {...rest} />;
    case "narration":
      return <NarrationBeat beat={beat} {...rest} />;
    case "titleCard":
      return <TitleCardBeat beat={beat} {...rest} />;
    case "upload":
      return <UploadBeat beat={beat} {...rest} />;
    case "sticker":
      return <StickerBeat beat={beat} {...rest} />;
    case "compose":
      return <ComposeBeat beat={beat} {...rest} />;
    case "prompt":
      return <PromptBeat beat={beat} {...rest} />;
    case "moon":
      return <MoonBeat beat={beat} {...rest} />;
    case "run":
      return <RunBeat beat={beat} {...rest} />;
    case "tree":
      return <TreeBeat beat={beat} {...rest} />;
    case "lights":
      return <LightsBeat beat={beat} {...rest} />;
    case "courage":
      return <CourageBeat beat={beat} {...rest} />;
    case "clock":
      return <ClockBeat beat={beat} {...rest} />;
    case "join":
      return <JoinBeat beat={beat} {...rest} />;
    case "search":
      return <SearchBeat beat={beat} {...rest} />;
    case "statue":
      return <StatueBeat beat={beat} {...rest} />;
    case "travel":
      return <TravelBeat beat={beat} {...rest} />;
    case "kick":
      return <KickBeat beat={beat} {...rest} />;
    case "laps":
      return <LapsBeat beat={beat} {...rest} />;
    case "pocket":
      return <PocketBeat beat={beat} {...rest} />;
    case "picker":
      return <PickerBeat beat={beat} {...rest} />;
    case "tear":
      return <TearBeat beat={beat} {...rest} />;
    case "cinema":
      return <CinemaBeat beat={beat} {...rest} />;
    case "caps":
      return <CapsBeat beat={beat} {...rest} />;
    case "counter":
      return <CounterBeat beat={beat} {...rest} />;
    case "envelope":
      return <EnvelopeBeat beat={beat} {...rest} />;
    case "bus":
      return <BusBeat beat={beat} {...rest} />;
    case "candle":
      return <CandleBeat beat={beat} {...rest} />;
    case "pinboard":
      return <PinboardBeat beat={beat} {...rest} />;
    case "optic":
      return <OpticBeat beat={beat} {...rest} />;
    case "locate":
      return <LocateBeat beat={beat} {...rest} />;
    case "rank":
      return <RankBeat beat={beat} {...rest} />;
    case "nails":
      return <NailsBeat beat={beat} {...rest} />;
    case "skate":
      return <SkateBeat beat={beat} {...rest} />;
    case "choice":
      return <ChoiceBeat beat={beat} {...rest} />;
    case "picnic":
      return <PicnicBeat beat={beat} {...rest} />;
    case "stamp":
      return <StampBeat beat={beat} {...rest} />;
    case "doze":
      return <DozeBeat beat={beat} {...rest} />;
    case "tickets":
      return <TicketsBeat beat={beat} {...rest} />;
    case "calendar":
      return <CalendarBeat beat={beat} {...rest} />;
    case "sea":
      return <SeaBeat beat={beat} {...rest} />;
    case "dial":
      return <DialBeat beat={beat} {...rest} />;
    case "call":
      return <CallBeat beat={beat} {...rest} />;
    case "park":
      return <ParkBeat beat={beat} {...rest} />;
    case "concert":
      return <ConcertBeat beat={beat} {...rest} />;
    case "record":
      return <RecordBeat beat={beat} {...rest} />;
    case "eyechart":
      return <EyechartBeat beat={beat} {...rest} />;
    case "days":
      return <DaysBeat beat={beat} {...rest} />;
    case "pour":
      return <PourBeat beat={beat} {...rest} />;
    case "matches":
      return <MatchesBeat beat={beat} {...rest} />;
    case "photo":
      return <PhotoBeat beat={beat} {...rest} />;
    case "puzzle":
      return <PuzzleBeat beat={beat} {...rest} />;
    case "certificate":
      return <CertificateBeat beat={beat} {...rest} />;
  }
}

/** Scenery behind the characters. */
function Backdrop({ scene }: { scene: SceneId }) {
  const starry = scene === "night" || scene === "school" || scene === "roof" || scene === "rooftop" || scene === "bosphorus" || scene === "campus" || scene === "street" || scene === "snow";
  return (
    <>
      {starry &&
        STARS.map(([l, t], i) => (
          <span key={i} className="absolute h-1 w-1 bg-[#fff4e8]/80" style={{ left: `${l}%`, top: `${t}%` }} />
        ))}
      {scene === "school" && (
        <>
          <span className="absolute right-[12%] top-[10%] h-12 w-12 rounded-full bg-[#fbe9b7] shadow-[0_0_30px_8px_rgba(251,233,183,0.35)]" />
          {/* School building with lit windows */}
          <div className="absolute bottom-5 left-[6%] h-[46%] w-[34%] border-4 border-[#120c1c] bg-[#2a2140]">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <span
                  key={`${r}${c}`}
                  className={`absolute h-3 w-4 ${(r + c) % 2 ? "bg-[#f4d27a]" : "bg-[#3d3359]"}`}
                  style={{ left: `${14 + c * 30}%`, top: `${12 + r * 30}%` }}
                />
              ))
            )}
          </div>
        </>
      )}
      {scene === "bosphorus" && (
        <>
          {/* Far shore, the water with reflected lights, and the bridge */}
          <div className="absolute inset-x-0 top-[44%] h-[10%] bg-[#151230]" />
          <div className="absolute inset-x-0 top-[54%] h-[30%] bg-[linear-gradient(#1b2a55,#15204a)]" />
          {[8, 22, 37, 55, 70, 86].map((l, i) => (
            <span
              key={i}
              className="absolute h-[14%] w-[2px] bg-[#f4d27a]/50"
              style={{ left: `${l}%`, top: "56%" }}
            />
          ))}
          <div className="absolute left-[4%] right-[4%] top-[38%] h-[3px] bg-[#8a86a8]" />
          <span className="absolute left-[16%] top-[22%] h-[22%] w-[4px] bg-[#8a86a8]" />
          <span className="absolute right-[16%] top-[22%] h-[22%] w-[4px] bg-[#8a86a8]" />
          {Array.from({ length: 11 }, (_, i) => (
            <span
              key={i}
              className="absolute h-[4px] w-[4px] bg-[#f4d27a] shadow-[0_0_6px_2px_rgba(244,210,122,0.6)]"
              style={{ left: `${6 + i * 8.5}%`, top: "37.4%" }}
            />
          ))}
        </>
      )}
      {scene === "snow" && (
        // Falling snow
        <>
          {Array.from({ length: 22 }, (_, i) => (
            <motion.span
              key={i}
              className="absolute h-[5px] w-[5px] bg-white/90"
              style={{ left: `${(i * 37) % 100}%` }}
              initial={{ top: "-5%" }}
              animate={{ top: "105%", x: [0, 6, -4, 0] }}
              transition={{ duration: 5 + (i % 5), repeat: Infinity, delay: (i % 7) * 0.7, ease: "linear" }}
            />
          ))}
        </>
      )}
      {scene === "cinema" && (
        // The big screen and rows of seats
        <>
          <div className="absolute inset-x-[8%] top-[6%] h-[30%] bg-[#cfe0ff]/70 shadow-[0_0_40px_14px_rgba(207,224,255,0.25)]">
            {[12, 30, 55, 70, 88].map((l, i) => (
              <span key={l} className="absolute h-1 w-1 bg-white" style={{ left: `${l}%`, top: `${20 + (i % 3) * 25}%` }} />
            ))}
          </div>
          {[56, 70].map((t) => (
            <div key={t} className="absolute inset-x-0 flex justify-center gap-2" style={{ top: `${t}%` }}>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="h-5 w-7 rounded-t-md bg-[#6e2530]" />
              ))}
            </div>
          ))}
        </>
      )}
      {scene === "lawn" && (
        // School building behind the graduation lawn
        <div className="absolute bottom-5 left-[10%] h-[48%] w-[80%] border-4 border-[#5b4636] bg-[#b98b6a]">
          {[0, 1, 2, 3, 4, 5].map((c) => (
            <span key={c} className="absolute top-[22%] h-[40%] w-[8%] bg-[#e8f4ff]" style={{ left: `${6 + c * 16}%` }} />
          ))}
          <span className="absolute -top-5 left-1/2 h-5 w-24 -translate-x-1/2 bg-[#8c3b3b]" />
        </div>
      )}
      {scene === "map" && (
        // Two cities and the dotted line between them
        <>
          <span className="absolute left-[6%] top-[10%] text-sm text-[#2b1e1b]">İstanbul</span>
          <span className="absolute right-[6%] top-[10%] text-sm text-[#2b1e1b]">Ankara</span>
          <span className="absolute left-[18%] right-[18%] top-[30%] border-t-4 border-dashed border-[#2b1e1b]/50" />
          <span className="absolute left-[14%] top-[25%] h-4 w-4 rounded-full border-2 border-[#2b1e1b] bg-[#ff5d8f]" />
          <span className="absolute right-[14%] top-[25%] h-4 w-4 rounded-full border-2 border-[#2b1e1b] bg-[#ff5d8f]" />
        </>
      )}
      {scene === "bus" && (
        // Bus windows
        <div className="absolute inset-x-0 top-[8%] flex justify-center gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="h-16 w-14 border-4 border-[#4d4c58] bg-[#cfe8f7]/80" />
          ))}
        </div>
      )}
      {scene === "campus" && (
        // Dark campus: tree silhouettes and one weak path lamp
        <>
          {[4, 20, 70, 86].map((l, i) => (
            <span
              key={l}
              className="absolute bottom-5 border-x-transparent border-b-[#0f1a12]"
              style={{
                left: `${l}%`,
                borderLeftWidth: 26 + (i % 2) * 8,
                borderRightWidth: 26 + (i % 2) * 8,
                borderBottomWidth: 90 + (i % 2) * 30,
                borderStyle: "solid",
                borderTopWidth: 0,
              }}
            />
          ))}
          <span className="absolute bottom-5 left-[52%] h-[52%] w-[4px] bg-[#4d4b57]" />
          <span className="absolute left-[52%] top-[44%] h-3 w-3 -translate-x-1/3 rounded-full bg-[#ffe7a3] shadow-[0_0_24px_10px_rgba(255,231,163,0.25)]" />
        </>
      )}
      {scene === "street" && (
        // Houses with a few lit windows, and lampposts
        <>
          {[2, 28, 56, 80].map((l, i) => (
            <div
              key={l}
              className="absolute bottom-5 border-4 border-[#0b0d18] bg-[#1b2038]"
              style={{ left: `${l}%`, width: "18%", height: `${34 + (i % 2) * 12}%` }}
            >
              <span className={`absolute left-[20%] top-[22%] h-3 w-3 ${i % 2 ? "bg-[#f4d27a]" : "bg-[#2c3352]"}`} />
              <span className={`absolute right-[20%] top-[22%] h-3 w-3 ${i % 3 ? "bg-[#2c3352]" : "bg-[#f4d27a]"}`} />
            </div>
          ))}
          {[22, 74].map((l) => (
            <span key={l} className="absolute bottom-5 h-[56%] w-[4px] bg-[#55525f]" style={{ left: `${l}%` }}>
              <span className="absolute -left-2 -top-1 h-2 w-5 bg-[#ffe7a3] shadow-[0_0_20px_8px_rgba(255,231,163,0.3)]" />
            </span>
          ))}
        </>
      )}
      {scene === "classroom" && (
        // Chalkboard with a few chalk scribbles, a wall clock, and the evening outside the window
        <>
          <div className="absolute left-[6%] top-[10%] h-[40%] w-[58%] border-[6px] border-[#6b4a35] bg-[#2f4a3a]">
            <span className="absolute left-[8%] top-[18%] h-[3px] w-[46%] bg-[#e8efe6]/70" />
            <span className="absolute left-[8%] top-[38%] h-[3px] w-[62%] bg-[#e8efe6]/60" />
            <span className="absolute left-[8%] top-[58%] h-[3px] w-[34%] bg-[#e8efe6]/50" />
          </div>
          <span className="absolute right-[24%] top-[12%] grid h-10 w-10 place-items-center rounded-full border-4 border-[#2b1e1b] bg-white text-[8px] text-[#2b1e1b]">
            ·
          </span>
          <div className="absolute right-[4%] top-[10%] h-[34%] w-[14%] border-4 border-[#6b4a35] bg-[linear-gradient(#1b1330,#3a2150)]" />
        </>
      )}
      {scene === "library" && (
        // Two rows of bookshelves and a warm lamp
        <>
          {[10, 40].map((top) => (
            <div key={top} className="absolute inset-x-[4%] h-[24%] border-4 border-[#2a1b14] bg-[#3a271d]" style={{ top: `${top}%` }}>
              <div className="flex h-full items-end gap-[3px] px-1 pb-0.5">
                {Array.from({ length: 22 }, (_, i) => (
                  <span
                    key={i}
                    className="w-[10px]"
                    style={{
                      height: `${60 + ((i * 37 + top) % 35)}%`,
                      backgroundColor: ["#8c3b3b", "#3d5a80", "#c9a13b", "#4f7d5a", "#7a4f8c", "#b5654a"][(i + top) % 6],
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
          <span className="absolute left-1/2 top-[2%] h-6 w-6 -translate-x-1/2 rounded-full bg-[#ffe7a3] shadow-[0_0_40px_16px_rgba(255,214,140,0.35)]" />
        </>
      )}
      {scene === "roof" && (
        <span className="absolute left-1/2 top-[6%] h-28 w-28 -translate-x-1/2 rounded-full bg-[#fbe9b7] shadow-[0_0_60px_20px_rgba(251,233,183,0.45)]" />
      )}
    </>
  );
}

/** A hidden extra's lines, over the album. */
function ExtraPopup({ extra, cast, onClose }: { extra: Extra; cast: Record<string, CastMember>; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Modal behaviour: Escape closes and Tab stays inside (the album returns focus to the sparkle)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        const focusables = dialogRef.current?.querySelectorAll<HTMLElement>("button, [href], [tabindex]:not([tabindex='-1'])");
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#140e1f]/80 p-4"
      onClick={onClose}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={extra.label}
        initial={{ scale: 0.9, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 10 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80%] w-full flex-col border-4 border-[#2b1e1b] bg-[#3a2a26] shadow-[6px_6px_0_#120c0b]"
      >
        <div className="flex items-start justify-between gap-2 border-b-4 border-[#2b1e1b] bg-[#fff4e8] px-3 py-2 text-[#2b1e1b]">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#2b1e1b]/60">Gizli sürpriz</p>
            <p className="text-lg">
              {extra.icon} {extra.label}
            </p>
            {extra.date && <p className="text-xs text-[#2b1e1b]/60">{extra.date}</p>}
          </div>
          <button autoFocus onClick={onClose} className="cursor-pointer px-2 py-1 text-lg" aria-label="Kapat">
            ✕
          </button>
        </div>
        <div className="flex flex-col gap-2 overflow-y-auto p-3">
          {extra.note && <p className="px-1 py-2 text-[18px] leading-relaxed text-[#fff4e8]">{extra.note}</p>}
          {extra.wiggle?.after === -1 && <WiggleBubble wiggle={extra.wiggle} cast={cast} />}
          {extra.messages.map((m, i) => (
            <Fragment key={i}>
              <div className={`flex ${isRightSide(cast, m.from) ? "justify-end" : "justify-start"}`}>
                <Bubble message={m} who={cast[m.from]} right={isRightSide(cast, m.from)} />
              </div>
              {extra.wiggle?.after === i && <WiggleBubble wiggle={extra.wiggle} cast={cast} />}
            </Fragment>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Earned stickers, stuck in the corner of the stage. */
function StickerTray({ ids, captions }: { ids: string[]; captions: Record<string, string> }) {
  ids = ids.filter((id) => id in captions);
  if (ids.length === 0) return null;
  // One row: the latest few, plus a count of the rest
  const shown = ids.slice(-5);
  const more = ids.length - shown.length;
  return (
    <ul aria-label={`Çıkartmalar: ${ids.length}`} className="absolute left-2 top-2 z-10 flex max-w-[70%] items-start gap-1.5">
      {more > 0 && (
        <li className="grid h-7 min-w-7 place-items-center border-2 border-[#2b1e1b] bg-[#fffaf2] px-1 text-xs text-[#2b1e1b]">+{more}</li>
      )}
      {shown.map((id, i) => (
        <li key={id} style={{ transform: `rotate(${i % 2 ? 4 : -5}deg)` }}>
          <StickerArt id={id} caption={captions[id] ?? id} />
        </li>
      ))}
    </ul>
  );
}

/** The people standing on the stage in this moment, dressed for the page's year. */
type Speaker = { id: string; n: number; act: StageAct };

/** Stage reactions: a hop for talking, a long rise for standing up, a sideways bump for nudges. */
const ACTS: Record<StageAct, { y?: number[]; x?: number[]; duration: number }> = {
  talk: { y: [0, -12, 0, -5, 0], duration: 0.55 },
  stand: { y: [0, -16, -16, -16, 0], duration: 1.1 },
  nudge: { x: [0, 18, 0], duration: 0.4 },
  jolt: { x: [0, 10, -5, 0], y: [0, -6, 0, 0], duration: 0.45 },
  love: { y: [0, -8, 0], duration: 0.6 },
};

/**
 * The people on stage. They walk in from the sides when a moment starts; whoever says the
 * latest line hops and shows a little "…" bubble.
 */
function Cast({
  cast,
  ids,
  sprites,
  year,
  speaker,
}: {
  cast: Record<string, CastMember>;
  ids: string[];
  sprites?: Record<string, CharacterId>;
  year: number;
  speaker: Speaker | null;
}) {
  const members = ids
    .map((id) => ({ id, m: cast[id], sprite: sprites?.[id] ?? cast[id]?.sprite }))
    .filter((x): x is { id: string; m: CastMember; sprite: CharacterId } => !!x.m && !!x.sprite);
  const [entered, setEntered] = useState(false);

  // The stage remounts for every moment, so this runs once per moment
  useEffect(() => {
    const t = setTimeout(() => setEntered(true), 950);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="absolute inset-x-0 bottom-5 flex items-end justify-center gap-6">
      {members.map(({ id, sprite }, i) => {
        const fromLeft = i < members.length / 2;
        // "love" is for everyone on stage
        const talking = speaker?.id === id || speaker?.act === "love";
        return (
          <motion.div
            key={id}
            className="relative flex flex-col items-center"
            initial={{ x: fromLeft ? -140 : 140, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease: "easeOut", delay: i * 0.08 }}
          >
            {talking && speaker.act !== "stand" && speaker.act !== "nudge" && speaker.act !== "love" && (
              <motion.span
                key={`bubble-${speaker.n}`}
                aria-hidden="true"
                className="absolute -top-7 z-10 border-2 border-[#2b1e1b] bg-white px-1.5 text-xs leading-4 text-[#2b1e1b]"
                initial={{ opacity: 0, y: 4, scale: 0.6 }}
                animate={{ opacity: [0, 1, 1, 0], y: 0, scale: 1 }}
                transition={{ duration: 1.6, times: [0, 0.1, 0.8, 1] }}
              >
                {speaker.act === "jolt" ? "!" : "• • •"}
              </motion.span>
            )}
            <motion.div
              key={talking ? `hop-${speaker.n}` : "still"}
              animate={talking ? { y: ACTS[speaker.act].y ?? 0, x: ACTS[speaker.act].x ?? 0 } : { y: 0, x: 0 }}
              transition={{ duration: talking ? ACTS[speaker.act].duration : 0.2, ease: "easeOut" }}
            >
              <Character
                id={sprite}
                action={!entered ? "walk" : talking && speaker.act === "love" ? "happy" : "idle"}
                scale={4}
                year={year}
                facing={members.length > 1 && !fromLeft ? "left" : "right"}
              />
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

/** Phone-sized frame: full screen on a phone, centred on a desktop. */
function Frame({ children }: { children?: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh w-full justify-center bg-[#140e1f] select-none [-webkit-touch-callout:none]">
        <main lang="tr" className="relative flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-[#2b1e1b] sm:border-x-4 sm:border-[#2b1e1b]">
          {children}
        </main>
      </div>
    </MotionConfig>
  );
}

function Cover({
  title,
  ended,
  canResume,
  onOpen,
  onResume,
}: {
  title: string;
  ended: boolean;
  canResume: boolean;
  onOpen: () => void;
  onResume: () => void;
}) {
  const button =
    "min-h-12 w-56 cursor-pointer border-4 border-[#2b1e1b] px-5 py-2 text-xl shadow-[4px_4px_0_#2b1e1b] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 bg-[linear-gradient(#1b1330,#3a2150_55%,#a0526b)] px-6 text-[#fff4e8]">
      {STARS.map(([l, t], i) => (
        <span key={i} className="absolute h-1 w-1 bg-[#fff4e8]/70" style={{ left: `${l}%`, top: `${t}%` }} />
      ))}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative border-4 border-[#2b1e1b] bg-[#fff4e8] px-10 py-8 text-center text-[#2b1e1b] shadow-[6px_6px_0_#2b1e1b]"
      >
        <p className="text-5xl">{title}</p>
        <p className="mt-2 text-sm text-[#2b1e1b]/60">{ended ? "Albümün sonu" : "bir albüm"}</p>
      </motion.div>
      <div className="relative flex flex-col items-center gap-3">
        {canResume && (
          <button onClick={onResume} className={`${button} bg-[#ff5d8f] text-[#2b1e1b]`}>
            Devam et
          </button>
        )}
        <button
          onClick={onOpen}
          className={`${button} ${canResume ? "bg-[#fff4e8]" : "bg-[#ff5d8f]"} text-[#2b1e1b]`}
        >
          {ended ? "Baştan oku" : canResume ? "En baştan" : "Albümü aç"}
        </button>
      </div>
    </div>
  );
}
