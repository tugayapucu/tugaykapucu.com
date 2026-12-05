import { HairTie } from "./sceneBeats2";

/** Stickers drawn as one emoji over their caption. */
const EMOJI: Record<string, string> = {
  cap: "🎓",
  necklace: "💎",
  optik: "✏️",
  karpuz: "🍉",
  itu: "🏛️",
  baret: "⛑️",
  oje: "💅",
  madalya: "🥇",
  moda: "🧺",
  cap2: "💻",
  canim: "🎂",
  happy: "🏖️",
  ekran: "📹",
  kavusma: "🫂",
  araba: "🚗",
  birinci: "🏅",
  konser: "🎤",
  yildiz: "⭐",
  dr: "🩺",
  bilgisayar: "🖥️",
  haseki: "🏥",
  goz: "👁️",
  ayvalik: "🏝️",
  bilecik: "🎖️",
  tavuk: "🍲",
  ameliyat: "🔬",
  beograd: "🏰",
  marmaris: "⛵",
  turnuva: "🃏",
  viyana: "💞",
  onyil: "🔟",
};

/** Drawings for album stickers. Unknown ids fall back to a plain label sticker. */
export default function StickerArt({
  id,
  caption,
  size = "small",
}: {
  id: string;
  caption: string;
  size?: "small" | "large";
}) {
  const large = size === "large";
  const frame = `inline-flex flex-col items-center border-[3px] border-[#2b1e1b] bg-[#fffaf2] text-[#2b1e1b] shadow-[2px_2px_0_#2b1e1b] ${
    large ? "gap-2 px-5 py-4" : "gap-0.5 px-1.5 py-1"
  }`;

  if (id === "upload") {
    return (
      <div className={frame} title={caption}>
        <div className={`border-2 border-[#2b1e1b] bg-[#e9dccb] ${large ? "h-5 w-40" : "h-2 w-10"}`}>
          <div className="h-full w-full bg-[#ff5d8f]" />
        </div>
        <span
          className={`font-[family-name:var(--font-digits)] ${large ? "text-base" : "text-[6px] leading-none"}`}
        >
          {caption}
        </span>
      </div>
    );
  }

  if (id.startsWith("ticket")) {
    return (
      <div className={`${frame} border-dashed bg-[#f4d27a]`} title={caption}>
        <span className={large ? "text-2xl" : "text-[9px] leading-none"}>🎟️</span>
        <span className={`font-[family-name:var(--font-digits)] ${large ? "text-xs" : "text-[5px] leading-none"}`}>{caption}</span>
      </div>
    );
  }

  if (id in EMOJI) {
    return (
      <div className={frame} title={caption}>
        <span className={large ? "text-5xl leading-none" : "text-base leading-none"}>{EMOJI[id]}</span>
        <span className={`font-[family-name:var(--font-digits)] ${large ? "text-xs" : "text-[5px] leading-none"}`}>{caption}</span>
      </div>
    );
  }

  if (id === "voice") {
    return (
      <div className={`${frame} bg-[#dff3d8]`} title={caption}>
        <span className={`flex items-center ${large ? "h-8 gap-[3px]" : "h-3 gap-[1px]"}`}>
          <span className={large ? "mr-1 text-lg" : "mr-0.5 text-[7px]"}>▶</span>
          {[40, 80, 55, 100, 70, 45, 90, 60, 35].map((h, i) => (
            <span key={i} className={`bg-[#2b1e1b]/70 ${large ? "w-[4px]" : "w-[1.5px]"}`} style={{ height: `${h}%` }} />
          ))}
        </span>
        <span className={large ? "text-base" : "text-[6px] leading-none"}>{caption}</span>
      </div>
    );
  }

  if (id === "toka") {
    return (
      <div className={frame} title={caption}>
        <HairTie small={!large} />
        <span className={large ? "text-base" : "text-[6px] leading-none"}>{caption}</span>
      </div>
    );
  }

  if (id === "woods") {
    return (
      <div className={`${frame} bg-[#1d1840]`} title={caption}>
        <span className={`relative block ${large ? "h-14 w-32" : "h-4 w-10"}`}>
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[#1b2a55]" />
          <span className="absolute inset-x-0 top-[45%] h-[2px] bg-[#f4d27a] shadow-[0_0_6px_1px_rgba(244,210,122,0.7)]" />
          <span className="absolute left-[20%] top-0 h-1/2 w-[2px] bg-[#8a86a8]" />
          <span className="absolute right-[20%] top-0 h-1/2 w-[2px] bg-[#8a86a8]" />
        </span>
        <span
          className={`font-[family-name:var(--font-digits)] text-[#fff4e8] ${large ? "text-xs" : "text-[5px] leading-none"}`}
        >
          {caption}
        </span>
      </div>
    );
  }

  if (id === "tree") {
    return (
      <div className={frame} title={caption}>
        <span className={large ? "text-5xl leading-none" : "text-base leading-none"}>🎄</span>
        <span className={`font-[family-name:var(--font-digits)] ${large ? "text-xs" : "text-[5px] leading-none"}`}>{caption}</span>
      </div>
    );
  }

  if (id === "moon") {
    return (
      <div className={`${frame} bg-[#22183d]`} title={caption}>
        <span
          className={`rounded-full border-2 border-[#2b1e1b] bg-[#fbe9b7] shadow-[0_0_10px_2px_rgba(251,233,183,0.5)] ${
            large ? "h-16 w-16" : "h-5 w-5"
          }`}
        />
        <span
          className={`font-[family-name:var(--font-digits)] text-[#fff4e8] ${large ? "text-xs" : "text-[5px] leading-none"}`}
        >
          {caption}
        </span>
      </div>
    );
  }

  return (
    <div className={frame} title={caption}>
      <span className={large ? "text-xl" : "text-[9px] leading-none"}>{caption}</span>
    </div>
  );
}
