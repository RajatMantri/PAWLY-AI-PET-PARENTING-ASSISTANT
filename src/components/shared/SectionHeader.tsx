interface SectionHeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="font-display text-base font-semibold text-foreground md:text-lg">{title}</h2>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  );
}
