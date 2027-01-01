import type { FormState } from '@/lib/form';
import { FormMessage } from './form-message';
import { Icon } from './icon';
import { SubmitButton } from './submit-button';

type Props = {
  /** The form this bar saves. It sits outside of it, so it can stay in view. */
  formId: string;
  state: FormState;
  /** What is wrong with the hours right now, before the server has seen them. */
  problem?: string;
  isChanged: boolean;
  isPending: boolean;
  onDiscard: () => void;
};

/** Stays at the bottom of the window, but only while there is something to save or say. */
export function SaveBar({ formId, state, problem, isChanged, isPending, onDiscard }: Props) {
  if (!isChanged && !state.success) return null;
  const error = isChanged ? (problem ?? state.error) : undefined;

  return (
    <div className="save-bar">
      {error ? (
        <FormMessage state={{ error }} />
      ) : (
        <p role="status" className="save-status">
          {!isChanged && <Icon name="check" />}
          {isChanged ? 'You have unsaved changes.' : state.success}
        </p>
      )}
      {isChanged && (
        <div className="button-row">
          <button type="button" className="button-quiet" onClick={onDiscard}>
            Undo all
          </button>
          <SubmitButton form={formId} isPending={isPending}>
            Save changes
          </SubmitButton>
        </div>
      )}
    </div>
  );
}
