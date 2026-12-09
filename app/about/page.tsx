export const metadata = {
  title: "About Studot | Beyond the Degree",
  description:
    "Learn about Studot, our mission, and how we help B.Tech students build practical, industry-relevant skills.",
};
export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-16 text-gray-800">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-4xl font-bold text-sky-600">
          About Studot
        </h1>

        <p className="mb-6 text-lg leading-8">
          Studot is a skill development platform designed to help B.Tech
          students go beyond their academic degrees and build practical,
          industry-relevant skills for the future.
        </p>

        <h2 className="mb-3 text-2xl font-semibold text-sky-600">
          Our Mission
        </h2>
        <p className="mb-6 leading-8">
          Our mission is to bridge the gap between academic learning and
          industry expectations by providing practical training, hands-on
          learning experiences, and career-focused guidance.
        </p>

        <h2 className="mb-3 text-2xl font-semibold text-sky-600">
          What We Offer
        </h2>
        <p className="mb-6 leading-8">
          We offer live online training programs in Generative AI, Python,
          Data Science, Data Analytics, Full Stack Development, AI Automation,
          Agentic AI, Digital Marketing and other emerging technologies.
        </p>

        <h2 className="mb-3 text-2xl font-semibold text-sky-600">
          Our Learning Approach
        </h2>
        <p className="mb-6 leading-8">
          Our programs focus on practical knowledge, guided projects,
          skill development, resume preparation, interview preparation,
          and communication skills.
        </p>

        <p className="mt-10 text-lg font-semibold text-sky-600">
          Studot – Beyond Degree.
        </p>
      </div>
    </main>
  );
}