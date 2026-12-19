import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteNavbar } from '@/features/marketing/components/site-navbar';
import { SiteFooter } from '@/features/marketing/components/site-footer';
import { CourseDetails } from '@/features/marketing/components/course-details';
import { courses, getCourse } from '@/features/marketing/data/courses';
import { site } from '@/config/site';
import { home } from '@/features/marketing/marketing-styles';

type Props = { params: Promise<{ slug: string }> };

/** Every course page is pre-rendered at build time; unknown slugs return 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return courses.map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const course = getCourse((await params).slug);
  if (!course) return {};
  const price = course.price === 0 ? 'Free' : `${course.price} USDT`;
  const description = `${course.tagline} ${price} · recorded video course in Hindi and English with lifetime access.`;
  // Open Graph is set here too; otherwise link previews fall back to the site-wide journal text.
  return {
    title: course.title,
    description,
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: {
      title: `${course.title} | ${site.name}`,
      description,
      url: `/courses/${course.slug}`,
    },
    twitter: { title: `${course.title} | ${site.name}`, description },
  };
}

export default async function CoursePage({ params }: Props) {
  const course = getCourse((await params).slug);
  if (!course) notFound();
  /** Course structured data, so search engines can show provider, level and price. */
  const courseSchema = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.description,
    url: `${site.url}/courses/${course.slug}`,
    inLanguage: ['en', 'hi'],
    educationalLevel: course.level,
    teaches: course.outcomes,
    provider: {
      '@type': 'Organization',
      name: site.name,
      url: site.url,
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      startDate: course.startDate,
      courseWorkload: 'PT10H',
      inLanguage: ['en', 'hi'],
    },
    // Priced in USDT, a 1:1 USD stablecoin, so USD is the closest ISO-4217 representation.
    isAccessibleForFree: course.price === 0,
    offers: {
      '@type': 'Offer',
      price: course.price,
      priceCurrency: 'USD',
      category: course.price === 0 ? 'Free' : 'Paid',
      availability: 'https://schema.org/InStock',
      url: `${site.url}/courses/${course.slug}`,
    },
  };
  return (
    <div className={home}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
      />
      <SiteNavbar />
      <main className="min-h-screen px-6 pt-[132px] pb-[100px] max-[560px]:px-[18px] max-[560px]:pt-[116px] max-[560px]:pb-[70px]">
        <div className="mx-auto max-w-[1192px]">
          <CourseDetails course={course} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
