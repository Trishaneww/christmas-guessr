type HeadlineProps = {
  lead: string;
  rest?: string;
  size?: "large" | "medium";
};

export function Headline({ lead, rest, size = "large" }: HeadlineProps) {
  const sizeClasses = size === "large" ? "text-[34px] leading-[1.1]" : "text-[30px] leading-[1.15]";
  return (
    <h1 className={`m-0 font-semibold tracking-[-0.03em] text-ink ${sizeClasses}`}>
      {lead}
      {rest && <span className="font-medium text-faint"> {rest}</span>}
    </h1>
  );
}
