
export default function PricingPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-16 text-gray-800">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-4xl font-bold text-sky-600">
          Course Pricing
        </h1>

        <p className="mb-8 text-lg leading-8">
          At Studot, we make practical skill development accessible
          to B.Tech students through structured online training programs.
        </p>

        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-8">
          <h2 className="mb-3 text-2xl font-bold text-sky-700">
            Studot Skill Development Program
          </h2>

          <p className="mb-4 text-5xl font-bold text-sky-600">
            ₹3,000
          </p>

          <p className="mb-6 text-gray-600">
            Per course · 3-month program
          </p>

          <h3 className="mb-3 text-lg font-semibold">
            Program Includes
          </h3>

          <ul className="list-disc space-y-2 pl-6">
            <li>Live online trainer-led sessions</li>
            <li>Practical learning and guided projects</li>
            <li>Industry-relevant skills and tools</li>
            <li>Resume preparation guidance</li>
            <li>Interview preparation support</li>
            <li>Communication skills improvement</li>
            <li>Course completion certificate</li>
          </ul>
        </div>

        <h2 className="mb-3 mt-10 text-2xl font-semibold text-sky-600">
          Payment Information
        </h2>

        <p className="leading-8">
          The course fee is ₹3,000 per selected course for the
          three-month training program. Students can complete
          enrollment and proceed to payment through our website.
        </p>

        <p className="mt-8">
          For pricing or enrollment enquiries, contact:
          <strong> helpstudot@gmail.com</strong>
        </p>
      </div>
    </main>
  );
}
