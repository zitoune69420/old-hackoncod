'use client';

import { BoltIcon, LockClosedIcon, StarIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';
import { testimonials } from '@/data/pages/home';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/blocks/navigation';
import { Button } from '@/components/ui/button';
import { Footer } from '@/components/blocks/footer';
import SessionInfo from '@/components/auth/session-info';

const Home = () => {
  const heading = "Platform performance insights";
  const description = "Ensuring stability and scalability for all users";
  const stats = [
    {
      id: "stat-1",
      value: "95%",
      label: "satisfaction rate since 2023",
    },
    {
      id: "stat-2",
      value: "7400+",
      label: "satisfied members & customers",
    },
    {
      id: "stat-3",
      value: "10x",
      label: "quicker to get your cheats",
    },
    {
      id: "stat-4",
      value: "90+",
      label: "available cheats & hacks",
    },
  ];

  const testimonialSectionRef = useRef(null);
  const isButtonsVisible = useState(0);
  const title = "Why spend hundreds of hours getting better when you can do it in one click?".split(" ");

  useEffect(() => {
    document.title = "Hack on COD | Home";
  }, []);

  return (
      <>
        <Navbar />
        <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-0 gap-16 sm:p-20 sm:pb-0 font-[family-name:var(--font-geist-sans)]">
          <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start">

            <section className="pt-[10em] pb-[26em]">
              <motion.div
                  className="border rounded-lg mx-auto flex justify-center items-center text-center px-4 w-[14em] cursor-default z-50 bg-white shadow"
                  initial={{ opacity: 0, scale: 0.5 }}
                  transition={{
                    duration: 1.5,
                    type: 'spring',
                    stiffness: 100,
                    damping: 25,
                  }}
              >
                New Release Every Week!
              </motion.div>

              <motion.h1
                  initial="hidden"
                  animate={isButtonsVisible ? "visible" : "hidden"}
                  variants={{
                    visible: {
                      transition: {
                        staggerChildren: 0.08,
                      },
                    },
                    hidden: {},
                  }}
                  className="text-8xl mb-8 font-bold justify-center text-center flex flex-wrap gap-x-2"
              >
                {title.map((word, index) => (
                    <motion.span
                        key={index}
                        variants={{
                          hidden: { opacity: 0, y: 20, scale: 0.8 },
                          visible: { opacity: 1, y: 0, scale: 1 },
                        }}
                        transition={{
                          duration: 0.8,
                          type: 'tween',
                          ease: 'easeInOut',
                        }}
                    >
                      {word}
                    </motion.span>
                ))}
              </motion.h1>

              <div className="flex justify-center gap-6 mt-16">
                <Link href="/dashboard">
                  <motion.div
                      initial={{ opacity: 0, y: 50, scale: 0.8 }}
                      animate={{
                        opacity: isButtonsVisible ? 1 : 0,
                        y: isButtonsVisible ? 0 : 30,
                        scale: isButtonsVisible ? 1 : 0.8,
                      }}
                      transition={{
                        duration: 2,
                        type: 'tween',
                        ease: 'easeInOut',
                        delay: 0.3,
                      }}
                  >
                    <Button variant={"ghost"} className="py-6 px-10 text-base rounded-full">
                      Discover
                    </Button>
                  </motion.div>
                </Link>

                <motion.div
                    initial={{ opacity: 0, y: 50, scale: 0.8 }}
                    animate={{
                      opacity: isButtonsVisible ? 1 : 0,
                      y: isButtonsVisible ? 0 : 30,
                      scale: isButtonsVisible ? 1 : 0.8,
                    }}
                    transition={{
                      duration: 2,
                      type: 'tween',
                      ease: 'easeInOut',
                      delay: 0.8,
                    }}
                >
                    <Link href="#whyus">
                      <Button className="py-6 px-10 text-base rounded-full">
                      Learn More
                    </Button>
                  </Link>
                </motion.div>
              </div>
            </section>

            <section id='whyus' className='pb-[10em]'>
              <div className="container">
                <p className="mb-4 text-lg text-muted-foreground lg:text-base">
                  OUR VALUES
                </p>
                <h2 className="text-4xl font-medium lg:text-5xl">Why Choose Us?</h2>
              </div>
              <div className="mt-14 lg:mt-20">
                <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full">
                  <div className="rounded-3xl bg-accent dark:bg-neutral-900 p-8">
                    <span className="mb-8 flex size-12 items-center justify-center rounded-full bg-background">
                      <LockClosedIcon className="size-6 text-violet-500" />
                    </span>
                    <h3 className="mb-2 text-xl font-medium">Security</h3>
                    <p className="leading-7 text-muted-foreground">
                      We are committed to providing a secure and reliable platform for our users using
                      the latest technologies to ensure the safety of your cheats. It&apos;s our priority to
                      verify the authenticity of the cheats we offer.
                    </p>
                  </div>
                  <div className="rounded-3xl bg-accent dark:bg-neutral-900 p-8">
                    <span className="mb-8 flex size-12 items-center justify-center rounded-full bg-background">
                      <StarIcon className="size-6 text-violet-500" />
                    </span>
                    <h3 className="mb-2 text-xl font-medium">Quality</h3>
                    <p className="leading-7 text-muted-foreground">
                      The quality of our cheats is our top priority. We only offer cheats that are
                      of the highest quality and are updated regularly to ensure they are always up to date.
                      You can contact us if you are not satisfied.
                    </p>
                  </div>
                  <div className="rounded-3xl bg-accent dark:bg-neutral-900 p-8">
                    <span className="mb-8 flex size-12 items-center justify-center rounded-full bg-background">
                      <BoltIcon className="size-6 text-violet-500" />
                    </span>
                    <h3 className="mb-2 text-xl font-medium">Fast</h3>
                    <p className="leading-7 text-muted-foreground">
                    We understand that time is valuable. That&apos;s why we constantly search 
                    for new cheats and hacks to make sure our users have the fastest and 
                    most efficient experience possible to get the best results.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <div className="flex flex-col w-full justify-end mt-[10em] mb-[4em]">
                <p className="mb-4 text-lg text-muted-foreground lg:text-base text-end">
                  OUR PERFORMANCE
                </p>
                <h2 className="text-4xl font-medium lg:text-5xl text-end">Does it work?</h2>
            </div>
            <section className="bg-neutral-100 dark:bg-neutral-900 p-20 rounded-[48px] w-full">
              <div className="container">
                <div className="flex flex-col gap-4">
                  <h2 className="text-2xl font-bold md:text-4xl">{heading}</h2>
                  <p className="dark:text-neutral-400">{description}</p>
                </div>
                <div className="mt-14 grid gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
                  {stats.map((stat) => (
                    <div key={stat.id} className="flex flex-col gap-5">
                      <div className="text-6xl font-bold">{stat.value}</div>
                      <p className="dark:text-neutral-400">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section ref={testimonialSectionRef} className="justify-center mx-auto flex flex-col relative items-center">
                <div className='w-full mt-[10em] mb-[5em]'>
                  <p className="mb-4 text-lg text-muted-foreground lg:text-base">
                    OUR TESTIMONIALS
                  </p>
                  <h2 className="text-4xl font-medium lg:text-5xl">What our members say?</h2>
                </div>
              <div>
                <div className="flex justify-center gap-8 relative mx-auto pb-8">
                  <div className="rounded-3xl w-auto">
                    <Image
                        src="/avatars/omega-avatar.png"
                        alt="Description"
                        width={500}
                        height={500}
                        className="rounded-2xl"
                    />
                  </div>
                  <div className="border rounded-3xl p-8 w-full items-center flex bg-white dark:bg-neutral-900 shadow">
                    <div>
                      <h3 className="text-4xl font-semibold text-neutral-800 dark:text-neutral-200">
                        &apos;Honestly, this is the best server I&apos;ve ever seen, and I&apos;m not just
                        saying that because I&apos;m the proud founder — we truly deserve a big round of
                        applause! :)&apos;
                      </h3>
                      <p className="text-lg font-bold mt-10 text-neutral-800 dark:text-neutral-100">Omega</p>
                      <p className="text-lg text-neutral-600 dark:text-neutral-400">Founder</p>
                    </div>
                  </div>
                </div>

                {/* Composant de test pour l'authentification */}
                <div className="mb-8 flex justify-center">
                  <SessionInfo />
                </div>

                <div className="flex justify-center gap-8 relative mx-auto">
                  {testimonials.map((testimonial) => (
                      <div
                          key={testimonial.id}
                          className="p-8 border rounded-3xl w-1/3 bg-white dark:bg-neutral-900 dark:text-neutral-400 shadow"
                          style={{ transitionDelay: `${300 + Number(testimonial.id) * 100}ms` }}
                      >
                        <p className="text-lg font-semibold text-neutral-800 dark:text-neutral-200">{testimonial.text}</p>
                        <div className="flex gap-4 items-center mt-8">
                          <Image
                              src={testimonial.avatar}
                              alt="Avatar Author Comment"
                              width={50}
                              height={50}
                              className="rounded-full"
                          />
                          <div>
                            <p className="text-neutral-800 dark:text-neutral-100">{testimonial.name}</p>
                            <p className="text-neutral-600 dark:text-neutral-400">{testimonial.role}</p>
                          </div>
                        </div>
                      </div>
                  ))}
                </div>
              </div>
            </section>

            <Footer />
          </main>
        </div>
      </>
  );
};

export default Home;