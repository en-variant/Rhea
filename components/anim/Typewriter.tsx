interface TypewriterProps {
  text: string;
  className?: string;
}

export function Typewriter({ text, className = '' }: TypewriterProps) {
  return <span className={className}>{text}</span>;
}
