import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { copy, fill, weekdayName, temporaryClosure, type HoursStatus } from "@/lib/restaurant";
import {
  getManagedHoursStatus,
  useRestaurantData,
  type WeekHours,
} from "@/lib/restaurant-context";
import { cn } from "@/lib/utils";

const WEEK_DAYS: Array<{ key: keyof WeekHours; dayIndex: number }> = [
  { key: "monday", dayIndex: 1 },
  { key: "tuesday", dayIndex: 2 },
  { key: "wednesday", dayIndex: 3 },
  { key: "thursday", dayIndex: 4 },
  { key: "friday", dayIndex: 5 },
  { key: "saturday", dayIndex: 6 },
  { key: "sunday", dayIndex: 0 },
];

function useHoursStatus(openingHours: WeekHours) {
  const [status, setStatus] = useState<HoursStatus | null>(null);

  useEffect(() => {
    const tick = () => setStatus(getManagedHoursStatus(openingHours, new Date()));
    tick();
    const id = window.setInterval(tick, 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [openingHours]);

  return status;
}

function StatusLine({ status, glass = false }: { status: HoursStatus; glass?: boolean }) {
  const { t } = useI18n();

  if (temporaryClosure.active) {
    return <p className="text-sm font-bold text-brand-yellow" aria-live="polite">{t(temporaryClosure.notice)}</p>;
  }

  if (status.isOpen) {
    return (
      <p className={cn("text-sm font-bold", glass ? "text-[#BFF0D3]" : "text-bolt")} aria-live="polite">
        {t(copy.openNow)}
        <span className={cn("font-medium", glass ? "text-cream/75" : "text-cream/65")}>
          {" "}· {t(fill(copy.untilTime, { time: status.todayClose }))}
        </span>
      </p>
    );
  }

  const next = status.opensLaterToday
    ? t(fill(copy.opensAt, { time: status.nextOpenTime }))
    : t(
        fill(copy.opensDayAt, {
          day: t(weekdayName[status.nextOpenDay]),
          time: status.nextOpenTime,
        }),
      );

  return (
    <p className={cn("text-sm", glass ? "text-cream/75" : "text-cream/65")} aria-live="polite">
      <span className={cn("font-bold", glass ? "text-[#F3B0A0]" : "text-brand-yellow")}>{t(copy.closedNow)}</span> · {next}
    </p>
  );
}

export function HoursCompact({ className }: { className?: string }) {
  const { t } = useI18n();
  const { settings } = useRestaurantData();
  const status = useHoursStatus(settings.openingHours);
  if (!status) return null;

  return (
    <div className={cn("text-sm leading-relaxed text-cream/70", className)}>
      {!temporaryClosure.active && <p>
        {t(weekdayName[new Date().getDay()])}: {status.todayOpen}–{status.todayClose}
      </p>}
      <StatusLine status={status} />
    </div>
  );
}

export function HoursBlock() {
  const { t, lang } = useI18n();
  const { settings } = useRestaurantData();
  const status = useHoursStatus(settings.openingHours);
  const isPt = lang === "pt";
  const today = new Date().getDay();

  const isOpenNow = !!status && status.isOpen && !temporaryClosure.active;
  const dotTone = temporaryClosure.active ? "local-dot--notice" : isOpenNow ? "local-dot--open" : "local-dot--closed";
  const statusLabel = temporaryClosure.active
    ? t(temporaryClosure.label)
    : isOpenNow
      ? t(copy.openNow)
      : t(copy.closedNow);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Clock3 className="size-5 text-[#E3A833]" aria-hidden="true" />
          <p className="font-display text-xl uppercase tracking-wider text-[#FFF4DC]">
            {temporaryClosure.active ? (isPt ? "Horário habitual" : "Usual hours") : t(copy.hoursLabel)}
          </p>
        </div>
        {status && (
          <span className="local-status inline-flex items-center gap-2 text-sm font-bold">
            <span className={cn("local-dot", dotTone)} aria-hidden="true" />
            <span
              className={cn(
                temporaryClosure.active ? "text-brand-yellow" : isOpenNow ? "text-[#BFF0D3]" : "text-[#F3B0A0]",
              )}
            >
              {statusLabel}
            </span>
          </span>
        )}
      </div>

      <dl className="local-hours mt-4">
        {WEEK_DAYS.map(({ key, dayIndex }) => {
          const day = settings.openingHours[key];
          const isToday = dayIndex === today;
          return (
            <div key={key} className={cn("local-hours-row", isToday && "is-today")}>
              <dt className="local-hours-day">{t(weekdayName[dayIndex])}</dt>
              <dd className="local-hours-time tabular-nums">
                {day.isClosed ? (isPt ? "Fechado" : "Closed") : `${day.open}–${day.close}`}
              </dd>
            </div>
          );
        })}
      </dl>

      <p className="mt-3 text-sm text-cream/75">
        {isPt
          ? "25 de dezembro e 1 de janeiro: aberto em horário normal (sexta, 15:30–00:00)."
          : "25 December and 1 January: open at the normal hours (Friday, 15:30–00:00)."}
      </p>

      {status && (
        <div className="local-hours-note">
          <StatusLine status={status} glass />
        </div>
      )}
    </div>
  );
}
