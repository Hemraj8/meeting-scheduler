type Props = {
  isPending: boolean;
  children: React.ReactNode;
  /** The form's id, for a button that sits outside of its form. */
  form?: string;
};

/** A submit button that can't be pressed twice while its form is being sent. */
export function SubmitButton({ isPending, children, form }: Props) {
  return (
    <button type="submit" form={form} className="button" disabled={isPending}>
      {isPending ? 'One moment…' : children}
    </button>
  );
}
