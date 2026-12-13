/*
  Every word the home page says on its own, in both languages. Post and note
  titles stay as written; job titles stay in English, the way they're used
  in Turkey too.
*/

import type { Line } from "@/lib/home";

export type Lang = "en" | "tr";

export const COPY = {
  en: {
    work: "Work",
    software: "Software",
    writing: "Writing",
    notes: "Notes",
    elsewhere: "Elsewhere",
    tryIt: "Try it",
    /** Words around the S key, in the order the language puts them. */
    studioKey: { before: "Press", after: "" },
    email: "Email",
    copy: "Copy",
    copied: "Copied",
    copyLabel: (email: string) => `Copy ${email}`,
    rss: "everything new, as it lands",
    now: "Now",
    newSince: "New since your last visit",
    language: "Language",
    downloads: "downloads",
    stars: "stars on GitHub",
    about: (value: string, noun: string) => `About ${value} ${noun}`,
    downloadsTitle: (count: string, date: string) =>
      `${count} counted by ${date}. The figure shown adds an estimate of those since.`,
    starsTitle: (count: string, date: string) => `${count} stars on GitHub, counted ${date}.`,
    firstVisit: "First visit. One notch on the line, the way çetele was kept on a stick.",
    visit: (count: number) => `Visit ${count}. One notch for each, the way çetele was kept on a stick.`,
    ankara: {
      label: "Ankara right now",
      day: {
        work: "Working hours in Ankara.",
        morning: "Morning in Ankara.",
        weekend: "Weekend in Ankara.",
        evening: "Evening in Ankara.",
        night: "Night in Ankara. I’m probably asleep.",
      },
      holiday: (name: string) => `${name}, a public holiday in Turkey.`,
      sunset: (time: string, wait: string) => `Sunset at ${time}, in ${wait}.`,
      sunrise: (time: string, wait: string) => `Sunrise at ${time}, in ${wait}.`,
      justSet: (time: string) => `The sun set at ${time}.`,
      moon: (percent: number, waxing: boolean) =>
        `The moon is ${percent}% lit, ${waxing ? "waxing" : "waning"}.`,
      same: "Same time as you.",
      ahead: (span: string) => `${span} ahead of you.`,
      behind: (span: string) => `${span} behind you.`,
      span: (hours: number, minutes: number) =>
        hours && minutes
          ? `${hours} h ${minutes} min`
          : hours
            ? `${hours} ${hours === 1 ? "hour" : "hours"}`
            : `${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
      holidays: {
        "01-01": "New Year’s Day",
        "04-23": "National Sovereignty and Children’s Day",
        "05-01": "Labour Day",
        "05-19": "Commemoration of Atatürk, Youth and Sports Day",
        "07-15": "Democracy and National Unity Day",
        "08-30": "Victory Day",
        "10-29": "Republic Day",
      } as Record<string, string>,
    },
  },
  tr: {
    work: "İş",
    software: "Yazılım",
    writing: "Yazılar",
    notes: "Notlar",
    elsewhere: "Başka yerlerde",
    tryIt: "Dene",
    studioKey: { before: "", after: "ile aç" },
    email: "E-posta",
    copy: "Kopyala",
    copied: "Kopyalandı",
    copyLabel: (email: string) => `${email} adresini kopyala`,
    rss: "yeni ne varsa, geldiği anda",
    now: "Şimdi",
    newSince: "Son ziyaretinden beri yeni",
    language: "Dil",
    downloads: "indirme",
    stars: "GitHub yıldızı",
    about: (value: string, noun: string) => `Yaklaşık ${value} ${noun}`,
    downloadsTitle: (count: string, date: string) =>
      `${count} indirme, ${date} itibarıyla. Gösterilen sayı o günden beri tahmini artışı da içerir.`,
    starsTitle: (count: string, date: string) => `GitHub’da ${count} yıldız, ${date} itibarıyla.`,
    firstVisit: "İlk ziyaret. Çizgiye bir çentik, çetele tutar gibi.",
    visit: (count: number) => `${count}. ziyaret. Her ziyarete bir çentik, çetele tutar gibi.`,
    ankara: {
      label: "Şu an Ankara",
      day: {
        work: "Ankara’da mesai saati.",
        morning: "Ankara’da sabah.",
        weekend: "Ankara’da hafta sonu.",
        evening: "Ankara’da akşam.",
        night: "Ankara’da gece. Muhtemelen uyuyorum.",
      },
      holiday: (name: string) => `Bugün ${name}, Türkiye’de resmî tatil.`,
      sunset: (time: string, wait: string) => `Gün batımı: ${time}, ${wait} sonra.`,
      sunrise: (time: string, wait: string) => `Gün doğumu: ${time}, ${wait} sonra.`,
      justSet: (time: string) => `Güneş az önce battı: ${time}.`,
      moon: (percent: number, waxing: boolean) =>
        `Ay %${percent} aydınlık, ${waxing ? "büyüyor" : "küçülüyor"}.`,
      same: "Seninle aynı saatteyiz.",
      ahead: (span: string) => `Senden ${span} ileride.`,
      behind: (span: string) => `Senden ${span} geride.`,
      span: (hours: number, minutes: number) =>
        hours && minutes ? `${hours} saat ${minutes} dakika` : hours ? `${hours} saat` : `${minutes} dakika`,
      holidays: {
        "01-01": "Yılbaşı",
        "04-23": "Ulusal Egemenlik ve Çocuk Bayramı",
        "05-01": "Emek ve Dayanışma Günü",
        "05-19": "Atatürk’ü Anma, Gençlik ve Spor Bayramı",
        "07-15": "Demokrasi ve Millî Birlik Günü",
        "08-30": "Zafer Bayramı",
        "10-29": "Cumhuriyet Bayramı",
      } as Record<string, string>,
    },
  },
} as const;

export type Copy = (typeof COPY)[Lang];

export const LOCALE: Record<Lang, string> = { en: "en-US", tr: "tr-TR" };

/** A line as it reads in the given language. */
export function localize(line: Line, lang: Lang, copy: Copy): Line {
  const when = line.when?.replace("Now", copy.now);
  if (lang === "en" || !line.tr) return { ...line, when };
  return {
    ...line,
    name: line.tr.name ?? line.name,
    note: line.tr.note ?? line.note,
    href: line.tr.href ?? line.href,
    when,
  };
}
