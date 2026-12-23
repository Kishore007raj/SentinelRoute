"use client";
/**
 * (app)/layout.tsx - Protected app shell.
 *
 * Checks Firebase auth state via useUser().
 * Then checks company verification state via useCompany().
 *
 * - Loading → full-screen spinner
 * - Not authenticated → redirect to /auth/signin
 * - Authenticated, super_admin → redirect to /admin
 * - Authenticated, no company → redirect to /company/register
 * - Authenticated, company pending → redirect to /company/pending
 * - Authenticated, company rejected → redirect to /company/rejected
 * - Authenticated, company suspended → redirect to /company/pending
 * - Authenticated, company approved → render sidebar + header + content
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/auth-context";
import { useCompany } from "@/lib/company-context";
import { useI18nCompany } from "@/hooks/use-i18n-company";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppHeader } from "@/components/layout/AppHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { motion } from "framer-motion";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useUser();
  const { status: companyStatus, isSuperAdmin } = useCompany();
  const router = useRouter();

  // Sync UI locale from company / user language preference
  useI18nCompany();

  const isLoading = authLoading || companyStatus === "loading";

  useEffect(() => {
    if (isLoading) return;

    // Not authenticated → sign in
    if (!user) { router.replace("/auth/signin"); return; }

    // Super admins should use the admin panel, not user dashboard
    if (isSuperAdmin) {
      router.replace("/admin");
      return;
    }

    // Company checks — "error" means fetch failed transiently, don't redirect
    if (companyStatus === "error") return;
    if (companyStatus === "none")      { router.replace("/company/register"); return; }
    if (companyStatus === "pending")   { router.replace("/company/pending");  return; }
    if (companyStatus === "rejected")  { router.replace("/company/rejected"); return; }
    if (companyStatus === "suspended") { router.replace("/company/pending");  return; }
  }, [user, isLoading, companyStatus, isSuperAdmin, router]);

  // ── Loading state ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
            className="w-8 h-8 border-2 border-border border-t-primary rounded-full"
          />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // ── Fetch error — transient failure, offer retry ─────────────────────────
  if (companyStatus === "error") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center px-4">
          <p className="text-sm text-muted-foreground">Could not load workspace data.</p>
          <button
            onClick={() => window.location.reload()}
            className="text-sm text-primary underline underline-offset-2 hover:opacity-80"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ── Not ready - render nothing while redirect fires ──────────────────────
  if (!user) return null;
  if (isSuperAdmin) return null; // Super admins redirected to /admin
  if (companyStatus !== "approved") return null;

  // ── Authenticated + approved - render app shell ──────────────────────────
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="flex-1 min-h-0 min-w-0 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
          <PageTransition>{children}</PageTransition>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
