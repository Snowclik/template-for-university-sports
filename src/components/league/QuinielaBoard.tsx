import { useEffect, useState } from "react";
import { SignInButton, useUser } from "@clerk/react";
import { CheckCircle2, Cloud, Lock, Minus, Plus, Send, Unlock, UserPlus } from "lucide-react";
import { ClerkShell, hasClerkConfigured } from "@/components/auth/ClerkShell";
import { cleanTeamName, getTeamLogo, type QuinielaScore } from "@/data/seedData";
import { LeagueProvider, useLeague, useUserQuiniela } from "@/lib/LeagueProvider";
import { formatTime12h } from "@/lib/panamaTime";

interface QuinielaContentProps {
  isLoaded: boolean;
  isSignedIn: boolean;
  clerkUserId?: string;
  clerkDisplayName?: string;
}

function QuinielaBoardContent({
  isLoaded,
  isSignedIn,
  clerkUserId,
  clerkDisplayName,
}: QuinielaContentProps) {
  const { snapshot, mode, saveQuiniela } = useLeague();
  const { data: remoteQuiniela, loading: loadingQuiniela } = useUserQuiniela(
    isSignedIn ? clerkUserId : undefined,
  );

  const [scores, setScores] = useState<Record<string, QuinielaScore>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>("");

  useEffect(() => {
    if (!isSignedIn) {
      setScores({});
      setIsSubmitted(false);
      return;
    }
    if (remoteQuiniela) {
      setScores(remoteQuiniela.scores || {});
      setIsSubmitted(Boolean(remoteQuiniela.isSubmitted));
    }
  }, [isSignedIn, remoteQuiniela]);

  const canEdit = isSignedIn && !isSubmitted && !saving;

  const updateScore = (matchId: string, side: "home" | "away", delta: number) => {
    if (!canEdit) return;
    setScores((prev) => {
      const current = prev[matchId] || { home: 0, away: 0 };
      const nextVal = Math.max(0, Math.min(20, current[side] + delta));
      return {
        ...prev,
        [matchId]: { ...current, [side]: nextVal },
      };
    });
  };

  const completedCount = snapshot.upcomingMatches.filter((m) => scores[m.id] !== undefined).length;
  const totalCount = snapshot.upcomingMatches.length;

  const handleSubmit = async (submit: boolean) => {
    if (!isSignedIn || !clerkUserId) return;
    setSaving(true);
    try {
      await saveQuiniela(clerkUserId, scores, submit);
      setIsSubmitted(submit);
      setStatusMsg(
        submit
          ? "Quiniela guardada en la nube (sincronizada en todos tus dispositivos)."
          : "Quiniela desbloqueada para edición.",
      );
      setTimeout(() => setStatusMsg(""), 4000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      {/* ================================================================= */}
      {/* VISTA DE APLICACIÓN NATIVA (< 1024px: Celular, Tablet, Landscape) */}
      {/* ================================================================= */}
      <div className="lg:hidden px-4 pt-3 pb-6">
        {!isLoaded || loadingQuiniela ? (
          <div className="min-h-[55vh] flex items-center justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-neutral-200 border-t-primary-500 animate-spin" />
          </div>
        ) : !isSignedIn ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4 px-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-100 text-primary-500 flex items-center justify-center">
              <UserPlus className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-xs">
              <h2 className="font-display font-bold text-lg text-neutral-900">
                Inicia sesión para jugar la Quiniela
              </h2>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Tus pronósticos quedan guardados en tu cuenta para que los veas igual en tu celular, tablet o PC.
              </p>
            </div>
            <SignInButton mode="modal" withSignUp={true}>
              <button
                type="button"
                className="w-full max-w-xs py-3 px-5 rounded-2xl bg-primary-500 text-white font-display font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-transform cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Iniciar Sesión</span>
              </button>
            </SignInButton>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Banner compacto de reglas y progreso */}
            <div className="rounded-2xl bg-primary-500 text-white p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider opacity-85">
                  +3 pts exacto · +1 pt ganador
                </p>
                <p className="font-display font-bold text-sm truncate">
                  {clerkDisplayName || "Jugador conectado"}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white/20 font-mono text-xs font-bold tabular-nums shrink-0">
                {completedCount}/{totalCount}
              </span>
            </div>

            {statusMsg && (
              <div className="rounded-xl bg-primary-100 text-primary-500 px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* Tarjetas compactas de pronóstico (2 cols en tablet y horizontal!) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2.5">
              {snapshot.upcomingMatches.map((m) => {
                const homeName = cleanTeamName(m.home);
                const awayName = cleanTeamName(m.away);
                const entry = scores[m.id] || { home: 0, away: 0 };

                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-neutral-200 bg-white p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 border-b border-neutral-100 pb-1.5">
                      <span>{m.date || "Próximo"}</span>
                      <span className="text-primary-500 font-bold">{formatTime12h(m.time)}</span>
                    </div>

                    <div className="grid grid-cols-5 items-center gap-1">
                      <div className="col-span-2 flex items-center gap-1.5 min-w-0">
                        <img src={getTeamLogo(homeName)} alt={homeName} className="w-6 h-6 object-contain shrink-0" />
                        <span className="font-display font-bold text-[11px] text-neutral-900 truncate">{homeName}</span>
                      </div>

                      <div className="col-span-1 flex items-center justify-center gap-1">
                        <div className="flex flex-col items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => updateScore(m.id, "home", 1)}
                            aria-label={`Sumar gol a ${homeName}`}
                            className="w-6 h-5 rounded bg-neutral-100 flex items-center justify-center disabled:opacity-35 active:scale-90 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="w-7 h-6 rounded-md bg-neutral-900 text-white font-mono font-bold text-xs flex items-center justify-center tabular-nums">
                            {entry.home}
                          </span>
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => updateScore(m.id, "home", -1)}
                            aria-label={`Restar gol a ${homeName}`}
                            className="w-6 h-5 rounded bg-neutral-100 flex items-center justify-center disabled:opacity-35 active:scale-90 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="font-mono text-xs font-bold text-neutral-400">:</span>

                        <div className="flex flex-col items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => updateScore(m.id, "away", 1)}
                            aria-label={`Sumar gol a ${awayName}`}
                            className="w-6 h-5 rounded bg-neutral-100 flex items-center justify-center disabled:opacity-35 active:scale-90 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="w-7 h-6 rounded-md bg-neutral-900 text-white font-mono font-bold text-xs flex items-center justify-center tabular-nums">
                            {entry.away}
                          </span>
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => updateScore(m.id, "away", -1)}
                            aria-label={`Restar gol a ${awayName}`}
                            className="w-6 h-5 rounded bg-neutral-100 flex items-center justify-center disabled:opacity-35 active:scale-90 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="col-span-2 flex items-center justify-end gap-1.5 min-w-0">
                        <span className="font-display font-bold text-[11px] text-neutral-900 truncate text-right">{awayName}</span>
                        <img src={getTeamLogo(awayName)} alt={awayName} className="w-6 h-6 object-contain shrink-0" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              {!isSubmitted ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit(true)}
                  className="w-full py-3.5 rounded-2xl bg-primary-500 text-white font-display font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{saving ? "Guardando..." : "Guardar Mis Pronósticos"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit(false)}
                  className="w-full py-3.5 rounded-2xl border-2 border-neutral-200 bg-white text-neutral-800 font-display font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer disabled:opacity-60"
                >
                  <Unlock className="w-4 h-4" aria-hidden="true" />
                  <span>Desbloquear para Editar</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* VISTA DE ESCRITORIO COMPLETA (>= 1024px)                          */}
      {/* ================================================================= */}
      <div className="hidden lg:block max-w-7xl mx-auto px-6 lg:px-12 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary-500">
            Pronósticos Oficiales
          </span>
          <h1 className="font-display font-bold text-4xl xl:text-5xl text-neutral-900">
            Quiniela de la Jornada
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {isSignedIn && clerkDisplayName ? (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-100 text-primary-500 font-display font-bold text-sm">
              <Cloud className="w-4 h-4" aria-hidden="true" />
              <span>{clerkDisplayName}</span>
            </span>
          ) : (
            <SignInButton mode="modal" withSignUp={true}>
              <button
                type="button"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-sm transition-all active:scale-95 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Inicia sesión para jugar</span>
              </button>
            </SignInButton>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Lista de partidos con steppers */}
        <div className="lg:col-span-8 space-y-4">
          {snapshot.upcomingMatches.map((m) => {
            const homeName = cleanTeamName(m.home);
            const awayName = cleanTeamName(m.away);
            const entry = scores[m.id] || { home: 0, away: 0 };
            const touched = scores[m.id] !== undefined;

            return (
              <div
                key={m.id}
                className={`rounded-[2rem] border-2 p-5 transition-colors bg-white flex flex-col sm:flex-row items-center justify-between gap-4 anim-reveal ${
                  touched ? "border-primary-400 bg-primary-50/25" : "border-neutral-200"
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0 w-full sm:w-auto">
                  <img src={getTeamLogo(homeName)} alt={homeName} className="w-10 h-10 object-contain shrink-0" />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-neutral-900 truncate">{homeName}</p>
                    <p className="font-mono text-[11px] text-neutral-500">{m.date || "Próxima fecha"}</p>
                  </div>
                </div>

                {/* Marcador interactivo */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5 bg-neutral-100 rounded-full p-1">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => updateScore(m.id, "home", -1)}
                      aria-label={`Restar gol a ${homeName}`}
                      className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center hover:border-primary-500 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-mono font-bold text-lg tabular-nums text-neutral-900">
                      {entry.home}
                    </span>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => updateScore(m.id, "home", 1)}
                      aria-label={`Sumar gol a ${homeName}`}
                      className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center hover:border-primary-500 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <span className="font-mono text-xs font-bold text-neutral-400">VS</span>

                  <div className="flex items-center gap-1.5 bg-neutral-100 rounded-full p-1">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => updateScore(m.id, "away", -1)}
                      aria-label={`Restar gol a ${awayName}`}
                      className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center hover:border-primary-500 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-mono font-bold text-lg tabular-nums text-neutral-900">
                      {entry.away}
                    </span>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => updateScore(m.id, "away", 1)}
                      aria-label={`Sumar gol a ${awayName}`}
                      className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center hover:border-primary-500 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 flex-1 min-w-0 w-full sm:w-auto">
                  <div className="min-w-0 text-right">
                    <p className="font-display font-bold text-sm text-neutral-900 truncate">{awayName}</p>
                    <p className="font-mono text-[11px] text-neutral-500">{formatTime12h(m.time)}</p>
                  </div>
                  <img src={getTeamLogo(awayName)} alt={awayName} className="w-10 h-10 object-contain shrink-0" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Boleto Sticky PC */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28 rounded-[2.5rem] border-2 border-neutral-200 bg-white p-7 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-2xl text-neutral-900">Tu Boleto</h2>
            <span className="px-3 py-1 rounded-full bg-primary-100 text-primary-500 font-mono text-xs font-bold">
              {!isSignedIn ? "Sin sesión" : isSubmitted ? "Enviado" : "Borrador"}
            </span>
          </div>

          {!isLoaded || loadingQuiniela ? (
            <div className="py-6 flex justify-center">
              <div className="w-6 h-6 rounded-full border-2 border-neutral-200 border-t-primary-500 animate-spin" />
            </div>
          ) : !isSignedIn ? (
            <div className="rounded-3xl bg-primary-50 border border-primary-200 p-5 space-y-4">
              <p className="font-display font-bold text-base text-neutral-900">
                Inicia sesión para guardar tu quiniela
              </p>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tus pronósticos se guardan en Convex asociados a tu cuenta para que nunca los pierdas si cambias de PC o celular.
              </p>
              <SignInButton mode="modal" withSignUp={true}>
                <button
                  type="button"
                  className="w-full py-3 px-5 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Unirse / Iniciar sesión</span>
                </button>
              </SignInButton>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono text-neutral-600">
                  <span>Partidos pronosticados</span>
                  <span className="font-bold text-primary-500 tabular-nums">
                    {completedCount} / {totalCount}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full bg-primary-500 transition-all"
                    style={{ width: `${totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4 space-y-2 text-xs text-neutral-600">
                <p className="font-display font-bold text-sm text-neutral-900">Reglas de Puntuación</p>
                <p>Marcador exacto: <strong className="font-mono text-primary-500">+3 pts</strong></p>
                <p>Ganador o empate acertado: <strong className="font-mono text-primary-500">+1 pt</strong></p>
              </div>

              {statusMsg && (
                <div className="rounded-2xl bg-primary-100 text-primary-500 px-4 py-3 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {!isSubmitted ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit(true)}
                  className="w-full py-3.5 px-6 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{saving ? "Guardando..." : "Enviar Quiniela"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit(false)}
                  className="w-full py-3.5 px-6 rounded-full border-2 border-neutral-200 hover:border-primary-500 text-neutral-800 font-display font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 disabled:opacity-60"
                >
                  <Unlock className="w-4 h-4" aria-hidden="true" />
                  <span>Desbloquear para Editar</span>
                </button>
              )}
            </>
          )}

          <p className="text-[11px] font-mono text-neutral-400 text-center flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3" aria-hidden="true" />
            Sincronización: {mode === "convex" ? "Convex Cloud (multidispositivo)" : "Local"}
          </p>
        </aside>
      </div>
      </div>
    </div>
  );
}

function QuinielaWithClerk() {
  const { isLoaded, isSignedIn, user } = useUser();
  const displayName =
    user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || undefined;
  return (
    <QuinielaBoardContent
      isLoaded={isLoaded}
      isSignedIn={Boolean(isSignedIn)}
      clerkUserId={user?.id}
      clerkDisplayName={displayName}
    />
  );
}

export default function QuinielaBoard() {
  if (!hasClerkConfigured()) {
    return (
      <LeagueProvider>
        <QuinielaBoardContent isLoaded={true} isSignedIn={false} />
      </LeagueProvider>
    );
  }
  return (
    <ClerkShell>
      <LeagueProvider>
        <QuinielaWithClerk />
      </LeagueProvider>
    </ClerkShell>
  );
}
