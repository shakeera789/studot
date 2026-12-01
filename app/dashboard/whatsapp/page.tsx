"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type WhatsAppGroup = {
  course: string;
  group_name: string;
  invite_link: string;
};

export default function WhatsAppPage() {
  const [groups, setGroups] = useState<WhatsAppGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadGroups() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        window.location.href = "/login";
        return;
      }

      const response = await fetch("/api/dashboard/whatsapp", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Unable to load your groups.");
      } else {
        setGroups(result.groups || []);
        if (!result.groups?.length) {
          setMessage("Your paid course WhatsApp groups will appear here.");
        }
      }

      setLoading(false);
    }

    loadGroups();
  }, []);

  return (
    <main className="min-h-screen bg-sky-50 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <a href="/dashboard" className="text-sky-700 hover:underline">
          ← Back to Dashboard
        </a>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          WhatsApp Groups
        </h1>
        <p className="mt-2 text-slate-600">
          Join the learning community for your paid courses.
        </p>

        {loading ? (
          <p className="mt-8 text-slate-600">Loading your groups...</p>
        ) : groups.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            {message}
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {groups.map((group) => (
              <div
                key={group.course}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  {group.course}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {group.group_name}
                </p>
                <a
                  href={group.invite_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
                >
                  Join WhatsApp Group
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}