"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";

export default function FinalDateRangePicker({
  startDate,
  endDate,
  onChange,
  disabled,
  title = "Final procedure dates",
  inline = false,
  fixedStartDate = false,
  minEndDate = "",
  twoMonths = false,
  keepOpenAfterSelection = false,
  formatDisplayDates = false,
  exactRangeDays = 0,
}: {
  startDate: string;
  endDate: string;
  onChange: (range: { startDate: string; endDate: string }) => void;
  disabled?: boolean;
  title?: string;
  inline?: boolean;
  fixedStartDate?: boolean;
  minEndDate?: string;
  twoMonths?: boolean;
  keepOpenAfterSelection?: boolean;
  formatDisplayDates?: boolean;
  exactRangeDays?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayString = formatDate(today);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const date = startDate ? parseDate(startDate) : null;
    return date
      ? new Date(date.getFullYear(), date.getMonth(), 1)
      : new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const closePicker = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (inline) return;
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        closePicker();
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [closePicker, inline]);

  const handleOpen = () => {
    if (disabled) return;
    const date = parseDate(fixedStartDate ? (minEndDate || startDate) : startDate);
    if (date) {
      setCurrentMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
    setOpen((current) => !current);
  };

  const previousMonth = () => {
    const nextMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() - 1,
      1
    );
    const minimumMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    if (nextMonth >= minimumMonth) setCurrentMonth(nextMonth);
  };

  const nextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const handleDateClick = (date: Date) => {
    const dateString = formatDate(date);
    if (dateString < todayString) return;

    if (fixedStartDate) {
      if (!startDate || dateString < (minEndDate || startDate)) return;
      onChange({ startDate, endDate: dateString });
      if (!keepOpenAfterSelection) setOpen(false);
      return;
    }

    if (exactRangeDays > 0) {
      const start = parseDate(dateString);
      if (!start) return;
      start.setDate(start.getDate() + exactRangeDays - 1);
      onChange({ startDate: dateString, endDate: formatDate(start) });
      if (!keepOpenAfterSelection) setOpen(false);
      return;
    }

    if (!startDate || endDate) {
      onChange({ startDate: dateString, endDate: "" });
      return;
    }

    if (dateString < startDate) {
      onChange({ startDate: dateString, endDate: "" });
      return;
    }

    if (exactRangeDays > 0) {
      const requiredEnd = parseDate(startDate);
      if (!requiredEnd) return;
      requiredEnd.setDate(requiredEnd.getDate() + exactRangeDays - 1);
      if (dateString !== formatDate(requiredEnd)) return;
    }

    onChange({ startDate, endDate: dateString });
    if (!keepOpenAfterSelection) setOpen(false);
  };

  const handleClear = () => {
    if (fixedStartDate) {
      onChange({ startDate, endDate: "" });
      setOpen(false);
      return;
    }
    onChange({ startDate: "", endDate: "" });
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setOpen(false);
  };

  const displayDate = (value: string) => formatDisplayDates ? formatDateForDisplay(value) : value;
  const label = startDate && endDate
    ? `${displayDate(startDate)} -> ${displayDate(endDate)}`
    : startDate
      ? (fixedStartDate ? "Select check-out date" : `From ${displayDate(startDate)}`)
      : "Select dates";
  const days = getCalendarDays(currentMonth);
  const isCurrentMonth = (date: Date) =>
    date.getMonth() === currentMonth.getMonth() &&
    date.getFullYear() === currentMonth.getFullYear();

  return (
    <div className={inline ? "w-full" : "relative"} ref={ref}>
      {!inline && <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        className="flex h-full w-full min-w-[190px] items-center gap-2 rounded-lg border border-border bg-input-background px-3 py-3 text-sm transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Calendar size={16} className="shrink-0 text-muted-foreground" />
        <span className={endDate || (!fixedStartDate && startDate) ? "" : "text-muted-foreground"}>{fixedStartDate && endDate ? displayDate(endDate) : label}</span>
        <ChevronDown size={14} className="ml-auto text-muted-foreground" />
      </button>}

      {inline && <div className="w-full">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="mb-4 grid grid-cols-2 items-center gap-3">
            {[0, 1].map((monthOffset) => {
              const month = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + monthOffset, 1);
              return <p key={monthOffset} className="text-center text-sm font-semibold text-foreground sm:text-lg">
                {month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </p>;
            })}
          </div>
          <div className="relative">
            <div className="absolute -top-12 inset-x-0 flex items-center justify-between sm:-top-[3.25rem]">
              <button
                type="button"
                onClick={previousMonth}
                disabled={currentMonth.getFullYear() === today.getFullYear() && currentMonth.getMonth() === today.getMonth()}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-md text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-30"
              ><span className="text-3xl leading-none">‹</span></button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-md text-foreground hover:bg-accent"
              ><span className="text-3xl leading-none">›</span></button>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
              {[0, 1].map((monthOffset) => {
                const month = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + monthOffset, 1);
                return <CalendarMonth
                  key={`${month.getFullYear()}-${month.getMonth()}`}
                  month={month}
                  startDate={startDate}
                  endDate={endDate}
                  todayString={todayString}
                  onDateClick={handleDateClick}
                  hideOutsideDays
                />;
              })}
            </div>
          </div>
          <div className="mt-4 border-t border-border pt-3">
            <DateSummary label="From" value={displayDate(startDate)} />
            <DateSummary label="To" value={displayDate(endDate)} />
          </div>
          {(startDate || endDate) && <button type="button" onClick={handleClear} className="mt-3 text-xs text-muted-foreground hover:text-destructive">Clear dates</button>}
        </div>
      </div>}

      {!inline && open && (
        <div className={twoMonths
          ? "absolute left-0 top-full z-[100] mt-2 w-[min(680px,calc(100vw-2rem))] rounded-xl border border-border bg-card p-4 shadow-2xl"
          : "absolute left-0 top-full z-[100] mt-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-4 shadow-2xl"}>
          <p className="mb-4 text-sm font-medium text-foreground">
            {title}
          </p>
          {twoMonths ? (
            <>
              <div className="mb-2 grid grid-cols-2 items-center">
                {[0, 1].map((monthOffset) => {
                  const month = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + monthOffset, 1);
                  return (
                    <p key={monthOffset} className="text-center text-sm font-semibold">
                      {month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </p>
                  );
                })}
              </div>
              <div className="relative">
                <div className="absolute -top-10 inset-x-0 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={previousMonth}
                    disabled={currentMonth.getFullYear() === today.getFullYear() && currentMonth.getMonth() === today.getMonth()}
                    aria-label="Previous month"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <span className="text-3xl">&#8249;</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextMonth}
                    aria-label="Next month"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <span className="text-3xl">&#8250;</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[0, 1].map((monthOffset) => {
                    const month = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + monthOffset, 1);
                    return (
                      <CalendarMonth
                        key={`${month.getFullYear()}-${month.getMonth()}`}
                        month={month}
                        startDate={startDate}
                        endDate={endDate}
                        todayString={todayString}
                        onDateClick={handleDateClick}
                        hideOutsideDays
                      />
                    );
                  })}
                </div>
              </div>
              <div className="mt-4 border-t border-border pt-3">
                <DateSummary label="From" value={displayDate(startDate)} />
                <DateSummary label="To" value={displayDate(endDate)} />
              </div>
              {(startDate || endDate) && (
                <button type="button" onClick={handleClear} className="mt-3 text-xs text-muted-foreground hover:text-destructive">
                  Clear dates
                </button>
              )}
            </>
          ) : (
            <>
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={previousMonth}
              disabled={
                currentMonth.getFullYear() === today.getFullYear() &&
                currentMonth.getMonth() === today.getMonth()
              }
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
            >
              <span className="text-lg">&#8249;</span>
            </button>
            <p className="text-sm font-semibold">
              {currentMonth.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </p>
            <button
              type="button"
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <span className="text-lg">&#8250;</span>
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="py-1 text-center text-xs font-medium text-muted-foreground">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {days.map((date, index) => {
              const dateString = formatDate(date);
              const current = isCurrentMonth(date);
              const past = dateString < todayString;
              const beforeMinimumEnd = fixedStartDate && !!minEndDate && dateString < minEndDate;
              const isStart = dateString === startDate;
              const isEnd = dateString === endDate;
              const inRange = !!startDate && !!endDate && dateString > startDate && dateString < endDate;
              const isToday = dateString === todayString;
              return (
                <button
                  key={`${dateString}-${index}`}
                  type="button"
                  disabled={past || beforeMinimumEnd || !current}
                  onClick={() => handleDateClick(date)}
                  className={`relative flex h-9 items-center justify-center text-sm transition-colors ${!current ? "text-muted-foreground/30" : ""} ${past || beforeMinimumEnd ? "cursor-not-allowed text-muted-foreground/30" : ""} ${inRange ? "bg-soft-clay text-foreground" : ""} ${isStart || isEnd ? "bg-primary font-medium text-primary-foreground" : ""} ${!past && !beforeMinimumEnd && current && !isStart && !isEnd && !inRange ? "hover:bg-accent" : ""} ${isToday && !isStart && !isEnd ? "font-semibold ring-1 ring-inset ring-primary" : ""}`}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-border pt-3">
            <DateSummary label="From" value={displayDate(startDate)} />
            <DateSummary label="To" value={displayDate(endDate)} />
          </div>
          {(startDate || endDate) && (
            <button type="button" onClick={handleClear} className="mt-3 text-xs text-muted-foreground hover:text-destructive">
              Clear dates
            </button>
          )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function DateSummary({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-2 flex items-center justify-between text-xs first:mt-0">
      <span className="text-muted-foreground">{label}</span>
      <span className={value ? "font-medium" : "text-muted-foreground"}>{value || "Select date"}</span>
    </div>
  );
}

function CalendarMonth({
  month,
  startDate,
  endDate,
  todayString,
  onDateClick,
  hideOutsideDays = false,
}: {
  month: Date;
  startDate: string;
  endDate: string;
  todayString: string;
  onDateClick: (date: Date) => void;
  hideOutsideDays?: boolean;
}) {
  const days = hideOutsideDays ? getCalendarMonthCells(month) : getCalendarDays(month);
  const isCurrentMonth = (date: Date) => date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();

  return <div>
    <div className="mb-2 grid grid-cols-7">
      {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <div key={day} className="py-1 text-center text-xs text-muted-foreground">{day}</div>)}
    </div>
    <div className="grid grid-cols-7 gap-y-1">
      {days.map((date, index) => {
        if (!date) return <div key={`empty-${index}`} aria-hidden="true" />;
        const dateString = formatDate(date);
        const current = isCurrentMonth(date);
        const past = dateString < todayString;
        const isStart = dateString === startDate;
        const isEnd = dateString === endDate;
        const inRange = !!startDate && !!endDate && dateString > startDate && dateString < endDate;
        const isToday = dateString === todayString;
        return <button
          key={`${dateString}-${index}`}
          type="button"
          disabled={past || !current}
          onClick={() => onDateClick(date)}
          className={`relative flex h-9 items-center justify-center text-sm transition-colors sm:h-10 ${!current || past ? "text-muted-foreground/40" : "text-foreground"} ${inRange ? "bg-soft-clay" : ""} ${isStart || isEnd ? "bg-primary font-medium text-primary-foreground" : ""} ${!past && current && !isStart && !isEnd && !inRange ? "hover:bg-accent" : ""} ${isToday && !isStart && !isEnd ? "font-semibold ring-1 ring-inset ring-primary" : ""}`}
        >{date.getDate()}</button>;
      })}
    </div>
  </div>;
}

function formatDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : null;
}

function formatDateForDisplay(value: string) {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : value;
}

function getCalendarDays(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPreviousMonth = new Date(year, monthIndex, 0).getDate();
  const days: Date[] = [];

  for (let index = firstWeekday - 1; index >= 0; index--) {
    days.push(new Date(year, monthIndex - 1, daysInPreviousMonth - index));
  }
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(new Date(year, monthIndex, day));
  }
  for (let day = 1; days.length % 7 !== 0; day++) {
    days.push(new Date(year, monthIndex + 1, day));
  }
  return days;
}

function getCalendarMonthCells(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const days: (Date | null)[] = Array.from({ length: new Date(year, monthIndex, 1).getDay() }, () => null);

  for (let day = 1; day <= daysInMonth; day++) {
    days.push(new Date(year, monthIndex, day));
  }
  while (days.length % 7 !== 0) {
    days.push(null);
  }
  return days;
}
