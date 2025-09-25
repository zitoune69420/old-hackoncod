export const PerformanceSection = () => {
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

  return (
    <>
      <div className="flex flex-col w-full justify-end mt-[10em] mb-[4em]">
        <p className="mb-4 text-lg text-muted-foreground lg:text-base text-end">
          OUR PERFORMANCE
        </p>
        <h2 className="text-4xl font-medium lg:text-5xl text-end">
          Does it work?
        </h2>
      </div>
      <section className="bg-neutral-100 dark:bg-neutral-900 p-20 mb-32 rounded-[48px] w-full">
        <div className="w-full">
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold md:text-4xl">Platform performance insights</h2>
            <p className="dark:text-neutral-400">Ensuring stability and scalability for all users</p>
          </div>
          <div className="mt-14 grid gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => (
              <div 
                key={stat.id} 
                className="flex flex-col gap-5 transition-all duration-500"
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="text-6xl font-bold">{stat.value}</div>
                <p className="dark:text-neutral-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
