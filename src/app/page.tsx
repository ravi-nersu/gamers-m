import Link from "next/link";
import { ArrowRight, Shield, Users, BarChart3, CheckCircle } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-900 dark:to-violet-950">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-violet-400/8 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full bg-indigo-400/8 blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Nav */}
        <nav className="flex items-center justify-between p-6 max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-bold">
              FF
            </div>
            <span className="font-bold text-xl tracking-tight">FamilyFinance</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-4 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="text-sm font-medium bg-primary text-primary-foreground rounded-lg px-4 py-2 hover:bg-primary/90 transition-colors shadow-sm"
            >
              Get Started
            </Link>
          </div>
        </nav>

        {/* Hero */}
        <section className="max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-background/60 backdrop-blur px-4 py-1.5 text-sm text-muted-foreground mb-8">
            <Shield className="h-3.5 w-3.5 text-violet-600" />
            Private & Secure Family Finance Platform
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight max-w-4xl mx-auto leading-tight">
            Govern Your Family&apos;s{" "}
            <span className="gradient-text">Financial Future</span>{" "}
            Together
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A private platform where families track income, manage expenses, approve purchases,
            and build financial discipline — all under one dashboard.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-lg px-6 py-3 font-medium hover:bg-primary/90 transition-all shadow-lg shadow-violet-500/25 hover:shadow-xl hover:shadow-violet-500/30 hover:-translate-y-0.5"
            >
              Start Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 border rounded-lg px-6 py-3 font-medium hover:bg-accent transition-colors"
            >
              Sign In
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="max-w-7xl mx-auto px-6 pb-32">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <Users className="h-6 w-6" />,
                title: "Multi-Member",
                desc: "Admin, earning members, and family members with role-based access",
              },
              {
                icon: <Shield className="h-6 w-6" />,
                title: "Approval Workflow",
                desc: "Configurable thresholds with justification requirements for major purchases",
              },
              {
                icon: <BarChart3 className="h-6 w-6" />,
                title: "Analytics",
                desc: "Spending trends, category breakdowns, savings ratios, and health scores",
              },
              {
                icon: <CheckCircle className="h-6 w-6" />,
                title: "Governance",
                desc: "Daily reconciliation, audit logs, and complete spending transparency",
              },
            ].map((f, i) => (
              <div key={i} className="rounded-xl border bg-card/60 backdrop-blur p-6 hover:shadow-lg transition-all hover:-translate-y-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4">
                  {f.icon}
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t py-8">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-sm text-muted-foreground">
            <p>© 2026 FamilyFinance. All rights reserved.</p>
            <p>Built with Next.js, Prisma & PostgreSQL</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
