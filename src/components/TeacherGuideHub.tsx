import { useMemo, useState } from "react";
import {
  BookOpen,
  Compass,
  ExternalLink,
  Layers,
  Lightbulb,
  Search,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import {
  CLASSROOM_TOOLKIT,
  DESIGN_REFERENCES,
  PEDAGOGY_REFERENCES,
  TEACHING_FUNDAMENTALS,
  type ToolkitCategory,
} from "../data/teacherGuideData";
import { BidiFa } from "../utils/bidi";
import { cn } from "../utils/cn";
import {
  EmptyStateArt,
  GuideLampArt,
  ReferencesCompassArt,
  ToolkitBlocksArt,
} from "./StudioArt";

type GuideTab = "fundamentals" | "toolkit" | "references";

const TOOLKIT_CATEGORIES: { id: "all" | ToolkitCategory; labelFa: string }[] = [
  { id: "all", labelFa: "همه" },
  { id: "warmup", labelFa: "گرم‌کردن" },
  { id: "grammar", labelFa: "گرامر" },
  { id: "vocab", labelFa: "واژگان" },
  { id: "speaking", labelFa: "مکالمه" },
  { id: "correction", labelFa: "تصحیح خطا" },
  { id: "revision", labelFa: "مرور" },
  { id: "homework", labelFa: "تکلیف" },
  { id: "closing", labelFa: "پایان جلسه" },
  { id: "check", labelFa: "سنجش سریع" },
];

export function TeacherGuideHub({
  onJumpToSection,
}: {
  onJumpToSection: (target: "lessons" | "skills" | "day1") => void;
}) {
  const [tab, setTab] = useState<GuideTab>("fundamentals");
  const [query, setQuery] = useState("");
  const [tkCat, setTkCat] = useState<"all" | ToolkitCategory>("all");

  const q = query.trim().toLowerCase();

  const fundamentals = useMemo(() => {
    if (!q) return TEACHING_FUNDAMENTALS;
    return TEACHING_FUNDAMENTALS.filter(
      (f) =>
        f.titleFa.includes(query.trim()) ||
        f.summaryFa.includes(query.trim()) ||
        f.termEn.toLowerCase().includes(q) ||
        f.stepsFa.some((s) => s.includes(query.trim()))
    );
  }, [q, query]);

  const activities = useMemo(() => {
    return CLASSROOM_TOOLKIT.filter((a) => {
      const matchCat = tkCat === "all" || a.category === tkCat;
      const matchQ =
        !q ||
        a.titleFa.includes(query.trim()) ||
        a.descriptionFa.includes(query.trim()) ||
        a.categoryLabelFa.includes(query.trim()) ||
        a.exampleEn.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [tkCat, q, query]);

  const designRefs = useMemo(() => {
    if (!q) return DESIGN_REFERENCES;
    return DESIGN_REFERENCES.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.descFa.includes(query.trim()) ||
        r.learnedFa.includes(query.trim()) ||
        r.appliedTo.toLowerCase().includes(q)
    );
  }, [q, query]);

  const pedRefs = useMemo(() => {
    if (!q) return PEDAGOGY_REFERENCES;
    return PEDAGOGY_REFERENCES.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.descFa.includes(query.trim()) ||
        r.learnedFa.includes(query.trim()) ||
        r.appliedTo.toLowerCase().includes(q)
    );
  }, [q, query]);

  return (
    <div className="space-y-6 animate-fadeUp">
      {/* Warm Editorial Teacher Guide Hero */}
      <div className="bg-cream border border-line/90 rounded-[22px] p-5 sm:p-7 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <GuideLampArt className="w-16 h-16 shrink-0 hidden sm:block" />
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] bg-amber-soft text-amber-dark rounded-full px-2.5 py-0.5">
                Companion Handbook
              </span>
              <BidiFa text="راهنمای عملی تدریس با English Studio" className="text-[12px] text-ink-3" />
            </div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-ink leading-tight flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span>Teacher Guide</span>
              <BidiFa text="راهنمای مدرس" className="text-amber font-fa text-[21px] sm:text-[24px] font-bold" />
            </h2>
            <BidiFa
              as="p"
              text="راهنمای کوتاه، کاربردی و فارسی برای تدریس واقعی هر ۴۲ درس و مهارت‌ها — همیشه کنار دست شما، بدون جایگزین‌کردن محتوای اصلی دوره."
              className="text-[13.5px] text-ink-2 block text-right md:text-left"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
            <input
              dir="auto"
              aria-label="Search teacher guide"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در راهنما…"
              className="w-full min-h-[42px] rounded-full border border-line bg-paper pl-9 pr-8 py-1.5 text-[13px] text-ink placeholder:text-ink-3"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear guide search"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-sand flex items-center justify-center text-ink-3"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onJumpToSection("lessons")}
            className="pressable min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-ink hover:bg-teal text-white px-4 py-2 text-[12.5px] font-bold whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" /> All 42 lessons
          </button>
        </div>
      </div>

      {/* Sub-navigation Pills */}
      <div
        role="tablist"
        aria-label="Teacher guide sections"
        className="flex flex-wrap gap-2"
      >
        {(
          [
            { id: "fundamentals", label: "اصول تدریس", en: "Fundamentals", count: fundamentals.length, icon: BookOpen },
            { id: "toolkit", label: "جعبه ابزار کلاس", en: "Classroom Toolkit", count: activities.length, icon: Wrench },
            { id: "references", label: "منابع طراحی و تدریس", en: "References", count: designRefs.length + pedRefs.length, icon: Compass },
          ] as const
        ).map((item) => {
          const Ic = item.icon;
          const active = tab === item.id;
          return (
            <button
              type="button"
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "pressable min-h-[42px] inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold border",
                active
                  ? "bg-ink text-white border-ink shadow-subtle"
                  : "bg-cream border-line text-ink-2 hover:text-ink hover:border-ink/40"
              )}
            >
              <Ic className={cn("w-4 h-4 shrink-0", active ? "text-[#E6B664]" : "text-ink-3")} />
              <bdi dir="rtl" lang="fa" className="font-fa">{item.label}</bdi>
              <span className={cn("text-[11px] font-semibold hidden sm:inline", active ? "text-white/65" : "text-ink-3")}>
                {item.en}
              </span>
              <span className={cn("num-tabular text-[11px] rounded-full px-1.5 py-0.5", active ? "bg-white/15 text-white" : "bg-sand text-ink-2")}>
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Teaching Fundamentals */}
      {tab === "fundamentals" && (
        fundamentals.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {fundamentals.map((f, idx) => (
              <article
                key={f.id}
                className="charm-card bg-cream border border-line/85 rounded-2xl p-5 shadow-card flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.07em] text-teal-dark bg-teal-soft rounded-full px-2.5 py-0.5 inline-block mb-1.5">
                      {f.termEn}
                    </span>
                    <BidiFa as="h3" text={f.titleFa} className="text-[16.5px] font-bold text-ink block text-right leading-snug" />
                  </div>
                  <span className="num-tabular w-7 h-7 rounded-full bg-sand text-ink-2 text-[12px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                </div>

                <BidiFa as="p" text={f.summaryFa} className="text-[13.5px] text-ink-2 block text-right leading-relaxed" />

                <ul className="space-y-1.5 border-t border-line/70 pt-3">
                  {f.stepsFa.map((step, si) => (
                    <li key={si} className="flex items-start gap-2 text-[13px] text-ink" dir="rtl">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal shrink-0 mt-2.5" />
                      <span className="font-fa leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-2 flex flex-col gap-2">
                  <div className="rounded-xl bg-coral-soft/60 border border-coral/20 px-3 py-2" dir="rtl">
                    <span className="font-fa text-[12px] text-coral-dark">
                      <strong>پرهیز از:</strong> {f.avoidFa}
                    </span>
                  </div>
                  {f.studioLink && (
                    <button
                      type="button"
                      onClick={() => onJumpToSection(f.studioLink!)}
                      className="pressable self-start text-[12px] font-bold text-teal-dark hover:underline inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {f.studioLink === "lessons"
                        ? "Open in All 42 Lessons"
                        : f.studioLink === "skills"
                        ? "Open Skills & Vocab"
                        : "Open Day-1 Intro"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <GuideEmpty onReset={() => setQuery("")} />
        )
      )}

      {/* TAB 2: Classroom Toolkit */}
      {tab === "toolkit" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3.5 bg-teal-soft/55 border border-teal/20 rounded-2xl p-4">
            <ToolkitBlocksArt className="w-12 h-12 shrink-0" />
            <BidiFa
              as="p"
              text="فعالیت‌های کوتاه و آماده مخصوص زبان‌آموزان بزرگسال سطح مبتدی — قابل اجرا در کلاس‌های آنلاین یا حضوری بدون ابزار اضافه."
              className="text-[13.5px] text-ink block text-right flex-1"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" dir="rtl">
            {TOOLKIT_CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setTkCat(c.id)}
                className={cn(
                  "pressable rounded-full px-3 py-1.5 text-[12px] font-fa font-bold border",
                  tkCat === c.id
                    ? "bg-amber text-white border-amber"
                    : "bg-cream border-line text-ink-2 hover:text-ink"
                )}
              >
                {c.labelFa}
              </button>
            ))}
          </div>

          {activities.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activities.map((a) => (
                <article
                  key={a.id}
                  className="charm-card bg-cream border border-line/85 rounded-2xl p-5 shadow-card flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-fa text-[11px] font-bold bg-amber-soft text-amber-dark rounded-full px-2.5 py-0.5">
                      {a.categoryLabelFa}
                    </span>
                    <span className="num-tabular text-[11px] font-bold text-ink-3">
                      {a.duration}
                    </span>
                  </div>
                  <BidiFa as="h3" text={a.titleFa} className="text-[15.5px] font-bold text-ink block text-right leading-snug" />
                  <BidiFa as="p" text={a.descriptionFa} className="text-[13px] text-ink-2 block text-right" />
                  <ol className="space-y-1.5 border-t border-line/70 pt-2.5 text-[12.5px] text-ink font-fa" dir="rtl">
                    {a.stepsFa.map((s, si) => (
                      <li key={si} className="flex items-start gap-2 leading-relaxed">
                        <span className="num-tabular w-4.5 h-4.5 rounded-full bg-teal-soft text-teal-dark text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-1">
                          {si + 1}
                        </span>
                        <span className="flex-1">{s}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-auto rounded-xl bg-paper border border-line/70 px-3 py-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.07em] text-ink-3 block mb-0.5">
                      Example
                    </span>
                    <p dir="ltr" className="text-[12.5px] font-semibold text-ink">
                      {a.exampleEn}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <GuideEmpty onReset={() => { setQuery(""); setTkCat("all"); }} />
          )}
        </div>
      )}

      {/* TAB 3: Design & Teaching References */}
      {tab === "references" && (
        <div className="space-y-6">
          <div className="flex items-center gap-3.5 bg-paper border border-line rounded-2xl p-4">
            <ReferencesCompassArt className="w-12 h-12 shrink-0" />
            <BidiFa
              as="p"
              text="مستندسازی صادقانه‌ی منابعی که در طراحی بصری و روش تدریس English Studio الهام‌بخش بوده‌اند — هیچ محتوای دارای کپی‌رایت کپی نشده است."
              className="text-[13.5px] text-ink-2 block text-right flex-1"
            />
          </div>

          {/* A. Visual Design & Product Experience */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
              <h3 className="font-display text-[21px] font-bold text-ink">
                A. Visual Design &amp; Product Experience
              </h3>
              <BidiFa text="منابع طراحی بصری و تجربه‌ی کاربری" className="text-[12.5px] text-ink-3" />
            </div>
            {designRefs.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {designRefs.map((r) => (
                  <RefCard key={r.id} item={r} accent="teal" />
                ))}
              </div>
            ) : (
              <GuideEmpty onReset={() => setQuery("")} />
            )}
          </section>

          {/* B. English Teaching & Pedagogy */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
              <h3 className="font-display text-[21px] font-bold text-ink">
                B. English Teaching &amp; Pedagogy
              </h3>
              <BidiFa text="منابع معتبر تدریس زبان انگلیسی" className="text-[12.5px] text-ink-3" />
            </div>
            {pedRefs.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {pedRefs.map((r) => (
                  <RefCard key={r.id} item={r} accent="amber" />
                ))}
              </div>
            ) : (
              <GuideEmpty onReset={() => setQuery("")} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function RefCard({
  item,
  accent,
}: {
  item: {
    name: string;
    url: string;
    descFa: string;
    learnedFa: string;
    appliedTo: string;
  };
  accent: "teal" | "amber";
}) {
  return (
    <article className="charm-card bg-cream border border-line/85 rounded-2xl p-5 shadow-card flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-3">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "font-bold text-[15px] leading-snug hover:underline inline-flex items-center gap-1.5",
            accent === "teal" ? "text-teal-dark" : "text-amber-dark"
          )}
        >
          <span>{item.name}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
      <BidiFa as="p" text={item.descFa} className="text-[13px] text-ink-2 block text-right leading-relaxed" />
      <div className="rounded-xl bg-paper border border-line/70 px-3.5 py-2.5 space-y-1" dir="rtl">
        <p className="font-fa text-[12.5px] text-ink inline-flex items-start gap-1.5">
          <Lightbulb className={cn("w-3.5 h-3.5 shrink-0 mt-1", accent === "teal" ? "text-teal" : "text-amber-dark")} />
          <span>{item.learnedFa}</span>
        </p>
      </div>
      <p className="mt-auto pt-1 text-[11.5px] font-semibold text-ink-3" dir="ltr">
        Applied to: <span className="text-ink-2">{item.appliedTo}</span>
      </p>
    </article>
  );
}

function GuideEmpty({ onReset }: { onReset: () => void }) {
  return (
    <div className="bg-cream border border-dashed border-line-strong rounded-2xl py-10 px-6 text-center space-y-2">
      <EmptyStateArt className="w-14 h-14 mx-auto" />
      <BidiFa as="p" text="موردی با این جستجو پیدا نشد." className="text-[13.5px] font-bold text-ink block text-center" />
      <button
        type="button"
        onClick={onReset}
        className="pressable rounded-full bg-ink text-white px-4 py-1.5 text-[12px] font-bold hover:bg-teal"
      >
        Clear search
      </button>
    </div>
  );
}
