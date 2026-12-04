
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";

declare global {
  interface Window {
    Razorpay: any;
  }
}

function PaymentContent() {
  const searchParams = useSearchParams();
  const course = searchParams.get("course") || "Selected Course";

  const [scriptReady, setScriptReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [recoveryChecked, setRecoveryChecked] = useState(false);
  const [message, setMessage] = useState("");
  const [paid, setPaid] = useState(false);
  const [sheetsSynced, setSheetsSynced] = useState(false);

  const [existingPaid, setExistingPaid] = useState<{
    id: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
  } | null>(null);

  const [whatsappGroup, setWhatsappGroup] = useState<{
    group_name: string;
    invite_link: string;
  } | null>(null);

  // Load Razorpay checkout script.
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => setScriptReady(true);
    script.onerror = () =>
      setMessage("Unable to load payment gateway. Please refresh.");

    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Find an existing paid enrollment for this student and course.
  useEffect(() => {
    let cancelled = false;

    async function checkExistingPayment() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) return;

        const { data, error } = await supabase
          .from("student_enrollments")
          .select("id, razorpay_order_id, razorpay_payment_id")
          .eq("user_id", session.user.id)
          .eq("course", course)
          .eq("payment_status", "Paid")
          .not("razorpay_order_id", "is", null)
          .not("razorpay_payment_id", "is", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error("Existing payment lookup error:", error);
          return;
        }

        if (!cancelled && data) {
          setExistingPaid(data);
        }
      } catch (error) {
        console.error("Existing payment check error:", error);
      } finally {
        if (!cancelled) {
          setRecoveryChecked(true);
        }
      }
    }

    checkExistingPayment();

    return () => {
      cancelled = true;
    };
  }, [course]);

  // Retry Google Sheets synchronization for an existing payment.
  const handleSyncPayment = async () => {
    if (!existingPaid || isSyncing) return;

    setIsSyncing(true);
    setMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in again.");
      }

      const response = await fetch("/api/payment/verify-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          enrollmentId: existingPaid.id,
          razorpay_order_id: existingPaid.razorpay_order_id,
          razorpay_payment_id: existingPaid.razorpay_payment_id,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Payment sync failed.");
      }

      setPaid(true);
      setWhatsappGroup(result.whatsappGroup ?? null);
      setSheetsSynced(result.sheetsSynced === true);

      if (result.sheetsSynced) {
        setMessage("Google Sheets updated successfully!");
      } else {
        setMessage(
          "Payment is verified, but Google Sheets still needs attention. You can retry."
        );
      }
    } catch (error) {
      console.error("Payment sync error:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to sync payment. Please try again."
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePayment = async () => {
    if (isLoading || !scriptReady || !recoveryChecked) return;

    setIsLoading(true);
    setMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setMessage("Please log in to continue.");
        setIsLoading(false);
        return;
      }

      const orderResponse = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ course }),
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderData.error || "Unable to create payment order.");
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Studot",
        description: `Course enrollment - ${course}`,
        order_id: orderData.orderId,

        prefill: {
          email: session.user.email || "",
        },

        config: {
          display: {
            blocks: {
              banks: {
                name: "UPI and Cards",
                instruments: [
                  { method: "upi" },
                  { method: "card" },
                ],
              },
            },
            sequence: ["block.banks"],
            preferences: {
              show_default_blocks: false,
            },
          },
        },

        theme: {
          color: "#0ea5e9",
        },

        handler: async (response: any) => {
          try {
            const verifyResponse = await fetch(
              "/api/payment/verify-payment",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  enrollmentId: orderData.enrollmentId,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok || !verifyData.success) {
              throw new Error(
                verifyData.error || "Payment verification failed."
              );
            }

            setWhatsappGroup(verifyData.whatsappGroup ?? null);
            setPaid(true);
            setSheetsSynced(verifyData.sheetsSynced === true);

            setMessage(
              verifyData.sheetsSynced
                ? "Your payment has been verified successfully!"
                : "Payment verified. Google Sheets synchronization needs attention."
            );
          } catch (error) {
            console.error(error);
            setMessage(
              "Payment received, but verification needs attention. Please contact helpstudot@gmail.com."
            );
          } finally {
            setIsLoading(false);
          }
        },

        modal: {
          ondismiss: () => setIsLoading(false),
        },
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", (response: any) => {
        setMessage(
          response.error?.description || "Payment failed. Please try again."
        );
        setIsLoading(false);
      });

      checkout.open();
    } catch (error) {
      console.error("Payment error:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to start payment. Please try again."
      );
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-sky-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <a href="/" className="inline-block">
            <img
              src="/studot-logo.png"
              alt="Studot"
              className="mx-auto h-16 w-auto"
            />
          </a>

          <h1 className="mt-6 text-3xl font-bold text-slate-900 sm:text-4xl">
            Complete Your Enrollment
          </h1>

          <p className="mt-3 text-slate-600">
            You are enrolling in:
          </p>

          <p className="mt-2 text-xl font-bold text-sky-600">
            {course}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl sm:p-8">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Course Fee
            </p>

            <p className="mt-2 text-4xl font-bold text-slate-900">
              ₹3,000
            </p>

            <p className="mt-2 text-sm text-slate-500">
              One-time payment for the 3-month program
            </p>
          </div>

          {paid || existingPaid ? (
            <div className="mt-8 rounded-2xl bg-green-50 p-6 text-center">
              <div className="text-4xl">✓</div>

              <h2 className="mt-3 text-xl font-bold text-green-800">
                Payment Already Recorded!
              </h2>

              <p className="mt-2 text-sm text-green-700">
                Your existing payment is recorded in Studot. No new payment is required.
              </p>

              {existingPaid && !sheetsSynced && (
                <button
                  onClick={handleSyncPayment}
                  disabled={isSyncing}
                  className="mt-6 w-full rounded-xl bg-sky-500 px-6 py-4 font-bold text-white hover:bg-sky-600 disabled:opacity-50"
                >
                  {isSyncing
                    ? "Checking Existing Payment..."
                    : "Sync Existing Payment"}
                </button>
              )}

              {sheetsSynced && (
                <p className="mt-4 text-sm font-semibold text-green-800">
                  Google Sheets synchronization successful!
                </p>
              )}

              {whatsappGroup?.invite_link?.startsWith(
                "https://chat.whatsapp.com/"
              ) ? (
                <div className="mt-6 rounded-2xl bg-sky-50 p-5">
                  <h3 className="font-bold text-slate-900">
                    Your WhatsApp Course Group
                  </h3>

                  <p className="mt-2 text-sm text-slate-600">
                    {whatsappGroup.group_name}
                  </p>

                  <a
                    href={whatsappGroup.invite_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block rounded-xl bg-sky-500 px-6 py-3 font-bold text-white hover:bg-sky-600"
                  >
                    Join WhatsApp Group
                  </a>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-600">
                  Your WhatsApp group link will be available soon. Please contact helpstudot@gmail.com.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mt-8 rounded-2xl bg-sky-50 p-5">
                <h2 className="font-bold text-slate-900">
                  Secure Payment
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Pay securely using UPI, cards, or Netbanking through Razorpay.
                </p>
              </div>

              <button
                onClick={handlePayment}
                disabled={!scriptReady || isLoading || !recoveryChecked}
                className="mt-8 w-full rounded-xl bg-sky-500 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading
                  ? "Processing..."
                  : !recoveryChecked
                    ? "Checking Existing Enrollment..."
                    : !scriptReady
                      ? "Loading Payment Gateway..."
                      : "Pay ₹3,000"}
              </button>
            </>
          )}

          {message && (
            <p className="mt-4 text-center text-sm text-slate-700">
              {message}
            </p>
          )}

          <p className="mt-4 text-center text-xs text-slate-500">
            Your payment is securely processed by Razorpay.
          </p>
        </div>

        <div className="mt-6 text-center">
          <a
            href="/enroll"
            className="text-sm font-semibold text-sky-600 hover:text-sky-700"
          >
            ← Back to Enrollment
          </a>
        </div>
      </div>
    </main>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-sky-50" />}>
      <PaymentContent />
    </Suspense>
  );
}
