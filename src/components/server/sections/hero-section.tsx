import Link from "next/link";
import { Button } from "@/components/ui/button";

export const HeroSection = () => {
  const title = "Why spend hundreds of hours getting better when you can do it in one click?".split(" ");

  return (
    <section className="pt-[10em] pb-[26em]">
      <div className="border rounded-lg mx-auto flex justify-center items-center text-center px-4 w-[14em] cursor-default z-50 bg-transparent">
        New Release Every Week!
      </div>

      <h1 className="text-8xl mb-8 font-bold justify-center text-center flex flex-wrap gap-x-2">
        {title.map((word, index) => (
          <span 
            key={index}
            className="inline-block transition-all duration-500"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            {word}
          </span>
        ))}
      </h1>
      
      <div className="flex justify-center gap-6 mt-16">
        <Link href="/dashboard">
          <Button
            variant="ghost"
            className="py-6 px-10 text-base rounded-full transition-transform duration-200"
          >
            Discover
          </Button>
        </Link>

        <Link href="#whyus">
          <Button className="py-6 px-10 text-base rounded-full transition-transform duration-200">
            Learn More
          </Button>
        </Link>
      </div>
    </section>
  );
};
