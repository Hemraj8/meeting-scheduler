type Props = { isPending: boolean; children: React.ReactNode };

/** A submit button that can't be pressed twice while its form is being sent. */
export function SubmitButton({ isPending, children }: Props) {
  return (
    <button type="submit" className="button" disabled={isPending}>
      {isPending ? 'One moment…' : children}
    </button>
  );
}
