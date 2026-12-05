import { Show, SignInButton, UserButton, useUser } from "@clerk/react";
import { LayoutDashboard, UserPlus } from "lucide-react";
import { ClerkShell, hasClerkConfigured } from "./ClerkShell";
import { canUserAccessDashboard } from "@/lib/authAdmin";
import { LeagueProvider, useLeague } from "@/lib/LeagueProvider";

function HeaderAuthInner() {
  const { user, isLoaded } = useUser();
  const { snapshot } = useLeague();
  const isAdmin = canUserAccessDashboard(user, snapshot.collaborators || []);

  if (!isLoaded) {
    return (
      <div
        aria-hidden="true"
        className="w-[82px] lg:w-[104px] h-8 lg:h-9 rounded-full bg-neutral-100/80 animate-pulse"
      />
    );
  }

  return (
    <div className="min-w-[82px] lg:min-w-[104px] flex items-center justify-end gap-2">
      <Show when="signed-out">
        <SignInButton mode="modal" withSignUp={true}>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 lg:gap-2 px-3 py-1.5 lg:px-4 lg:py-2 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs lg:text-sm transition-all active:scale-95 cursor-pointer shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5 lg:w-4 lg:h-4" aria-hidden="true" />
            <span>Unirse</span>
          </button>
        </SignInButton>
      </Show>

      <Show when="signed-in">
        <div className="flex items-center gap-2">
          {isAdmin && (
            <a
              href="/admin"
              aria-label="Panel de gestión"
              title="Panel de gestión"
              className="w-8 h-8 lg:w-9 lg:h-9 rounded-full bg-primary-100 text-primary-500 hover:bg-primary-500 hover:text-white flex items-center justify-center transition-all active:scale-95"
            >
              <LayoutDashboard className="w-3.5 h-3.5 lg:w-4 lg:h-4" aria-hidden="true" />
            </a>
          )}
          <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center">
            <UserButton
              appearance={{
                elements: {
                  rootBox: "w-8 h-8 lg:w-9 lg:h-9 flex items-center justify-center",
                  userButtonTrigger: "w-8 h-8 lg:w-9 lg:h-9 rounded-full p-0 focus:shadow-none",
                  avatarBox: "w-8 h-8 lg:w-9 lg:h-9 rounded-full",
                  avatarImage: "w-8 h-8 lg:w-9 lg:h-9 object-cover rounded-full",
                },
              }}
            />
          </div>
        </div>
      </Show>
    </div>
  );
}

export default function HeaderAuth() {
  if (!hasClerkConfigured()) return null;
  return (
    <ClerkShell>
      <LeagueProvider>
        <HeaderAuthInner />
      </LeagueProvider>
    </ClerkShell>
  );
}
