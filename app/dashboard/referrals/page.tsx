

"use client";

import { useEffect } from "react";

export default function ReferralsPage() {
  useEffect(() => {
    window.location.replace("/dashboard");
  }, []);

  return (
    <main className="min-h-screen bg-sky-50 flex items-center justify-center">
      <p className="text-slate-600">
        Redirecting to your dashboard...
      </p>
    </main>
  );
}
