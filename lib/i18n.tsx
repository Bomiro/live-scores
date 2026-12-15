"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "ar";

const en = {
  navLive: "Live",
  navMatches: "Matches",
  navStandings: "Standings",
  navLeagues: "Competitions",
  mainNav: "Main",
  liveCount: "{n} live",
  noLiveMatches: "No live matches",
  updated: "Updated {time}",
  liveData: "Live data",
  live: "Live",
  footer:
    "Live football results — data via ESPN / Football-Data.org through the team's API proxy.",
  liveResults: "Live Results",
  lastUpdated: "Last updated {time}",
  homeIntro:
    "Today's matches — live games first. Refreshes every 30s while a match is live, 60s otherwise.",
  noMatchesToday: "No matches today",
  noMatchesTomorrow: "No matches tomorrow",
  noMatchesLeague: "No matches in this league today. Try another league.",
  noMatchesScheduled: "There are no matches scheduled for today.",
  match: "match",
  matches: "matches",
  allMatches: "All Matches",
  prev: "← Prev",
  next: "Next →",
  prevDay: "Previous day",
  nextDay: "Next day",
  matchDate: "Match date",
  today: "Today",
  tomorrow: "Tomorrow",
  noMatchesOn: "No matches on {date}",
  thisDate: "this date",
  tryAnother: "Try another date or league.",
  standings: "Standings",
  league: "League",
  noStandingsYet: "No standings yet",
  noTableData: "This league has no table data available right now.",
  leaguesIntro:
    "{n} competitions covered — leagues, cups, continental and national teams. Pick one to see its standings, fixtures and results.",
  noLeagues: "No leagues",
  leagueListFailed: "The league list could not be loaded.",
  matchesToday: "{n} matches today",
  matchToday: "{n} match today",
  allLeagues: "All leagues",
  allCompetitions: "All competitions",
  catLeague: "Leagues",
  catCup: "Cups",
  catContinental: "Continental",
  catNational: "National teams",
  formation: "Formation {formation}",
  kickoff: "Kickoff {time}",
  details: "Details",
  couldntLoad: "Couldn't load live data",
  retry: "Retry",
  noStandingsLeague: "No standings available for this league yet.",
  team: "Team",
  playedShort: "P",
  wonShort: "W",
  drawnShort: "D",
  lostShort: "L",
  gfShort: "GF",
  gaShort: "GA",
  gdShort: "GD",
  ptsShort: "Pts",
  form: "Form",
  backToLive: "← Back to live results",
  teamNotFound: "Team not found",
  teamNotFoundMsg: "This team id does not exist in the current data.",
  positionLine: "{position} · {points} pts · {played} played",
  liveNow: "Live now",
  upcomingFixtures: "Upcoming fixtures",
  noUpcoming: "No upcoming fixtures scheduled.",
  results: "Results",
  noResultsTeam: "No results recorded for this team yet this season.",
  leagueNotFound: "League not found",
  leagueNotFoundMsg: "This league is not one of the leagues covered by the site.",
  allStandings: "All standings →",
  noFixturesLeague: "No fixtures scheduled in the next few matchdays.",
  noResultsLeague: "No results in the last few matchdays.",
  matchNotFound: "Match not found",
  matchNotFoundMsg: "This match id does not exist in the current data.",
  referee: "Ref: {name}",
  events: "Events",
  noEvents: "No events recorded for this match yet.",
  lineups: "Lineups",
  noLineups: "Lineups are not available for this match yet.",
  startingXI: "Starting XI",
  substitutes: "Substitutes",
  stats: "Stats",
  noStats: "Match stats are not available for this match yet.",
  possession: "Possession %",
  shots: "Shots",
  shotsOnTarget: "Shots on target",
  corners: "Corners",
  fouls: "Fouls",
  offsides: "Offsides",
  saves: "Saves",
  headToHead: "Head-to-Head",
  noHeadToHead: "Head-to-head history is not available for this match.",
  lastMeetings: "Last {n} meetings",
  searchTeam: "Search for a team",
  searchTeamPlaceholder: "Search team or league…",
  clearSearch: "Clear search",
  liveOnly: "Live only",
  favourites: "Favourites",
  addFavourite: "Add {team} to favourites",
  removeFavourite: "Remove {team} from favourites",
  noFilterResults: "No matches match your filters",
  navScorers: "Scorers",
  whereToWatch: "Where to watch",
  whereToWatchIntro: "Official broadcasters only — no unlicensed streams.",
  country: "Country",
  officialSource: "Official source",
  rightsCycle: "Rights: {cycle}",
  verifiedOn: "Verified {date}",
  noBroadcaster: "No official broadcaster is listed for this country yet. We only show verified rights holders.",
  exactChannel: "Exact channel for this match",
  channelNotAnnounced: "The exact channel for this match is not announced in the official guide yet.",
  watchOfficial: "Watch on the official platform",
  officialGuide: "Official TV guide",
  scorers: "Top scorers",
  scorersIntro: "Goals and assists leaders for each league, from the official data feed.",
  goals: "Goals",
  assists: "Assists",
  player: "Player",
  appearancesShort: "Apps",
  noScorers: "No scorer data yet",
  noScorersMsg: "This league has no scorer data available right now.",
  noFilterResultsMsg:
    "Try another team name, or clear the search and filters. Star a team to pin its matches first.",
} as const;

