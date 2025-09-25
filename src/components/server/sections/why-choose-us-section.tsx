import {
  BoltIcon,
  LockClosedIcon,
  StarIcon,
} from "@heroicons/react/24/outline";

export const WhyChooseUsSection = () => {
  const features = [
    {
      icon: LockClosedIcon,
      title: "Security",
      description: "We are committed to providing a secure and reliable platform for our users using the latest technologies to ensure the safety of your cheats. It's our priority to verify the authenticity of the cheats we offer."
    },
    {
      icon: StarIcon,
      title: "Quality",
      description: "The quality of our cheats is our top priority. We only offer cheats that are of the highest quality and are updated regularly to ensure they are always up to date. You can contact us if you are not satisfied."
    },
    {
      icon: BoltIcon,
      title: "Fast",
      description: "We understand that time is valuable. That's why we constantly search for new cheats and hacks to make sure our users have the fastest and most efficient experience possible to get the best results."
    }
  ];

  return (
    <section id="whyus" className="pb-[10em]">
      <div className="container">
        <p className="mb-4 text-lg text-muted-foreground lg:text-base">
          OUR VALUES
        </p>
        <h2 className="text-4xl font-medium lg:text-5xl">
          Why Choose Us?
        </h2>
      </div>
      <div className="mt-14 lg:mt-20">
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full">
          {features.map((feature, index) => (
            <div 
              key={feature.title}
              className="rounded-3xl bg-accent dark:bg-neutral-900 p-8 transition-all duration-300"
              style={{
                transitionDelay: `${index * 100}ms`,
              }}
            >
              <span className="mb-8 flex size-12 items-center justify-center rounded-full bg-neutral-150 dark:bg-neutral-850">
                <feature.icon className="size-6 text-violet-500" />
              </span>
              <h3 className="mb-2 text-xl font-medium">{feature.title}</h3>
              <p className="leading-7 text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
