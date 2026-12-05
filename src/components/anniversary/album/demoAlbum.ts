import type { Album } from "./types";

/**
 * Placeholder content for building and testing the album engine.
 * Deliberately generic: the real story is loaded separately and never lives in the repo.
 */
export const demoAlbum: Album = {
  title: "10 Yıl",
  cast: {
    a: { name: "A", sprite: "p2", color: "#ff5d8f" },
    b: { name: "B", sprite: "p1", color: "#4a7bd0" },
  },
  pages: [
    {
      id: "demo-1",
      title: "Örnek sayfa",
      dateRange: "Ekim – Aralık",
      year: 1,
      moments: [
        {
          id: "demo-1-1",
          title: "İlk an",
          date: "1 Ocak, 23:52",
          scene: "night",
          cast: ["a", "b"],
          beats: [
            {
              type: "chat",
              messages: [
                { from: "a", text: "Merhaba!", time: "23:52" },
                { from: "b", text: "Selam :)", time: "23:53" },
                { from: "a", text: "Bu sadece örnek bir konuşma.", time: "23:53" },
                { from: "b", text: "Gerçek mesajlar sonra gelecek.", time: "23:54" },
              ],
            },
            { type: "narration", text: "Burada kısa bir anlatım cümlesi duruyor. Yazarken dokunursan hemen tamamlanır." },
          ],
        },
        {
          id: "demo-1-2",
          title: "İkinci an",
          date: "2 Ocak",
          scene: "indoor",
          cast: ["b"],
          beats: [
            { type: "narration", text: "Her an birkaç küçük adımdan oluşuyor." },
            {
              type: "chat",
              messages: [
                { from: "b", text: "Sağ alttaki 'Tümünü göster' yazıyı hemen tamamlar." },
                { from: "a", text: "'Anı geç' ise bir sonraki ana atlar." },
              ],
            },
            { type: "titleCard", text: "Örnek başlık kartı", subtitle: "1 Ocak" },
          ],
        },
      ],
    },
    {
      id: "demo-2",
      title: "İkinci sayfa",
      dateRange: "Aralık – Aralık",
      year: 2,
      moments: [
        {
          id: "demo-2-1",
          title: "Yeni sayfa",
          scene: "day",
          cast: ["a", "b"],
          beats: [
            { type: "narration", text: "Sayfa çevrildi. Kaldığın yer bu cihazda saklanıyor." },
            { type: "titleCard", text: "Son", subtitle: "Şimdilik bu kadar" },
          ],
        },
      ],
    },
  ],
};