export type TranslationKey = keyof typeof en;

const ar: Record<TranslationKey, string> = {
  navLive: "مباشر",
  navMatches: "المباريات",
  navStandings: "الترتيب",
  navLeagues: "المسابقات",
  mainNav: "الرئيسية",
  liveCount: "{n} مباشرة",
  noLiveMatches: "لا مباريات مباشرة",
  updated: "آخر تحديث {time}",
  liveData: "بيانات مباشرة",
  live: "مباشر",
  footer:
    "نتائج كرة القدم المباشرة — البيانات عبر ESPN / Football-Data.org من خلال واجهة الفريق.",
  liveResults: "النتائج المباشرة",
  lastUpdated: "آخر تحديث {time}",
  homeIntro:
    "مباريات اليوم — المباشرة أولاً. تتجدد كل 30 ثانية أثناء وجود مباراة مباشرة، وكل 60 ثانية في غير ذلك.",
  noMatchesToday: "لا مباريات اليوم",
  noMatchesTomorrow: "لا مباريات غداً",
  noMatchesLeague: "لا مباريات في هذا الدوري اليوم. جرّب دورياً آخر.",
  noMatchesScheduled: "لا مباريات مبرمجة اليوم.",
  match: "مباراة",
  matches: "مباريات",
  allMatches: "كل المباريات",
  prev: "السابق →",
  next: "← التالي",
  prevDay: "اليوم السابق",
  nextDay: "اليوم التالي",
  matchDate: "تاريخ المباريات",
  today: "اليوم",
  tomorrow: "غداً",
  noMatchesOn: "لا مباريات في {date}",
  thisDate: "هذا التاريخ",
  tryAnother: "جرّب تاريخاً أو دورياً آخر.",
  standings: "الترتيب",
  league: "الدوري",
  noStandingsYet: "لا ترتيب بعد",
  noTableData: "لا توجد بيانات ترتيب لهذا الدوري حالياً.",
  leaguesIntro:
    "{n} مسابقة مغطاة — دوريات وكؤوس ومسابقات قارية ومنتخبات. اختر واحدة لترى ترتيبها ومبارياتها القادمة ونتائجها.",
  noLeagues: "لا دوريات",
  leagueListFailed: "تعذّر تحميل قائمة الدوريات.",
  matchesToday: "{n} مباريات اليوم",
  matchToday: "{n} مباراة اليوم",
  allLeagues: "كل الدوريات",
  allCompetitions: "كل المسابقات",
  catLeague: "الدوريات",
  catCup: "الكؤوس",
  catContinental: "القارية",
  catNational: "المنتخبات",
  formation: "الخطة {formation}",
  kickoff: "الانطلاق {time}",
  details: "التفاصيل",
  couldntLoad: "تعذّر تحميل البيانات المباشرة",
  retry: "إعادة المحاولة",
  noStandingsLeague: "لا ترتيب متاح لهذا الدوري بعد.",
  team: "الفريق",
  playedShort: "لعب",
  wonShort: "فاز",
  drawnShort: "تعادل",
  lostShort: "خسر",
  gfShort: "له",
  gaShort: "عليه",
  gdShort: "الفرق",
  ptsShort: "نقاط",
  form: "الأداء",
  backToLive: "رجوع إلى النتائج المباشرة →",
  teamNotFound: "الفريق غير موجود",
  teamNotFoundMsg: "هذا الفريق غير موجود في البيانات الحالية.",
  positionLine: "المركز {position} · {points} نقطة · لعب {played}",
  liveNow: "مباشر الآن",
  upcomingFixtures: "المباريات القادمة",
  noUpcoming: "لا مباريات قادمة مبرمجة.",
  results: "النتائج",
  noResultsTeam: "لا نتائج مسجلة لهذا الفريق بعد هذا الموسم.",
  leagueNotFound: "الدوري غير موجود",
  leagueNotFoundMsg: "هذا الدوري ليس من الدوريات التي يغطيها الموقع.",
  allStandings: "← كل الترتيب",
  noFixturesLeague: "لا مباريات مبرمجة في الجولات القادمة.",
  noResultsLeague: "لا نتائج في الجولات الأخيرة.",
  matchNotFound: "المباراة غير موجودة",
  matchNotFoundMsg: "هذه المباراة غير موجودة في البيانات الحالية.",
  referee: "الحكم: {name}",
  events: "الأحداث",
  noEvents: "لا أحداث مسجلة لهذه المباراة بعد.",
  lineups: "التشكيلات",
  noLineups: "التشكيلات غير متاحة لهذه المباراة بعد.",
  startingXI: "التشكيلة الأساسية",
  substitutes: "الاحتياطيون",
  stats: "الإحصائيات",
  noStats: "إحصائيات المباراة غير متاحة بعد.",
  possession: "الاستحواذ %",
  shots: "التسديدات",
  shotsOnTarget: "تسديدات على المرمى",
  corners: "الركنيات",
  fouls: "الأخطاء",
  offsides: "التسللات",
  saves: "التصديات",
  headToHead: "المواجهات المباشرة",
  noHeadToHead: "تاريخ المواجهات المباشرة غير متاح لهذه المباراة.",
  lastMeetings: "آخر {n} مواجهات",
  searchTeam: "ابحث عن فريق",
  searchTeamPlaceholder: "ابحث عن فريق أو دوري…",
  clearSearch: "مسح البحث",
  liveOnly: "المباشرة فقط",
  favourites: "المفضلة",
  addFavourite: "إضافة {team} إلى المفضلة",
  removeFavourite: "إزالة {team} من المفضلة",
  noFilterResults: "لا مباريات تطابق الفلاتر",
  navScorers: "الهدافون",
  whereToWatch: "أين تشاهد",
  whereToWatchIntro: "القنوات والمنصات الرسمية فقط — بدون بث غير مرخص.",
  country: "البلد",
  officialSource: "المصدر الرسمي",
  rightsCycle: "الحقوق: {cycle}",
  verifiedOn: "تم التحقق في {date}",
  noBroadcaster: "لا توجد قناة رسمية مسجلة لهذا البلد بعد. نعرض فقط أصحاب الحقوق الموثقين.",
  exactChannel: "القناة الدقيقة لهذه المباراة",
  channelNotAnnounced: "القناة الدقيقة لهذه المباراة لم تُعلن في الدليل الرسمي بعد.",
  watchOfficial: "شاهد على المنصة الرسمية",
  officialGuide: "الدليل الرسمي للقنوات",
  scorers: "الهدافون",
  scorersIntro: "متصدرو الأهداف والتمريرات الحاسمة في كل دوري، من مصدر البيانات الرسمي.",
  goals: "الأهداف",
  assists: "التمريرات الحاسمة",
  player: "اللاعب",
  appearancesShort: "المباريات",
  noScorers: "لا بيانات هدافين بعد",
  noScorersMsg: "لا توجد بيانات هدافين متاحة لهذا الدوري حالياً.",
  noFilterResultsMsg:
    "جرّب اسم فريق آخر، أو امسح البحث والفلاتر. ضع نجمة على فريق لتظهر مبارياته أولاً.",
};

const DICTS: Record<Lang, Record<TranslationKey, string>> = { en, ar };
const STORAGE_KEY = "livescore-lang";

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  locale: string;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  locale: "en",
  t: (key) => en[key],
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "ar" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      setLang,
      locale: lang === "ar" ? "ar-MA" : "en",
      t: (key, vars) => {
        let text = DICTS[lang][key] ?? en[key];
        if (vars) {
          for (const [name, val] of Object.entries(vars)) {
            text = text.replace(`{${name}}`, String(val));
          }
        }
        return text;
      },
    }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  return useContext(LangContext);
}

/** Form letters W/D/L in the active language. */
export function formLetter(lang: Lang, f: string): string {
  if (lang !== "ar") return f;
  return f === "W" ? "ف" : f === "D" ? "ت" : f === "L" ? "خ" : f;
}
