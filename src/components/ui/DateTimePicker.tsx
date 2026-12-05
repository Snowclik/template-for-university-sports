import { useEffect, useRef, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { formatTime12h, getPanamaTodayISO, to24hString } from "@/lib/panamaTime";

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const DAY_NAMES = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];

function parseLocalNoon(val?: string): Date {
  if (!val) return parseLocalNoon(getPanamaTodayISO());
  const match = String(val).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  }
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function formatReadableDate(val?: string): string {
  if (!val) return "Seleccionar día";
  const d = parseLocalNoon(val);
  return d.toLocaleDateString("es-PA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function parse24hParts(raw?: string): { hour12: number; minute: string; period: "AM" | "PM" } {
  if (!raw) return { hour12: 6, minute: "00", period: "PM" };
  const m24 = String(raw).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h24 = Number(m24[1]);
    const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
    const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return { hour12, minute: m24[2], period };
  }
  return { hour12: 6, minute: "00", period: "PM" };
}

interface DateTimePickerProps {
  date?: string;
  onDateChange: (isoDate: string) => void;
  time?: string;
  onTimeChange?: (time24: string) => void;
  showTime?: boolean;
  className?: string;
}

export function DateTimePicker({
  date,
  onDateChange,
  time,
  onTimeChange,
  showTime = false,
  className = "",
}: DateTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewDate, setViewDate] = useState<Date>(() => parseLocalNoon(date));

  useEffect(() => {
    if (date) setViewDate(parseLocalNoon(date));
  }, [date]);

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [isOpen]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selectedDate = parseLocalNoon(date);
  const todayISO = getPanamaTodayISO();
  const { hour12, minute, period } = parse24hParts(time);

  const handleSelectDay = (day: number) => {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    onDateChange(iso);
    if (!showTime) setIsOpen(false);
  };

  const handleTimePart = (nextH: number, nextM: string, nextP: "AM" | "PM") => {
    if (onTimeChange) {
      onTimeChange(to24hString(nextH, nextM, nextP));
    }
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900 hover:border-primary-400 focus:outline-none focus:border-primary-500 cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <CalendarIcon className="w-3.5 h-3.5 text-primary-500 shrink-0" aria-hidden="true" />
          <span className="capitalize truncate">{formatReadableDate(date)}</span>
          {showTime && (
            <span className="px-2 py-0.5 rounded-md bg-primary-100 text-primary-500 font-mono text-[11px] font-bold shrink-0">
              {formatTime12h(time)}
            </span>
          )}
        </span>
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 z-50 w-[min(19rem,calc(100vw-2rem))] rounded-3xl border-2 border-neutral-200 bg-white p-4 shadow-2xl anim-panel space-y-4">
          {/* Header del calendario */}
          <div className="flex items-center justify-between px-1">
            <span className="font-display font-bold text-sm text-neutral-900">
              {MONTH_NAMES[month]} {year}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onDateChange(todayISO)}
                className="px-2 py-1 rounded-lg text-[11px] font-mono font-bold text-primary-500 hover:bg-primary-50 cursor-pointer transition-colors"
              >
                Hoy
              </button>
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => setViewDate(new Date(year, month - 1, 1, 12, 0, 0))}
                className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-600 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => setViewDate(new Date(year, month + 1, 1, 12, 0, 0))}
                className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-600 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Días de la semana */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {DAY_NAMES.map((d) => (
              <span key={d} className="font-mono text-[10px] font-bold text-neutral-400 uppercase">
                {d}
              </span>
            ))}
          </div>

          {/* Cuadrícula de días */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`e-${i}`} className="h-8" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected =
                Boolean(date) &&
                selectedDate.getDate() === day &&
                selectedDate.getMonth() === month &&
                selectedDate.getFullYear() === year;
              const cellISO = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const isToday = cellISO === todayISO;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 w-8 mx-auto rounded-xl font-mono text-xs font-bold flex items-center justify-center cursor-pointer transition-all ${
                    isSelected
                      ? "bg-primary-500 text-white shadow-xs"
                      : isToday
                        ? "bg-primary-100 text-primary-500"
                        : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Selector visual de Hora 12h Panamá */}
          {showTime && onTimeChange && (
            <div className="pt-3 border-t border-neutral-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary-500" aria-hidden="true" />
                  Hora (12h · Panamá)
                </span>
                <span className="font-mono text-xs font-bold text-primary-500">
                  {formatTime12h(time)}
                </span>
              </div>

              {/* Horas 1-12 en grilla limpia */}
              <div className="grid grid-cols-6 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleTimePart(h, minute, period)}
                    className={`py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-colors ${
                      hour12 === h
                        ? "bg-primary-500 text-white"
                        : "bg-neutral-100 text-neutral-700 hover:bg-primary-50 hover:text-primary-500"
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>

              {/* Minutos + AM/PM */}
              <div className="flex items-center justify-between gap-2">
                <div className="grid grid-cols-4 gap-1 flex-1">
                  {["00", "15", "30", "45"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleTimePart(hour12, m, period)}
                      className={`py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-colors ${
                        minute === m
                          ? "bg-neutral-900 text-white"
                          : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                      }`}
                    >
                      :{m}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1 shrink-0">
                  {(["AM", "PM"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleTimePart(hour12, minute, p)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition-colors ${
                        period === p
                          ? "bg-primary-500 text-white"
                          : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-full py-2 rounded-xl bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs cursor-pointer transition-colors"
              >
                Listo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
