interface PageHeadingProps {
  eyebrow: string;
  title: string;
  description: string;
}

export default function PageHeading({
  eyebrow,
  title,
  description,
}: PageHeadingProps) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-800">
        {eyebrow}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#16324F] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
        {description}
      </p>
    </div>
  );
}
