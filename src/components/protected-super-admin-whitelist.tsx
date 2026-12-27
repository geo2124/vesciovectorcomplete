import React, { useState, useMemo } from "react";
import { useDB, DEFAULT_PROTECTED_SUPER_ADMIN_EMAILS } from "@/lib/data-store";
import { useAuth } from "@/lib/auth";
import { doc, setDoc } from "firebase/firestore";
import { db as firestore } from "@/lib/firebase";
import { Panel, Field, Input, Button } from "@/components/kit";
import { ShieldCheck, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function ProtectedSuperAdminWhitelistManager() {
  const { db, updateAcademy, update, tenantId } = useDB();
  const { isPlatformAdmin } = useAuth();

  const [newEmail, setNewEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);

  const currentWhitelist = useMemo(() => {
    const rawList = Array.isArray(db.academy?.protectedSuperAdminEmails)
      ? db.academy.protectedSuperAdminEmails
      : DEFAULT_PROTECTED_SUPER_ADMIN_EMAILS;
    return Array.from(
      new Set(
        rawList
          .map((e) =>
            String(e || "")
              .trim()
              .toLowerCase(),
          )
          .filter(Boolean),
      ),
    );
  }, [db.academy?.protectedSuperAdminEmails]);

  // Strict Security Gate: Only verified Platform Admins (Custom Claim) can view or modify this manager
  if (!isPlatformAdmin) {
    return null;
  }

  async function handleAddEmail(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error("Please enter an email address.");
      return;
    }
    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      toast.error("Please enter a valid email address (e.g., name@domain.com).");
      return;
    }
    if (currentWhitelist.includes(cleanEmail)) {
      toast.info(`${cleanEmail} is already on the Protected Super Admin Whitelist.`);
      setNewEmail("");
      return;
    }

    setSubmitting(true);
    const updatedWhitelist = Array.from(new Set([...currentWhitelist, cleanEmail]));

    try {
      await updateAcademy({
        protectedSuperAdminEmails: updatedWhitelist,
      });

      if (firestore && tenantId) {
        const sanitizedId = `super-admin-${cleanEmail.replace(/[^a-zA-Z0-9]/g, "")}`;
        const tenantRootRef = doc(firestore, "tenants", tenantId);
        await setDoc(
          tenantRootRef,
          {
            protectedSuperAdminEmails: updatedWhitelist,
            roleMap: {
              [cleanEmail]: "Super Admin",
              [sanitizedId]: "Super Admin",
            },
            memberEmails: updatedWhitelist,
            academy: {
              protectedSuperAdminEmails: updatedWhitelist,
            },
          },
          { merge: true },
        );

        const userDocRef = doc(firestore, "tenants", tenantId, "users", sanitizedId);
        await setDoc(
          userDocRef,
          {
            id: sanitizedId,
            email: cleanEmail,
            name: cleanEmail.split("@")[0],
            role: "Super Admin",
            branch: "All",
            branchScope: "All branches",
            active: true,
            method: "Google",
          },
          { merge: true },
        );
      }

      update((draft) => {
        const sanitizedId = `super-admin-${cleanEmail.replace(/[^a-zA-Z0-9]/g, "")}`;
        const existingIdx = draft.users.findIndex(
          (u) => u.email?.toLowerCase() === cleanEmail || u.id === sanitizedId,
        );
        const superAdminUser = {
          id: sanitizedId,
          email: cleanEmail,
          name: cleanEmail.split("@")[0],
          role: "Super Admin",
          branch: "All",
          branchScope: "All branches" as const,
          active: true,
          method: "Google" as const,
        };
        if (existingIdx >= 0) {
          const nextUsers = [...draft.users];
          nextUsers[existingIdx] = { ...nextUsers[existingIdx], ...superAdminUser };
          return { ...draft, users: nextUsers };
        }
        return { ...draft, users: [superAdminUser, ...draft.users] };
      });

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            "vv_protected_super_admins",
            JSON.stringify(updatedWhitelist),
          );
        } catch {
          // ignore
        }
      }

      toast.success(`Added ${cleanEmail} to Protected Super Admin Whitelist.`);
      setNewEmail("");
    } catch (err) {
      console.error("Failed to add to protected whitelist:", err);
      toast.error("Failed to save changes to Protected Super Admin Whitelist.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveEmail(emailToRemove: string) {
    const cleanEmail = emailToRemove.trim().toLowerCase();
    setRemovingEmail(cleanEmail);
    const updatedWhitelist = currentWhitelist.filter((e) => e !== cleanEmail);

    try {
      await updateAcademy({
        protectedSuperAdminEmails: updatedWhitelist,
      });

      if (firestore && tenantId) {
        const tenantRootRef = doc(firestore, "tenants", tenantId);
        await setDoc(
          tenantRootRef,
          {
            protectedSuperAdminEmails: updatedWhitelist,
            academy: {
              protectedSuperAdminEmails: updatedWhitelist,
            },
          },
          { merge: true },
        );
      }

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            "vv_protected_super_admins",
            JSON.stringify(updatedWhitelist),
          );
        } catch {
          // ignore
        }
      }

      toast.success(`Removed ${cleanEmail} from Protected Super Admin Whitelist.`);
    } catch (err) {
      console.error("Failed to remove from whitelist:", err);
      toast.error("Failed to update Protected Super Admin Whitelist.");
    } finally {
      setRemovingEmail(null);
    }
  }

  return (
    <Panel
      title="Protected Super Admin Whitelist (Platform Admin Only)"
      meta="Survives Workspace Resets & Setup Wizard"
    >
      <div className="space-y-4 p-4">
        <div className="rounded-md border border-court-500/30 bg-court-500/10 p-3 text-xs leading-relaxed text-ink-200">
          <div className="flex items-center gap-2 font-medium text-court-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Protected Workspace Administrators</span>
          </div>
          <p className="mt-1 text-ink-300">
            Accounts listed below retain <strong className="text-ink-100">Super Admin</strong>{" "}
            access even if a full workspace reset is triggered for this academy tenant.
          </p>
        </div>

        <form
          onSubmit={handleAddEmail}
          className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2"
        >
          <div className="flex-1">
            <Field
              label="Add Super Admin Email to Whitelist"
              hint="Enter administrator email (e.g. admin@academy.com)"
            >
              <Input
                type="email"
                placeholder="superadmin@academy.com"
                value={newEmail}
                onChange={setNewEmail}
                disabled={submitting}
              />
            </Field>
          </div>
          <Button type="submit" disabled={submitting || !newEmail.trim()} className="sm:mb-0.5">
            <Plus className="h-4 w-4 mr-1.5" />
            {submitting ? "Adding…" : "Add to Whitelist"}
          </Button>
        </form>

        <div className="divide-y divide-ink-800 rounded-md border border-ink-800 bg-ink-900/60 overflow-hidden">
          {currentWhitelist.length === 0 ? (
            <div className="p-4 text-center font-mono text-xs text-ink-400">
              No protected super admin emails configured for this tenant.
            </div>
          ) : (
            currentWhitelist.map((email) => (
              <div
                key={email}
                className="flex flex-wrap items-center justify-between gap-3 p-3 transition-colors hover:bg-ink-850/50"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="grid h-7 w-7 place-items-center rounded bg-court-500/15 text-court-400 ring-1 ring-court-500/30">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-ink-100">{email}</span>
                      <span className="inline-flex items-center gap-1 rounded bg-court-500/15 px-2 py-0.5 font-mono text-[9px] font-medium tracking-wider text-court-300 ring-1 ring-court-500/30">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Survives Workspace Reset &amp; Setup Wizard
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  variant="danger"
                  size="sm"
                  disabled={removingEmail === email}
                  onClick={() => handleRemoveEmail(email)}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  {removingEmail === email ? "Removing…" : "Remove"}
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </Panel>
  );
}
