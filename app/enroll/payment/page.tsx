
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
  const [message, setMessage] = useState("");
  const [paid, setPaid] = useState(false);
const [whatsappGroup, setWhatsappGroup] = useState<{
  group_name: string;
  invite_link: string;
} | null>(null);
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

  const handlePayment = async () => {
    if (isLoading || !scriptReady) return;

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

      const orderResponse = await fetch(
        "/api/payment/create-order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ course }),
        }
      );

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
          {
            method: "upi",
          },
          {
            method: "card",
          },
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
            setMessage("Your payment has been verified successfully!");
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

          {paid ? (
            <div className="mt-8 rounded-2xl bg-green-50 p-6 text-center">
              <div className="text-4xl">✓</div>
              <h2 className="mt-3 text-xl font-bold text-green-800">
                Payment Successful!
              </h2>
              <p className="mt-2 text-sm text-green-700">
                Your payment is verified. Welcome to Studot!
              </p>
              {whatsappGroup?.invite_link?.startsWith("https://chat.whatsapp.com/") ? (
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
    Your payment is verified. Your WhatsApp group link will be available soon.
    Please contact helpstudot@gmail.com.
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
                disabled={!scriptReady || isLoading}
                className="mt-8 w-full rounded-xl bg-sky-500 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading
                  ? "Processing..."
                  : scriptReady
                    ? "Pay ₹3,000"
                    : "Loading Payment Gateway..."}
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
