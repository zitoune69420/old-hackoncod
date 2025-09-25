import Image from "next/image";
import { testimonials } from "@/data/pages/home";

export const TestimonialsSection = () => {
  return (
    <section className="justify-center mx-auto flex flex-col relative items-center">
      <div className="w-full mt-[10em] mb-[5em]">
        <p className="mb-4 text-lg text-muted-foreground lg:text-base">
          OUR TESTIMONIALS
        </p>
        <h2 className="text-4xl font-medium lg:text-5xl">
          What our members say?
        </h2>
      </div>
      <div>
        <div className="flex justify-center gap-8 relative mx-auto pb-8">
          <div className="rounded-3xl w-auto">
            <Image
              src="/avatars/omega-avatar.png"
              alt="Omega - Founder of Hack on COD"
              width={500}
              height={500}
              className="rounded-3xl"
              priority
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          </div>
          <div className="rounded-3xl p-8 w-full items-center flex bg-neutral-100 dark:bg-neutral-900">
            <div>
              <h3 className="text-4xl font-semibold text-neutral-800 dark:text-neutral-200">
                &apos;Honestly, this is the best server I&apos;ve ever
                seen, and I&apos;m not just saying that because I&apos;m
                the proud founder — we truly deserve a big round of
                applause! :)&apos;
              </h3>
              <p className="text-lg font-bold mt-10 text-neutral-800 dark:text-neutral-100">
                Omega
              </p>
              <p className="text-lg text-neutral-600 dark:text-neutral-400">
                Founder
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-8 relative mx-auto">
          {testimonials.map((testimonial, index) => (
            <div
              key={testimonial.id}
              className="p-8 dark:border-0 rounded-3xl w-1/3 bg-neutral-100 dark:bg-neutral-900 transition-all duration-300"
              style={{
                transitionDelay: `${300 + index * 100}ms`,
              }}
            >
              <p className="text-lg font-semibold text-neutral-800 dark:text-neutral-200">
                {testimonial.text}
              </p>
              <div className="flex gap-4 items-center mt-8">
                <Image
                  src={testimonial.avatar}
                  alt={`${testimonial.name} - ${testimonial.role}`}
                  width={50}
                  height={50}
                  className="rounded-full"
                  loading="lazy"
                />
                <div>
                  <p className="text-neutral-800 dark:text-neutral-100">
                    {testimonial.name}
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-400">
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
